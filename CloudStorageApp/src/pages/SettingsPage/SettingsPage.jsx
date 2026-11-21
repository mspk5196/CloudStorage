import React, { useState, useEffect } from 'react';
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
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { HOST_IP } from '../../utils/env';
import { authService } from '../../services/authService';
import { getStyles } from './SettingsPage.styles';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const { themeColors, themePreference, setThemePreference } = useTheme();
    const styles = getStyles(themeColors);

    // MFA States
    const [mfaStatus, setMfaStatus] = useState({ enabled: false, backupCodesCount: 0 });

    // Setup Modal
    const [setupModalVisible, setSetupModalVisible] = useState(false);
    const [setupData, setSetupData] = useState(null);
    const [setupCode, setSetupCode] = useState('');
    const [setupStep, setSetupStep] = useState('qr'); // 'qr' | 'codes'
    const [newBackupCodes, setNewBackupCodes] = useState([]);
    const [setupLoading, setSetupLoading] = useState(false);

    // Regenerate Modal
    const [regenModalVisible, setRegenModalVisible] = useState(false);
    const [regenCode, setRegenCode] = useState('');
    const [regenStep, setRegenStep] = useState('input'); // 'input' | 'codes'
    const [regenBackupCodes, setRegenBackupCodes] = useState([]);
    const [regenLoading, setRegenLoading] = useState(false);

    // Disable Modal
    const [disableModalVisible, setDisableModalVisible] = useState(false);
    const [disableCode, setDisableCode] = useState('');
    const [disableLoading, setDisableLoading] = useState(false);

    const loadMfaStatus = async () => {
        try {
            const data = await authService.getMFAStatus();
            if (data) {
                setMfaStatus({
                    enabled: data.mfa_enabled === true,
                    backupCodesCount: data.backup_codes_count ?? (data.has_backup_codes ? 8 : 0),
                });
            }
        } catch (err) {
            console.log('Failed to fetch MFA status:', err.message);
        }
    };

    useEffect(() => {
        loadMfaStatus();
    }, []);

    const handleStartMfaSetup = async () => {
        setSetupModalVisible(true);
        setSetupLoading(true);
        setSetupStep('qr');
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
            const res = await authService.confirmMFA(setupCode.trim());
            const codes = res.backup_codes || [];
            setNewBackupCodes(codes);
            setSetupStep('codes');
            setMfaStatus({ enabled: true, backupCodesCount: codes.length });
        } catch (err) {
            Alert.alert('Verification Failed', err.message || 'Incorrect code');
        } finally {
            setSetupLoading(false);
        }
    };

    const handleStartRegenCodes = () => {
        setRegenModalVisible(true);
        setRegenLoading(false);
        setRegenStep('input');
        setRegenCode('');
        setRegenBackupCodes([]);
    };

    const handleConfirmRegenCodes = async () => {
        if (!regenCode.trim()) {
            Alert.alert('Validation Error', 'Please enter your 6-digit authenticator code.');
            return;
        }
        try {
            setRegenLoading(true);
            const res = await authService.regenerateBackupCodes(regenCode.trim());
            const codes = res.backup_codes || [];
            setRegenBackupCodes(codes);
            setRegenStep('codes');
            setMfaStatus(prev => ({ ...prev, backupCodesCount: codes.length }));
        } catch (err) {
            Alert.alert('Error', err.message || 'Failed to regenerate backup codes');
        } finally {
            setRegenLoading(false);
        }
    };

    const handleStartDisableMfa = () => {
        setDisableModalVisible(true);
        setDisableLoading(false);
        setDisableCode('');
    };

    const handleConfirmDisableMfa = async () => {
        if (!disableCode.trim()) {
            Alert.alert('Validation Error', 'Please enter your 6-digit code or recovery code.');
            return;
        }
        try {
            setDisableLoading(true);
            await authService.disableMFA(disableCode.trim());
            setDisableModalVisible(false);
            setMfaStatus({ enabled: false, backupCodesCount: 0 });
            Alert.alert('Success', 'Two-Factor Authentication has been disabled.');
        } catch (err) {
            Alert.alert('Disable Failed', err.message || 'Incorrect code');
        } finally {
            setDisableLoading(false);
        }
    };

    const handleLogout = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out of MyStor?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
        ]);
    };

    const secondaryEmail = user?.extra?.secondary_email || user?.extra?.secondary_mail || user?.secondary_email;
    const isSecondaryVerified = user?.extra?.secondary_email_verified || user?.extra?.secondary_mail_verified;

    const userInitial = (user?.name?.trim() || user?.username?.trim() || user?.email?.trim() || 'U')
        .charAt(0)
        .toUpperCase();

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
                <View style={styles.headerTopRow}>
                    <View>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Icon name="cog-outline" size={22} color={themeColors.primary} style={{ marginRight: 8 }} />
                            <Text style={styles.headerTitle}>Account & Settings</Text>
                        </View>
                        <Text style={styles.headerSubtitle}>Manage profile, security & preferences</Text>
                    </View>
                    <View style={styles.authStatusBadge}>
                        <View style={styles.authStatusDot} />
                        <Text style={styles.authStatusText}>Connected</Text>
                    </View>
                </View>
            </View>

            {/* Profile Card */}
            <View style={styles.profileCard}>
                <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>{userInitial}</Text>
                </View>
                <View style={styles.profileDetails}>
                    <Text style={styles.userName}>{user?.name || user?.username || 'MyStor User'}</Text>
                    {user?.email ? (
                        <Text style={styles.userEmail}>{user.email}</Text>
                    ) : null}
                    <Text style={styles.serviceTag}>● MSPK Auth Connected</Text>
                </View>
            </View>

            {/* Account Details (Real Data Only) */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Account Details</Text>
                <View style={styles.card}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Account ID</Text>
                        <Text style={styles.infoValue} numberOfLines={1} ellipsizeMode="middle">
                            {user?.id || user?.userId || user?.auth_user_id || '—'}
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Username</Text>
                        <Text style={styles.infoValue}>
                            {user?.username ? `@${user.username}` : 'Not set'}
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Primary Email</Text>
                        <Text style={styles.infoValue}>
                            {user?.email || '—'}
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Recovery Email</Text>
                        {secondaryEmail ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={styles.infoValue}>{secondaryEmail}</Text>
                                <View style={isSecondaryVerified ? styles.badgeSuccess : styles.badgeWarning}>
                                    <Text style={isSecondaryVerified ? styles.badgeSuccessText : styles.badgeWarningText}>
                                        {isSecondaryVerified ? 'Verified' : 'Pending'}
                                    </Text>
                                </View>
                            </View>
                        ) : (
                            <Text style={[styles.infoValue, { color: themeColors.textMuted }]}>Not configured</Text>
                        )}
                    </View>
                </View>
            </View>

            {/* Security & 2FA */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Security & Authentication</Text>
                <View style={styles.card}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Two-Factor Authentication</Text>
                        <View style={mfaStatus.enabled ? styles.badgeSuccess : styles.badgeWarning}>
                            <Text style={mfaStatus.enabled ? styles.badgeSuccessText : styles.badgeWarningText}>
                                {mfaStatus.enabled ? 'Enabled' : 'Disabled'}
                            </Text>
                        </View>
                    </View>

                    {mfaStatus.enabled ? (
                        <View>
                            <View style={styles.divider} />
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Backup Codes</Text>
                                <Text style={styles.infoValue}>
                                    {mfaStatus.backupCodesCount} remaining
                                </Text>
                            </View>

                            <View style={styles.mfaBtnRow}>
                                <TouchableOpacity
                                    style={styles.mfaSmallBtn}
                                    onPress={handleStartRegenCodes}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.mfaSmallBtnText}>Regenerate Codes</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.mfaSmallBtn, styles.mfaDangerBtn]}
                                    onPress={handleStartDisableMfa}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.mfaSmallBtnText, styles.mfaDangerBtnText]}>Disable 2FA</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={styles.mfaPrimaryBtn}
                            onPress={handleStartMfaSetup}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.mfaPrimaryBtnText}>Enable 2FA</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Theme Selector (Real Functional Feature) */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>App Appearance</Text>
                <View style={styles.card}>
                    <Text style={[styles.infoLabel, { marginBottom: 10 }]}>Theme Mode</Text>
                    <View style={styles.themeSelectorRow}>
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

            {/* Application & Server Info (Real Data Only) */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Application & Network</Text>
                <View style={styles.card}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Application</Text>
                        <Text style={styles.infoValue}>MyStor Mobile</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Version</Text>
                        <Text style={styles.infoValue}>1.0.0</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Server Endpoint</Text>
                        <Text style={styles.infoValue}>{HOST_IP}</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Provider</Text>
                        <Text style={styles.infoValue}>MSPK Apps™</Text>
                    </View>
                </View>
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
                <Text style={styles.logoutBtnText}>Sign Out</Text>
            </TouchableOpacity>

            <Text style={styles.versionText}>MyStor © 2026 MSPK Apps. All rights reserved.</Text>

            {/* ── Setup MFA Modal ── */}
            <Modal
                visible={setupModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setSetupModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>
                            {setupStep === 'qr' ? 'Setup 2FA' : 'Save Recovery Codes'}
                        </Text>
                        
                        {setupStep === 'qr' ? (
                            <View>
                                <Text style={styles.modalSubtitle}>
                                    Scan this QR code in your authenticator app, then enter the 6-digit code:
                                </Text>

                                {setupLoading && !setupData ? (
                                    <ActivityIndicator color={themeColors.primary} style={{ marginVertical: 20 }} />
                                ) : setupData?.qr_code ? (
                                    <View style={{ alignItems: 'center', marginVertical: 8 }}>
                                        <View style={{ backgroundColor: '#fff', padding: 8, borderRadius: 8 }}>
                                            <Image
                                                source={{ uri: setupData.qr_code }}
                                                style={{ width: 150, height: 150 }}
                                                resizeMode="contain"
                                            />
                                        </View>
                                    </View>
                                ) : null}

                                {setupData?.secret ? (
                                    <View style={{ alignItems: 'center', marginBottom: 12 }}>
                                        <Text style={{ fontSize: 11, color: themeColors.textSecondary, marginBottom: 2 }}>
                                            Secret key (tap & hold):
                                        </Text>
                                        <Text selectable={true} style={{ fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: 13, color: themeColors.primary, fontWeight: 'bold' }}>
                                            {setupData.secret}
                                        </Text>
                                    </View>
                                ) : null}

                                <TextInput
                                    style={styles.modalInput}
                                    placeholder="123456"
                                    placeholderTextColor={themeColors.textMuted}
                                    keyboardType="number-pad"
                                    maxLength={8}
                                    value={setupCode}
                                    onChangeText={setSetupCode}
                                />

                                <View style={styles.modalBtnRow}>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => setSetupModalVisible(false)}
                                        disabled={setupLoading}
                                    >
                                        <Text style={styles.modalCancelBtnText}>Cancel</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.modalConfirmBtn}
                                        onPress={handleConfirmMfaSetup}
                                        disabled={setupLoading}
                                    >
                                        {setupLoading ? (
                                            <ActivityIndicator color="#fff" size="small" />
                                        ) : (
                                            <Text style={styles.modalConfirmBtnText}>Activate</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <View>
                                <Text style={styles.modalSubtitle}>
                                    Save these one-time recovery codes in a safe place. They will not be displayed again:
                                </Text>

                                <View style={styles.backupGrid}>
                                    {newBackupCodes.map((code, idx) => (
                                        <View key={idx} style={styles.backupItem}>
                                            <Text selectable={true} style={styles.backupText}>{code}</Text>
                                        </View>
                                    ))}
                                </View>

                                <TouchableOpacity
                                    style={[styles.modalConfirmBtn, { alignItems: 'center', marginTop: 8 }]}
                                    onPress={() => setSetupModalVisible(false)}
                                >
                                    <Text style={styles.modalConfirmBtnText}>Done</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            {/* ── Regenerate Codes Modal ── */}
            <Modal
                visible={regenModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setRegenModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>
                            {regenStep === 'input' ? 'Regenerate Backup Codes' : 'New Backup Codes'}
                        </Text>

                        {regenStep === 'input' ? (
                            <View>
                                <Text style={styles.modalSubtitle}>
                                    This will invalidate existing backup codes. Enter your 6-digit authenticator code to proceed:
                                </Text>

                                <TextInput
                                    style={styles.modalInput}
                                    placeholder="123456"
                                    placeholderTextColor={themeColors.textMuted}
                                    keyboardType="number-pad"
                                    maxLength={8}
                                    value={regenCode}
                                    onChangeText={setRegenCode}
                                />

                                <View style={styles.modalBtnRow}>
                                    <TouchableOpacity
                                        style={styles.modalCancelBtn}
                                        onPress={() => setRegenModalVisible(false)}
                                        disabled={regenLoading}
                                    >
                                        <Text style={styles.modalCancelBtnText}>Cancel</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.modalConfirmBtn}
                                        onPress={handleConfirmRegenCodes}
                                        disabled={regenLoading}
                                    >
                                        {regenLoading ? (
                                            <ActivityIndicator color="#fff" size="small" />
                                        ) : (
                                            <Text style={styles.modalConfirmBtnText}>Generate</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <View>
                                <Text style={styles.modalSubtitle}>
                                    Your new backup codes are below. Store them in a safe place:
                                </Text>

                                <View style={styles.backupGrid}>
                                    {regenBackupCodes.map((code, idx) => (
                                        <View key={idx} style={styles.backupItem}>
                                            <Text selectable={true} style={styles.backupText}>{code}</Text>
                                        </View>
                                    ))}
                                </View>

                                <TouchableOpacity
                                    style={[styles.modalConfirmBtn, { alignItems: 'center', marginTop: 8 }]}
                                    onPress={() => setRegenModalVisible(false)}
                                >
                                    <Text style={styles.modalConfirmBtnText}>Done</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            {/* ── Disable MFA Modal ── */}
            <Modal
                visible={disableModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setDisableModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={[styles.modalTitle, { color: '#ef4444' }]}>
                            Disable Two-Factor Authentication
                        </Text>

                        <Text style={styles.modalSubtitle}>
                            Enter your 6-digit authenticator code or recovery code to confirm disabling:
                        </Text>

                        <TextInput
                            style={styles.modalInput}
                            placeholder="123456 or recovery code"
                            placeholderTextColor={themeColors.textMuted}
                            value={disableCode}
                            onChangeText={setDisableCode}
                            autoCapitalize="none"
                        />

                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setDisableModalVisible(false)}
                                disabled={disableLoading}
                            >
                                <Text style={styles.modalCancelBtnText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalConfirmBtn, { backgroundColor: '#ef4444' }]}
                                onPress={handleConfirmDisableMfa}
                                disabled={disableLoading}
                            >
                                {disableLoading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Text style={styles.modalConfirmBtnText}>Disable</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    </SafeAreaView>
    );
}
