import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Card, Button, StatusPill, ProgressBar, ThemeToggle } from '../components/ui/index.js';

// ── Icons (1.5px stroke) ───────────────────────────────────────────────────
const ServerIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="8" x="2" y="2" rx="2" ry="2"/>
    <rect width="20" height="8" x="2" y="14" rx="2" ry="2"/>
    <line x1="6" x2="6.01" y1="6" y2="6"/>
    <line x1="6" x2="6.01" y1="18" y2="18"/>
  </svg>
);

const LockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <path d="m9 12 2 2 4-4"/>
  </svg>
);

const ZapIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);

const SmartphoneIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="20" x="5" y="2" rx="2" ry="2"/>
    <line x1="12" x2="12.01" y1="18" y2="18"/>
  </svg>
);

const ActivityIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" x2="12" y1="15" y2="3"/>
  </svg>
);

export default function LandingPage() {
  const { token } = useAuth();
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
    <div className="min-h-screen text-primary flex flex-col font-sans overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-topbar backdrop-blur-md border-b border-border-topbar">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 no-underline">
            <img
              src="/logo.png"
              alt="MyStor Logo"
              className="w-9 h-9 rounded-control object-contain"
            />
            <div>
              <div className="font-semibold text-[16px] tracking-tight text-primary flex items-center gap-2">
                MyStor
                <StatusPill variant="info" className="text-[11px] px-2.5 py-0.5">Cloud</StatusPill>
              </div>
              <div className="text-[12px] text-muted leading-none mt-0.5">
                Private Distributed Storage
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[14.5px] font-medium text-secondary">
            <a href="#features" className="hover:text-accent-text ui-transition no-underline text-inherit">Features</a>
            <a href="#how-it-works" className="hover:text-accent-text ui-transition no-underline text-inherit">How It Works</a>
            <a href="#architecture" className="hover:text-accent-text ui-transition no-underline text-inherit">Architecture</a>
            <Link to="/releases" className="hover:text-accent-text ui-transition no-underline text-inherit">Downloads</Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            {token ? (
              <Button size="md" onClick={() => navigate('/dashboard')}>
                Go to Dashboard →
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex"
                >
                  Sign In
                </Button>
                <Button size="md" onClick={() => navigate('/register')}>
                  Get Started Free
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-24 sm:py-28 overflow-hidden">
        {/* Soft Hero Glow */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[520px] -z-10 opacity-55 dark:opacity-30 blur-3xl"
          style={{
            background:
              'radial-gradient(closest-side, var(--accent-soft), transparent 75%)',
          }}
        />
        <div className="max-w-[1100px] mx-auto px-6 sm:px-8 text-center">
          <div className="mb-7">
            <StatusPill variant="info" className="px-4 py-1.5 text-[13px]">
              <span>✨ Decentralized Private Cloud Storage</span>
              <span>•</span>
              <span className="font-semibold">100% Data Sovereignty</span>
            </StatusPill>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-[60px] font-bold tracking-[-0.02em] text-primary leading-[1.1] mt-0 mb-6">
            Your Private Cloud.{' '}
            <span className="text-accent-text">
              Your Hardware.
            </span>
            <br />
            Zero Monthly Bills.
          </h1>

          <p className="text-lg sm:text-xl text-muted max-w-[680px] mx-auto leading-relaxed mt-0 mb-12">
            Turn your spare PC hard drives, partitions, and home servers into a lightning-fast, AES-256 encrypted private cloud.
            Access, stream, and collaborate with your team from any browser or phone without cloud subscription fees.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to={token ? '/dashboard' : '/register'} className="no-underline">
              <Button size="xl">
                {token ? 'Go to Dashboard →' : 'Create Workspace Free →'}
              </Button>
            </Link>

            <a href={`/api/connector/download/latest?os=${detectedOs}`} download className="no-underline">
              <Button variant="secondary" size="xl">
                <DownloadIcon />
                <span>Download for {detectedOs === 'linux' ? 'Linux (.AppImage)' : 'Windows (.exe)'}</span>
              </Button>
            </a>

            <Link
              to="/releases"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-secondary hover:text-accent-text py-2 px-3 ui-transition no-underline"
            >
              <span>All Downloads & Linux Distros</span>
              <span>→</span>
            </Link>
          </div>

          {/* Interactive Dashboard Mockup Preview */}
          <div className="pt-16 max-w-4xl mx-auto">
            <Card padding="none" className="overflow-hidden">
              <div className="h-10 px-4 bg-subtle border-b border-border-default flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-danger" />
                  <span className="w-2.5 h-2.5 rounded-full bg-warning" />
                  <span className="w-2.5 h-2.5 rounded-full bg-success" />
                </div>
                <span className="text-[11px] font-mono text-muted">mystor.internal / workspace / primary-storage</span>
                <StatusPill variant="success" dot>Online</StatusPill>
              </div>

              <div className="p-6 text-left space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-4 border-b border-border-row pb-4">
                  <div>
                    <h4 className="font-semibold text-base text-primary m-0">Primary Production Workspace</h4>
                    <p className="text-xs text-muted m-0 mt-1">Linked to 2 physical Windows PC drives • Total Capacity: 2.5 TB</p>
                  </div>
                  <StatusPill variant="info">AES-256 Active</StatusPill>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-card bg-subtle border border-border-default space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-control bg-accent-soft text-accent-text flex items-center justify-center">
                          <ServerIcon />
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-primary">DESKTOP-STORAGE-01</div>
                          <div className="text-[10px] text-muted">Drive D:\ (Partition)</div>
                        </div>
                      </div>
                      <StatusPill variant="success">ONLINE</StatusPill>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-secondary font-medium">81.5 MB used (0.4%)</span>
                        <span className="text-pill-success-text font-semibold">19.9 GB available (99.6%)</span>
                      </div>
                      <ProgressBar value={4} />
                    </div>
                  </div>

                  <div className="p-4 rounded-card bg-subtle border border-border-default space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-control bg-accent-soft text-accent-text flex items-center justify-center">
                          <ServerIcon />
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-primary">HOME-SERVER-NODE</div>
                          <div className="text-[10px] text-muted">Drive E:\ (NVMe Backup)</div>
                        </div>
                      </div>
                      <StatusPill variant="success">ONLINE</StatusPill>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-secondary font-medium">420 GB used (21%)</span>
                        <span className="text-pill-success-text font-semibold">1.58 TB available (79%)</span>
                      </div>
                      <ProgressBar value={21} />
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Trust Metrics Strip */}
      <section className="py-12 border-y border-border-default bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-3xl sm:text-4xl font-bold text-accent-text">100%</div>
              <div className="text-xs text-secondary mt-1 font-semibold">Data Sovereignty</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-bold text-accent-text">256-Bit</div>
              <div className="text-xs text-secondary mt-1 font-semibold">Physical Rest Encryption</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-bold text-accent-text">Unlimited</div>
              <div className="text-xs text-secondary mt-1 font-semibold">Drive Expansion Capacity</div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-bold text-pill-success-text">$0 / mo</div>
              <div className="text-xs text-secondary mt-1 font-semibold">No Cloud Storage Fees</div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features Grid */}
      <section id="features" className="py-24 sm:py-28 max-w-[1100px] mx-auto px-6 sm:px-8 space-y-14">
        <div className="text-center space-y-3">
          <div className="text-xs font-semibold text-accent-text uppercase tracking-widest">Built for Privacy & Performance</div>
          <h2 className="text-3xl sm:text-4xl font-bold text-primary tracking-[-0.01em] m-0">
            Why Teams Choose MyStor
          </h2>
          <p className="text-[16px] text-muted max-w-2xl mx-auto">
            Traditional cloud storage locks you into recurring monthly bills. MyStor keeps your data on your own machines with cloud convenience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: <ServerIcon />, title: 'Decentralized Connectors', desc: 'Install the lightweight MyStor Connector on any Windows machine to link entire drives or partitions as private workspace storage.' },
            { icon: <LockIcon />, title: 'Physical At-Rest Encryption', desc: 'Files written to your disks are transformed into encrypted binary chunks using AES-256-CTR with unique workspace keys.' },
            { icon: <ShieldCheckIcon />, title: 'Granular Access Control', desc: 'Role-based workspace permissions, per-folder & per-file ACLs, password-protected share links, and auto-expiring download caps.' },
            { icon: <ZapIcon />, title: 'On-The-Fly Streaming', desc: 'Stream media, preview PDFs, and inspect code directly in browser or mobile without waiting to download complete multi-gigabyte files.' },
            { icon: <SmartphoneIcon />, title: 'Multi-Device Ecosystem', desc: 'Access your storage via web browser, run the native desktop connector in the Windows system tray, or use the mobile app.' },
            { icon: <ActivityIcon />, title: 'End-to-End Audit Logs', desc: 'Every upload, rename, deletion, permission update, and member invitation is recorded in tamper-evident workspace audit trails.' },
          ].map((feat, idx) => (
            <Card key={idx} hover className="space-y-4">
              <div className="w-12 h-12 rounded-[14px] bg-accent-soft text-accent-text flex items-center justify-center">
                {feat.icon}
              </div>
              <h3 className="font-semibold text-[17px] text-primary m-0">{feat.title}</h3>
              <p className="text-[14.5px] text-secondary leading-relaxed m-0">{feat.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 sm:py-28 bg-subtle border-y border-border-default">
        <div className="max-w-[1100px] mx-auto px-6 sm:px-8 space-y-14">
          <div className="text-center space-y-3">
            <div className="text-xs font-semibold text-accent-text uppercase tracking-widest">Simple 3-Step Setup</div>
            <h2 className="text-3xl sm:text-4xl font-bold text-primary tracking-[-0.01em] m-0">
              How MyStor Works
            </h2>
            <p className="text-[16px] text-muted max-w-2xl mx-auto">
              Get up and running in under two minutes with no complex server configurations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { num: '1', title: 'Create Workspace', desc: 'Sign up for free and create your first workspace. Invite team members with custom storage quotas and permission boundaries.' },
              { num: '2', title: 'Link Local Partitions', desc: 'Download the Windows Connector, sign in, and select any whole drive partition (e.g. D:\\). It registers automatically as a storage node.' },
              { num: '3', title: 'Store & Stream Anywhere', desc: 'Upload and organize files from any browser. Files are encrypted on your PC while streaming seamlessly across all your devices.' },
            ].map(step => (
              <Card key={step.num} hover className="space-y-4">
                <div className="w-11 h-11 rounded-[14px] ui-btn-primary text-white font-bold text-[16px] flex items-center justify-center">
                  {step.num}
                </div>
                <h3 className="font-semibold text-[17px] text-primary m-0">{step.title}</h3>
                <p className="text-[14.5px] text-secondary leading-relaxed m-0">{step.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture Infographic */}
      <section id="architecture" className="py-24 sm:py-28 max-w-[1100px] mx-auto px-6 sm:px-8 space-y-12">
        <div className="text-center space-y-2">
          <div className="text-xs font-semibold text-accent-text uppercase tracking-widest">Decoupled Control & Data Planes</div>
          <h2 className="text-3xl sm:text-4xl font-semibold text-primary tracking-tight m-0">
            Zero-Trust Architecture
          </h2>
        </div>

        <Card className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <StatusPill variant="info">Control Plane (Cloud Catalog)</StatusPill>
              <h3 className="text-lg font-semibold text-primary m-0">Central Metadata & Permissions</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                Coordinates user authentication, workspace membership, device heartbeat health, ACL policies, and audit trails.
                Never stores unencrypted physical file contents.
              </p>
              <ul className="text-xs space-y-2 text-primary list-none p-0 m-0">
                <li className="flex items-center gap-2">✓ OAuth 2.0 / MSPK secure identity token verification</li>
                <li className="flex items-center gap-2">✓ Sub-second folder and file hierarchy indexing</li>
                <li className="flex items-center gap-2">✓ Real-time task dispatch queue for connected PCs</li>
              </ul>
            </div>

            <div className="space-y-4">
              <StatusPill variant="neutral">Data Plane (Your Hardware)</StatusPill>
              <h3 className="text-lg font-semibold text-primary m-0">Physical Storage & Encryption</h3>
              <p className="text-xs text-secondary leading-relaxed m-0">
                Your local machine runs the Connector agent. When files are uploaded, chunks are written directly to your designated drive partition with AES-256 encryption.
              </p>
              <ul className="text-xs space-y-2 text-primary list-none p-0 m-0">
                <li className="flex items-center gap-2">✓ Physical drive partition isolation (e.g. D:\ partition lock)</li>
                <li className="flex items-center gap-2">✓ Hardware-accelerated AES-256 streaming encryption</li>
                <li className="flex items-center gap-2">✓ Resilient automatic reconnect on network restore</li>
              </ul>
            </div>
          </div>
        </Card>
      </section>

      {/* Call to Action Banner */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 w-full">
        <Card className="p-8 sm:p-12 text-center space-y-6 bg-accent-soft border-border-focus">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary m-0">
            Ready to Take Control of Your Storage?
          </h2>
          <p className="text-sm sm:text-base text-secondary max-w-xl mx-auto leading-relaxed">
            Stop paying monthly per-gigabyte cloud subscriptions. Create your first workspace and connect your desktop drives today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/register" className="no-underline">
              <Button size="lg">Get Started for Free →</Button>
            </Link>
            <a href={`/api/connector/download/latest?os=${detectedOs}`} download className="no-underline">
              <Button variant="secondary" size="lg">
                <DownloadIcon />
                <span>Download Connector ({detectedOs === 'linux' ? 'Linux' : 'Windows'})</span>
              </Button>
            </a>
            <Link to="/releases" className="no-underline">
              <Button variant="ghost" size="lg">All Platforms & Distros →</Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-default bg-surface py-10 text-xs text-secondary">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4 text-center sm:text-left sm:flex sm:items-center sm:justify-between sm:space-y-0">
          <div className="space-y-1">
            <div className="font-semibold text-sm text-primary">MyStor Cloud</div>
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
          </div>

          <div className="flex flex-wrap justify-center sm:justify-end gap-6 text-xs">
            <Link to="/" className="hover:text-accent-text ui-transition no-underline text-inherit">Home</Link>
            <Link to="/releases" className="hover:text-accent-text ui-transition no-underline text-inherit">Downloads</Link>
            <Link to="/support" className="hover:text-accent-text ui-transition no-underline text-inherit">Support & Feedback</Link>
            <Link to="/login" className="hover:text-accent-text ui-transition no-underline text-inherit">Sign In</Link>
            <Link to="/register" className="hover:text-accent-text ui-transition no-underline text-inherit">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
