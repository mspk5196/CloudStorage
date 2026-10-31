import { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';

const ServerIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const TrashIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
  </svg>
);

function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function DeviceStorageCell({ used, total, free }) {
  const totalNum = Number(total) || 0;
  const usedNum = Number(used) || 0;
  const freeNum = (free !== undefined && free !== null && free !== '') 
    ? Number(free) 
    : Math.max(0, totalNum - usedNum);

  if (!totalNum) return <span className="text-xs text-slate-400">Unknown</span>;

  const usedRatio = (usedNum / totalNum) * 100;
  const usedPct = usedRatio > 0 && usedRatio < 1 
    ? parseFloat(usedRatio.toFixed(1)) 
    : Math.min(100, Math.round(usedRatio));

  const freeRatio = (freeNum / totalNum) * 100;
  const freePct = freeRatio > 0 && freeRatio < 1
    ? parseFloat(freeRatio.toFixed(1))
    : Math.max(0, Math.min(100, Math.round(freeRatio)));

  const barColor = usedPct > 85 ? 'bg-rose-500' : usedPct > 65 ? 'bg-amber-500' : 'bg-blue-600';

  return (
    <div className="flex flex-col gap-1.5 min-w-[160px]">
      <div className="flex justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {formatBytes(usedNum)} ({usedPct}%)
        </span>
        <span className="text-slate-400">
          {formatBytes(totalNum)}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden p-0.5 border border-slate-300/40 dark:border-slate-700/50">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-300`}
          style={{ width: `${Math.max(usedPct > 0 ? 2 : 0, usedPct)}%` }}
        />
      </div>
      <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
        {formatBytes(freeNum)} available ({freePct}%)
      </div>
    </div>
  );
}

function CopyIdButton({ id }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied!" : "Copy Connector ID"}
      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors cursor-pointer"
    >
      {copied ? (
        <span className="text-emerald-500 font-medium text-[11px]">✓ Copied</span>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      )}
    </button>
  );
}

export default function DevicesPage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 1. Fetch Workspaces first
  useEffect(() => {
    workspacesApi.getAll()
      .then(res => {
        const wsData = res.data?.data || [];
        setWorkspaces(wsData);
        if (wsData.length > 0) {
          setSelectedWorkspace(wsData[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        setError('Failed to load workspaces');
        setLoading(false);
      });
  }, []);

  // 2. Fetch Devices when selectedWorkspace changes
  useEffect(() => {
    if (!selectedWorkspace) return;
    
    setLoading(true);
    devicesApi.getByWorkspace(selectedWorkspace)
      .then(res => {
        setDevices(res.data?.data || []);
      })
      .catch(() => {
        setError('Failed to load devices');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedWorkspace]);

  const handleDeleteDevice = async (deviceId) => {
    if (!window.confirm('Are you sure you want to unlink this device? This will not delete files on the device, but the workspace will no longer be able to access them.')) {
      return;
    }
    
    try {
      await devicesApi.delete(deviceId, selectedWorkspace);
      setDevices(prev => prev.filter(d => d.id !== deviceId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete device');
    }
  };

  return (
    <AppLayout
      active="/devices"
      title="Devices & Storage Nodes"
      subtitle="Manage physical servers, PCs, and NAS devices linked to your workspaces"
      actions={
        workspaces.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">Workspace:</span>
            <select 
              className="text-xs font-semibold py-1.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none cursor-pointer focus:ring-2 focus:ring-blue-500/20"
              value={selectedWorkspace || ''}
              onChange={e => setSelectedWorkspace(Number(e.target.value))}
            >
              {workspaces.map(ws => (
                <option key={ws.id} value={ws.id}>{ws.name}</option>
              ))}
            </select>
          </div>
        ) : null
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
          {error}
        </div>
      )}

      {workspaces.length === 0 && !loading ? (
        <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto mb-4">
            <ServerIcon />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">No Workspaces Found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            You need to create a workspace first before you can connect storage devices.
          </p>
        </div>
      ) : loading ? (
        <div className="p-12 text-center text-sm text-slate-400">
          Loading devices...
        </div>
      ) : devices.length === 0 ? (
        <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto mb-4">
            <ServerIcon />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">No Devices Connected</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-2">
            You haven't connected any desktop machines or servers to this workspace yet.
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Download and install the MyStor Connector on your machine to link it.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm dark:shadow-slate-950/40 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-900/40 border-b border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-400 uppercase font-semibold tracking-wider">
                  <th className="py-3.5 px-6">Device Name</th>
                  <th className="py-3.5 px-6">Connector ID</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Storage Capacity</th>
                  <th className="py-3.5 px-6">Storage Path</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {devices.map(device => {
                  const isStale = device.status === 'ONLINE' && device.last_seen && (Date.now() - new Date(device.last_seen).getTime() > 90000);
                  const effectiveStatus = isStale ? 'OFFLINE' : device.status;
                  const isOnline = effectiveStatus === 'ONLINE';
                  return (
                    <tr key={device.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isOnline ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-slate-500/10 text-slate-400'
                          }`}>
                            <ServerIcon />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {device.device_name}
                            </div>
                            <div className="text-xs text-slate-400 dark:text-slate-500">
                              {device.os_type || 'WINDOWS'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <code className="px-2 py-1 rounded-md text-xs font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 select-all">
                            {device.uuid || `#${device.id}`}
                          </code>
                          <CopyIdButton id={device.uuid || `#${device.id}`} />
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isOnline
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {effectiveStatus}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <DeviceStorageCell
                          used={device.used_space}
                          total={device.total_storage_bytes}
                          free={device.free_space}
                        />
                      </td>
                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 font-mono text-xs truncate max-w-xs">
                        {device.storage_path || '—'}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button 
                          onClick={() => handleDeleteDevice(device.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Unlink Device"
                        >
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
