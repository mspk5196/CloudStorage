import React, { useState, useEffect } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    RefreshControl,
    Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService } from '../../services/fileService';
import { getAuthToken } from '../../services/api';
import { nativeFileService } from '../../services/nativeFileService';
import { API_URL, WEB_URL } from '../../utils/env';
import { useTheme } from '../../context/ThemeContext';
import ShareModal from '../../components/ShareModal';
import { getStyles } from './SharedPage.styles';

function formatBytes(b) {
    if (!+b) return '0 B';
    const k = 1024, s = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

export default function SharedPage({ navigation }) {
    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const [activeTab, setActiveTab] = useState('inbound'); // 'inbound' | 'outbound'
    const [inboundItems, setInboundItems] = useState([]);
    const [outboundItems, setOutboundItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [shareTarget, setShareTarget] = useState(null);

    useEffect(() => {
        loadSharedItems();
    }, []);

    const loadSharedItems = async () => {
        try {
            setLoading(true);
            const res = await fileService.getSharedFiles();
            setInboundItems(Array.isArray(res?.inbound) ? res.inbound : []);
            setOutboundItems(Array.isArray(res?.outbound) ? res.outbound : []);
        } catch (e) {
            console.log('Error loading shared items:', e.message);
            setInboundItems([]);
            setOutboundItems([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleCopyOrShare = async (item) => {
        const shareId = item.link_share_id;
        const type = item.item_type === 'folder' ? 'folder' : 'file';
        const link = item.link || item.shareUrl || (shareId ? `${WEB_URL}/shared/${type}/${shareId}` : null);
        if (!link) {
            Alert.alert('No Public Link', 'This item is shared directly with specific members. Tap Permissions to manage access or enable a public link.');
            return;
        }
        try {
            await Share.share({ message: link, title: item.file_name || item.name });
        } catch {
            try {
                await nativeFileService.copyToClipboard(link);
                Alert.alert('Link Copied', 'Share link has been copied to your clipboard.');
            } catch {
                Alert.alert('Share Link', link);
            }
        }
    };

    const handleOpenManageAccess = (item) => {
        const isFolder = item.item_type === 'folder';
        const title = item.fileName || item.file_name || item.name || 'Item';
        setShareTarget({
            id: item.id,
            workspaceId: item.workspace_id,
            name: title,
            isFolder,
            link_enabled: item.link_enabled,
            link_share_id: item.link_share_id,
            link_access_level: item.link_access_level,
        });
    };

    const handleOpenInbound = async (item) => {
        const title = item.fileName || item.file_name || item.name || 'Item';
        if (item.item_type === 'folder') {
            navigation.navigate('MainApp', {
                screen: 'FilesTab',
                params: {
                    workspaceId: item.workspace_id,
                    folderId: item.id,
                    folderName: title,
                    sharedMode: true,
                    accessLevel: item.access_level || 'READ',
                    workspaceName: item.workspace_name || 'Shared',
                },
            });
            return;
        }
        try {
            const token = await getAuthToken();
            const url = `${API_URL}/files/workspace/${item.workspace_id}/${item.id}/download?token=${encodeURIComponent(token || '')}`;
            await nativeFileService.downloadFile(url, title, item.mime_type || 'application/octet-stream', {
                size: formatBytes(item.file_size),
                workspaceName: item.workspace_name || 'Shared',
            });
            Alert.alert('Downloaded', `"${title}" saved to Downloads.`);
        } catch (e) {
            Alert.alert('Download Failed', e.message || 'Could not download shared file.');
        }
    };

    const handleDeleteInbound = (item) => {
        const isFolder = item.item_type === 'folder';
        const title = item.fileName || item.file_name || item.name || 'Item';
        Alert.alert('Confirm Delete', `Delete shared ${isFolder ? 'folder' : 'file'} "${title}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        if (isFolder) {
                            await fileService.deleteFolder(item.workspace_id, item.id);
                        } else {
                            await fileService.deleteFile(item.workspace_id, item.id);
                        }
                        loadSharedItems();
                    } catch (e) {
                        Alert.alert('Delete Failed', e.message || 'You may not have permission to delete this item.');
                    }
                },
            },
        ]);
    };

    const handleBack = () => {
        if (navigation && navigation.canGoBack && navigation.canGoBack()) {
            navigation.goBack();
        } else if (navigation && navigation.navigate) {
            navigation.navigate('MainApp');
        }
    };

    const items = activeTab === 'inbound' ? inboundItems : outboundItems;

    const renderItem = ({ item }) => {
        const isFolder = item.item_type === 'folder';
        const title = item.fileName || item.file_name || item.name || 'Item';
        return (
            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.8}
                onPress={() => activeTab === 'inbound' ? handleOpenInbound(item) : handleCopyOrShare(item)}
            >
                <View style={styles.cardHeader}>
                    <Icon
                        name={isFolder ? 'folder-outline' : 'file-document-outline'}
                        size={26}
                        color={themeColors.primary}
                        style={{ marginRight: 12 }}
                    />
                    <View style={styles.headerDetails}>
                        <Text style={styles.fileName} numberOfLines={1}>{title}</Text>
                        <Text style={styles.linkText} numberOfLines={1}>
                            {item.workspace_name || 'Workspace'}
                            {!isFolder && item.file_size ? ` • ${formatBytes(item.file_size)}` : ''}
                            {item.shared_via_group ? ` • via ${item.shared_via_group}` : ''}
                        </Text>
                    </View>
                </View>

                <View style={styles.cardFooter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={{
                            paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
                            backgroundColor: themeColors.primary + '1A',
                        }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: themeColors.primaryLight }}>
                                {item.access_level || 'READ'}
                            </Text>
                        </View>
                        {activeTab === 'outbound' && item.recipient_count > 0 && (
                            <Text style={styles.metaText}>
                                {item.recipient_count} recipient{item.recipient_count !== 1 ? 's' : ''}
                            </Text>
                        )}
                    </View>

                    {activeTab === 'outbound' ? (
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity style={styles.copyBtn} onPress={() => handleOpenManageAccess(item)} activeOpacity={0.7}>
                                <Icon name="shield-account-outline" size={14} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                                <Text style={styles.copyBtnText}>Permissions</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.copyBtn} onPress={() => handleCopyOrShare(item)} activeOpacity={0.7}>
                                <Icon name="share-variant-outline" size={14} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                                <Text style={styles.copyBtnText}>Link</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            {String(item.access_level || '').toUpperCase() === 'WRITE' && (
                                <TouchableOpacity
                                    style={[styles.copyBtn, { borderColor: '#ef444455', backgroundColor: '#ef444415' }]}
                                    onPress={() => handleDeleteInbound(item)}
                                    activeOpacity={0.7}
                                >
                                    <Icon name="trash-can-outline" size={14} color="#ef4444" style={{ marginRight: 4 }} />
                                    <Text style={[styles.copyBtnText, { color: '#ef4444' }]}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.copyBtn} onPress={() => handleOpenInbound(item)} activeOpacity={0.7}>
                                <Icon name={isFolder ? 'folder-open-outline' : 'download-outline'} size={14} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                                <Text style={styles.copyBtnText}>{isFolder ? 'Open' : 'Download'}</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <View style={styles.headerTopRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <TouchableOpacity
                            style={styles.backBtn}
                            onPress={handleBack}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon name="arrow-left" size={20} color={themeColors.text} />
                        </TouchableOpacity>
                        <View style={{ flex: 1, marginLeft: 8 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Icon name="share-variant-outline" size={20} color={themeColors.primary} style={{ marginRight: 6 }} />
                                <Text style={styles.headerTitle}>Shared Items</Text>
                            </View>
                            <Text style={styles.headerSubtitle}>
                                {inboundItems.length} shared with you • {outboundItems.length} shared by you
                            </Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.refreshHeaderBtn}
                        onPress={loadSharedItems}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        activeOpacity={0.7}
                    >
                        <Icon name="refresh" size={18} color={themeColors.primaryLight} />
                    </TouchableOpacity>
                </View>

                {/* Inbound / Outbound Tab Switcher */}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    {[
                        { id: 'inbound', label: `Shared with Me (${inboundItems.length})` },
                        { id: 'outbound', label: `Shared by Me (${outboundItems.length})` },
                    ].map(tab => (
                        <TouchableOpacity
                            key={tab.id}
                            onPress={() => setActiveTab(tab.id)}
                            style={{
                                flex: 1,
                                paddingVertical: 8,
                                borderRadius: 10,
                                alignItems: 'center',
                                backgroundColor: activeTab === tab.id ? themeColors.primary : themeColors.surface,
                                borderWidth: 1,
                                borderColor: activeTab === tab.id ? themeColors.primary : themeColors.border,
                            }}
                        >
                            <Text style={{
                                fontSize: 12,
                                fontWeight: '700',
                                color: activeTab === tab.id ? '#fff' : themeColors.textSecondary,
                            }}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item, index) => `${item.item_type || 'file'}_${item.id || index}`}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadSharedItems(); }} tintColor={themeColors.primary} />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Icon name="share-off-outline" size={48} color={themeColors.textMuted} style={{ marginBottom: 12, opacity: 0.5 }} />
                            <Text style={styles.emptyText}>
                                {activeTab === 'inbound'
                                    ? 'No files or folders have been shared with you yet'
                                    : 'You have not shared any files or folders yet'}
                            </Text>
                        </View>
                    }
                />
            )}

            <ShareModal
                visible={!!shareTarget}
                item={shareTarget}
                workspaceId={shareTarget?.workspaceId}
                themeColors={themeColors}
                onClose={() => {
                    setShareTarget(null);
                    loadSharedItems();
                }}
            />
        </SafeAreaView>
    );
}
