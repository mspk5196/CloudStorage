import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Sidebar } from './DashboardPage.jsx';
import { workspacesApi } from '../api/workspaces.js';
import { devicesApi } from '../api/devices.js';

const ServerIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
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

export default function DevicesPage() {
  const { user } = useAuth();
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
      .catch(err => {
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
      .catch(err => {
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
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar active="/devices" />

      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', animation: 'fadeInUp 0.4s ease both' }}>
        <div style={{ marginBottom: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
              Devices
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Manage physical servers and PCs connected to your workspaces.
            </p>
          </div>
          
          {workspaces.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Workspace:</label>
              <select 
                className="form-input" 
                style={{ width: 220, padding: '8px 12px' }}
                value={selectedWorkspace || ''}
                onChange={e => setSelectedWorkspace(Number(e.target.value))}
              >
                {workspaces.map(ws => (
                  <option key={ws.id} value={ws.id}>{ws.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 24 }}>
            <span>{error}</span>
          </div>
        )}

        {workspaces.length === 0 && !loading ? (
          <div className="empty-state">
            <ServerIcon />
            <h3>No Workspaces Found</h3>
            <p>You need to create a workspace first before you can connect devices.</p>
          </div>
        ) : loading ? (
          <div style={{ color: 'var(--text-muted)', padding: '32px 0', textAlign: 'center' }}>
            Loading devices...
          </div>
        ) : devices.length === 0 ? (
          <div className="empty-state">
            <ServerIcon />
            <h3>No Devices Connected</h3>
            <p>You haven't connected any PCs or servers to this workspace yet.</p>
            <p style={{ fontSize: '0.875rem', marginTop: 12, color: 'var(--text-muted)' }}>
              Download and install the MSPK Connector on your Windows machine to get started.
            </p>
          </div>
        ) : (
          <div style={{ 
            background: 'var(--bg-card)', 
            borderRadius: 16, 
            border: '1px solid var(--border-default)',
            overflow: 'hidden'
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-default)' }}>
                  <th style={{ padding: '16px 24px', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>Device Name</th>
                  <th style={{ padding: '16px 24px', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>Connector ID</th>
                  <th style={{ padding: '16px 24px', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>Status</th>
                  <th style={{ padding: '16px 24px', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>Storage Capacity</th>
                  <th style={{ padding: '16px 24px', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>Storage Path</th>
                  <th style={{ padding: '16px 24px', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {devices.map(device => (
                  <tr key={device.id} style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ color: 'var(--accent-blue)', background: 'var(--accent-blue-subtle)', padding: 8, borderRadius: 8 }}>
                          <ServerIcon />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{device.device_name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{device.os_type || 'WINDOWS'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <code style={{
                        fontFamily: 'monospace',
                        fontSize: '0.75rem',
                        background: 'rgba(59,130,246,0.1)',
                        color: '#60a5fa',
                        border: '1px solid rgba(59,130,246,0.25)',
                        padding: '4px 8px',
                        borderRadius: 6,
                        userSelect: 'all'
                      }}>
                        {device.uuid || `#${device.id}`}
                      </code>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{ 
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '4px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 600,
                        background: device.status === 'ONLINE' ? 'rgba(16,185,129,0.1)' : 'rgba(248,113,113,0.1)',
                        color: device.status === 'ONLINE' ? '#10B981' : '#F87171',
                        border: `1px solid ${device.status === 'ONLINE' ? 'rgba(16,185,129,0.2)' : 'rgba(248,113,113,0.2)'}`
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
                        {device.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                      {device.total_storage_bytes ? formatBytes(device.total_storage_bytes) : 'Unknown'}
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                      {device.storage_path || '—'}
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      <button 
                        onClick={() => handleDeleteDevice(device.id)}
                        style={{ 
                          background: 'transparent', border: 'none', cursor: 'pointer',
                          color: 'var(--text-muted)', padding: '6px'
                        }}
                        title="Unlink Device"
                        onMouseOver={e => e.currentTarget.style.color = '#F87171'}
                        onMouseOut={e => e.currentTarget.style.color = 'var(--text-muted)'}
                      >
                        <TrashIcon />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
