import React from 'react';
import {
    Text,
    View,
    TouchableOpacity,
    Alert,
    ScrollView,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { HOST_IP } from '../../utils/env';
import { getStyles } from './SettingsPage.styles';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const { themeColors, themePreference, setThemePreference } = useTheme();
    const styles = getStyles(themeColors);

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
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Account & Settings</Text>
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
                            <Text style={[styles.themeChipText, themePreference === 'system' && styles.activeThemeChipText]}>
                                📱 System
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.themeChip, themePreference === 'light' && styles.activeThemeChip]}
                            onPress={() => setThemePreference('light')}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.themeChipText, themePreference === 'light' && styles.activeThemeChipText]}>
                                ☀️ Light
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.themeChip, themePreference === 'dark' && styles.activeThemeChip]}
                            onPress={() => setThemePreference('dark')}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.themeChipText, themePreference === 'dark' && styles.activeThemeChipText]}>
                                🌙 Dark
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
        </ScrollView>
    );
}
