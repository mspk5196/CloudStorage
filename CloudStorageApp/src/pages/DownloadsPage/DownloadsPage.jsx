import React, { useState, useEffect, useCallback } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    TextInput,
    Alert,
    Share,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { downloadsService } from '../../services/downloadsService';
import { nativeFileService } from '../../services/nativeFileService';
import { useTheme } from '../../context/ThemeContext';
import { getFileIconMeta } from '../FileBrowserPage/FileBrowserPage';
import { getStyles } from './DownloadsPage.styles';

export default function DownloadsPage({ navigation }) {
    const [downloads, setDownloads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const loadDownloads = useCallback(async () => {
        try {
            setLoading(true);
            const list = await downloadsService.getDownloads();
            setDownloads(list);
        } catch (e) {
            console.error('Failed to load downloads:', e);
            setDownloads([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadDownloads();
    }, [loadDownloads]);

    const handleOpenFile = (item) => {
        if (!item?.url) {
            Alert.alert('Cannot Open', 'File download record has no source URL.');
            return;
        }
        nativeFileService.openInDefaultApp(item.url, item.name, item.mimeType);
    };

    const handleShare = async (item) => {
        try {
            await Share.share({
                title: item.name,
                message: `Shared from MyStor: ${item.name}`,
                url: item.url || undefined,
            });
        } catch (e) {
            console.error('Share error:', e);
        }
    };

    const handleRemoveItem = (id, name) => {
        Alert.alert('Remove Record', `Remove "${name}" from download history?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Remove',
                style: 'destructive',
                onPress: async () => {
                    await downloadsService.removeDownload(id);
                    loadDownloads();
                },
            },
        ]);
    };

    const handleClearAll = () => {
        if (downloads.length === 0) return;
        Alert.alert('Clear History', 'Clear all download history records?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Clear All',
                style: 'destructive',
                onPress: async () => {
                    await downloadsService.clearAll();
                    setDownloads([]);
                },
            },
        ]);
    };

    const filtered = downloads.filter(d =>
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.workspaceName && d.workspaceName.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const renderItem = ({ item }) => {
        const isZip = item.name.toLowerCase().endsWith('.zip');
        const iconMeta = isZip
            ? { name: 'folder-zip', color: '#eab308' }
            : getFileIconMeta({ name: item.name, isFolder: false });

        const dateStr = item.downloadedAt ? new Date(item.downloadedAt).toLocaleDateString() : 'Recent';

        return (
            <TouchableOpacity
                style={styles.downloadCard}
                activeOpacity={0.7}
                onPress={() => handleOpenFile(item)}
            >
                <View style={[styles.iconBox, { backgroundColor: isZip ? 'rgba(234, 179, 8, 0.12)' : 'rgba(59, 130, 246, 0.1)' }]}>
                    <Icon name={iconMeta.name} size={24} color={iconMeta.color} />
                </View>

                <View style={styles.fileDetails}>
                    <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                    <View style={styles.metaRow}>
                        <Text style={styles.fileMeta}>{item.size} • {dateStr}</Text>
                        {item.workspaceName ? (
                            <View style={styles.workspaceTag}>
                                <Text style={styles.workspaceTagText}>{item.workspaceName}</Text>
                            </View>
                        ) : null}
                    </View>
                </View>

                <View style={styles.actionGroup}>
                    <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleShare(item)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Icon name="share-variant-outline" size={17} color={themeColors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleRemoveItem(item.id, item.name)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Icon name="trash-can-outline" size={17} color="#ef4444" />
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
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
                                <Icon name="download-circle-outline" size={20} color={themeColors.primary} style={{ marginRight: 6 }} />
                                <Text style={styles.headerTitle}>Downloads</Text>
                            </View>
                            <Text style={styles.headerSubtitle}>
                                {downloads.length} {downloads.length === 1 ? 'file' : 'files'} downloaded
                            </Text>
                        </View>
                    </View>

                    {downloads.length > 0 && (
                        <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll} activeOpacity={0.8}>
                            <Icon name="delete-outline" size={15} color="#ef4444" />
                            <Text style={styles.clearBtnText}>Clear</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Storage Destination Notice */}
            <View style={styles.infoBanner}>
                <Icon name="folder-download-outline" size={18} color={themeColors.primaryLight} />
                <Text style={styles.infoBannerText}>
                    Files are stored in your device's system Downloads directory. Tap any item to open in default viewer.
                </Text>
            </View>

            {/* Search filter */}
            {downloads.length > 3 && (
                <View style={styles.searchBar}>
                    <View style={styles.searchInputContainer}>
                        <Icon name="magnify" size={18} color={themeColors.textMuted} style={styles.searchIcon} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search downloaded files..."
                            placeholderTextColor={themeColors.textMuted}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                <Icon name="close-circle" size={18} color={themeColors.textMuted} />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            )}

            {/* Downloads List */}
            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDownloads(); }} tintColor={themeColors.primary} />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Icon name="download-off-outline" size={54} color={themeColors.textMuted} style={{ opacity: 0.5, marginBottom: 8 }} />
                            <Text style={styles.emptyTitle}>No downloads yet</Text>
                            <Text style={styles.emptyText}>
                                Files and folders you download will be listed here for quick access.
                            </Text>
                            <TouchableOpacity
                                style={styles.browseBtn}
                                onPress={() => navigation.navigate('FilesTab')}
                                activeOpacity={0.8}
                            >
                                <Icon name="folder-multiple-outline" size={16} color="#ffffff" />
                                <Text style={styles.browseBtnText}>Browse Files</Text>
                            </TouchableOpacity>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

