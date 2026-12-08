import { create } from 'zustand';
import { api } from '../api/client.js';
import { socketClient } from '../socket/socket.js';

export const useMessageStore = create((set, get) => ({
  messagesByRoom: {},      // roomId -> [Message]
  hasMoreByRoom: {},       // roomId -> Boolean
  unreadsByRoom: {},       // roomId -> { unreadCount: Number, lastReadSeq: Number }
  typingByRoom: {},        // roomId -> [ { userId, username } ]
  pinnedByRoom: {},        // channelId -> [Message]
  isLoadingHistory: false,

  fetchHistory: async (roomId, beforeSeq = null) => {
    try {
      set({ isLoadingHistory: true });
      const isChannel = roomId.startsWith('channel:');
      const targetId = roomId.split(':')[1];
      const url = isChannel
        ? `/channels/${targetId}/messages`
        : `/conversations/${targetId}/messages`;

      const params = { limit: 50 };
      if (beforeSeq) params.beforeSeq = beforeSeq;

      const res = await api.get(url, { params });
      const newMessages = res.data.messages || [];
      const hasMore = !!res.data.hasMore;

      const existing = get().messagesByRoom[roomId] || [];

      // Merge and deduplicate by _id and clientMsgId
      const map = new Map();
      existing.forEach(m => map.set(m._id || m.clientMsgId, m));
      newMessages.forEach(m => map.set(m._id || m.clientMsgId, m));

      const merged = Array.from(map.values()).sort((a, b) => a.seq - b.seq);

      set(state => ({
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: merged,
        },
        hasMoreByRoom: {
          ...state.hasMoreByRoom,
          [roomId]: hasMore,
        },
        isLoadingHistory: false,
      }));

      return merged;
    } catch (err) {
      set({ isLoadingHistory: false });
      console.error('Fetch history error:', err);
    }
  },

  sendMessage: async ({ roomId, clientMsgId, content, attachments = [], replyTo = null, currentUser }) => {
    const isChannel = roomId.startsWith('channel:');
    const targetId = roomId.split(':')[1];

    // 1. Optimistic message representation
    const optimisticMsg = {
      _id: `temp-${clientMsgId}`,
      clientMsgId,
      channelId: isChannel ? targetId : null,
      conversationId: isChannel ? null : targetId,
      senderId: currentUser,
      content,
      attachments,
      replyTo,
      seq: 999999999, // placeholder before server assigns monotonic sequence
      createdAt: new Date().toISOString(),
      status: 'sending', // sending -> persisted
      reactions: [],
      isDeleted: false,
    };

    set(state => {
      const existing = state.messagesByRoom[roomId] || [];
      return {
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: [...existing, optimisticMsg],
        },
      };
    });

    try {
      // 2. Dispatch over Socket.IO with acknowledgment
      const payload = {
        clientMsgId,
        content,
        attachments,
        replyTo: replyTo?._id || replyTo || null,
        ...(isChannel ? { channelId: targetId } : { conversationId: targetId }),
      };

      const ack = await socketClient.sendMessage(payload);

      if (ack?.status === 'persisted' && ack.message) {
        // 3. Replace optimistic message with canonical persisted message
        set(state => {
          const currentList = state.messagesByRoom[roomId] || [];
          const replaced = currentList.map(m =>
            m.clientMsgId === clientMsgId ? { ...ack.message, status: 'persisted' } : m
          );
          // Sort by authoritative server sequence
          replaced.sort((a, b) => a.seq - b.seq);

          return {
            messagesByRoom: {
              ...state.messagesByRoom,
              [roomId]: replaced,
            },
          };
        });
      }
    } catch (err) {
      // Fallback to REST endpoint if socket temporarily unavailable
      try {
        const url = isChannel ? `/channels/${targetId}/messages` : `/conversations/${targetId}/messages`;
        const res = await api.post(url, {
          clientMsgId,
          content,
          attachments,
          replyTo: replyTo?._id || replyTo || null,
        });

        const persisted = res.data.message;
        set(state => {
          const currentList = state.messagesByRoom[roomId] || [];
          const replaced = currentList.map(m =>
            m.clientMsgId === clientMsgId ? { ...persisted, status: 'persisted' } : m
          );
          replaced.sort((a, b) => a.seq - b.seq);
          return {
            messagesByRoom: {
              ...state.messagesByRoom,
              [roomId]: replaced,
            },
          };
        });
      } catch (restErr) {
        // Mark optimistic message as failed
        set(state => {
          const currentList = state.messagesByRoom[roomId] || [];
          const marked = currentList.map(m =>
            m.clientMsgId === clientMsgId ? { ...m, status: 'failed' } : m
          );
          return {
            messagesByRoom: {
              ...state.messagesByRoom,
              [roomId]: marked,
            },
          };
        });
        throw restErr;
      }
    }
  },

  handleIncomingMessage: (message) => {
    const roomId = message.channelId
      ? `channel:${message.channelId}`
      : `conversation:${message.conversationId}`;

    set(state => {
      const currentList = state.messagesByRoom[roomId] || [];

      // Check if already exists (optimistic or duplicate)
      const existingIdx = currentList.findIndex(
        m => m._id === message._id || (m.clientMsgId && m.clientMsgId === message.clientMsgId)
      );

      let updatedList;
      if (existingIdx > -1) {
        updatedList = [...currentList];
        updatedList[existingIdx] = { ...message, status: 'persisted' };
      } else {
        updatedList = [...currentList, { ...message, status: 'persisted' }];
      }

      updatedList.sort((a, b) => a.seq - b.seq);

      return {
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: updatedList,
        },
      };
    });
  },

  handleMessageUpdated: (updatedMessage) => {
    const roomId = updatedMessage.channelId
      ? `channel:${updatedMessage.channelId}`
      : `conversation:${updatedMessage.conversationId}`;

    set(state => {
      const list = state.messagesByRoom[roomId] || [];
      const updated = list.map(m => (m._id === updatedMessage._id ? updatedMessage : m));
      return {
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: updated,
        },
      };
    });
  },

  handleMessageDeleted: ({ messageId, channelId, conversationId, content }) => {
    const roomId = channelId ? `channel:${channelId}` : `conversation:${conversationId}`;
    set(state => {
      const list = state.messagesByRoom[roomId] || [];
      const updated = list.map(m => {
        if (m._id === messageId) {
          return { ...m, isDeleted: true, content, attachments: [] };
        }
        return m;
      });
      return {
        messagesByRoom: {
          ...state.messagesByRoom,
          [roomId]: updated,
        },
      };
    });
  },

  handleReactionUpdated: ({ messageId, reactions }) => {
    set(state => {
      const newMessagesByRoom = { ...state.messagesByRoom };
      for (const roomId in newMessagesByRoom) {
        newMessagesByRoom[roomId] = newMessagesByRoom[roomId].map(m => {
          if (m._id === messageId) {
            return { ...m, reactions };
          }
          return m;
        });
      }
      return { messagesByRoom: newMessagesByRoom };
    });
  },

  handleTypingUpdated: ({ roomId, users }) => {
    set(state => ({
      typingByRoom: {
        ...state.typingByRoom,
        [roomId]: users || [],
      },
    }));
  },

  toggleReaction: async (messageId, emoji) => {
    try {
      const res = await api.post(`/messages/${messageId}/reactions`, { emoji });
      get().handleReactionUpdated({ messageId, reactions: res.data.reactions });
    } catch (err) {
      console.error('Toggle reaction error:', err);
    }
  },

  editMessage: async (messageId, content) => {
    try {
      const res = await api.patch(`/messages/${messageId}`, { content });
      get().handleMessageUpdated(res.data.message);
    } catch (err) {
      console.error('Edit message error:', err);
      throw err;
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await api.delete(`/messages/${messageId}`);
    } catch (err) {
      console.error('Delete message error:', err);
      throw err;
    }
  },

  togglePin: async (messageId) => {
    try {
      const res = await api.post(`/messages/${messageId}/pin`);
      get().handleMessageUpdated(res.data.message);
    } catch (err) {
      console.error('Toggle pin error:', err);
      throw err;
    }
  },

  fetchPinned: async (channelId) => {
    try {
      const res = await api.get(`/channels/${channelId}/pins`);
      set(state => ({
        pinnedByRoom: {
          ...state.pinnedByRoom,
          [channelId]: res.data.pins || [],
        },
      }));
    } catch (err) {
      console.error('Fetch pins error:', err);
    }
  },

  markRead: async (roomId, seq) => {
    if (!seq) return;
    try {
      const isChannel = roomId.startsWith('channel:');
      const targetId = roomId.split(':')[1];
      const url = isChannel ? `/channels/${targetId}/read` : `/conversations/${targetId}/read`;

      await api.post(url, { seq });
      socketClient.markRead({
        ...(isChannel ? { channelId: targetId } : { conversationId: targetId }),
        seq,
      });

      set(state => ({
        unreadsByRoom: {
          ...state.unreadsByRoom,
          [roomId]: { unreadCount: 0, lastReadSeq: seq },
        },
      }));
    } catch (err) {
      console.error('Mark read error:', err);
    }
  },

  fetchUnread: async (roomId) => {
    try {
      const isChannel = roomId.startsWith('channel:');
      const targetId = roomId.split(':')[1];
      if (!isChannel) return;

      const res = await api.get(`/channels/${targetId}/unread`);
      set(state => ({
        unreadsByRoom: {
          ...state.unreadsByRoom,
          [roomId]: {
            unreadCount: res.data.unreadCount,
            lastReadSeq: res.data.lastReadSeq,
          },
        },
      }));
    } catch (err) {
      // Ignored
    }
  },

  recoverRoom: async (roomId) => {
    const isChannel = roomId.startsWith('channel:');
    const targetId = roomId.split(':')[1];
    const messages = get().messagesByRoom[roomId] || [];
    const lastSeq = messages.length > 0 ? messages[messages.length - 1].seq : 0;

    try {
      const res = await socketClient.recoverMessages({
        channelId: isChannel ? targetId : null,
        conversationId: isChannel ? null : targetId,
        lastSeq,
      });

      if (res?.messages && res.messages.length > 0) {
        res.messages.forEach(m => get().handleIncomingMessage(m));
      }
    } catch (err) {
      console.warn('Recovery error for room:', roomId, err);
    }
  },
}));
