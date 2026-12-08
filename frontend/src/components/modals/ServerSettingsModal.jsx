import React, { useState } from 'react';
import { Modal } from '../common/Modal.jsx';
import { useUIStore } from '../../stores/useUIStore.js';
import { useServerStore } from '../../stores/useServerStore.js';
import { api } from '../../api/client.js';
import { Shield, Copy, Check, Link, Plus } from 'lucide-react';

export const ServerSettingsModal = () => {
  const { serverSettingsModal, setServerSettingsModal } = useUIStore();
  const { currentServer, roles, isOwner, permissions, selectServer } = useServerStore();

  const [activeTab, setActiveTab] = useState('overview'); // overview, roles, invites
  const [name, setName] = useState(currentServer?.name || '');
  const [description, setDescription] = useState(currentServer?.description || '');
  const [iconUrl, setIconUrl] = useState(currentServer?.iconUrl || '');

  const [generatedInvite, setGeneratedInvite] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveOverview = async (e) => {
    e.preventDefault();
    if (!currentServer) return;
    try {
      setIsSaving(true);
      const res = await api.patch(`/servers/${currentServer._id}`, {
        name,
        description,
        iconUrl,
      });
      await selectServer(res.data.server);
      alert('Server updated successfully!');
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateInvite = async () => {
    if (!currentServer) return;
    try {
      const res = await api.post(`/servers/${currentServer._id}/invitations`, {
        expiresInHours: 48,
        maxUses: 0,
      });
      setGeneratedInvite(res.data.invitation.code);
    } catch (err) {
      alert(`Invite generation failed: ${err.message}`);
    }
  };

  const handleCopyInvite = (code) => {
    const inviteLink = `${window.location.origin}/join/${code}`;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={serverSettingsModal}
      onClose={() => setServerSettingsModal(false)}
      title={`${currentServer?.name || 'Server'} Settings`}
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-6 min-h-[360px]">
        {/* Settings Navigation Sidebar */}
        <div className="w-full md:w-44 flex flex-col space-y-1 border-b md:border-b-0 md:border-r border-devDark-600/60 pb-3 md:pb-0 pr-0 md:pr-4">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-2 rounded-lg text-sm text-left font-medium transition ${
              activeTab === 'overview'
                ? 'bg-devDark-600 text-devText-header'
                : 'text-devText-muted hover:bg-devDark-700/60 hover:text-devText-normal'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-3 py-2 rounded-lg text-sm text-left font-medium transition ${
              activeTab === 'roles'
                ? 'bg-devDark-600 text-devText-header'
                : 'text-devText-muted hover:bg-devDark-700/60 hover:text-devText-normal'
            }`}
          >
            Roles
          </button>
          <button
            onClick={() => setActiveTab('invites')}
            className={`px-3 py-2 rounded-lg text-sm text-left font-medium transition ${
              activeTab === 'invites'
                ? 'bg-devDark-600 text-devText-header'
                : 'text-devText-muted hover:bg-devDark-700/60 hover:text-devText-normal'
            }`}
          >
            Invites
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'overview' && (
            <form onSubmit={handleSaveOverview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
                  Server Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                  rows={3}
                  className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
                  Server Icon URL
                </label>
                <input
                  type="url"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg transition"
              >
                Save Changes
              </button>
            </form>
          )}

          {activeTab === 'roles' && (
            <div className="space-y-3">
              <div className="text-xs text-devText-muted">
                Use roles to group server members and assign permissions.
              </div>
              <div className="space-y-2">
                {roles.map((r) => (
                  <div
                    key={r._id}
                    className="flex items-center justify-between p-3 bg-devDark-850 border border-devDark-600/70 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: r.color || '#99aab5' }}
                      />
                      <div>
                        <div className="text-sm font-semibold text-devText-header">
                          {r.name}
                        </div>
                        <div className="text-[11px] text-devText-muted">
                          {r.permissions?.length || 0} permissions assigned
                        </div>
                      </div>
                    </div>
                    {r.isDefault ? (
                      <span className="text-[10px] bg-devDark-700 text-devText-muted px-2 py-0.5 rounded uppercase font-bold">
                        Default
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'invites' && (
            <div className="space-y-4">
              <div className="text-xs text-devText-muted">
                Generate shareable invitation links to invite friends and teammates to this server.
              </div>

              <div className="p-4 bg-devDark-850 border border-devDark-600/80 rounded-xl space-y-3">
                <div className="text-xs font-semibold text-devText-header">
                  Default Community Invite Code:
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    readOnly
                    value="DEVCONNECT"
                    className="flex-1 bg-devDark-950 border border-devDark-600 text-sm text-devText-normal font-mono px-3 py-2 rounded-lg"
                  />
                  <button
                    onClick={() => handleCopyInvite('DEVCONNECT')}
                    className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-lg flex items-center space-x-1.5 transition"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <button
                onClick={handleGenerateInvite}
                className="w-full py-2.5 bg-devDark-700 hover:bg-devDark-600 border border-devDark-600 text-devText-header text-sm font-semibold rounded-lg flex items-center justify-center space-x-2 transition"
              >
                <Plus size={16} />
                <span>Generate New Temporary Invite Code</span>
              </button>

              {generatedInvite ? (
                <div className="p-3 bg-brand-500/10 border border-brand-500/40 rounded-lg text-xs flex items-center justify-between">
                  <span className="font-mono text-brand-500 font-bold">{generatedInvite}</span>
                  <button
                    onClick={() => handleCopyInvite(generatedInvite)}
                    className="text-xs text-brand-500 hover:underline font-semibold"
                  >
                    Copy Link
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
