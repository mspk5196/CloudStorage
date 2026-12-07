import React, { useState, useEffect } from 'react';
import { foldersApi } from '../api/folders.js';
import { Modal, Button, StatusPill } from './ui/index.js';

const FolderIcon = ({ open }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={open ? 'text-accent-text' : 'text-secondary'}
  >
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
);

const HomeIcon = ({ active }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={active ? 'text-accent-text' : 'text-secondary'}
  >
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

export default function FolderPickerModal({
  isOpen,
  onClose,
  title = 'Select Destination Folder',
  actionLabel = 'Confirm Destination',
  workspaceId,
  currentFolderId = null,
  disabledFolderId = null,
  onConfirm,
}) {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && workspaceId) {
      setLoading(true);
      setError('');
      setSelectedFolderId(currentFolderId || null);
      foldersApi.getByWorkspace(workspaceId)
        .then(res => {
          if (res.data?.success) {
            setFolders(res.data.data || []);
          }
        })
        .catch(err => setError(err.message || 'Failed to load folders'))
        .finally(() => setLoading(false));
    }
  }, [isOpen, workspaceId, currentFolderId]);

  const folderMap = {};
  folders.forEach(f => { folderMap[f.id] = { ...f, children: [] }; });
  const rootFolders = [];

  folders.forEach(f => {
    if (f.parent_folder_id && folderMap[f.parent_folder_id]) {
      folderMap[f.parent_folder_id].children.push(folderMap[f.id]);
    } else {
      rootFolders.push(folderMap[f.id]);
    }
  });

  const isFolderDisabled = (folderId) => {
    if (!disabledFolderId) return false;
    if (folderId === disabledFolderId) return true;
    let curr = folderMap[folderId];
    while (curr) {
      if (curr.id === disabledFolderId || curr.parent_folder_id === disabledFolderId) return true;
      curr = folderMap[curr.parent_folder_id];
    }
    return false;
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setError('');
    try {
      await onConfirm(selectedFolderId);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const renderFolderItem = (folder, depth = 0) => {
    const disabled = isFolderDisabled(folder.id);
    const isSelected = selectedFolderId === folder.id;

    return (
      <React.Fragment key={folder.id}>
        <div
          onClick={() => { if (!disabled) setSelectedFolderId(folder.id); }}
          style={{ paddingLeft: `${14 + depth * 20}px` }}
          className={`flex items-center gap-2.5 pr-3.5 py-2.5 rounded-control mb-0.5 ui-transition border ${
            disabled
              ? 'cursor-not-allowed opacity-45 border-transparent'
              : isSelected
              ? 'cursor-pointer bg-accent-soft border-border-focus'
              : 'cursor-pointer border-transparent hover:bg-surface-hover'
          }`}
        >
          <FolderIcon open={isSelected} />
          <span className={`text-sm flex-1 truncate ${isSelected ? 'font-semibold text-primary' : 'text-primary'}`}>
            {folder.name}
          </span>
          {disabled && (
            <span className="text-[11px] text-muted italic">Invalid target</span>
          )}
          {isSelected && !disabled && (
            <StatusPill variant="info">Selected</StatusPill>
          )}
        </div>
        {folder.children.map(child => renderFolderItem(child, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} loading={submitting} disabled={submitting || loading}>
            {submitting ? 'Processing...' : actionLabel}
          </Button>
        </>
      }
    >
      {error && (
        <div className="mb-3 px-3.5 py-2.5 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-sm text-muted">
          Loading folders...
        </div>
      ) : (
        <div className="max-h-[55vh] overflow-y-auto space-y-1">
          <div
            onClick={() => setSelectedFolderId(null)}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-control mb-2 cursor-pointer ui-transition border ${
              selectedFolderId === null
                ? 'bg-accent-soft border-border-focus'
                : 'border-transparent hover:bg-surface-hover'
            }`}
          >
            <HomeIcon active={selectedFolderId === null} />
            <span className={`text-sm flex-1 ${selectedFolderId === null ? 'font-semibold text-primary' : 'font-medium text-primary'}`}>
              Workspace Root (Home)
            </span>
            {selectedFolderId === null && (
              <StatusPill variant="info">Selected</StatusPill>
            )}
          </div>

          {rootFolders.length > 0 ? (
            rootFolders.map(folder => renderFolderItem(folder, 0))
          ) : (
            <div className="text-xs text-muted italic px-3.5 py-2">
              No subfolders created yet. Destination will be Workspace Root.
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
