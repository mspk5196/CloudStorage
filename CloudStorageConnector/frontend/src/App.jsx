import { useState, useEffect } from 'react';
import { Login, StartGoogleOAuth, GetWorkspaces, RegisterDevice, GetConnectionState, GetHostname, GetDefaultStoragePath, SetStoragePath, Disconnect, GetDiskInfo, CheckForUpdates, ApplyUpdate, OpenExternalURL, OpenStoreAndCloseForUpdate } from '../wailsjs/go/main/App';
import mystorLogo from './assets/images/mystor-logo.png';
import './App.css';

// ─── Step constants ───────────────────────────────────────────
const STEPS = {
  LOADING:      'loading',
  LOGIN:        'login',
  WORKSPACE:    'workspace',
  STORAGE:      'storage',
  REGISTER:     'register',
  CONNECTED:    'connected',
};

// ─── Icons ────────────────────────────────────────────────────
const CloudIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const FolderIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>
  </svg>
);
const ServerIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);
const SpinnerIcon = () => (
  <svg className="spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.5 2v6h-6M2.13 15.57a10 10 0 1 0 3.93-11.05l5.44 5.44"/>
  </svg>
);
const UserIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const KeyIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21 2-2 2m-6 6 4 4-2 2-4-4m0 0a6 6 0 1 1 2-8l4 4"/>
  </svg>
);

// ─── Step indicator ───────────────────────────────────────────
const STEP_LABELS = ['Login', 'Workspace', 'Storage', 'Register'];
const STEP_ORDER  = [STEPS.LOGIN, STEPS.WORKSPACE, STEPS.STORAGE, STEPS.REGISTER, STEPS.CONNECTED];

