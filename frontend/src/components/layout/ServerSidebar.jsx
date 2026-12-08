import React from 'react';
import { MessageSquare, Plus, Compass } from 'lucide-react';
import { useServerStore } from '../../stores/useServerStore.js';
import { useUIStore } from '../../stores/useUIStore.js';

export const ServerSidebar = () => {
  const { servers, currentServer, selectServer } = useServerStore();
  const { activeView, setActiveView, setCreateServerModal, setJoinServerModal } = useUIStore();

  const handleDMClick = () => {
    setActiveView('dms');
  };

  const handleServerClick = (server) => {
    setActiveView('channels');
    selectServer(server);
  };

  return (
    <aside className="w-[72px] bg-devDark-900 h-full flex flex-col items-center py-3 space-y-2 select-none flex-shrink-0 z-20">
      {/* Home / Direct Messages */}
      <div className="relative group flex items-center justify-center w-full">
        <div
          className={`absolute left-0 w-1 bg-white rounded-r transition-all duration-200 ${
            activeView === 'dms'
              ? 'h-10'
              : 'h-0 group-hover:h-5'
          }`}
        />
        <button
          onClick={handleDMClick}
          className={`w-12 h-12 flex items-center justify-center transition-all duration-200 group-hover:rounded-2xl ${
            activeView === 'dms'
              ? 'bg-brand-500 text-white rounded-2xl shadow-lg'
              : 'bg-devDark-700 text-devText-normal hover:bg-brand-500 hover:text-white rounded-3xl'
          }`}
          title="Direct Messages"
        >
          <MessageSquare size={24} />
        </button>
      </div>

      <div className="w-8 h-[2px] bg-devDark-600 rounded my-1" />

      {/* Server List */}
      <div className="flex-1 w-full overflow-y-auto overflow-x-hidden space-y-2 flex flex-col items-center">
        {servers.map((server) => {
          const isActive = activeView === 'channels' && currentServer?._id === server._id;
          const initials = server.name
            .split(' ')
            .map(w => w[0])
            .join('')
            .slice(0, 3)
            .toUpperCase();

          return (
            <div key={server._id} className="relative group flex items-center justify-center w-full">
              {/* Active Left Indicator Pill */}
              <div
                className={`absolute left-0 w-1 bg-white rounded-r transition-all duration-200 ${
                  isActive
                    ? 'h-10'
                    : 'h-0 group-hover:h-5'
                }`}
              />

              <button
                onClick={() => handleServerClick(server)}
                className={`w-12 h-12 flex items-center justify-center overflow-hidden font-bold transition-all duration-200 group-hover:rounded-2xl text-sm ${
                  isActive
                    ? 'bg-brand-500 text-white rounded-2xl ring-2 ring-brand-500/40 shadow-lg'
                    : 'bg-devDark-700 text-devText-normal hover:bg-brand-500 hover:text-white rounded-3xl'
                }`}
                title={server.name}
              >
                {server.iconUrl ? (
                  <img
                    src={server.iconUrl}
                    alt={server.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </button>
            </div>
          );
        })}

        {/* Add Server Button */}
        <div className="relative group flex items-center justify-center w-full pt-1">
          <button
            onClick={() => setCreateServerModal(true)}
            className="w-12 h-12 rounded-3xl group-hover:rounded-2xl bg-devDark-700 text-status-online hover:bg-status-online hover:text-white flex items-center justify-center transition-all duration-200"
            title="Create a Server"
          >
            <Plus size={22} />
          </button>
        </div>

        {/* Join Server by Invite Button */}
        <div className="relative group flex items-center justify-center w-full">
          <button
            onClick={() => setJoinServerModal(true)}
            className="w-12 h-12 rounded-3xl group-hover:rounded-2xl bg-devDark-700 text-devText-muted hover:bg-brand-500 hover:text-white flex items-center justify-center transition-all duration-200"
            title="Join Server with Invite"
          >
            <Compass size={22} />
          </button>
        </div>
      </div>
    </aside>
  );
};
