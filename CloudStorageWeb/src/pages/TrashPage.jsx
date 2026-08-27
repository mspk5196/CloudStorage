import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Sidebar } from './DashboardPage.jsx';
import { trashApi } from '../api/trash.js';

// ─── Icons (inline SVG, matching project convention) ─────────────────────────
const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
);
const RestoreIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
);
const XIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);
const FolderIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
);
const FileIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
);

const iconBtn = {
  background: 'transparent', border: 'none', cursor: 'pointer',
  color: 'var(--text-muted)', padding: '2px 4px', borderRadius: 4,
  display: 'inline-flex', alignItems: 'center',
};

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

/**
 * TrashPage — lists soft-deleted files & folders for a workspace.
 * Supports restore and permanent delete (purge), plus "Empty trash".
 */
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

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [workspaceId]);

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
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar active="/workspaces" />
      <main style={{ flex: 1, padding: '40px 48px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26 }}>Trash</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 14 }}>
              Deleted items are kept here until you empty the trash.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <Link to={`/workspaces/${workspaceId}/files`} className="btn btn-outline" style={{ width: 'auto', padding: '9px 16px' }}>
              Back to files
            </Link>
            {totalItems > 0 && (
              <button className="btn btn-outline" style={{ width: 'auto', padding: '9px 16px', color: '#ef4444', borderColor: '#ef4444' }}
                onClick={() => setConfirmEmpty(true)}>
                <TrashIcon /> Empty trash ({totalItems})
              </button>
            )}
          </div>
        </div>

        {error && <div className="alert alert-error" style={{ marginTop: 16 }}>{error}</div>}
        {message && (
          <div className="alert alert-success" style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{message}</span>
            <button onClick={() => setMessage('')} style={{ ...iconBtn, color: 'inherit' }}><XIcon /></button>
          </div>
        )}

        <div style={{
          marginTop: 20, background: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: 14, overflow: 'hidden',
        }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</div>
          ) : totalItems === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Trash is empty 🎉
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)', textAlign: 'left' }}>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Type</th>
                  <th style={thStyle}>Size</th>
                  <th style={thStyle}>Deleted</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {trash.folders.map((f) => (
                  <tr key={`folder-${f.id}`} style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <td style={tdStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ color: '#60a5fa' }}><FolderIcon /></span> {f.name}
                      </span>
                    </td>
                    <td style={tdStyle}>Folder</td>
                    <td style={tdStyle}>—</td>
                    <td style={tdStyle}>{formatDate(f.deleted_at)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button title="Restore folder and contents" style={iconBtn} onClick={() => handleRestoreFolder(f)}><RestoreIcon /></button>
                      <button title="Delete permanently" style={{ ...iconBtn, color: '#ef4444' }} onClick={() => handlePurgeFolder(f)}><TrashIcon /></button>
                    </td>
                  </tr>
                ))}
                {trash.files.map((f) => (
                  <tr key={`file-${f.id}`} style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <td style={tdStyle}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ color: 'var(--text-muted)' }}><FileIcon /></span> {f.file_name}
                      </span>
                    </td>
                    <td style={tdStyle}>File</td>
                    <td style={tdStyle}>{formatBytes(f.file_size)}</td>
                    <td style={tdStyle}>{formatDate(f.deleted_at)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button title="Restore file" style={iconBtn} onClick={() => handleRestoreFile(f)}><RestoreIcon /></button>
                      <button title="Delete permanently" style={{ ...iconBtn, color: '#ef4444' }} onClick={() => handlePurgeFile(f)}><TrashIcon /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Empty-trash confirmation modal */}
        {confirmEmpty && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
          }} onClick={() => setConfirmEmpty(false)}>
            <div onClick={(e) => e.stopPropagation()} style={{
              width: '100%', maxWidth: 400, background: 'var(--bg-card)',
              border: '1px solid var(--border-default)', borderRadius: 14, padding: 28,
            }}>
              <h3 style={{ margin: '0 0 8px' }}>Empty trash?</h3>
              <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: 14 }}>
                All {totalItems} item(s) will be permanently deleted from the index and removal tasks will be queued on your devices. This cannot be undone.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button className="btn btn-outline" style={{ width: 'auto', padding: '9px 16px' }} onClick={() => setConfirmEmpty(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ width: 'auto', padding: '9px 16px', background: '#ef4444', borderColor: '#ef4444' }} onClick={handleEmptyTrash}>
                  Delete everything
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const thStyle = {
  padding: '12px 16px', fontSize: 12, textTransform: 'uppercase',
  letterSpacing: 0.5, color: 'var(--text-muted)', fontWeight: 600,
};
const tdStyle = { padding: '12px 16px', fontSize: 14 };
