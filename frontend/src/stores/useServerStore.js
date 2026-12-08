import { create } from 'zustand';
import { api } from '../api/client.js';
import { socketClient } from '../socket/socket.js';

export const useServerStore = create((set, get) => ({
  servers: [],
  currentServer: null,
  channels: [],
  currentChannel: null,
  members: [],
  roles: [],
  permissions: [],
  isOwner: false,
  isLoadingServers: false,

  fetchServers: async () => {
    try {
      set({ isLoadingServers: true });
      const res = await api.get('/servers');
      const servers = res.data.servers || [];
      set({ servers, isLoadingServers: false });

      // If no server selected and servers exist, auto-select first
      if (!get().currentServer && servers.length > 0) {
        await get().selectServer(servers[0]);
      }
      return servers;
    } catch (err) {
      set({ isLoadingServers: false });
      console.error('Fetch servers error:', err);
    }
  },

  selectServer: async (server) => {
    try {
      if (!server) {
        set({ currentServer: null, channels: [], currentChannel: null, members: [] });
        return;
      }

      set({ currentServer: server });
      socketClient.joinServer(server._id);

      // Fetch server details (channels, roles, permissions)
      const detailsRes = await api.get(`/servers/${server._id}`);
      const { channels, roles, permissions, isOwner } = detailsRes.data;

      set({
        channels: channels || [],
        roles: roles || [],
        permissions: permissions || [],
        isOwner: !!isOwner,
      });

      // Fetch members
      const membersRes = await api.get(`/servers/${server._id}/members`);
      set({ members: membersRes.data.members || [] });

      // Auto-select first text channel or defaultChannel
      if (channels && channels.length > 0) {
        const defaultCh = channels.find(c => c._id === server.defaultChannelId) || channels[0];
        get().selectChannel(defaultCh);
      } else {
        set({ currentChannel: null });
      }
    } catch (err) {
      console.error('Select server error:', err);
    }
  },

  selectChannel: (channel) => {
    const previous = get().currentChannel;
    if (previous && previous._id !== channel?._id) {
      socketClient.leaveChannel(previous._id);
    }

    if (channel) {
      socketClient.joinChannel(channel._id);
    }

    set({ currentChannel: channel });
  },

  createServer: async (serverData) => {
    const res = await api.post('/servers', serverData);
    const newServer = res.data.server;
    set(state => ({
      servers: [...state.servers, newServer],
    }));
    await get().selectServer(newServer);
    return newServer;
  },

  createChannel: async (serverId, channelData) => {
    const res = await api.post(`/channels/server/${serverId}`, channelData);
    const newChannel = res.data.channel;
    set(state => ({
      channels: [...state.channels, newChannel],
    }));
    get().selectChannel(newChannel);
    return newChannel;
  },

  joinServer: async (code) => {
    const res = await api.post(`/servers/invitations/${code}/redeem`);
    await get().fetchServers();
    if (res.data.server) {
      await get().selectServer(res.data.server);
    }
    return res.data;
  },

  leaveServer: async (serverId) => {
    await api.post(`/servers/${serverId}/leave`);
    socketClient.leaveServer(serverId);
    const remaining = get().servers.filter(s => s._id !== serverId);
    set({ servers: remaining });
    if (get().currentServer?._id === serverId) {
      if (remaining.length > 0) {
        get().selectServer(remaining[0]);
      } else {
        set({ currentServer: null, channels: [], currentChannel: null });
      }
    }
  },

  deleteServer: async (serverId) => {
    await api.delete(`/servers/${serverId}`);
    socketClient.leaveServer(serverId);
    const remaining = get().servers.filter(s => s._id !== serverId);
    set({ servers: remaining });
    if (get().currentServer?._id === serverId) {
      if (remaining.length > 0) {
        get().selectServer(remaining[0]);
      } else {
        set({ currentServer: null, channels: [], currentChannel: null });
      }
    }
  },

  refreshMembers: async (serverId) => {
    if (!serverId) return;
    const res = await api.get(`/servers/${serverId}/members`);
    set({ members: res.data.members || [] });
  },
}));
