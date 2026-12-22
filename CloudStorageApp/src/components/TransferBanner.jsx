import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../context/ThemeContext';
import { useTransfers } from '../context/TransferContext';
import { formatBytes } from '../services/fileService';

export default function TransferBanner() {
    const insets = useSafeAreaInsets();
    const { themeColors } = useTheme();
    const { transfers, cancelTransfer, dismissTransfer } = useTransfers();
    const [collapsed, setCollapsed] = useState(false);

    // Show backgrounded uploads, all downloads, or completed/failed items not being viewed inside modal
    const visibleTransfers = transfers.filter(
        (t) => t.type === 'download' || t.backgrounded || t.status === 'COMPLETED' || t.status === 'FAILED'
    );

    if (visibleTransfers.length === 0) return null;

    const activeCount = visibleTransfers.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'PENDING').length;
    const primaryActive = visibleTransfers.find((t) => t.status === 'IN_PROGRESS' || t.status === 'PENDING');
    const primaryRemaining = primaryActive && primaryActive.totalBytes > 0
        ? Math.max(0, primaryActive.totalBytes - (primaryActive.transferredBytes || 0))
        : 0;

    return (
        <View
            pointerEvents="box-none"
            style={[
                styles.wrapper,
                {
                    bottom: Math.max(insets.bottom, 8) + 64,
                },
            ]}
        >
            <View
                style={[
                    styles.card,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderColor: themeColors.border || '#334155',
                    },
                ]}
            >
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setCollapsed((c) => !c)}
                    style={styles.header}
                >
                    <View style={styles.headerLeft}>
                        <Icon
                            name={activeCount > 0 ? 'swap-vertical-circle' : 'check-circle-outline'}
                            size={18}
                            color={activeCount > 0 ? (themeColors.primary || '#3b82f6') : '#10b981'}
                        />
                        <View style={{ flexShrink: 1 }}>
                            <Text style={[styles.headerTitle, { color: themeColors.text || '#fff' }]} numberOfLines={1}>
                                {activeCount > 0
                                    ? collapsed && primaryActive
                                        ? `${primaryActive.progress || 0}% · ${primaryActive.name}`
                                        : `Transferring ${activeCount} ${activeCount === 1 ? 'item' : 'items'}...`
                                    : 'Transfers complete'}
                            </Text>
                            {collapsed && primaryActive && (
                                <Text style={{ color: themeColors.textMuted || '#94a3b8', fontSize: 11 }}>
                                    {primaryActive.totalBytes > 0
                                        ? `${formatBytes(primaryRemaining)} remaining · Tap to view`
                                        : 'Tap to view progress'}
                                </Text>
                            )}
                        </View>
                    </View>
                    <Icon
                        name={collapsed ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={themeColors.textMuted || '#94a3b8'}
                    />
                </TouchableOpacity>

                {!collapsed && (
                    <View style={styles.list}>
                        {visibleTransfers.map((item) => {
                            const isActive = item.status === 'IN_PROGRESS' || item.status === 'PENDING';
                            const isDone = item.status === 'COMPLETED';
                            const isFailed = item.status === 'FAILED';
                            const remaining = Math.max(0, (item.totalBytes || 0) - (item.transferredBytes || 0));
                            const pct = Math.min(100, Math.max(0, item.progress || 0));

                            return (
                                <TouchableOpacity
                                    key={item.id}
                                    activeOpacity={item.type === 'upload' && isActive ? 0.75 : 1}
                                    onPress={() => {
                                        if (item.type === 'upload' && isActive) {
                                            DeviceEventEmitter.emit('TRIGGER_UPLOAD_FILE');
                                        }
                                    }}
                                    style={[
                                        styles.itemRow,
                                        { borderTopColor: themeColors.border || '#334155' },
                                    ]}
                                >
                                    <View style={styles.itemTop}>
                                        <Icon
                                            name={item.type === 'upload' ? 'cloud-upload-outline' : 'cloud-download-outline'}
                                            size={16}
                                            color={
                                                isDone
                                                    ? '#10b981'
                                                    : isFailed
                                                    ? '#ef4444'
                                                    : (themeColors.primary || '#3b82f6')
                                            }
                                            style={{ marginRight: 8 }}
                                        />
                                        <View style={{ flex: 1, marginRight: 8 }}>
                                            <Text
                                                style={[styles.itemName, { color: themeColors.text || '#fff' }]}
                                                numberOfLines={1}
                                            >
                                                {item.name}
                                            </Text>
                                            <Text style={[styles.itemMeta, { color: themeColors.textMuted || '#94a3b8' }]}>
                                                {isDone
                                                    ? `${item.type === 'upload' ? 'Uploaded' : 'Downloaded'}${item.totalBytes > 0 ? ` · ${formatBytes(item.totalBytes)}` : ''}`
                                                    : isFailed
                                                    ? (item.error || 'Transfer failed')
                                                    : item.totalBytes > 0
                                                    ? `${formatBytes(item.transferredBytes)} / ${formatBytes(item.totalBytes)} · ${formatBytes(remaining)} remaining`
                                                    : `${formatBytes(item.transferredBytes)} transferred...`}
                                            </Text>
                                        </View>

                                        {isActive ? (
                                            <View style={styles.itemRight}>
                                                <Text style={[styles.pctText, { color: themeColors.primary || '#3b82f6' }]}>
                                                    {pct}%
                                                </Text>
                                                <TouchableOpacity
                                                    onPress={() => cancelTransfer(item.id)}
                                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                >
                                                    <Icon name="close-circle-outline" size={18} color="#ef4444" />
                                                </TouchableOpacity>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                onPress={() => dismissTransfer(item.id)}
                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                            >
                                                <Icon name="close" size={16} color={themeColors.textMuted || '#94a3b8'} />
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {isActive && (
                                        <View style={[styles.track, { backgroundColor: themeColors.bg || '#0f172a' }]}>
                                            <View
                                                style={[
                                                    styles.fill,
                                                    {
                                                        width: `${pct}%`,
                                                        backgroundColor: themeColors.primary || '#3b82f6',
                                                    },
                                                ]}
                                            />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        left: 14,
        right: 14,
        zIndex: 120,
    },
    card: {
        borderRadius: 14,
        borderWidth: 1,
        overflow: 'hidden',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerTitle: {
        fontSize: 13,
        fontWeight: '700',
    },
    list: {
        maxHeight: 220,
    },
    itemRow: {
        borderTopWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 10,
        gap: 7,
    },
    itemTop: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    itemName: {
        fontSize: 12.5,
        fontWeight: '600',
    },
    itemMeta: {
        fontSize: 11,
        marginTop: 2,
    },
    itemRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    pctText: {
        fontSize: 12,
        fontWeight: '700',
    },
    track: {
        height: 5,
        borderRadius: 99,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: 99,
    },
});
