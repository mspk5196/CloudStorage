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
import { getStyles } from './SettingsPage.styles';

export default function SettingsPage() {
    const { user, logout } = useAuth();
    const { themeColors, themePreference, setThemePreference, isDark } = useTheme();
    const styles = getStyles(themeColors);

    const handleLogout = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out of MSPK Cloud?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
        ]);
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Account & Settings</Text>
            </View>

            <View style={styles.profileCard}>
                <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>
                        {user?.name ? user.name.charAt(0).toUpperCase() : '👤'}
                    </Text>
                </View>
                <View style={styles.profileDetails}>
                    <Text style={styles.userName}>{user?.name || 'MSPK Cloud User'}</Text>
                    <Text style={styles.userEmail}>{user?.email || 'user@mspkapps.in'}</Text>
                    <Text style={styles.serviceTag}>MSPK Auth Connected</Text>
                </View>
            </View>

            {/* Theme Selector */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>App Appearance</Text>
                <View style={styles.card}>
                    <Text style={[styles.menuText, { marginBottom: 8 }]}>Theme Mode</Text>
                    <View style={styles.themeSelectorRow}>
                        <TouchableOpacity
                            style={[styles.themeChip, themePreference === 'system' && styles.activeThemeChip]}
                            onPress={() => setThemePreference('system')}
                        >
                            <Text style={[styles.themeChipText, themePreference === 'system' && styles.activeThemeChipText]}>
                                📱 System
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.themeChip, themePreference === 'light' && styles.activeThemeChip]}
                            onPress={() => setThemePreference('light')}
                        >
                            <Text style={[styles.themeChipText, themePreference === 'light' && styles.activeThemeChipText]}>
                                ☀️ Light
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.themeChip, themePreference === 'dark' && styles.activeThemeChip]}
                            onPress={() => setThemePreference('dark')}
                        >
                            <Text style={[styles.themeChipText, themePreference === 'dark' && styles.activeThemeChipText]}>
                                🌙 Dark
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Storage Quota</Text>
                <View style={styles.card}>
                    <View style={styles.quotaRow}>
                        <Text style={styles.quotaText}>173 GB of 1000 GB Used</Text>
                        <Text style={styles.quotaPercent}>17%</Text>
                    </View>
                    <View style={styles.progressBg}>
                        <View style={[styles.progressFill, { width: '17%' }]} />
                    </View>
                </View>
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Preferences & Security</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.menuItem}>
                        <Text style={styles.menuText}>🔐 Security & Tokens</Text>
                        <Text style={styles.menuArrow}>›</Text>
                    </TouchableOpacity>
                    <View style={styles.divider} />
                    <TouchableOpacity style={styles.menuItem}>
                        <Text style={styles.menuText}>🌐 API Connection</Text>
                        <Text style={styles.menuValue}>Local / Cloud</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <Text style={styles.logoutBtnText}>Sign Out</Text>
            </TouchableOpacity>

            <Text style={styles.versionText}>MSPK Cloud Mobile App v1.0.0</Text>
        </ScrollView>
    );
}
