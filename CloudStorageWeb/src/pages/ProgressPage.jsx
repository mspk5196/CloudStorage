import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Sidebar } from './DashboardPage.jsx';
import api from '../api/auth.js';

export default function ProgressPage() {
  const { id: workspaceId } = useParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    
    async function fetchTasks() {
      try {
        const res = await api.get(`/workspaces/${workspaceId}/tasks`);
        if (active) setTasks(res.data?.data || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to fetch tasks');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTasks();
    const interval = setInterval(fetchTasks, 3000); // Poll every 3 seconds

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [workspaceId]);

  if (loading && tasks.length === 0) {
    return (
      <div style={{ flex: 1, padding: 32, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div className="btn-spinner" style={{ borderColor: 'var(--text-muted)' }}></div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/workspaces" />

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>
        {/* Back nav */}
        <button
          type="button"
          onClick={() => navigate(`/workspaces/${workspaceId}/files`)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: '0.8125rem', marginBottom: 24, padding: 0,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Back to File Browser
        </button>

        <h1 style={{ fontSize: '1.625rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-primary)', marginBottom: 32 }}>Active Transfers</h1>
        
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 24 }}>
            {error}
          </div>
        )}

        {tasks.length === 0 && !error ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-surface)', borderRadius: 12, border: '1px solid var(--border-default)' }}>
            No active or recent transfers found.
          </div>
        ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tasks.map(task => {
            const isUpload = task.action === 'DOWNLOAD_FILE'; // Backend creates DOWNLOAD_FILE for connector to download from backend = User is UPLOADING
            const isDownload = task.action === 'UPLOAD_FILE'; // Backend creates UPLOAD_FILE for connector to upload to backend = User is DOWNLOADING
            const fileName = task.payload?.targetPath || task.payload?.sourcePath || task.payload?.path || 'Unknown file';
            
            let statusColor = 'var(--text-muted)';
            let statusText = task.status;
            if (task.status === 'COMPLETED') statusColor = '#10B981';
            else if (task.status === 'FAILED') statusColor = '#EF4444';
            else if (task.status === 'IN_PROGRESS') statusColor = '#3B82F6';

            // Only show relevant tasks
            if (!isUpload && !isDownload) return null;

            const formatBytes = (bytes) => {
              if (bytes === 0 || !bytes) return '0 B';
              const k = 1024, dm = 1, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
              const i = Math.floor(Math.log(bytes) / Math.log(k));
              return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
            };

            const isPendingOrActive = task.status === 'PENDING' || task.status === 'IN_PROGRESS';

            return (
              <div key={task.id} style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: 12,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                transition: 'transform 0.2s, box-shadow 0.2s'
              }}>
                <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 8,
                      background: isUpload ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                      color: isUpload ? '#3B82F6' : '#10B981',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {isUpload ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--text-primary)', marginBottom: 4 }}>
                        {fileName.split('/').pop()}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span>{isUpload ? 'Upload to ' : 'Download from '} {task.device_name || 'Connector'}</span>
                        {task.status === 'IN_PROGRESS' && task.total_bytes > 0 && (
                          <>
                            <span>•</span>
                            <span>{formatBytes(task.transferred_bytes)} / {formatBytes(task.total_bytes)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {isPendingOrActive ? (
                      <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: statusColor }}>
                        {task.progress_percent || 0}%
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: statusColor }}>
                        {statusText}
                      </span>
                    )}
                  </div>
                </div>

                {isPendingOrActive && (
                  <div style={{ height: 4, background: 'var(--border-default)', width: '100%', position: 'relative' }}>
                    <div style={{ 
                      position: 'absolute', top: 0, left: 0, height: '100%', 
                      background: statusColor, 
                      width: `${task.progress_percent || 0}%`,
                      transition: 'width 0.3s ease'
                    }}></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </main>
    </div>
  );
}
