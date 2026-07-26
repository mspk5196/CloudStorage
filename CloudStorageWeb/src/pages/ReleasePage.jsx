import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/auth.js';

const CloudIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const UploadIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

export default function ReleasePage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [latestRelease, setLatestRelease] = useState(null);
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-main)',
      color: 'var(--text-primary)',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* ── Navbar Header ── */}
      <header style={{
        padding: '16px 32px',
        borderBottom: '1px solid var(--border-default)',
        background: 'var(--bg-card)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'
          }}>
            <CloudIcon />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.125rem', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 6 }}>
              MSPK Cloud Storage
            </div>
            <a
              href="https://mspkapps.in"
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: '0.75rem', color: '#8b5cf6', textDecoration: 'none', fontWeight: 600 }}
            >
              Developed by MSPK Apps™ (mspkapps.in)
            </a>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <a
            href="https://mspkapps.in"
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline"
            style={{ padding: '8px 16px', fontSize: '0.875rem', textDecoration: 'none' }}
          >
            Visit MSPK Apps™
          </a>
          {token ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="btn btn-primary"
              style={{ width: 'auto', padding: '8px 20px', fontSize: '0.875rem' }}
            >
              Go to Dashboard →
            </button>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="btn btn-primary"
              style={{ width: 'auto', padding: '8px 20px', fontSize: '0.875rem' }}
            >
              Sign In / Login →
            </button>
          )}
        </div>
      </header>

      {/* ── Main Hero & Downloads Content ── */}
      <main style={{ flex: 1, maxWidth: 960, width: '100%', margin: '0 auto', padding: '48px 24px' }}>
        
        {/* Banner Card */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(139,92,246,0.12))',
          border: '1px solid rgba(139,92,246,0.25)',
          borderRadius: 24,
          padding: '40px 36px',
          textAlign: 'center',
          marginBottom: 40,
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.3)'
        }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 14px', borderRadius: 30, background: 'rgba(139,92,246,0.2)',
            color: '#a78bfa', fontSize: '0.8125rem', fontWeight: 600, marginBottom: 16
          }}>
            <ShieldCheckIcon /> Verified Windows Agent Executable
          </div>

          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 12, letterSpacing: '-0.03em' }}>
            MSPK Storage Connector
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: 620, margin: '0 auto 28px', lineHeight: 1.6 }}>
            Connect any local Windows machine or server to your MSPK Cloud Storage workspace.
            Encrypts files directly at rest on physical drives with end-to-end access control.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <a
              href="http://localhost:5000/api/connector/download/latest"
              download
              className="btn btn-primary"
              style={{
                width: 'auto', padding: '14px 32px', fontSize: '1rem',
                gap: 10, borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(59,130,246,0.5)',
                textDecoration: 'none'
              }}
            >
              <DownloadIcon /> Download Connector for Windows (.exe)
            </a>

            {latestRelease && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                Latest Version: <strong>v{latestRelease.version}</strong> • Release Size: {(latestRelease.file_size / (1024 * 1024)).toFixed(2)} MB
              </span>
            )}
          </div>
        </div>

        {/* Latest Release Details Card */}
        {latestRelease && (
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 16,
            padding: 24,
            marginBottom: 32
          }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Version {latestRelease.version} Release Notes</span>
              <span style={{ fontSize: '0.75rem', background: '#10b98120', color: '#10b981', padding: '3px 8px', borderRadius: 6, fontWeight: 600 }}>LATEST</span>
            </h3>
            <p style={{ fontSize: '0.925rem', color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {latestRelease.release_notes || 'Initial stable release with AES-256-CTR physical storage encryption at rest, on-the-fly streaming decryption, and instant direct local uploads.'}
            </p>
          </div>
        )}

        {/* ── Version History ── */}
        {releases.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 16 }}>Release History</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {releases.map(rel => (
                <div
                  key={rel.id}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 12,
                    padding: '14px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      v{rel.version}
                      {rel.is_latest && <span style={{ fontSize: '0.6875rem', background: '#3b82f620', color: '#3b82f6', padding: '2px 6px', borderRadius: 4 }}>LATEST</span>}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {rel.release_notes || 'No notes provided'}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(rel.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* ── Footer ── */}
      <footer style={{
        padding: '24px 32px',
        borderTop: '1px solid var(--border-default)',
        background: 'var(--bg-card)',
        textAlign: 'center',
        fontSize: '0.8125rem',
        color: 'var(--text-secondary)'
      }}>
        <div>
          © 2026 MSPK Cloud Storage. A product of{' '}
          <a
            href="https://mspkapps.in"
            target="_blank"
            rel="noreferrer"
            style={{ color: '#8b5cf6', textDecoration: 'none', fontWeight: 600 }}
          >
            MSPK Apps™ (mspkapps.in)
          </a>
        </div>
      </footer>
    </div>
  );
}
