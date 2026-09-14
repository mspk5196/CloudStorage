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
            setDevices([]);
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
                        <Text style={styles.pathText}>{item.storagePath || '—'}</Text>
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

                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Platform:</Text>
                        <Text style={styles.metaValue}>{item.osType || 'WINDOWS'}</Text>
                    </View>

                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Storage:</Text>
                        <Text style={styles.metaValue}>
                            {item.usedSpace ? `${item.usedSpace} / ${item.totalStorageBytes || '—'}` : item.totalStorageBytes || '—'}
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Storage Devices</Text>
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
                    contentContainerStyle={[styles.listContent, devices.length === 0 && { flex: 1, justifyContent: 'center' }]}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyIcon}>💻</Text>
                            <Text style={styles.emptyTitle}>No Devices Connected</Text>
                            <Text style={styles.emptySubtitle}>
                                Install the MyStor Desktop Connector on your machine to link it as a storage node.
                            </Text>
                        </View>
                    }
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDevices(); }} tintColor={themeColors.primary} />
                    }
                />
            )}
        </View>
    );
}
