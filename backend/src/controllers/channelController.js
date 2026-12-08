import { Channel } from '../models/Channel.js';
import { Message } from '../models/Message.js';
import { ChannelPermissionOverride } from '../models/ChannelPermissionOverride.js';
import { ServerMember } from '../models/ServerMember.js';
import { AppError } from '../middleware/errorHandler.js';
import { PERMISSIONS } from '../constants/permissions.js';
import { can, canInServer } from '../services/permissionService.js';
import * as messagingEngine from '../services/messagingEngine.js';
import { parseMentionsAndNotify } from '../services/notificationService.js';

export const getChannels = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const isMember = await ServerMember.findOne({ serverId, userId: req.user._id });
    if (!isMember && req.user.platformRole !== 'admin') {
      throw new AppError('Access denied.', 403);
    }

    const allChannels = await Channel.find({ serverId }).sort({ position: 1, createdAt: 1 });

    // Filter by VIEW_CHANNELS permission
    const accessibleChannels = [];
    for (const ch of allChannels) {
      const allowed = await can(req.user._id, ch._id, PERMISSIONS.VIEW_CHANNELS);
      if (allowed) {
        accessibleChannels.push(ch);
      }
    }

    res.status(200).json({
      success: true,
      channels: accessibleChannels,
    });
  } catch (error) {
    next(error);
  }
};

export const createChannel = async (req, res, next) => {
  try {
    const serverId = req.params.id;
    const allowed = await canInServer(req.user._id, serverId, PERMISSIONS.MANAGE_CHANNELS);
    if (!allowed) {
      throw new AppError('You do not have permission to create channels.', 403);
    }

    const { name, topic, type, category, isPrivate } = req.body;
    const position = await Channel.countDocuments({ serverId });

    const channel = await Channel.create({
      serverId,
      name,
      topic,
      type: type || 'text',
      category: category || 'TEXT CHANNELS',
      isPrivate: isPrivate || false,
      position,
    });

    // Broadcast channel creation via Socket.IO if available
    const io = req.app.get('io');
    if (io) {
      io.to(`server:${serverId}`).emit('channel:created', channel);
    }

    res.status(201).json({
      success: true,
      channel,
    });
  } catch (error) {
    next(error);
  }
};

export const updateChannel = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const channel = await Channel.findById(channelId);
    if (!channel) throw new AppError('Channel not found.', 404);

    const allowed = await canInServer(req.user._id, channel.serverId, PERMISSIONS.MANAGE_CHANNELS);
    if (!allowed) {
      throw new AppError('Permission denied.', 403);
    }

    const updated = await Channel.findByIdAndUpdate(channelId, req.body, { new: true });
    res.status(200).json({ success: true, channel: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteChannel = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const channel = await Channel.findById(channelId);
    if (!channel) throw new AppError('Channel not found.', 404);

    const allowed = await canInServer(req.user._id, channel.serverId, PERMISSIONS.MANAGE_CHANNELS);
    if (!allowed) {
      throw new AppError('Permission denied.', 403);
    }

    await Channel.findByIdAndDelete(channelId);
    await Message.deleteMany({ channelId });
    await ChannelPermissionOverride.deleteMany({ channelId });

    const io = req.app.get('io');
    if (io) {
      io.to(`server:${channel.serverId}`).emit('channel:deleted', { channelId, serverId: channel.serverId });
    }

    res.status(200).json({ success: true, message: 'Channel deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

export const getChannelMessages = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const allowed = await can(req.user._id, channelId, PERMISSIONS.VIEW_CHANNELS);
    if (!allowed) {
      throw new AppError('You do not have permission to view this channel.', 403);
    }

    const { beforeSeq, afterSeq, limit } = req.query;
    const result = await messagingEngine.getMessageHistory({
      channelId,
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

export const sendChannelMessage = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const allowed = await can(req.user._id, channelId, PERMISSIONS.SEND_MESSAGES);
    if (!allowed) {
      throw new AppError('You do not have permission to send messages in this channel.', 403);
    }

    const { clientMsgId, content, replyTo, attachments } = req.body;

    const { message, isDuplicate } = await messagingEngine.persistMessage({
      channelId,
      senderId: req.user._id,
      clientMsgId,
      content,
      replyTo,
      attachments,
    });

    // If not duplicate, broadcast and parse mentions
    if (!isDuplicate) {
      const io = req.app.get('io');
      if (io) {
        io.to(`channel:${channelId}`).emit('message:created', message);
      }

      const channel = await Channel.findById(channelId).populate('serverId');
      if (channel && content) {
        parseMentionsAndNotify({
          content,
          sender: req.user,
          channel,
          server: channel.serverId,
          messageId: message._id,
          io: req.app.get('io'),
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

export const markChannelRead = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const { seq } = req.body;

    const readState = await messagingEngine.markAsRead({
      userId: req.user._id,
      channelId,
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

export const getChannelUnread = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const result = await messagingEngine.getUnreadCount({
      userId: req.user._id,
      channelId,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getPinnedMessages = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const allowed = await can(req.user._id, channelId, PERMISSIONS.VIEW_CHANNELS);
    if (!allowed) {
      throw new AppError('Access denied.', 403);
    }

    const pins = await Message.find({ channelId, isPinned: true, isDeleted: false })
      .sort({ pinnedAt: -1 })
      .populate('senderId', 'username displayName avatarUrl')
      .populate('pinnedBy', 'username displayName');

    res.status(200).json({
      success: true,
      pins,
    });
  } catch (error) {
    next(error);
  }
};

export const setPermissionOverride = async (req, res, next) => {
  try {
    const channelId = req.params.id;
    const channel = await Channel.findById(channelId);
    if (!channel) throw new AppError('Channel not found.', 404);

    const allowed = await canInServer(req.user._id, channel.serverId, PERMISSIONS.MANAGE_ROLES);
    if (!allowed) throw new AppError('Permission denied.', 403);

    const { targetType, targetId, allow, deny } = req.body;

    const override = await ChannelPermissionOverride.findOneAndUpdate(
      { channelId, targetType, targetId },
      { allow, deny },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ success: true, override });
  } catch (error) {
    next(error);
  }
};
