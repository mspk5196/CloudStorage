import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/auth.js';
import { IconButton, ProgressBar } from './ui/index.js';

const HIDE_DELAY_MS = 4000;

export default function TransferWidget() {
  const location = useLocation();
  const [tasks, setTasks]           = useState([]);
  const [localTasks, setLocalTasks] = useState([]);
  const [isOpen, setIsOpen]         = useState(false);
  const [isVisible, setIsVisible]   = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const hideTimerRef                = useRef(null);
  const prevTaskIdsRef              = useRef(new Set());
  const seenBatchIdsRef             = useRef(new Set());
  const userMinimizedRef            = useRef(false);
  const sessionStartTimeRef         = useRef(Date.now() - 30000);

  const workspaceMatch = location.pathname.match(/\/workspaces\/([^/]+)/);
  const workspaceId    = workspaceMatch ? workspaceMatch[1] : null;

  const handleMinimizeOrDismiss = (hasActive) => {
    if (hasActive) {
      // Minimize to compact pill so user can always reopen and view progress
      userMinimizedRef.current = true;
      setIsMinimized(true);
      setIsOpen(false);
      return;
    }
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = null;
    userMinimizedRef.current = false;
    setIsVisible(false);
    setIsMinimized(false);
    setIsOpen(false);
    setTasks([]);
    setLocalTasks([]);
    prevTaskIdsRef.current.clear();
  };

  const handleRestore = () => {
    userMinimizedRef.current = false;
    setIsMinimized(false);
    setIsVisible(true);
    setIsOpen(true);
  };

  useEffect(() => {
    let active = true;

    async function fetchTasks() {
      if (!workspaceId) return;
      try {
        const res = await api.get(`/workspaces/${workspaceId}/tasks`);
        if (!active) return;

        const rawTasks = (res.data?.data || [])
          .filter(t => (t.action === 'UPLOAD_FILE' || t.action === 'DOWNLOAD_FILE') && !t.payload?.isThumbnail);

        const relevantTasks = rawTasks.filter(t => {
          if (prevTaskIdsRef.current.has(t.id)) return true;
          if (!t.created_at) return false;
          const createdAtMs = new Date(t.created_at).getTime();
          return createdAtMs >= sessionStartTimeRef.current;
        });

        const activeTasks = relevantTasks.filter(t => {
          if (t.status !== 'PENDING' && t.status !== 'IN_PROGRESS') return false;
          const ageMs = t.created_at ? Date.now() - new Date(t.created_at).getTime() : 0;
          if (ageMs > 120000 && t.device_status === 'OFFLINE' && (!t.progress_percent || t.progress_percent === 0)) {
            return false;
          }
          return true;
        });

        const completedTasks = relevantTasks.filter(t => t.status === 'COMPLETED' || t.status === 'FAILED');
        const knownCompleted = completedTasks.filter(t => prevTaskIdsRef.current.has(t.id));

        activeTasks.forEach(t => prevTaskIdsRef.current.add(t.id));

        const merged = [...activeTasks, ...knownCompleted];

        if (activeTasks.length > 0) {
          if (hideTimerRef.current) {
            clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
          }
          setIsVisible(true);
          if (!userMinimizedRef.current) {
            setIsOpen(true);
          }
          setTasks(merged);
        } else if (knownCompleted.length > 0) {
          setTasks(merged);
          setIsVisible(true);
          if (!hideTimerRef.current) {
            hideTimerRef.current = setTimeout(() => {
              setTasks([]);
              prevTaskIdsRef.current.clear();
              hideTimerRef.current = null;
            }, HIDE_DELAY_MS);
          }
        } else {
          setTasks([]);
        }
      } catch (_) {}
    }

    let interval = null;
    if (workspaceId) {
      sessionStartTimeRef.current = Date.now() - 30000;
      fetchTasks();
      interval = setInterval(fetchTasks, 2000);
    } else {
      setTasks([]);
      setIsVisible(false);
      setIsOpen(false);
      prevTaskIdsRef.current.clear();
    }

    const handleLocalUpload = (e) => {
      const data = e.detail;
      const batchKey = data.batchId || data.id;
      if (batchKey) {
        seenBatchIdsRef.current.add(batchKey);
      }

      const isNewStart = data.status === 'PENDING';
      if (isNewStart) {
        userMinimizedRef.current = false;
        setIsMinimized(false);
      }

      setLocalTasks(prev => {
        const existing = prev.find(t => t.id === data.id);
        let next;
        if (existing) {
          next = prev.map(t => t.id === data.id ? { ...t, ...data } : t);
        } else {
          next = [...prev, { ...data, action: data.action || (data.type === 'download' ? 'UPLOAD_FILE' : 'DOWNLOAD_FILE') }];
        }

        if (data.status === 'COMPLETED' || data.status === 'FAILED' || data.status === 'CANCELLED') {
          setTimeout(() => {
            setLocalTasks(curr => curr.filter(t => t.id !== data.id));
          }, HIDE_DELAY_MS);
        }
        return next;
      });

      setIsVisible(true);
      if (!userMinimizedRef.current) {
        setIsOpen(true);
      }
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    window.addEventListener('local-upload', handleLocalUpload);

    return () => {
      active = false;
      if (interval) clearInterval(interval);
      window.removeEventListener('local-upload', handleLocalUpload);
    };
  }, [workspaceId]);

  useEffect(() => () => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); }, []);

  const localNames = new Set(localTasks.map(lt => lt.name));
  const hasActiveLocalFolderUpload = localTasks.some(
    lt => (lt.isFolder || lt.id?.endsWith('-folder')) && (lt.status === 'PENDING' || lt.status === 'IN_PROGRESS')
  );
  const filteredBackendTasks = tasks.filter(t => {
    const taskBatchId = t.payload?.batchId;
    if (taskBatchId && seenBatchIdsRef.current.has(taskBatchId)) {
      return false;
    }
    if (hasActiveLocalFolderUpload && t.action === 'DOWNLOAD_FILE') {
      return false;
    }
    const fn = (t.payload?.targetPath || t.payload?.sourcePath || t.payload?.fileName || '').split('/').pop();
    return !localNames.has(fn);
  });

  const handleCancelTransfer = async (task) => {
    if (task.id.startsWith('local-') || task.id.startsWith('download-')) {
      window.dispatchEvent(new CustomEvent('cancel-local-transfer', { detail: { id: task.id } }));
      setLocalTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'CANCELLED' } : t));
    } else if (workspaceId) {
      try {
        await api.post(`/workspaces/${workspaceId}/tasks/${task.id}/cancel`);
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: 'CANCELLED' } : t));
      } catch (err) {
        console.error('Failed to cancel task:', err);
      }
    }
  };

  const allMergedTasks = [...localTasks, ...filteredBackendTasks];

  if (!isVisible || allMergedTasks.length === 0) return null;

  const activeCount    = allMergedTasks.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length;
  const completedCount = allMergedTasks.filter(t => t.status === 'COMPLETED').length;
  const failedCount    = allMergedTasks.filter(t => t.status === 'FAILED').length;
  const allDone        = activeCount === 0;

  const headerLabel = allDone
    ? `${completedCount || allMergedTasks.length} transfer${(completedCount || allMergedTasks.length) !== 1 ? 's' : ''} complete${failedCount ? `, ${failedCount} failed` : ''}`
    : `Transferring ${activeCount} item${activeCount !== 1 ? 's' : ''}…`;

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (isMinimized && activeCount > 0) {
    const primaryTask = allMergedTasks.find(t => t.status === 'IN_PROGRESS' || t.status === 'PENDING') || allMergedTasks[0];
    const pct = primaryTask?.progress !== undefined ? primaryTask.progress : (primaryTask?.progress_percent || 0);
    return (
      <button
        type="button"
        onClick={handleRestore}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-surface border border-border-default shadow-card hover:shadow-card-hover text-primary text-[13px] font-semibold cursor-pointer ui-transition"
      >
        <span className="btn-spinner text-accent-text" />
        <span>{activeCount === 1 ? `${pct}%` : `${activeCount} transfers`}</span>
        <span className="text-muted font-normal">• View</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-[340px] max-w-[calc(100vw-2rem)] bg-surface border border-border-default rounded-card shadow-card z-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div
        onClick={() => setIsOpen(o => !o)}
        className={`px-4 py-3 cursor-pointer flex items-center gap-2.5 select-none ui-transition ${
          allDone ? 'bg-pill-success-bg' : 'bg-subtle'
        } ${isOpen ? 'border-b border-border-default' : ''}`}
      >
        {allDone ? (
          <div className="w-[22px] h-[22px] rounded-full bg-success flex items-center justify-center shrink-0 text-white">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
        ) : (
          <div className="w-[22px] h-[22px] shrink-0 flex items-center justify-center text-accent-text">
            <span className="btn-spinner" />
          </div>
        )}

        <div className="flex-1 font-semibold text-[13px] text-primary truncate">
          {headerLabel}
        </div>

        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`text-secondary ui-transition ${isOpen ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>

        <IconButton
          label={allDone ? 'Close transfer widget' : 'Minimize to background'}
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            handleMinimizeOrDismiss(!allDone);
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </IconButton>
      </div>

      {/* Task list */}
      {isOpen && (
        <div className="max-h-[280px] overflow-y-auto divide-y divide-border-row">
          {allMergedTasks.map(task => {
            const isUpload     = task.type ? task.type === 'upload' : task.action === 'DOWNLOAD_FILE';
            const fileName     = (task.name || task.payload?.fileName || task.payload?.targetPath || task.payload?.sourcePath || task.payload?.path || 'File').split('/').pop();
            const pct          = task.progress !== undefined ? task.progress : (task.progress_percent || 0);
            const totalBytes   = task.size !== undefined ? task.size : task.total_bytes;
            const transferred  = task.transferredBytes !== undefined
              ? task.transferredBytes
              : (totalBytes ? Math.round((pct / 100) * totalBytes) : task.transferred_bytes);
            const remaining    = totalBytes > 0 ? Math.max(0, totalBytes - (transferred || 0)) : 0;
            const isDone       = task.status === 'COMPLETED';
            const isFailed     = task.status === 'FAILED';
            const isCancelled  = task.status === 'CANCELLED';
            const isPending    = task.status === 'PENDING';
            const isInProgress = task.status === 'IN_PROGRESS';

            return (
              <div key={task.id} className="px-4 py-3 space-y-2">
                <div className="flex items-center gap-3">
                  <div className={`shrink-0 ${
                    isDone ? 'text-pill-success-text' : isFailed ? 'text-pill-danger-text' : isCancelled ? 'text-pill-warning-text' : 'text-accent-text'
                  }`}>
                    {isDone ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ) : isFailed ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                    ) : isCancelled ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        {isUpload
                          ? <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></>
                          : <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>}
                      </svg>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-[13px] text-primary truncate">{fileName}</div>
                    <div className="text-[11px] text-muted mt-0.5 flex gap-1.5 flex-wrap">
                      <span>{isUpload ? 'Upload' : 'Download'}</span>
                      {(isInProgress || isDone) && totalBytes > 0 && (
                        <>
                          <span>•</span>
                          <span>
                            {formatBytes(transferred)} / {formatBytes(totalBytes)}
                            {isInProgress && remaining > 0 ? ` (${formatBytes(remaining)} left)` : ''}
                          </span>
                        </>
                      )}
                      {isDone && <span className="text-pill-success-text font-medium">• Done</span>}
                      {isFailed && <span className="text-pill-danger-text font-medium">• Failed</span>}
                      {isCancelled && <span className="text-pill-warning-text font-medium">• Cancelled</span>}
                      {isPending && <span>• Waiting…</span>}
                    </div>
                  </div>

                  {!isDone && !isFailed && !isCancelled && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-semibold text-secondary">{pct}%</span>
                      <IconButton
                        label="Cancel transfer"
                        size="sm"
                        className="bg-pill-danger-bg text-pill-danger-text border-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelTransfer(task);
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </IconButton>
                    </div>
                  )}
                </div>

                {!isDone && !isFailed && !isCancelled && (
                  <ProgressBar value={isPending ? 100 : pct} tone="accent" className={isPending ? 'opacity-40 animate-pulse' : ''} />
                )}
                {isDone && <ProgressBar value={100} tone="success" />}
                {isCancelled && <ProgressBar value={100} tone="warning" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
