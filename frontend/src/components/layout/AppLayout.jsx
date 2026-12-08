import React from 'react';
import { ServerSidebar } from './ServerSidebar.jsx';
import { ChannelSidebar } from './ChannelSidebar.jsx';
import { DMSidebar } from '../dm/DMSidebar.jsx';
import { ChatArea } from '../chat/ChatArea.jsx';
import { MemberPanel } from '../chat/MemberPanel.jsx';
import { useUIStore } from '../../stores/useUIStore.js';

import { CreateServerModal } from '../modals/CreateServerModal.jsx';
import { JoinServerModal } from '../modals/JoinServerModal.jsx';
import { CreateChannelModal } from '../modals/CreateChannelModal.jsx';
import { ServerSettingsModal } from '../modals/ServerSettingsModal.jsx';
import { UserSettingsModal } from '../modals/UserSettingsModal.jsx';
import { SearchModal } from '../modals/SearchModal.jsx';
import { PinnedDrawer } from '../modals/PinnedDrawer.jsx';

export const AppLayout = () => {
  const { activeView, memberPanel } = useUIStore();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-devDark-900">
      {/* Leftmost Server Bar */}
      <ServerSidebar />

      {/* Secondary Sidebar (Channels or DMs) */}
      {activeView === 'channels' ? <ChannelSidebar /> : <DMSidebar />}

      {/* Main Chat Workspace */}
      <ChatArea />

      {/* Optional Member Panel in Channel View */}
      {activeView === 'channels' && memberPanel ? <MemberPanel /> : null}

      {/* Modals & Overlays */}
      <CreateServerModal />
      <JoinServerModal />
      <CreateChannelModal />
      <ServerSettingsModal />
      <UserSettingsModal />
      <SearchModal />
      <PinnedDrawer />
    </div>
  );
};
