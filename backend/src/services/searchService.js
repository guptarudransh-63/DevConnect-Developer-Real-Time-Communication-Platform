import { Message } from '../models/Message.js';
import { Channel } from '../models/Channel.js';
import { ServerMember } from '../models/ServerMember.js';
import { Conversation } from '../models/Conversation.js';
import { can } from './permissionService.js';
import { PERMISSIONS } from '../constants/permissions.js';

export const searchMessages = async ({
  userId,
  query = '',
  channelId = null,
  serverId = null,
  senderId = null,
  dateFrom = null,
  dateTo = null,
  limit = 20,
  page = 1,
}) => {
  if (!query || query.trim().length === 0) {
    return { results: [], total: 0, page: 1, totalPages: 0 };
  }

  // 1. Determine authorized channel/conversation IDs
  let authorizedChannelIds = [];
  let authorizedConversationIds = [];

  if (channelId) {
    const hasAccess = await can(userId, channelId, PERMISSIONS.VIEW_CHANNELS);
    if (!hasAccess) {
      return { results: [], total: 0, page: 1, totalPages: 0 };
    }
    authorizedChannelIds = [channelId];
  } else if (serverId) {
    const member = await ServerMember.findOne({ serverId, userId });
    if (!member) {
      return { results: [], total: 0, page: 1, totalPages: 0 };
    }
    const serverChannels = await Channel.find({ serverId });
    for (const ch of serverChannels) {
      const allowed = await can(userId, ch._id, PERMISSIONS.VIEW_CHANNELS);
      if (allowed) {
        authorizedChannelIds.push(ch._id);
      }
    }
  } else {
    // Search across all servers user belongs to + user's direct messages
    const memberships = await ServerMember.find({ userId });
    const userServerIds = memberships.map(m => m.serverId);

    const channels = await Channel.find({ serverId: { $in: userServerIds } });
    for (const ch of channels) {
      const allowed = await can(userId, ch._id, PERMISSIONS.VIEW_CHANNELS);
      if (allowed) {
        authorizedChannelIds.push(ch._id);
      }
    }

    const conversations = await Conversation.find({ participants: userId });
    authorizedConversationIds = conversations.map(c => c._id);
  }

  // 2. Build MongoDB Match Filter
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escapedQuery, 'i');

  const filter = {
    $or: [
      { channelId: { $in: authorizedChannelIds } },
      { conversationId: { $in: authorizedConversationIds } },
    ],
    content: { $regex: regex },
    isDeleted: false,
  };

  if (senderId) {
    filter.senderId = senderId;
  }

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }

  // 3. Paginate
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 50);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const total = await Message.countDocuments(filter);
  const messages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(safeLimit)
    .populate('senderId', 'username displayName avatarUrl')
    .populate('channelId', 'name serverId')
    .populate('conversationId', 'participants');

  // 4. Highlight matches in content
  const results = messages.map(msg => {
    const rawContent = msg.content || '';
    const highlightedContent = rawContent.replace(
      new RegExp(`(${escapedQuery})`, 'gi'),
      '<mark class="bg-indigo-500/30 text-indigo-200 px-1 rounded">$1</mark>'
    );

    return {
      _id: msg._id,
      channelId: msg.channelId,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      content: rawContent,
      highlightedContent,
      seq: msg.seq,
      createdAt: msg.createdAt,
      attachments: msg.attachments,
    };
  });

  return {
    results,
    total,
    page: safePage,
    totalPages: Math.ceil(total / safeLimit),
  };
};
