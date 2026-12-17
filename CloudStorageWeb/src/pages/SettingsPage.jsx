import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { userApi, mfaApi } from '../api/auth.js';
import AppLayout from '../components/layout/AppLayout.jsx';
import {
  Card,
  Button,
  Input,
  Avatar,
  StatusPill,
  Modal,
} from '../components/ui/index.js';

// ── Icons (1.5px stroke) ───────────────────────────────────────────────────
const KeyIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21 2-2 2m-1.5 1.5L14 9a5 5 0 1 0-2 2l3.5-3.5.5.5 2-2-1-1 2-2Z"/>
    <circle cx="7" cy="17" r="3"/>
  </svg>
);
const CopyIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
    <path d="M3 3v5h5"/>
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
    <path d="M16 21h5v-5"/>
  </svg>
);
const UserIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
  </svg>
);
const MailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="16" x="2" y="4" rx="2"/>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
);
const LockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);
const AtIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/>
    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const AlertIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="12"/>
    <line x1="12" x2="12.01" y1="16" y2="16"/>
  </svg>
);
const ShieldIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);
const InfoIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" x2="12" y1="8" y2="8.01"/>
    <line x1="12" x2="12" y1="12" y2="16"/>
  </svg>
);

function SettingsSection({ title, description, icon, children }) {
  return (
    <Card padding="none" className="mb-6 overflow-hidden">
      <div className="px-6 py-4 border-b border-border-default flex items-center gap-3 bg-subtle">
        <div className="w-9 h-9 rounded-control bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div>
          <div className="font-semibold text-sm text-primary">{title}</div>
          {description && <div className="text-xs text-secondary">{description}</div>}
        </div>
      </div>
      <div className="p-6">{children}</div>
    </Card>
  );
}

