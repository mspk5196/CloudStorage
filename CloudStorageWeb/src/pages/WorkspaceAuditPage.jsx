import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { auditApi } from '../api/audit.js';

function getActionDisplay(rawAction) {
  if (!rawAction) return { label: 'Activity', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)' };
  
  const text = rawAction.trim();
  const upper = text.toUpperCase();

  // If already clean human-readable action name
  if (!text.startsWith('GET') && !text.startsWith('POST') && !text.startsWith('PUT') && !text.startsWith('PATCH') && !text.startsWith('DELETE') && !text.includes('/')) {
    if (upper.includes('UPLOAD')) return { label: text, color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
    if (upper.includes('DELETE') || upper.includes('REMOVE')) return { label: text, color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' };
    if (upper.includes('SHARE')) return { label: text, color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' };
    if (upper.includes('RENAME') || upper.includes('MOVE')) return { label: text, color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
    if (upper.includes('MEMBER') || upper.includes('PERMISSION') || upper.includes('ROLE')) return { label: text, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
    return { label: text, color: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)' };
  }

  // Parse legacy endpoint actions into end-user friendly descriptions
  if (upper.includes('/UPLOAD')) {
    return { label: 'Uploaded File', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
  }
  if (upper.includes('/SHARE')) {
    return { label: 'Created Share Link', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' };
  }
  if (upper.includes('/COPY')) {
    return { label: 'Copied File', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
  }
  if (upper.includes('/MOVE')) {
    return { label: upper.includes('/FOLDERS') ? 'Moved Folder' : 'Moved File', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
  }
  if (upper.includes('/RENAME')) {
    return { label: upper.includes('/FOLDERS') ? 'Renamed Folder' : 'Renamed File', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
  }
  if (upper.includes('/STAR')) {
    return { label: upper.includes('/UNSTAR') ? 'Unstarred File' : 'Starred File', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
  }
  if (upper.startsWith('DELETE')) {
    if (upper.includes('/FOLDERS')) return { label: 'Deleted Folder', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' };
    if (upper.includes('/MEMBERS')) return { label: 'Removed Member', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' };
    if (upper.includes('/WORKSPACES')) return { label: 'Deleted Workspace', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' };
    return { label: 'Deleted File', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)' };
  }
  if (upper.startsWith('POST')) {
    if (upper.includes('/FOLDERS')) return { label: 'Created Folder', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
    if (upper.includes('/MEMBERS')) return { label: 'Added Member', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' };
    return { label: 'Uploaded File', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
  }
  if (upper.startsWith('PATCH') || upper.startsWith('PUT')) {
    if (upper.includes('/MEMBERS')) return { label: 'Updated Member Role', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
    if (upper.includes('/ACL')) return { label: 'Updated Permissions', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
    if (upper.includes('/WORKSPACES')) return { label: 'Updated Settings', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
    return { label: 'Updated Item', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' };
  }

  return { label: 'Workspace Activity', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)' };
}

function getItemDisplay(log) {
  if (log.item_name && log.item_name.trim()) {
    return log.item_name;
  }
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

  const cardStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 16,
    overflow: 'hidden',
    padding: '24px 28px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
  };

  return (
    <div style={{ animation: 'fadeInUp 0.4s ease both' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 6 }}>Audit Logs</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            View recent user activities and changes made within this workspace.
          </p>
        </div>
        <button
          onClick={loadLogs}
          disabled={loading}
          className="btn btn-outline"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            fontSize: '0.8125rem',
            borderRadius: 8,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}>
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
          </svg>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: 10, marginBottom: 16, fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      <div style={cardStyle}>
        {loading && logs.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading activity history...
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Date & Time</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>User</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Activity</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Item Affected</th>
                    <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)', fontWeight: 600 }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                        <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>📋</div>
                        No activity recorded yet in this workspace.
                      </td>
                    </tr>
                  ) : (
                    logs.map(log => {
                      const actionInfo = getActionDisplay(log.action);
                      const isSuccess = !log.status_code || log.status_code < 400;

                      return (
                        <tr key={log.id} style={{ borderBottom: '1px solid var(--border-default)', transition: 'background 0.15s' }}>
                          {/* Date & Time */}
                          <td style={{ padding: '14px 16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                            {formatDateTime(log.created_at)}
                          </td>

                          {/* User */}
                          <td style={{ padding: '14px 16px', wordBreak: 'break-all', fontWeight: 500 }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                              <div style={{
                                width: 26, height: 26, borderRadius: '50%',
                                background: 'var(--accent-blue-subtle, rgba(59,130,246,0.12))',
                                color: 'var(--accent-blue, #3b82f6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.75rem', fontWeight: 700, flexShrink: 0
                              }}>
                                {(log.user_email || log.auth_user_id || 'U').charAt(0).toUpperCase()}
                              </div>
                              <span>{getUserDisplay(log)}</span>
                            </div>
                          </td>

                          {/* Activity */}
                          <td style={{ padding: '14px 16px' }}>
                            <span style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: 6,
                              fontSize: '0.8125rem',
                              fontWeight: 600,
                              background: actionInfo.bg,
                              color: actionInfo.color,
                            }}>
                              {actionInfo.label}
                            </span>
                          </td>

                          {/* Item Affected */}
                          <td style={{ padding: '14px 16px', color: 'var(--text-primary)', maxWidth: 300, wordBreak: 'break-word' }}>
                            {getItemDisplay(log)}
                          </td>

                          {/* Status */}
                          <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                            {isSuccess ? (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '4px 10px',
                                borderRadius: 20,
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                background: 'rgba(16, 185, 129, 0.12)',
                                color: '#10b981',
                                border: '1px solid rgba(16, 185, 129, 0.25)',
                              }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                                Success
                              </span>
                            ) : (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '4px 10px',
                                borderRadius: 20,
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                background: 'rgba(239, 68, 68, 0.12)',
                                color: '#ef4444',
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                              }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                                Failed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {total > limit && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-default)' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  Showing {page * limit + 1} to {Math.min((page + 1) * limit, total)} of {total} entries
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button 
                    className="btn btn-outline" 
                    disabled={page === 0} 
                    onClick={() => setPage(p => p - 1)}
                    style={{ padding: '6px 14px', fontSize: '0.8125rem', width: 'auto' }}
                  >
                    Previous
                  </button>
                  <button 
                    className="btn btn-outline" 
                    disabled={(page + 1) * limit >= total} 
                    onClick={() => setPage(p => p + 1)}
                    style={{ padding: '6px 14px', fontSize: '0.8125rem', width: 'auto' }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
