import React, { useState, useEffect } from 'react';
import { membersApi } from '../../api/members.js';
import { foldersApi } from '../../api/folders.js';
import { filesApi } from '../../api/files.js';

const LEVELS = [
  { value: 'INHERIT', label: 'Inherit', color: 'text-slate-400 bg-slate-800/50 border-slate-700' },
  { value: 'READ', label: 'Read', color: 'text-blue-400 bg-blue-500/15 border-blue-500/40' },
  { value: 'WRITE', label: 'Write', color: 'text-amber-400 bg-amber-500/15 border-amber-500/40' },
  { value: 'FULL', label: 'Full', color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40' },
  { value: 'DENY', label: 'Deny', color: 'text-rose-400 bg-rose-500/15 border-rose-500/40' },
];

export default function MemberTreePermissionsModal({ workspaceId, member, onClose }) {
  const [folders, setFolders] = useState([]);
  const [expanded, setExpanded] = useState(new Set());
  const [filesByFolder, setFilesByFolder] = useState({}); // folderId|'root' -> files[]
  const [permMap, setPermMap] = useState({}); // 'folder:id'|'file:id' -> level
  const [dirtyMap, setDirtyMap] = useState({}); // 'folder:id'|'file:id' -> { id, type, accessLevel }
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
      <div className="flex items-center gap-1 shrink-0">
        {LEVELS.map(lv => (
          <button
            key={lv.value}
            type="button"
            onClick={() => setItemLevel(type, id, lv.value)}
            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition cursor-pointer ${
              current === lv.value
                ? lv.color
                : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/40'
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
              <div key={`fd-${folder.id}`}>
                <div
                  className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/40"
                  style={{ paddingLeft: `${depth * 18 + 8}px` }}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(folder.id)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <span className="text-[10px] text-slate-400 w-3">{isOpen ? '▼' : '▶'}</span>
                    <span>📁</span>
                    <span className="truncate">{folder.name}</span>
                  </button>
                  {renderLevelPills('folder', folder.id)}
                </div>
                {isOpen && renderFolderBranch(folder.id, depth + 1)}
              </div>
            );
          })}
        {childFiles
          .filter(fl => !search || fl.file_name.toLowerCase().includes(search.toLowerCase()))
          .map(file => (
            <div
              key={`fl-${file.id}`}
              className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/40"
              style={{ paddingLeft: `${depth * 18 + 24}px` }}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1 text-xs text-slate-600 dark:text-slate-300">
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
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl flex flex-col space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Permissions — {member.name || member.email}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {member.status === 'INACTIVE' ? 'Pre-provisioning access (activates when invite is accepted).' : 'Configure folder & file overrides. Deny overrides inherited access.'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white px-2">✕</button>
        </div>

        <input
          type="text"
          placeholder="Filter folders or loaded files…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
        />

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs">{error}</div>
        )}

        <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2 bg-slate-50/50 dark:bg-slate-950/60 min-h-[260px]">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading folder tree…</div>
          ) : (
            renderFolderBranch(null, 0)
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-slate-400">
            {Object.keys(dirtyMap).length} pending change{Object.keys(dirtyMap).length !== 1 ? 's' : ''}
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Permissions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
