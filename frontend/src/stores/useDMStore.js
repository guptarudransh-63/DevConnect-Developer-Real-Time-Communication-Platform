import { create } from 'zustand';
import { api } from '../api/client.js';
import { socketClient } from '../socket/socket.js';

export const useDMStore = create((set, get) => ({
  conversations: [],
  currentConversation: null,
  isLoadingDMs: false,

  fetchConversations: async () => {
    try {
      set({ isLoadingDMs: true });
      const res = await api.get('/conversations');
      const convs = res.data.conversations || [];
      set({ conversations: convs, isLoadingDMs: false });
      return convs;
    } catch (err) {
      set({ isLoadingDMs: false });
      console.error('Fetch conversations error:', err);
    }
  },

  selectConversation: (conv) => {
    const previous = get().currentConversation;
    if (previous && previous._id !== conv?._id) {
      socketClient.leaveConversation(previous._id);
    }

    if (conv) {
      socketClient.joinConversation(conv._id);
    }

    set({ currentConversation: conv });
  },

  startDM: async (recipientId) => {
    try {
      const res = await api.post('/conversations', { recipientId });
      const conversation = res.data.conversation;
      await get().fetchConversations();
      get().selectConversation(conversation);
      return conversation;
    } catch (err) {
      console.error('Start DM error:', err);
      throw err;
    }
  },
}));
