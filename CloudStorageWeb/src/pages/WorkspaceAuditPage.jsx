import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { auditApi } from '../api/audit.js';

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
    background: 'var(--bg-card)', border: '1px solid var(--border-default)',
    borderRadius: 14, overflow: 'hidden', padding: 24,
  };

  return (
    <div style={{ animation: 'fadeInUp 0.4s ease both' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8 }}>Audit Logs</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Track all access and modification events within this workspace.
        </p>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: 8, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div style={cardStyle}>
        {loading && logs.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)' }}>Timestamp</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)' }}>User (Email / ID)</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)' }}>Action</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)' }}>Item</th>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text-muted)' }}>IP / Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                      No audit logs found.
                    </td>
                  </tr>
                ) : (
                  logs.map(log => (
                    <tr key={log.id} style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <td style={{ padding: '12px 16px' }}>{new Date(log.created_at).toLocaleString()}</td>
                      <td style={{ padding: '12px 16px', wordBreak: 'break-all' }}>{log.user_email || log.auth_user_id}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 600 }}>{log.action}</td>
                      <td style={{ padding: '12px 16px' }}>
                        {log.item_name ? log.item_name : `${log.item_type} ${log.item_id ? `(${log.item_id})` : ''}`}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {log.ip_address} <br/>
                        <span style={{ color: log.status_code >= 400 ? '#ef4444' : '#10b981' }}>{log.status_code}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            
            {/* Pagination Controls */}
            {total > limit && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  Showing {page * limit + 1} to {Math.min((page + 1) * limit, total)} of {total} entries
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button 
                    className="btn btn-outline" 
                    disabled={page === 0} 
                    onClick={() => setPage(p => p - 1)}
                    style={{ padding: '4px 12px', fontSize: '0.8125rem', width: 'auto' }}
                  >
                    Previous
                  </button>
                  <button 
                    className="btn btn-outline" 
                    disabled={(page + 1) * limit >= total} 
                    onClick={() => setPage(p => p + 1)}
                    style={{ padding: '4px 12px', fontSize: '0.8125rem', width: 'auto' }}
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
