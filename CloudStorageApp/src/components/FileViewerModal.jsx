import React, { useState, useEffect, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Image,
    ScrollView,
    ActivityIndicator,
    Linking,
    Share,
    Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getAuthToken } from '../services/api';
import { API_URL } from '../utils/env';

function getFileExtension(name = '') {
    const parts = name.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

function getFileTypeCategory(ext) {
    const images = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'];
    const texts = ['txt', 'json', 'csv', 'md', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'xml', 'log', 'yaml', 'yml', 'sql'];
    const pdfs = ['pdf'];
    const videos = ['mp4', 'webm', 'mov', 'mkv', 'm4v'];
    const audios = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'];
    const docs = ['docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt'];

    if (images.includes(ext)) return 'IMAGE';
    if (texts.includes(ext)) return 'TEXT';
    if (pdfs.includes(ext)) return 'PDF';
    if (videos.includes(ext)) return 'VIDEO';
    if (audios.includes(ext)) return 'AUDIO';
    if (docs.includes(ext)) return 'DOCUMENT';
    return 'OTHER';
}

function getCategoryIconMeta(cat) {
    switch (cat) {
        case 'IMAGE': return { name: 'file-image', color: '#ec4899' };
        case 'TEXT': return { name: 'file-code', color: '#6366f1' };
        case 'PDF': return { name: 'file-pdf-box', color: '#ef4444' };
        case 'VIDEO': return { name: 'file-video', color: '#8b5cf6' };
        case 'AUDIO': return { name: 'file-music', color: '#06b6d4' };
        case 'DOCUMENT': return { name: 'file-document', color: '#3b82f6' };
        default: return { name: 'file-outline', color: '#94a3b8' };
    }
}

export default function FileViewerModal({
    visible,
    file,
    workspaceId,
    onClose,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155', bg: '#0f172a' }
}) {
    const insets = useSafeAreaInsets();
    const [token, setToken] = useState('');
    const [textContent, setTextContent] = useState('');
    const [loadingContent, setLoadingContent] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);
    const [error, setError] = useState('');

    const ext = file ? getFileExtension(file.name) : '';
    const category = getFileTypeCategory(ext);
    const iconMeta = getCategoryIconMeta(category);

    const loadTextFile = useCallback(async (tok) => {
        if (!file || !workspaceId) return;
        setLoadingContent(true);
        setError('');
        try {
            const url = `${API_URL}/files/workspace/${workspaceId}/${file.id}/download?inline=true&token=${tok}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const text = await res.text();
            setTextContent(text.slice(0, 50000));
        } catch (e) {
            setError(`Could not preview file content: ${e.message}`);
        } finally {
            setLoadingContent(false);
        }
    }, [file, workspaceId]);

    useEffect(() => {
        if (visible && file && workspaceId) {
            setImageLoading(true);
            setTextContent('');
            setError('');
            getAuthToken().then((t) => {
                setToken(t);
                if (category === 'TEXT') {
                    loadTextFile(t);
                }
            });
        }
    }, [visible, file, workspaceId, category, loadTextFile]);

    if (!visible || !file) return null;

    const inlineUrl = `${API_URL}/files/workspace/${workspaceId}/${file.id}/download?inline=true&token=${token}`;
    const downloadUrl = `${API_URL}/files/workspace/${workspaceId}/${file.id}/download?token=${token}`;

    const handleOpenExternal = async () => {
        try {
            await Linking.openURL(inlineUrl);
        } catch (e) {
            Alert.alert('Open Error', e.message || 'Could not open file in device selection tool');
        }
    };

    const handleDownload = async () => {
        try {
            await Linking.openURL(downloadUrl);
        } catch (e) {
            Alert.alert('Download Error', e.message || 'Could not trigger download');
        }
    };

    const handleShare = async () => {
        try {
            await Share.share({
                title: file.name,
                message: `Check out ${file.name} on MyStor: ${downloadUrl}`,
                url: downloadUrl,
            });
        } catch (e) {
            Alert.alert('Share Failed', e.message || 'Could not open share dialogue');
        }
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <View style={[styles.container, { backgroundColor: themeColors.bg || '#0f172a' }]}>
                {/* Header */}
                <View style={[
                    styles.header,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderBottomColor: themeColors.border || '#334155',
                        paddingTop: Math.max(insets.top + 8, 16),
                    }
                ]}>
                    <View style={styles.headerLeft}>
                        <View style={[styles.headerIconBox, { backgroundColor: `${iconMeta.color}20` }]}>
                            <Icon name={iconMeta.name} size={22} color={iconMeta.color} />
                        </View>
                        <View style={styles.headerTitleGroup}>
                            <Text style={[styles.headerTitle, { color: themeColors.text || '#fff' }]} numberOfLines={1}>
                                {file.name}
                            </Text>
                            <Text style={[styles.headerSub, { color: themeColors.textMuted || '#94a3b8' }]}>
                                {file.size} • {category}
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                        <Icon name="close" size={22} color={themeColors.text || '#fff'} />
                    </TouchableOpacity>
                </View>

                {/* Main Content Preview Area */}
                <View style={styles.contentArea}>
                    {category === 'IMAGE' ? (
                        <View style={styles.imageContainer}>
                            {imageLoading && (
                                <ActivityIndicator size="large" color={themeColors.primary || '#3b82f6'} style={styles.loader} />
                            )}
                            <Image
                                source={{ uri: inlineUrl }}
                                style={styles.imagePreview}
                                resizeMode="contain"
                                onLoadEnd={() => setImageLoading(false)}
                                onError={() => {
                                    setImageLoading(false);
                                    setError('Failed to load image preview');
                                }}
                            />
                            {error ? <Text style={styles.errorText}>{error}</Text> : null}
                        </View>
                    ) : category === 'TEXT' ? (
                        <ScrollView style={[styles.textScrollView, { backgroundColor: themeColors.card || '#1e293b' }]}>
                            {loadingContent ? (
                                <ActivityIndicator size="large" color={themeColors.primary || '#3b82f6'} style={styles.textLoader} />
                            ) : error ? (
                                <Text style={styles.errorText}>{error}</Text>
                            ) : (
                                <Text style={[styles.codeText, { color: themeColors.text || '#f8fafc' }]}>
                                    {textContent || '(Empty file)'}
                                </Text>
                            )}
                        </ScrollView>
                    ) : (
                        /* Document / Video / Audio / Other Preview Card */
                        <View style={[styles.genericCard, { backgroundColor: themeColors.card || '#1e293b', borderColor: themeColors.border || '#334155' }]}>
                            <View style={[styles.largeIconBox, { backgroundColor: `${iconMeta.color}15` }]}>
                                <Icon name={iconMeta.name} size={54} color={iconMeta.color} />
                            </View>
                            <Text style={[styles.genericFileName, { color: themeColors.text || '#fff' }]} numberOfLines={2}>
                                {file.name}
                            </Text>
                            <Text style={[styles.genericMeta, { color: themeColors.textMuted || '#94a3b8' }]}>
                                {file.size} • .{ext.toUpperCase()}
                            </Text>
                            <Text style={[styles.genericNotice, { color: themeColors.textMuted || '#94a3b8' }]}>
                                {category === 'PDF' ? 'PDF Document ready to view.' :
                                 category === 'VIDEO' ? 'Video file ready for playback.' :
                                 category === 'AUDIO' ? 'Audio file ready for playback.' :
                                 'Document ready to open or download.'}
                            </Text>

                            <TouchableOpacity
                                style={[styles.primaryActionBtn, { backgroundColor: themeColors.primary || '#3b82f6' }]}
                                onPress={handleOpenExternal}
                            >
                                <Icon name="open-in-new" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                                <Text style={styles.primaryActionText}>
                                    Open in Device Viewer
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Bottom Action Bar */}
                <View style={[
                    styles.bottomBar,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderTopColor: themeColors.border || '#334155',
                        paddingBottom: Math.max(insets.bottom + 12, 16),
                    }
                ]}>
                    <TouchableOpacity
                        style={[styles.bottomBtn, { backgroundColor: themeColors.primary || '#3b82f6' }]}
                        onPress={handleOpenExternal}
                    >
                        <Icon name="open-in-new" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                        <Text style={styles.bottomBtnText}>Open</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.bottomBtn, styles.secondaryBtn, { borderColor: themeColors.border || '#334155' }]}
                        onPress={handleDownload}
                    >
                        <Icon name="download-outline" size={16} color={themeColors.text || '#fff'} style={{ marginRight: 6 }} />
                        <Text style={[styles.secondaryBtnText, { color: themeColors.text || '#fff' }]}>Download</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.bottomBtn, styles.secondaryBtn, { borderColor: themeColors.border || '#334155' }]}
                        onPress={handleShare}
                    >
                        <Icon name="share-variant-outline" size={16} color={themeColors.text || '#fff'} style={{ marginRight: 6 }} />
                        <Text style={[styles.secondaryBtnText, { color: themeColors.text || '#fff' }]}>Share</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 14,
        borderBottomWidth: 1,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 12,
    },
    headerIconBox: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    headerTitleGroup: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    headerSub: {
        fontSize: 11,
    },
    closeBtn: {
        padding: 6,
    },
    contentArea: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    imageContainer: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imagePreview: {
        width: '100%',
        height: '100%',
    },
    loader: {
        position: 'absolute',
    },
    textScrollView: {
        width: '100%',
        height: '100%',
        borderRadius: 12,
        padding: 14,
    },
    textLoader: {
        marginTop: 40,
    },
    codeText: {
        fontSize: 12,
        fontFamily: 'monospace',
        lineHeight: 18,
    },
    errorText: {
        color: '#ef4444',
        fontSize: 14,
        textAlign: 'center',
        marginTop: 20,
    },
    genericCard: {
        width: '100%',
        maxWidth: 380,
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1,
    },
    largeIconBox: {
        width: 80,
        height: 80,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    genericFileName: {
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 6,
    },
    genericMeta: {
        fontSize: 13,
        marginBottom: 12,
    },
    genericNotice: {
        fontSize: 13,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 18,
    },
    primaryActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 22,
        paddingVertical: 12,
        borderRadius: 12,
    },
    primaryActionText: {
        color: '#ffffff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    bottomBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingHorizontal: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        gap: 10,
    },
    bottomBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 11,
        borderRadius: 10,
    },
    bottomBtnText: {
        color: '#ffffff',
        fontWeight: 'bold',
        fontSize: 13,
    },
    secondaryBtn: {
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    secondaryBtnText: {
        fontWeight: '600',
        fontSize: 13,
    },
});