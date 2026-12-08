import { create } from 'zustand';
import { api } from '../api/client.js';

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoadingNotifications: false,

  fetchNotifications: async () => {
    try {
      set({ isLoadingNotifications: true });
      const res = await api.get('/notifications');
      set({
        notifications: res.data.notifications || [],
        unreadCount: res.data.unreadCount || 0,
        isLoadingNotifications: false,
      });
    } catch (err) {
      set({ isLoadingNotifications: false });
    }
  },

  markRead: async (notificationId) => {
    try {
      await api.post(`/notifications/${notificationId}/read`);
      set(state => ({
        notifications: state.notifications.map(n =>
          n._id === notificationId ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(state.unreadCount - 1, 0),
      }));
    } catch (err) {
      console.error('Mark notification read error:', err);
    }
  },

  markAllRead: async () => {
    try {
      await api.post('/notifications/read-all');
      set(state => ({
        notifications: state.notifications.map(n => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  },

  addNotification: (notification) => {
    set(state => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },
}));
