import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { trashService, formatBytes } from '../../services/trashService';
import { workspaceService } from '../../services/workspaceService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './TrashPage.styles';

export default function TrashPage({ route, navigation }) {
    const routeWorkspaceId = route?.params?.workspaceId;
    const [_workspaces, setWorkspaces] = useState([]);
    const [selectedWorkspace, setSelectedWorkspace] = useState(null);
    const [trash, setTrash] = useState({ files: [], folders: [] });
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const loadWorkspaces = useCallback(async () => {
        try {
            const data = await workspaceService.getWorkspaces();
            const list = Array.isArray(data) ? data : data.workspaces || [];
            if (list.length > 0) {
                setWorkspaces(list);
                const current = list.find((w) => w.id === routeWorkspaceId) || list[0];
                setSelectedWorkspace(current);
            }
        } catch (e) {
            console.error('Error fetching workspaces for trash:', e);
        }
    }, [routeWorkspaceId]);

    const loadTrash = useCallback(async () => {
        if (!selectedWorkspace?.id) return;
        try {
            setLoading(true);
            const data = await trashService.list(selectedWorkspace.id);
            setTrash(data || { files: [], folders: [] });
        } catch (err) {
            console.error('Error loading trash:', err);
            setTrash({ files: [], folders: [] });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [selectedWorkspace]);

    useEffect(() => {
        loadWorkspaces();
    }, [loadWorkspaces]);

    useEffect(() => {
        if (selectedWorkspace?.id) {
            loadTrash();
        }
    }, [selectedWorkspace, loadTrash]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadTrash();
    };

    const handleRestoreFile = (file) => {
        Alert.alert(
            'Restore File',
            `Restore "${file.file_name || file.name}" to its original folder?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Restore',
                    onPress: async () => {
                        try {
                            await trashService.restoreFile(selectedWorkspace.id, file.id);
                            loadTrash();
                        } catch (e) {
                            Alert.alert('Restore Failed', e.message || 'Could not restore file');
                        }
                    },
                },
            ]
        );
    };

    const handleRestoreFolder = (folder) => {
        Alert.alert(
            'Restore Folder',
            `Restore folder "${folder.name}" and its contents?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Restore',
                    onPress: async () => {
                        try {
                            await trashService.restoreFolder(selectedWorkspace.id, folder.id);
                            loadTrash();
                        } catch (e) {
                            Alert.alert('Restore Failed', e.message || 'Could not restore folder');
                        }
                    },
                },
            ]
        );
    };

    const handlePurgeFile = (file) => {
        Alert.alert(
            'Permanently Delete',
            `Permanently delete "${file.file_name || file.name}"? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete Forever',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await trashService.purgeFile(selectedWorkspace.id, file.id);
                            loadTrash();
                        } catch (e) {
                            Alert.alert('Delete Failed', e.message || 'Could not delete file');
                        }
                    },
                },
            ]
        );
    };

    const handlePurgeFolder = (folder) => {
        Alert.alert(
            'Permanently Delete',
            `Permanently delete folder "${folder.name}" and all contents? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete Forever',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await trashService.purgeFolder(selectedWorkspace.id, folder.id);
                            loadTrash();
                        } catch (e) {
                            Alert.alert('Delete Failed', e.message || 'Could not delete folder');
                        }
                    },
                },
            ]
        );
    };

    const handleEmptyTrash = () => {
        const total = (trash.files?.length || 0) + (trash.folders?.length || 0);
        if (total === 0) return;
        Alert.alert(
            'Empty Trash Bin?',
            `Permanently delete all ${total} items in the trash? This cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Empty Trash',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await trashService.empty(selectedWorkspace.id, true);
                            loadTrash();
                        } catch (e) {
                            Alert.alert('Error', e.message || 'Failed to empty trash');
                        }
                    },
                },
            ]
        );
    };

    // Combine folders and files into a single flat list
    const combinedItems = [
        ...(trash.folders || []).map(f => ({ ...f, isFolder: true })),
        ...(trash.files || []).map(f => ({ ...f, isFolder: false })),
    ];
    const totalItems = combinedItems.length;

    const renderItem = ({ item }) => {
        const isFolder = item.isFolder;
        const name = isFolder ? item.name : (item.file_name || item.name);
        const meta = isFolder
            ? 'Folder'
            : `${formatBytes(item.file_size || item.size || 0)} • ${item.updated_at ? new Date(item.updated_at).toLocaleDateString() : 'Deleted'}`;

        return (
            <View style={styles.itemCard}>
                <View style={[styles.iconBox, { backgroundColor: isFolder ? 'rgba(245, 158, 11, 0.12)' : 'rgba(59, 130, 246, 0.1)' }]}>
                    <Icon
                        name={isFolder ? 'folder' : 'file-document-outline'}
                        size={22}
                        color={isFolder ? '#f59e0b' : '#3b82f6'}
                    />
                </View>

                <View style={styles.itemDetails}>
                    <Text style={styles.itemName} numberOfLines={1}>{name}</Text>
                    <Text style={styles.itemMeta}>{meta}</Text>
                </View>

                <View style={styles.actionsRow}>
                    <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => isFolder ? handleRestoreFolder(item) : handleRestoreFile(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Icon name="restore" size={18} color="#3b82f6" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionBtn, styles.purgeBtn]}
                        onPress={() => isFolder ? handlePurgeFolder(item) : handlePurgeFile(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Icon name="trash-can-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.topHeaderRow}>
                    <View style={styles.headerLeftGroup}>
                        <TouchableOpacity
                            style={styles.backBtn}
                            onPress={() => navigation.goBack()}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon name="arrow-left" size={20} color={themeColors.text} />
                        </TouchableOpacity>
                        <View>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Icon name="trash-can-outline" size={20} color="#ef4444" style={{ marginRight: 6 }} />
                                <Text style={styles.headerTitle}>Trash Bin</Text>
                            </View>
                            <Text style={styles.headerSubtitle}>
                                {selectedWorkspace?.name || 'Workspace'} • {totalItems} {totalItems === 1 ? 'item' : 'items'}
                            </Text>
                        </View>
                    </View>

                    {totalItems > 0 && (
                        <TouchableOpacity style={styles.emptyTrashBtn} onPress={handleEmptyTrash} activeOpacity={0.8}>
                            <Icon name="delete-empty-outline" size={16} color="#ef4444" />
                            <Text style={styles.emptyTrashBtnText}>Empty</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Auto-delete Notice Banner */}
            <View style={styles.noticeBanner}>
                <Icon name="information-outline" size={16} color={themeColors.textMuted} />
                <Text style={styles.noticeText}>
                    Items in trash can be restored back to their original location, or permanently purged.
                </Text>
            </View>

            {/* Content */}
            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={combinedItems}
                    keyExtractor={(item) => `${item.isFolder ? 'folder' : 'file'}-${item.id}`}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={themeColors.primary} />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Icon name="delete-empty-outline" size={64} color={themeColors.textMuted} style={{ opacity: 0.5, marginBottom: 8 }} />
                            <Text style={styles.emptyText}>Trash is empty</Text>
                            <Text style={styles.emptySubtext}>Deleted files and folders will appear here.</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

