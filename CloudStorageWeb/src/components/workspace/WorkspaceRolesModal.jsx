import React, { useState, useMemo, useEffect } from 'react';
import { membersApi } from '../../api/members.js';
import {
  Modal,
  ConfirmDialog,
  Card,
  Button,
  Input,
  Select,
  Switch,
  Badge,
  FormField,
  Tooltip,
} from '../ui/index.js';

const CAPABILITY_META = {
  FILES_UPLOAD: {
    label: 'Upload Files',
    helper: 'Allow uploading new files into permitted workspace folders.',
    group: 'Files & Folders',
  },
  FILES_DELETE: {
    label: 'Delete Files',
    helper: 'Allow moving files to trash and permanently removing items.',
    group: 'Files & Folders',
  },
  FILES_SHARE_EXTERNAL: {
    label: 'Share Externally',
    helper: 'Allow creating public or password-protected external share links.',
    group: 'Files & Folders',
  },
  FOLDERS_CREATE: {
    label: 'Create Folders',
    helper: 'Allow creating new folders and nested directory structures.',
    group: 'Files & Folders',
  },
  MEMBERS_VIEW: {
    label: 'View Members',
    helper: 'Allow viewing the workspace member directory and roles.',
    group: 'Members & Groups',
  },
  MEMBERS_MANAGE: {
    label: 'Manage Members & Quotas',
    helper: 'Allow updating member roles, permissions, and storage quotas.',
    group: 'Members & Groups',
  },
  MEMBERS_INVITE: {
    label: 'Invite Members',
    helper: 'Allow inviting new collaborators to join this workspace.',
    group: 'Members & Groups',
  },
  GROUPS_MANAGE: {
    label: 'Manage Groups',
    helper: 'Allow creating groups, assigning group admins, and managing pools.',
    group: 'Members & Groups',
  },
  DEVICES_VIEW: {
    label: 'View Devices',
    helper: 'Allow viewing connected desktop storage connectors and status.',
    group: 'Workspace & Devices',
  },
  AUDIT_VIEW: {
    label: 'View Audit Logs',
    helper: 'Allow inspecting workspace security and activity audit trails.',
    group: 'Workspace & Devices',
  },
  WORKSPACE_SETTINGS: {
    label: 'Manage Workspace Settings & Roles',
    helper: 'Allow editing workspace settings and customizing roles.',
    group: 'Workspace & Devices',
  },
  WORKSPACE_DELETE: {
    label: 'Delete Workspace',
    helper: 'Allow permanently deleting the entire workspace.',
    group: 'Workspace & Devices',
  },
};

const GROUP_ORDER = ['Files & Folders', 'Members & Groups', 'Workspace & Devices'];

const LockIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const ShieldIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

