import React, { useState, useEffect } from 'react';
import { foldersApi } from '../api/folders.js';

const FolderIcon = ({ open }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={open ? 'rgba(59,130,246,0.2)' : 'none'} stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 2-2 2v13a2 2 0 0 2 2 2Z"/>
  </svg>
);

const HomeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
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
  onConfirm
}) {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolderId, setSelectedFolderId] = useState(null); // null = Root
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

  if (!isOpen) return null;

  // Build folder hierarchy tree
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
    // Check if folderId is descendant of disabledFolderId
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
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            paddingLeft: 14 + depth * 20,
            borderRadius: 8,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.45 : 1,
            background: isSelected ? 'rgba(59,130,246,0.15)' : 'transparent',
            border: isSelected ? '1px solid rgba(59,130,246,0.4)' : '1px solid transparent',
            marginBottom: 2,
            transition: 'all 0.15s ease'
          }}
        >
          <FolderIcon open={isSelected} />
          <span style={{ fontSize: '0.875rem', fontWeight: isSelected ? 600 : 400, color: 'var(--text-primary)', flex: 1 }}>
            {folder.name}
          </span>
          {disabled && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Invalid target
            </span>
          )}
          {isSelected && !disabled && (
            <span style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 700 }}>
              Selected
            </span>
          )}
        </div>
        {folder.children.map(child => renderFolderItem(child, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
    }}>
      <div style={{
        width: '100%', maxWidth: 480, background: 'var(--bg-card)',
        border: '1px solid var(--border-default)', borderRadius: 16,
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', maxHeight: '85vh'
      }}>
        {/* Modal Header */}
        <div style={{
          padding: '18px 24px', borderBottom: '1px solid var(--border-default)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              fontSize: '1.25rem', cursor: 'pointer', padding: 4
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body / Folder Tree */}
        <div style={{ padding: '16px 20px', flex: 1, overflowY: 'auto' }}>
          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: '0.8125rem', marginBottom: 12
            }}>
              {error}
            </div>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
              Loading folders...
            </div>
          ) : (
            <div>
              {/* Workspace Root Option */}
              <div
                onClick={() => setSelectedFolderId(null)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 14px', borderRadius: 8, cursor: 'pointer',
                  background: selectedFolderId === null ? 'rgba(139,92,246,0.15)' : 'transparent',
                  border: selectedFolderId === null ? '1px solid rgba(139,92,246,0.4)' : '1px solid transparent',
                  marginBottom: 8, transition: 'all 0.15s ease'
                }}
              >
                <HomeIcon />
                <span style={{ fontSize: '0.875rem', fontWeight: selectedFolderId === null ? 700 : 500, color: 'var(--text-primary)', flex: 1 }}>
                  Workspace Root (Home)
                </span>
                {selectedFolderId === null && (
                  <span style={{ fontSize: '0.75rem', color: '#8b5cf6', fontWeight: 700 }}>
                    Selected
                  </span>
                )}
              </div>

              {/* Folder Hierarchy List */}
              {rootFolders.length > 0 ? (
                rootFolders.map(folder => renderFolderItem(folder, 0))
              ) : (
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '8px 14px' }}>
                  No subfolders created yet. Destination will be Workspace Root.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '16px 24px', borderTop: '1px solid var(--border-default)',
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12
        }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={submitting}
            style={{ width: 'auto', padding: '8px 18px', fontSize: '0.85rem' }}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={submitting || loading}
            style={{ width: 'auto', padding: '8px 20px', fontSize: '0.85rem' }}
          >
            {submitting ? 'Processing...' : actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
