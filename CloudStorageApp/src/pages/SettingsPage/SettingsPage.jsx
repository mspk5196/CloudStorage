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
    const [profileSaving, setProfileSaving] = useState(false);
    const [pwdSending, setPwdSending] = useState(false);
    const [copiedId, setCopiedId] = useState(false);

    // MFA States
    const [mfaStatus, setMfaStatus] = useState({ enabled: false, backupCodesCount: 0 });
    const [setupModalVisible, setSetupModalVisible] = useState(false);
    const [setupData, setSetupData] = useState(null);
    const [setupCode, setSetupCode] = useState('');
    const [setupLoading, setSetupLoading] = useState(false);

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
                setSecondaryEmail(extra.secondary_mail || extra.secondary_email || '');
                setIsSecondaryVerified(extra.secondary_mail_verified === true || extra.secondary_email_verified === true);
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
        try {
            setProfileSaving(true);
            const updates = {
                name: name.trim(),
                username: username.trim(),
                secondary_mail: secondaryEmail.trim(),
            };
            const updated = await authService.updateProfile(updates);
            if (setUser && updated) {
                setUser(prev => ({ ...prev, ...updated }));
            }
            Alert.alert('Profile Updated', 'Your profile changes have been saved successfully.');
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
    const handleStartMfaSetup = async () => {
        setSetupModalVisible(true);
        setSetupLoading(true);
        setSetupCode('');
        setSetupData(null);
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
            await authService.confirmMFA(setupCode.trim());
            setSetupModalVisible(false);
            setMfaStatus({ enabled: true, backupCodesCount: 8 });
            Alert.alert('2FA Enabled', 'Two-Factor Authentication is now active on your account.');
        } catch (err) {
            Alert.alert('Verification Failed', err.message || 'Incorrect code');
        } finally {
            setSetupLoading(false);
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
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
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
                                style={styles.textInput}
                                value={name}
                                onChangeText={setName}
                                placeholder="Your full name"
                                placeholderTextColor={themeColors.textMuted}
                            />
                        </View>

                        {/* Username */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Username</Text>
                            <TextInput
                                style={styles.textInput}
                                value={username}
                                onChangeText={setUsername}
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
                                style={styles.textInput}
                                value={secondaryEmail}
                                onChangeText={setSecondaryEmail}
                                placeholder="recovery@example.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                placeholderTextColor={themeColors.textMuted}
                            />
                        </View>

                        {/* Save Button */}
                        <TouchableOpacity
                            style={styles.saveBtn}
                            onPress={handleSaveProfile}
                            disabled={profileSaving}
                            activeOpacity={0.8}
                        >
                            {profileSaving ? (
                                <ActivityIndicator size="small" color="#ffffff" />
                            ) : (
                                <>
                                    <Icon name="content-save-outline" size={16} color="#ffffff" style={{ marginRight: 8 }} />
                                    <Text style={styles.saveBtnText}>Save Profile Changes</Text>
                                </>
                            )}
                        </TouchableOpacity>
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

                                <TouchableOpacity
                                    style={[styles.actionOutlineBtn, { borderColor: '#ef4444' }]}
                                    onPress={() => setDisableModalVisible(true)}
                                    activeOpacity={0.7}
                                >
                                    <Icon name="shield-off-outline" size={16} color="#ef4444" style={{ marginRight: 8 }} />
                                    <Text style={[styles.actionOutlineBtnText, { color: '#ef4444' }]}>Disable 2FA</Text>
                                </TouchableOpacity>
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

                {/* ── 5. Account Info (Mirroring Web) ── */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="information-outline" size={20} color={themeColors.primary} />
                        </View>
                        <View style={styles.sectionHeaderTextGroup}>
                            <Text style={styles.sectionTitle}>Account Info</Text>
                            <Text style={styles.sectionDesc}>Read-only platform details</Text>
                        </View>
                    </View>

                    <View style={styles.sectionBody}>
                        <View style={styles.metaRow}>
                            <Text style={styles.metaLabel}>Account ID</Text>
                            <TouchableOpacity
                                style={styles.copyBox}
                                onPress={handleCopyAccountId}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.copyBoxText} numberOfLines={1}>
                                    {accountId.length > 18 ? `${accountId.substring(0, 16)}...` : accountId}
                                </Text>
                                <Icon
                                    name={copiedId ? 'check' : 'content-copy'}
                                    size={13}
                                    color={copiedId ? '#10b981' : themeColors.primary}
                                />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.metaRow}>
                            <Text style={styles.metaLabel}>Auth Provider</Text>
                            <Text style={styles.metaValue}>MSPK Auth Service</Text>
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.metaRow}>
                            <Text style={styles.metaLabel}>Cloud Service</Text>
                            <Text style={styles.metaValue}>MyStor Cloud v1.0</Text>
                        </View>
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
