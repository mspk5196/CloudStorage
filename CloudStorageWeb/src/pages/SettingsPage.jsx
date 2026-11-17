import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { userApi, mfaApi } from '../api/auth.js';
import AppLayout from '../components/layout/AppLayout.jsx';

// ── Icons ──────────────────────────────────────────────────────────────────
const KeyIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21 2-2 2m-1.5 1.5L14 9a5 5 0 1 0-2 2l3.5-3.5.5.5 2-2-1-1 2-2Z"/>
    <circle cx="7" cy="17" r="3"/>
  </svg>
);
const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
    <path d="M3 3v5h5"/>
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
    <path d="M16 21h5v-5"/>
  </svg>
);
const XIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

// ── Icons ──────────────────────────────────────────────────────────────────
const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
  </svg>
);
const MailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="16" x="2" y="4" rx="2"/>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
);
const LockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);
const AtIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/>
    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const AlertIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="12"/>
    <line x1="12" x2="12.01" y1="16" y2="16"/>
  </svg>
);
const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);
const InfoIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="8.01"/>
    <line x1="12" x2="12" y1="12" y2="16"/>
  </svg>
);

// ── Section Card ───────────────────────────────────────────────────────────
function SettingsSection({ title, description, icon, children }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-card)',
      borderRadius: 16,
      marginBottom: 24,
      overflow: 'hidden',
      backdropFilter: 'blur(12px)',
    }}>
      {/* Section header */}
      <div style={{
        padding: '20px 28px',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: 'var(--accent-blue-subtle)',
          border: '1px solid rgba(59,130,246,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--accent-blue)', flexShrink: 0,
        }}>
          {icon}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--text-primary)' }}>{title}</div>
          {description && <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{description}</div>}
        </div>
      </div>
      {/* Body */}
      <div style={{ padding: '24px 28px' }}>
        {children}
      </div>
    </div>
  );
}

