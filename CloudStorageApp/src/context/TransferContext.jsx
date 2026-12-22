import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { nativeFileService } from '../services/nativeFileService';
import { downloadsService } from '../services/downloadsService';

const TransferContext = createContext(null);

const AUTO_CLEAR_MS = 4500;

export function TransferProvider({ children }) {
    const [transfers, setTransfers] = useState([]);
    const controllersRef = useRef({});
    const pollTimersRef = useRef({});
    const clearTimersRef = useRef({});

    const scheduleAutoClear = useCallback((id) => {
        if (clearTimersRef.current[id]) {
            clearTimeout(clearTimersRef.current[id]);
        }
        clearTimersRef.current[id] = setTimeout(() => {
            setTransfers((prev) => prev.filter((t) => t.id !== id));
            delete clearTimersRef.current[id];
        }, AUTO_CLEAR_MS);
    }, []);

    const dismissTransfer = useCallback((id) => {
        if (clearTimersRef.current[id]) {
            clearTimeout(clearTimersRef.current[id]);
            delete clearTimersRef.current[id];
        }
        setTransfers((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const cancelTransfer = useCallback(async (id) => {
        const controller = controllersRef.current[id];
        if (controller) {
            controller.abort();
            delete controllersRef.current[id];
        }

        if (pollTimersRef.current[id]) {
            clearInterval(pollTimersRef.current[id]);
            delete pollTimersRef.current[id];
        }

        let targetDownloadId = null;
        setTransfers((prev) =>
            prev.map((t) => {
                if (t.id !== id) return t;
                targetDownloadId = t.downloadId || null;
                return { ...t, status: 'CANCELLED' };
            })
        );

        if (targetDownloadId) {
            await nativeFileService.cancelDownload(targetDownloadId).catch(() => {});
        }
        scheduleAutoClear(id);
    }, [scheduleAutoClear]);

    /**
     * Start an upload transfer that persists even if the upload modal is minimized to background.
     */
    const startUploadTransfer = useCallback(({ name, totalBytes = 0, isFolder = false, fileCount = 1, runner }) => {
        const id = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const controller = new AbortController();
        controllersRef.current[id] = controller;

        setTransfers((prev) => [
            ...prev,
            {
                id,
                type: 'upload',
                name: name || 'Uploading...',
                totalBytes: Number(totalBytes) || 0,
                transferredBytes: 0,
                progress: 0,
                status: 'IN_PROGRESS',
                isFolder,
                fileCount,
                backgrounded: false,
                error: '',
            },
        ]);

        const onProgress = (loaded, total) => {
            setTransfers((prev) =>
                prev.map((t) => {
                    if (t.id !== id) return t;
                    const resolvedTotal = total && total > 0 ? total : t.totalBytes;
                    const safeLoaded = Math.min(Math.max(0, loaded || 0), resolvedTotal || loaded || 0);
                    const pct = resolvedTotal > 0 ? Math.min(100, Math.round((safeLoaded * 100) / resolvedTotal)) : 0;
                    return {
                        ...t,
                        transferredBytes: safeLoaded,
                        totalBytes: resolvedTotal,
                        progress: pct,
                        status: 'IN_PROGRESS',
                    };
                })
            );
        };

        const promise = (async () => {
            try {
                await runner({ signal: controller.signal, onProgress });
                delete controllersRef.current[id];
                setTransfers((prev) =>
                    prev.map((t) =>
                        t.id === id
                            ? {
                                  ...t,
                                  transferredBytes: t.totalBytes || t.transferredBytes,
                                  progress: 100,
                                  status: 'COMPLETED',
                              }
                            : t
                    )
                );
                scheduleAutoClear(id);
                return { success: true };
            } catch (err) {
                delete controllersRef.current[id];
                const aborted = controller.signal.aborted || err?.name === 'AbortError';
                setTransfers((prev) =>
                    prev.map((t) =>
                        t.id === id
                            ? {
                                  ...t,
                                  status: aborted ? 'CANCELLED' : 'FAILED',
                                  error: aborted ? 'Upload cancelled.' : (err?.message || 'Upload failed'),
                              }
                            : t
                    )
                );
                if (aborted) {
                    scheduleAutoClear(id);
                }
                throw err;
            }
        })();

        return { id, promise };
    }, [scheduleAutoClear]);

    const setTransferBackgrounded = useCallback((id, backgrounded = true) => {
        setTransfers((prev) =>
            prev.map((t) => (t.id === id ? { ...t, backgrounded } : t))
        );
    }, []);

    /**
     * Track an Android DownloadManager download with live byte progress and remaining size.
     */
    const trackNativeDownload = useCallback(({ downloadId, name, totalBytes = 0 }) => {
        if (!downloadId) return null;
        const id = `dl-${downloadId}`;

        if (pollTimersRef.current[id]) {
            clearInterval(pollTimersRef.current[id]);
        }

        setTransfers((prev) => {
            const exists = prev.some((t) => t.id === id);
            const item = {
                id,
                type: 'download',
                downloadId: String(downloadId),
                name: name || 'Download',
                totalBytes: Number(totalBytes) || 0,
                transferredBytes: 0,
                progress: 0,
                status: 'IN_PROGRESS',
                backgrounded: true,
                error: '',
            };
            return exists ? prev.map((t) => (t.id === id ? item : t)) : [...prev, item];
        });

        const poll = async () => {
            const info = await nativeFileService.getDownloadStatus(String(downloadId));
            if (!info) return;

            const bytesDownloaded = Number(info.bytesDownloaded || 0);
            const dmTotal = Number(info.totalBytes || 0);

            if (info.status === 'SUCCESSFUL') {
                clearInterval(pollTimersRef.current[id]);
                delete pollTimersRef.current[id];
                await downloadsService.updateStatus(String(downloadId), 'COMPLETED').catch(() => {});
                setTransfers((prev) =>
                    prev.map((t) => {
                        if (t.id !== id) return t;
                        const finalTotal = dmTotal > 0 ? dmTotal : t.totalBytes || bytesDownloaded;
                        return {
                            ...t,
                            transferredBytes: finalTotal,
                            totalBytes: finalTotal,
                            progress: 100,
                            status: 'COMPLETED',
                        };
                    })
                );
                scheduleAutoClear(id);
            } else if (info.status === 'FAILED' || info.status === 'NOT_FOUND') {
                clearInterval(pollTimersRef.current[id]);
                delete pollTimersRef.current[id];
                const finalStatus = info.status === 'NOT_FOUND' ? 'CANCELLED' : 'FAILED';
                await downloadsService.updateStatus(String(downloadId), finalStatus).catch(() => {});
                setTransfers((prev) =>
                    prev.map((t) =>
                        t.id === id
                            ? {
                                  ...t,
                                  status: finalStatus,
                                  error: finalStatus === 'FAILED' ? 'Download failed' : '',
                              }
                            : t
                    )
                );
                scheduleAutoClear(id);
            } else {
                setTransfers((prev) =>
                    prev.map((t) => {
                        if (t.id !== id) return t;
                        const resolvedTotal = dmTotal > 0 ? dmTotal : t.totalBytes;
                        const pct = resolvedTotal > 0 ? Math.min(99, Math.round((bytesDownloaded * 100) / resolvedTotal)) : 0;
                        return {
                            ...t,
                            transferredBytes: bytesDownloaded,
                            totalBytes: resolvedTotal,
                            progress: pct,
                            status: 'IN_PROGRESS',
                        };
                    })
                );
            }
        };

        poll();
        pollTimersRef.current[id] = setInterval(poll, 650);
        return id;
    }, [scheduleAutoClear]);

    useEffect(() => {
        const pollTimers = pollTimersRef.current;
        const clearTimers = clearTimersRef.current;
        return () => {
            Object.values(pollTimers).forEach(clearInterval);
            Object.values(clearTimers).forEach(clearTimeout);
        };
    }, []);

    return (
        <TransferContext.Provider
            value={{
                transfers,
                startUploadTransfer,
                setTransferBackgrounded,
                trackNativeDownload,
                cancelTransfer,
                dismissTransfer,
            }}
        >
            {children}
        </TransferContext.Provider>
    );
}

export function useTransfers() {
    const ctx = useContext(TransferContext);
    if (!ctx) {
        throw new Error('useTransfers must be used inside TransferProvider');
    }
    return ctx;
}
