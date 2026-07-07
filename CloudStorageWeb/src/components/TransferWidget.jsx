import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/auth.js';

const HIDE_DELAY_MS = 4000; // Show completed state for 4s then auto-hide

export default function TransferWidget() {
  const location = useLocation();
  const [tasks, setTasks]     = useState([]);   // merged active + recently completed
  const [localTasks, setLocalTasks] = useState([]); // local browser uploads
  const [isOpen, setIsOpen]   = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const hideTimerRef           = useRef(null);
  const prevTaskIdsRef         = useRef(new Set());

  const workspaceMatch = location.pathname.match(/\/workspaces\/([^\/]+)/);
  const workspaceId    = workspaceMatch ? workspaceMatch[1] : null;

  useEffect(() => {
    let active = true;

    async function fetchTasks() {
      if (!workspaceId) return;
      try {
        const res = await api.get(`/workspaces/${workspaceId}/tasks`);
        if (!active) return;

        const fetched = (res.data?.data || [])
          .filter(t => t.action === 'UPLOAD_FILE' || t.action === 'DOWNLOAD_FILE');

        const activeTasks    = fetched.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS');
        const completedTasks = fetched.filter(t => t.status === 'COMPLETED' || t.status === 'FAILED');

        // Only keep completed tasks we've seen before as active (so they don't flicker in)
        const knownCompleted = completedTasks.filter(t => prevTaskIdsRef.current.has(t.id));

        // Update the known-ids set with all active task IDs
        activeTasks.forEach(t => prevTaskIdsRef.current.add(t.id));

        const merged = [...activeTasks, ...knownCompleted];

        if (activeTasks.length > 0) {
          // While transfers are running: show & expand
          if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
          setIsVisible(true);
          setIsOpen(true);
          setTasks(merged);
        } else if (knownCompleted.length > 0) {
          // All done — show completed state briefly then auto-hide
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
        }
        // If no active and no known completed, leave state as-is (timer will clean up)
      } catch (_) {}
    }

    let interval = null;
    if (workspaceId) {
      fetchTasks();
      interval = setInterval(fetchTasks, 2000);
    } else {
      setTasks([]);
      setIsVisible(false);
      setIsOpen(false);
      prevTaskIdsRef.current.clear();
    }

    // Listen for local browser uploads
    const handleLocalUpload = (e) => {
      const data = e.detail;
      setLocalTasks(prev => {
        const existing = prev.find(t => t.id === data.id);
        let next;
        if (existing) {
          next = prev.map(t => t.id === data.id ? { ...t, ...data } : t);
        } else {
          next = [...prev, { ...data, action: 'DOWNLOAD_FILE' }]; // Treat browser upload as DOWNLOAD_FILE visually (from user to server)
        }
        
        // Auto-cleanup completed local tasks after delay
        if (data.status === 'COMPLETED' || data.status === 'FAILED') {
          setTimeout(() => {
            setLocalTasks(curr => curr.filter(t => t.id !== data.id));
          }, HIDE_DELAY_MS);
        }
        return next;
      });
      setIsVisible(true);
      setIsOpen(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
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

  const allMergedTasks = [...localTasks, ...tasks];

  if (!isVisible && allMergedTasks.length === 0) return null;

  const activeCount    = allMergedTasks.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS').length;
  const completedCount = allMergedTasks.filter(t => t.status === 'COMPLETED').length;
  const failedCount    = allMergedTasks.filter(t => t.status === 'FAILED').length;
  const allDone        = activeCount === 0;

  const headerLabel = allDone
    ? `${completedCount} transfer${completedCount !== 1 ? 's' : ''} complete${failedCount ? `, ${failedCount} failed` : ''}`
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
          padding: '14px 16px',
          background: allDone ? 'rgba(16,185,129,0.12)' : 'var(--bg-surface, #252839)',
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
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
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

        <div style={{ flex: 1, fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary, #f1f5f9)' }}>
          {headerLabel}
        </div>

        {/* Chevron */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          style={{ color: 'var(--text-muted, #64748b)', transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'rotate(0)' }}>
          <polyline points="18 15 12 9 6 15"/>
        </svg>
      </div>

      {/* Task list */}
      {isOpen && (
        <div style={{ maxHeight: 280, overflowY: 'auto' }}>
          {allMergedTasks.map(task => {
            const isUpload     = task.action === 'DOWNLOAD_FILE';
            const fileName     = (task.name || task.payload?.targetPath || task.payload?.sourcePath || task.payload?.path || 'Unknown').split('/').pop();
            const pct          = task.progress !== undefined ? task.progress : (task.progress_percent || 0);
            const totalBytes   = task.size !== undefined ? task.size : task.total_bytes;
            const transferred  = totalBytes ? Math.round((pct / 100) * totalBytes) : task.transferred_bytes;
            const isDone       = task.status === 'COMPLETED';
            const isFailed     = task.status === 'FAILED';
            const isPending    = task.status === 'PENDING';
            const isInProgress = task.status === 'IN_PROGRESS';

            return (
              <div key={task.id} style={{ borderBottom: '1px solid var(--border-default, rgba(255,255,255,0.06))' }}>
                {/* File row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
                  {/* File-type icon */}
                  <div style={{ flexShrink: 0, color: isDone ? '#10B981' : isFailed ? '#EF4444' : '#3b82f6' }}>
                    {isDone ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ) : isFailed ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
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
                      {isPending && <span>• Waiting…</span>}
                    </div>
                  </div>

                  {/* Percentage */}
                  {!isDone && !isFailed && (
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary, #94a3b8)', flexShrink: 0 }}>
                      {pct}%
                    </div>
                  )}
                </div>

                {/* Progress bar */}
                {!isDone && !isFailed && (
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
                <style>{`
                  @keyframes indeterminate {
                    0% { transform: translateX(-100%); width: 60%; }
                    100% { transform: translateX(200%); width: 60%; }
                  }
                `}</style>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
