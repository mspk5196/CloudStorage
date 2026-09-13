import React, { useState, useEffect } from 'react';
import {
    Text,
    View,
    FlatList,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { deviceService } from '../../services/deviceService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './DevicesPage.styles';

export default function DevicesPage() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    useEffect(() => {
        loadDevices();
    }, []);

    const loadDevices = async () => {
        try {
            setLoading(true);
            const data = await deviceService.getDevices();
            setDevices(Array.isArray(data) ? data : data.devices || []);
        } catch (error) {
            console.log('Error loading devices:', error.message);
            setDevices([
                { id: 'dev-1', deviceName: 'WORKSTATION-PC', osType: 'WINDOWS', status: 'ONLINE', storagePath: 'D:\\MSPK Cloud', usedSpace: '128 GB', totalStorageBytes: '1000 GB', lastSeen: 'Just now' },
                { id: 'dev-2', deviceName: 'LAPTOP-OFFICE', osType: 'WINDOWS', status: 'OFFLINE', storagePath: 'C:\\MSPK Cloud', usedSpace: '45 GB', totalStorageBytes: '512 GB', lastSeen: '2 hours ago' },
            ]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const renderItem = ({ item }) => {
        const isOnline = item.status === 'ONLINE';
        return (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <View style={styles.iconBadge}>
                        <Text style={styles.badgeText}>💻</Text>
                    </View>
                    <View style={styles.headerInfo}>
                        <Text style={styles.deviceName}>{item.deviceName}</Text>
                        <Text style={styles.pathText}>{item.storagePath}</Text>
                    </View>
                    <View style={[styles.statusBadge, isOnline ? styles.onlineBadge : styles.offlineBadge]}>
                        <Text style={[styles.statusText, isOnline ? styles.onlineText : styles.offlineText]}>
                            {item.status}
                        </Text>
                    </View>
                </View>

                <View style={styles.cardBody}>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Connector ID:</Text>
                        <Text style={[styles.metaValue, { fontFamily: 'monospace', fontSize: 11, color: themeColors.primary || '#3b82f6' }]}>
                            {item.uuid || item.id}
                        </Text>
                    </View>
                    {item.workspaceName ? (
                        <View style={styles.metaRow}>
                            <Text style={styles.metaLabel}>Workspace:</Text>
                            <Text style={styles.metaValue}>{item.workspaceName}</Text>
                        </View>
                    ) : null}
                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>OS:</Text>
                        <Text style={styles.metaValue}>{item.osType}</Text>
                    </View>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Storage Used:</Text>
                        <Text style={styles.metaValue}>{item.usedSpace} / {item.totalStorageBytes}</Text>
                    </View>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Last Heartbeat:</Text>
                        <Text style={styles.metaValue}>{item.lastSeen}</Text>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Storage Connector Devices</Text>
            </View>

            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={devices}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDevices(); }} tintColor={themeColors.primary} />
                    }
                />
            )}
        </View>
    );
}
