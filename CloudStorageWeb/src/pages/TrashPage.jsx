import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import { trashApi } from '../api/trash.js';

// ─── Icons ──────────────────────────────────────────────────────────────────
const TrashIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
);

const RestoreIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10"/>
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
  </svg>
);

const XIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const FolderIcon = () => (
  <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
  </svg>
);

const FileIcon = () => (
  <svg className="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
    <polyline points="13 2 13 9 20 9"/>
  </svg>
);

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let n = Number(bytes);
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

export default function TrashPage() {
  const { id: workspaceId } = useParams();
  const [trash, setTrash] = useState({ files: [], folders: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  async function load() {
    if (!workspaceId) return;
    setLoading(true);
    setError('');
    try {
      const res = await trashApi.list(workspaceId);
      setTrash(res.data?.data || { files: [], folders: [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load trash');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [workspaceId]);

  async function handleRestoreFile(file) {
    try {
      await trashApi.restoreFile(workspaceId, file.id);
      setMessage(`"${file.file_name}" restored`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to restore file');
    }
  }

  async function handleRestoreFolder(folder) {
    try {
      await trashApi.restoreFolder(workspaceId, folder.id);
      setMessage(`Folder "${folder.name}" and its contents restored`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to restore folder');
    }
  }

  async function handlePurgeFile(file) {
    if (!window.confirm(`Permanently delete "${file.file_name}"? This cannot be undone.`)) return;
    try {
      await trashApi.purgeFile(workspaceId, file.id);
      setMessage(`"${file.file_name}" permanently deleted`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to permanently delete file');
    }
  }

  async function handlePurgeFolder(folder) {
    if (!window.confirm(`Permanently delete folder "${folder.name}"? This cannot be undone.`)) return;
    try {
      await trashApi.purgeFolder(workspaceId, folder.id);
      setMessage(`Folder "${folder.name}" permanently deleted`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to permanently delete folder');
    }
  }

  async function handleEmptyTrash() {
    setConfirmEmpty(false);
    try {
      const res = await trashApi.empty(workspaceId, true);
      setMessage(res.data?.message || 'Trash emptied');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to empty trash');
    }
  }

  const totalItems = trash.files.length + trash.folders.length;

  return (
    <AppLayout
      active="/workspaces"
      breadcrumbs={[
        { label: 'Workspaces', href: '/workspaces' },
        { label: 'Files', href: `/workspaces/${workspaceId}/files` },
        { label: 'Trash' },
      ]}
      actions={
        <div className="flex items-center gap-2.5">
          <Link
            to={`/workspaces/${workspaceId}/files`}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors no-underline"
          >
            Back to Files
          </Link>
          {totalItems > 0 && (
            <button
              onClick={() => setConfirmEmpty(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/25 transition-colors cursor-pointer"
            >
              <TrashIcon /> Empty Trash ({totalItems})
            </button>
          )}
        </div>
      }
    >
      <div className="mb-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Trash Bin
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Deleted files and folders are retained here. You can restore them or permanently delete them.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage('')} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <XIcon />
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">Loading trash items...</div>
        ) : totalItems === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <div className="text-3xl mb-2">🎉</div>
            <div className="font-semibold text-slate-900 dark:text-white">Trash is empty</div>
            <div className="text-xs text-slate-500 mt-1">No deleted files or folders in this workspace.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/40 border-b border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-400 uppercase font-semibold tracking-wider">
                  <th className="py-3 px-6">Name</th>
                  <th className="py-3 px-6">Type</th>
                  <th className="py-3 px-6">Size</th>
                  <th className="py-3 px-6">Deleted At</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {trash.folders.map(f => (
                  <tr key={`folder-${f.id}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900 dark:text-white">
                      <span className="inline-flex items-center gap-2">
                        <FolderIcon /> {f.name}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">Folder</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">—</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{formatDate(f.deleted_at)}</td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap space-x-2">
                      <button
                        title="Restore folder and contents"
                        onClick={() => handleRestoreFolder(f)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer"
                      >
                        <RestoreIcon />
                      </button>
                      <button
                        title="Delete permanently"
                        onClick={() => handlePurgeFolder(f)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}

                {trash.files.map(f => (
                  <tr key={`file-${f.id}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900 dark:text-white">
                      <span className="inline-flex items-center gap-2">
                        <FileIcon /> {f.file_name}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">File</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{formatBytes(f.file_size)}</td>
                    <td className="py-3.5 px-6 text-xs text-slate-500">{formatDate(f.deleted_at)}</td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap space-x-2">
                      <button
                        title="Restore file"
                        onClick={() => handleRestoreFile(f)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer"
                      >
                        <RestoreIcon />
                      </button>
                      <button
                        title="Delete permanently"
                        onClick={() => handlePurgeFile(f)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Empty Trash Confirmation Modal */}
      {confirmEmpty && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Empty Trash Bin?
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
              All {totalItems} item(s) will be permanently deleted from the database and removal tasks will be dispatched to your host storage devices. This action cannot be reversed.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmEmpty(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEmptyTrash}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-500/25 transition-colors cursor-pointer"
              >
                Empty Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