export default function WorkspaceRolesModal({
  workspaceId,
  roles = [],
  allCapabilities = [],
  isOwner = false,
  currentUserRoleId = null,
  currentUserRoleName = null,
  onClose,
  onRolesUpdated,
}) {
  const [selectedRole, setSelectedRole] = useState(roles[0] || null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [caps, setCaps] = useState(roles[0]?.capabilities || {});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedRole?.id || creating) return;
    const latest = roles.find((r) => String(r.id) === String(selectedRole.id));
    if (latest && latest !== selectedRole) {
      setSelectedRole(latest);
    }
  }, [roles, selectedRole, creating]);

  const capList = useMemo(() => {
    const base = allCapabilities?.length ? allCapabilities : Object.keys(CAPABILITY_META);
    return base.filter((c) => c !== 'WORKSPACE_DELETE');
  }, [allCapabilities]);

  const groupedCaps = useMemo(() => {
    const map = {};
    GROUP_ORDER.forEach((g) => {
      map[g] = [];
    });
    capList.forEach((cap) => {
      const meta = CAPABILITY_META[cap] || {
        label: cap,
        helper: 'Workspace capability permission.',
        group: 'Workspace & Devices',
      };
      if (!map[meta.group]) map[meta.group] = [];
      map[meta.group].push({ cap, ...meta });
    });
    return Object.entries(map).filter(([, list]) => list.length > 0);
  }, [capList]);

  const isBuiltIn = !creating && Boolean(selectedRole?.is_default || selectedRole?.name?.toLowerCase() === 'owner');
  const isOwnRole = !isOwner && !creating && Boolean(selectedRole) && (
    (currentUserRoleId != null && String(selectedRole.id) === String(currentUserRoleId)) ||
    (currentUserRoleName && selectedRole.name?.toLowerCase() === currentUserRoleName.toLowerCase())
  );
  const isReadOnly = isBuiltIn || isOwnRole;

  const hasUnsaved = useMemo(() => {
    if (creating) {
      return Boolean(newName.trim() || newDesc.trim() || Object.values(caps).some(Boolean));
    }
    if (!selectedRole || isReadOnly) return false;
    const orig = selectedRole.capabilities || {};
    return capList.some((c) => Boolean(caps[c]) !== Boolean(orig[c]));
  }, [creating, newName, newDesc, caps, selectedRole, isReadOnly, capList]);

  const handleSelectRole = (r) => {
    setCreating(false);
    setSelectedRole(r);
    setCaps(r?.capabilities || {});
    setSavedNotice(false);
    setError('');
  };

  const handleStartCreate = () => {
    setCreating(true);
    setSelectedRole(null);
    setNewName('');
    setNewDesc('');
    setCaps({});
    setSavedNotice(false);
    setError('');
  };

  const toggleCap = (cap) => {
    if (isReadOnly) return;
    setSavedNotice(false);
    setCaps((prev) => ({ ...prev, [cap]: !prev[cap] }));
  };

  const toggleGroupAll = (items, nextVal) => {
    if (isReadOnly) return;
    setSavedNotice(false);
    setCaps((prev) => {
      const updated = { ...prev };
      items.forEach((item) => {
        updated[item.cap] = nextVal;
      });
      return updated;
    });
  };

  const handleSaveRole = async () => {
    setSaving(true);
    setSavedNotice(false);
    setError('');
    try {
      if (creating) {
        if (!newName.trim()) {
          setError('Role name is required');
          setSaving(false);
          return;
        }
        const res = await membersApi.createRole(workspaceId, {
          name: newName.trim(),
          description: newDesc.trim(),
          capabilities: caps,
        });
        const createdRole = res.data?.data;
        setCreating(false);
        setNewName('');
        setNewDesc('');
        if (createdRole) {
          setSelectedRole(createdRole);
          setCaps(createdRole.capabilities || caps);
        }
      } else if (selectedRole && !isReadOnly) {
        const res = await membersApi.updateRole(workspaceId, selectedRole.id, {
          capabilities: caps,
        });
        const updatedRole = res.data?.data || { ...selectedRole, capabilities: { ...caps } };
        setSelectedRole(updatedRole);
        setCaps(updatedRole.capabilities || { ...caps });
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      await onRolesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteRole = async () => {
    if (!selectedRole) return;
    setDeleting(true);
    setError('');
    try {
      await membersApi.deleteRole(workspaceId, selectedRole.id);
      setConfirmDeleteOpen(false);
      setSelectedRole(roles.find((r) => r.id !== selectedRole.id) || null);
      await onRolesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete role');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        icon={<ShieldIcon />}
        title="Workspace Roles & Capabilities"
        subtitle="Customize what each role can do across this workspace."
        size="xl"
        footer={
          <div className="flex items-center justify-between gap-3 w-full flex-wrap">
            <div className="flex items-center gap-2 text-[0.8125rem]">
              {hasUnsaved ? (
                <span className="inline-flex items-center gap-1.5 text-warning font-medium">
                  <span className="w-2 h-2 rounded-full bg-warning" />
                  Unsaved changes
                </span>
              ) : savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-pill-success-text font-medium">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  Changes saved
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <Button type="button" variant="secondary" onClick={onClose}>
                {isReadOnly ? 'Close' : 'Cancel'}
              </Button>
              {!isReadOnly && (
                <Button
                  type="button"
                  onClick={handleSaveRole}
                  loading={saving}
                  disabled={!creating && !hasUnsaved}
                >
                  {saving ? 'Saving…' : creating ? 'Create Role' : 'Save changes'}
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-4 min-w-0">
          {error && (
            <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-[0.875rem] font-medium">
              {error}
            </div>
          )}

          {/* Mobile Role Selector */}
          <div className="md:hidden space-y-2.5">
            <div className="flex items-center gap-2">
              <Select
                value={creating ? '__create__' : selectedRole?.id || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__create__') {
                    handleStartCreate();
                  } else {
                    const found = roles.find((r) => String(r.id) === String(val));
                    if (found) handleSelectRole(found);
                  }
                }}
                className="flex-1"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.member_count || 0}) {r.is_default ? '· Built-in' : ''}
                  </option>
                ))}
                <option value="__create__">+ Create Custom Role</option>
              </Select>
              <Button type="button" size="md" variant="secondary" onClick={handleStartCreate}>
                + Create
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 min-w-0">
            {/* Desktop Left Pane: Role List */}
            <div className="hidden md:flex md:col-span-4 flex-col gap-2.5 border border-border-default rounded-[1rem] p-3 bg-subtle max-h-[58vh]">
              <Button type="button" size="sm" variant="secondary" onClick={handleStartCreate} className="w-full">
                + Create role
              </Button>
              <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
                {roles.map((r) => {
                  const active = !creating && selectedRole?.id === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelectRole(r)}
                      className={`w-full text-left px-3 py-2.5 rounded-control text-[0.875rem] ui-transition flex items-center justify-between gap-2 border cursor-pointer ${
                        active
                          ? 'bg-accent/[0.14] text-accent-text font-semibold border-accent/30'
                          : 'bg-transparent text-secondary hover:text-primary hover:bg-surface-hover border-transparent font-medium'
                      }`}
                    >
                      <span className="truncate min-w-0">{r.name}</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {(r.is_default || r.name?.toLowerCase() === 'owner') && (
                          <Badge variant="neutral" className="px-1.5 py-0.5 text-[0.6875rem] inline-flex items-center gap-1">
                            <LockIcon />
                            <span>Built-in</span>
                          </Badge>
                        )}
                        <span className="text-[0.75rem] text-muted tabular-nums">{r.member_count || 0}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Pane: Selected Role Details + Grouped Permissions */}
            <div className="md:col-span-8 space-y-4 min-w-0 max-h-[58vh] overflow-y-auto pr-0.5">
              {creating ? (
                <Card padding="p-4" className="space-y-3 bg-subtle">
                  <FormField label="Role Name" required>
                    <Input
                      type="text"
                      placeholder="Custom role name (e.g. Auditor)"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Description">
                    <Input
                      type="text"
                      placeholder="Short description (optional)"
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                    />
                  </FormField>
                </Card>
              ) : selectedRole ? (
                <Card padding="p-4" className="flex items-start justify-between gap-3 flex-wrap bg-subtle">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-primary m-0">{selectedRole.name}</h3>
                      {isBuiltIn && (
                        <Tooltip content="Built-in roles cannot be modified or deleted">
                          <Badge variant="neutral" className="inline-flex items-center gap-1 cursor-help">
                            <LockIcon />
                            <span>Built-in (Read-only)</span>
                          </Badge>
                        </Tooltip>
                      )}
                      {isOwnRole && !isBuiltIn && (
                        <Tooltip content="You cannot modify permissions for your own assigned role">
                          <Badge variant="neutral" className="inline-flex items-center gap-1 cursor-help">
                            <LockIcon />
                            <span>Your Role (Read-only)</span>
                          </Badge>
                        </Tooltip>
                      )}
                    </div>
                    <p className="text-[0.8125rem] text-muted m-0">
                      {isOwnRole
                        ? 'You cannot change permissions for your own assigned role.'
                        : (selectedRole.description || `${selectedRole.member_count || 0} member(s) assigned`)}
                    </p>
                  </div>
                  {!isReadOnly && (
                    <Button
                      type="button"
                      variant="danger-outline"
                      size="sm"
                      onClick={() => setConfirmDeleteOpen(true)}
                    >
                      Delete Role
                    </Button>
                  )}
                </Card>
              ) : null}

              {/* Grouped Permissions Cards */}
              <div className="space-y-4">
                {groupedCaps.map(([groupName, items]) => {
                  const allChecked = items.every((it) => Boolean(caps[it.cap]));
                  return (
                    <Card key={groupName} padding="p-4" className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-row">
                        <span className="text-[0.8125rem] font-semibold uppercase tracking-wider text-muted">
                          {groupName}
                        </span>
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => toggleGroupAll(items, !allChecked)}
                            className="text-[0.8125rem] font-medium text-accent-text hover:underline bg-transparent border-none p-0 cursor-pointer"
                          >
                            {allChecked ? 'Deselect all' : 'Select all'}
                          </button>
                        )}
                      </div>
                      <div className="divide-y divide-border-row">
                        {items.map((item) => (
                          <div
                            key={item.cap}
                            className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-[0.875rem] font-medium text-primary">{item.label}</div>
                              <div className="text-[0.75rem] text-muted">{item.helper}</div>
                            </div>
                            <Switch
                              checked={Boolean(caps[item.cap])}
                              disabled={isReadOnly}
                              onChange={() => toggleCap(item.cap)}
                            />
                          </div>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => !deleting && setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDeleteRole}
        loading={deleting}
        title="Delete Custom Role"
        description={`Are you sure you want to delete "${selectedRole?.name}"? ${selectedRole?.member_count || 0} member(s) currently assigned to this role will be affected.`}
        confirmLabel="Delete Role"
        variant="danger"
      />
    </>
  );
}
