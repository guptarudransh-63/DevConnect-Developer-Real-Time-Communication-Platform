import { create } from 'zustand';

export const useUIStore = create((set) => ({
  activeView: 'channels', // 'channels' | 'dms'
  setActiveView: (view) => set({ activeView: view }),

  // Modals & Panels
  createServerModal: false,
  setCreateServerModal: (open) => set({ createServerModal: open }),

  joinServerModal: false,
  setJoinServerModal: (open) => set({ joinServerModal: open }),

  createChannelModal: false,
  setCreateChannelModal: (open) => set({ createChannelModal: open }),

  serverSettingsModal: false,
  setServerSettingsModal: (open) => set({ serverSettingsModal: open }),

  userSettingsModal: false,
  setUserSettingsModal: (open) => set({ userSettingsModal: open }),

  searchModal: false,
  setSearchModal: (open) => set({ searchModal: open }),

  pinnedDrawer: false,
  setPinnedDrawer: (open) => set({ pinnedDrawer: open }),

  memberPanel: true,
  toggleMemberPanel: () => set(state => ({ memberPanel: !state.memberPanel })),

  mobileNavOpen: false,
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
}));
