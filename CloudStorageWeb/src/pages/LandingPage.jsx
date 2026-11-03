import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

// ── Icons ──────────────────────────────────────────────────────────────────
const ServerIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const LockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <path d="m9 12 2 2 4-4"/>
  </svg>
);

const ZapIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);

const SmartphoneIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="20" x="5" y="2" rx="2" ry="2"/>
    <line x1="12" x2="12.01" y1="18" y2="18"/>
  </svg>
);

const ActivityIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" x2="12" y2="3"/>
  </svg>
);

export default function LandingPage() {
  const { token, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [detectedOs, setDetectedOs] = useState('windows');

  useEffect(() => {
    const ua = navigator.userAgent || '';
    const platform = navigator.platform || '';
    if (/linux/i.test(ua) || /linux/i.test(platform)) {
      setDetectedOs('linux');
    } else {
      setDetectedOs('windows');
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#060b18] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white overflow-x-hidden">
      {/* ── Top Navbar ── */}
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
                  Cloud
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">
                Private Distributed Storage
              </div>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">How It Works</a>
            <a href="#architecture" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Architecture</a>
            <Link to="/releases" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Downloads</Link>
          </nav>

          {/* Right Action buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Toggle Theme"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            {token ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
              >
                Go to Dashboard →
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
                >
                  Get Started Free
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero Section ── */}
      <section className="relative pt-16 pb-20 sm:pt-24 sm:pb-28 overflow-hidden">
        {/* Glowing background gradients */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-blue-600/20 to-purple-600/20 blur-3xl rounded-full pointer-events-none -z-10" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shadow-sm animate-pulse">
            <span>✨ Decentralized Private Cloud Storage</span>
            <span>•</span>
            <span className="text-emerald-500 font-bold">100% Data Sovereignty</span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.1]">
            Your Private Cloud.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600">
              Your Hardware.
            </span>
            <br />
            Zero Monthly Bills.
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Turn your spare PC hard drives, partitions, and home servers into a lightning-fast, AES-256 encrypted private cloud.
            Access, stream, and collaborate with your team from any browser or phone without cloud subscription fees.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to={token ? "/dashboard" : "/register"}
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 hover:-translate-y-0.5 transition-all duration-200"
            >
              {token ? "Go to Dashboard →" : "Create Workspace Free →"}
            </Link>

            <a
              href={`/api/connector/download/latest?os=${detectedOs}`}
              download
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 shadow-sm hover:-translate-y-0.5 transition-all duration-200"
            >
              <DownloadIcon />
              <span>Download for {detectedOs === 'linux' ? 'Linux (.AppImage)' : 'Windows (.exe)'}</span>
            </a>

            <Link
              to="/releases"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 py-2 transition-colors"
            >
              <span>All Downloads & Linux Distros</span>
              <span>→</span>
            </Link>
          </div>

          {/* ── Interactive Dashboard Mockup Preview ── */}
          <div className="pt-10 max-w-4xl mx-auto">
            <div className="p-3 sm:p-4 rounded-3xl bg-slate-900/5 dark:bg-white/5 border border-slate-200/80 dark:border-slate-800/80 shadow-2xl backdrop-blur-xl">
              <div className="rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                {/* Mockup browser topbar */}
                <div className="h-10 px-4 bg-slate-100 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">mystor.internal / workspace / primary-storage</span>
                  <span className="text-[10px] font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full">● Online</span>
                </div>

                {/* Mockup Content Grid */}
                <div className="p-6 text-left space-y-5">
                  <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-100 dark:divide-slate-800 pb-4">
                    <div>
                      <h4 className="font-bold text-base text-slate-900 dark:text-white">Primary Production Workspace</h4>
                      <p className="text-xs text-slate-400">Linked to 2 physical Windows PC drives • Total Capacity: 2.5 TB</p>
                    </div>
                    <div className="flex gap-2">
                      <span className="px-3 py-1 rounded-xl text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        AES-256 Active
                      </span>
                    </div>
                  </div>

                  {/* Device Cards Mockup */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <ServerIcon />
                          </div>
                          <div>
                            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">DESKTOP-STORAGE-01</div>
                            <div className="text-[10px] text-slate-400">Drive D:\ (Partition)</div>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">ONLINE</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">81.5 MB used (0.4%)</span>
                          <span className="text-emerald-500 font-semibold">19.9 GB available (99.6%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden p-0.5 border border-slate-300/40 dark:border-slate-700/50">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: '4%' }} />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
                            <ServerIcon />
                          </div>
                          <div>
                            <div className="font-bold text-xs text-slate-900 dark:text-slate-100">HOME-SERVER-NODE</div>
                            <div className="text-[10px] text-slate-400">Drive E:\ (NVMe Backup)</div>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">ONLINE</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-400 font-medium">420 GB used (21%)</span>
                          <span className="text-emerald-500 font-semibold">1.58 TB available (79%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden p-0.5 border border-slate-300/40 dark:border-slate-700/50">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: '21%' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust Metrics Strip ── */}
      <section className="py-12 border-y border-slate-200 dark:border-slate-800/80 bg-white/50 dark:bg-[#0c1322]/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-3xl sm:text-4xl font-black text-blue-600 dark:text-blue-400">100%</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">Data Sovereignty</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black text-purple-600 dark:text-purple-400">256-Bit</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">Physical Rest Encryption</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black text-cyan-600 dark:text-cyan-400">Unlimited</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">Drive Expansion Capacity</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black text-emerald-600 dark:text-emerald-400">$0 / mo</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">No Cloud Storage Fees</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Key Features Grid ── */}
      <section id="features" className="py-20 max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Built for Privacy & Performance</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Why Teams Choose MyStor
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
            Traditional cloud storage locks you into recurring monthly bills. MyStor keeps your data on your own machines with cloud convenience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-blue-500/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ServerIcon />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Decentralized Connectors</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Install the lightweight MyStor Connector on any Windows machine to link entire drives or partitions as private workspace storage.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-purple-500/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <LockIcon />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Physical At-Rest Encryption</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Files written to your disks are transformed into encrypted binary chunks using AES-256-CTR with unique workspace keys.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-emerald-500/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheckIcon />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Granular Access Control</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Role-based workspace permissions, per-folder & per-file ACLs, password-protected share links, and auto-expiring download caps.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-amber-500/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ZapIcon />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">On-The-Fly Streaming</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Stream media, preview PDFs, and inspect code directly in browser or mobile without waiting to download complete multi-gigabyte files.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-cyan-500/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <SmartphoneIcon />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Multi-Device Ecosystem</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Access your storage via web browser, run the native desktop connector in the Windows system tray, or use the mobile app.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:border-rose-500/40 transition-all">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ActivityIcon />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">End-to-End Audit Logs</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Every upload, rename, deletion, permission update, and member invitation is recorded in tamper-evident workspace audit trails.
            </p>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="how-it-works" className="py-20 bg-slate-100/60 dark:bg-slate-900/30 border-y border-slate-200 dark:border-slate-800/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center space-y-2">
            <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Simple 3-Step Setup</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              How MyStor Works
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Get up and running in under two minutes with no complex server configurations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-blue-600/30">
                1
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Create Workspace</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Sign up for free and create your first workspace. Invite team members with custom storage quotas and permission boundaries.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-indigo-600/30">
                2
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Link Local Partitions</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Download the Windows Connector, sign in, and select any whole drive partition (e.g. D:\). It registers automatically as a storage node.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="w-9 h-9 rounded-full bg-purple-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-purple-600/30">
                3
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Store & Stream Anywhere</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Upload and organize files from any browser. Files are encrypted on your PC while streaming seamlessly across all your devices.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Architecture Infographic ── */}
      <section id="architecture" className="py-20 max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Decoupled Control & Data Planes</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Zero-Trust Architecture
          </h2>
        </div>

        <div className="p-8 rounded-3xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold">
                Control Plane (Cloud Catalog)
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Central Metadata & Permissions</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Coordinates user authentication, workspace membership, device heartbeat health, ACL policies, and audit trails.
                Never stores unencrypted physical file contents.
              </p>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">✓ OAuth 2.0 / MSPK secure identity token verification</li>
                <li className="flex items-center gap-2">✓ Sub-second folder and file hierarchy indexing</li>
                <li className="flex items-center gap-2">✓ Real-time task dispatch queue for connected PCs</li>
              </ul>
            </div>

            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold">
                Data Plane (Your Hardware)
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Physical Storage & Encryption</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Your local machine runs the Connector agent. When files are uploaded, chunks are written directly to your designated drive partition with AES-256 encryption.
              </p>
              <ul className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">✓ Physical drive partition isolation (e.g. D:\ partition lock)</li>
                <li className="flex items-center gap-2">✓ Hardware-accelerated AES-256 streaming encryption</li>
                <li className="flex items-center gap-2">✓ Resilient automatic reconnect on network restore</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── Call to Action Banner ── */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="p-8 sm:p-14 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white text-center space-y-6 shadow-xl shadow-blue-500/20">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Take Control of Your Storage?
          </h2>
          <p className="text-sm sm:text-base text-blue-100 max-w-xl mx-auto leading-relaxed">
            Stop paying monthly per-gigabyte cloud subscriptions. Create your first workspace and connect your desktop drives today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/register"
              className="px-8 py-3.5 rounded-2xl text-sm font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-md transition-all"
            >
              Get Started for Free →
            </Link>
            <a
              href={`/api/connector/download/latest?os=${detectedOs}`}
              download
              className="px-8 py-3.5 rounded-2xl text-sm font-bold bg-black/20 hover:bg-black/30 text-white border border-white/20 transition-all inline-flex items-center gap-2"
            >
              <DownloadIcon />
              <span>Download Connector ({detectedOs === 'linux' ? 'Linux' : 'Windows'})</span>
            </a>
            <Link
              to="/releases"
              className="px-6 py-3.5 rounded-2xl text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all"
            >
              All Platforms & Distros →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1322] py-10 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4 text-center sm:text-left sm:flex sm:items-center sm:justify-between sm:space-y-0">
          <div className="space-y-1">
            <div className="font-bold text-sm text-slate-900 dark:text-white">MyStor Cloud</div>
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
          </div>

          <div className="flex flex-wrap justify-center sm:justify-end gap-6 text-xs">
            <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Home</Link>
            <Link to="/releases" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Downloads</Link>
            <Link to="/support" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Support & Feedback</Link>
            <Link to="/login" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
