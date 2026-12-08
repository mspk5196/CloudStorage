import React, { useState, useEffect, useCallback } from 'react';
import { groupsApi } from '../../api/members.js';
import { foldersApi } from '../../api/folders.js';
import {
  Card,
  Button,
  StatusPill,
  Modal,
  ConfirmDialog,
  Input,
  SearchInput,
  Select,
  FormField,
  ProgressBar,
  EmptyState,
  Avatar,
  Badge,
  Skeleton,
} from '../ui/index.js';

function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B', 'KB', 'MB', 'GB', 'TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

const GROUP_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

export default function WorkspaceGroupsTab({ workspaceId, members, isWorkspaceAdmin, currentUserId }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create group modal
  const [showCreate, setShowCreate] = useState(false);
  const [parentGroupId, setParentGroupId] = useState(null);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPoolGB, setNewPoolGB] = useState('');
  const [newColor, setNewColor] = useState(GROUP_COLORS[0]);
  const [newAdminId, setNewAdminId] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [creating, setCreating] = useState(false);

  // Admin Change Requests
  const [adminRequests, setAdminRequests] = useState([]);
  const [reqTargetEmail, setReqTargetEmail] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  // Selected group detail drawer/modal
  const [activeGroup, setActiveGroup] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Add member to group
  const [addMemberId, setAddMemberId] = useState('');
  const [addMemberEmail, setAddMemberEmail] = useState('');
  const [addMemberRole, setAddMemberRole] = useState('MEMBER');
  const [addMemberGB, setAddMemberGB] = useState('');

  // Group folder ACL
  const [folders, setFolders] = useState([]);
  const [aclFolderId, setAclFolderId] = useState('');
  const [aclLevel, setAclLevel] = useState('READ');

  // Edit group pool
  const [editPoolGB, setEditPoolGB] = useState('');
  const [editingPool, setEditingPool] = useState(false);
  const [groupSearch, setGroupSearch] = useState('');
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(null);
  const [deletingGroup, setDeletingGroup] = useState(false);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, reqRes] = await Promise.all([
        groupsApi.list(workspaceId),
        groupsApi.listAdminRequests(workspaceId).catch(() => ({ data: { data: [] } })),
      ]);
      setGroups(gRes.data?.data || []);
      setAdminRequests(reqRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const openGroupDetail = async (groupId) => {
    setLoadingDetail(true);
    setDetailError('');
    try {
      const [gRes, fRes] = await Promise.all([
        groupsApi.get(workspaceId, groupId),
        foldersApi.getByWorkspace(workspaceId).catch(() => ({ data: { data: [] } })),
      ]);
      const g = gRes.data?.data;
      setActiveGroup(g);
      setEditPoolGB(g?.storage_limit_bytes ? (g.storage_limit_bytes / 1073741824).toFixed(2) : '');
      setEditingPool(false);
      setFolders(fRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open group');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError('');
    try {
      const limitBytes = newPoolGB ? Math.round(parseFloat(newPoolGB) * 1073741824) : null;
      await groupsApi.create(workspaceId, {
        name: newName.trim(),
        description: newDesc.trim() || null,
        storageLimitBytes: limitBytes,
        color: newColor,
        adminAuthUserId: newAdminId || null,
        adminEmail: newAdminEmail.trim() || null,
        parentGroupId: parentGroupId || null,
      });
      setShowCreate(false);
      setParentGroupId(null);
      setNewName(''); setNewDesc(''); setNewPoolGB(''); setNewAdminId(''); setNewAdminEmail('');
      await loadGroups();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      await groupsApi.remove(workspaceId, groupId);
      setActiveGroup(null);
      await loadGroups();
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to delete group');
    }
  };

  const handleSavePool = async () => {
    if (!activeGroup) return;
    setDetailError('');
    try {
      const limitBytes = editPoolGB ? Math.round(parseFloat(editPoolGB) * 1073741824) : null;
      await groupsApi.update(workspaceId, activeGroup.id, { storageLimitBytes: limitBytes });
      setEditingPool(false);
      await openGroupDetail(activeGroup.id);
      await loadGroups();
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to update pool');
    }
  };

  const handleAddGroupMember = async (e) => {
    e.preventDefault();
    if ((!addMemberId && !addMemberEmail.trim()) || !activeGroup) return;
    setDetailError('');
    try {
      const limitBytes = addMemberGB ? Math.round(parseFloat(addMemberGB) * 1073741824) : null;
      await groupsApi.addMember(workspaceId, activeGroup.id, {
        authUserId: addMemberId || null,
        email: addMemberEmail.trim() || null,
        role: addMemberRole,
        storageLimitBytes: limitBytes,
      });
      setAddMemberId(''); setAddMemberEmail(''); setAddMemberGB('');
      await openGroupDetail(activeGroup.id);
      await loadGroups();
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to add member to group');
    }
  };

  const handleSubmitAdminRequest = async (e) => {
    e.preventDefault();
    if (!activeGroup || !reqTargetEmail.trim()) return;
    setSubmittingReq(true);
    setDetailError('');
    try {
      await groupsApi.createAdminRequest(workspaceId, activeGroup.id, {
        targetEmail: reqTargetEmail.trim(),
        note: reqNote.trim() || null,
      });
      setReqTargetEmail('');
      setReqNote('');
      await loadGroups();
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to submit admin change request');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleReviewAdminRequest = async (requestId, action) => {
    try {
      await groupsApi.reviewAdminRequest(workspaceId, requestId, action);
      await loadGroups();
      if (activeGroup) await openGroupDetail(activeGroup.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to review admin request');
    }
  };

  const handleUpdateGroupMember = async (authUserId, patch) => {
    if (!activeGroup) return;
    setDetailError('');
    try {
      await groupsApi.updateMember(workspaceId, activeGroup.id, authUserId, patch);
      await openGroupDetail(activeGroup.id);
      await loadGroups();
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to update member');
    }
  };

  const handleRemoveGroupMember = async (authUserId) => {
    if (!activeGroup) return;
    setDetailError('');
    try {
      await groupsApi.removeMember(workspaceId, activeGroup.id, authUserId);
      await openGroupDetail(activeGroup.id);
      await loadGroups();
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleAddGroupAcl = async () => {
    if (!activeGroup || !aclFolderId) return;
    setDetailError('');
    try {
      await groupsApi.setFolderAcl(workspaceId, activeGroup.id, aclFolderId, aclLevel);
      setAclFolderId('');
      await openGroupDetail(activeGroup.id);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to set folder access');
    }
  };

  const handleRevokeGroupAcl = async (itemType, itemId) => {
    if (!activeGroup) return;
    try {
      if (itemType === 'folder') {
        await groupsApi.revokeFolderAcl(workspaceId, activeGroup.id, itemId);
      } else {
        await groupsApi.revokeFileAcl(workspaceId, activeGroup.id, itemId);
      }
      await openGroupDetail(activeGroup.id);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to revoke ACL');
    }
  };

  const isGroupCreator = activeGroup && activeGroup.created_by === currentUserId;
  const isCurrentGroupAdmin = activeGroup && activeGroup.members?.some(
    m => m.auth_user_id === currentUserId && m.role === 'GROUP_ADMIN'
  );
  const canManageActiveGroup = activeGroup && (isWorkspaceAdmin || isGroupCreator || isCurrentGroupAdmin);
  const pendingRequests = adminRequests.filter(r => r.status === 'PENDING');

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-secondary">
          {groups.length} group{groups.length !== 1 ? 's' : ''}
        </span>
        {isWorkspaceAdmin && (
          <Button size="sm" onClick={() => setShowCreate(true)}>
            + Create Group
          </Button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
          {error}
        </div>
      )}

      {/* Pending Group Admin Change Requests */}
      {pendingRequests.length > 0 && (
        <Card className="bg-pill-warning-bg border-warning space-y-2.5">
          <div className="text-xs font-semibold text-pill-warning-text uppercase tracking-wider">
            Pending Group Admin Change Requests ({pendingRequests.length})
          </div>
          {pendingRequests.map(r => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-surface p-3 rounded-control border border-border-default">
              <div>
                <span className="font-semibold text-primary">{r.group_name}</span>
                <span className="text-secondary"> → Assign new Group Admin: </span>
                <span className="font-mono font-semibold text-accent-text">{r.target_email}</span>
                {r.note && <div className="text-[11px] text-secondary mt-0.5">Note: {r.note}</div>}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleReviewAdminRequest(r.id, 'APPROVE')}
                >
                  Approve
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => handleReviewAdminRequest(r.id, 'REJECT')}
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {loading ? (
        <div className="text-center py-12 text-sm text-muted">Loading groups…</div>
      ) : groups.length === 0 ? (
        <EmptyState
          title="No Groups Yet"
          description="Create groups to organize teams, delegate Group Admins, allocate storage pools, and grant folder permissions in bulk."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map(g => {
            const poolBytes = g.storage_limit_bytes ? parseInt(g.storage_limit_bytes, 10) : null;
            const allocBytes = parseInt(g.allocated_member_bytes || 0, 10);
            const pct = poolBytes ? Math.min(100, Math.round((allocBytes / poolBytes) * 100)) : 0;
            return (
              <Card
                key={g.id}
                onClick={() => openGroupDetail(g.id)}
                className="hover:border-border-focus cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: g.color || 'var(--accent)' }} />
                    <div className="min-w-0">
                      <h4 className="font-semibold text-sm text-primary truncate m-0">{g.name}</h4>
                      {g.description && <p className="text-xs text-secondary truncate m-0 mt-0.5">{g.description}</p>}
                    </div>
                  </div>
                  <StatusPill variant="neutral" className="shrink-0">
                    {g.member_count} member{g.member_count !== 1 ? 's' : ''}
                  </StatusPill>
                </div>

                {/* Group Admins */}
                <div className="text-xs text-secondary flex items-center gap-1.5 flex-wrap">
                  <span>Admins:</span>
                  {Array.isArray(g.admins) && g.admins.length > 0 ? (
                    g.admins.map(a => (
                      <StatusPill key={a.auth_user_id} variant="info">
                        {a.name || a.email || a.auth_user_id.slice(0, 8)}
                      </StatusPill>
                    ))
                  ) : (
                    <span className="text-muted italic">None assigned</span>
                  )}
                </div>

                {/* Pool Progress */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-secondary">
                    <span>Storage Pool</span>
                    <span>
                      {poolBytes ? `${formatBytes(allocBytes)} allocated / ${formatBytes(poolBytes)}` : 'Unlimited'}
                    </span>
                  </div>
                  {poolBytes && <ProgressBar value={pct} />}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Group Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Group"
        size="sm"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-group-form" loading={creating} disabled={!newName.trim()}>
              {creating ? 'Creating…' : 'Create Group'}
            </Button>
          </>
        }
      >
        <form id="create-group-form" onSubmit={handleCreateGroup} className="space-y-3">
          <FormField label="Group Name" required>
            <Input
              type="text"
              required
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="e.g. Engineering, Design"
            />
          </FormField>

          <FormField label="Description (optional)">
            <Input
              type="text"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              placeholder="What does this group access?"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Storage Pool (GB)">
              <Input
                type="number"
                step="0.1"
                value={newPoolGB}
                onChange={e => setNewPoolGB(e.target.value)}
                placeholder="Empty = Unlimited"
              />
            </FormField>
            <FormField label="Color">
              <div className="flex items-center gap-2 pt-2">
                {GROUP_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewColor(c)}
                    className={`w-6 h-6 rounded-full border-2 ui-transition cursor-pointer ${
                      newColor === c ? 'border-border-focus scale-110 shadow-card' : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </FormField>
          </div>

          <FormField label="Initial Group Admin (optional, workspace membership not required)">
            <div className="space-y-2">
              <Input
                type="email"
                value={newAdminEmail}
                onChange={e => setNewAdminEmail(e.target.value)}
                placeholder="Assign by email (e.g. lead@company.com)"
              />
              {!parentGroupId && (
                <Select
                  value={newAdminId}
                  onChange={e => setNewAdminId(e.target.value)}
                >
                  <option value="">Or pick an active workspace member…</option>
                  {members.filter(m => m.status === 'ACTIVE').map(m => (
                    <option key={m.auth_user_id} value={m.auth_user_id}>
                      {m.name || m.email || m.auth_user_id}
                    </option>
                  ))}
                </Select>
              )}
            </div>
          </FormField>
        </form>
      </Modal>

      {/* Group Management Modal (Two-pane xl) */}
      <Modal
        isOpen={Boolean(activeGroup || loadingDetail)}
        onClose={() => setActiveGroup(null)}
        title="Group Management"
        subtitle={activeGroup ? `Managing "${activeGroup.name}"` : 'Select a group to manage'}
        size="xl"
        footer={
          <div className="flex items-center justify-between w-full flex-wrap gap-3">
            <span className="text-[0.8125rem] text-muted">
              {groups.length} group(s) in workspace
            </span>
            <div className="flex items-center gap-2.5 ml-auto">
              <Button type="button" variant="secondary" onClick={() => setActiveGroup(null)}>
                Cancel
              </Button>
              <Button type="button" onClick={() => setActiveGroup(null)}>
                Done
              </Button>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 min-w-0">
          {/* Left Pane: Searchable Groups List + Create */}
          <div className="md:col-span-4 border border-border-default rounded-[1rem] p-3 bg-subtle flex flex-col gap-3 max-h-[60vh]">
            <SearchInput
              placeholder="Filter groups…"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
            />
            {isWorkspaceAdmin && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setParentGroupId(null);
                  setActiveGroup(null);
                  setShowCreate(true);
                }}
                className="w-full"
              >
                + Create group
              </Button>
            )}
            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {groups
                .filter((g) => (g.name || '').toLowerCase().includes(groupSearch.trim().toLowerCase()))
                .map((g) => {
                  const isSelected = activeGroup?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => openGroupDetail(g.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-control ui-transition flex items-center justify-between gap-2 border cursor-pointer ${
                        isSelected
                          ? 'bg-accent/[0.14] text-accent-text font-semibold border-accent/30'
                          : 'bg-transparent text-secondary hover:text-primary hover:bg-surface-hover border-transparent font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: g.color || 'var(--accent)' }}
                        />
                        <span className="truncate text-[0.875rem]">{g.name}</span>
                      </span>
                      <Badge variant="neutral" className="tabular-nums shrink-0">
                        {g.member_count ?? g.members?.length ?? 0}
                      </Badge>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Right Pane: Selected Group Details */}
          <div className="md:col-span-8 max-h-[60vh] overflow-y-auto pr-0.5 space-y-5 min-w-0">
            {loadingDetail && !activeGroup ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : activeGroup && (
              <>
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ backgroundColor: activeGroup.color || 'var(--accent)' }}
                    />
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-primary m-0 truncate">{activeGroup.name}</h3>
                      {activeGroup.description && (
                        <p className="text-[0.8125rem] text-secondary m-0 mt-0.5">{activeGroup.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isCurrentGroupAdmin && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setParentGroupId(activeGroup.id);
                          setActiveGroup(null);
                          setShowCreate(true);
                        }}
                      >
                        + Sub-Group
                      </Button>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-control bg-subtle border border-border-default text-[0.8125rem] text-secondary">
                  🔒 <strong className="text-primary">Isolated Group Root:</strong> Files and permissions inside this group&apos;s root folder are private to this group&apos;s members and cannot be viewed by workspace admins or direct members.
                </div>

                {detailError && (
                  <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-[0.8125rem] font-medium">
                    {detailError}
                  </div>
                )}

                {/* Pool Quota Card */}
                <Card padding="p-4" className="bg-subtle">
                  <div className="flex items-center justify-between gap-3 flex-wrap text-[0.875rem]">
                    <span className="font-semibold text-primary">Group Storage Pool</span>
                    {!editingPool ? (
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-secondary">
                          {activeGroup.storage_limit_bytes ? formatBytes(activeGroup.storage_limit_bytes) : 'Unlimited'}
                        </span>
                        {isWorkspaceAdmin && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setEditingPool(true)}>
                            Edit
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          step="0.1"
                          value={editPoolGB}
                          onChange={e => setEditPoolGB(e.target.value)}
                          placeholder="GB"
                          className="w-24 h-9 text-xs"
                        />
                        <Button type="button" size="sm" onClick={handleSavePool}>Save</Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setEditingPool(false)}>Cancel</Button>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Members in Group */}
                <div className="space-y-3">
                  <h4 className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted m-0">
                    Members ({activeGroup.members?.length || 0})
                  </h4>
                  <div className="divide-y divide-border-row border border-border-default rounded-card overflow-hidden bg-surface">
                    {(!activeGroup.members || activeGroup.members.length === 0) ? (
                      <EmptyState
                        className="min-h-[140px] py-6"
                        title="No members yet"
                        description="Add workspace members or invite by email below."
                      />
                    ) : activeGroup.members.map(m => {
                      const displayName = m.name || m.email || m.auth_user_id;
                      return (
                        <div key={m.auth_user_id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-[0.875rem]">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <Avatar name={displayName} size="sm" />
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-primary truncate">{displayName}</div>
                              <div className="text-[0.75rem] text-secondary tabular-nums truncate">
                                {m.email && <span>{m.email} · </span>}
                                Used: {formatBytes(m.storage_used_bytes)} · Quota: {m.storage_limit_bytes ? formatBytes(m.storage_limit_bytes) : 'Pool / Unlimited'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <StatusPill variant={m.role === 'GROUP_ADMIN' ? 'info' : 'neutral'}>
                              {m.role === 'GROUP_ADMIN' ? 'Group Admin' : 'Member'}
                            </StatusPill>
                            {(isWorkspaceAdmin || isGroupCreator) && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => handleUpdateGroupMember(m.auth_user_id, { role: m.role === 'GROUP_ADMIN' ? 'MEMBER' : 'GROUP_ADMIN' })}
                              >
                                {m.role === 'GROUP_ADMIN' ? 'Demote' : 'Make Admin'}
                              </Button>
                            )}
                            {canManageActiveGroup && (
                              <>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const val = window.prompt('Set member quota in GB (empty = unlimited):', m.storage_limit_bytes ? (m.storage_limit_bytes / 1073741824).toFixed(2) : '');
                                    if (val === null) return;
                                    const bytes = val.trim() === '' ? null : Math.round(parseFloat(val) * 1073741824);
                                    handleUpdateGroupMember(m.auth_user_id, { storageLimitBytes: bytes });
                                  }}
                                >
                                  Quota
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-pill-danger-text hover:bg-pill-danger-bg"
                                  onClick={() => handleRemoveGroupMember(m.auth_user_id)}
                                >
                                  Remove
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {canManageActiveGroup && (
                    <form onSubmit={handleAddGroupMember} className="flex flex-wrap items-center gap-2 pt-1">
                      <Input
                        type="email"
                        placeholder="Add by email (no workspace invite needed)"
                        value={addMemberEmail}
                        onChange={e => setAddMemberEmail(e.target.value)}
                        className="flex-1 min-w-[180px]"
                      />
                      <Select
                        value={addMemberId}
                        onChange={e => setAddMemberId(e.target.value)}
                        className="min-w-[150px] w-auto"
                      >
                        <option value="">Or workspace member…</option>
                        {members
                          .filter(wm => !activeGroup.members?.some(gm => gm.auth_user_id === wm.auth_user_id))
                          .map(wm => (
                            <option key={wm.auth_user_id} value={wm.auth_user_id}>
                              {wm.name || wm.email || wm.auth_user_id}
                            </option>
                          ))}
                      </Select>
                      {isWorkspaceAdmin && (
                        <Select
                          value={addMemberRole}
                          onChange={e => setAddMemberRole(e.target.value)}
                          className="w-auto"
                        >
                          <option value="MEMBER">Member</option>
                          <option value="GROUP_ADMIN">Group Admin</option>
                        </Select>
                      )}
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="Quota GB"
                        value={addMemberGB}
                        onChange={e => setAddMemberGB(e.target.value)}
                        className="w-24"
                      />
                      <Button type="submit" size="sm" disabled={!addMemberId && !addMemberEmail.trim()}>
                        + Add
                      </Button>
                    </form>
                  )}

                  {/* Request Group Admin Change */}
                  {isCurrentGroupAdmin && !isGroupCreator && (
                    <form onSubmit={handleSubmitAdminRequest} className="mt-3 p-3.5 rounded-card bg-subtle border border-border-default space-y-2">
                      <div className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted">
                        Request New Group Admin (sent to Group Creator)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Input
                          type="email"
                          required
                          placeholder="New Group Admin email"
                          value={reqTargetEmail}
                          onChange={e => setReqTargetEmail(e.target.value)}
                          className="flex-1 min-w-[180px]"
                        />
                        <Input
                          type="text"
                          placeholder="Reason / note (optional)"
                          value={reqNote}
                          onChange={e => setReqNote(e.target.value)}
                          className="flex-1 min-w-[140px]"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          loading={submittingReq}
                          disabled={!reqTargetEmail.trim()}
                        >
                          {submittingReq ? 'Sending…' : 'Request Change'}
                        </Button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Group Folder ACLs */}
                {isCurrentGroupAdmin && (
                  <div className="space-y-3 pt-3 border-t border-border-default">
                    <h4 className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted m-0">
                      Group Folder Access ({activeGroup.acls?.length || 0})
                    </h4>
                    <div className="divide-y divide-border-row border border-border-default rounded-card overflow-hidden bg-surface">
                      {(!activeGroup.acls || activeGroup.acls.length === 0) ? (
                        <div className="p-4 text-[0.8125rem] text-muted text-center">No folder permissions assigned to this group.</div>
                      ) : activeGroup.acls.map(a => (
                        <div key={`${a.item_type}-${a.id}`} className="p-3 flex items-center justify-between text-[0.875rem]">
                          <span className="font-medium text-primary truncate">
                            {a.item_type === 'folder' ? '📁' : '📄'} {a.item_name}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <StatusPill variant={a.access_level === 'DENY' ? 'danger' : 'info'}>
                              {a.access_level}
                            </StatusPill>
                            {canManageActiveGroup && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-pill-danger-text"
                                onClick={() => handleRevokeGroupAcl(a.item_type, a.item_id)}
                              >
                                Revoke
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Select
                        value={aclFolderId}
                        onChange={e => setAclFolderId(e.target.value)}
                        className="flex-1 min-w-[160px]"
                      >
                        <option value="">Select folder to grant/deny…</option>
                        {folders.map(f => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                      </Select>
                      <Select
                        value={aclLevel}
                        onChange={e => setAclLevel(e.target.value)}
                        className="w-auto"
                      >
                        <option value="READ">READ (Viewer)</option>
                        <option value="WRITE">WRITE (Editor)</option>
                        <option value="FULL">FULL (Full Access)</option>
                        <option value="DENY">DENY (Block)</option>
                      </Select>
                      <Button type="button" size="sm" onClick={handleAddGroupAcl} disabled={!aclFolderId}>
                        Apply
                      </Button>
                    </div>
                  </div>
                )}

                {/* Danger Zone */}
                {isWorkspaceAdmin && (
                  <Card padding="p-4" className="border-danger/40 bg-pill-danger-bg/30 flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-[0.875rem] font-semibold text-danger">Delete Group</div>
                      <div className="text-[0.75rem] text-muted">
                        Permanently remove this group and revoke group-level access.
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => setConfirmDeleteGroup(activeGroup)}
                    >
                      Delete Group
                    </Button>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteGroup)}
        onClose={() => !deletingGroup && setConfirmDeleteGroup(null)}
        onConfirm={async () => {
          if (!confirmDeleteGroup) return;
          setDeletingGroup(true);
          try {
            await handleDeleteGroup(confirmDeleteGroup.id);
            setConfirmDeleteGroup(null);
          } finally {
            setDeletingGroup(false);
          }
        }}
        loading={deletingGroup}
        title="Delete Group"
        description={`Are you sure you want to delete group "${confirmDeleteGroup?.name}"?`}
        confirmLabel="Delete Group"
        variant="danger"
      />
    </div>
  );
}
