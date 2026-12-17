import React, { useState, useEffect, useCallback } from 'react';
import {
    Text,
    View,
    TouchableOpacity,
    Alert,
    ScrollView,
    Modal,
    TextInput,
    Image,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import { versionService } from '../../services/versionService';
import { nativeFileService } from '../../services/nativeFileService';
import AppUpdateModal from '../../components/AppUpdateModal';
import { getStyles } from './SettingsPage.styles';

export default function SettingsPage() {
    const { user, setUser, logout } = useAuth();
    const { themeColors, themePreference, setThemePreference } = useTheme();
    const styles = getStyles(themeColors);

    // Profile Form State (mirroring web SettingsPage)
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [secondaryEmail, setSecondaryEmail] = useState('');
    const [isSecondaryVerified, setIsSecondaryVerified] = useState(false);
    const [initialProfile, setInitialProfile] = useState({ name: '', username: '', secondaryEmail: '' });
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileTfaCode, setProfileTfaCode] = useState('');
    const [profileSaving, setProfileSaving] = useState(false);
    const [pwdSending, setPwdSending] = useState(false);
    const [copiedId, setCopiedId] = useState(false);

    // MFA States
    const [mfaStatus, setMfaStatus] = useState({ enabled: false, backupCodesCount: 0 });
    const [setupModalVisible, setSetupModalVisible] = useState(false);
    const [setupStep, setSetupStep] = useState('qr'); // 'qr' | 'backup'
    const [setupData, setSetupData] = useState(null);
    const [setupCode, setSetupCode] = useState('');
    const [setupLoading, setSetupLoading] = useState(false);
    const [backupCodes, setBackupCodes] = useState([]);

    const [regenModalVisible, setRegenModalVisible] = useState(false);
    const [regenStep, setRegenStep] = useState('input'); // 'input' | 'codes'
    const [regenCode, setRegenCode] = useState('');
    const [regenLoading, setRegenLoading] = useState(false);
    const [regenCodes, setRegenCodes] = useState([]);

    const [disableModalVisible, setDisableModalVisible] = useState(false);
    const [disableCode, setDisableCode] = useState('');
    const [disableLoading, setDisableLoading] = useState(false);

    // Version Control State
    const [updateInfo, setUpdateInfo] = useState(null);
    const [checkingUpdate, setCheckingUpdate] = useState(false);
    const [updateModalVisible, setUpdateModalVisible] = useState(false);

    // Load initial profile & MFA status
    const loadProfileData = useCallback(async () => {
        try {
            const data = await authService.getProfile();
            if (data) {
                setName(data.name || '');
                setUsername(data.username || '');
                const extra = typeof data.extra === 'string'
                    ? (() => { try { return JSON.parse(data.extra); } catch { return {}; } })()
                    : (data.extra || {});
                const loadedSec = extra.secondary_mail || extra.secondary_email || '';
                setSecondaryEmail(loadedSec);
                setIsSecondaryVerified(extra.secondary_mail_verified === true || extra.secondary_email_verified === true);
                setInitialProfile({
                    name: data.name || '',
                    username: data.username || '',
                    secondaryEmail: loadedSec,
                });
            }
        } catch (e) {
            console.log('Error loading profile:', e.message);
            // Fallback to auth context user
            if (user) {
                setName(user.name || '');
                setUsername(user.username || '');
            }
        }

        try {
            const mfaData = await authService.getMFAStatus();
            if (mfaData) {
                setMfaStatus({
                    enabled: mfaData.mfa_enabled === true,
                    backupCodesCount: mfaData.backup_codes_count ?? (mfaData.has_backup_codes ? 8 : 0),
                });
            }
        } catch (e) {
            console.log('Error loading MFA status:', e.message);
        }
    }, [user]);

    // Check version on mount
    const checkAppVersion = useCallback(async (manual = false) => {
        try {
            if (manual) setCheckingUpdate(true);
            const info = await versionService.checkForUpdate();
            setUpdateInfo(info);
            if (info.updateAvailable) {
                setUpdateModalVisible(true);
            } else if (manual) {
                Alert.alert('App Up to Date', `You are running the latest version of MyStor (v${info.currentVersion}).`);
            }
        } catch (e) {
            console.log('Error checking app version:', e.message);
            if (manual) {
                Alert.alert('Check Failed', 'Unable to check for updates. Please try again.');
            }
        } finally {
            if (manual) setCheckingUpdate(false);
        }
    }, []);

    useEffect(() => {
        loadProfileData();
        checkAppVersion(false);
    }, [loadProfileData, checkAppVersion]);

    // Save profile changes (mirroring web handleProfileSave)
    const handleSaveProfile = async () => {
        if (mfaStatus.enabled && !profileTfaCode.trim()) {
            Alert.alert('2FA Required', 'Please enter your 2FA verification code to save profile changes.');
            return;
        }
        try {
            setProfileSaving(true);
            const cleanSec = secondaryEmail.trim();
            const updates = {
                name: name.trim(),
                username: username.trim(),
                secondary_mail: cleanSec,
                ...(mfaStatus.enabled ? { tfaCode: profileTfaCode.trim() } : {}),
            };
            const updated = await authService.updateProfile(updates);
            const rawExtra = updated?.extra;
            const extra = typeof rawExtra === 'string'
                ? (() => { try { return JSON.parse(rawExtra); } catch { return {}; } })()
                : (rawExtra || {});
            const nextSec = extra.secondary_mail !== undefined
                ? (extra.secondary_mail || '')
                : (extra.secondary_email !== undefined ? (extra.secondary_email || '') : cleanSec);
            const emailChanged = cleanSec.toLowerCase() !== (initialProfile.secondaryEmail || '').trim().toLowerCase();
            const nextVerified = emailChanged
                ? false
                : (extra.secondary_mail_verified === true || extra.secondary_email_verified === true);

            setSecondaryEmail(nextSec);
            setIsSecondaryVerified(nextVerified);
            setInitialProfile({
                name: updated?.name || name.trim(),
                username: updated?.username || username.trim(),
                secondaryEmail: nextSec,
            });
            setProfileTfaCode('');
            setIsEditingProfile(false);

            if (setUser && updated) {
                setUser(prev => ({ ...prev, ...updated, extra }));
            }
            if (emailChanged && nextSec) {
                Alert.alert('Profile Updated', 'A verification link has been sent to your new secondary email.');
            } else {
                Alert.alert('Profile Updated', 'Your profile changes have been saved successfully.');
            }
        } catch (err) {
            Alert.alert('Update Failed', err.message || 'Could not update profile');
        } finally {
            setProfileSaving(false);
        }
    };

    // Request password reset email (mirroring web handleChangePassword)
    const handleRequestPasswordReset = async () => {
        const email = user?.email;
        if (!email) {
            Alert.alert('Error', 'Could not determine your registered email address.');
            return;
        }

        try {
            setPwdSending(true);
            await authService.requestChangePasswordLink(email);
            Alert.alert(
                'Password Reset Link Sent',
                `A password change link has been sent to ${email}. Please check your inbox and follow the instructions.`
            );
        } catch (err) {
            Alert.alert('Request Failed', err.message || 'Failed to send password reset link');
        } finally {
            setPwdSending(false);
        }
    };

    // Copy Account ID
    const handleCopyAccountId = async () => {
        const id = user?.id || user?.userId || user?.auth_user_id;
        if (!id) return;
        try {
            await nativeFileService.copyToClipboard(id);
            setCopiedId(true);
            setTimeout(() => setCopiedId(false), 2000);
        } catch (e) {
            console.error('Error copying account ID:', e);
        }
    };

    // ── MFA Handlers ──
    const handleCopyBackupCodes = async (codes) => {
        if (!codes || codes.length === 0) return;
        try {
            await nativeFileService.copyToClipboard(codes.join('\n'));
            Alert.alert('Copied', 'Backup recovery codes copied to clipboard.');
        } catch {
            Alert.alert('Error', 'Failed to copy backup codes.');
        }
    };

    const handleDownloadBackupCodes = async (codes) => {
        if (!codes || codes.length === 0) return;
        const content = [
            'MyStor Two-Factor Authentication Backup Codes',
            `Generated: ${new Date().toISOString()}`,
            'Each code can only be used once. Keep them in a safe place.',
            '',
            ...codes.map((c, i) => `${i + 1}. ${c}`),
            '',
        ].join('\n');
        try {
            const saved = await nativeFileService.saveTextFile('mystor-2fa-backup-codes.txt', content);
            if (saved) {
                Alert.alert('Saved', 'Saved mystor-2fa-backup-codes.txt to your Downloads folder.');
                return;
            }
            Alert.alert('Save Failed', 'Unable to save file on this device.');
        } catch (err) {
            Alert.alert('Save Failed', err.message || 'Unable to save backup codes.');
        }
    };

    const handleStartMfaSetup = async () => {
        setSetupModalVisible(true);
        setSetupStep('qr');
        setSetupLoading(true);
        setSetupCode('');
        setSetupData(null);
        setBackupCodes([]);
        try {
            const res = await authService.setupMFA();
            setSetupData(res);
        } catch (err) {
            Alert.alert('Setup Error', err.message || 'Failed to start MFA setup');
            setSetupModalVisible(false);
        } finally {
            setSetupLoading(false);
        }
    };

    const handleConfirmMfaSetup = async () => {
        if (!setupCode.trim()) {
            Alert.alert('Validation Error', 'Please enter your 6-digit authenticator code.');
            return;
        }
        try {
            setSetupLoading(true);
            const res = await authService.confirmMFA(setupCode.trim());
            const codes = res?.backup_codes ?? res?.data?.backup_codes ?? [];
            setMfaStatus({ enabled: true, backupCodesCount: codes.length || 8 });
            if (codes.length > 0) {
                setBackupCodes(codes);
                setSetupStep('backup');
            } else {
                setSetupModalVisible(false);
                Alert.alert('2FA Enabled', 'Two-Factor Authentication is now active on your account.');
            }
        } catch (err) {
            Alert.alert('Verification Failed', err.message || 'Incorrect code');
        } finally {
            setSetupLoading(false);
        }
    };

    const handleOpenRegenerateModal = () => {
        setRegenStep('input');
        setRegenCode('');
        setRegenCodes([]);
        setRegenModalVisible(true);
    };

    const handleRegenerateBackupCodes = async () => {
        if (!regenCode.trim()) {
            Alert.alert('Validation Error', 'Please enter your 6-digit authenticator code.');
            return;
        }
        try {
            setRegenLoading(true);
            const res = await authService.regenerateBackupCodes(regenCode.trim());
            const codes = res?.backup_codes ?? res?.data?.backup_codes ?? [];
            setRegenCodes(codes);
            setMfaStatus((prev) => ({ ...prev, backupCodesCount: codes.length || prev.backupCodesCount }));
            setRegenStep('codes');
        } catch (err) {
            Alert.alert('Error', err.message || 'Failed to regenerate backup codes');
        } finally {
            setRegenLoading(false);
        }
    };

    const handleDisableMfa = async () => {
        if (!disableCode.trim()) {
            Alert.alert('Validation Error', 'Please enter your 6-digit authenticator code to confirm.');
            return;
        }
        try {
            setDisableLoading(true);
            await authService.disableMFA(disableCode.trim());
            setDisableModalVisible(false);
            setMfaStatus({ enabled: false, backupCodesCount: 0 });
            Alert.alert('2FA Disabled', 'Two-Factor Authentication has been turned off.');
        } catch (err) {
            Alert.alert('Disable Failed', err.message || 'Incorrect code');
        } finally {
            setDisableLoading(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out of MyStor?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: async () => {
                        await logout();
                    },
                },
            ]
        );
    };

    const accountId = user?.id || user?.userId || user?.auth_user_id || '--';

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTitleRow}>
                    <Icon name="cog-outline" size={24} color={themeColors.primary} style={styles.headerTitleIcon} />
                    <Text style={styles.headerTitle}>Settings</Text>
                </View>
                <Text style={styles.headerSubtitle}>
                    Manage your profile, security, and account preferences
                </Text>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* ── 1. Profile Section (Mirroring Web) ── */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="account-outline" size={20} color={themeColors.primary} />
                        </View>
                        <View style={styles.sectionHeaderTextGroup}>
                            <Text style={styles.sectionTitle}>Profile</Text>
                            <Text style={styles.sectionDesc}>Your public identity on MyStor</Text>
                        </View>
                        {!isEditingProfile && (
                            <TouchableOpacity
                                style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    paddingHorizontal: 10,
                                    paddingVertical: 6,
                                    borderRadius: 8,
                                    borderWidth: 1,
                                    borderColor: themeColors.border,
                                    backgroundColor: themeColors.bg,
                                }}
                                onPress={() => setIsEditingProfile(true)}
                                activeOpacity={0.7}
                            >
                                <Icon name="pencil-outline" size={14} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                                <Text style={{ fontSize: 12, fontWeight: '700', color: themeColors.primaryLight }}>Edit</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.sectionBody}>
                        {/* Primary Email (Read-Only) */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Primary Email</Text>
                            <View style={styles.readOnlyBox}>
                                <Text style={styles.readOnlyText} numberOfLines={1}>{user?.email || '—'}</Text>
                                <View style={styles.verifiedBadge}>
                                    <Icon name="shield-check" size={12} color="#10b981" />
                                    <Text style={styles.verifiedBadgeText}>Verified</Text>
                                </View>
                            </View>
                        </View>

                        {/* Full Name */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Full Name</Text>
                            <TextInput
                                style={[styles.textInput, !isEditingProfile && { opacity: 0.7 }]}
                                value={name}
                                onChangeText={setName}
                                editable={isEditingProfile && !profileSaving}
                                placeholder="Your full name"
                                placeholderTextColor={themeColors.textMuted}
                            />
                        </View>

                        {/* Username */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Username</Text>
                            <TextInput
                                style={[styles.textInput, !isEditingProfile && { opacity: 0.7 }]}
                                value={username}
                                onChangeText={setUsername}
                                editable={isEditingProfile && !profileSaving}
                                placeholder="username"
                                autoCapitalize="none"
                                placeholderTextColor={themeColors.textMuted}
                            />
                        </View>

                        {/* Recovery Secondary Email */}
                        <View style={styles.inputGroup}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                <Text style={styles.inputLabel}>Secondary Recovery Email</Text>
                                {secondaryEmail ? (
                                    <View style={[styles.verifiedBadge, !isSecondaryVerified && styles.unverifiedBadge]}>
                                        <Text style={[styles.verifiedBadgeText, !isSecondaryVerified && styles.unverifiedBadgeText]}>
                                            {isSecondaryVerified ? 'Verified' : 'Pending Verification'}
                                        </Text>
                                    </View>
                                ) : null}
                            </View>
                            <TextInput
                                style={[styles.textInput, !isEditingProfile && { opacity: 0.7 }]}
                                value={secondaryEmail}
                                onChangeText={setSecondaryEmail}
                                editable={isEditingProfile && !profileSaving}
                                placeholder="recovery@example.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                placeholderTextColor={themeColors.textMuted}
                            />
                        </View>

                        {/* 2FA Code Prompt when editing with 2FA enabled */}
                        {isEditingProfile && mfaStatus.enabled && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>2FA Verification Code *</Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={profileTfaCode}
                                    onChangeText={setProfileTfaCode}
                                    editable={!profileSaving}
                                    placeholder="6-digit authenticator or backup code"
                                    keyboardType="default"
                                    autoCapitalize="none"
                                    maxLength={8}
                                    placeholderTextColor={themeColors.textMuted}
                                />
                            </View>
                        )}

                        {/* Save / Cancel Buttons (only when editing) */}
                        {isEditingProfile && (
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                                <TouchableOpacity
                                    style={[styles.saveBtn, { flex: 1, backgroundColor: themeColors.bg, borderWidth: 1, borderColor: themeColors.border }]}
                                    onPress={() => {
                                        setName(initialProfile.name);
                                        setUsername(initialProfile.username);
                                        setSecondaryEmail(initialProfile.secondaryEmail);
                                        setProfileTfaCode('');
                                        setIsEditingProfile(false);
                                    }}
                                    disabled={profileSaving}
                                    activeOpacity={0.8}
                                >
                                    <Text style={[styles.saveBtnText, { color: themeColors.text }]}>Cancel</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.saveBtn, { flex: 2 }]}
                                    onPress={handleSaveProfile}
                                    disabled={profileSaving}
                                    activeOpacity={0.8}
                                >
                                    {profileSaving ? (
                                        <ActivityIndicator size="small" color="#ffffff" />
                                    ) : (
                                        <>
                                            <Icon name="content-save-outline" size={16} color="#ffffff" style={{ marginRight: 8 }} />
                                            <Text style={styles.saveBtnText}>Save Changes</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>

                {/* ── 2. Security Section (Mirroring Web) ── */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="lock-outline" size={20} color={themeColors.primary} />
                        </View>
                        <View style={styles.sectionHeaderTextGroup}>
                            <Text style={styles.sectionTitle}>Security</Text>
                            <Text style={styles.sectionDesc}>Manage password and credentials</Text>
                        </View>
                    </View>

                    <View style={styles.sectionBody}>
                        <View style={styles.metaRow}>
                            <Text style={styles.metaLabel}>Password</Text>
                            <Text style={styles.metaValue}>••••••••••••</Text>
                        </View>

                        <TouchableOpacity
                            style={styles.actionOutlineBtn}
                            onPress={handleRequestPasswordReset}
                            disabled={pwdSending}
                            activeOpacity={0.7}
                        >
                            {pwdSending ? (
                                <ActivityIndicator size="small" color={themeColors.primary} />
                            ) : (
                                <>
                                    <Icon name="lock-reset" size={18} color={themeColors.primary} style={{ marginRight: 8 }} />
                                    <Text style={styles.actionOutlineBtnText}>Send Password Reset Link</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

                {/* ── 3. Two-Factor Authentication (2FA) (Mirroring Web) ── */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="shield-key-outline" size={20} color={themeColors.primary} />
                        </View>
                        <View style={styles.sectionHeaderTextGroup}>
                            <Text style={styles.sectionTitle}>Two-Factor Authentication</Text>
                            <Text style={styles.sectionDesc}>TOTP authenticator app protection</Text>
                        </View>
                    </View>

                    <View style={styles.sectionBody}>
                        <View style={styles.metaRow}>
                            <Text style={styles.metaLabel}>Authentication Status</Text>
                            <View style={[styles.statusPill, mfaStatus.enabled ? styles.statusPillGreen : styles.statusPillAmber]}>
                                <Text style={mfaStatus.enabled ? styles.statusPillTextGreen : styles.statusPillTextAmber}>
                                    {mfaStatus.enabled ? 'ENABLED' : 'DISABLED'}
                                </Text>
                            </View>
                        </View>

                        {mfaStatus.enabled ? (
                            <>
                                <View style={styles.divider} />
                                <View style={styles.metaRow}>
                                    <Text style={styles.metaLabel}>Backup Recovery Codes</Text>
                                    <Text style={styles.metaValue}>{mfaStatus.backupCodesCount} remaining</Text>
                                </View>

                                <View style={{ gap: 10 }}>
                                    <TouchableOpacity
                                        style={styles.actionOutlineBtn}
                                        onPress={handleOpenRegenerateModal}
                                        activeOpacity={0.7}
                                    >
                                        <Icon name="key-chain-variant" size={16} color={themeColors.primary} style={{ marginRight: 8 }} />
                                        <Text style={styles.actionOutlineBtnText}>Regenerate Backup Codes</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.actionOutlineBtn, { borderColor: '#ef4444' }]}
                                        onPress={() => setDisableModalVisible(true)}
                                        activeOpacity={0.7}
                                    >
                                        <Icon name="shield-off-outline" size={16} color="#ef4444" style={{ marginRight: 8 }} />
                                        <Text style={[styles.actionOutlineBtnText, { color: '#ef4444' }]}>Disable 2FA</Text>
                                    </TouchableOpacity>
                                </View>
                            </>
                        ) : (
                            <TouchableOpacity
                                style={styles.actionOutlineBtn}
                                onPress={handleStartMfaSetup}
                                activeOpacity={0.7}
                            >
                                <Icon name="shield-plus-outline" size={16} color={themeColors.primary} style={{ marginRight: 8 }} />
                                <Text style={styles.actionOutlineBtnText}>Enable 2FA Protection</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {/* ── 4. App Version & Updates (New Requested Feature) ── */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="cellphone-arrow-down" size={20} color={themeColors.primary} />
                        </View>
                        <View style={styles.sectionHeaderTextGroup}>
                            <Text style={styles.sectionTitle}>App Version & Updates</Text>
                            <Text style={styles.sectionDesc}>Manage client updates and releases</Text>
                        </View>
                    </View>

                    <View style={styles.sectionBody}>
                        <View style={styles.versionBox}>
                            <View style={styles.versionRow}>
                                <Text style={styles.versionLabel}>Installed App Version</Text>
                                <Text style={styles.versionNumber}>v{versionService.currentVersion}</Text>
                            </View>

                            <View style={styles.versionRow}>
                                <Text style={styles.versionLabel}>Latest Version Available</Text>
                                <Text style={[styles.versionNumber, { color: themeColors.primaryLight }]}>
                                    v{updateInfo?.latestVersion || versionService.currentVersion}
                                </Text>
                            </View>

                            <View style={[styles.versionRow, { marginBottom: 0 }]}>
                                <Text style={styles.versionLabel}>Update Status</Text>
                                {updateInfo?.updateAvailable ? (
                                    <View
                                        style={[
                                            styles.statusPill,
                                            updateInfo.isMandatory ? styles.statusPillRed : styles.statusPillAmber,
                                        ]}
                                    >
                                        <Text
                                            style={
                                                updateInfo.isMandatory
                                                    ? styles.statusPillTextRed
                                                    : styles.statusPillTextAmber
                                            }
                                        >
                                            {updateInfo.isMandatory ? 'MANDATORY UPDATE' : 'UPDATE AVAILABLE'}
                                        </Text>
                                    </View>
                                ) : (
                                    <View style={[styles.statusPill, styles.statusPillGreen]}>
                                        <Text style={styles.statusPillTextGreen}>UP TO DATE</Text>
                                    </View>
                                )}
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.actionOutlineBtn}
                            onPress={() => checkAppVersion(true)}
                            disabled={checkingUpdate}
                            activeOpacity={0.7}
                        >
                            {checkingUpdate ? (
                                <ActivityIndicator size="small" color={themeColors.primary} />
                            ) : (
                                <>
                                    <Icon name="sync" size={16} color={themeColors.primary} style={{ marginRight: 8 }} />
                                    <Text style={styles.actionOutlineBtnText}>Check for Updates Now</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

                {/* ── 6. App Appearance (Theme Mode) ── */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="palette-outline" size={20} color={themeColors.primary} />
                        </View>
                        <View style={styles.sectionHeaderTextGroup}>
                            <Text style={styles.sectionTitle}>App Appearance</Text>
                            <Text style={styles.sectionDesc}>Customize theme display</Text>
                        </View>
                    </View>

                    <View style={styles.sectionBody}>
                        <View style={styles.themeRow}>
                            <TouchableOpacity
                                style={[styles.themeChip, themePreference === 'system' && styles.activeThemeChip]}
                                onPress={() => setThemePreference('system')}
                                activeOpacity={0.7}
                            >
                                <Icon
                                    name="cellphone"
                                    size={16}
                                    color={themePreference === 'system' ? '#ffffff' : themeColors.textSecondary}
                                />
                                <Text style={[styles.themeChipText, themePreference === 'system' && styles.activeThemeChipText]}>
                                    System
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.themeChip, themePreference === 'light' && styles.activeThemeChip]}
                                onPress={() => setThemePreference('light')}
                                activeOpacity={0.7}
                            >
                                <Icon
                                    name="white-balance-sunny"
                                    size={16}
                                    color={themePreference === 'light' ? '#ffffff' : themeColors.textSecondary}
                                />
                                <Text style={[styles.themeChipText, themePreference === 'light' && styles.activeThemeChipText]}>
                                    Light
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.themeChip, themePreference === 'dark' && styles.activeThemeChip]}
                                onPress={() => setThemePreference('dark')}
                                activeOpacity={0.7}
                            >
                                <Icon
                                    name="moon-waning-crescent"
                                    size={16}
                                    color={themePreference === 'dark' ? '#ffffff' : themeColors.textSecondary}
                                />
                                <Text style={[styles.themeChipText, themePreference === 'dark' && styles.activeThemeChipText]}>
                                    Dark
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* ── 7. Sign Out ── */}
                <TouchableOpacity
                    style={styles.logoutBtn}
                    onPress={handleLogout}
                    activeOpacity={0.8}
                >
                    <Icon name="logout-variant" size={18} color="#ef4444" />
                    <Text style={styles.logoutBtnText}>Sign Out of MyStor</Text>
                </TouchableOpacity>

                {/* ── Branding Footer ── */}
                <View style={{ alignItems: 'center', paddingVertical: 20, gap: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Image
                            source={require('../../assets/logo.png')}
                            style={{ width: 22, height: 22, borderRadius: 6 }}
                            resizeMode="contain"
                        />
                        <Text style={{ fontSize: 13, fontWeight: '700', color: themeColors.text }}>MyStor</Text>
                    </View>
                    <Text style={{ fontSize: 11, color: themeColors.textMuted }}>
                        Developed by MSPK Apps
                    </Text>
                </View>
            </ScrollView>

            {/* In-App Update Modal */}
            <AppUpdateModal
                visible={updateModalVisible}
                updateInfo={updateInfo}
                onClose={() => setUpdateModalVisible(false)}
            />

            {/* ── MFA Setup Modal ── */}
            <Modal
                visible={setupModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setSetupModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        {setupStep === 'backup' ? (
                            <>
                                <Text style={styles.modalTitle}>Save Backup Recovery Codes</Text>
                                <Text style={styles.modalDesc}>
                                    Store these one-time recovery codes safely. Each code can be used once if you lose access to your authenticator app.
                                </Text>

                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                                    {backupCodes.map((code, idx) => (
                                        <View
                                            key={`${code}-${idx}`}
                                            style={{
                                                width: '48%',
                                                paddingVertical: 8,
                                                paddingHorizontal: 10,
                                                borderRadius: 8,
                                                borderWidth: 1,
                                                borderColor: themeColors.border,
                                                backgroundColor: themeColors.bg,
                                                alignItems: 'center',
                                            }}
                                        >
                                            <Text selectable style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: '700', color: themeColors.text }}>
                                                {code}
                                            </Text>
                                        </View>
                                    ))}
                                </View>

                                <View style={[styles.modalBtnRow, { marginBottom: 10 }]}>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => handleCopyBackupCodes(backupCodes)}
                                    >
                                        <Text style={styles.modalCancelText}>Copy Codes</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => handleDownloadBackupCodes(backupCodes)}
                                    >
                                        <Text style={styles.modalCancelText}>Download (.txt)</Text>
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity
                                    style={styles.modalSubmitBtn}
                                    onPress={() => setSetupModalVisible(false)}
                                >
                                    <Text style={styles.modalSubmitText}>Done</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <Text style={styles.modalTitle}>Set Up Authenticator</Text>
                                <Text style={styles.modalDesc}>
                                    Scan the QR code in Google Authenticator or Microsoft Authenticator, then enter the 6-digit code.
                                </Text>

                                {setupLoading && !setupData ? (
                                    <ActivityIndicator size="large" color={themeColors.primary} style={{ marginVertical: 30 }} />
                                ) : setupData ? (
                                    <>
                                        {setupData.qr_code ? (
                                            <View style={styles.qrContainer}>
                                                <Image
                                                    source={{ uri: setupData.qr_code }}
                                                    style={styles.qrImage}
                                                    resizeMode="contain"
                                                />
                                            </View>
                                        ) : null}

                                        {setupData.secret ? (
                                            <View style={styles.secretBox}>
                                                <Text style={styles.secretText} selectable>
                                                    {setupData.secret}
                                                </Text>
                                            </View>
                                        ) : null}

                                        <TextInput
                                            style={[styles.textInput, { textAlign: 'center', letterSpacing: 4, fontSize: 18 }]}
                                            value={setupCode}
                                            onChangeText={setSetupCode}
                                            placeholder="000000"
                                            keyboardType="number-pad"
                                            maxLength={6}
                                            placeholderTextColor={themeColors.textMuted}
                                        />

                                        <View style={styles.modalBtnRow}>
                                            <TouchableOpacity
                                                style={styles.modalCancelBtn}
                                                onPress={() => setSetupModalVisible(false)}
                                            >
                                                <Text style={styles.modalCancelText}>Cancel</Text>
                                            </TouchableOpacity>

                                            <TouchableOpacity
                                                style={styles.modalSubmitBtn}
                                                onPress={handleConfirmMfaSetup}
                                                disabled={setupLoading}
                                            >
                                                {setupLoading ? (
                                                    <ActivityIndicator size="small" color="#ffffff" />
                                                ) : (
                                                    <Text style={styles.modalSubmitText}>Confirm & Enable</Text>
                                                )}
                                            </TouchableOpacity>
                                        </View>
                                    </>
                                ) : null}
                            </>
                        )}
                    </View>
                </View>
            </Modal>

            {/* ── Regenerate Backup Codes Modal ── */}
            <Modal
                visible={regenModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setRegenModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        {regenStep === 'codes' ? (
                            <>
                                <Text style={styles.modalTitle}>New Backup Recovery Codes</Text>
                                <Text style={styles.modalDesc}>
                                    Previous backup codes are now deactivated. Copy or download these new codes.
                                </Text>

                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                                    {regenCodes.map((code, idx) => (
                                        <View
                                            key={`${code}-${idx}`}
                                            style={{
                                                width: '48%',
                                                paddingVertical: 8,
                                                paddingHorizontal: 10,
                                                borderRadius: 8,
                                                borderWidth: 1,
                                                borderColor: themeColors.border,
                                                backgroundColor: themeColors.bg,
                                                alignItems: 'center',
                                            }}
                                        >
                                            <Text selectable style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: '700', color: themeColors.text }}>
                                                {code}
                                            </Text>
                                        </View>
                                    ))}
                                </View>

                                <View style={[styles.modalBtnRow, { marginBottom: 10 }]}>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => handleCopyBackupCodes(regenCodes)}
                                    >
                                        <Text style={styles.modalCancelText}>Copy Codes</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => handleDownloadBackupCodes(regenCodes)}
                                    >
                                        <Text style={styles.modalCancelText}>Download (.txt)</Text>
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity
                                    style={styles.modalSubmitBtn}
                                    onPress={() => setRegenModalVisible(false)}
                                >
                                    <Text style={styles.modalSubmitText}>Done</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <Text style={styles.modalTitle}>Regenerate Backup Codes</Text>
                                <Text style={styles.modalDesc}>
                                    Enter a 6-digit code from your authenticator app. This will invalidate all existing backup codes.
                                </Text>

                                <TextInput
                                    style={[styles.textInput, { textAlign: 'center', letterSpacing: 4, fontSize: 18 }]}
                                    value={regenCode}
                                    onChangeText={setRegenCode}
                                    placeholder="000000"
                                    keyboardType="number-pad"
                                    maxLength={6}
                                    placeholderTextColor={themeColors.textMuted}
                                />

                                <View style={styles.modalBtnRow}>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => setRegenModalVisible(false)}
                                    >
                                        <Text style={styles.modalCancelText}>Cancel</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.modalSubmitBtn}
                                        onPress={handleRegenerateBackupCodes}
                                        disabled={regenLoading}
                                    >
                                        {regenLoading ? (
                                            <ActivityIndicator size="small" color="#ffffff" />
                                        ) : (
                                            <Text style={styles.modalSubmitText}>Regenerate</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </>
                        )}
                    </View>
                </View>
            </Modal>

            {/* ── Disable 2FA Modal ── */}
            <Modal
                visible={disableModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setDisableModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Disable Two-Factor Auth</Text>
                        <Text style={styles.modalDesc}>
                            Enter the 6-digit code from your authenticator app to confirm turning off 2FA.
                        </Text>

                        <TextInput
                            style={[styles.textInput, { textAlign: 'center', letterSpacing: 4, fontSize: 18, marginBottom: 14 }]}
                            value={disableCode}
                            onChangeText={setDisableCode}
                            placeholder="000000"
                            keyboardType="number-pad"
                            maxLength={6}
                            placeholderTextColor={themeColors.textMuted}
                        />

                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setDisableModalVisible(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalSubmitBtn, { backgroundColor: '#ef4444' }]}
                                onPress={handleDisableMfa}
                                disabled={disableLoading}
                            >
                                {disableLoading ? (
                                    <ActivityIndicator size="small" color="#ffffff" />
                                ) : (
                                    <Text style={styles.modalSubmitText}>Disable 2FA</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
