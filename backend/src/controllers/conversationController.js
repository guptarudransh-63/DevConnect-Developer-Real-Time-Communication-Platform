import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import * as messagingEngine from '../services/messagingEngine.js';
import { createNotification } from '../services/notificationService.js';
import { presenceManager } from '../services/presenceManager.js';

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .sort({ lastMessageAt: -1 })
      .populate('participants', 'username displayName avatarUrl customStatus presenceStatus')
      .populate({
        path: 'lastMessage',
        populate: { path: 'senderId', select: 'username displayName' },
      });

    // Attach unread counts & live presence
    const enriched = await Promise.all(
      conversations.map(async conv => {
        const otherUser = conv.participants.find(
          p => p._id.toString() !== req.user._id.toString()
        );
        const { unreadCount } = await messagingEngine.getUnreadCount({
          userId: req.user._id,
          conversationId: conv._id,
        });

        let presence = { status: 'offline' };
        if (otherUser) {
          presence = presenceManager.getUserPresence(otherUser._id);
        }

        return {
          _id: conv._id,
          type: conv.type,
          participants: conv.participants,
          otherUser: otherUser
            ? {
                ...otherUser.toObject(),
                presenceStatus: presence.status,
              }
            : null,
          lastMessageAt: conv.lastMessageAt,
          lastMessage: conv.lastMessage,
          unreadCount,
        };
      })
    );

    res.status(200).json({
      success: true,
      conversations: enriched,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrCreateConversation = async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    if (recipientId === req.user._id.toString()) {
      throw new AppError('You cannot start a direct message conversation with yourself.', 400);
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      throw new AppError('Recipient user not found.', 404);
    }

    // Generate canonical participant key: sorted user IDs joined by ':'
    const participantIds = [req.user._id.toString(), recipientId.toString()].sort();
    const participantKey = participantIds.join(':');

    // Find existing or create atomically
    let conversation = await Conversation.findOne({ participantKey })
      .populate('participants', 'username displayName avatarUrl customStatus presenceStatus');

    if (!conversation) {
      conversation = await Conversation.create({
        type: 'direct',
        participants: participantIds,
        participantKey,
      });

      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'username displayName avatarUrl customStatus presenceStatus');
    }

    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const getConversationMessages = async (req, res, next) => {
  try {
    const conversationId = req.params.id;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found.', 404);
    }

    // Privacy verification: User must be a participant
    const isParticipant = conversation.participants.some(
      p => p.toString() === req.user._id.toString()
    );
    if (!isParticipant && req.user.platformRole !== 'admin') {
      throw new AppError('You are not authorized to view this private conversation.', 403);
    }

    const { beforeSeq, afterSeq, limit } = req.query;
    const result = await messagingEngine.getMessageHistory({
      conversationId,
      beforeSeq,
      afterSeq,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const sendConversationMessage = async (req, res, next) => {
  try {
    const conversationId = req.params.id;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found.', 404);
    }

    // Privacy check
    const isParticipant = conversation.participants.some(
      p => p.toString() === req.user._id.toString()
    );
    if (!isParticipant && req.user.platformRole !== 'admin') {
      throw new AppError('Unauthorized.', 403);
    }

    const { clientMsgId, content, replyTo, attachments } = req.body;

    const { message, isDuplicate } = await messagingEngine.persistMessage({
      conversationId,
      senderId: req.user._id,
      clientMsgId,
      content,
      replyTo,
      attachments,
    });

    if (!isDuplicate) {
      // Update conversation lastMessageAt and lastMessage
      conversation.lastMessageAt = new Date();
      conversation.lastMessage = message._id;
      await conversation.save();

      const io = req.app.get('io');
      if (io) {
        io.to(`conversation:${conversationId}`).emit('message:created', message);
      }

      // Notify other participant
      const otherParticipant = conversation.participants.find(
        p => p.toString() !== req.user._id.toString()
      );

      if (otherParticipant) {
        createNotification({
          recipientId: otherParticipant,
          senderId: req.user._id,
          type: 'dm',
          title: `New Direct Message from @${req.user.displayName}`,
          message: content ? content.slice(0, 100) : 'Sent an attachment',
          data: { conversationId, messageId: message._id },
          io,
        }).catch(console.error);
      }
    }

    res.status(isDuplicate ? 200 : 201).json({
      success: true,
      message,
      isDuplicate,
    });
  } catch (error) {
    next(error);
  }
};

export const markConversationRead = async (req, res, next) => {
  try {
    const conversationId = req.params.id;
    const { seq } = req.body;

    const readState = await messagingEngine.markAsRead({
      userId: req.user._id,
      conversationId,
      seq,
    });

    res.status(200).json({
      success: true,
      readState,
    });
  } catch (error) {
    next(error);
  }
};
