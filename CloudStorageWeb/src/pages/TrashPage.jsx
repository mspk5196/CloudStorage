import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout.jsx';
import { trashApi } from '../api/trash.js';
import {
  Card,
  Button,
  IconButton,
  StatusPill,
  DataTable,
  EmptyState,
  ConfirmDialog,
} from '../components/ui/index.js';

const TrashIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
);

const RestoreIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10"/>
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
  </svg>
);

const XIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

const FolderIcon = () => (
  <svg className="w-4 h-4 text-accent-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
  </svg>
);

const FileIcon = () => (
  <svg className="w-4 h-4 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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

  const combinedRows = [
    ...trash.folders.map(f => ({ ...f, _kind: 'folder', id: `folder-${f.id}`, _raw: f })),
    ...trash.files.map(f => ({ ...f, _kind: 'file', id: `file-${f.id}`, _raw: f })),
  ];

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (row) => (
        <span className="inline-flex items-center gap-2 font-medium text-primary">
          {row._kind === 'folder' ? <FolderIcon /> : <FileIcon />}
          {row._kind === 'folder' ? row.name : row.file_name}
        </span>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (row) => (
        <StatusPill variant={row._kind === 'folder' ? 'info' : 'neutral'}>
          {row._kind === 'folder' ? 'Folder' : 'File'}
        </StatusPill>
      ),
    },
    {
      key: 'size',
      label: 'Size',
      render: (row) => (
        <span className="text-xs text-secondary">
          {row._kind === 'folder' ? '—' : formatBytes(row.file_size)}
        </span>
      ),
    },
    {
      key: 'deleted_at',
      label: 'Deleted At',
      render: (row) => (
        <span className="text-xs text-secondary">{formatDate(row.deleted_at)}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <IconButton
            label={row._kind === 'folder' ? 'Restore folder and contents' : 'Restore file'}
            size="sm"
            onClick={() => (row._kind === 'folder' ? handleRestoreFolder(row._raw) : handleRestoreFile(row._raw))}
            className="text-muted hover:text-accent-text hover:bg-accent-soft"
          >
            <RestoreIcon />
          </IconButton>
          <IconButton
            label="Delete permanently"
            size="sm"
            onClick={() => (row._kind === 'folder' ? handlePurgeFolder(row._raw) : handlePurgeFile(row._raw))}
            className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg"
          >
            <TrashIcon />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <AppLayout
      active="/workspaces"
      title="Trash Bin"
      subtitle="Deleted files and folders are retained here. You can restore them or permanently delete them."
      breadcrumbs={[
        { label: 'Workspaces', href: '/workspaces' },
        { label: 'Files', href: `/workspaces/${workspaceId}/files` },
        { label: 'Trash' },
      ]}
      actions={
        <div className="flex items-center gap-2.5">
          <Link to={`/workspaces/${workspaceId}/files`} className="no-underline">
            <Button type="button" variant="secondary" size="sm">
              Back to Files
            </Button>
          </Link>
          {totalItems > 0 && (
            <Button type="button" variant="danger" size="sm" onClick={() => setConfirmEmpty(true)}>
              <TrashIcon /> Empty Trash ({totalItems})
            </Button>
          )}
        </div>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-sm font-medium">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-6 p-4 rounded-control bg-pill-success-bg border border-success text-pill-success-text text-sm flex items-center justify-between font-medium">
          <span>{message}</span>
          <IconButton label="Dismiss message" size="sm" onClick={() => setMessage('')}>
            <XIcon />
          </IconButton>
        </div>
      )}

      <Card padding="none">
        {loading ? (
          <div className="p-12 text-center text-sm text-muted">Loading trash items...</div>
        ) : totalItems === 0 ? (
          <EmptyState
            icon={<span className="text-2xl">🎉</span>}
            title="Trash is empty"
            description="No deleted files or folders in this workspace."
          />
        ) : (
          <DataTable columns={columns} data={combinedRows} />
        )}
      </Card>

      <ConfirmDialog
        isOpen={confirmEmpty}
        onClose={() => setConfirmEmpty(false)}
        onConfirm={handleEmptyTrash}
        title="Empty Trash Bin?"
        message={`All ${totalItems} item(s) will be permanently deleted from the database and removal tasks will be dispatched to your host storage devices. This action cannot be reversed.`}
        confirmLabel="Empty Permanently"
        variant="danger"
      />
    </AppLayout>
  );
}
