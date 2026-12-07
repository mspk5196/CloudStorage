import React, { useState, useEffect, useCallback } from 'react';
import { groupsApi } from '../../api/members.js';
import { foldersApi } from '../../api/folders.js';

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
  const [newColor, setNewColor] = useState('#3b82f6');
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

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {groups.length} group{groups.length !== 1 ? 's' : ''}
        </span>
        {isWorkspaceAdmin && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition cursor-pointer"
          >
            + Create Group
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs">{error}</div>
      )}

      {/* Pending Group Admin Change Requests */}
      {adminRequests.filter(r => r.status === 'PENDING').length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2.5">
          <div className="text-xs font-bold text-amber-500 uppercase tracking-wider">
            Pending Group Admin Change Requests ({adminRequests.filter(r => r.status === 'PENDING').length})
          </div>
          {adminRequests.filter(r => r.status === 'PENDING').map(r => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white/60 dark:bg-slate-900/70 p-3 rounded-xl border border-amber-500/20">
              <div>
                <span className="font-semibold text-slate-900 dark:text-white">{r.group_name}</span>
                <span className="text-slate-500 dark:text-slate-400"> → Assign new Group Admin: </span>
                <span className="font-mono font-semibold text-blue-500">{r.target_email}</span>
                {r.note && <div className="text-[11px] text-slate-500 mt-0.5">Note: {r.note}</div>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReviewAdminRequest(r.id, 'APPROVE')}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAdminRequest(r.id, 'REJECT')}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-sm text-slate-400">Loading groups…</div>
      ) : groups.length === 0 ? (
        <div className="text-center py-14 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">No Groups Yet</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Create groups to organize teams, delegate Group Admins, allocate storage pools, and grant folder permissions in bulk.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map(g => {
            const poolBytes = g.storage_limit_bytes ? parseInt(g.storage_limit_bytes, 10) : null;
            const allocBytes = parseInt(g.allocated_member_bytes || 0, 10);
            const pct = poolBytes ? Math.min(100, Math.round((allocBytes / poolBytes) * 100)) : 0;
            return (
              <div
                key={g.id}
                onClick={() => openGroupDetail(g.id)}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 transition cursor-pointer space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: g.color || '#3b82f6' }} />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{g.name}</h4>
                      {g.description && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{g.description}</p>}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                    {g.member_count} member{g.member_count !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Group Admins */}
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                  <span>Admins:</span>
                  {Array.isArray(g.admins) && g.admins.length > 0 ? (
                    g.admins.map(a => (
                      <span key={a.auth_user_id} className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-500 font-medium text-[11px]">
                        {a.name || a.email || a.auth_user_id.slice(0, 8)}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 italic">None assigned</span>
                  )}
                </div>

                {/* Pool Progress */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Storage Pool</span>
                    <span>
                      {poolBytes ? `${formatBytes(allocBytes)} allocated / ${formatBytes(poolBytes)}` : 'Unlimited'}
                    </span>
                  </div>
                  {poolBytes && (
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Group Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={handleCreateGroup} className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Create Group</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Group Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. Engineering, Design"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="What does this group access?"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Storage Pool (GB)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newPoolGB}
                    onChange={e => setNewPoolGB(e.target.value)}
                    placeholder="Empty = Unlimited"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Color</label>
                  <div className="flex items-center gap-2 pt-1.5">
                    {GROUP_COLORS.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewColor(c)}
                        className={`w-6 h-6 rounded-full border-2 transition ${newColor === c ? 'border-white scale-110 shadow' : 'border-transparent opacity-70'}`}
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Initial Group Admin (optional, workspace membership not required)</label>
                <input
                  type="email"
                  value={newAdminEmail}
                  onChange={e => setNewAdminEmail(e.target.value)}
                  placeholder="Assign by email (e.g. lead@company.com)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                />
                {!parentGroupId && (
                  <select
                    value={newAdminId}
                    onChange={e => setNewAdminId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="">Or pick an active workspace member…</option>
                    {members.filter(m => m.status === 'ACTIVE').map(m => (
                      <option key={m.auth_user_id} value={m.auth_user_id}>
                        {m.name || m.email || m.auth_user_id}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                Cancel
              </button>
              <button type="submit" disabled={creating || !newName.trim()} className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white disabled:opacity-50">
                {creating ? 'Creating…' : 'Create Group'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Group Detail Modal */}
      {(activeGroup || loadingDetail) && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setActiveGroup(null)}>
          <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl flex flex-col space-y-5 overflow-y-auto" onClick={e => e.stopPropagation()}>
            {loadingDetail && !activeGroup ? (
              <div className="py-10 text-center text-sm text-slate-400">Loading group…</div>
            ) : activeGroup && (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-4 h-4 rounded-full" style={{ background: activeGroup.color || '#3b82f6' }} />
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{activeGroup.name}</h3>
                      {activeGroup.description && <p className="text-xs text-slate-500">{activeGroup.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isCurrentGroupAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setParentGroupId(activeGroup.id);
                          setActiveGroup(null);
                          setShowCreate(true);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600/15 text-blue-500 hover:bg-blue-600/25"
                      >
                        + Sub-Group
                      </button>
                    )}
                    {isWorkspaceAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteGroup(activeGroup.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                      >
                        Delete Group
                      </button>
                    )}
                    <button type="button" onClick={() => setActiveGroup(null)} className="px-2.5 py-1 text-slate-400 hover:text-white">✕</button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  🔒 <strong>Isolated Group Root:</strong> Files and permissions inside this group's root folder are private to this group's members and cannot be viewed by workspace admins or direct members.
                </div>

                {detailError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs">{detailError}</div>
                )}

                {/* Pool Quota Bar */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Group Storage Pool</span>
                    {!editingPool ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {activeGroup.storage_limit_bytes ? formatBytes(activeGroup.storage_limit_bytes) : 'Unlimited'}
                        </span>
                        {isWorkspaceAdmin && (
                          <button type="button" onClick={() => setEditingPool(true)} className="text-blue-500 hover:underline font-semibold">Edit</button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          value={editPoolGB}
                          onChange={e => setEditPoolGB(e.target.value)}
                          placeholder="GB"
                          className="w-24 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                        />
                        <button type="button" onClick={handleSavePool} className="px-2.5 py-1 rounded bg-blue-600 text-white text-xs font-semibold">Save</button>
                        <button type="button" onClick={() => setEditingPool(false)} className="px-2 py-1 text-xs text-slate-400">Cancel</button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Members in Group */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Members ({activeGroup.members?.length || 0})</h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {(!activeGroup.members || activeGroup.members.length === 0) ? (
                      <div className="p-4 text-xs text-slate-400 text-center">No members in this group yet.</div>
                    ) : activeGroup.members.map(m => (
                      <div key={m.auth_user_id} className="p-3 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white truncate">{m.name || m.email || m.auth_user_id}</div>
                          <div className="text-[11px] text-slate-500">
                            Used: {formatBytes(m.storage_used_bytes)} • Quota: {m.storage_limit_bytes ? formatBytes(m.storage_limit_bytes) : 'Pool / Unlimited'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full font-semibold text-[11px] ${
                            m.role === 'GROUP_ADMIN' ? 'bg-blue-500/10 text-blue-500' : 'bg-slate-500/10 text-slate-400'
                          }`}>
                            {m.role === 'GROUP_ADMIN' ? 'Group Admin' : 'Member'}
                          </span>
                          {(isWorkspaceAdmin || isGroupCreator) && (
                            <button
                              type="button"
                              onClick={() => handleUpdateGroupMember(m.auth_user_id, { role: m.role === 'GROUP_ADMIN' ? 'MEMBER' : 'GROUP_ADMIN' })}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px]"
                            >
                              {m.role === 'GROUP_ADMIN' ? 'Demote' : 'Make Admin'}
                            </button>
                          )}
                          {canManageActiveGroup && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const val = window.prompt('Set member quota in GB (empty = unlimited):', m.storage_limit_bytes ? (m.storage_limit_bytes / 1073741824).toFixed(2) : '');
                                  if (val === null) return;
                                  const bytes = val.trim() === '' ? null : Math.round(parseFloat(val) * 1073741824);
                                  handleUpdateGroupMember(m.auth_user_id, { storageLimitBytes: bytes });
                                }}
                                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px]"
                              >
                                Quota
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveGroupMember(m.auth_user_id)}
                                className="px-2 py-1 rounded text-rose-500 hover:bg-rose-500/10 text-[11px]"
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add member to group (by email OR workspace member) */}
                  {canManageActiveGroup && (
                    <form onSubmit={handleAddGroupMember} className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="email"
                        placeholder="Add by email (no workspace invite needed)"
                        value={addMemberEmail}
                        onChange={e => setAddMemberEmail(e.target.value)}
                        className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                      />
                      <select
                        value={addMemberId}
                        onChange={e => setAddMemberId(e.target.value)}
                        className="min-w-[150px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <option value="">Or workspace member…</option>
                        {members
                          .filter(wm => !activeGroup.members?.some(gm => gm.auth_user_id === wm.auth_user_id))
                          .map(wm => (
                            <option key={wm.auth_user_id} value={wm.auth_user_id}>
                              {wm.name || wm.email || wm.auth_user_id}
                            </option>
                          ))}
                      </select>
                      {isWorkspaceAdmin && (
                        <select
                          value={addMemberRole}
                          onChange={e => setAddMemberRole(e.target.value)}
                          className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <option value="MEMBER">Member</option>
                          <option value="GROUP_ADMIN">Group Admin</option>
                        </select>
                      )}
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Quota GB"
                        value={addMemberGB}
                        onChange={e => setAddMemberGB(e.target.value)}
                        className="w-24 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                      />
                      <button type="submit" disabled={!addMemberId && !addMemberEmail.trim()} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-50">
                        + Add
                      </button>
                    </form>
                  )}

                  {/* Request Group Admin Change (only for Group Admin who is NOT the group creator) */}
                  {isCurrentGroupAdmin && !isGroupCreator && (
                    <form onSubmit={handleSubmitAdminRequest} className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Request New Group Admin (sent to Group Creator)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="email"
                          required
                          placeholder="New Group Admin email"
                          value={reqTargetEmail}
                          onChange={e => setReqTargetEmail(e.target.value)}
                          className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Reason / note (optional)"
                          value={reqNote}
                          onChange={e => setReqNote(e.target.value)}
                          className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={submittingReq || !reqTargetEmail.trim()}
                          className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {submittingReq ? 'Sending…' : 'Request Change'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Group Folder ACLs (only visible to Group Admin of this group) */}
                {isCurrentGroupAdmin && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Group Folder Access ({activeGroup.acls?.length || 0})</h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {(!activeGroup.acls || activeGroup.acls.length === 0) ? (
                      <div className="p-4 text-xs text-slate-400 text-center">No folder permissions assigned to this group.</div>
                    ) : activeGroup.acls.map(a => (
                      <div key={`${a.item_type}-${a.id}`} className="p-3 flex items-center justify-between text-xs bg-white dark:bg-slate-900">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {a.item_type === 'folder' ? '📁' : '📄'} {a.item_name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full font-semibold text-[11px] ${
                            a.access_level === 'DENY' ? 'bg-rose-500/10 text-rose-500' : 'bg-blue-500/10 text-blue-500'
                          }`}>
                            {a.access_level}
                          </span>
                          {canManageActiveGroup && (
                            <button
                              type="button"
                              onClick={() => handleRevokeGroupAcl(a.item_type, a.item_id)}
                              className="text-rose-500 hover:underline text-[11px]"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isCurrentGroupAdmin && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        value={aclFolderId}
                        onChange={e => setAclFolderId(e.target.value)}
                        className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <option value="">Select folder to grant/deny…</option>
                        {folders.map(f => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                      </select>
                      <select
                        value={aclLevel}
                        onChange={e => setAclLevel(e.target.value)}
                        className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <option value="READ">READ (Viewer)</option>
                        <option value="WRITE">WRITE (Editor)</option>
                        <option value="FULL">FULL (Full Access)</option>
                        <option value="DENY">DENY (Block)</option>
                      </select>
                      <button type="button" onClick={handleAddGroupAcl} disabled={!aclFolderId} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-50">
                        Apply
                      </button>
                    </div>
                  )}
                </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
