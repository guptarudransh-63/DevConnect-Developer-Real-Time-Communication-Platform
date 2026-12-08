import React, { useState } from 'react';
import {
  Hash,
  Volume2,
  ChevronDown,
  Plus,
  Settings,
  UserPlus,
  Trash2,
  LogOut,
  Mic,
  Headphones,
} from 'lucide-react';
import { useServerStore } from '../../stores/useServerStore.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { useUIStore } from '../../stores/useUIStore.js';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { Avatar } from '../common/Avatar.jsx';

export const ChannelSidebar = () => {
  const { currentServer, channels, currentChannel, selectChannel, leaveServer, deleteServer, isOwner, permissions } = useServerStore();
  const { user } = useAuthStore();
  const { setCreateChannelModal, setServerSettingsModal, setUserSettingsModal, setJoinServerModal } = useUIStore();
  const { unreadsByRoom } = useMessageStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState({});

  if (!currentServer) {
    return (
      <div className="w-60 bg-devDark-800 h-full flex flex-col items-center justify-center p-4 text-center text-devText-muted text-sm">
        <p>Select or create a server to start chatting.</p>
      </div>
    );
  }

  // Group channels by category
  const categories = channels.reduce((acc, ch) => {
    const cat = ch.category || 'TEXT CHANNELS';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ch);
    return acc;
  }, {});

  const toggleCategory = (cat) => {
    setCollapsedCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const canManageChannels = isOwner || permissions.includes('MANAGE_CHANNELS') || permissions.includes('ADMINISTRATOR');
  const canManageServer = isOwner || permissions.includes('MANAGE_SERVER') || permissions.includes('ADMINISTRATOR');

  return (
    <div className="w-60 bg-devDark-800 h-full flex flex-col select-none relative z-10 border-r border-devDark-900/50">
      {/* Server Header Dropdown */}
      <div className="relative">
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="w-full h-12 px-4 flex items-center justify-between font-bold text-devText-header border-b border-devDark-900/80 hover:bg-devDark-700/60 transition shadow-sm"
        >
          <span className="truncate">{currentServer.name}</span>
          <ChevronDown
            size={18}
            className={`transition-transform duration-200 text-devText-muted ${menuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {/* Dropdown Menu */}
        {menuOpen ? (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute top-14 left-2 right-2 bg-devDark-950 border border-devDark-700 rounded-lg p-1.5 shadow-xl z-40 space-y-0.5 text-sm">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setServerSettingsModal(true);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-brand-500 hover:bg-brand-500 hover:text-white transition font-medium"
              >
                <span>Invite People</span>
                <UserPlus size={16} />
              </button>

              {canManageServer ? (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setServerSettingsModal(true);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-devText-normal hover:bg-brand-500 hover:text-white transition"
                >
                  <span>Server Settings</span>
                  <Settings size={16} />
                </button>
              ) : null}

              {canManageChannels ? (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setCreateChannelModal(true);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-devText-normal hover:bg-brand-500 hover:text-white transition"
                >
                  <span>Create Channel</span>
                  <Plus size={16} />
                </button>
              ) : null}

              <div className="h-[1px] bg-devDark-700 my-1" />

              {isOwner ? (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (window.confirm('Are you sure you want to permanently delete this server?')) {
                      deleteServer(currentServer._id);
                    }
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-status-dnd hover:bg-status-dnd hover:text-white transition font-medium"
                >
                  <span>Delete Server</span>
                  <Trash2 size={16} />
                </button>
              ) : (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (window.confirm('Leave this server?')) {
                      leaveServer(currentServer._id);
                    }
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded text-status-dnd hover:bg-status-dnd hover:text-white transition"
                >
                  <span>Leave Server</span>
                  <LogOut size={16} />
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>

      {/* Channels List */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {Object.entries(categories).map(([category, chList]) => {
          const isCollapsed = !!collapsedCategories[category];
          return (
            <div key={category} className="space-y-0.5">
              {/* Category Header */}
              <div className="flex items-center justify-between px-1 text-xs font-bold text-devText-muted tracking-wider group uppercase">
                <button
                  onClick={() => toggleCategory(category)}
                  className="flex items-center space-x-1 hover:text-devText-normal transition"
                >
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`}
                  />
                  <span>{category}</span>
                </button>
                {canManageChannels ? (
                  <button
                    onClick={() => setCreateChannelModal(true)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-devText-header transition"
                    title="Create Channel"
                  >
                    <Plus size={14} />
                  </button>
                ) : null}
              </div>

              {/* Channels */}
              {!isCollapsed ? (
                <div className="space-y-0.5 pt-1">
                  {chList.map((channel) => {
                    const isActive = currentChannel?._id === channel._id;
                    const unread = unreadsByRoom[`channel:${channel._id}`]?.unreadCount || 0;

                    return (
                      <button
                        key={channel._id}
                        onClick={() => selectChannel(channel)}
                        className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition group ${
                          isActive
                            ? 'bg-devDark-600/70 text-devText-header font-semibold'
                            : 'text-devText-muted hover:bg-devDark-700/60 hover:text-devText-normal'
                        }`}
                      >
                        <div className="flex items-center space-x-2 truncate">
                          {channel.type === 'voice' ? (
                            <Volume2 size={18} className="text-devText-muted flex-shrink-0" />
                          ) : (
                            <Hash size={18} className="text-devText-muted flex-shrink-0" />
                          )}
                          <span className="truncate">{channel.name}</span>
                        </div>

                        {unread > 0 ? (
                          <span className="bg-brand-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                            {unread}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* User Footer Panel */}
      {user ? (
        <div className="h-14 bg-devDark-850 px-2 flex items-center justify-between border-t border-devDark-900/60">
          <div
            onClick={() => setUserSettingsModal(true)}
            className="flex items-center space-x-2 p-1 rounded-md hover:bg-devDark-700/70 cursor-pointer flex-1 min-w-0 mr-1 transition"
          >
            <Avatar
              src={user.avatarUrl}
              name={user.displayName || user.username}
              size="sm"
              status={user.presenceStatus || 'online'}
            />
            <div className="flex flex-col truncate leading-tight">
              <span className="text-xs font-bold text-devText-header truncate">
                {user.displayName}
              </span>
              <span className="text-[10px] text-devText-muted truncate">
                {user.customStatus || `@${user.username}`}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-0.5 text-devText-muted">
            <button
              onClick={() => setUserSettingsModal(true)}
              className="p-1.5 rounded hover:bg-devDark-700 hover:text-devText-normal transition"
              title="User Settings"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
