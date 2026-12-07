import React, { useState } from 'react';
import { membersApi } from '../../api/members.js';
import { Modal, Button, Input, Checkbox } from '../ui/index.js';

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
    <Modal
      isOpen
      onClose={onClose}
      title="Workspace Roles & Capabilities"
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <div>
            {!creating && selectedRole && !selectedRole.is_default && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => handleDeleteRole(selectedRole.id)}
              >
                Delete Role
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button type="button" onClick={handleSaveRole} loading={saving}>
              {saving ? 'Saving…' : creating ? 'Create Role' : 'Save Capabilities'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-secondary m-0">
          Customize what each role can do across this workspace.
        </p>

        {error && (
          <div className="p-2.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 max-h-[55vh] min-h-0">
          {/* Role List */}
          <div className="sm:col-span-4 border border-border-default rounded-card p-2 space-y-1 overflow-y-auto bg-subtle">
            {roles.map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={`w-full text-left px-3 py-2 rounded-control text-xs font-semibold ui-transition flex items-center justify-between border-none cursor-pointer ${
                  !creating && selectedRole?.id === r.id
                    ? 'bg-accent text-white'
                    : 'bg-transparent text-secondary hover:text-primary hover:bg-surface-hover'
                }`}
              >
                <span className="truncate">{r.name}</span>
                <span className="text-[10px] opacity-80">{r.member_count || 0}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setCreating(true); setSelectedRole(null); setCaps({}); setError(''); }}
              className="w-full text-left px-3 py-2 rounded-control text-xs font-semibold text-accent-text hover:bg-accent-soft ui-transition border-none bg-transparent cursor-pointer"
            >
              + Create Custom Role
            </button>
          </div>

          {/* Capability Checkboxes */}
          <div className="sm:col-span-8 border border-border-default rounded-card p-4 overflow-y-auto space-y-3 bg-surface">
            {creating && (
              <div className="space-y-2 pb-3 border-b border-border-default">
                <Input
                  type="text"
                  placeholder="Custom role name (e.g. Auditor)"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
                <Input
                  type="text"
                  placeholder="Short description (optional)"
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1">
              {capList.filter(c => c !== 'WORKSPACE_DELETE').map(cap => (
                <label
                  key={cap}
                  className="flex items-center justify-between py-2 px-2.5 rounded-control hover:bg-surface-hover cursor-pointer text-xs ui-transition"
                >
                  <span className="text-primary font-medium">{CAPABILITY_LABELS[cap] || cap}</span>
                  <Checkbox
                    checked={!!caps[cap]}
                    onChange={() => toggleCap(cap)}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
