import React, { useState } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useServerStore } from '../../stores/useServerStore.js';

export const CreateServerModal = () => {
  const { createServerModal, setCreateServerModal } = useUIStore();
  const { createServer } = useServerStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      await createServer({
        name: name.trim(),
        description: description.trim(),
        iconUrl: iconUrl.trim() || undefined,
      });
      setName('');
      setDescription('');
      setIconUrl('');
      setCreateServerModal(false);
    } catch (err) {
      alert(`Failed to create server: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={createServerModal}
      onClose={() => setCreateServerModal(false)}
      title="Create Your Server"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-devText-muted">
          Your server is where you and your developer peers hang out. Give it a name and optional icon.
        </p>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Server Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Acme Engineering, React Hackers"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="What is this community about?"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Icon URL (Optional)
          </label>
          <input
            type="url"
            value={iconUrl}
            onChange={(e) => setIconUrl(e.target.value)}
            placeholder="https://example.com/logo.png"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div className="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onClick={() => setCreateServerModal(false)}
            className="px-4 py-2 rounded-lg text-sm text-devText-muted hover:text-devText-header hover:bg-devDark-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg transition"
          >
            Create
          </button>
        </div>
      </form>
    </Modal>
  );
};
