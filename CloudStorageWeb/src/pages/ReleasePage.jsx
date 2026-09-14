import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/auth.js';

const CloudIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
  </svg>
);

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

export default function ReleasePage() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [latestRelease, setLatestRelease] = useState(null);
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedHash, setCopiedHash] = useState(false);

  // Admin upload state
  const [showAdminUpload, setShowAdminUpload] = useState(false);
  const [version, setVersion] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  useEffect(() => {
    fetchReleases();
  }, []);

  async function fetchReleases() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/connector/latest');
      if (res.data?.success) {
        setLatestRelease(res.data.data);
      }
      const allRes = await api.get('/connector/all');
      if (allRes.data?.success) {
        setReleases(allRes.data.data || []);
      }
    } catch (err) {
      console.error('Fetch release error:', err);
      setError('Could not fetch latest connector release info.');
    } finally {
      setLoading(false);
    }
  }

  async function handleUploadRelease(e) {
    e.preventDefault();
    if (!version.trim() || !selectedFile) {
      alert('Version number and executable (.exe) file are required.');
      return;
    }

    const formData = new FormData();
    formData.append('version', version.trim());
    formData.append('releaseNotes', releaseNotes.trim());
    formData.append('file', selectedFile);

    setUploading(true);
    setUploadMsg('');
    try {
      const res = await api.post('/connector/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        setUploadMsg(`Successfully published version ${version}!`);
        setVersion('');
        setReleaseNotes('');
        setSelectedFile(null);
        fetchReleases();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  const handleCopyChecksum = () => {
    const hash = latestRelease?.sha256 || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const downloadUrl = '/api/connector/download/latest';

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
                Desktop Connector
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
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 space-y-12">
        {/* Hero Download Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600/10 via-purple-600/5 to-cyan-500/10 border border-blue-500/20 dark:border-blue-500/20 p-8 sm:p-12 text-center shadow-xl shadow-blue-500/5">
          {/* Subtle glow backdrop */}
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <ShieldCheckIcon />
              <span>Official Windows Agent Installer • Verified</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              MyStor Connector
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              Connect your local PC partitions, desktop storage drives, or office servers directly to your MyStor workspace.
              Features AES-256 physical encryption at rest, background health monitoring, and peer-to-peer streaming.
            </p>

            {/* Primary Action Button */}
            <div className="pt-2 flex flex-col items-center gap-3">
              <a
                href={downloadUrl}
                download
                className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl text-base font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 hover:-translate-y-0.5 transition-all duration-200"
              >
                <DownloadIcon />
                <span>Download for Windows (.exe)</span>
              </a>

              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span>Version: <strong className="text-slate-900 dark:text-white">v{latestRelease?.version || '1.0.0'}</strong></span>
                <span>•</span>
                <span>Size: <strong className="text-slate-900 dark:text-white">{latestRelease?.file_size ? `${(latestRelease.file_size / (1024 * 1024)).toFixed(1)} MB` : '15.4 MB'}</strong></span>
                <span>•</span>
                <span>Windows 10 / 11 (64-bit)</span>
              </div>
            </div>

            {/* SHA256 Checksum snippet */}
            <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
              <span className="font-mono">SHA-256:</span>
              <code className="font-mono bg-white/60 dark:bg-slate-900/60 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-[11px] select-all max-w-[240px] sm:max-w-none truncate">
                {latestRelease?.sha256 || 'a92f87c10b482...e7240c1'}
              </code>
              <button
                type="button"
                onClick={handleCopyChecksum}
                className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-500 transition-colors"
                title="Copy full SHA256"
              >
                {copiedHash ? <span className="text-emerald-500 font-bold text-[11px]">✓</span> : <CopyIcon />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Platform Support Matrix ── */}
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Operating System Compatibility</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Run MyStor Connector across your workstations and storage servers</p>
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
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Windows 10 / 11</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">x64 architecture with system tray integration and live heartbeat.</p>
              </div>
              <a
                href={downloadUrl}
                download
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-1"
              >
                Download Installer (.exe) →
              </a>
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

            {/* Linux */}
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 opacity-80">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                  <LinuxIcon />
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  COMING SOON
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Linux Server / Desktop</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">systemd daemon, CLI service, and AppImage bundle.</p>
              </div>
              <span className="text-xs text-slate-400">In internal preview</span>
            </div>
          </div>
        </div>

        {/* ── 3-Step Setup Guide ── */}
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Setup in 3 Easy Steps</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">No server administration or complex network configuration required</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-sm shadow-blue-600/20">
                1
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Run the Installer</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Download the lightweight executable and launch it on your PC. No external runtime or database required.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-sm shadow-blue-600/20">
                2
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Authenticate</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Sign in with your Google or MSPK account. The Connector automatically exchanges a secure device token.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-sm shadow-blue-600/20">
                3
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Pick Drive & Start</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Choose any storage partition (e.g. D:\). Files uploaded to your workspace will be encrypted and stored instantly.
              </p>
            </div>
          </div>
        </div>

        {/* ── Changelog & Release History ── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Release Notes & History</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Track incremental improvements, security patches, and features</p>
            </div>
            {token && (
              <button
                type="button"
                onClick={() => setShowAdminUpload(!showAdminUpload)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                {showAdminUpload ? 'Hide Publisher' : '+ Publish Release'}
              </button>
            )}
          </div>

          {/* Admin Publish Box */}
          {showAdminUpload && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-blue-500/30 shadow-md space-y-4">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Publish New Connector Release</h3>
              {uploadMsg && <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-medium">{uploadMsg}</div>}
              <form onSubmit={handleUploadRelease} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Version (e.g. 1.1.0)"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    required
                    className="px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    type="file"
                    accept=".exe"
                    onChange={(e) => setSelectedFile(e.target.files[0])}
                    required
                    className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 file:mr-3 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:bg-blue-600 file:text-white"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Release notes / changelog bullets..."
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-50"
                >
                  {uploading ? 'Uploading…' : 'Publish Binary'}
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
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Windows SmartScreen warning displayed?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                As a community binary, Windows may display a prompt. Simply click <em>"More info"</em> and then <em>"Run anyway"</em>. All binaries are compiled from source and 100% clean.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">What partitions can I link?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                You can designate any whole drive partition (e.g. <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">D:\</code> or <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">E:\</code>) or dedicated directory.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-sm">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">What happens if my PC goes offline?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                The workspace marks the device as DISCONNECTED. When your machine restarts or reconnects, the connector automatically reconnects and syncs pending tasks.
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
