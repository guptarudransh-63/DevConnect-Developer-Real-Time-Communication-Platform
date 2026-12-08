import { io } from 'socket.io-client';

class ResilientSocket {
  constructor() {
    this.socket = null;
    this.joinedRooms = new Set();
    this.listeners = new Map();
  }

  connect() {
    if (this.socket && this.socket.connected) return;

    this.socket = io('/', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      console.log('[DevConnect Socket] Connected:', this.socket.id);
      // Re-join active rooms after connection or reconnect
      for (const room of this.joinedRooms) {
        if (room.startsWith('channel:')) {
          this.joinChannel(room.replace('channel:', ''));
        } else if (room.startsWith('conversation:')) {
          this.joinConversation(room.replace('conversation:', ''));
        } else if (room.startsWith('server:')) {
          this.joinServer(room.replace('server:', ''));
        }
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[DevConnect Socket] Disconnected:', reason);
    });

    this.socket.on('connect_error', (err) => {
      console.warn('[DevConnect Socket] Connection error:', err.message);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.joinedRooms.clear();
    }
  }

  joinChannel(channelId) {
    if (!channelId) return;
    this.joinedRooms.add(`channel:${channelId}`);
    if (this.socket?.connected) {
      this.socket.emit('channel:join', { channelId });
    }
  }

  leaveChannel(channelId) {
    if (!channelId) return;
    this.joinedRooms.delete(`channel:${channelId}`);
    if (this.socket?.connected) {
      this.socket.emit('channel:leave', { channelId });
    }
  }

  joinConversation(conversationId) {
    if (!conversationId) return;
    this.joinedRooms.add(`conversation:${conversationId}`);
    if (this.socket?.connected) {
      this.socket.emit('conversation:join', { conversationId });
    }
  }

  leaveConversation(conversationId) {
    if (!conversationId) return;
    this.joinedRooms.delete(`conversation:${conversationId}`);
    if (this.socket?.connected) {
      this.socket.emit('conversation:leave', { conversationId });
    }
  }

  joinServer(serverId) {
    if (!serverId) return;
    this.joinedRooms.add(`server:${serverId}`);
    if (this.socket?.connected) {
      this.socket.emit('server:join', { serverId });
    }
  }

  leaveServer(serverId) {
    if (!serverId) return;
    this.joinedRooms.delete(`server:${serverId}`);
    if (this.socket?.connected) {
      this.socket.emit('server:leave', { serverId });
    }
  }

  sendMessage(payload) {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        return reject(new Error('Real-time connection is currently unavailable.'));
      }
      this.socket.emit('message:send', payload, (ack) => {
        if (ack?.error) {
          reject(new Error(ack.error));
        } else {
          resolve(ack);
        }
      });
    });
  }

  recoverMessages({ channelId, conversationId, lastSeq }) {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        return resolve({ messages: [] });
      }
      this.socket.emit('message:recover', { channelId, conversationId, lastSeq }, (res) => {
        if (res?.error) {
          reject(new Error(res.error));
        } else {
          resolve(res);
        }
      });
    });
  }

  startTyping({ channelId, conversationId }) {
    if (this.socket?.connected) {
      this.socket.emit('typing:start', { channelId, conversationId });
    }
  }

  stopTyping({ channelId, conversationId }) {
    if (this.socket?.connected) {
      this.socket.emit('typing:stop', { channelId, conversationId });
    }
  }

  updatePresence({ status, customStatus }) {
    if (this.socket?.connected) {
      this.socket.emit('presence:update', { status, customStatus });
    }
  }

  markRead({ channelId, conversationId, seq }) {
    if (this.socket?.connected) {
      this.socket.emit('conversation:read', { channelId, conversationId, seq });
    }
  }

  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(handler);

    if (this.socket) {
      this.socket.on(event, handler);
    }
  }

  off(event, handler) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(handler);
    }
    if (this.socket) {
      this.socket.off(event, handler);
    }
  }
}

export const socketClient = new ResilientSocket();
