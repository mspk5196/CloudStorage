import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/auth.js';

const HIDE_DELAY_MS = 4000; // Show completed state for 4s then auto-hide

export default function TransferWidget() {
  const location = useLocation();
  const [tasks, setTasks]           = useState([]);   // merged active + recently completed backend tasks
  const [localTasks, setLocalTasks] = useState([]);   // local browser uploads
  const [isOpen, setIsOpen]         = useState(false);
  const [isVisible, setIsVisible]   = useState(false);
  const hideTimerRef                = useRef(null);
  const prevTaskIdsRef              = useRef(new Set());
  const sessionStartTimeRef         = useRef(Date.now() - 30000); // Only track transfers from this session (allow 30s buffer)

  const workspaceMatch = location.pathname.match(/\/workspaces\/([^\/]+)/);
  const workspaceId    = workspaceMatch ? workspaceMatch[1] : null;

  const handleDismiss = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = null;
    setIsVisible(false);
    setIsOpen(false);
    setTasks([]);
    setLocalTasks([]);
    prevTaskIdsRef.current.clear();
  };

  useEffect(() => {
    let active = true;

    async function fetchTasks() {
      if (!workspaceId) return;
      try {
        const res = await api.get(`/workspaces/${workspaceId}/tasks`);
        if (!active) return;

        const rawTasks = (res.data?.data || [])
          .filter(t => t.action === 'UPLOAD_FILE' || t.action === 'DOWNLOAD_FILE');

        // Only track tasks that originated in this browser session or were already observed
        const relevantTasks = rawTasks.filter(t => {
          if (prevTaskIdsRef.current.has(t.id)) return true;
          if (!t.created_at) return false;
          const createdAtMs = new Date(t.created_at).getTime();
          return createdAtMs >= sessionStartTimeRef.current;
        });

        // A task is actively transferring only if it's PENDING or IN_PROGRESS and not stale
        const activeTasks = relevantTasks.filter(t => {
          if (t.status !== 'PENDING' && t.status !== 'IN_PROGRESS') return false;
          // If task has been pending > 2 minutes with no progress and device is offline, treat as stale
          const ageMs = t.created_at ? Date.now() - new Date(t.created_at).getTime() : 0;
          if (ageMs > 120000 && t.device_status === 'OFFLINE' && (!t.progress_percent || t.progress_percent === 0)) {
            return false;
          }
          return true;
        });

        const completedTasks = relevantTasks.filter(t => t.status === 'COMPLETED' || t.status === 'FAILED');

        // Only keep completed tasks that we saw during this active session
        const knownCompleted = completedTasks.filter(t => prevTaskIdsRef.current.has(t.id));

        // Track seen active task IDs
        activeTasks.forEach(t => prevTaskIdsRef.current.add(t.id));

        const merged = [...activeTasks, ...knownCompleted];

        if (activeTasks.length > 0) {
          if (hideTimerRef.current) {
            clearTimeout(hideTimerRef.current);
            hideTimerRef.current = null;
          }
          setIsVisible(true);
          setIsOpen(true);
          setTasks(merged);
        } else if (knownCompleted.length > 0) {
          setTasks(merged);
          setIsVisible(true);
          if (!hideTimerRef.current) {
            hideTimerRef.current = setTimeout(() => {
              setIsVisible(false);
              setIsOpen(false);
              setTasks([]);
              prevTaskIdsRef.current.clear();
              hideTimerRef.current = null;
            }, HIDE_DELAY_MS);
          }
        } else {
          // No active tasks and no recently completed tasks in backend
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

    // Listen for local browser uploads & downloads
    const handleLocalUpload = (e) => {
      const data = e.detail;
      setLocalTasks(prev => {
        const existing = prev.find(t => t.id === data.id);
        let next;
        if (existing) {
          next = prev.map(t => t.id === data.id ? { ...t, ...data } : t);
        } else {
          next = [...prev, { ...data, action: data.action || (data.type === 'download' ? 'UPLOAD_FILE' : 'DOWNLOAD_FILE') }];
        }

        // Auto-cleanup completed/failed/cancelled local tasks after delay
        if (data.status === 'COMPLETED' || data.status === 'FAILED' || data.status === 'CANCELLED') {
          setTimeout(() => {
            setLocalTasks(curr => {
              const updated = curr.filter(t => t.id !== data.id);
              if (updated.length === 0 && tasks.length === 0) {
                setIsVisible(false);
                setIsOpen(false);
              }
              return updated;
            });
          }, HIDE_DELAY_MS);
        }
        return next;
      });

      setIsVisible(true);
      setIsOpen(true);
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

  // Cleanup timer on unmount
  useEffect(() => () => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); }, []);

  // Deduplicate: If a local task exists for a file, don't show duplicate backend task
  const localNames = new Set(localTasks.map(lt => lt.name));
  const filteredBackendTasks = tasks.filter(t => {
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

  return (
    <div style={{
      position: 'fixed',
      bottom: 24,
      right: 24,
      width: 340,
      background: 'var(--bg-secondary, #1e2130)',
      border: '1px solid var(--border-default, rgba(255,255,255,0.1))',
      borderRadius: 12,
      boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      animation: 'slideUp 0.25s ease',
    }}>
      <style>{`
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Header */}
      <div
        onClick={() => setIsOpen(o => !o)}
        style={{
          padding: '12px 16px',
          background: allDone ? 'rgba(16,185,129,0.12)' : 'var(--bg-card-hover, rgba(255,255,255,0.06))',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          userSelect: 'none',
          borderBottom: isOpen ? '1px solid var(--border-default, rgba(255,255,255,0.08))' : 'none',
          transition: 'background 0.3s ease',
        }}
      >
        {/* Status icon */}
        {allDone ? (
          <div style={{
            width: 22, height: 22, borderRadius: '50%',
            background: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
        ) : (
          <div style={{ width: 22, height: 22, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5"
              style={{ animation: 'spin 1.5s linear infinite' }}>
              <path d="M21 12a9 9 0 1 1-6.22-8.56"/>
            </svg>
          </div>
        )}

        <div style={{ flex: 1, fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary, #f1f5f9)' }}>
          {headerLabel}
        </div>

        {/* Chevron */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ color: 'var(--text-secondary, #64748b)', transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'rotate(0)' }}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>

        {/* Close Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          style={{
            background: 'none',
            border: 'none',
            width: 24,
            height: 24,
            cursor: 'pointer',
            color: 'var(--text-secondary, #94a3b8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 6,
            transition: 'all 0.15s ease',
          }}
          title="Close transfer widget"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Task list */}
      {isOpen && (
        <div style={{ maxHeight: 280, overflowY: 'auto' }}>
          {allMergedTasks.map(task => {
            const isUpload     = task.type ? task.type === 'upload' : task.action === 'DOWNLOAD_FILE';
            const fileName     = (task.name || task.payload?.fileName || task.payload?.targetPath || task.payload?.sourcePath || task.payload?.path || 'File').split('/').pop();
            const pct          = task.progress !== undefined ? task.progress : (task.progress_percent || 0);
            const totalBytes   = task.size !== undefined ? task.size : task.total_bytes;
            const transferred  = totalBytes ? Math.round((pct / 100) * totalBytes) : task.transferred_bytes;
            const isDone       = task.status === 'COMPLETED';
            const isFailed     = task.status === 'FAILED';
            const isCancelled  = task.status === 'CANCELLED';
            const isPending    = task.status === 'PENDING';
            const isInProgress = task.status === 'IN_PROGRESS';

            return (
              <div key={task.id} style={{ borderBottom: '1px solid var(--border-default, rgba(255,255,255,0.06))' }}>
                {/* File row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
                  {/* File-type icon */}
                  <div style={{ flexShrink: 0, color: isDone ? '#10B981' : isFailed ? '#EF4444' : isCancelled ? '#F97316' : '#3b82f6' }}>
                    {isDone ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ) : isFailed ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                    ) : isCancelled ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        {isUpload
                          ? <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></>
                          : <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>}
                      </svg>
                    )}
                  </div>

                  {/* Name + meta */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 500, fontSize: '0.8125rem',
                      color: 'var(--text-primary, #f1f5f9)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                    }}>
                      {fileName}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)', marginTop: 2, display: 'flex', gap: 6 }}>
                      <span>{isUpload ? 'Upload' : 'Download'}</span>
                      {(isInProgress || isDone) && totalBytes > 0 && (
                        <>
                          <span>•</span>
                          <span>{formatBytes(transferred)} / {formatBytes(totalBytes)}</span>
                        </>
                      )}
                      {isDone && <span style={{ color: '#10B981' }}>• Done</span>}
                      {isFailed && <span style={{ color: '#EF4444' }}>• Failed</span>}
                      {isCancelled && <span style={{ color: '#F97316' }}>• Cancelled</span>}
                      {isPending && <span>• Waiting…</span>}
                    </div>
                  </div>

                  {/* Percentage & Cancel button */}
                  {!isDone && !isFailed && !isCancelled && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary, #94a3b8)' }}>
                        {pct}%
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelTransfer(task);
                        }}
                        style={{
                          background: 'rgba(239, 68, 68, 0.12)',
                          border: '1px solid rgba(239, 68, 68, 0.28)',
                          borderRadius: 6,
                          width: 24,
                          height: 24,
                          cursor: 'pointer',
                          color: '#EF4444',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1,
                          transition: 'all 0.15s ease',
                        }}
                        title="Cancel transfer"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                {/* Progress bar */}
                {!isDone && !isFailed && !isCancelled && (
                  <div style={{ height: 3, background: 'var(--border-default, rgba(255,255,255,0.08))' }}>
                    <div style={{
                      height: '100%',
                      width: isPending ? '100%' : `${pct}%`,
                      background: 'var(--accent-blue, #3b82f6)',
                      transition: isPending ? 'none' : 'width 0.4s ease',
                      opacity: isPending ? 0.35 : 1,
                      animation: isPending ? 'indeterminate 1.5s ease-in-out infinite' : 'none',
                    }}/>
                  </div>
                )}
                {isDone && (
                  <div style={{ height: 3, background: 'rgba(16,185,129,0.3)' }}>
                    <div style={{ height: '100%', width: '100%', background: '#10B981' }}/>
                  </div>
                )}
                {isCancelled && (
                  <div style={{ height: 3, background: 'rgba(249,115,22,0.3)' }}>
                    <div style={{ height: '100%', width: '100%', background: '#F97316' }}/>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