function StepIndicator({ step }) {
  const currentIdx = STEP_ORDER.indexOf(step);
  if (currentIdx < 0) return null;

  return (
    <div className="step-indicator">
      {STEP_LABELS.map((label, i) => {
        const done    = i < currentIdx;
        const active  = i === currentIdx;
        return (
          <div key={label} className="step-item">
            <div className={`step-circle ${done ? 'done' : active ? 'active' : ''}`}>
              {done ? <CheckIcon /> : i + 1}
            </div>
            <span className={`step-label ${active ? 'active' : ''}`}>{label}</span>
            {i < STEP_LABELS.length - 1 && (
              <div className={`step-line ${done ? 'done' : ''}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────
function fmtBytes(b) {
  if (!+b) return '0 B';
  const k = 1024, s = ['B','KB','MB','GB','TB'], i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

// Disk bar shown on the Connected screen — polls GetDiskInfo on mount
function ConnectedDiskBar({ storagePath }) {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    if (!storagePath) return;
    GetDiskInfo().then(r => setInfo(r)).catch(() => {});
  }, [storagePath]);
  if (!info || !info.totalBytes) return null;
  const pct = Math.min(100, Math.round((info.usedBytes / info.totalBytes) * 100));
  const bar  = pct > 85 ? '#ef4444' : pct > 60 ? '#f59e0b' : '#10b981';
  return (
    <div style={{ margin: '12px 0 16px', padding: '12px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Drive Usage</div>
      <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)', display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span>{fmtBytes(info.usedBytes)} used</span>
        <span>{pct}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 4, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 4, background: bar, transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.35)', marginTop: 4 }}>{fmtBytes(info.freeBytes)} free of {fmtBytes(info.totalBytes)}</div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────
export default function App() {
  const [step,       setStep]       = useState(STEPS.LOADING);
  const [error,      setError]      = useState('');
  const [loading,    setLoading]    = useState(false);

  // Login form
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');

  // Workspace selection
  const [workspaces,         setWorkspaces]         = useState([]);
  const [selectedWorkspace,  setSelectedWorkspace]  = useState(null);

  // Storage path
  const [storagePath, setStoragePath] = useState('');

  // Device name
  const [hostname,    setHostname]    = useState('');
  const [deviceName,  setDeviceName]  = useState('');

  // Connected state
  const [connState, setConnState] = useState(null);

  // Disk info (fetched after storage path is confirmed)
  const [diskInfo, setDiskInfo] = useState(null);

  // Software update state
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyConnectorId = (id) => {
    if (!id) return;
    navigator.clipboard?.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  async function handleApplyUpdate() {
    if (!updateInfo?.downloadUrl) return;
    if (!window.confirm(`Install MyStor Connector v${updateInfo.latestVersion} now? The application will automatically restart once installed.`)) {
      return;
    }
    setUpdating(true);
    try {
      const res = await ApplyUpdate(updateInfo.downloadUrl, updateInfo.checksumSha256 || '');
      if (res?.success) {
        alert(res.message || 'Update initiated. Restarting application...');
      } else {
        alert(res?.error || 'Failed to apply update.');
        setUpdating(false);
      }
    } catch (e) {
      alert(e.message || 'Update error');
      setUpdating(false);
    }
  }

  async function handleCheckForUpdates(quiet = false) {
    if (!quiet) setCheckingUpdate(true);
    try {
      const res = await CheckForUpdates();
      if (res.success) {
        setUpdateInfo(res);
        if (!quiet && !res.updateAvailable) {
          alert(`You are running the latest version (v${res.currentVersion}).`);
        }
      } else if (!quiet) {
        alert(res.error || 'Failed to check for updates.');
      }
    } catch (e) {
      if (!quiet) alert(e.message || 'Error checking for updates');
    } finally {
      if (!quiet) setCheckingUpdate(false);
    }
  }

  // ── On mount: check if already registered & check updates ────
  useEffect(() => {
    GetConnectionState().then(state => {
      if (state.connected) {
        setConnState(state);
        setStep(STEPS.CONNECTED);
      } else {
        setStep(STEPS.LOGIN);
      }
    }).catch(() => setStep(STEPS.LOGIN));

    handleCheckForUpdates(true);
  }, []);

  const err = (msg) => { setError(msg); setLoading(false); };

  // ── Step 1: Login ─────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) return err('Email and password are required.');
    setLoading(true);
    try {
      const res = await Login(email, password);
      if (!res.success) return err(res.error || 'Login failed.');
      setLoading(false);

      // Fetch workspaces (only workspaces owned by the signed-in user)
      setLoading(true);
      const wsRes = await GetWorkspaces();
      if (!wsRes.success) return err(wsRes.error || 'Failed to load workspaces.');
      setWorkspaces((wsRes.data || []).filter(ws => ws.is_owner));
      setLoading(false);
      setStep(STEPS.WORKSPACE);
    } catch (e) { err(e.message || 'Unexpected error'); }
  }

  // ── Google OAuth (loopback redirect flow) ─────────────────
  async function handleGoogleLogin() {
    setError('');
    setLoading(true);
    try {
      const res = await StartGoogleOAuth();
      if (!res.success) return err(res.error || 'Google Login failed.');
      setLoading(false);

      // Fetch workspaces (only workspaces owned by the signed-in user)
      setLoading(true);
      const wsRes = await GetWorkspaces();
      if (!wsRes.success) return err(wsRes.error || 'Failed to load workspaces.');
      setWorkspaces((wsRes.data || []).filter(ws => ws.is_owner));
      setLoading(false);
      setStep(STEPS.WORKSPACE);
    } catch (e) { err(e.message || 'Google login failed'); }
  }

  // ── Step 2: Workspace selection ───────────────────────────
  async function handleRefreshWorkspaces() {
    setError('');
    setLoading(true);
    try {
      const wsRes = await GetWorkspaces();
      if (!wsRes.success) return err(wsRes.error || 'Failed to refresh workspaces.');
      const owned = (wsRes.data || []).filter(ws => ws.is_owner);
      setWorkspaces(owned);
      if (selectedWorkspace && !owned.some(ws => ws.id === selectedWorkspace.id)) {
        setSelectedWorkspace(null);
      }
    } catch (e) {
      err(e.message || 'Failed to refresh workspaces');
    } finally {
      setLoading(false);
    }
  }

  function handleSelectWorkspace(ws) {
    setSelectedWorkspace(ws);
    setError('');
  }
  async function handleWorkspaceNext() {
    if (!selectedWorkspace) return err('Please select a workspace.');
    if (!selectedWorkspace.is_owner) return err('Only the workspace owner can configure a local connector.');
    setError('');
    const defaultPath = await GetDefaultStoragePath();
    setStoragePath(defaultPath);
    setStep(STEPS.STORAGE);
  }

  // ── Step 3: Storage path ────────────────────────────────────────────
  async function handleStorageNext() {
    if (!storagePath.trim()) return err('Please enter a storage path.');
    setError('');
    setLoading(true);
    const res = await SetStoragePath(storagePath.trim());
    setLoading(false);
    if (!res.success) return err(res.error || 'Invalid path.');

    // SetStoragePath now returns disk info
    if (res.totalBytes != null) {
      setDiskInfo({ total: res.totalBytes, free: res.freeBytes, used: res.usedBytes });
    }

    // Load hostname for device name
    const h = await GetHostname();
    setHostname(h);
    setDeviceName(h);
    setStep(STEPS.REGISTER);
  }

  // ── Step 4: Register device ───────────────────────────────
  async function handleRegister() {
    if (!deviceName.trim()) return err('Device name is required.');
    setError('');
    setLoading(true);
    try {
      const res = await RegisterDevice(
        String(selectedWorkspace.id),
        selectedWorkspace.name,
        deviceName.trim()
      );
      setLoading(false);
      if (!res.success) return err(res.error || 'Registration failed.');

      const state = await GetConnectionState();
      setConnState(state);
      setStep(STEPS.CONNECTED);
    } catch (e) { err(e.message || 'Unexpected error'); }
  }

  // ── Disconnect ────────────────────────────────────────────
  async function handleDisconnect() {
    setLoading(true);
    await Disconnect();
    setLoading(false);
    setConnState(null);
    setEmail(''); setPassword('');
    setSelectedWorkspace(null);
    setStep(STEPS.LOGIN);
  }

  // ─────────────────────────────────────────────────────────
  if (step === STEPS.LOADING) {
    return (
      <div className="app-root center">
        <SpinnerIcon />
        <p style={{ marginTop: 12, color: 'var(--muted)' }}>Loading…</p>
      </div>
    );
  }

  return (
    <div className="app-root">
      {/* Header */}
      <div className="header">
        <div className="brand">
          <div className="brand-icon"><img src={mystorLogo} alt="MyStor Logo" className="brand-logo-img" /></div>
          <div>
            <div className="brand-name">MyStor Connector</div>
            <div className="brand-sub">Developed by MSPK Apps™ (mspkapps.in)</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {(email || connState?.userEmail) && step !== STEPS.LOGIN && (
            <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.7)', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 9px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <UserIcon /> {connState?.userEmail || email}
            </span>
          )}
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: 'auto', padding: '6px 12px', fontSize: '0.72rem', gap: 6, display: 'flex', alignItems: 'center' }}
            onClick={() => handleCheckForUpdates(false)}
            disabled={checkingUpdate}
            title="Check for updates"
          >
            {checkingUpdate ? <SpinnerIcon /> : <RefreshIcon />}
            <span>{checkingUpdate ? 'Checking…' : 'Check for Updates'}</span>
          </button>
        </div>
      </div>

      {/* Step Indicator (only during setup steps) */}
      {step !== STEPS.CONNECTED && <StepIndicator step={step} />}

      {/* Content */}
      <div className="content">

        {/* ── Connected screen ── */}
        {step === STEPS.CONNECTED && (
          <div className="screen center">
            <div className="status-dot online pulse" />
            <h2 className="screen-title">Connected</h2>
            <p className="screen-sub">Your device is online and sending heartbeats.</p>

            {connState?.storageError && (
              <div style={{ margin: '8px 0 12px', padding: '10px 12px', background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 10, textAlign: 'left', width: '100%', fontSize: '0.78rem', color: '#fca5a5' }}>
                <strong>Storage write error:</strong> {connState.storageError}. Uploads to this drive will fail until Windows write permission is granted or you Disconnect and choose another writable drive.
              </div>
            )}

            {updateInfo?.updateAvailable && (
              <div style={{ margin: '12px 0 16px', padding: '12px 14px', background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 10, textAlign: 'left', width: '100%' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#60a5fa', marginBottom: 4 }}>
                  🚀 New Update Available (v{updateInfo.latestVersion})
                </div>
                <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)', marginBottom: 8, whiteSpace: 'pre-wrap' }}>
                  {updateInfo.releaseNotes || 'A new version of MyStor Connector is available.'}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {updateInfo.osType === 'windows' ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '6px 14px', fontSize: '0.75rem', width: 'auto' }}
                      onClick={() => OpenStoreAndCloseForUpdate()}
                    >
                      Close &amp; Update in Microsoft Store
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={updating}
                        style={{ padding: '6px 14px', fontSize: '0.75rem', width: 'auto' }}
                        onClick={handleApplyUpdate}
                      >
                        {updating ? 'Updating & Restarting…' : `Update to v${updateInfo.latestVersion} Now`}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.75rem', width: 'auto' }}
                        onClick={() => OpenExternalURL('https://mystor.mspkapps.in/releases')}
                      >
                        Manual Download
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="info-card">
              <div className="info-row">
                <ServerIcon />
                <span className="info-label">Device</span>
                <span className="info-value">{connState?.deviceName || '—'}</span>
              </div>
              <div className="info-row">
                <UserIcon />
                <span className="info-label">Account</span>
                <span className="info-value" title={connState?.userEmail}>{connState?.userEmail || email || '—'}</span>
              </div>
              <div className="info-row">
                <KeyIcon />
                <span className="info-label">Connector ID</span>
                <span 
                  className="info-value" 
                  style={{ 
                    fontFamily: 'monospace', 
                    fontSize: '0.75rem', 
                    cursor: 'pointer',
                    background: 'rgba(59,130,246,0.12)',
                    color: '#60a5fa',
                    border: '1px solid rgba(59,130,246,0.25)',
                    padding: '2px 8px',
                    borderRadius: 4,
                    userSelect: 'all',
                    maxWidth: 180,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                  onClick={() => copyConnectorId(connState?.deviceUuid || connState?.deviceId)}
                  title={copied ? 'Copied to clipboard' : 'Click to copy Connector ID'}
                >
                  {copied ? '✓ Copied!' : (connState?.deviceUuid || (connState?.deviceId ? `#${connState.deviceId}` : '—'))}
                </span>
              </div>
              <div className="info-row">
                <FolderIcon />
                <span className="info-label">Workspace</span>
                <span className="info-value">{connState?.workspaceName || '—'}</span>
              </div>
              <div className="info-row">
                <FolderIcon />
                <span className="info-label">Storage</span>
                <span className="info-value path">{connState?.storagePath || '—'}</span>
              </div>
            </div>

            {/* Disk usage bar on connected screen */}
            <ConnectedDiskBar storagePath={connState?.storagePath} />

            <button className="btn btn-outline danger" onClick={handleDisconnect} disabled={loading}>
              {loading ? <SpinnerIcon /> : 'Disconnect'}
            </button>
          </div>
        )}

        {/* ── Login ── */}
        {step === STEPS.LOGIN && (
          <div className="screen">
            <h2 className="screen-title">Sign in to MyStor</h2>
            <p className="screen-sub">Use your account credentials.</p>
            <form onSubmit={handleLogin} className="form">
              <div className="field">
                <label>Email</label>
                <input
                  id="email" type="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" autoComplete="email"
                />
              </div>
              <div className="field">
                <label>Password</label>
                <input
                  id="password" type="password" value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" autoComplete="current-password"
                />
              </div>
              {error && <div className="error-msg">{error}</div>}
              <button className="btn btn-primary" type="submit" disabled={loading}>
                {loading ? <><SpinnerIcon /> Signing in…</> : 'Continue →'}
              </button>

              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }}></div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>OR</span>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }}></div>
                </div>
                {/* Google OAuth via loopback redirect — opens system browser, captures code, exchanges via backend */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  style={{
                    width: '100%', padding: '10px 16px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 8, cursor: 'pointer',
                    color: 'rgba(255,255,255,0.7)', fontSize: '0.8125rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    transition: 'background 0.15s',
                    opacity: loading ? 0.6 : 1,
                  }}
                  onMouseOver={e => { if (!loading) e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                  onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                  {loading ? 'Waiting for Google…' : 'Sign in with Google'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Workspace selection ── */}
        {step === STEPS.WORKSPACE && (
          <div className="screen">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h2 className="screen-title" style={{ margin: 0 }}>Select Workspace</h2>
              <button
                type="button"
                className="btn btn-outline"
                style={{
                  width: 'auto', padding: '6px 12px', fontSize: '0.75rem', gap: 6,
                  display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)', color: 'var(--text-primary)',
                  borderRadius: 6, cursor: 'pointer', opacity: loading ? 0.6 : 1
                }}
                onClick={handleRefreshWorkspaces}
                disabled={loading}
                title="Refresh workspace list"
              >
                {loading ? <SpinnerIcon /> : <RefreshIcon />}
                <span>Refresh</span>
              </button>
            </div>
            <p className="screen-sub">Choose the workspace this device will serve storage for.</p>
            <div className="workspace-list">
              {workspaces.length === 0 && (
                <div className="empty-notice">No owned workspaces found. Only workspace owners can configure a local connector.</div>
              )}
              {workspaces.map(ws => (
                <button
                  key={ws.id}
                  className={`workspace-item ${selectedWorkspace?.id === ws.id ? 'selected' : ''}`}
                  onClick={() => handleSelectWorkspace(ws)}
                >
                  <div className="ws-icon"><FolderIcon /></div>
                  <div className="ws-info">
                    <div className="ws-name">{ws.name}</div>
                    <div className="ws-desc">{ws.description || 'No description'}</div>
                  </div>
                  {selectedWorkspace?.id === ws.id && (
                    <div className="ws-check"><CheckIcon /></div>
                  )}
                </button>
              ))}
            </div>
            {error && <div className="error-msg">{error}</div>}
            <button className="btn btn-primary" onClick={handleWorkspaceNext} disabled={!selectedWorkspace}>
              Continue →
            </button>
          </div>
        )}

        {/* ── Storage path ── */}
        {step === STEPS.STORAGE && (
          <div className="screen">
            <h2 className="screen-title">Storage Location</h2>
            <p className="screen-sub">Files in this folder will be indexed and accessible through the portal.</p>
            <div className="form">
              <div className="field">
                <label><FolderIcon /> Storage Path</label>
                <input
                  id="storagePath" type="text" value={storagePath}
                  onChange={e => setStoragePath(e.target.value)}
                  placeholder="C:\MyStor"
                />
                <span className="field-hint">The folder will be created if it doesn't exist.</span>
              </div>
              {error && <div className="error-msg">{error}</div>}
              <button className="btn btn-primary" onClick={handleStorageNext} disabled={loading}>
                {loading ? <><SpinnerIcon /> Validating…</> : 'Continue →'}
              </button>
            </div>
          </div>
        )}

        {/* ── Register device ── */}
        {step === STEPS.REGISTER && (
          <div className="screen">
            <h2 className="screen-title">Register Device</h2>
            <p className="screen-sub">Give this machine a recognisable name in the workspace.</p>
            <div className="form">
              {diskInfo && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Drive capacity</div>
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)', display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>{fmtBytes(diskInfo.used)} used</span>
                    <span>{fmtBytes(diskInfo.total)} total</span>
                  </div>
                  <div style={{ height: 5, borderRadius: 4, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, Math.round(diskInfo.used / diskInfo.total * 100))}%`, height: '100%', borderRadius: 4, background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', transition: 'width 0.5s ease' }} />
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>{fmtBytes(diskInfo.free)} free</div>
                </div>
              )}
                <label><ServerIcon /> Device Name</label>
                <input
                  id="deviceName" type="text" value={deviceName}
                  onChange={e => setDeviceName(e.target.value)}
                  placeholder={hostname || 'MY-PC'}
                />
                <span className="field-hint">Detected hostname: <strong>{hostname}</strong></span>
              </div>
              {error && <div className="error-msg">{error}</div>}
              <button className="btn btn-primary" onClick={handleRegister} disabled={loading}>
                {loading ? <><SpinnerIcon /> Registering…</> : 'Register & Connect'}
              </button>
            </div>
        )}

      </div>
    </div>
  );
}
