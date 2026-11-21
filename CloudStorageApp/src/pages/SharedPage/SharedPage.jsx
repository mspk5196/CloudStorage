import React, { useState, useEffect } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService } from '../../services/fileService';
import { nativeFileService } from '../../services/nativeFileService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './SharedPage.styles';

export default function SharedPage({ navigation }) {
    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const [sharedLinks, setSharedLinks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadSharedLinks();
    }, []);

    const loadSharedLinks = async () => {
        try {
            setLoading(true);
            const data = await fileService.getSharedFiles();
            setSharedLinks(Array.isArray(data) ? data : []);
        } catch (e) {
            console.log('Error loading shared links:', e.message);
            setSharedLinks([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleCopy = async (link) => {
        if (!link) return;
        try {
            await nativeFileService.copyToClipboard(link);
            Alert.alert('Link Copied', 'Share link has been copied to your clipboard.');
        } catch {
            Alert.alert('Share Link', link);
        }
    };

    const handleBack = () => {
        if (navigation && navigation.canGoBack && navigation.canGoBack()) {
            navigation.goBack();
        } else if (navigation && navigation.navigate) {
            navigation.navigate('MainApp');
        }
    };

    const renderItem = ({ item }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Icon name="link-variant" size={24} color={themeColors.primary} style={{ marginRight: 12 }} />
                <View style={styles.headerDetails}>
                    <Text style={styles.fileName}>{item.fileName || item.file_name || item.name}</Text>
                    <Text style={styles.linkText} numberOfLines={1} ellipsizeMode="middle">{item.link || item.shareUrl}</Text>
                </View>
            </View>
            <View style={styles.cardFooter}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="download-outline" size={14} color={themeColors.textMuted} />
                    <Text style={styles.metaText}>{item.downloads || 0} downloads • {item.createdAt || 'Shared'}</Text>
                </View>
                <TouchableOpacity style={styles.copyBtn} onPress={() => handleCopy(item.link || item.shareUrl)} activeOpacity={0.7}>
                    <Icon name="content-copy" size={14} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                    <Text style={styles.copyBtnText}>Copy Link</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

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
                                {sharedLinks.length} active public {sharedLinks.length === 1 ? 'share link' : 'share links'}
                            </Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.refreshHeaderBtn}
                        onPress={loadSharedLinks}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        activeOpacity={0.7}
                    >
                        <Icon name="refresh" size={18} color={themeColors.primaryLight} />
                    </TouchableOpacity>
                </View>
            </View>

            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={sharedLinks}
                    keyExtractor={(item, index) => item.id || String(index)}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadSharedLinks(); }} tintColor={themeColors.primary} />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Icon name="share-off-outline" size={48} color={themeColors.textMuted} style={{ marginBottom: 12, opacity: 0.5 }} />
                            <Text style={styles.emptyText}>No public share links created yet</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}
