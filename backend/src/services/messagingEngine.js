import { Message } from '../models/Message.js';
import { Counter } from '../models/Counter.js';
import { UserReadState } from '../models/UserReadState.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Gets the next monotonically increasing sequence number for a channel or conversation.
 */
export const getNextSequence = async (scopeKey) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: scopeKey },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  return counter.seq;
};

/**
 * Persists a message with idempotency check using clientMsgId.
 */
export const persistMessage = async ({
  channelId = null,
  conversationId = null,
  senderId,
  clientMsgId,
  content = '',
  type = 'text',
  replyTo = null,
  attachments = [],
}) => {
  const scopeKey = channelId ? `channel:${channelId}` : `conversation:${conversationId}`;

  // 1. Check for existing message with same clientMsgId (Idempotency)
  const query = channelId
    ? { channelId, clientMsgId }
    : { conversationId, clientMsgId };

  const existingMessage = await Message.findOne(query).populate('senderId', 'username displayName avatarUrl');
  if (existingMessage) {
    return {
      message: existingMessage,
      isDuplicate: true,
    };
  }

  // 2. Allocate next sequence number atomically
  const seq = await getNextSequence(scopeKey);

  try {
    const newMessage = await Message.create({
      channelId,
      conversationId,
      senderId,
      clientMsgId,
      seq,
      content,
      type,
      replyTo,
      attachments,
    });

    const populated = await Message.findById(newMessage._id)
      .populate('senderId', 'username displayName avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content senderId seq isDeleted',
        populate: { path: 'senderId', select: 'username displayName' },
      });

    return {
      message: populated,
      isDuplicate: false,
    };
  } catch (error) {
    // If concurrent race inserted the same clientMsgId, return existing message
    if (error.code === 11000) {
      const recovered = await Message.findOne(query).populate('senderId', 'username displayName avatarUrl');
      if (recovered) {
        return {
          message: recovered,
          isDuplicate: true,
        };
      }
    }
    throw error;
  }
};

/**
 * Cursor-based message history retrieval.
 */
export const getMessageHistory = async ({
  channelId = null,
  conversationId = null,
  beforeSeq = null,
  afterSeq = null,
  limit = 50,
}) => {
  const query = {};
  if (channelId) query.channelId = channelId;
  if (conversationId) query.conversationId = conversationId;

  if (beforeSeq !== null && beforeSeq !== undefined) {
    query.seq = { $lt: parseInt(beforeSeq, 10) };
  } else if (afterSeq !== null && afterSeq !== undefined) {
    query.seq = { $gt: parseInt(afterSeq, 10) };
  }

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);

  // If fetching backwards (beforeSeq or default latest), sort descending then reverse
  const sortDirection = afterSeq ? 1 : -1;

  const messages = await Message.find(query)
    .sort({ seq: sortDirection })
    .limit(safeLimit + 1)
    .populate('senderId', 'username displayName avatarUrl')
    .populate({
      path: 'replyTo',
      select: 'content senderId seq isDeleted',
      populate: { path: 'senderId', select: 'username displayName' },
    });

  const hasMore = messages.length > safeLimit;
  const resultMessages = hasMore ? messages.slice(0, safeLimit) : messages;

  if (sortDirection === -1) {
    resultMessages.reverse();
  }

  return {
    messages: resultMessages,
    hasMore,
    oldestSeq: resultMessages.length > 0 ? resultMessages[0].seq : null,
    newestSeq: resultMessages.length > 0 ? resultMessages[resultMessages.length - 1].seq : null,
  };
};

/**
 * Reconnect Recovery: Fetch all messages missed since lastSeq.
 */
export const recoverMissedMessages = async ({ channelId = null, conversationId = null, lastSeq = 0, limit = 100 }) => {
  const query = {
    seq: { $gt: parseInt(lastSeq, 10) || 0 },
  };
  if (channelId) query.channelId = channelId;
  if (conversationId) query.conversationId = conversationId;

  const messages = await Message.find(query)
    .sort({ seq: 1 })
    .limit(limit)
    .populate('senderId', 'username displayName avatarUrl')
    .populate({
      path: 'replyTo',
      select: 'content senderId seq isDeleted',
      populate: { path: 'senderId', select: 'username displayName' },
    });

  return messages;
};

/**
 * Toggle Reaction on a message.
 */
export const toggleReaction = async ({ messageId, userId, emoji }) => {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Message not found.', 404);
  }

  let emojiGroup = message.reactions.find(r => r.emoji === emoji);

  if (!emojiGroup) {
    message.reactions.push({ emoji, users: [userId] });
  } else {
    const userIndex = emojiGroup.users.findIndex(u => u.toString() === userId.toString());
    if (userIndex > -1) {
      emojiGroup.users.splice(userIndex, 1);
      if (emojiGroup.users.length === 0) {
        message.reactions = message.reactions.filter(r => r.emoji !== emoji);
      }
    } else {
      emojiGroup.users.push(userId);
    }
  }

  await message.save();
  return message.reactions;
};

/**
 * Update User Read Cursor and recalculate unread state.
 */
export const markAsRead = async ({ userId, channelId = null, conversationId = null, seq }) => {
  const filter = { userId };
  if (channelId) filter.channelId = channelId;
  if (conversationId) filter.conversationId = conversationId;

  const readState = await UserReadState.findOneAndUpdate(
    filter,
    {
      $max: { lastReadSeq: seq },
      $set: { lastReadAt: new Date() },
    },
    { upsert: true, returnDocument: 'after' }
  );

  return readState;
};

/**
 * Calculate unread message count for a user in a channel or conversation.
 */
export const getUnreadCount = async ({ userId, channelId = null, conversationId = null }) => {
  const filter = { userId };
  if (channelId) filter.channelId = channelId;
  if (conversationId) filter.conversationId = conversationId;

  const readState = await UserReadState.findOne(filter);
  const lastReadSeq = readState ? readState.lastReadSeq : 0;

  const msgFilter = {
    seq: { $gt: lastReadSeq },
    senderId: { $ne: userId },
    isDeleted: false,
  };
  if (channelId) msgFilter.channelId = channelId;
  if (conversationId) msgFilter.conversationId = conversationId;

  const unreadCount = await Message.countDocuments(msgFilter);
  return { unreadCount, lastReadSeq };
};
