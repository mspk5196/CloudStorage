import React, { useState } from 'react';
import { membersApi } from '../../api/members.js';

const CAPABILITY_LABELS = {
  FILES_UPLOAD: 'Upload Files',
  FILES_DELETE: 'Delete Files',
  FILES_SHARE_EXTERNAL: 'Share Externally',
  FOLDERS_CREATE: 'Create Folders',
  MEMBERS_VIEW: 'View Members',
  MEMBERS_MANAGE: 'Manage Members & Quotas',
  MEMBERS_INVITE: 'Invite Members',
  GROUPS_MANAGE: 'Manage Groups',
  DEVICES_VIEW: 'View Devices',
  AUDIT_VIEW: 'View Audit Logs',
  WORKSPACE_SETTINGS: 'Manage Workspace Settings & Roles',
  WORKSPACE_DELETE: 'Delete Workspace',
};

export default function WorkspaceRolesModal({ workspaceId, roles, allCapabilities, onClose, onRolesUpdated }) {
  const [selectedRole, setSelectedRole] = useState(roles[0] || null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [caps, setCaps] = useState(roles[0]?.capabilities || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSelectRole = (r) => {
    setCreating(false);
    setSelectedRole(r);
    setCaps(r.capabilities || {});
    setError('');
  };

  const toggleCap = (cap) => {
    setCaps(prev => ({ ...prev, [cap]: !prev[cap] }));
  };

  const handleSaveRole = async () => {
    setSaving(true);
    setError('');
    try {
      if (creating) {
        if (!newName.trim()) {
          setError('Role name is required');
          setSaving(false);
          return;
        }
        await membersApi.createRole(workspaceId, {
          name: newName.trim(),
          description: newDesc.trim(),
          capabilities: caps,
        });
        setCreating(false);
        setNewName('');
        setNewDesc('');
      } else if (selectedRole) {
        await membersApi.updateRole(workspaceId, selectedRole.id, {
          capabilities: caps,
        });
      }
      await onRolesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (roleId) => {
    setError('');
    try {
      await membersApi.deleteRole(workspaceId, roleId);
      setSelectedRole(null);
      await onRolesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete role');
    }
  };

  const capList = allCapabilities?.length ? allCapabilities : Object.keys(CAPABILITY_LABELS);

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl flex flex-col space-y-4 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Workspace Roles & Capabilities</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Customize what each role can do across this workspace.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white px-2">✕</button>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs">{error}</div>
        )}

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-4 overflow-hidden min-h-0">
          {/* Role List */}
          <div className="sm:col-span-4 border border-slate-200 dark:border-slate-800 rounded-xl p-2 space-y-1 overflow-y-auto">
            {roles.map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-between ${
                  !creating && selectedRole?.id === r.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{r.name}</span>
                <span className="text-[10px] opacity-75">{r.member_count || 0}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setCreating(true); setSelectedRole(null); setCaps({}); setError(''); }}
              className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-blue-500 hover:bg-blue-500/10 transition"
            >
              + Create Custom Role
            </button>
          </div>

          {/* Capability Checkboxes */}
          <div className="sm:col-span-8 border border-slate-200 dark:border-slate-800 rounded-xl p-4 overflow-y-auto space-y-3">
            {creating && (
              <div className="space-y-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <input
                  type="text"
                  placeholder="Custom role name (e.g. Auditor)"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                />
                <input
                  type="text"
                  placeholder="Short description (optional)"
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
            )}

            <div className="space-y-2">
              {capList.filter(c => c !== 'WORKSPACE_DELETE').map(cap => (
                <label key={cap} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer text-xs">
                  <span className="text-slate-800 dark:text-slate-200 font-medium">{CAPABILITY_LABELS[cap] || cap}</span>
                  <input
                    type="checkbox"
                    checked={!!caps[cap]}
                    onChange={() => toggleCap(cap)}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            {!creating && selectedRole && !selectedRole.is_default && (
              <button
                type="button"
                onClick={() => handleDeleteRole(selectedRole.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                Delete Role
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              Close
            </button>
            <button
              type="button"
              onClick={handleSaveRole}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : creating ? 'Create Role' : 'Save Capabilities'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
