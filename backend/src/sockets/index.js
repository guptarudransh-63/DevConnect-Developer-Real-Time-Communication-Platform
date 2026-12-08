import jwt from 'jsonwebtoken';
import cookie from 'cookie';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { Channel } from '../models/Channel.js';
import { Conversation } from '../models/Conversation.js';
import { ServerMember } from '../models/ServerMember.js';
import { can } from '../services/permissionService.js';
import { PERMISSIONS } from '../constants/permissions.js';
import * as messagingEngine from '../services/messagingEngine.js';
import { presenceManager } from '../services/presenceManager.js';
import { parseMentionsAndNotify, createNotification } from '../services/notificationService.js';

export const setupSocketIO = (io) => {
  // Authentication Handshake Middleware
  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;

      if (!token && socket.handshake.headers.cookie) {
        const parsedCookies = cookie.parse(socket.handshake.headers.cookie);
        token = parsedCookies.token;
      }

      if (!token) {
        return next(new Error('Authentication required for real-time connection.'));
      }

      const decoded = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(decoded.id);

      if (!user) {
        return next(new Error('User account not found.'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Unauthorized socket connection.'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    const userId = user._id.toString();

    // 1. Join personal user room and record presence
    socket.join(`user:${userId}`);
    presenceManager.addConnection(userId, socket.id, io);

    // 2. Channel Join / Leave with authorization checks
    socket.on('channel:join', async ({ channelId }, callback) => {
      try {
        const allowed = await can(userId, channelId, PERMISSIONS.VIEW_CHANNELS);
        if (!allowed) {
          if (callback) callback({ error: 'Permission denied to join channel.' });
          return;
        }

        socket.join(`channel:${channelId}`);
        if (callback) callback({ success: true, channelId });
      } catch (err) {
        if (callback) callback({ error: err.message });
      }
    });

    socket.on('channel:leave', ({ channelId }) => {
      socket.leave(`channel:${channelId}`);
      presenceManager.stopTyping(`channel:${channelId}`, userId, io);
    });

    // 3. Conversation Join / Leave with privacy check
    socket.on('conversation:join', async ({ conversationId }, callback) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv || (!conv.participants.some(p => p.toString() === userId) && user.platformRole !== 'admin')) {
          if (callback) callback({ error: 'Unauthorized to join private conversation.' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        if (callback) callback({ success: true, conversationId });
      } catch (err) {
        if (callback) callback({ error: err.message });
      }
    });

    socket.on('conversation:leave', ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
      presenceManager.stopTyping(`conversation:${conversationId}`, userId, io);
    });

    // 4. Server Room Join (for server-wide announcements, channel adds/deletions)
    socket.on('server:join', async ({ serverId }) => {
      const isMember = await ServerMember.findOne({ serverId, userId });
      if (isMember || user.platformRole === 'admin') {
        socket.join(`server:${serverId}`);
      }
    });

    socket.on('server:leave', ({ serverId }) => {
      socket.leave(`server:${serverId}`);
    });

    // 5. Real-Time Message Sending with Ack & Idempotency
    socket.on('message:send', async (payload, callback) => {
      try {
        const { channelId, conversationId, clientMsgId, content, replyTo, attachments } = payload;

        if (!clientMsgId) {
          if (callback) callback({ error: 'clientMsgId is required for message delivery.' });
          return;
        }

        // Validate permissions
        if (channelId) {
          const allowed = await can(userId, channelId, PERMISSIONS.SEND_MESSAGES);
          if (!allowed) {
            if (callback) callback({ error: 'You do not have permission to send messages in this channel.' });
            return;
          }
        } else if (conversationId) {
          const conv = await Conversation.findById(conversationId);
          if (!conv || (!conv.participants.some(p => p.toString() === userId) && user.platformRole !== 'admin')) {
            if (callback) callback({ error: 'Unauthorized direct message.' });
            return;
          }
        } else {
          if (callback) callback({ error: 'Either channelId or conversationId is required.' });
          return;
        }

        // Persist message with idempotency
        const { message, isDuplicate } = await messagingEngine.persistMessage({
          channelId,
          conversationId,
          senderId: userId,
          clientMsgId,
          content,
          replyTo,
          attachments,
        });

        const room = channelId ? `channel:${channelId}` : `conversation:${conversationId}`;

        // Return acknowledgment to the sender
        if (callback) {
          callback({
            status: 'persisted',
            isDuplicate,
            message,
          });
        }

        // Only broadcast if not a duplicated submission
        if (!isDuplicate) {
          io.to(room).emit('message:created', message);

          // Stop typing indicator for this sender in room
          presenceManager.stopTyping(room, userId, io);

          // Update conversation metadata if DM
          if (conversationId) {
            await Conversation.findByIdAndUpdate(conversationId, {
              lastMessageAt: new Date(),
              lastMessage: message._id,
            });

            // Notify other participant
            const conv = await Conversation.findById(conversationId);
            const otherParticipant = conv?.participants.find(p => p.toString() !== userId);
            if (otherParticipant) {
              createNotification({
                recipientId: otherParticipant,
                senderId: userId,
                type: 'dm',
                title: `New Direct Message from @${user.displayName}`,
                message: content ? content.slice(0, 100) : 'Sent an attachment',
                data: { conversationId, messageId: message._id },
                io,
              }).catch(console.error);
            }
          }

          // Parse channel mentions
          if (channelId && content) {
            const channel = await Channel.findById(channelId).populate('serverId');
            if (channel) {
              parseMentionsAndNotify({
                content,
                sender: user,
                channel,
                server: channel.serverId,
                messageId: message._id,
                io,
              }).catch(console.error);
            }
          }
        }
      } catch (err) {
        if (callback) callback({ error: err.message || 'Failed to send message' });
      }
    });

    // 6. Reconnect Recovery Protocol
    socket.on('message:recover', async ({ channelId, conversationId, lastSeq = 0 }, callback) => {
      try {
        if (channelId) {
          const allowed = await can(userId, channelId, PERMISSIONS.VIEW_CHANNELS);
          if (!allowed) {
            if (callback) callback({ error: 'Access denied.' });
            return;
          }
        } else if (conversationId) {
          const conv = await Conversation.findById(conversationId);
          if (!conv || (!conv.participants.some(p => p.toString() === userId) && user.platformRole !== 'admin')) {
            if (callback) callback({ error: 'Access denied.' });
            return;
          }
        }

        const missedMessages = await messagingEngine.recoverMissedMessages({
          channelId,
          conversationId,
          lastSeq,
        });

        if (callback) {
          callback({
            success: true,
            messages: missedMessages,
            recoveredCount: missedMessages.length,
          });
        }
      } catch (err) {
        if (callback) callback({ error: err.message });
      }
    });

    // 7. Ephemeral Typing Events
    socket.on('typing:start', ({ channelId, conversationId }) => {
      const room = channelId ? `channel:${channelId}` : `conversation:${conversationId}`;
      presenceManager.startTyping(room, userId, user.displayName, io);
    });

    socket.on('typing:stop', ({ channelId, conversationId }) => {
      const room = channelId ? `channel:${channelId}` : `conversation:${conversationId}`;
      presenceManager.stopTyping(room, userId, io);
    });

    // 8. Presence Status Update
    socket.on('presence:update', ({ status, customStatus }) => {
      presenceManager.setStatus(userId, status, customStatus, io);
    });

    // 9. Read cursor update via socket
    socket.on('conversation:read', async ({ channelId, conversationId, seq }) => {
      try {
        await messagingEngine.markAsRead({
          userId,
          channelId,
          conversationId,
          seq,
        });
      } catch (err) {
        console.error('Socket conversation:read error:', err);
      }
    });

    // Disconnect event
    socket.on('disconnect', () => {
      presenceManager.removeConnection(socket.id, io);
    });
  });
};
