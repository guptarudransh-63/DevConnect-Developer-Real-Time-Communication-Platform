import React from 'react';
import { useServerStore } from '../../stores/useServerStore.js';
import { useDMStore } from '../../stores/useDMStore.js';
import { useUIStore } from '../../stores/useUIStore.js';
import { Avatar } from '../common/Avatar.jsx';
import { Crown } from 'lucide-react';

export const MemberPanel = () => {
  const { members, currentServer } = useServerStore();
  const { startDM } = useDMStore();
  const { setActiveView } = useUIStore();

  if (!members || members.length === 0) return null;

  // Separate members by online and offline
  const onlineMembers = members.filter(m => m.user?.presenceStatus !== 'offline');
  const offlineMembers = members.filter(m => m.user?.presenceStatus === 'offline');

  const handleMemberClick = async (memberUser) => {
    try {
      await startDM(memberUser._id);
      setActiveView('dms');
    } catch (err) {
      console.error('Start DM error:', err);
    }
  };

  const renderMember = (m) => {
    const isOwner = currentServer?.ownerId === m.user?._id;
    return (
      <button
        key={m._id}
        onClick={() => handleMemberClick(m.user)}
        className="w-full flex items-center space-x-2.5 px-2 py-1.5 rounded hover:bg-devDark-700/60 transition group text-left"
      >
        <Avatar
          src={m.user?.avatarUrl}
          name={m.user?.displayName || m.user?.username || 'User'}
          size="sm"
          status={m.user?.presenceStatus || 'offline'}
        />
        <div className="truncate flex-1 min-w-0">
          <div className="flex items-center space-x-1">
            <span className="text-xs font-semibold text-devText-header group-hover:text-white truncate">
              {m.nickname || m.user?.displayName || m.user?.username}
            </span>
            {isOwner ? (
              <Crown size={12} className="text-status-idle flex-shrink-0" title="Server Owner" />
            ) : null}
          </div>
          {m.user?.customStatus ? (
            <div className="text-[10px] text-devText-muted truncate">
              {m.user.customStatus}
            </div>
          ) : null}
        </div>
      </button>
    );
  };

  return (
    <aside className="w-60 bg-devDark-800 h-full border-l border-devDark-900/50 flex flex-col p-3 space-y-4 select-none overflow-y-auto">
      {/* Online Section */}
      <div>
        <div className="text-[11px] font-bold text-devText-muted uppercase tracking-wider px-2 mb-1">
          Online — {onlineMembers.length}
        </div>
        <div className="space-y-0.5">
          {onlineMembers.map(renderMember)}
        </div>
      </div>

      {/* Offline Section */}
      {offlineMembers.length > 0 ? (
        <div>
          <div className="text-[11px] font-bold text-devText-muted uppercase tracking-wider px-2 mb-1">
            Offline — {offlineMembers.length}
          </div>
          <div className="space-y-0.5 opacity-70">
            {offlineMembers.map(renderMember)}
          </div>
        </div>
      ) : null}
    </aside>
  );
};
