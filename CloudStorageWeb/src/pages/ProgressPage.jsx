import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.jsx';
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
      breadcrumbs={[
        { label: 'Workspaces', path: '/dashboard' },
        { label: 'Files', path: `/workspaces/${workspaceId}/files` },
        { label: 'Active Transfers' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Active Transfers</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real-time status of workspace uploads and downloads</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/workspaces/${workspaceId}/files`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
          >
            Back to Files
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        {loading && tasks.length === 0 ? (
          <div className="text-center py-20 text-slate-400 text-xs">Loading active transfers…</div>
        ) : tasks.length === 0 && !error ? (
          <div className="text-center py-16 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">No Transfers In Progress</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">All uploads and downloads are up to date.</p>
          </div>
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

              return (
                <div
                  key={task.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isUpload ? 'bg-blue-500/10 text-blue-500' : 'bg-emerald-500/10 text-emerald-500'
                      }`}>
                        {isUpload ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {fileName.split('/').pop()}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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

                    <div className="flex items-center gap-3">
                      {(isInProgress || isPending) && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.post(`/workspaces/${workspaceId}/tasks/${task.id}/cancel`);
                              setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'FAILED', error_message: 'Cancelled by user' } : t));
                            } catch (e) {
                              alert('Failed to cancel task: ' + (e.response?.data?.message || e.message));
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isCompleted
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : isFailed
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      }`}>
                        {isInProgress || isPending ? `${task.progress_percent || 0}%` : task.status}
                      </span>
                    </div>
                  </div>

                  {(isInProgress || isPending) && (
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${task.progress_percent || 0}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
