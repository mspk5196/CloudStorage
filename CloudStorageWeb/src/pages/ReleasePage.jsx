import { useState, useEffect } from 'react';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import api, { API_BASE_URL } from '../api/auth.js';
import { WINDOWS_STORE_URL, PLAY_STORE_URL, detectClientOs, openMicrosoftStore } from '../utils/connectorLinks.js';
import {
  Card,
  Button,
  IconButton,
  SegmentedToggle,
  StatusPill,
  Badge,
} from '../components/ui/index.js';

const DownloadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const CopyIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect width="13" height="13" x="9" y="9" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-pill-success-text">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const WindowsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.551H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.949-1.801"/>
  </svg>
);

const AppleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 0.6-2.65 1.35-.58.66-.99 1.74-.88 2.76 1.02.08 2-.51 2.61-1.26z"/>
  </svg>
);

const LinuxIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12.001 0c-3.176 0-5.75 2.574-5.75 5.75 0 1.25.402 2.408 1.082 3.344C6.551 9.948 6 11.236 6 12.667v4.5c0 3.774 3.059 6.833 6.833 6.833 3.774 0 6.834-3.059 6.834-6.833v-4.5c0-1.431-.551-2.719-1.333-3.573.68-.936 1.082-2.094 1.082-3.344 0-3.176-2.574-5.75-5.75-5.75z"/>
  </svg>
);

const AndroidIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.551 0 .9993.4482.9993.9993.0001.5511-.4483.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993 0 .5511-.4482.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 0 0-.1521-.5676.416.416 0 0 0-.5676.1521l-2.0223 3.503C15.5902 8.4116 13.8533 8.1 12 8.1s-3.5902.3116-5.1368.8497L4.8409 5.4467a.4161.4161 0 0 0-.5677-.1521.4157.4157 0 0 0-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3432-4.1021-2.6889-7.5743-6.1185-9.4396"/>
  </svg>
);

const TerminalIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="4 17 10 11 4 5"/>
    <line x1="12" y1="19" x2="20" y2="19"/>
  </svg>
);

