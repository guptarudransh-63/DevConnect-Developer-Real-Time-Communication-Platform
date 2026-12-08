import React, { useState } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useServerStore } from '../../stores/useServerStore.js';
import { Hash, Volume2 } from 'lucide-react';

export const CreateChannelModal = () => {
  const { createChannelModal, setCreateChannelModal } = useUIStore();
  const { currentServer, createChannel } = useServerStore();

  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [type, setType] = useState('text');
  const [category, setCategory] = useState('TEXT CHANNELS');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !currentServer) return;

    try {
      setIsSubmitting(true);
      // Clean channel name: lowercase, hyphens instead of spaces
      const formattedName = name.trim().toLowerCase().replace(/\s+/g, '-');
      await createChannel(currentServer._id, {
        name: formattedName,
        topic: topic.trim(),
        type,
        category: category.trim() || 'TEXT CHANNELS',
      });

      setName('');
      setTopic('');
      setCreateChannelModal(false);
    } catch (err) {
      alert(`Failed to create channel: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={createChannelModal}
      onClose={() => setCreateChannelModal(false)}
      title="Create Channel"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Channel Type Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-2">
            Channel Type
          </label>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setType('text')}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg border text-left transition ${
                type === 'text'
                  ? 'bg-devDark-700/80 border-brand-500 text-devText-header'
                  : 'bg-devDark-850 border-devDark-600 text-devText-muted hover:bg-devDark-700'
              }`}
            >
              <Hash size={24} className="text-devText-normal" />
              <div>
                <div className="font-semibold text-sm">Text</div>
                <div className="text-xs text-devText-muted">Post messages, images, files, and memes</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setType('voice')}
              className={`w-full flex items-center space-x-3 p-3 rounded-lg border text-left transition ${
                type === 'voice'
                  ? 'bg-devDark-700/80 border-brand-500 text-devText-header'
                  : 'bg-devDark-850 border-devDark-600 text-devText-muted hover:bg-devDark-700'
              }`}
            >
              <Volume2 size={24} className="text-devText-normal" />
              <div>
                <div className="font-semibold text-sm">Voice</div>
                <div className="text-xs text-devText-muted">Voice room placeholder for team huddles</div>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Channel Name *
          </label>
          <div className="relative">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. deployments, design-critique"
              className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            <Hash size={16} className="absolute left-2.5 top-2.5 text-devText-muted" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Category
          </label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="TEXT CHANNELS, ENGINEERING, etc."
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Topic (Optional)
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Channel purpose and focus"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div className="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onClick={() => setCreateChannelModal(false)}
            className="px-4 py-2 rounded-lg text-sm text-devText-muted hover:text-devText-header hover:bg-devDark-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg transition"
          >
            Create Channel
          </button>
        </div>
      </form>
    </Modal>
  );
};
