import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import api from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { workspacesApi } from '../api/workspaces.js';
import ShareAccessModal from '../components/ShareAccessModal.jsx';
import FileViewerModal, { isViewableFile, getMimeTypeFromExt } from '../components/FileViewerModal.jsx';
import {
  Card,
  Tabs,
  SegmentedToggle,
  SearchInput,
  DataTable,
  IconButton,
  StatusPill,
  EmptyState,
} from '../components/ui/index.js';

const FileIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>
);
const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);
const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const ShieldIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

function formatBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B','KB','MB','GB','TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

export default function SharedPage() {
  const [data, setData] = useState({ inbound: [], outbound: [] });
  const [activeTab, setActiveTab] = useState('inbound');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'file' | 'folder'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(null);
  const [aclItem, setAclItem] = useState(null);
  const [workspaceMembersMap, setWorkspaceMembersMap] = useState({});
  const [viewingFile, setViewingFile] = useState(null);
  const [viewFileBlob, setViewFileBlob] = useState(null);
  const [viewFileBlobUrl, setViewFileBlobUrl] = useState(null);
  const { user } = useAuth();

  const fetchShared = useCallback(() => {
    setLoading(true);
    api.get('/files/shared')
      .then(res => {
        const body = res.data || {};
        let inbound = [];
        let outbound = [];
        if (Array.isArray(body.inbound) || Array.isArray(body.outbound)) {
          inbound = Array.isArray(body.inbound) ? body.inbound.map(x => ({ ...x, item_type: x.item_type || 'file' })) : [];
          outbound = Array.isArray(body.outbound) ? body.outbound.map(x => ({ ...x, item_type: x.item_type || 'file' })) : [];
        } else if (Array.isArray(body.data)) {
          inbound = body.data.map(x => ({ ...x, item_type: x.item_type || 'file' }));
        }
        setData({ inbound, outbound });
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Failed to load shared items.');
        setData({ inbound: [], outbound: [] });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchShared();
  }, [fetchShared]);

  useEffect(() => {
    const wsId = aclItem?.data?.workspace_id;
    if (!wsId || workspaceMembersMap[wsId]) return;
    workspacesApi.getMembers(wsId)
      .then(res => {
        const members = Array.isArray(res.data?.data) ? res.data.data : [];
        setWorkspaceMembersMap(prev => ({ ...prev, [wsId]: members }));
      })
      .catch(() => {});
  }, [aclItem?.data?.workspace_id, workspaceMembersMap]);

  async function handleDownloadFile(file) {
    setDownloading(file.id);
    try {
      let downloadName = file.file_name || 'download';
      if (file.file_extension) {
        const extStr = file.file_extension.replace(/^\./, '');
        if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
          downloadName = `${downloadName}.${extStr}`;
        }
      }
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download`, { responseType: 'blob' });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', downloadName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (e) {
      alert(e.response?.data?.message || 'Download failed');
    } finally {
      setDownloading(null);
    }
  }

  async function handleViewFile(file) {
    const ext = file.file_extension?.toLowerCase() || '';
    const isExecutable = ['.exe', '.bat', '.cmd', '.sh', '.msi', '.apk', '.app', '.run', '.bin'].includes(ext);
    if (isExecutable) {
      alert("Security restriction: Executable files cannot be viewed.");
      return;
    }

    if (!isViewableFile(file)) {
      alert("Preview is not available for this file format. Please download it to view on your device.");
      return;
    }
    
    setDownloading(file.id);
    try {
      const res = await api.get(`/files/workspace/${file.workspace_id}/${file.id}/download?inline=true`, { responseType: 'blob' });
      const mime = getMimeTypeFromExt(ext);
      const typedBlob = new Blob([res.data], { type: mime });
      const url = window.URL.createObjectURL(typedBlob);
      setViewFileBlob(typedBlob);
      setViewFileBlobUrl(url);
      setViewingFile(file);
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to open file for viewing');
    } finally {
      setDownloading(null);
    }
  }

  function handleCloseViewer() {
    if (viewFileBlobUrl) {
      window.URL.revokeObjectURL(viewFileBlobUrl);
    }
    setViewingFile(null);
    setViewFileBlob(null);
    setViewFileBlobUrl(null);
  }

  const inboundItems = Array.isArray(data?.inbound) ? data.inbound : [];
  const outboundItems = Array.isArray(data?.outbound) ? data.outbound : [];
  const rawItems = activeTab === 'inbound' ? inboundItems : outboundItems;
  const items = rawItems.filter(item => {
    if (typeFilter !== 'all' && (item.item_type || 'file') !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const name = (item.item_type === 'folder' ? item.name : item.file_name) || '';
      const ws = item.workspace_name || '';
      const grp = item.shared_via_group || '';
      return name.toLowerCase().includes(q) || ws.toLowerCase().includes(q) || grp.toLowerCase().includes(q);
    }
    return true;
  });

  const tableColumns = [
    {
      key: 'name',
      label: 'Name',
      render: (f) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
            {f.item_type === 'folder' ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
            ) : (
              <FileIcon />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-primary text-sm">
                {f.item_type === 'folder' ? f.name : f.file_name}
              </span>
              {f.shared_via_group && (
                <StatusPill variant="info">via {f.shared_via_group}</StatusPill>
              )}
            </div>
            {activeTab === 'outbound' && f.recipient_count > 0 && (
              <div className="text-[11px] text-muted mt-0.5">
                Shared with {f.recipient_count} recipient{f.recipient_count !== 1 ? 's' : ''}
                {Array.isArray(f.shared_with) && f.shared_with.length > 0 ? `: ${f.shared_with.slice(0, 2).join(', ')}${f.shared_with.length > 2 ? '…' : ''}` : ''}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'workspace_name',
      label: 'Workspace',
      render: (f) => <span className="text-xs text-secondary">{f.workspace_name || '—'}</span>,
    },
    {
      key: 'access_level',
      label: 'Access',
      render: (f) => <StatusPill variant="info">{f.access_level || 'READ'}</StatusPill>,
    },
    ...(activeTab === 'inbound'
      ? [{
          key: 'file_size',
          label: 'Size',
          render: (f) => (
            <span className="text-xs text-secondary font-mono">
              {f.item_type === 'file' ? formatBytes(f.file_size) : '—'}
            </span>
          ),
        }]
      : []),
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (f) => (
        <div className="flex items-center justify-end gap-1.5">
          {activeTab === 'outbound' && (
            <IconButton
              label="Manage Access"
              size="sm"
              onClick={() => setAclItem({ data: f, type: f.item_type || 'file' })}
            >
              <ShieldIcon />
            </IconButton>
          )}
          {f.item_type === 'folder' ? (
            <IconButton
              label="Open Folder"
              size="sm"
              onClick={() => window.open(`/shared/folder/${f.link_share_id}`, '_blank')}
            >
              <EyeIcon />
            </IconButton>
          ) : (
            <>
              {isViewableFile(f) && (
                <IconButton
                  label="View File"
                  size="sm"
                  disabled={downloading === f.id}
                  onClick={() => handleViewFile(f)}
                >
                  <EyeIcon />
                </IconButton>
              )}
              <IconButton
                label="Download File"
                size="sm"
                disabled={downloading === f.id}
                onClick={() => handleDownloadFile(f)}
              >
                <DownloadIcon />
              </IconButton>
            </>
          )}
        </div>
      ),
    },
  ];

  const rowsWithId = items.map(f => ({ ...f, _rowId: (f.item_type || 'file') + '_' + f.id }));

  return (
    <AppLayout
      active="/shared"
      title="Shared Items"
      subtitle="Manage files and folders shared with you, or shared by you across workspaces"
    >
      {viewingFile && (
        <FileViewerModal
          file={viewingFile}
          blob={viewFileBlob}
          blobUrl={viewFileBlobUrl}
          onClose={handleCloseViewer}
          onDownload={handleDownloadFile}
        />
      )}

      {aclItem && (
        <ShareAccessModal
          open={true}
          workspaceId={aclItem.data.workspace_id}
          item={aclItem.data}
          itemType={aclItem.type}
          members={workspaceMembersMap[aclItem.data.workspace_id] || []}
          currentUserEmail={user?.email}
          onClose={() => {
            setAclItem(null);
            fetchShared();
          }}
        />
      )}

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            items={[
              { value: 'inbound', label: 'Shared with me', count: inboundItems.length },
              { value: 'outbound', label: 'Shared by me', count: outboundItems.length },
            ]}
          />

          <div className="flex items-center gap-2.5 flex-wrap">
            <SegmentedToggle
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'file', label: 'Files' },
                { value: 'folder', label: 'Folders' },
              ]}
            />
            <SearchInput
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search shared items…"
              className="w-48 sm:w-56"
            />
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-sm font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-muted text-sm">Loading shared items…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShieldIcon />}
            title="No shared items found"
            description={
              activeTab === 'inbound'
                ? 'When another workspace member shares a file or folder with you, it will appear here.'
                : 'When you share files or folders with others, they will appear here.'
            }
          />
        ) : (
          <Card padding="none">
            <DataTable columns={tableColumns} data={rowsWithId} rowKey="_rowId" />
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