function FieldRow({ label, children }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-2 md:gap-4 items-start mb-5">
      <label className="text-xs font-medium text-secondary md:pt-2.5">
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
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileTfaCode, setProfileTfaCode] = useState('');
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

    if (mfaStatus.enabled) {
      if (!profileTfaCode.trim()) {
        setProfileMsg({ type: 'error', text: 'Please enter your 2FA verification code to save profile changes.' });
        setProfileLoading(false);
        return;
      }
      updates.tfaCode = profileTfaCode.trim();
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
      setProfileTfaCode('');
      setIsEditingProfile(false);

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
    const cls =
      msg.type === 'success'
        ? 'bg-pill-success-bg border-success text-pill-success-text'
        : msg.type === 'error'
        ? 'bg-pill-danger-bg border-danger text-pill-danger-text'
        : 'bg-pill-info-bg border-border-focus text-pill-info-text';
    const Icon = msg.type === 'success' ? CheckIcon : msg.type === 'error' ? AlertIcon : InfoIcon;
    return (
      <div className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-control border mb-4 text-xs font-medium ${cls}`}>
        <span className="shrink-0 mt-0.5"><Icon /></span>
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
      {/* Profile */}
      <SettingsSection title="Profile" description="Your public identity on MyStor" icon={<UserIcon />}>
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <Avatar name={profile.name || user?.email} size="lg" />
            <div>
              <div className="font-semibold text-base text-primary mb-0.5">
                {profile.name || user?.email}
              </div>
              <div className="text-xs text-muted">
                @{profile.username || '—'}
              </div>
            </div>
          </div>
          {!isEditingProfile && (
            <Button
              id="edit-profile-btn"
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setProfileMsg(null);
                setIsEditingProfile(true);
              }}
            >
              Edit Profile
            </Button>
          )}
        </div>

        <Alert msg={profileMsg} />

        <form onSubmit={handleProfileSave}>
          <FieldRow label="Full name">
            <Input
              id="settings-name"
              type="text"
              leftIcon={<UserIcon />}
              placeholder="Your full name"
              value={profile.name}
              onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
              disabled={!isEditingProfile || profileLoading}
            />
          </FieldRow>

          <FieldRow label="Username">
            <Input
              id="settings-username"
              type="text"
              leftIcon={<AtIcon />}
              placeholder="yourusername"
              value={profile.username}
              onChange={e => setProfile(p => ({ ...p, username: e.target.value }))}
              disabled={!isEditingProfile || profileLoading}
            />
          </FieldRow>

          <FieldRow label="Email address">
            <Input
              type="email"
              leftIcon={<MailIcon />}
              value={user?.email || ''}
              disabled
            />
            <p className="text-xs text-muted mt-1.5 mb-0">
              Primary email cannot be changed here. Contact support if needed.
            </p>
          </FieldRow>

          <FieldRow label="Secondary Email">
            <Input
              id="settings-secondary-email"
              type="email"
              leftIcon={<MailIcon />}
              placeholder="secondary@example.com"
              value={profile.secondaryEmail}
              onChange={e => setProfile(p => ({ ...p, secondaryEmail: e.target.value }))}
              disabled={!isEditingProfile || profileLoading}
              rightElement={
                profile.secondaryEmail ? (
                  <StatusPill variant={isSecondaryVerified ? 'success' : 'warning'}>
                    {isSecondaryVerified ? 'Verified' : 'Pending'}
                  </StatusPill>
                ) : null
              }
            />
            <p className="text-xs text-muted mt-1.5 mb-0">
              Secondary email used for account notifications and security verification. {!isSecondaryVerified && profile.secondaryEmail && '(Check inbox for verification link)'}
            </p>
          </FieldRow>

          {isEditingProfile && mfaStatus.enabled && (
            <FieldRow label="2FA Verification Code">
              <Input
                id="settings-profile-2fa"
                type="text"
                inputMode="numeric"
                maxLength={8}
                leftIcon={<ShieldIcon />}
                placeholder="Enter 6-digit authenticator or backup code"
                value={profileTfaCode}
                onChange={e => setProfileTfaCode(e.target.value)}
                disabled={profileLoading}
              />
              <p className="text-xs text-muted mt-1.5 mb-0">
                Two-Factor Authentication is enabled on your account. Enter your 2FA code to confirm changes.
              </p>
            </FieldRow>
          )}

          {isEditingProfile && (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={profileLoading}
                onClick={() => {
                  setProfile(initialProfile);
                  setProfileTfaCode('');
                  setProfileMsg(null);
                  setIsEditingProfile(false);
                }}
              >
                Cancel
              </Button>
              <Button id="save-profile-btn" type="submit" loading={profileLoading}>
                {profileLoading ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          )}
        </form>
      </SettingsSection>

      {/* Password / Security */}
      <SettingsSection title="Security" description="Manage your password and account security" icon={<ShieldIcon />}>
        <Alert msg={pwdMsg} />

        <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-2 md:gap-4 items-start">
          <div className="text-xs font-medium text-secondary md:pt-1">Password</div>
          <div>
            <p className="text-sm text-secondary mb-3 mt-0">
              We&apos;ll send a password change link to{' '}
              <strong className="text-primary">{user?.email}</strong>.
              Click the link in the email to set a new password.
            </p>
            <Button
              id="change-password-btn"
              type="button"
              variant="secondary"
              loading={pwdLoading}
              onClick={handleChangePassword}
            >
              {!pwdLoading && <LockIcon />}
              {pwdLoading ? 'Sending...' : 'Send password change link'}
            </Button>
          </div>
        </div>
      </SettingsSection>

      {/* Two-Factor Authentication */}
      <SettingsSection title="Two-Factor Authentication" description="Add an extra layer of security using an authenticator app" icon={<KeyIcon />}>
        <Alert msg={mfaMsg} />

        <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-2 md:gap-4 items-start">
          <div className="text-xs font-medium text-secondary md:pt-1">2FA Status</div>
          <div>
            <div className="flex items-center gap-3 mb-3">
              <StatusPill variant={mfaStatus.enabled ? 'success' : 'neutral'} dot>
                {mfaStatus.enabled ? 'Enabled' : 'Disabled'}
              </StatusPill>
              {mfaStatus.enabled && (
                <span className="text-xs text-muted">Authenticator app (TOTP)</span>
              )}
            </div>

            {!mfaStatus.enabled ? (
              <>
                <p className="text-sm text-secondary mb-4 mt-0 leading-relaxed">
                  Two-factor authentication adds an extra layer of security. In addition to your password, you will be required to provide a 6-digit code generated by an authenticator app (such as Google Authenticator, Authy, or Microsoft Authenticator).
                </p>
                <Button id="enable-mfa-btn" type="button" onClick={handleStartMfaSetup}>
                  <ShieldIcon />
                  Enable 2FA
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm text-secondary mb-3.5 mt-0 leading-relaxed">
                  Your account is secured with Two-Factor Authentication. You have <strong className="text-primary">{mfaStatus.backupCodesCount}</strong> backup recovery code{mfaStatus.backupCodesCount === 1 ? '' : 's'} remaining.
                </p>
                <div className="flex gap-3 flex-wrap">
                  <Button
                    id="regen-backup-codes-btn"
                    type="button"
                    variant="secondary"
                    onClick={handleStartRegenCodes}
                  >
                    <RefreshIcon />
                    Regenerate Backup Codes
                  </Button>
                  <Button
                    id="disable-mfa-btn"
                    type="button"
                    variant="danger"
                    onClick={handleStartDisableMfa}
                  >
                    Disable 2FA
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </SettingsSection>

      {/* Branding Footer */}
      <div className="flex items-center justify-center gap-2.5 pt-4 pb-2 text-muted text-xs">
        <img src="/logo.png" alt="MyStor" className="w-6 h-6 rounded-md" />
        <span>
          <strong className="text-primary">MyStor</strong> • Developed by{' '}
          <a
            href="https://mspkapps.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-text hover:underline no-underline font-semibold"
          >
            MSPK Apps
          </a>
        </span>
      </div>

      {/* MFA Setup Modal */}
      <Modal
        isOpen={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        title={setupStep === 'qr' ? 'Setup Two-Factor Authentication' : 'Save Recovery Backup Codes'}
        size="sm"
      >
        {setupError && (
          <div className="px-3 py-2 rounded-control mb-3.5 bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {setupError}
          </div>
        )}

        {setupStep === 'qr' && (
          <>
            <p className="text-xs text-secondary mb-4 mt-0 leading-relaxed">
              Scan the QR code below using your authenticator app (Google Authenticator, Authy, etc.):
            </p>

            <div className="flex flex-col items-center mb-4">
              {setupLoading && !setupData ? (
                <div className="py-10 text-xs text-muted">Generating QR code...</div>
              ) : setupData?.qr_code ? (
                <div className="bg-white p-3 rounded-card border border-border-default mb-3">
                  <img src={setupData.qr_code} alt="2FA QR Code" className="w-[170px] h-[170px] block" />
                </div>
              ) : null}

              {setupData?.secret && (
                <div className="text-center w-full">
                  <span className="text-xs text-muted">Secret Key (for manual entry):</span>
                  <div className="mt-1 px-3 py-1.5 bg-subtle border border-border-default rounded-control font-mono text-xs tracking-wider text-accent-text break-all">
                    {setupData.secret}
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleConfirmMfaSetup} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5 text-secondary">
                  Enter 6-digit Code from Authenticator:
                </label>
                <Input
                  type="text"
                  placeholder="123456"
                  maxLength={8}
                  value={setupCode}
                  onChange={e => setSetupCode(e.target.value)}
                  disabled={setupLoading}
                  autoFocus
                  className="font-mono text-base tracking-[4px] text-center"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <Button type="button" variant="secondary" onClick={() => setSetupModalOpen(false)} disabled={setupLoading}>
                  Cancel
                </Button>
                <Button type="submit" loading={setupLoading}>
                  {setupLoading ? 'Verifying...' : 'Verify & Activate'}
                </Button>
              </div>
            </form>
          </>
        )}

        {setupStep === 'codes' && (
          <>
            <p className="text-xs text-secondary mb-3.5 mt-0 leading-relaxed">
              Store these one-time recovery codes in a secure password manager. If you lose access to your authenticator, each code can be used once to log in.
            </p>

            <div className="grid grid-cols-2 gap-2 p-3 bg-subtle border border-border-default rounded-card mb-4">
              {newBackupCodes.map((code, idx) => (
                <div key={idx} className="font-mono text-xs py-2 px-2.5 bg-surface border border-border-row rounded-control text-center tracking-wider text-primary">
                  {code}
                </div>
              ))}
            </div>

            <div className="flex gap-2.5">
              <Button type="button" variant="secondary" className="flex-1" onClick={() => copyCodesToClipboard(newBackupCodes)}>
                <CopyIcon />
                {copiedCodes ? 'Copied!' : 'Copy All Codes'}
              </Button>
              <Button type="button" className="flex-1" onClick={() => setSetupModalOpen(false)}>
                I Have Saved My Codes
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* Regenerate Backup Codes Modal */}
      <Modal
        isOpen={regenModalOpen}
        onClose={() => setRegenModalOpen(false)}
        title={regenStep === 'input' ? 'Regenerate Backup Codes' : 'New Recovery Backup Codes'}
        size="sm"
      >
        {regenError && (
          <div className="px-3 py-2 rounded-control mb-3.5 bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {regenError}
          </div>
        )}

        {regenStep === 'input' && (
          <form onSubmit={handleConfirmRegenCodes} className="space-y-4">
            <p className="text-xs text-secondary m-0 leading-relaxed">
              Regenerating will invalidate all existing recovery codes. Enter a 6-digit verification code from your authenticator app to proceed:
            </p>

            <div>
              <label className="block text-xs font-medium mb-1.5 text-secondary">
                6-digit Authenticator Code:
              </label>
              <Input
                type="text"
                placeholder="123456"
                maxLength={8}
                value={regenCode}
                onChange={e => setRegenCode(e.target.value)}
                disabled={regenLoading}
                autoFocus
                className="font-mono text-base tracking-[4px] text-center"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <Button type="button" variant="secondary" onClick={() => setRegenModalOpen(false)} disabled={regenLoading}>
                Cancel
              </Button>
              <Button type="submit" loading={regenLoading}>
                {regenLoading ? 'Generating...' : 'Regenerate Codes'}
              </Button>
            </div>
          </form>
        )}

        {regenStep === 'codes' && (
          <>
            <p className="text-xs text-secondary mb-3.5 mt-0 leading-relaxed">
              Your new recovery codes are below. Previous codes are now deactivated. Store these safely:
            </p>

            <div className="grid grid-cols-2 gap-2 p-3 bg-subtle border border-border-default rounded-card mb-4">
              {regenBackupCodes.map((code, idx) => (
                <div key={idx} className="font-mono text-xs py-2 px-2.5 bg-surface border border-border-row rounded-control text-center tracking-wider text-primary">
                  {code}
                </div>
              ))}
            </div>

            <div className="flex gap-2.5">
              <Button type="button" variant="secondary" className="flex-1" onClick={() => copyCodesToClipboard(regenBackupCodes)}>
                <CopyIcon />
                {copiedCodes ? 'Copied!' : 'Copy All Codes'}
              </Button>
              <Button type="button" className="flex-1" onClick={() => setRegenModalOpen(false)}>
                Done
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* Disable MFA Modal */}
      <Modal
        isOpen={disableModalOpen}
        onClose={() => setDisableModalOpen(false)}
        title="Disable Two-Factor Authentication"
        size="sm"
      >
        {disableError && (
          <div className="px-3 py-2 rounded-control mb-3.5 bg-pill-danger-bg border border-danger text-pill-danger-text text-xs font-medium">
            {disableError}
          </div>
        )}

        <form onSubmit={handleConfirmDisableMfa} className="space-y-4">
          <p className="text-xs text-secondary m-0 leading-relaxed">
            Enter the 6-digit authentication code from your authenticator app, or an 8-character recovery backup code to confirm disabling 2FA:
          </p>

          <Input
            type="text"
            placeholder="123456 or recovery code"
            value={disableCode}
            onChange={e => setDisableCode(e.target.value)}
            disabled={disableLoading}
            autoFocus
            className="font-mono text-base tracking-[2px] text-center"
          />

          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="secondary" onClick={() => setDisableModalOpen(false)} disabled={disableLoading}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={disableLoading}>
              {disableLoading ? 'Disabling...' : 'Confirm & Disable'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
