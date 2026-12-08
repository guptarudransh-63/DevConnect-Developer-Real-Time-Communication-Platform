import React, { useState } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { Avatar } from '../common/Avatar.jsx';
import { LogOut, Check } from 'lucide-react';

export const UserSettingsModal = () => {
  const { userSettingsModal, setUserSettingsModal } = useUIStore();
  const { user, updateProfile, updateStatus, logout } = useAuthStore();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [customStatus, setCustomStatus] = useState(user?.customStatus || '');
  const [presenceStatus, setPresenceStatus] = useState(user?.presenceStatus || 'online');
  const [isSaving, setIsSaving] = useState(false);

  const PRESENCE_OPTIONS = [
    { id: 'online', label: 'Online', desc: 'Available to chat', color: 'bg-status-online' },
    { id: 'idle', label: 'Idle', desc: 'Away from keyboard', color: 'bg-status-idle' },
    { id: 'dnd', label: 'Do Not Disturb', desc: 'Mute notifications', color: 'bg-status-dnd' },
    { id: 'offline', label: 'Invisible', desc: 'Appear offline', color: 'bg-status-offline' },
  ];

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await updateProfile({
        displayName,
        avatarUrl,
        customStatus,
      });
      await updateStatus(presenceStatus, customStatus);
      setUserSettingsModal(false);
    } catch (err) {
      alert(`Update failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    setUserSettingsModal(false);
    await logout();
  };

  return (
    <Modal
      isOpen={userSettingsModal}
      onClose={() => setUserSettingsModal(false)}
      title="User Settings"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Profile Card Preview */}
        <div className="flex items-center space-x-4 p-4 bg-devDark-850 border border-devDark-600 rounded-xl">
          <Avatar
            src={avatarUrl || user?.avatarUrl}
            name={displayName || user?.displayName}
            size="lg"
            status={presenceStatus}
          />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-devText-header truncate">
              {displayName || user?.displayName}
            </h3>
            <p className="text-xs text-devText-muted">@{user?.username}</p>
            {customStatus ? (
              <p className="text-xs text-devText-normal mt-1 italic truncate">
                {customStatus}
              </p>
            ) : null}
          </div>
        </div>

        {/* Presence Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-2">
            Online Presence
          </label>
          <div className="grid grid-cols-2 gap-2">
            {PRESENCE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPresenceStatus(opt.id)}
                className={`flex items-center space-x-2.5 p-2.5 rounded-lg border text-left transition ${
                  presenceStatus === opt.id
                    ? 'bg-devDark-700 border-brand-500 text-devText-header'
                    : 'bg-devDark-850 border-devDark-600/70 text-devText-muted hover:bg-devDark-700'
                }`}
              >
                <span className={`w-3 h-3 rounded-full ${opt.color} flex-shrink-0`} />
                <div className="truncate">
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[10px] text-devText-muted truncate">{opt.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Display Name
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Custom Status
          </label>
          <input
            type="text"
            value={customStatus}
            onChange={(e) => setCustomStatus(e.target.value)}
            placeholder="e.g. ⚡ Shipping features, 🎧 Deep focus"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
            Avatar URL
          </label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/avatar.jpg"
            className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-devDark-600/60">
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center space-x-1.5 text-xs text-status-dnd hover:underline font-semibold"
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>

          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => setUserSettingsModal(false)}
              className="px-4 py-2 rounded-lg text-sm text-devText-muted hover:text-devText-header hover:bg-devDark-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg transition"
            >
              Save Profile
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
