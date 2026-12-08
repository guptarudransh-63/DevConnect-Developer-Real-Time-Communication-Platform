import { create } from 'zustand';
import { api } from '../api/client.js';
import { socketClient } from '../socket/socket.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  checkAuth: async () => {
    try {
      set({ isLoading: true, error: null });
      const res = await api.get('/auth/me');
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
      socketClient.connect();
      return res.data.user;
    } catch (err) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return null;
    }
  },

  login: async ({ email, password }) => {
    try {
      set({ isLoading: true, error: null });
      const res = await api.post('/auth/login', { email, password });
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
      socketClient.connect();
      return res.data.user;
    } catch (err) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  register: async (userData) => {
    try {
      set({ isLoading: true, error: null });
      const res = await api.post('/auth/register', userData);
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
      socketClient.connect();
      return res.data.user;
    } catch (err) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('Logout error:', err.message);
    } finally {
      socketClient.disconnect();
      set({ user: null, isAuthenticated: false });
    }
  },

  updateProfile: async (updates) => {
    try {
      const res = await api.patch('/auth/profile', updates);
      set({ user: res.data.user });
      return res.data.user;
    } catch (err) {
      set({ error: err.message });
      throw err;
    }
  },

  updateStatus: async (status, customStatus) => {
    try {
      const res = await api.patch('/users/me/status', { status, customStatus });
      socketClient.updatePresence({ status, customStatus });
      const currentUser = get().user;
      if (currentUser) {
        set({
          user: {
            ...currentUser,
            presenceStatus: status || currentUser.presenceStatus,
            customStatus: customStatus !== undefined ? customStatus : currentUser.customStatus,
          },
        });
      }
      return res.data.presence;
    } catch (err) {
      console.error('Update status failed:', err);
    }
  },
}));
