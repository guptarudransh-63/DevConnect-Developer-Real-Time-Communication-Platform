import { create } from 'zustand';

export const usePresenceStore = create((set) => ({
  presences: {}, // userId -> { status, customStatus }

  updatePresence: ({ userId, status, customStatus }) => {
    set(state => ({
      presences: {
        ...state.presences,
        [userId]: {
          status,
          customStatus: customStatus !== undefined ? customStatus : state.presences[userId]?.customStatus || '',
        },
      },
    }));
  },

  getPresence: (userId, defaultPresence = 'offline') => {
    return (usePresenceStore.getState().presences[userId]?.status) || defaultPresence;
  },
}));
