import React, { useState } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useServerStore } from '../../stores/useServerStore.js';
import { Compass, Sparkles } from 'lucide-react';

export const JoinServerModal = () => {
  const { joinServerModal, setJoinServerModal } = useUIStore();
  const { joinServer } = useServerStore();

  const [inviteCode, setInviteCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;

    // Extract code from full link if pasted
    let cleanCode = inviteCode.trim();
    if (cleanCode.includes('/')) {
      cleanCode = cleanCode.split('/').pop();
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await joinServer(cleanCode);
      setInviteCode('');
      setJoinServerModal(false);
    } catch (err) {
      setError(err.message || 'Invalid or expired invite code');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={joinServerModal}
      onClose={() => setJoinServerModal(false)}
      title="Join a Server"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-devText-muted">
          Enter an invite code below to join an existing developer community.
        </p>

        {/* Demo Invite Helper Chip */}
        <div className="bg-devDark-850 border border-devDark-600/70 rounded-lg p-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-1.5 text-brand-500 font-semibold">
            <Sparkles size={14} />
            <span>Try Demo Server:</span>
          </div>
          <button
            type="button"
            onClick={() => setInviteCode('DEVCONNECT')}
            className="px-2 py-1 bg-brand-500/20 text-brand-500 hover:bg-brand-500 hover:text-white rounded font-mono font-bold transition"
          >
            DEVCONNECT
          </button>
        </div>

        {error ? (
          <div className="bg-status-dnd/10 border border-status-dnd/40 text-status-dnd text-xs p-2.5 rounded-lg">
            {error}
          </div>
        ) : null}

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Invite Code or Link *
          </label>
          <input
            type="text"
            required
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="e.g. DEVCONNECT or code"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 font-mono"
          />
        </div>

        <div className="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onClick={() => setJoinServerModal(false)}
            className="px-4 py-2 rounded-lg text-sm text-devText-muted hover:text-devText-header hover:bg-devDark-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !inviteCode.trim()}
            className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg transition"
          >
            Join Server
          </button>
        </div>
      </form>
    </Modal>
  );
};
