import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { auditApi } from '../api/audit.js';
import {
  Card,
  Button,
  StatusPill,
  Avatar,
  DataTable,
} from '../components/ui/index.js';

function getActionDisplay(rawAction) {
  if (!rawAction) return { label: 'Activity', variant: 'info' };

  const text = rawAction.trim();
  const upper = text.toUpperCase();

  if (!text.startsWith('GET') && !text.startsWith('POST') && !text.startsWith('PUT') && !text.startsWith('PATCH') && !text.startsWith('DELETE') && !text.includes('/')) {
    if (upper.includes('UPLOAD')) return { label: text, variant: 'success' };
    if (upper.includes('DELETE') || upper.includes('REMOVE')) return { label: text, variant: 'danger' };
    if (upper.includes('SHARE')) return { label: text, variant: 'info' };
    if (upper.includes('RENAME') || upper.includes('MOVE')) return { label: text, variant: 'info' };
    if (upper.includes('MEMBER') || upper.includes('PERMISSION') || upper.includes('ROLE')) return { label: text, variant: 'warning' };
    return { label: text, variant: 'neutral' };
  }

  if (upper.includes('/UPLOAD')) return { label: 'Uploaded File', variant: 'success' };
  if (upper.includes('/SHARE')) return { label: 'Created Share Link', variant: 'info' };
  if (upper.includes('/COPY')) return { label: 'Copied File', variant: 'info' };
  if (upper.includes('/MOVE')) return { label: upper.includes('/FOLDERS') ? 'Moved Folder' : 'Moved File', variant: 'info' };
  if (upper.includes('/RENAME')) return { label: upper.includes('/FOLDERS') ? 'Renamed Folder' : 'Renamed File', variant: 'info' };
  if (upper.includes('/STAR')) return { label: upper.includes('/UNSTAR') ? 'Unstarred File' : 'Starred File', variant: 'warning' };
  if (upper.startsWith('DELETE')) {
    if (upper.includes('/FOLDERS')) return { label: 'Deleted Folder', variant: 'danger' };
    if (upper.includes('/MEMBERS')) return { label: 'Removed Member', variant: 'danger' };
    if (upper.includes('/WORKSPACES')) return { label: 'Deleted Workspace', variant: 'danger' };
    return { label: 'Deleted File', variant: 'danger' };
  }
  if (upper.startsWith('POST')) {
    if (upper.includes('/FOLDERS')) return { label: 'Created Folder', variant: 'success' };
    if (upper.includes('/MEMBERS')) return { label: 'Added Member', variant: 'info' };
    return { label: 'Uploaded File', variant: 'success' };
  }
  if (upper.startsWith('PATCH') || upper.startsWith('PUT')) {
    if (upper.includes('/MEMBERS')) return { label: 'Updated Member Role', variant: 'warning' };
    if (upper.includes('/ACL')) return { label: 'Updated Permissions', variant: 'warning' };
    if (upper.includes('/WORKSPACES')) return { label: 'Updated Settings', variant: 'info' };
    return { label: 'Updated Item', variant: 'info' };
  }

  return { label: 'Workspace Activity', variant: 'neutral' };
}

function getItemDisplay(log) {
  if (log.item_name && log.item_name.trim()) return log.item_name;
  if (log.item_type) {
    const type = log.item_type.toLowerCase();
    if (type === 'file') return 'File';
    if (type === 'folder') return 'Folder';
    if (type === 'workspace') return 'Workspace Settings';
    if (type === 'member') return 'Workspace Member';
    if (type === 'access_control' || type === 'acl') return 'Access Permissions';
    return type.charAt(0).toUpperCase() + type.slice(1);
  }
  return 'Workspace item';
}

function getUserDisplay(log) {
  if (log.user_email) return log.user_email;
  if (log.auth_user_id) {
    return log.auth_user_id.length > 16
      ? `User (${log.auth_user_id.slice(0, 8)}...)`
      : log.auth_user_id;
  }
  return 'System';
}

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function WorkspaceAuditPage() {
  const { id: workspaceId } = useParams();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const limit = 50;

  useEffect(() => {
    loadLogs();
  }, [workspaceId, page]);

  async function loadLogs() {
    setLoading(true);
    setError('');
    try {
      const offset = page * limit;
      const res = await auditApi.getLogs(workspaceId, { limit, offset });
      setLogs(res.data?.data || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }

  const columns = [
    {
      key: 'created_at',
      label: 'Date & Time',
      render: (log) => (
        <span className="text-secondary whitespace-nowrap text-xs">
          {formatDateTime(log.created_at)}
        </span>
      ),
    },
    {
      key: 'user',
      label: 'User',
      render: (log) => (
        <div className="inline-flex items-center gap-2 font-medium text-primary text-xs">
          <Avatar name={log.user_email || log.auth_user_id || 'U'} size="sm" />
          <span className="break-all">{getUserDisplay(log)}</span>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Activity',
      render: (log) => {
        const actionInfo = getActionDisplay(log.action);
        return <StatusPill variant={actionInfo.variant}>{actionInfo.label}</StatusPill>;
      },
    },
    {
      key: 'item',
      label: 'Item Affected',
      render: (log) => (
        <span className="text-primary text-xs break-words max-w-[300px] inline-block">
          {getItemDisplay(log)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (log) => {
        const isSuccess = !log.status_code || log.status_code < 400;
        return (
          <StatusPill variant={isSuccess ? 'success' : 'danger'} dot>
            {isSuccess ? 'Success' : 'Failed'}
          </StatusPill>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-primary m-0">Audit Logs</h2>
          <p className="text-xs text-secondary m-0 mt-1">
            View recent user activities and changes made within this workspace.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={loadLogs}
          disabled={loading}
          loading={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
          {error}
        </div>
      )}

      <Card padding="none">
        <DataTable
          columns={columns}
          data={logs}
          loading={loading && logs.length === 0}
          emptyTitle="No activity recorded yet in this workspace."
          emptyIcon={<span className="text-lg">📋</span>}
          pagination={
            total > limit
              ? {
                  page,
                  pageSize: limit,
                  total,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      </Card>
    </div>
  );
}
