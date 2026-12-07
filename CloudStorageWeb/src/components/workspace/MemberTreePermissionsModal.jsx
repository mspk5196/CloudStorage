import React, { useState, useEffect } from 'react';
import { membersApi } from '../../api/members.js';
import { foldersApi } from '../../api/folders.js';
import { filesApi } from '../../api/files.js';
import { Modal, Button, SearchInput } from '../ui/index.js';

const LEVELS = [
  { value: 'INHERIT', label: 'Inherit', activeClass: 'bg-pill-neutral-bg text-pill-neutral-text border-border-default' },
  { value: 'READ',    label: 'Read',    activeClass: 'bg-pill-info-bg text-pill-info-text border-border-focus' },
  { value: 'WRITE',   label: 'Write',   activeClass: 'bg-pill-warning-bg text-pill-warning-text border-warning' },
  { value: 'FULL',    label: 'Full',    activeClass: 'bg-pill-success-bg text-pill-success-text border-success' },
  { value: 'DENY',    label: 'Deny',    activeClass: 'bg-pill-danger-bg text-pill-danger-text border-danger' },
];

export default function MemberTreePermissionsModal({ workspaceId, member, onClose }) {
  const [folders, setFolders] = useState([]);
  const [expanded, setExpanded] = useState(new Set());
  const [filesByFolder, setFilesByFolder] = useState({});
  const [permMap, setPermMap] = useState({});
  const [dirtyMap, setDirtyMap] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const [fRes, rootFilesRes, permRes] = await Promise.all([
          foldersApi.getByWorkspace(workspaceId),
          filesApi.getByWorkspace(workspaceId, { limit: 200 }),
          membersApi.getPermissions(workspaceId, member.auth_user_id),
        ]);
        if (!active) return;
        setFolders(fRes.data?.data || []);

        const rootFiles = (rootFilesRes.data?.data || []).filter(fl => !fl.folder_id);
        setFilesByFolder({ root: rootFiles });

        const map = {};
        for (const p of permRes.data?.permissions || []) {
          map[`${p.type}:${p.id}`] = p.accessLevel;
        }
        setPermMap(map);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load workspace tree');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [workspaceId, member.auth_user_id]);

  const toggleExpand = async (folderId) => {
    const next = new Set(expanded);
    if (next.has(folderId)) {
      next.delete(folderId);
      setExpanded(next);
      return;
    }
    next.add(folderId);
    setExpanded(next);
    if (!filesByFolder[folderId]) {
      try {
        const res = await filesApi.getByWorkspace(workspaceId, { folderId, limit: 200 });
        setFilesByFolder(prev => ({ ...prev, [folderId]: res.data?.data || [] }));
      } catch (_) {}
    }
  };

  const setItemLevel = (type, id, level) => {
    const key = `${type}:${id}`;
    setPermMap(prev => ({ ...prev, [key]: level }));
    setDirtyMap(prev => ({ ...prev, [key]: { id, type, accessLevel: level } }));
  };

  const handleSave = async () => {
    const updates = Object.values(dirtyMap);
    if (updates.length === 0) {
      onClose();
      return;
    }
    setSaving(true);
    setError('');
    try {
      await membersApi.updatePermissionsBulk(workspaceId, member.auth_user_id, updates);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const renderLevelPills = (type, id) => {
    const current = permMap[`${type}:${id}`] || 'INHERIT';
    return (
      <div className="flex items-center gap-1 shrink-0 bg-subtle p-0.5 rounded-control border border-border-default">
        {LEVELS.map(lv => (
          <button
            key={lv.value}
            type="button"
            onClick={() => setItemLevel(type, id, lv.value)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ui-transition cursor-pointer ${
              current === lv.value
                ? lv.activeClass
                : 'border-transparent bg-transparent text-secondary hover:text-primary hover:bg-surface-hover'
            }`}
          >
            {lv.label}
          </button>
        ))}
      </div>
    );
  };

  const renderFolderBranch = (parentId = null, depth = 0) => {
    const childFolders = folders.filter(f => (f.parent_folder_id || null) === parentId);
    const childFiles = parentId === null ? (filesByFolder.root || []) : (filesByFolder[parentId] || []);

    return (
      <>
        {childFolders
          .filter(f => !search || f.name.toLowerCase().includes(search.toLowerCase()))
          .map(folder => {
            const isOpen = expanded.has(folder.id);
            return (
              <div key={`fd-${folder.id}`} className="mb-1">
                <div
                  className="flex items-center justify-between gap-2 py-2 px-2.5 rounded-control bg-surface border border-border-default hover:border-border-focus ui-transition"
                  style={{ paddingLeft: `${depth * 18 + 10}px` }}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(folder.id)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left text-xs font-semibold text-primary cursor-pointer bg-transparent border-none p-0"
                  >
                    <span className="text-[10px] text-muted w-3">{isOpen ? '▼' : '▶'}</span>
                    <span>📁</span>
                    <span className="truncate">{folder.name}</span>
                  </button>
                  {renderLevelPills('folder', folder.id)}
                </div>
                {isOpen && <div className="mt-1">{renderFolderBranch(folder.id, depth + 1)}</div>}
              </div>
            );
          })}
        {childFiles
          .filter(fl => !search || fl.file_name.toLowerCase().includes(search.toLowerCase()))
          .map(file => (
            <div
              key={`fl-${file.id}`}
              className="mb-1 flex items-center justify-between gap-2 py-2 px-2.5 rounded-control bg-surface border border-border-row hover:border-border-focus ui-transition"
              style={{ paddingLeft: `${depth * 18 + 26}px` }}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1 text-xs font-medium text-primary">
                <span>📄</span>
                <span className="truncate">{file.file_name}</span>
              </div>
              {renderLevelPills('file', file.id)}
            </div>
          ))}
      </>
    );
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Permissions — ${member.name || member.email}`}
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs text-muted">
            {Object.keys(dirtyMap).length} pending change{Object.keys(dirtyMap).length !== 1 ? 's' : ''}
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} loading={saving}>
              {saving ? 'Saving…' : 'Save Permissions'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-secondary m-0">
          {member.status === 'INACTIVE'
            ? 'Pre-provisioning access (activates when invite is accepted).'
            : 'Configure folder & file overrides. Deny overrides inherited access.'}
        </p>

        <SearchInput
          placeholder="Filter folders or loaded files…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {error && (
          <div className="p-2.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {error}
          </div>
        )}

        <div className="overflow-y-auto border border-border-default rounded-card p-2 bg-subtle min-h-[260px] max-h-[50vh]">
          {loading ? (
            <div className="py-12 text-center text-xs text-muted">Loading folder tree…</div>
          ) : (
            renderFolderBranch(null, 0)
          )}
        </div>
      </div>
    </Modal>
  );
}
