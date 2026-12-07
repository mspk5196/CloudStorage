import { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';
import {
  Card,
  Select,
  Button,
  IconButton,
  StatusPill,
  ProgressBar,
  DataTable,
  EmptyState,
} from '../components/ui/index.js';

const ServerIcon = () => (
  <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const TrashIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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

  if (!totalNum) return <span className="text-xs text-muted">Unknown</span>;

  const usedRatio = (usedNum / totalNum) * 100;
  const usedPct = usedRatio > 0 && usedRatio < 1
    ? parseFloat(usedRatio.toFixed(1))
    : Math.min(100, Math.round(usedRatio));

  const freeRatio = (freeNum / totalNum) * 100;
  const freePct = freeRatio > 0 && freeRatio < 1
    ? parseFloat(freeRatio.toFixed(1))
    : Math.max(0, Math.min(100, Math.round(freeRatio)));

  const tone = usedPct > 85 ? 'danger' : usedPct > 65 ? 'warning' : 'accent';

  return (
    <div className="flex flex-col gap-1.5 min-w-[160px]">
      <div className="flex justify-between text-xs">
        <span className="font-semibold text-primary">
          {formatBytes(usedNum)} ({usedPct}%)
        </span>
        <span className="text-muted">
          {formatBytes(totalNum)}
        </span>
      </div>
      <ProgressBar value={usedPct} tone={tone} />
      <div className="text-[11px] text-pill-success-text font-medium">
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
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      title={copied ? 'Copied!' : 'Copy Connector ID'}
      className="px-1.5 py-1 text-[11px]"
    >
      {copied ? (
        <span className="text-pill-success-text font-medium text-[11px]">✓ Copied</span>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      )}
    </Button>
  );
}

export default function DevicesPage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const columns = [
    {
      key: 'device_name',
      label: 'Device Name',
      render: (device) => {
        const isStale = device.status === 'ONLINE' && device.last_seen && (Date.now() - new Date(device.last_seen).getTime() > 90000);
        const effectiveStatus = isStale ? 'OFFLINE' : device.status;
        const isOnline = effectiveStatus === 'ONLINE';
        return (
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-control flex items-center justify-center shrink-0 ${
              isOnline ? 'bg-pill-success-bg text-pill-success-text' : 'bg-pill-neutral-bg text-pill-neutral-text'
            }`}>
              <ServerIcon />
            </div>
            <div>
              <div className="font-semibold text-primary">{device.device_name}</div>
              <div className="text-xs text-muted">{device.os_type || 'WINDOWS'}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'uuid',
      label: 'Connector ID',
      render: (device) => (
        <div className="flex items-center gap-2">
          <code className="px-2 py-1 rounded-control text-xs font-mono bg-pill-info-bg text-pill-info-text border border-border-default select-all">
            {device.uuid || `#${device.id}`}
          </code>
          <CopyIdButton id={device.uuid || `#${device.id}`} />
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (device) => {
        const isStale = device.status === 'ONLINE' && device.last_seen && (Date.now() - new Date(device.last_seen).getTime() > 90000);
        const effectiveStatus = isStale ? 'OFFLINE' : device.status;
        const isOnline = effectiveStatus === 'ONLINE';
        return (
          <StatusPill variant={isOnline ? 'success' : 'danger'} dot>
            {effectiveStatus}
          </StatusPill>
        );
      },
    },
    {
      key: 'capacity',
      label: 'Storage Capacity',
      render: (device) => (
        <DeviceStorageCell
          used={device.used_space}
          total={device.total_storage_bytes}
          free={device.free_space}
        />
      ),
    },
    {
      key: 'storage_path',
      label: 'Storage Path',
      render: (device) => (
        <span className="text-secondary font-mono text-xs truncate max-w-xs inline-block">
          {device.storage_path || '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (device) => (
        <IconButton
          label="Unlink Device"
          size="sm"
          onClick={() => handleDeleteDevice(device.id)}
          className="text-muted hover:text-pill-danger-text hover:bg-pill-danger-bg"
        >
          <TrashIcon />
        </IconButton>
      ),
    },
  ];

  return (
    <AppLayout
      active="/devices"
      title="Devices & Storage Nodes"
      subtitle="Manage physical servers, PCs, and NAS devices linked to your workspaces"
      actions={
        workspaces.length > 0 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-secondary font-medium hidden sm:inline">Workspace:</span>
            <Select
              className="w-auto min-w-[160px] text-xs font-semibold py-1.5"
              value={selectedWorkspace || ''}
              onChange={e => setSelectedWorkspace(Number(e.target.value))}
            >
              {workspaces.map(ws => (
                <option key={ws.id} value={ws.id}>{ws.name}</option>
              ))}
            </Select>
          </div>
        ) : null
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-sm font-medium">
          {error}
        </div>
      )}

      {workspaces.length === 0 && !loading ? (
        <EmptyState
          icon={<ServerIcon />}
          title="No Workspaces Found"
          description="You need to create a workspace first before you can connect storage devices."
        />
      ) : loading ? (
        <div className="p-12 text-center text-sm text-muted">
          Loading devices...
        </div>
      ) : devices.length === 0 ? (
        <EmptyState
          icon={<ServerIcon />}
          title="No Devices Connected"
          description="You haven't connected any desktop machines or servers to this workspace yet. Download and install the MyStor Connector on your machine to link it."
        />
      ) : (
        <Card padding="none">
          <DataTable columns={columns} data={devices} />
        </Card>
      )}
    </AppLayout>
  );
}
