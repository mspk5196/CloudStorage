import React from 'react';
import {
    Text,
    View,
    TouchableOpacity,
    Alert,
    ScrollView,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { styles } from './SettingsPage.styles';

export default function SettingsPage() {
    const { user, logout } = useAuth();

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
                <Text style={styles.sectionTitle}>Preferences</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.menuItem}>
                        <Text style={styles.menuText}>🌙 Dark Mode</Text>
                        <Text style={styles.menuValue}>Enabled</Text>
                    </TouchableOpacity>
                    <View style={styles.divider} />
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
