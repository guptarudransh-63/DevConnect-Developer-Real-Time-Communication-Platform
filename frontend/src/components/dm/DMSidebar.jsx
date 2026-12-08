import React, { useEffect, useState } from 'react';
import { Search, UserPlus, Settings, MessageSquare } from 'lucide-react';
import { useDMStore } from '../../stores/useDMStore.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { useUIStore } from '../../stores/useUIStore.js';
import { Avatar } from '../common/Avatar.jsx';
import { api } from '../../api/client.js';

export const DMSidebar = () => {
  const { conversations, currentConversation, selectConversation, fetchConversations, startDM } = useDMStore();
  const { user } = useAuthStore();
  const { setUserSettingsModal } = useUIStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await api.get(`/users/search?q=${encodeURIComponent(searchQuery)}`);
        setSearchResults(res.data.users || []);
      } catch (err) {
        console.error('User search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleStartDM = async (otherUser) => {
    await startDM(otherUser._id);
    setSearchQuery('');
    setSearchResults([]);
  };

  return (
    <div className="w-60 bg-devDark-800 h-full flex flex-col select-none relative z-10 border-r border-devDark-900/50">
      {/* Search Header */}
      <div className="h-12 px-3 border-b border-devDark-900/80 flex items-center">
        <div className="relative w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find or start a conversation"
            className="w-full bg-devDark-950 text-xs text-devText-normal pl-8 pr-2 py-1.5 rounded placeholder-devText-muted focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <Search size={14} className="absolute left-2.5 top-2 text-devText-muted" />
        </div>
      </div>

      {/* Conversations / Search Results List */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {searchQuery.trim() ? (
          <div>
            <div className="text-[11px] font-bold text-devText-muted uppercase tracking-wider px-2 py-1">
              Users Found
            </div>
            {isSearching ? (
              <div className="text-xs text-devText-muted p-2">Searching...</div>
            ) : searchResults.length === 0 ? (
              <div className="text-xs text-devText-muted p-2">No users found.</div>
            ) : (
              searchResults.map((u) => (
                <button
                  key={u._id}
                  onClick={() => handleStartDM(u)}
                  className="w-full flex items-center space-x-2.5 px-2 py-1.5 rounded-md text-sm hover:bg-devDark-700/60 transition group text-left"
                >
                  <Avatar
                    src={u.avatarUrl}
                    name={u.displayName || u.username}
                    size="sm"
                    status={u.presenceStatus || 'offline'}
                  />
                  <div className="truncate flex-1">
                    <div className="font-medium text-devText-header text-xs truncate">
                      {u.displayName}
                    </div>
                    <div className="text-[10px] text-devText-muted truncate">
                      @{u.username}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div>
            <div className="text-[11px] font-bold text-devText-muted uppercase tracking-wider px-2 py-1">
              Direct Messages
            </div>

            {conversations.length === 0 ? (
              <div className="text-xs text-devText-muted p-3 text-center">
                No conversations yet. Search for a user above to send a direct message!
              </div>
            ) : (
              conversations.map((conv) => {
                const other = conv.otherUser || conv.participants.find(p => p._id !== user?._id);
                const isActive = currentConversation?._id === conv._id;

                return (
                  <button
                    key={conv._id}
                    onClick={() => selectConversation(conv)}
                    className={`w-full flex items-center justify-between px-2 py-2 rounded-md text-sm transition group text-left ${
                      isActive
                        ? 'bg-devDark-600/70 text-devText-header'
                        : 'text-devText-muted hover:bg-devDark-700/60 hover:text-devText-normal'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 flex-1 mr-1">
                      <Avatar
                        src={other?.avatarUrl}
                        name={other?.displayName || other?.username || 'User'}
                        size="sm"
                        status={other?.presenceStatus || 'offline'}
                      />
                      <div className="truncate flex-1">
                        <div className="font-medium text-xs text-devText-header truncate">
                          {other?.displayName || other?.username || 'User'}
                        </div>
                        <div className="text-[10px] text-devText-muted truncate">
                          {other?.customStatus || (conv.lastMessage?.content ? conv.lastMessage.content : 'Direct message')}
                        </div>
                      </div>
                    </div>

                    {conv.unreadCount > 0 ? (
                      <span className="bg-brand-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                        {conv.unreadCount}
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        )}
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
