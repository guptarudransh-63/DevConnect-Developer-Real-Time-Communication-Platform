import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useServerStore } from '../../stores/useServerStore.js';
import { api } from '../../api/client.js';
import { Search, Hash, Clock, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { Avatar } from '../common/Avatar.jsx';

export const SearchModal = () => {
  const { searchModal, setSearchModal } = useUIStore();
  const { currentChannel, currentServer } = useServerStore();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('channel'); // 'channel' | 'server'
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setTotal(0);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const params = {
          q: query.trim(),
        };
        if (scope === 'channel' && currentChannel) {
          params.channelId = currentChannel._id;
        } else if (scope === 'server' && currentServer) {
          params.serverId = currentServer._id;
        }

        const res = await api.get('/search/messages', { params });
        setResults(res.data.results || []);
        setTotal(res.data.total || 0);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, scope, currentChannel, currentServer]);

  const handleJumpToMessage = (msgId) => {
    setSearchModal(false);
    const element = document.getElementById(`msg-${msgId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('bg-brand-500/20');
      setTimeout(() => element.classList.remove('bg-brand-500/20'), 2500);
    }
  };

  return (
    <Modal
      isOpen={searchModal}
      onClose={() => setSearchModal(false)}
      title="Search Messages"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Search Bar & Scope Filters */}
        <div className="space-y-2">
          <div className="relative">
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by keywords, code, or phrases..."
              className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal pl-9 pr-3 py-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            <Search size={18} className="absolute left-3 top-3 text-devText-muted" />
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="text-devText-muted">Search in:</span>
            <button
              type="button"
              onClick={() => setScope('channel')}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                scope === 'channel'
                  ? 'bg-brand-500 text-white'
                  : 'bg-devDark-850 text-devText-muted hover:bg-devDark-700'
              }`}
            >
              #{currentChannel?.name || 'Current Channel'}
            </button>
            <button
              type="button"
              onClick={() => setScope('server')}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                scope === 'server'
                  ? 'bg-brand-500 text-white'
                  : 'bg-devDark-850 text-devText-muted hover:bg-devDark-700'
              }`}
            >
              Entire Server
            </button>
          </div>
        </div>

        {/* Results List */}
        <div className="min-h-[250px] max-h-[400px] overflow-y-auto space-y-2 pr-1">
          {isLoading ? (
            <div className="text-center py-10 text-xs text-devText-muted">
              Searching messages...
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-10 text-xs text-devText-muted">
              {query ? 'No matching messages found.' : 'Type above to search through messages.'}
            </div>
          ) : (
            results.map((msg) => (
              <div
                key={msg._id}
                onClick={() => handleJumpToMessage(msg._id)}
                className="p-3 bg-devDark-850 border border-devDark-600/70 rounded-xl hover:border-brand-500/50 hover:bg-devDark-700/50 transition cursor-pointer flex flex-col space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <Avatar
                      src={msg.senderId?.avatarUrl}
                      name={msg.senderId?.displayName || 'User'}
                      size="sm"
                    />
                    <span className="font-semibold text-devText-header">
                      {msg.senderId?.displayName || msg.senderId?.username}
                    </span>
                    {msg.channelId ? (
                      <span className="text-devText-muted flex items-center space-x-0.5">
                        <Hash size={12} />
                        <span>{msg.channelId.name}</span>
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[10px] text-devText-muted">
                    {format(new Date(msg.createdAt), 'MM/dd/yyyy h:mm a')}
                  </span>
                </div>

                {/* Highlighted snippet */}
                <div
                  className="text-xs text-devText-normal pl-9"
                  dangerouslySetInnerHTML={{ __html: msg.highlightedContent }}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};
