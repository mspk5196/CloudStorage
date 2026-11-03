import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/auth.js';

const DownloadIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const CopyIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="13" height="13" x="9" y="9" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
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
  const [selectedPlatform, setSelectedPlatform] = useState('windows'); // 'windows' | 'linux'
  const [linuxPackageTab, setLinuxPackageTab] = useState('appimage'); // 'appimage' | 'deb' | 'rpm' | 'script'

  const [latestRelease, setLatestRelease] = useState(null);
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState('');

  // Admin upload state
  const [showAdminUpload, setShowAdminUpload] = useState(false);
  const [version, setVersion] = useState('');
  const [osType, setOsType] = useState('windows');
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
    if (/linux/i.test(ua) || /linux/i.test(platform)) {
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
      const res = await api.get(`/connector/latest?os=${platform}`);
      if (res.data?.success) {
        setLatestRelease(res.data.data);
      }
      const allRes = await api.get(`/connector/all?os=${platform}`);
      if (allRes.data?.success) {
        setReleases(allRes.data.data || []);
      }
    } catch (err) {
      console.error('Fetch release error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleUploadRelease(e) {
    e.preventDefault();
    if (!version.trim() || !selectedFile) {
      alert('Version number and build file are required.');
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

    setUploading(true);
    setUploadMsg('');
    try {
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#060b18] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-[#0c1322]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 no-underline">
            <img
              src="/logo.png"
              alt="MyStor Logo"
              className="w-9 h-9 rounded-xl object-contain shadow-sm"
            />
            <div>
              <div className="font-bold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                MyStor
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  Releases
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Desktop Connector • Windows & Linux
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors"
            >
              Home
            </Link>
            {token ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
              >
                Go to Dashboard →
              </button>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
              >
                Sign In →
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content Container ── */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10">
        
        {/* OS Platform Switcher Tabs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2 bg-slate-200/60 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setSelectedPlatform('windows')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                selectedPlatform === 'windows'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <WindowsIcon />
              <span>Windows Build</span>
              {detectedOs === 'windows' && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-white uppercase tracking-wider font-semibold">
                  Detected
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSelectedPlatform('linux')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                selectedPlatform === 'linux'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <LinuxIcon />
              <span>Linux (All Distros)</span>
              {detectedOs === 'linux' && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-white uppercase tracking-wider font-semibold">
                  Detected
                </span>
              )}
            </button>
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium px-3 text-center sm:text-right">
            <span>Universal Compatibility • Automatic In-App Updates</span>
          </div>
        </div>

        {/* Hero Download Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600/10 via-purple-600/5 to-cyan-500/10 border border-blue-500/20 dark:border-blue-500/20 p-8 sm:p-12 text-center shadow-xl shadow-blue-500/5">
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <ShieldCheckIcon />
              <span>
                {selectedPlatform === 'windows'
                  ? 'Official Windows Agent Installer • Verified SHA-256'
                  : 'Universal Linux Binary • Compatible with all Distributions'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              MyStor Connector for {selectedPlatform === 'windows' ? 'Windows' : 'Linux'}
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedPlatform === 'windows'
                ? 'Connect local hard drives, desktop partitions, or Windows workstations directly to your private cloud with hardware-accelerated AES-256 physical encryption.'
                : 'Universal package for Ubuntu, Debian, Fedora, Arch, RHEL, CentOS, openSUSE, Mint, and Manjaro. Runs standalone or as a system service.'}
            </p>

            {/* Linux Package Format Switcher */}
            {selectedPlatform === 'linux' && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setLinuxPackageTab('appimage')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    linuxPackageTab === 'appimage'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Universal .AppImage (All Distros)
                </button>
                <button
                  type="button"
                  onClick={() => setLinuxPackageTab('deb')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    linuxPackageTab === 'deb'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Debian / Ubuntu (.deb)
                </button>
                <button
                  type="button"
                  onClick={() => setLinuxPackageTab('rpm')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    linuxPackageTab === 'rpm'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Fedora / RHEL (.rpm)
                </button>
                <button
                  type="button"
                  onClick={() => setLinuxPackageTab('script')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    linuxPackageTab === 'script'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Terminal 1-Liner (curl)
                </button>
              </div>
            )}

            {/* Primary Action Button */}
            <div className="pt-2 flex flex-col items-center gap-3">
              {selectedPlatform === 'linux' && linuxPackageTab === 'script' ? (
                <div className="w-full max-w-lg p-3 bg-slate-950 text-slate-200 rounded-2xl border border-slate-800 text-left font-mono text-xs flex items-center justify-between gap-3 shadow-inner">
                  <span className="truncate select-all">
                    curl -fsSL {window.location.origin}/api/connector/install.sh | bash
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(`curl -fsSL ${window.location.origin}/api/connector/install.sh | bash`, 'curl')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors shrink-0"
                    title="Copy command"
                  >
                    {copiedCmd === 'curl' ? <CheckIcon /> : <CopyIcon />}
                  </button>
                </div>
              ) : (
                <a
                  href={currentDownloadUrl}
                  download
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl text-base font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <DownloadIcon />
                  <span>
                    {selectedPlatform === 'windows'
                      ? 'Download for Windows (.exe)'
                      : `Download for Linux (.${linuxPackageTab === 'appimage' ? 'AppImage' : linuxPackageTab})`}
                  </span>
                </a>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span>Version: <strong className="text-slate-900 dark:text-white">v{latestRelease?.version || '1.0.0'}</strong></span>
                <span>•</span>
                <span>Arch: <strong className="text-slate-900 dark:text-white">x86_64 / amd64</strong></span>
                <span>•</span>
                <span>Size: <strong className="text-slate-900 dark:text-white">{latestRelease?.file_size ? `${(latestRelease.file_size / (1024 * 1024)).toFixed(1)} MB` : '19.8 MB'}</strong></span>
              </div>
            </div>

            {/* SHA-256 Checksum snippet */}
            {latestRelease?.checksum_sha256 && (
              <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
                <span className="font-mono">SHA-256:</span>
                <code className="font-mono bg-white/60 dark:bg-slate-900/60 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-[11px] select-all max-w-[240px] sm:max-w-none truncate">
                  {latestRelease.checksum_sha256}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(latestRelease.checksum_sha256, 'hash')}
                  className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-500 transition-colors"
                  title="Copy full SHA256"
                >
                  {copiedHash ? <CheckIcon /> : <CopyIcon />}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Linux Quick Run / Installation Terminal Guide */}
        {selectedPlatform === 'linux' && (
          <div className="p-6 rounded-3xl bg-slate-900 text-slate-100 border border-slate-800 shadow-lg space-y-4">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <TerminalIcon />
              <span>Linux Terminal Quick Instructions</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                <div className="text-slate-400 font-sans font-bold flex items-center justify-between">
                  <span>Run Universal AppImage:</span>
                  <button
                    type="button"
                    onClick={() => handleCopy("chmod +x MyStorConnector.AppImage && ./MyStorConnector.AppImage", "appimage_cmd")}
                    className="text-slate-400 hover:text-white"
                  >
                    {copiedCmd === 'appimage_cmd' ? <CheckIcon /> : <CopyIcon />}
                  </button>
                </div>
                <pre className="text-emerald-400 bg-black/40 p-2.5 rounded-lg select-all overflow-x-auto">
chmod +x MyStorConnector.AppImage&#10;./MyStorConnector.AppImage
                </pre>
                <p className="text-[11px] font-sans text-slate-500">
                  Zero install. Works on Ubuntu, Fedora, Arch, openSUSE, RHEL, CentOS.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                <div className="text-slate-400 font-sans font-bold flex items-center justify-between">
                  <span>Debian / Ubuntu Package (.deb):</span>
                  <button
                    type="button"
                    onClick={() => handleCopy("sudo dpkg -i MyStorConnector.deb || sudo apt-get install -f", "deb_cmd")}
                    className="text-slate-400 hover:text-white"
                  >
                    {copiedCmd === 'deb_cmd' ? <CheckIcon /> : <CopyIcon />}
                  </button>
                </div>
                <pre className="text-emerald-400 bg-black/40 p-2.5 rounded-lg select-all overflow-x-auto">
sudo dpkg -i MyStorConnector.deb&#10;sudo apt-get install -f
                </pre>
                <p className="text-[11px] font-sans text-slate-500">
                  Adds system launcher icon and background autostart service.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Operating System Compatibility Matrix ── */}
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Operating System Compatibility</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Run MyStor Connector across all workstations and storage servers</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Windows */}
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-blue-500/30 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <WindowsIcon />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  AVAILABLE NOW
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Windows 10 / 11 / Server</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">x64 architecture with system tray integration, auto-updates, and live heartbeat.</p>
              </div>
              <a
                href={getDownloadUrl('windows', 'exe')}
                download
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-1"
              >
                Download Windows Installer (.exe) →
              </a>
            </div>

            {/* Linux */}
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-emerald-500/30 shadow-sm space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <LinuxIcon />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  AVAILABLE NOW
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">All Linux Distributions</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Universal AppImage, .deb, .rpm, systemd daemon, and 1-line curl installer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlatform('linux')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline pt-1"
              >
                View Linux Packages & Instructions →
              </button>
            </div>

            {/* macOS */}
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 opacity-80">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                  <AppleIcon />
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  COMING SOON
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">macOS</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Apple Silicon (M1/M2/M3/M4) and Intel Universal Binary.</p>
              </div>
              <span className="text-xs text-slate-400">In internal preview</span>
            </div>
          </div>
        </div>

        {/* ── Changelog & Release History ── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Release Notes & History</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track incremental improvements and multi-OS builds for {selectedPlatform === 'windows' ? 'Windows' : 'Linux'}
              </p>
            </div>
            {token && (
              <button
                type="button"
                onClick={() => setShowAdminUpload(!showAdminUpload)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {showAdminUpload ? 'Hide Publisher' : '+ Upload Release Build'}
              </button>
            )}
          </div>

          {/* Admin Publish Box */}
          {showAdminUpload && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-blue-500/30 shadow-md space-y-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Upload New Connector Release</h3>
              {uploadMsg && <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-medium">{uploadMsg}</div>}
              <form onSubmit={handleUploadRelease} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Version</label>
                    <input
                      type="text"
                      placeholder="e.g. 1.1.0"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Platform OS</label>
                    <select
                      value={osType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOsType(val);
                        setPackageType(val === 'windows' ? 'exe' : 'appimage');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      <option value="windows">Windows</option>
                      <option value="linux">Linux (All Distros)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Package Format</label>
                    <select
                      value={packageType}
                      onChange={(e) => setPackageType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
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
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Architecture</label>
                    <select
                      value={architecture}
                      onChange={(e) => setArchitecture(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      <option value="amd64">amd64 / x86_64</option>
                      <option value="arm64">arm64 / aarch64</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Release Binary File</label>
                  <input
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    required
                    className="w-full px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 file:mr-3 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:bg-blue-600 file:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Release Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Changelog bullets, improvements..."
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-50"
                >
                  {uploading ? 'Publishing Release…' : 'Publish Multi-Platform Release'}
                </button>
              </form>
            </div>
          )}

          {/* Releases list */}
          <div className="space-y-3">
            {releases.map((rel) => (
              <div
                key={rel.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white font-mono">v{rel.version}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      {rel.os_type || 'windows'} • {rel.package_type || 'exe'}
                    </span>
                    {rel.is_latest && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        LATEST STABLE
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(rel.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {rel.release_notes || 'Physical storage encryption at rest, streaming decryption, and automatic partition indexing.'}
                </p>
                {rel.checksum_sha256 && (
                  <div className="text-[10px] font-mono text-slate-400 truncate">
                    SHA-256: {rel.checksum_sha256}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── FAQ & Troubleshooting ── */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Frequently Asked Questions</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Quick answers for desktop connector installation</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">How does Linux AppImage work?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                AppImage bundles the application and its dependencies into a single runnable file. Simply give it execution permissions (<code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">chmod +x</code>) and run it on any Linux distribution without needing root privileges.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Windows SmartScreen warning displayed?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                As a community binary, Windows may display a prompt. Simply click <em>"More info"</em> and then <em>"Run anyway"</em>. All binaries are compiled from source and 100% clean.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">What partitions can I link?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                On Windows you can link any drive (e.g. <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">D:\</code>). On Linux, you can link any mount point or directory (e.g. <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">/mnt/storage</code> or <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">~/mystor_data</code>).
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Are files on my drive readable without MyStor?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No. All file blocks are encrypted using unique AES-256 keys tied to your workspace. Raw physical reads without the workspace token will see only encrypted bytes.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1322] py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-6xl mx-auto px-4 space-y-2">
          <div>
            © 2026 MyStor. Developed by{' '}
            <a
              href="https://mspkapps.in"
              target="_blank"
              rel="noreferrer"
              className="text-purple-600 dark:text-purple-400 font-semibold hover:underline"
            >
              MSPK Apps™ (mspkapps.in)
            </a>
          </div>
          <div className="flex items-center justify-center gap-4 text-slate-400 text-[11px]">
            <Link to="/" className="hover:underline">Home</Link>
            <span>•</span>
            <Link to="/releases" className="hover:underline">Downloads</Link>
            <span>•</span>
            <Link to="/support" className="hover:underline">Support & Feedback</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}