// ── Field Row ──────────────────────────────────────────────────────────────
function FieldRow({ label, children }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 16, alignItems: 'start', marginBottom: 20 }}>
      <label style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', paddingTop: 12 }}>
        {label}
      </label>
      <div>{children}</div>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { user, setUser, token } = useAuth();
  const navigate = useNavigate();

  const userExtra = typeof user?.extra === 'string'
    ? (() => { try { return JSON.parse(user.extra); } catch { return {}; } })()
    : (user?.extra || {});
  const initialSecEmail = userExtra.secondary_mail || userExtra.secondary_email || '';
  const initialSecVerified = userExtra.secondary_mail_verified === true || userExtra.secondary_email_verified === true;

  // Profile form state
  const [profile, setProfile] = useState({
    name:           user?.name     || '',
    username:       user?.username || '',
    secondaryEmail: initialSecEmail,
  });
  const [initialProfile, setInitialProfile] = useState({
    name:           user?.name     || '',
    username:       user?.username || '',
    secondaryEmail: initialSecEmail,
  });
  const [isSecondaryVerified, setIsSecondaryVerified] = useState(initialSecVerified);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg]         = useState(null); // { type: 'success'|'error', text }

  // Password section state
  const [pwdLoading, setPwdLoading]         = useState(false);
  const [pwdMsg, setPwdMsg]                 = useState(null);

  // ── MFA Section State ──
  const [mfaStatus, setMfaStatus]           = useState({ enabled: false, backupCodesCount: 0 });
  const [mfaMsg, setMfaMsg]                 = useState(null);

  // MFA Setup Modal
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [setupData, setSetupData]           = useState(null);
  const [setupCode, setSetupCode]           = useState('');
  const [setupStep, setSetupStep]           = useState('qr'); // 'qr' | 'codes'
  const [newBackupCodes, setNewBackupCodes] = useState([]);
  const [setupLoading, setSetupLoading]     = useState(false);
  const [setupError, setSetupError]         = useState('');

  // MFA Regenerate Modal
  const [regenModalOpen, setRegenModalOpen] = useState(false);
  const [regenCode, setRegenCode]           = useState('');
  const [regenStep, setRegenStep]           = useState('input'); // 'input' | 'codes'
  const [regenBackupCodes, setRegenBackupCodes] = useState([]);
  const [regenLoading, setRegenLoading]     = useState(false);
  const [regenError, setRegenError]         = useState('');

  // MFA Disable Modal
  const [disableModalOpen, setDisableModalOpen] = useState(false);
  const [disableCode, setDisableCode]       = useState('');
  const [disableLoading, setDisableLoading] = useState(false);
  const [disableError, setDisableError]     = useState('');

  const [copiedCodes, setCopiedCodes]       = useState(false);

  const loadMfaStatus = async () => {
    try {
      const res = await mfaApi.getStatus();
      const d = res.data?.data || res.data;
      if (d) {
        setMfaStatus({
          enabled: d.mfa_enabled === true,
          backupCodesCount: d.backup_codes_count ?? (d.has_backup_codes ? 8 : 0),
        });
      }
    } catch (err) {
      console.error('Failed to load MFA status:', err);
    }
  };

  // Load fresh profile on mount
  useEffect(() => {
    loadMfaStatus();
    const params = new URLSearchParams(window.location.search);
    const isVerifiedRedirect = params.get('secondary_verified') === 'true';
    const verifiedEmail = params.get('email');

    if (isVerifiedRedirect) {
      setProfileMsg({ type: 'success', text: 'Secondary email verified successfully!' });
      setIsSecondaryVerified(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    const loadProfile = async () => {
      try {
        if (isVerifiedRedirect) {
          // Explicitly persist verified flag to backend
          await userApi.updateProfile({
            extra: {
              secondary_mail_verified: true,
              secondary_email_token: null,
              ...(verifiedEmail ? { secondary_mail: verifiedEmail } : {})
            }
          }).catch(() => {});
        }

        const res = await userApi.getProfile();
        const data = res.data?.data ?? res.data;
        if (data) {
          const loadedName = data.name || '';
          const loadedUsername = data.username || '';
          const extra = typeof data.extra === 'string'
            ? (() => { try { return JSON.parse(data.extra); } catch { return {}; } })()
            : (data.extra || {});
          const loadedSecEmail = extra.secondary_mail || extra.secondary_email || '';
          const loadedSecVerified = isVerifiedRedirect
            ? true
            : (extra.secondary_mail_verified === true || extra.secondary_email_verified === true);

          setProfile({
            name:           loadedName,
            username:       loadedUsername,
            secondaryEmail: loadedSecEmail,
          });
          setInitialProfile({
            name:           loadedName,
            username:       loadedUsername,
            secondaryEmail: loadedSecEmail,
          });
          setIsSecondaryVerified(loadedSecVerified);
          const mergedUser = { ...data, extra };
          setUser(prev => ({ ...prev, ...mergedUser }));
          try {
            const stored = JSON.parse(localStorage.getItem('mspk_user') || '{}');
            localStorage.setItem('mspk_user', JSON.stringify({ ...stored, ...mergedUser }));
          } catch { /* ok */ }
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      }
    };

    loadProfile();
  }, []);

  // ── Save profile (name + username + secondary email) ───────────────────
  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg(null);

    const updates = {};
    const currentName = profile.name.trim();
    const currentUsername = profile.username.trim();
    const currentSecondaryEmail = profile.secondaryEmail.trim();

    if (currentName !== (initialProfile.name || '')) {
      updates.name = currentName;
    }
    if (currentUsername !== (initialProfile.username || '')) {
      updates.username = currentUsername;
    }
    if (currentSecondaryEmail !== (initialProfile.secondaryEmail || '')) {
      updates.secondary_mail = currentSecondaryEmail;
    }

    if (!Object.keys(updates).length) {
      setProfileMsg({ type: 'info', text: 'No changes to save.' });
      setProfileLoading(false);
      return;
    }

    try {
      const res = await userApi.updateProfile(updates);
      const updated = res.data?.data?.user ?? res.data?.data ?? updates;
      const extra = typeof updated.extra === 'string'
        ? (() => { try { return JSON.parse(updated.extra); } catch { return {}; } })()
        : (updated.extra || {});
      
      const newSecEmail = extra.secondary_mail !== undefined
        ? (extra.secondary_mail || '')
        : (extra.secondary_email !== undefined ? (extra.secondary_email || '') : currentSecondaryEmail);
      const newSecVerified = extra.secondary_mail_verified === true || extra.secondary_email_verified === true;

      const mergedUser = { ...updated, extra };
      setUser(prev => ({ ...prev, ...mergedUser }));

      setInitialProfile({
        name: updated.name || currentName,
        username: updated.username || currentUsername,
        secondaryEmail: newSecEmail,
      });
      setProfile({
        name: updated.name || currentName,
        username: updated.username || currentUsername,
        secondaryEmail: newSecEmail,
      });
      setIsSecondaryVerified(newSecVerified);

      try {
        const stored = JSON.parse(localStorage.getItem('mspk_user') || '{}');
        localStorage.setItem('mspk_user', JSON.stringify({ ...stored, ...mergedUser }));
      } catch { /* ok */ }

      if (updates.secondary_mail && !newSecVerified) {
        setProfileMsg({ type: 'success', text: 'Profile updated. A verification link has been sent to your new secondary email.' });
      } else {
        setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
      }
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.message || 'Update failed. Please try again.' });
    } finally {
      setProfileLoading(false);
    }
  };

  // ── Request password change email ───────────────────────────────────────
  const handleChangePassword = async () => {
    const email = user?.email;
    if (!email) {
      setPwdMsg({ type: 'error', text: 'Could not determine your email address.' });
      return;
    }
    setPwdLoading(true);
    setPwdMsg(null);
    try {
      await userApi.changePassword(email);
      setPwdMsg({ type: 'success', text: `Password change link sent to ${email}. Check your inbox.` });
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.response?.data?.message || 'Failed to send reset link.' });
    } finally {
      setPwdLoading(false);
    }
  };

  // ── MFA Handlers ────────────────────────────────────────────────────────
  const handleStartMfaSetup = async () => {
    setSetupModalOpen(true);
    setSetupLoading(true);
    setSetupError('');
    setSetupStep('qr');
    setSetupCode('');
    setSetupData(null);
    try {
      const res = await mfaApi.setup();
      const d = res.data?.data || res.data;
      setSetupData(d);
    } catch (err) {
      setSetupError(err.response?.data?.message || err.message || 'Failed to start MFA setup.');
    } finally {
      setSetupLoading(false);
    }
  };

  const handleConfirmMfaSetup = async (e) => {
    e.preventDefault();
    if (!setupCode.trim()) {
      setSetupError('Please enter the 6-digit code.');
      return;
    }
    setSetupLoading(true);
    setSetupError('');
    try {
      const res = await mfaApi.confirm(setupCode.trim());
      const codes = res.data?.data?.backup_codes ?? res.data?.backup_codes ?? [];
      setNewBackupCodes(codes);
      setSetupStep('codes');
      setMfaStatus({ enabled: true, backupCodesCount: codes.length });
      setMfaMsg({ type: 'success', text: 'Two-Factor Authentication is now enabled!' });
    } catch (err) {
      setSetupError(err.response?.data?.message || err.message || 'Invalid verification code.');
    } finally {
      setSetupLoading(false);
    }
  };

  const handleStartRegenCodes = () => {
    setRegenModalOpen(true);
    setRegenLoading(false);
    setRegenError('');
    setRegenStep('input');
    setRegenCode('');
    setRegenBackupCodes([]);
  };

  const handleConfirmRegenCodes = async (e) => {
    e.preventDefault();
    if (!regenCode.trim()) {
      setRegenError('Please enter your 6-digit code.');
      return;
    }
    setRegenLoading(true);
    setRegenError('');
    try {
      const res = await mfaApi.regenerateBackupCodes(regenCode.trim());
      const codes = res.data?.data?.backup_codes ?? res.data?.backup_codes ?? [];
      setRegenBackupCodes(codes);
      setRegenStep('codes');
      setMfaStatus(prev => ({ ...prev, backupCodesCount: codes.length }));
      setMfaMsg({ type: 'success', text: 'Backup recovery codes successfully regenerated.' });
    } catch (err) {
      setRegenError(err.response?.data?.message || err.message || 'Failed to regenerate backup codes.');
    } finally {
      setRegenLoading(false);
    }
  };

  const handleStartDisableMfa = () => {
    setDisableModalOpen(true);
    setDisableLoading(false);
    setDisableError('');
    setDisableCode('');
  };

  const handleConfirmDisableMfa = async (e) => {
    e.preventDefault();
    if (!disableCode.trim()) {
      setDisableError('Please enter your authentication or backup code.');
      return;
    }
    setDisableLoading(true);
    setDisableError('');
    try {
      await mfaApi.disable(disableCode.trim());
      setDisableModalOpen(false);
      setMfaStatus({ enabled: false, backupCodesCount: 0 });
      setMfaMsg({ type: 'success', text: 'Two-Factor Authentication has been disabled.' });
    } catch (err) {
      setDisableError(err.response?.data?.message || err.message || 'Failed to disable MFA. Incorrect code.');
    } finally {
      setDisableLoading(false);
    }
  };

  const copyCodesToClipboard = (codes) => {
    if (!codes || !codes.length) return;
    navigator.clipboard.writeText(codes.join('\n'));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2500);
  };

  // ── Alert helper ────────────────────────────────────────────────────────
  const Alert = ({ msg }) => {
    if (!msg) return null;
    const styles = {
      success: { bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.25)', color: '#6EE7B7' },
      error:   { bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.25)', color: '#FCA5A5' },
      info:    { bg: 'rgba(59,130,246,0.1)',  border: 'rgba(59,130,246,0.25)', color: '#93C5FD' },
    };
    const s = styles[msg.type] || styles.info;
    const Icon = msg.type === 'success' ? CheckIcon : msg.type === 'error' ? AlertIcon : InfoIcon;
    return (
      <div style={{
        display: 'flex', alignItems: 'flex-start', gap: 10,
        padding: '10px 14px', borderRadius: 8, marginBottom: 16,
        background: s.bg, border: `1px solid ${s.border}`, color: s.color,
        fontSize: '0.875rem',
      }}>
        <span style={{ flexShrink: 0, marginTop: 1 }}><Icon /></span>
        <span>{msg.text}</span>
      </div>
    );
  };

  return (
    <AppLayout
      active="/settings"
      title="Account Settings"
      subtitle="Manage your MyStor profile, recovery email, and security credentials"
      maxWidth={1000}
    >

        {/* ── Profile Picture placeholder ─────────────────────────────── */}
        <SettingsSection title="Profile" description="Your public identity on MyStor" icon={<UserIcon />}>
          {/* Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28 }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'var(--gradient-brand)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.5rem', fontWeight: 800, color: 'white',
            }}>
              {profile.name ? profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                            : (user?.email?.[0]?.toUpperCase() || 'U')}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 2 }}>
                {profile.name || user?.email}
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                @{profile.username || '—'}
              </div>
            </div>
          </div>

          <Alert msg={profileMsg} />

          <form onSubmit={handleProfileSave}>
            <FieldRow label="Full name">
              <div className="input-wrapper">
                <span className="input-icon"><UserIcon /></span>
                <input
                  id="settings-name"
                  className="form-input"
                  type="text"
                  placeholder="Your full name"
                  value={profile.name}
                  onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                  disabled={profileLoading}
                />
              </div>
            </FieldRow>

            <FieldRow label="Username">
              <div className="input-wrapper">
                <span className="input-icon"><AtIcon /></span>
                <input
                  id="settings-username"
                  className="form-input"
                  type="text"
                  placeholder="yourusername"
                  value={profile.username}
                  onChange={e => setProfile(p => ({ ...p, username: e.target.value }))}
                  disabled={profileLoading}
                />
              </div>
            </FieldRow>

            <FieldRow label="Email address">
              <div className="input-wrapper">
                <span className="input-icon"><MailIcon /></span>
                <input
                  className="form-input"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  style={{ opacity: 0.5, cursor: 'not-allowed' }}
                />
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
                Primary email cannot be changed here. Contact support if needed.
              </p>
            </FieldRow>

             <FieldRow label="Secondary Email">
              <div className="input-wrapper" style={{ position: 'relative' }}>
                <span className="input-icon"><MailIcon /></span>
                <input
                  id="settings-secondary-email"
                  className="form-input"
                  type="email"
                  placeholder="secondary@example.com"
                  value={profile.secondaryEmail}
                  onChange={e => setProfile(p => ({ ...p, secondaryEmail: e.target.value }))}
                  disabled={profileLoading}
                  style={{ paddingRight: 80 }}
                />
                {profile.secondaryEmail && (
                  <span style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    padding: '2px 8px',
                    borderRadius: 4,
                    backgroundColor: isSecondaryVerified ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: isSecondaryVerified ? '#10b981' : '#f59e0b',
                    pointerEvents: 'none'
                  }}>
                    {isSecondaryVerified ? 'Verified' : 'Pending'}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
                Secondary email used for account notifications and security verification. {!isSecondaryVerified && profile.secondaryEmail && '(Check inbox for verification link)'}
              </p>
            </FieldRow>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                id="save-profile-btn"
                type="submit"
                className="btn btn-primary"
                disabled={profileLoading}
                style={{ width: 'auto', padding: '10px 24px' }}
              >
                {profileLoading ? <span className="btn-spinner" /> : null}
                {profileLoading ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </SettingsSection>

        {/* ── Password / Security ─────────────────────────────────────── */}
        <SettingsSection title="Security" description="Manage your password and account security" icon={<ShieldIcon />}>
          <Alert msg={pwdMsg} />

          <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 16, alignItems: 'start' }}>
            <div style={{ paddingTop: 4 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Password</div>
            </div>
            <div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                We&apos;ll send a password change link to{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{user?.email}</strong>.
                Click the link in the email to set a new password.
              </p>
              <button
                id="change-password-btn"
                type="button"
                className="btn btn-outline"
                onClick={handleChangePassword}
                disabled={pwdLoading}
                style={{ width: 'auto', padding: '9px 20px', display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                {pwdLoading ? <span className="btn-spinner" style={{ borderTopColor: 'var(--text-primary)' }} /> : <LockIcon />}
                {pwdLoading ? 'Sending...' : 'Send password change link'}
              </button>
            </div>
          </div>
        </SettingsSection>

        {/* ── Two-Factor Authentication (2FA) ─────────────────────────── */}
        <SettingsSection title="Two-Factor Authentication" description="Add an extra layer of security using an authenticator app" icon={<KeyIcon />}>
          <Alert msg={mfaMsg} />

          <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 16, alignItems: 'start' }}>
            <div style={{ paddingTop: 4 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>2FA Status</div>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 6,
                  backgroundColor: mfaStatus.enabled ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                  color: mfaStatus.enabled ? '#10b981' : '#94a3b8',
                  border: mfaStatus.enabled ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(148, 163, 184, 0.3)',
                }}>
                  {mfaStatus.enabled ? '● Enabled' : '○ Disabled'}
                </span>
                {mfaStatus.enabled && (
                  <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    Authenticator app (TOTP)
                  </span>
                )}
              </div>

              {!mfaStatus.enabled ? (
                <>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
                    Two-factor authentication adds an extra layer of security. In addition to your password, you will be required to provide a 6-digit code generated by an authenticator app (such as Google Authenticator, Authy, or Microsoft Authenticator).
                  </p>
                  <button
                    id="enable-mfa-btn"
                    type="button"
                    className="btn btn-primary"
                    onClick={handleStartMfaSetup}
                    style={{ width: 'auto', padding: '9px 20px', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                  >
                    <ShieldIcon />
                    Enable 2FA
                  </button>
                </>
              ) : (
                <>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
                    Your account is secured with Two-Factor Authentication. You have <strong style={{ color: 'var(--text-primary)' }}>{mfaStatus.backupCodesCount}</strong> backup recovery code{mfaStatus.backupCodesCount === 1 ? '' : 's'} remaining.
                  </p>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <button
                      id="regen-backup-codes-btn"
                      type="button"
                      className="btn btn-outline"
                      onClick={handleStartRegenCodes}
                      style={{ width: 'auto', padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    >
                      <RefreshIcon />
                      Regenerate Backup Codes
                    </button>
                    <button
                      id="disable-mfa-btn"
                      type="button"
                      className="btn btn-outline"
                      onClick={handleStartDisableMfa}
                      style={{
                        width: 'auto', padding: '8px 16px',
                        color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.4)',
                        display: 'inline-flex', alignItems: 'center', gap: 8
                      }}
                    >
                      Disable 2FA
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </SettingsSection>

        {/* ── Account Info (read-only) ─────────────────────────────────── */}
        <SettingsSection title="Account Info" description="Read-only account details" icon={<InfoIcon />}>
          {[
            { label: 'Auth User ID',    value: user?.id || user?.auth_user_id || user?.user_id || '—' },
            { label: 'Account Status',  value: 'Active' },
            { label: 'Auth Provider',   value: 'MSPK Auth Service (authservices.mspkapps.in)' },
          ].map(row => (
            <div key={row.label} style={{
              display: 'grid', gridTemplateColumns: '180px 1fr', gap: 16,
              padding: '12px 0', borderBottom: '1px solid var(--border-default)',
            }}>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{row.label}</span>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                {row.value}
              </span>
            </div>
          ))}
        </SettingsSection>

      {/* ── MFA Setup Modal ─────────────────────────────────────────── */}
      {setupModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, backdropFilter: 'blur(5px)', padding: 16
        }}>
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: 16,
            padding: '24px 28px',
            width: '100%',
            maxWidth: 480,
            border: '1px solid var(--border-default)',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyIcon />
                {setupStep === 'qr' ? 'Setup Two-Factor Authentication' : 'Save Recovery Backup Codes'}
              </h2>
              <button
                type="button"
                onClick={() => setSetupModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 4 }}
              >
                <XIcon />
              </button>
            </div>

            {setupError && (
              <div style={{
                padding: '8px 12px', borderRadius: 8, marginBottom: 14,
                backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444', fontSize: '0.85rem'
              }}>
                {setupError}
              </div>
            )}

            {setupStep === 'qr' && (
              <>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>
                  Scan the QR code below using your authenticator app (Google Authenticator, Authy, etc.):
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 18 }}>
                  {setupLoading && !setupData ? (
                    <div style={{ padding: 40, color: 'var(--text-muted)' }}>Generating QR code...</div>
                  ) : setupData?.qr_code ? (
                    <div style={{ background: '#fff', padding: 12, borderRadius: 12, marginBottom: 12 }}>
                      <img src={setupData.qr_code} alt="2FA QR Code" style={{ width: 170, height: 170, display: 'block' }} />
                    </div>
                  ) : null}

                  {setupData?.secret && (
                    <div style={{ textAlign: 'center', width: '100%' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Secret Key (for manual entry):</span>
                      <div style={{
                        marginTop: 4,
                        padding: '6px 12px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 8,
                        fontFamily: 'monospace',
                        fontSize: '0.85rem',
                        letterSpacing: '1px',
                        color: 'var(--accent-blue)',
                        wordBreak: 'break-all'
                      }}>
                        {setupData.secret}
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleConfirmMfaSetup}>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>
                      Enter 6-digit Code from Authenticator:
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="123456"
                      maxLength={8}
                      value={setupCode}
                      onChange={e => setSetupCode(e.target.value)}
                      disabled={setupLoading}
                      autoFocus
                      style={{ letterSpacing: '4px', fontFamily: 'monospace', fontSize: '1.1rem', textAlign: 'center' }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setSetupModalOpen(false)}
                      disabled={setupLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={setupLoading}
                    >
                      {setupLoading ? 'Verifying...' : 'Verify & Activate'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {setupStep === 'codes' && (
              <>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.5 }}>
                  Store these one-time recovery codes in a secure password manager. If you lose access to your authenticator, each code can be used once to log in.
                </p>

                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
                  padding: 12, background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-default)', borderRadius: 10,
                  marginBottom: 16
                }}>
                  {newBackupCodes.map((code, idx) => (
                    <div key={idx} style={{
                      fontFamily: 'monospace', fontSize: '0.875rem',
                      padding: '8px 10px', background: 'rgba(255, 255, 255, 0.04)',
                      borderRadius: 6, textAlign: 'center', letterSpacing: '1px'
                    }}>
                      {code}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => copyCodesToClipboard(newBackupCodes)}
                    style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <CopyIcon />
                    {copiedCodes ? 'Copied!' : 'Copy All Codes'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setSetupModalOpen(false)}
                    style={{ flex: 1 }}
                  >
                    I Have Saved My Codes
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Regenerate Backup Codes Modal ─────────────────────────────── */}
      {regenModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, backdropFilter: 'blur(5px)', padding: 16
        }}>
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: 16,
            padding: '24px 28px',
            width: '100%',
            maxWidth: 480,
            border: '1px solid var(--border-default)',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <RefreshIcon />
                {regenStep === 'input' ? 'Regenerate Backup Codes' : 'New Recovery Backup Codes'}
              </h2>
              <button
                type="button"
                onClick={() => setRegenModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 4 }}
              >
                <XIcon />
              </button>
            </div>

            {regenError && (
              <div style={{
                padding: '8px 12px', borderRadius: 8, marginBottom: 14,
                backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444', fontSize: '0.85rem'
              }}>
                {regenError}
              </div>
            )}

            {regenStep === 'input' && (
              <form onSubmit={handleConfirmRegenCodes}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>
                  Regenerating will invalidate all existing recovery codes. Enter a 6-digit verification code from your authenticator app to proceed:
                </p>

                <div style={{ marginBottom: 18 }}>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>
                    6-digit Authenticator Code:
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="123456"
                    maxLength={8}
                    value={regenCode}
                    onChange={e => setRegenCode(e.target.value)}
                    disabled={regenLoading}
                    autoFocus
                    style={{ letterSpacing: '4px', fontFamily: 'monospace', fontSize: '1.1rem', textAlign: 'center' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setRegenModalOpen(false)}
                    disabled={regenLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={regenLoading}
                  >
                    {regenLoading ? 'Generating...' : 'Regenerate Codes'}
                  </button>
                </div>
              </form>
            )}

            {regenStep === 'codes' && (
              <>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.5 }}>
                  Your new recovery codes are below. Previous codes are now deactivated. Store these safely:
                </p>

                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
                  padding: 12, background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid var(--border-default)', borderRadius: 10,
                  marginBottom: 16
                }}>
                  {regenBackupCodes.map((code, idx) => (
                    <div key={idx} style={{
                      fontFamily: 'monospace', fontSize: '0.875rem',
                      padding: '8px 10px', background: 'rgba(255, 255, 255, 0.04)',
                      borderRadius: 6, textAlign: 'center', letterSpacing: '1px'
                    }}>
                      {code}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => copyCodesToClipboard(regenBackupCodes)}
                    style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    <CopyIcon />
                    {copiedCodes ? 'Copied!' : 'Copy All Codes'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setRegenModalOpen(false)}
                    style={{ flex: 1 }}
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Disable MFA Modal ─────────────────────────────────────────── */}
      {disableModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, backdropFilter: 'blur(5px)', padding: 16
        }}>
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: 16,
            padding: '24px 28px',
            width: '100%',
            maxWidth: 440,
            border: '1px solid var(--border-default)',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: '#ef4444' }}>
                Disable Two-Factor Authentication
              </h2>
              <button
                type="button"
                onClick={() => setDisableModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 4 }}
              >
                <XIcon />
              </button>
            </div>

            {disableError && (
              <div style={{
                padding: '8px 12px', borderRadius: 8, marginBottom: 14,
                backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444', fontSize: '0.85rem'
              }}>
                {disableError}
              </div>
            )}

            <form onSubmit={handleConfirmDisableMfa}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>
                Enter the 6-digit authentication code from your authenticator app, or an 8-character recovery backup code to confirm disabling 2FA:
              </p>

              <div style={{ marginBottom: 18 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="123456 or recovery code"
                  value={disableCode}
                  onChange={e => setDisableCode(e.target.value)}
                  disabled={disableLoading}
                  autoFocus
                  style={{ letterSpacing: '2px', fontFamily: 'monospace', fontSize: '1.05rem', textAlign: 'center' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setDisableModalOpen(false)}
                  disabled={disableLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-outline"
                  disabled={disableLoading}
                  style={{ color: '#ef4444', borderColor: '#ef4444' }}
                >
                  {disableLoading ? 'Disabling...' : 'Confirm & Disable'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
