import { User } from '../models/User.js';

class PresenceManager {
  constructor() {
    // userId -> Set<socketId>
    this.userSockets = new Map();
    // socketId -> userId
    this.socketToUser = new Map();
    // userId -> { status: 'online' | 'idle' | 'dnd' | 'offline', customStatus: string, lastSeen: Date }
    this.userPresence = new Map();
    // channelId -> Map<userId, { username: string, expiresAt: number, timer: Timeout }>
    this.channelTyping = new Map();
  }

  addConnection(userId, socketId, io) {
    const uid = userId.toString();
    if (!this.userSockets.has(uid)) {
      this.userSockets.set(uid, new Set());
    }
    const sockets = this.userSockets.get(uid);
    const wasOffline = sockets.size === 0;
    sockets.add(socketId);
    this.socketToUser.set(socketId, uid);

    if (wasOffline) {
      const existing = this.userPresence.get(uid) || { status: 'online', customStatus: '', lastSeen: new Date() };
      existing.status = existing.status === 'offline' ? 'online' : existing.status;
      existing.lastSeen = new Date();
      this.userPresence.set(uid, existing);

      // Async update in DB without blocking
      User.findByIdAndUpdate(uid, { presenceStatus: existing.status }).catch(() => {});

      if (io) {
        io.emit('presence:updated', {
          userId: uid,
          status: existing.status,
          customStatus: existing.customStatus,
        });
      }
    }
  }

  removeConnection(socketId, io) {
    const uid = this.socketToUser.get(socketId);
    if (!uid) return;

    this.socketToUser.delete(socketId);
    const sockets = this.userSockets.get(uid);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.userSockets.delete(uid);
        const presence = this.userPresence.get(uid) || { status: 'offline', customStatus: '', lastSeen: new Date() };
        presence.status = 'offline';
        presence.lastSeen = new Date();
        this.userPresence.set(uid, presence);

        User.findByIdAndUpdate(uid, { presenceStatus: 'offline' }).catch(() => {});

        if (io) {
          io.emit('presence:updated', {
            userId: uid,
            status: 'offline',
            customStatus: presence.customStatus,
          });
        }
      }
    }
  }

  setStatus(userId, status, customStatus, io) {
    const uid = userId.toString();
    const current = this.userPresence.get(uid) || { status: 'online', customStatus: '', lastSeen: new Date() };
    if (status) current.status = status;
    if (customStatus !== undefined) current.customStatus = customStatus;
    current.lastSeen = new Date();
    this.userPresence.set(uid, current);

    User.findByIdAndUpdate(uid, {
      presenceStatus: current.status,
      customStatus: current.customStatus,
    }).catch(() => {});

    if (io) {
      io.emit('presence:updated', {
        userId: uid,
        status: current.status,
        customStatus: current.customStatus,
      });
    }

    return current;
  }

  getUserPresence(userId) {
    const uid = userId.toString();
    const sockets = this.userSockets.get(uid);
    const isConnected = sockets && sockets.size > 0;
    const stored = this.userPresence.get(uid);

    if (!isConnected) {
      return { status: 'offline', customStatus: stored?.customStatus || '', lastSeen: stored?.lastSeen || null };
    }
    return stored || { status: 'online', customStatus: '', lastSeen: new Date() };
  }

  getAllPresences() {
    const result = {};
    for (const [uid, presence] of this.userPresence.entries()) {
      const sockets = this.userSockets.get(uid);
      result[uid] = {
        status: (sockets && sockets.size > 0) ? presence.status : 'offline',
        customStatus: presence.customStatus,
      };
    }
    return result;
  }

  // --- Ephemeral Typing ---

  startTyping(roomId, userId, username, io) {
    if (!this.channelTyping.has(roomId)) {
      this.channelTyping.set(roomId, new Map());
    }
    const roomMap = this.channelTyping.get(roomId);

    // Clear existing timer if any
    if (roomMap.has(userId)) {
      clearTimeout(roomMap.get(userId).timer);
    }

    const timer = setTimeout(() => {
      this.stopTyping(roomId, userId, io);
    }, 5000); // Auto-expire typing after 5 seconds

    roomMap.set(userId, {
      username,
      expiresAt: Date.now() + 5000,
      timer,
    });

    this.broadcastTyping(roomId, io);
  }

  stopTyping(roomId, userId, io) {
    const roomMap = this.channelTyping.get(roomId);
    if (!roomMap) return;

    if (roomMap.has(userId)) {
      clearTimeout(roomMap.get(userId).timer);
      roomMap.delete(userId);
      this.broadcastTyping(roomId, io);
    }
  }

  broadcastTyping(roomId, io) {
    const roomMap = this.channelTyping.get(roomId);
    const typingUsers = [];
    if (roomMap) {
      for (const [uid, data] of roomMap.entries()) {
        typingUsers.push({ userId: uid, username: data.username });
      }
    }
    if (io) {
      io.to(roomId).emit('typing:updated', {
        roomId,
        users: typingUsers,
      });
    }
  }
}

export const presenceManager = new PresenceManager();