export default function ReleasePage() {
  // Platform selection state
  const initialOs = detectClientOs();
  const [detectedOs] = useState(initialOs);
  const [selectedPlatform, setSelectedPlatform] = useState(initialOs); // 'windows' | 'linux' | 'android'
  const [linuxPackageTab, setLinuxPackageTab] = useState('appimage'); // 'appimage' | 'deb' | 'rpm' | 'script'

  const [latestRelease, setLatestRelease] = useState(null);
  const [releases, setReleases] = useState([]);
  const [expandedReleaseId, setExpandedReleaseId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const installScriptUrl = new URL(`${API_BASE_URL}/connector/install.sh`, window.location.origin).toString();

  useEffect(() => {
    fetchReleases(selectedPlatform, linuxPackageTab);
  }, [selectedPlatform, linuxPackageTab]);

  async function fetchReleases(platform = 'windows', pkg = 'appimage') {
    setLoading(true);
    try {
      if (platform === 'android') {
        const res = await api.get('/app-version/latest?platform=android');
        setLatestRelease(res.data?.success ? res.data.data : null);
        const allRes = await api.get('/app-version/all?platform=android');
        setReleases(allRes.data?.success ? (allRes.data.data || []) : []);
      } else {
        const pkgQuery = platform === 'linux' && pkg !== 'script' ? `&pkg=${pkg}` : '';
        const [latestRes, allRes] = await Promise.all([
          api.get(`/connector/latest?os=${platform}${pkgQuery}`).catch(() => ({ data: null })),
          api.get(`/connector/all?os=${platform}`).catch(() => ({ data: null })),
        ]);
        const list = allRes.data?.success ? (allRes.data.data || []) : [];
        setReleases(list);
        if (latestRes.data?.success) {
          setLatestRelease(latestRes.data.data);
        } else {
          setLatestRelease(list[0] || null);
        }
      }
    } catch (err) {
      console.error('Fetch release error:', err);
      setLatestRelease(null);
      setReleases([]);
    } finally {
      setLoading(false);
    }
  }

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    if (key === 'hash') {
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } else {
      setCopiedCmd(key);
      setTimeout(() => setCopiedCmd(''), 2000);
    }
  };

  const handleDownload = async (os, pkg) => {
    if ((os || '').toLowerCase() === 'windows') {
      openMicrosoftStore();
      return;
    }
    setDownloading(true);
    setDownloadError('');
    try {
      const res = await api.get(`/connector/download/latest?os=${os}${pkg ? `&pkg=${pkg}` : ''}`, {
        responseType: 'blob',
      });
      const contentType = (res.headers?.['content-type'] || res.data?.type || '').toLowerCase();
      if (contentType.includes('application/json')) {
        const text = await res.data.text();
        const errJson = JSON.parse(text);
        setDownloadError(errJson.message || 'Release binary is not available for download.');
        return;
      }
      const disp = res.headers?.['content-disposition'] || '';
      const match = disp.match(/filename="?([^"]+)"?/i);
      const fallbackExt = os === 'windows' ? '.msix' : pkg === 'deb' ? '.deb' : pkg === 'rpm' ? '.rpm' : pkg === 'tar.gz' ? '.tar.gz' : '.AppImage';
      const fileName = match ? decodeURIComponent(match[1]) : `MSPK-MyStorConnector-${os}${fallbackExt}`;
      const blobUrl = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      let msg = 'Connector binary is not available for download yet.';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) msg = parsed.message;
        } catch (_) {}
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }
      setDownloadError(msg);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <PublicLayout title="Releases">
      {/* Hero Section */}
      <section className="relative pt-16 pb-10 sm:pt-20 sm:pb-12 overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[56rem] h-[28rem] -z-10 opacity-50 dark:opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(closest-side, var(--accent-soft), transparent 75%)',
          }}
        />
        <div className="max-w-[68.75rem] mx-auto px-5 sm:px-8 text-center space-y-6">
          <StatusPill variant="info" className="px-4 py-1.5">
            Releases
          </StatusPill>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.02em] text-primary leading-[1.1] m-0">
            MyStor Connector
          </h1>

          <p className="text-lg text-muted max-w-[42rem] mx-auto leading-relaxed m-0">
            Connect local drives, partitions, or mobile devices to your AES-256 encrypted private cloud across Windows, Linux, and Android.
          </p>

          <div className="flex justify-center pt-2">
            <SegmentedToggle
              value={selectedPlatform}
              onChange={setSelectedPlatform}
              className="flex-wrap"
              options={[
                {
                  value: 'windows',
                  icon: <WindowsIcon />,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <span>Windows</span>
                      {detectedOs === 'windows' && <Badge variant="info">Detected</Badge>}
                    </span>
                  ),
                },
                {
                  value: 'linux',
                  icon: <LinuxIcon />,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <span>Linux</span>
                      {detectedOs === 'linux' && <Badge variant="info">Detected</Badge>}
                    </span>
                  ),
                },
                {
                  value: 'android',
                  icon: <AndroidIcon />,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <span>Android</span>
                      {detectedOs === 'android' && <Badge variant="info">Detected</Badge>}
                    </span>
                  ),
                },
              ]}
            />
          </div>

          <p className="text-[0.8125rem] text-muted m-0">
            Universal Compatibility • Automatic In-App Updates
          </p>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-[68.75rem] w-full mx-auto px-5 sm:px-8 pb-20 space-y-24">
        {/* Main Download Card */}
        <Card padding="p-7 sm:p-10" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-14 h-14 rounded-[1rem] bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                {selectedPlatform === 'windows' ? <WindowsIcon /> : selectedPlatform === 'linux' ? <LinuxIcon /> : <AndroidIcon />}
              </div>
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-2xl font-bold tracking-[-0.01em] text-primary m-0">
                    {selectedPlatform === 'windows'
                      ? 'MyStor Connector for Windows 10 / 11'
                      : selectedPlatform === 'linux'
                      ? 'MyStor Connector for Linux'
                      : 'MyStor Mobile App for Android'}
                  </h2>
                  <StatusPill variant="success" dot>
                    <ShieldCheckIcon />
                    <span>Verified</span>
                  </StatusPill>
                </div>
                <p className="text-[0.9375rem] text-secondary leading-relaxed max-w-2xl m-0">
                  {selectedPlatform === 'windows'
                    ? 'Supports Windows 10 and Windows 11 (64-bit) only. Connect local hard drives or desktop partitions directly to your private cloud with hardware-accelerated AES-256 physical encryption.'
                    : selectedPlatform === 'linux'
                    ? 'Universal package for Ubuntu, Debian, Fedora, Arch, RHEL, CentOS, openSUSE, Mint, and Manjaro. Runs standalone or as a system service.'
                    : 'Access and synchronize your workspaces, browse encrypted nodes, copy and move multi-level nested folders, and view downloads directly on your Android phone or tablet.'}
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {selectedPlatform === 'linux' && linuxPackageTab === 'script' ? null : selectedPlatform === 'windows' ? (
                <a
                  href={WINDOWS_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline"
                >
                  <Button size="xl">
                    <WindowsIcon />
                    <span>Get it from Microsoft Store</span>
                  </Button>
                </a>
              ) : selectedPlatform === 'android' ? (
                <a
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline"
                >
                  <Button size="xl">
                    <AndroidIcon />
                    <span>Get it on Google Play</span>
                  </Button>
                </a>
              ) : (
                <Button
                  size="xl"
                  loading={downloading}
                  onClick={() => handleDownload('linux', linuxPackageTab)}
                >
                  <DownloadIcon />
                  <span>
                    {downloading
                      ? 'Preparing download…'
                      : `Download (.${linuxPackageTab === 'appimage' ? 'AppImage' : linuxPackageTab})`}
                  </span>
                </Button>
              )}
            </div>
          </div>

          {downloadError && (
            <div className="p-3 rounded-control bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
              {downloadError}
            </div>
          )}

          {selectedPlatform === 'linux' && (
            <div className="space-y-3">
              <SegmentedToggle
                value={linuxPackageTab}
                onChange={setLinuxPackageTab}
                className="flex-wrap"
                options={[
                  { value: 'appimage', label: 'Universal .AppImage' },
                  { value: 'deb', label: 'Debian / Ubuntu (.deb)' },
                  { value: 'rpm', label: 'Fedora / RHEL (.rpm)' },
                  { value: 'script', label: 'Terminal 1-Liner (curl)' },
                ]}
              />
              {linuxPackageTab === 'script' && (
                <div className="p-3.5 bg-subtle text-primary rounded-control border border-border-default font-mono text-[0.8125rem] flex items-center justify-between gap-3">
                  <span className="truncate select-all">
                    curl -fsSL {installScriptUrl} | bash
                  </span>
                  <IconButton
                    label="Copy command"
                    size="sm"
                    onClick={() => handleCopy(`curl -fsSL ${installScriptUrl} | bash`, 'curl')}
                  >
                    {copiedCmd === 'curl' ? <CheckIcon /> : <CopyIcon />}
                  </IconButton>
                </div>
              )}
            </div>
          )}

          {/* 4 Equal Mini-Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-border-row">
            <div className="p-3.5 rounded-control bg-subtle border border-border-default">
              <div className="text-[0.75rem] font-medium text-muted">Version</div>
              <div className="text-base font-semibold text-primary mt-0.5 tabular-nums">
                v{latestRelease?.version || '1.0.0'}
              </div>
            </div>
            <div className="p-3.5 rounded-control bg-subtle border border-border-default">
              <div className="text-[0.75rem] font-medium text-muted">
                {selectedPlatform === 'android' ? 'Update Policy' : 'Architecture'}
              </div>
              <div className="text-base font-semibold text-primary mt-0.5">
                {selectedPlatform === 'android'
                  ? latestRelease?.update_type || 'Flexible'
                  : latestRelease?.architecture || 'x86_64 / amd64'}
              </div>
            </div>
            <div className="p-3.5 rounded-control bg-subtle border border-border-default">
              <div className="text-[0.75rem] font-medium text-muted">
                {selectedPlatform === 'android' ? 'Min Required' : 'Size'}
              </div>
              <div className="text-base font-semibold text-primary mt-0.5 tabular-nums">
                {selectedPlatform === 'android'
                  ? `v${latestRelease?.min_version || '1.0.0'}`
                  : latestRelease?.file_size
                  ? `${(latestRelease.file_size / (1024 * 1024)).toFixed(1)} MB`
                  : '19.8 MB'}
              </div>
            </div>
            <div className="p-3.5 rounded-control bg-subtle border border-border-default">
              <div className="text-[0.75rem] font-medium text-muted">Release Date</div>
              <div className="text-base font-semibold text-primary mt-0.5 tabular-nums">
                {latestRelease?.created_at
                  ? new Date(latestRelease.created_at).toLocaleDateString()
                  : 'Latest'}
              </div>
            </div>
          </div>

          {/* SHA-256 Checksum Pill (only when present) */}
          {latestRelease?.checksum_sha256 && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-subtle border border-border-default text-[0.8125rem] font-mono text-secondary">
              <span className="truncate">
                <strong className="font-sans text-primary mr-2">SHA-256:</strong>
                {latestRelease.checksum_sha256}
              </span>
              <IconButton
                label="Copy SHA-256 checksum"
                size="sm"
                onClick={() => handleCopy(latestRelease.checksum_sha256, 'hash')}
              >
                {copiedHash ? <CheckIcon /> : <CopyIcon />}
              </IconButton>
            </div>
          )}
        </Card>

        {/* Linux Quick Run / Installation Terminal Guide */}
        {selectedPlatform === 'linux' && (
          <Card className="space-y-4">
            <div className="flex items-center gap-2 text-pill-success-text text-xs font-semibold uppercase tracking-wider">
              <TerminalIcon />
              <span>Linux Terminal Quick Instructions</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded-card bg-subtle border border-border-default space-y-2">
                <div className="text-secondary font-sans font-semibold flex items-center justify-between">
                  <span>Run Universal AppImage:</span>
                  <IconButton
                    label="Copy AppImage command"
                    size="sm"
                    onClick={() => handleCopy('chmod +x MyStorConnector.AppImage && ./MyStorConnector.AppImage', 'appimage_cmd')}
                  >
                    {copiedCmd === 'appimage_cmd' ? <CheckIcon /> : <CopyIcon />}
                  </IconButton>
                </div>
                <pre className="text-pill-success-text bg-surface border border-border-default p-2.5 rounded-control select-all overflow-x-auto m-0">
chmod +x MyStorConnector.AppImage&#10;./MyStorConnector.AppImage
                </pre>
                <p className="text-[11px] font-sans text-muted m-0">
                  Zero install. Works on Ubuntu, Fedora, Arch, openSUSE, RHEL, CentOS.
                </p>
              </div>

              <div className="p-4 rounded-card bg-subtle border border-border-default space-y-2">
                <div className="text-secondary font-sans font-semibold flex items-center justify-between">
                  <span>Debian / Ubuntu Package (.deb):</span>
                  <IconButton
                    label="Copy deb command"
                    size="sm"
                    onClick={() => handleCopy('sudo dpkg -i MyStorConnector.deb || sudo apt-get install -f', 'deb_cmd')}
                  >
                    {copiedCmd === 'deb_cmd' ? <CheckIcon /> : <CopyIcon />}
                  </IconButton>
                </div>
                <pre className="text-pill-success-text bg-surface border border-border-default p-2.5 rounded-control select-all overflow-x-auto m-0">
sudo dpkg -i MyStorConnector.deb&#10;sudo apt-get install -f
                </pre>
                <p className="text-[11px] font-sans text-muted m-0">
                  Adds system launcher icon and background autostart service.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Operating System Compatibility Matrix */}
        <div className="space-y-6">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl font-bold tracking-[-0.01em] text-primary m-0">Operating System Compatibility</h2>
            <p className="text-[0.9375rem] text-muted m-0">Run MyStor Connector across all workstations and storage servers</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card hover className="h-full flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-[0.875rem] bg-accent-soft text-accent-text flex items-center justify-center">
                    <WindowsIcon />
                  </div>
                  <StatusPill variant="success" dot>Available</StatusPill>
                </div>
                <div>
                  <h3 className="font-semibold text-[1.0625rem] text-primary m-0">Windows 10 / 11 Only</h3>
                  <p className="text-[0.875rem] text-secondary mt-1.5 mb-0 leading-relaxed">
                    Supports Windows 10 and Windows 11 (64-bit) only, with system tray integration, auto-updates, and live heartbeat.
                  </p>
                </div>
              </div>
              <a
                href={WINDOWS_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-accent-text hover:underline no-underline"
              >
                Get on Microsoft Store →
              </a>
            </Card>

            <Card hover className="h-full flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-[0.875rem] bg-pill-success-bg text-pill-success-text flex items-center justify-center">
                    <LinuxIcon />
                  </div>
                  <StatusPill variant="success" dot>Available</StatusPill>
                </div>
                <div>
                  <h3 className="font-semibold text-[1.0625rem] text-primary m-0">All Linux Distributions</h3>
                  <p className="text-[0.875rem] text-secondary mt-1.5 mb-0 leading-relaxed">
                    Universal AppImage, .deb, .rpm, systemd daemon, and 1-line curl installer.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlatform('linux')}
                className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-accent-text hover:underline bg-transparent border-none p-0 cursor-pointer text-left"
              >
                View Linux Packages & Instructions →
              </button>
            </Card>

            <Card className="h-full flex flex-col justify-between gap-5 opacity-65">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-[0.875rem] bg-subtle text-secondary flex items-center justify-center border border-border-default">
                    <AppleIcon />
                  </div>
                  <StatusPill variant="neutral">Coming soon</StatusPill>
                </div>
                <div>
                  <h3 className="font-semibold text-[1.0625rem] text-primary m-0">macOS</h3>
                  <p className="text-[0.875rem] text-secondary mt-1.5 mb-0 leading-relaxed">
                    Apple Silicon (M1/M2/M3/M4) and Intel Universal Binary.
                  </p>
                </div>
              </div>
              <span className="text-[0.875rem] text-muted">In internal preview</span>
            </Card>
          </div>
        </div>

        {/* Changelog & Release History */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-primary m-0">Release Notes & History</h2>
              <p className="text-xs text-secondary m-0 mt-0.5">
                Track incremental improvements and multi-OS builds for {selectedPlatform === 'windows' ? 'Windows' : selectedPlatform === 'linux' ? 'Linux' : 'Android'}
              </p>
            </div>
          </div>

          {/* Releases Vertical Timeline */}
          <div className="relative pl-6 border-l-2 border-border-default space-y-5">
            {releases.map((rel, idx) => {
              const isAndroid = selectedPlatform === 'android' || rel.platform === 'android';
              const isLatest = idx === 0 || rel.is_latest || rel.is_active;
              const isExpanded = expandedReleaseId === null ? idx === 0 : expandedReleaseId === rel.id;
              return (
                <div key={rel.id} className="relative">
                  <span
                    className={`absolute -left-[1.9375rem] top-5 w-3.5 h-3.5 rounded-full border-2 border-surface ${
                      isLatest ? 'bg-accent' : 'bg-border-default'
                    }`}
                  />
                  <Card padding="p-5 sm:p-6" className="space-y-3">
                    <button
                      type="button"
                      onClick={() => setExpandedReleaseId(isExpanded ? -1 : rel.id)}
                      className="w-full flex items-center justify-between gap-3 flex-wrap text-left bg-transparent border-none p-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Badge variant={isLatest ? 'info' : 'neutral'} className="font-mono text-[0.8125rem] px-2.5 py-1">
                          v{rel.version}
                        </Badge>
                        {isAndroid ? (
                          <>
                            <StatusPill variant="success">Build #{rel.version_code || 1}</StatusPill>
                            <StatusPill variant={rel.update_type === 'MANDATORY' ? 'danger' : 'info'}>
                              {rel.update_type || 'Flexible'}
                            </StatusPill>
                          </>
                        ) : (
                          <StatusPill variant="neutral">
                            {rel.os_type || 'windows'} · {rel.package_type || ((rel.os_type || '').toLowerCase() === 'linux' ? 'appimage' : 'msix')}
                          </StatusPill>
                        )}
                        {isLatest && <StatusPill variant="success" dot>Latest</StatusPill>}
                        <Badge variant="info">New</Badge>
                        <Badge variant="success">Improved</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-[0.8125rem] text-muted tabular-nums">
                        <span>{new Date(rel.created_at).toLocaleDateString()}</span>
                        <svg
                          className={`w-4 h-4 ui-transition ${isExpanded ? 'rotate-180' : ''}`}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="pt-3 border-t border-border-row space-y-2.5">
                        <p className="text-[0.875rem] text-secondary whitespace-pre-wrap leading-relaxed m-0">
                          {rel.release_notes || (isAndroid ? 'Mobile app updates and performance improvements.' : 'Physical storage encryption at rest, streaming decryption, and automatic partition indexing.')}
                        </p>
                        {(selectedPlatform === 'windows' || (rel.os_type || '').toLowerCase() === 'windows') ? (
                          <div>
                            <a
                              href={WINDOWS_STORE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[0.875rem] font-semibold text-accent-text hover:underline inline-flex items-center gap-1 no-underline"
                            >
                              Get on Microsoft Store →
                            </a>
                          </div>
                        ) : isAndroid ? (
                          <div>
                            <a
                              href={PLAY_STORE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[0.875rem] font-semibold text-accent-text hover:underline inline-flex items-center gap-1 no-underline"
                            >
                              Get on Google Play →
                            </a>
                          </div>
                        ) : rel.download_url ? (
                          <div>
                            <a
                              href={rel.download_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[0.875rem] font-semibold text-accent-text hover:underline inline-flex items-center gap-1 no-underline"
                            >
                              Download →
                            </a>
                          </div>
                        ) : null}
                        {rel.checksum_sha256 && (
                          <div className="text-[0.75rem] font-mono text-muted truncate">
                            SHA-256: {rel.checksum_sha256}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                </div>
              );
            })}
          </div>
        </div>

        {/* FAQ & Troubleshooting */}
        <div className="space-y-4 pt-6 border-t border-border-default">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-primary m-0">Frequently Asked Questions</h2>
            <p className="text-xs text-secondary m-0">Quick answers for desktop connector installation</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="space-y-1.5">
              <h3 className="text-xs font-semibold text-primary m-0">How does Linux AppImage work?</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                AppImage bundles the application and its dependencies into a single runnable file. Simply give it execution permissions (<code className="bg-subtle border border-border-default px-1 py-0.5 rounded">chmod +x</code>) and run it on any Linux distribution without needing root privileges.
              </p>
            </Card>

            <Card className="space-y-1.5">
              <h3 className="text-xs font-semibold text-primary m-0">How is Windows Connector distributed?</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                MyStor Connector for Windows 10 and 11 is distributed as a Microsoft Store-signed MSIX package, giving you verified installation and automatic updates.
              </p>
            </Card>

            <Card className="space-y-1.5">
              <h3 className="text-xs font-semibold text-primary m-0">What partitions can I link?</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                On Windows you can link any drive (e.g. <code className="bg-subtle border border-border-default px-1 py-0.5 rounded">D:\</code>). On Linux, you can link any mount point or directory (e.g. <code className="bg-subtle border border-border-default px-1 py-0.5 rounded">/mnt/storage</code> or <code className="bg-subtle border border-border-default px-1 py-0.5 rounded">~/mystor_data</code>).
              </p>
            </Card>

            <Card className="space-y-1.5">
              <h3 className="text-[0.9375rem] font-semibold text-primary m-0">Are files on my drive readable without MyStor?</h3>
              <p className="text-[0.875rem] text-secondary leading-relaxed m-0">
                No. All file blocks are encrypted using unique AES-256 keys tied to your workspace. Raw physical reads without the workspace token will see only encrypted bytes.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}