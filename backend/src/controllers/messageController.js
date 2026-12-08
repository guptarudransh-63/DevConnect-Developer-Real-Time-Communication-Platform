import { Message } from '../models/Message.js';
import { Channel } from '../models/Channel.js';
import { AppError } from '../middleware/errorHandler.js';
import { can } from '../services/permissionService.js';
import { PERMISSIONS } from '../constants/permissions.js';
import * as messagingEngine from '../services/messagingEngine.js';

export const editMessage = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const { content } = req.body;

    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError('Message not found.', 404);
    }

    if (message.isDeleted) {
      throw new AppError('Cannot edit a deleted message.', 400);
    }

    // Only original author can edit message content
    if (message.senderId.toString() !== req.user._id.toString() && req.user.platformRole !== 'admin') {
      throw new AppError('You can only edit your own messages.', 403);
    }

    message.content = content;
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();

    const populated = await Message.findById(message._id)
      .populate('senderId', 'username displayName avatarUrl')
      .populate({
        path: 'replyTo',
        select: 'content senderId seq isDeleted',
        populate: { path: 'senderId', select: 'username displayName' },
      });

    const io = req.app.get('io');
    if (io) {
      const room = message.channelId ? `channel:${message.channelId}` : `conversation:${message.conversationId}`;
      io.to(room).emit('message:updated', populated);
    }

    res.status(200).json({
      success: true,
      message: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError('Message not found.', 404);
    }

    const isAuthor = message.senderId.toString() === req.user._id.toString();

    // Check MANAGE_MESSAGES permission if not author
    if (!isAuthor && req.user.platformRole !== 'admin') {
      if (message.channelId) {
        const canManage = await can(req.user._id, message.channelId, PERMISSIONS.MANAGE_MESSAGES);
        if (!canManage) {
          throw new AppError('You do not have permission to delete this message.', 403);
        }
      } else {
        throw new AppError('You can only delete your own direct messages.', 403);
      }
    }

    // Soft-delete to preserve replies, sequence, and thread continuity
    message.isDeleted = true;
    message.deletedAt = new Date();
    message.content = 'This message was deleted.';
    message.attachments = [];
    await message.save();

    const io = req.app.get('io');
    if (io) {
      const room = message.channelId ? `channel:${message.channelId}` : `conversation:${message.conversationId}`;
      io.to(room).emit('message:deleted', {
        messageId: message._id,
        channelId: message.channelId,
        conversationId: message.conversationId,
        isDeleted: true,
        content: message.content,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Message deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const toggleReaction = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const { emoji } = req.body;

    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError('Message not found.', 404);
    }

    if (message.channelId) {
      const allowed = await can(req.user._id, message.channelId, PERMISSIONS.ADD_REACTIONS);
      if (!allowed) {
        throw new AppError('You do not have permission to add reactions.', 403);
      }
    }

    const reactions = await messagingEngine.toggleReaction({
      messageId,
      userId: req.user._id,
      emoji,
    });

    const io = req.app.get('io');
    if (io) {
      const room = message.channelId ? `channel:${message.channelId}` : `conversation:${message.conversationId}`;
      io.to(room).emit('message:reaction-updated', {
        messageId: message._id,
        reactions,
      });
    }

    res.status(200).json({
      success: true,
      reactions,
    });
  } catch (error) {
    next(error);
  }
};

export const togglePin = async (req, res, next) => {
  try {
    const messageId = req.params.id;
    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError('Message not found.', 404);
    }

    if (message.channelId) {
      const allowed = await can(req.user._id, message.channelId, PERMISSIONS.PIN_MESSAGES);
      if (!allowed) {
        throw new AppError('You do not have permission to pin messages in this channel.', 403);
      }
    }

    message.isPinned = !message.isPinned;
    if (message.isPinned) {
      message.pinnedAt = new Date();
      message.pinnedBy = req.user._id;
    } else {
      message.pinnedAt = null;
      message.pinnedBy = null;
    }
    await message.save();

    const populated = await Message.findById(message._id)
      .populate('senderId', 'username displayName avatarUrl')
      .populate('pinnedBy', 'username displayName');

    const io = req.app.get('io');
    if (io) {
      const room = message.channelId ? `channel:${message.channelId}` : `conversation:${message.conversationId}`;
      io.to(room).emit('message:updated', populated);
    }

    res.status(200).json({
      success: true,
      message: populated,
    });
  } catch (error) {
    next(error);
  }
};
