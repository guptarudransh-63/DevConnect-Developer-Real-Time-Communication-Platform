import React, { useEffect } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { useServerStore } from '../../stores/useServerStore.js';
import { Avatar } from '../common/Avatar.jsx';
import { Pin, X, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

export const PinnedDrawer = () => {
  const { pinnedDrawer, setPinnedDrawer } = useUIStore();
  const { currentChannel } = useServerStore();
  const { pinnedByRoom, fetchPinned, togglePin } = useMessageStore();

  const channelId = currentChannel?._id;
  const pins = (channelId && pinnedByRoom[channelId]) || [];

  useEffect(() => {
    if (pinnedDrawer && channelId) {
      fetchPinned(channelId);
    }
  }, [pinnedDrawer, channelId]);

  const handleJump = (msgId) => {
    setPinnedDrawer(false);
    const element = document.getElementById(`msg-${msgId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('bg-brand-500/20');
      setTimeout(() => element.classList.remove('bg-brand-500/20'), 2500);
    }
  };

  return (
    <Modal
      isOpen={pinnedDrawer}
      onClose={() => setPinnedDrawer(false)}
      title="Pinned Messages"
      maxWidth="max-w-xl"
    >
      <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
        {pins.length === 0 ? (
          <div className="text-center py-12 text-devText-muted text-xs">
            <Pin size={32} className="mx-auto mb-2 opacity-40" />
            <p>No pinned messages in this channel yet.</p>
            <p className="mt-1">Hover over any message and click the pin icon to pin it here.</p>
          </div>
        ) : (
          pins.map((msg) => (
            <div
              key={msg._id}
              className="p-3 bg-devDark-850 border border-devDark-600 rounded-xl space-y-2 relative group"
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
                  <span className="text-[10px] text-devText-muted">
                    {format(new Date(msg.createdAt), 'MM/dd/yyyy h:mm a')}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleJump(msg._id)}
                    className="text-xs text-brand-500 hover:underline flex items-center space-x-1"
                  >
                    <span>Jump</span>
                    <ArrowRight size={12} />
                  </button>
                  <button
                    onClick={() => togglePin(msg._id)}
                    className="p-1 text-devText-muted hover:text-status-dnd transition rounded"
                    title="Unpin"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div className="text-xs text-devText-normal pl-9 break-words">
                {msg.content}
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};
