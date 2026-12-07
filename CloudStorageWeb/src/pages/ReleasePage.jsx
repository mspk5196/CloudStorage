import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/auth.js';
import {
  Card,
  Button,
  IconButton,
  Input,
  Select,
  Textarea,
  FormField,
  SegmentedToggle,
  StatusPill,
  ThemeToggle,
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
  const navigate = useNavigate();
  const { token, user } = useAuth();

  // Platform selection state
  const [detectedOs, setDetectedOs] = useState('windows');
  const [selectedPlatform, setSelectedPlatform] = useState('windows'); // 'windows' | 'linux' | 'android'
  const [linuxPackageTab, setLinuxPackageTab] = useState('appimage'); // 'appimage' | 'deb' | 'rpm' | 'script'

  const [latestRelease, setLatestRelease] = useState(null);
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState('');

  // Admin upload state
  const [showAdminUpload, setShowAdminUpload] = useState(false);
  const [version, setVersion] = useState('');
  const [versionCode, setVersionCode] = useState(1);
  const [updateType, setUpdateType] = useState('FLEXIBLE'); // 'FLEXIBLE' | 'MANDATORY'
  const [minVersion, setMinVersion] = useState('1.0.0');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [osType, setOsType] = useState('windows'); // 'windows' | 'linux' | 'android'
  const [packageType, setPackageType] = useState('exe');
  const [architecture, setArchitecture] = useState('amd64');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [installInstructions, setInstallInstructions] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  // Auto-detect client operating system
  useEffect(() => {
    const ua = navigator.userAgent || '';
    const platform = navigator.platform || '';
    if (/android/i.test(ua)) {
      setDetectedOs('android');
      setSelectedPlatform('android');
    } else if (/linux/i.test(ua) || /linux/i.test(platform)) {
      setDetectedOs('linux');
      setSelectedPlatform('linux');
    } else {
      setDetectedOs('windows');
      setSelectedPlatform('windows');
    }
  }, []);

  useEffect(() => {
    fetchReleases(selectedPlatform);
  }, [selectedPlatform]);

  async function fetchReleases(platform = 'windows') {
    setLoading(true);
    try {
      if (platform === 'android') {
        const res = await api.get('/app-version/latest?platform=android');
        if (res.data?.success) {
          setLatestRelease(res.data.data);
        } else {
          setLatestRelease(null);
        }
        const allRes = await api.get('/app-version/all?platform=android');
        if (allRes.data?.success) {
          setReleases(allRes.data.data || []);
        } else {
          setReleases([]);
        }
      } else {
        const res = await api.get(`/connector/latest?os=${platform}`);
        if (res.data?.success) {
          setLatestRelease(res.data.data);
        }
        const allRes = await api.get(`/connector/all?os=${platform}`);
        if (allRes.data?.success) {
          setReleases(allRes.data.data || []);
        }
      }
    } catch (err) {
      console.error('Fetch release error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleUploadRelease(e) {
    e.preventDefault();
    if (!version.trim()) {
      alert('Version number is required.');
      return;
    }

    setUploading(true);
    setUploadMsg('');
    try {
      if (osType === 'android') {
        const formData = new FormData();
        formData.append('platform', 'android');
        formData.append('version', version.trim());
        formData.append('versionCode', versionCode);
        formData.append('updateType', updateType);
        formData.append('minVersion', minVersion.trim());
        formData.append('releaseNotes', releaseNotes.trim());
        formData.append('downloadUrl', downloadUrl.trim());
        if (selectedFile) {
          formData.append('file', selectedFile);
        }

        const res = await api.post('/app-version/publish', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (res.data?.success) {
          setUploadMsg(`Successfully published Android v${version} (${updateType} update policy)!`);
          setVersion('');
          setReleaseNotes('');
          setDownloadUrl('');
          setSelectedFile(null);
          fetchReleases(selectedPlatform);
        }
      } else {
        if (!selectedFile) {
          alert('Build file is required for connector releases.');
          setUploading(false);
          return;
        }
        const formData = new FormData();
        formData.append('version', version.trim());
        formData.append('osType', osType);
        formData.append('packageType', packageType);
        formData.append('architecture', architecture);
        formData.append('releaseNotes', releaseNotes.trim());
        formData.append('installInstructions', installInstructions.trim());
        formData.append('file', selectedFile);

        const res = await api.post('/connector/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (res.data?.success) {
          setUploadMsg(`Successfully published version ${version} for ${osType} (${packageType})!`);
          setVersion('');
          setReleaseNotes('');
          setInstallInstructions('');
          setSelectedFile(null);
          fetchReleases(selectedPlatform);
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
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

  const getDownloadUrl = (os, pkg) => {
    return `/api/connector/download/latest?os=${os}${pkg ? `&pkg=${pkg}` : ''}`;
  };

  const currentDownloadUrl = getDownloadUrl(
    selectedPlatform,
    selectedPlatform === 'linux' ? linuxPackageTab : 'exe'
  );

  return (
    <div className="min-h-screen bg-app text-primary flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-topbar border-b border-border-topbar">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 no-underline">
            <img
              src="/logo.png"
              alt="MyStor Logo"
              className="w-9 h-9 rounded-control object-contain"
            />
            <div>
              <div className="font-semibold text-base tracking-tight text-primary flex items-center gap-2">
                MyStor
                <StatusPill variant="info" className="text-[10px]">Releases</StatusPill>
              </div>
              <div className="text-[11px] text-secondary">
                Desktop Connector • Windows & Linux
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link to="/" className="no-underline">
              <Button variant="ghost" size="sm">Home</Button>
            </Link>
            {token ? (
              <Button size="sm" onClick={() => navigate('/dashboard')}>
                Go to Dashboard →
              </Button>
            ) : (
              <Button size="sm" onClick={() => navigate('/login')}>
                Sign In →
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* OS Platform Switcher Tabs */}
        <Card padding="sm" className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
            <Button
              type="button"
              size="sm"
              variant={selectedPlatform === 'windows' ? 'primary' : 'ghost'}
              onClick={() => setSelectedPlatform('windows')}
              className="flex-1 sm:flex-none"
            >
              <WindowsIcon />
              <span>Windows Build</span>
              {detectedOs === 'windows' && (
                <StatusPill variant="neutral" className="text-[10px]">Detected</StatusPill>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant={selectedPlatform === 'linux' ? 'primary' : 'ghost'}
              onClick={() => setSelectedPlatform('linux')}
              className="flex-1 sm:flex-none"
            >
              <LinuxIcon />
              <span>Linux (All Distros)</span>
              {detectedOs === 'linux' && (
                <StatusPill variant="neutral" className="text-[10px]">Detected</StatusPill>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant={selectedPlatform === 'android' ? 'primary' : 'ghost'}
              onClick={() => setSelectedPlatform('android')}
              className="flex-1 sm:flex-none"
            >
              <AndroidIcon />
              <span>Android Mobile App</span>
              {detectedOs === 'android' && (
                <StatusPill variant="neutral" className="text-[10px]">Detected</StatusPill>
              )}
            </Button>
          </div>

          <div className="text-[11px] text-secondary font-medium px-2 text-center sm:text-right">
            <span>Universal Compatibility • Automatic In-App Updates</span>
          </div>
        </Card>

        {/* Hero Download Card */}
        <Card className="p-8 sm:p-12 text-center bg-accent-soft border-border-focus">
          <div className="max-w-2xl mx-auto space-y-6">
            <StatusPill variant="success" className="px-3.5 py-1.5 text-xs">
              <ShieldCheckIcon />
              <span>
                {selectedPlatform === 'windows'
                  ? 'Official Windows Agent Installer • Verified SHA-256'
                  : selectedPlatform === 'linux'
                  ? 'Universal Linux Binary • Compatible with all Distributions'
                  : latestRelease?.update_type === 'MANDATORY'
                  ? 'Android App • Mandatory Security Update Enforced'
                  : 'Android App • Official Build (Flexible Update Policy)'}
              </span>
            </StatusPill>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-primary m-0">
              {selectedPlatform === 'windows'
                ? 'MyStor Connector for Windows'
                : selectedPlatform === 'linux'
                ? 'MyStor Connector for Linux'
                : 'MyStor Mobile App for Android'}
            </h1>

            <p className="text-sm sm:text-base text-secondary leading-relaxed m-0">
              {selectedPlatform === 'windows'
                ? 'Connect local hard drives, desktop partitions, or Windows workstations directly to your private cloud with hardware-accelerated AES-256 physical encryption.'
                : selectedPlatform === 'linux'
                ? 'Universal package for Ubuntu, Debian, Fedora, Arch, RHEL, CentOS, openSUSE, Mint, and Manjaro. Runs standalone or as a system service.'
                : 'Access and synchronize your workspaces, browse encrypted nodes, copy and move multi-level nested folders, and view downloads directly on your Android phone or tablet.'}
            </p>

            {selectedPlatform === 'linux' && (
              <div className="flex justify-center pt-1">
                <SegmentedToggle
                  value={linuxPackageTab}
                  onChange={setLinuxPackageTab}
                  options={[
                    { value: 'appimage', label: 'Universal .AppImage' },
                    { value: 'deb', label: 'Debian / Ubuntu (.deb)' },
                    { value: 'rpm', label: 'Fedora / RHEL (.rpm)' },
                    { value: 'script', label: 'Terminal 1-Liner (curl)' },
                  ]}
                />
              </div>
            )}

            <div className="pt-2 flex flex-col items-center gap-3">
              {selectedPlatform === 'linux' && linuxPackageTab === 'script' ? (
                <div className="w-full max-w-lg p-3 bg-surface text-primary rounded-card border border-border-default text-left font-mono text-xs flex items-center justify-between gap-3">
                  <span className="truncate select-all">
                    curl -fsSL {window.location.origin}/api/connector/install.sh | bash
                  </span>
                  <IconButton
                    label="Copy command"
                    size="sm"
                    onClick={() => handleCopy(`curl -fsSL ${window.location.origin}/api/connector/install.sh | bash`, 'curl')}
                  >
                    {copiedCmd === 'curl' ? <CheckIcon /> : <CopyIcon />}
                  </IconButton>
                </div>
              ) : selectedPlatform === 'android' ? (
                <a
                  href={latestRelease?.download_url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline"
                >
                  <Button size="lg">
                    <DownloadIcon />
                    <span>Download Android APK (v{latestRelease?.version || '1.0.0'})</span>
                  </Button>
                </a>
              ) : (
                <a href={currentDownloadUrl} download className="no-underline">
                  <Button size="lg">
                    <DownloadIcon />
                    <span>
                      {selectedPlatform === 'windows'
                        ? 'Download for Windows (.exe)'
                        : `Download for Linux (.${linuxPackageTab === 'appimage' ? 'AppImage' : linuxPackageTab})`}
                    </span>
                  </Button>
                </a>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-secondary font-medium">
                <span>Version: <strong className="text-primary">v{latestRelease?.version || '1.0.0'}</strong></span>
                <span>•</span>
                {selectedPlatform === 'android' ? (
                  <>
                    <span>
                      Policy:{' '}
                      <strong className={latestRelease?.update_type === 'MANDATORY' ? 'text-pill-danger-text font-semibold' : 'text-pill-success-text font-semibold'}>
                        {latestRelease?.update_type || 'FLEXIBLE'} UPDATE
                      </strong>
                    </span>
                    <span>•</span>
                    <span>Min Required: <strong className="text-primary">v{latestRelease?.min_version || '1.0.0'}</strong></span>
                  </>
                ) : (
                  <>
                    <span>Arch: <strong className="text-primary">x86_64 / amd64</strong></span>
                    <span>•</span>
                    <span>Size: <strong className="text-primary">{latestRelease?.file_size ? `${(latestRelease.file_size / (1024 * 1024)).toFixed(1)} MB` : '19.8 MB'}</strong></span>
                  </>
                )}
              </div>
            </div>

            {latestRelease?.checksum_sha256 && (
              <div className="pt-2 flex items-center justify-center gap-2 text-xs text-muted">
                <span className="font-mono">SHA-256:</span>
                <code className="font-mono bg-surface px-2 py-1 rounded-control border border-border-default text-[11px] select-all max-w-[240px] sm:max-w-none truncate text-primary">
                  {latestRelease.checksum_sha256}
                </code>
                <IconButton
                  label="Copy full SHA256"
                  size="sm"
                  onClick={() => handleCopy(latestRelease.checksum_sha256, 'hash')}
                >
                  {copiedHash ? <CheckIcon /> : <CopyIcon />}
                </IconButton>
              </div>
            )}
          </div>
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
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-primary m-0">Operating System Compatibility</h2>
            <p className="text-xs text-secondary m-0">Run MyStor Connector across all workstations and storage servers</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card hoverable className="space-y-3 border-border-focus">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-control bg-accent-soft text-accent-text flex items-center justify-center">
                  <WindowsIcon />
                </div>
                <StatusPill variant="success">AVAILABLE NOW</StatusPill>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-primary m-0">Windows 10 / 11 / Server</h3>
                <p className="text-xs text-secondary mt-1 mb-0">x64 architecture with system tray integration, auto-updates, and live heartbeat.</p>
              </div>
              <a
                href={getDownloadUrl('windows', 'exe')}
                download
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:underline pt-1 no-underline"
              >
                Download Windows Installer (.exe) →
              </a>
            </Card>

            <Card hoverable className="space-y-3 border-success">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-control bg-pill-success-bg text-pill-success-text flex items-center justify-center">
                  <LinuxIcon />
                </div>
                <StatusPill variant="success">AVAILABLE NOW</StatusPill>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-primary m-0">All Linux Distributions</h3>
                <p className="text-xs text-secondary mt-1 mb-0">
                  Universal AppImage, .deb, .rpm, systemd daemon, and 1-line curl installer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlatform('linux')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-pill-success-text hover:underline pt-1 bg-transparent border-none p-0 cursor-pointer"
              >
                View Linux Packages & Instructions →
              </button>
            </Card>

            <Card className="space-y-3 opacity-80">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-control bg-subtle text-secondary flex items-center justify-center border border-border-default">
                  <AppleIcon />
                </div>
                <StatusPill variant="neutral">COMING SOON</StatusPill>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-primary m-0">macOS</h3>
                <p className="text-xs text-secondary mt-1 mb-0">Apple Silicon (M1/M2/M3/M4) and Intel Universal Binary.</p>
              </div>
              <span className="text-xs text-muted block">In internal preview</span>
            </Card>
          </div>
        </div>

        {/* Changelog & Release History */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-primary m-0">Release Notes & History</h2>
              <p className="text-xs text-secondary m-0 mt-0.5">
                Track incremental improvements and multi-OS builds for {selectedPlatform === 'windows' ? 'Windows' : 'Linux'}
              </p>
            </div>
            {token && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAdminUpload(!showAdminUpload)}
              >
                {showAdminUpload ? 'Hide Publisher' : '+ Upload Release Build'}
              </Button>
            )}
          </div>

          {showAdminUpload && (
            <Card className="border-border-focus space-y-4">
              <h3 className="font-semibold text-sm text-primary m-0">Upload New Connector Release</h3>
              {uploadMsg && (
                <div className="p-3 rounded-control bg-pill-success-bg border border-success text-pill-success-text text-xs font-medium">
                  {uploadMsg}
                </div>
              )}
              <form onSubmit={handleUploadRelease} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <FormField label="Version Name">
                    <Input
                      type="text"
                      placeholder="e.g. 1.1.0"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      required
                    />
                  </FormField>
                  <FormField label="Platform">
                    <Select
                      value={osType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOsType(val);
                        if (val === 'android') {
                          setPackageType('apk');
                        } else {
                          setPackageType(val === 'windows' ? 'exe' : 'appimage');
                        }
                      }}
                    >
                      <option value="windows">Windows Desktop Connector</option>
                      <option value="linux">Linux Desktop Connector</option>
                      <option value="android">Android Mobile App (Version Control)</option>
                    </Select>
                  </FormField>

                  {osType === 'android' ? (
                    <>
                      <FormField label="Version Code">
                        <Input
                          type="number"
                          min="1"
                          placeholder="e.g. 2"
                          value={versionCode}
                          onChange={(e) => setVersionCode(e.target.value)}
                          required
                        />
                      </FormField>
                      <FormField label="Update Policy">
                        <Select
                          value={updateType}
                          onChange={(e) => setUpdateType(e.target.value)}
                        >
                          <option value="FLEXIBLE">Flexible Update (Optional - User can skip)</option>
                          <option value="MANDATORY">Mandatory Update (Enforced - Block app)</option>
                        </Select>
                      </FormField>
                    </>
                  ) : (
                    <>
                      <FormField label="Package Format">
                        <Select value={packageType} onChange={(e) => setPackageType(e.target.value)}>
                          {osType === 'windows' ? (
                            <option value="exe">Executable Installer (.exe)</option>
                          ) : (
                            <>
                              <option value="appimage">Universal AppImage (.AppImage)</option>
                              <option value="deb">Debian / Ubuntu (.deb)</option>
                              <option value="rpm">Fedora / RHEL (.rpm)</option>
                              <option value="tar.gz">Standalone Tarball (.tar.gz)</option>
                            </>
                          )}
                        </Select>
                      </FormField>
                      <FormField label="Architecture">
                        <Select value={architecture} onChange={(e) => setArchitecture(e.target.value)}>
                          <option value="amd64">amd64 / x86_64</option>
                          <option value="arm64">arm64 / aarch64</option>
                        </Select>
                      </FormField>
                    </>
                  )}
                </div>

                {osType === 'android' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Minimum Supported Version">
                      <Input
                        type="text"
                        placeholder="e.g. 1.0.0"
                        value={minVersion}
                        onChange={(e) => setMinVersion(e.target.value)}
                      />
                    </FormField>
                    <FormField label="Download / Store URL">
                      <Input
                        type="text"
                        placeholder="e.g. https://play.google.com/... or APK URL"
                        value={downloadUrl}
                        onChange={(e) => setDownloadUrl(e.target.value)}
                      />
                    </FormField>
                  </div>
                )}

                <FormField label={osType === 'android' ? 'APK Build File (Optional if URL provided)' : 'Release Binary File'}>
                  <input
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    required={osType !== 'android' && !downloadUrl}
                    className="w-full px-3 py-1.5 rounded-control text-xs bg-input border border-border-default text-primary file:mr-3 file:py-1 file:px-2.5 file:rounded-control file:border-0 file:text-xs file:bg-accent file:text-white file:cursor-pointer"
                  />
                </FormField>

                <FormField label="Release Notes / Changelog">
                  <Textarea
                    rows={2}
                    placeholder="Changelog bullets, new features, bug fixes..."
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                  />
                </FormField>

                <Button type="submit" loading={uploading}>
                  {uploading
                    ? 'Publishing Release…'
                    : osType === 'android'
                    ? `Publish Android v${version || ''} (${updateType} Update)`
                    : 'Publish Multi-Platform Release'}
                </Button>
              </form>
            </Card>
          )}

          {/* Releases list */}
          <div className="space-y-3">
            {releases.map((rel) => {
              const isAndroid = selectedPlatform === 'android' || rel.platform === 'android';
              return (
                <Card key={rel.id} hoverable className="space-y-2">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-primary font-mono">v{rel.version}</span>
                      {isAndroid ? (
                        <>
                          <StatusPill variant="success">Build #{rel.version_code || 1}</StatusPill>
                          <StatusPill variant={rel.update_type === 'MANDATORY' ? 'danger' : 'success'}>
                            {rel.update_type || 'FLEXIBLE'} UPDATE
                          </StatusPill>
                          {rel.min_version && (
                            <span className="text-[11px] font-medium text-muted">
                              (Min: v{rel.min_version})
                            </span>
                          )}
                        </>
                      ) : (
                        <StatusPill variant="info">
                          {rel.os_type || 'windows'} • {rel.package_type || 'exe'}
                        </StatusPill>
                      )}
                      {(rel.is_latest || rel.is_active) && (
                        <StatusPill variant="success">LATEST ACTIVE</StatusPill>
                      )}
                    </div>
                    <span className="text-xs text-muted">
                      {new Date(rel.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-secondary whitespace-pre-wrap leading-relaxed m-0">
                    {rel.release_notes || (isAndroid ? 'Mobile app updates and performance improvements.' : 'Physical storage encryption at rest, streaming decryption, and automatic partition indexing.')}
                  </p>
                  {rel.download_url && (
                    <div className="pt-1">
                      <a
                        href={rel.download_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-accent-text hover:underline inline-flex items-center gap-1 no-underline"
                      >
                        Download / Store Link →
                      </a>
                    </div>
                  )}
                  {rel.checksum_sha256 && (
                    <div className="text-[10px] font-mono text-muted truncate">
                      SHA-256: {rel.checksum_sha256}
                    </div>
                  )}
                </Card>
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
              <h3 className="text-xs font-semibold text-primary m-0">Windows SmartScreen warning displayed?</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                As a community binary, Windows may display a prompt. Simply click <em>"More info"</em> and then <em>"Run anyway"</em>. All binaries are compiled from source and 100% clean.
              </p>
            </Card>

            <Card className="space-y-1.5">
              <h3 className="text-xs font-semibold text-primary m-0">What partitions can I link?</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                On Windows you can link any drive (e.g. <code className="bg-subtle border border-border-default px-1 py-0.5 rounded">D:\</code>). On Linux, you can link any mount point or directory (e.g. <code className="bg-subtle border border-border-default px-1 py-0.5 rounded">/mnt/storage</code> or <code className="bg-subtle border border-border-default px-1 py-0.5 rounded">~/mystor_data</code>).
              </p>
            </Card>

            <Card className="space-y-1.5">
              <h3 className="text-xs font-semibold text-primary m-0">Are files on my drive readable without MyStor?</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                No. All file blocks are encrypted using unique AES-256 keys tied to your workspace. Raw physical reads without the workspace token will see only encrypted bytes.
              </p>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-default bg-surface py-8 text-center text-xs text-secondary">
        <div className="max-w-6xl mx-auto px-4 space-y-2">
          <div>
            © 2026 MyStor. Developed by{' '}
            <a
              href="https://mspkapps.in"
              target="_blank"
              rel="noreferrer"
              className="text-accent-text font-semibold hover:underline no-underline"
            >
              MSPK Apps™ (mspkapps.in)
            </a>
          </div>
          <div className="flex items-center justify-center gap-4 text-muted text-[11px]">
            <Link to="/" className="hover:text-accent-text no-underline text-inherit">Home</Link>
            <span>•</span>
            <Link to="/releases" className="hover:text-accent-text no-underline text-inherit">Downloads</Link>
            <span>•</span>
            <Link to="/support" className="hover:text-accent-text no-underline text-inherit">Support & Feedback</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}