import React, { useState, useEffect, useCallback } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { deviceService } from '../../services/deviceService';
import { nativeFileService } from '../../services/nativeFileService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './DevicesPage.styles';

export default function DevicesPage() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState('ALL'); // 'ALL' | 'ONLINE' | 'OFFLINE'
    const [copiedId, setCopiedId] = useState(null);
    const [showGuide, setShowGuide] = useState(false);
    const [unlinkingId, setUnlinkingId] = useState(null);

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const loadDevices = useCallback(async () => {
        try {
            setLoading(true);
            const data = await deviceService.getDevices();
            setDevices(Array.isArray(data) ? data : []);
        } catch (error) {
            console.log('Error loading devices:', error.message);
            setDevices([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadDevices();
    }, [loadDevices]);

    const handleCopyId = async (id, uuid) => {
        const textToCopy = uuid || id;
        try {
            await nativeFileService.copyToClipboard(textToCopy);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 2000);
        } catch (e) {
            console.error('Error copying device ID:', e);
        }
    };

    const handleUnlink = (device) => {
        Alert.alert(
            'Unlink Storage Device',
            `Are you sure you want to unlink "${device.deviceName}" from "${device.workspaceName}"? The storage node will no longer accept sync requests.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Unlink',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setUnlinkingId(device.id);
                            await deviceService.deleteDevice(device.id, device.workspaceId);
                            loadDevices();
                        } catch (err) {
                            Alert.alert('Error', err.message || 'Failed to unlink device');
                        } finally {
                            setUnlinkingId(null);
                        }
                    },
                },
            ]
        );
    };

    const getPlatformIcon = (osType) => {
        const os = (osType || '').toUpperCase();
        if (os.includes('WIN')) return { name: 'microsoft-windows', color: '#00a4ef', bg: 'rgba(0, 164, 239, 0.12)' };
        if (os.includes('MAC') || os.includes('DARWIN') || os.includes('APPLE')) return { name: 'apple', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)' };
        if (os.includes('LINUX') || os.includes('UBUNTU')) return { name: 'linux', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' };
        if (os.includes('ANDR')) return { name: 'android', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' };
        return { name: 'server', color: themeColors.primaryLight, bg: themeColors.accent };
    };

    const filteredDevices = devices.filter((d) => {
        if (filter === 'ONLINE') return d.status === 'ONLINE';
        if (filter === 'OFFLINE') return d.status !== 'ONLINE';
        return true;
    });

    const onlineCount = devices.filter((d) => d.status === 'ONLINE').length;
    const offlineCount = devices.length - onlineCount;

    const renderItem = ({ item }) => {
        const isOnline = item.status === 'ONLINE';
        const platform = getPlatformIcon(item.osType);
        const isCopied = copiedId === item.id;
        const isUnlinking = unlinkingId === item.id;

        const barColor = item.usedPercent > 90 ? '#ef4444' : item.usedPercent > 70 ? '#f59e0b' : themeColors.primary;

        return (
            <View style={styles.card}>
                {/* Header */}
                <View style={styles.cardHeader}>
                    <View style={[styles.platformBadge, { backgroundColor: platform.bg }]}>
                        <Icon name={platform.name} size={24} color={platform.color} />
                    </View>
                    <View style={styles.headerInfo}>
                        <Text style={styles.deviceName} numberOfLines={1}>{item.deviceName}</Text>
                        <View style={styles.workspaceBadge}>
                            <Icon name="briefcase-outline" size={13} color={themeColors.textMuted} />
                            <Text style={styles.workspaceText} numberOfLines={1}>{item.workspaceName}</Text>
                        </View>
                    </View>
                    <View style={[styles.statusBadge, isOnline ? styles.onlineBadge : styles.offlineBadge]}>
                        <View style={[styles.statusDot, isOnline ? styles.onlineDot : styles.offlineDot]} />
                        <Text style={[styles.statusText, isOnline ? styles.onlineText : styles.offlineText]}>
                            {item.status}
                        </Text>
                    </View>
                </View>

                {/* Storage Capacity Bar */}
                <View style={styles.storageSection}>
                    <View style={styles.storageHeader}>
                        <View style={styles.storageLabelRow}>
                            <Icon name="harddisk" size={14} color={themeColors.textMuted} />
                            <Text style={styles.storageLabel}>Storage Usage</Text>
                        </View>
                        <Text style={styles.storageValue}>
                            {item.usedSpaceFormatted} / {item.totalSpaceFormatted}
                        </Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${item.usedPercent}%`, backgroundColor: barColor }]} />
                    </View>
                    <View style={styles.storageFooter}>
                        <Text style={styles.storagePathText} numberOfLines={1} ellipsizeMode="middle">
                            {item.storagePath}
                        </Text>
                        <Text style={styles.storagePercentText}>
                            {item.usedPercent}% used
                        </Text>
                    </View>
                </View>

                {/* Metadata */}
                <View style={styles.metaSection}>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Connector UUID</Text>
                        <TouchableOpacity
                            style={styles.copyIdContainer}
                            onPress={() => handleCopyId(item.id, item.uuid)}
                            activeOpacity={0.7}
                        >
                            {isCopied ? (
                                <>
                                    <Text style={styles.copiedText}>Copied!</Text>
                                    <Icon name="check" size={14} color="#10b981" />
                                </>
                            ) : (
                                <>
                                    <Text style={styles.uuidText} numberOfLines={1}>
                                        {item.uuid ? `${item.uuid.substring(0, 14)}...` : item.id}
                                    </Text>
                                    <Icon name="content-copy" size={13} color={themeColors.primaryLight} />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>

                    <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>Last Heartbeat</Text>
                        <Text style={styles.lastSeenText}>{item.lastSeen}</Text>
                    </View>
                </View>

                {/* Unlink Action */}
                <View style={styles.cardActionRow}>
                    <TouchableOpacity
                        style={styles.unlinkBtn}
                        onPress={() => handleUnlink(item)}
                        disabled={isUnlinking}
                        activeOpacity={0.7}
                    >
                        {isUnlinking ? (
                            <ActivityIndicator size="small" color="#ef4444" />
                        ) : (
                            <>
                                <Icon name="link-off" size={14} color="#ef4444" />
                                <Text style={styles.unlinkBtnText}>Unlink Device</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTopRow}>
                    <View>
                        <View style={styles.headerTitleRow}>
                            <Icon name="laptop" size={24} color={themeColors.primary} style={styles.headerTitleIcon} />
                            <Text style={styles.headerTitle}>Storage Devices</Text>
                        </View>
                        <Text style={styles.headerSubtitle}>
                            {devices.length} {devices.length === 1 ? 'connector' : 'connectors'} registered
                        </Text>
                    </View>

                    <View style={styles.headerRightGroup}>
                        <TouchableOpacity
                            style={styles.headerIconBtn}
                            onPress={() => setShowGuide(!showGuide)}
                            activeOpacity={0.7}
                        >
                            <Icon
                                name={showGuide ? 'help-circle' : 'help-circle-outline'}
                                size={20}
                                color={themeColors.primaryLight}
                            />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.headerIconBtn}
                            onPress={loadDevices}
                            activeOpacity={0.7}
                        >
                            <Icon name="refresh" size={20} color={themeColors.primaryLight} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Quick Stats Pills */}
                <View style={styles.statsRow}>
                    <View style={styles.statPill}>
                        <View style={[styles.statDot, { backgroundColor: '#10b981' }]} />
                        <Text style={styles.statPillText}>{onlineCount} Online</Text>
                    </View>
                    <View style={styles.statPill}>
                        <View style={[styles.statDot, { backgroundColor: '#ef4444' }]} />
                        <Text style={styles.statPillText}>{offlineCount} Offline</Text>
                    </View>
                </View>
            </View>

            {/* Filter Tabs */}
            {devices.length > 0 && (
                <View style={styles.filterRow}>
                    <TouchableOpacity
                        style={[styles.filterChip, filter === 'ALL' && styles.filterChipActive]}
                        onPress={() => setFilter('ALL')}
                    >
                        <Text style={[styles.filterChipText, filter === 'ALL' && styles.filterChipTextActive]}>
                            All ({devices.length})
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.filterChip, filter === 'ONLINE' && styles.filterChipActive]}
                        onPress={() => setFilter('ONLINE')}
                    >
                        <Text style={[styles.filterChipText, filter === 'ONLINE' && styles.filterChipTextActive]}>
                            Online ({onlineCount})
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.filterChip, filter === 'OFFLINE' && styles.filterChipActive]}
                        onPress={() => setFilter('OFFLINE')}
                    >
                        <Text style={[styles.filterChipText, filter === 'OFFLINE' && styles.filterChipTextActive]}>
                            Offline ({offlineCount})
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* List */}
            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filteredDevices}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    ListHeaderComponent={
                        showGuide ? (
                            <View style={styles.guideCard}>
                                <View style={styles.guideHeader}>
                                    <View style={styles.guideTitleRow}>
                                        <Icon name="information-outline" size={20} color={themeColors.primaryLight} />
                                        <Text style={styles.guideTitle}>How to Link a Storage Node</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => setShowGuide(false)}>
                                        <Icon name="close" size={18} color={themeColors.textMuted} />
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.guideContent}>
                                    <View style={styles.guideStep}>
                                        <View style={styles.stepNumber}>
                                            <Text style={styles.stepNumberText}>1</Text>
                                        </View>
                                        <View style={styles.stepBody}>
                                            <Text style={styles.stepTitle}>Install Desktop Connector</Text>
                                            <Text style={styles.stepDesc}>
                                                Download and run the MyStor connector client on your PC, Mac, or Linux machine.
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.guideStep}>
                                        <View style={styles.stepNumber}>
                                            <Text style={styles.stepNumberText}>2</Text>
                                        </View>
                                        <View style={styles.stepBody}>
                                            <Text style={styles.stepTitle}>Start the Connector</Text>
                                            <Text style={styles.stepDesc}>Run the connector in your terminal:</Text>
                                            <Text selectable style={styles.codeSnippet}>node connector.js</Text>
                                        </View>
                                    </View>

                                    <View style={styles.guideStep}>
                                        <View style={styles.stepNumber}>
                                            <Text style={styles.stepNumberText}>3</Text>
                                        </View>
                                        <View style={styles.stepBody}>
                                            <Text style={styles.stepTitle}>Link to Workspace</Text>
                                            <Text style={styles.stepDesc}>
                                                Paste your Workspace ID or authenticate with your account credentials. The node will automatically appear here once online.
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        ) : null
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Icon name="laptop-off" size={56} color={themeColors.textMuted} style={{ opacity: 0.4 }} />
                            <Text style={styles.emptyTitle}>
                                {filter === 'ALL' ? 'No Storage Devices Connected' : `No ${filter.toLowerCase()} devices`}
                            </Text>
                            <Text style={styles.emptySubtitle}>
                                {filter === 'ALL'
                                    ? 'Install the MyStor Desktop Connector on your machine to link it as a storage node.'
                                    : 'There are currently no devices matching this status.'}
                            </Text>
                            {filter === 'ALL' && !showGuide && (
                                <TouchableOpacity
                                    style={[styles.filterChip, { marginTop: 16, backgroundColor: themeColors.primary, borderColor: themeColors.primary }]}
                                    onPress={() => setShowGuide(true)}
                                >
                                    <Text style={[styles.filterChipText, { color: '#ffffff' }]}>
                                        View Setup Guide
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => {
                                setRefreshing(true);
                                loadDevices();
                            }}
                            tintColor={themeColors.primary}
                        />
                    }
                />
            )}
        </SafeAreaView>
    );
}
