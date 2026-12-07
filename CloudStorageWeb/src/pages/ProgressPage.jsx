import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import api from '../api/auth.js';
import {
  Card,
  Button,
  StatusPill,
  ProgressBar,
  EmptyState,
} from '../components/ui/index.js';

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
    const interval = setInterval(fetchTasks, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [workspaceId]);

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024, dm = 1, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  return (
    <AppLayout
      active="/workspaces"
      title="Active Transfers"
      subtitle="Real-time status of workspace uploads and downloads"
      breadcrumbs={[
        { label: 'Workspaces', path: '/dashboard' },
        { label: 'Files', path: `/workspaces/${workspaceId}/files` },
        { label: 'Active Transfers' },
      ]}
      actions={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => navigate(`/workspaces/${workspaceId}/files`)}
        >
          Back to Files
        </Button>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {error}
          </div>
        )}

        {loading && tasks.length === 0 ? (
          <div className="text-center py-20 text-muted text-xs">Loading active transfers…</div>
        ) : tasks.length === 0 && !error ? (
          <EmptyState
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m7 16-4-4 4-4" />
                <path d="M3 12h18" />
                <path d="m17 8 4 4-4 4" />
              </svg>
            }
            title="No Transfers In Progress"
            description="All uploads and downloads are up to date."
          />
        ) : (
          <div className="space-y-3">
            {tasks.map(task => {
              const isUpload = task.action === 'DOWNLOAD_FILE';
              const isDownload = task.action === 'UPLOAD_FILE';
              const fileName = task.payload?.targetPath || task.payload?.sourcePath || task.payload?.path || 'Unknown file';

              if (!isUpload && !isDownload) return null;

              const isCompleted = task.status === 'COMPLETED';
              const isFailed = task.status === 'FAILED';
              const isInProgress = task.status === 'IN_PROGRESS';
              const isPending = task.status === 'PENDING';

              const pillVariant = isCompleted ? 'success' : isFailed ? 'danger' : 'info';

              return (
                <Card key={task.id} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`w-10 h-10 rounded-control flex items-center justify-center shrink-0 ${
                        isUpload ? 'bg-pill-info-bg text-pill-info-text' : 'bg-pill-success-bg text-pill-success-text'
                      }`}>
                        {isUpload ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-primary truncate">
                          {fileName.split('/').pop()}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-secondary mt-0.5">
                          <span>{isUpload ? 'Upload to' : 'Download from'} {task.device_name || 'Connector'}</span>
                          {isInProgress && task.total_bytes > 0 && (
                            <>
                              <span>•</span>
                              <span>{formatBytes(task.transferred_bytes)} / {formatBytes(task.total_bytes)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {(isInProgress || isPending) && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          onClick={async () => {
                            try {
                              await api.post(`/workspaces/${workspaceId}/tasks/${task.id}/cancel`);
                              setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'FAILED', error_message: 'Cancelled by user' } : t));
                            } catch (e) {
                              alert('Failed to cancel task: ' + (e.response?.data?.message || e.message));
                            }
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                      <StatusPill variant={pillVariant}>
                        {isInProgress || isPending ? `${task.progress_percent || 0}%` : task.status}
                      </StatusPill>
                    </div>
                  </div>

                  {(isInProgress || isPending) && (
                    <ProgressBar value={task.progress_percent || 0} />
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
