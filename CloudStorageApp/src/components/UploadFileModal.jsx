import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pick, types, errorCodes, isErrorWithCode } from '@react-native-documents/picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

function formatBytes(b = 0) {
    if (!b || b <= 0) return '0 B';
    const k = 1024, s = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

export default function UploadFileModal({
    visible,
    onClose,
    onConfirm,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155', bg: '#0f172a' }
}) {
    const insets = useSafeAreaInsets();
    const [selectedFile, setSelectedFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    if (!visible) return null;

    const handlePickFile = async () => {
        try {
            const results = await pick({
                type: [types.allFiles],
                mode: 'import',
            });

            if (results && results.length > 0) {
                const f = results[0];
                setSelectedFile({
                    uri: f.uri,
                    name: f.name,
                    type: f.type || 'application/octet-stream',
                    size: f.size || 0,
                });
                setError('');
            }
        } catch (e) {
            if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
                return;
            }
            setError(e.message || 'Failed to select file');
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            setError('Please select a file to upload');
            return;
        }

        setSubmitting(true);
        setError('');
        try {
            await onConfirm(selectedFile);
            setSelectedFile(null);
            onClose();
        } catch (e) {
            setError(e.message || 'Upload failed');
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        if (!submitting) {
            setSelectedFile(null);
            setError('');
            onClose();
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
            <View style={styles.overlay}>
                <View style={[
                    styles.card,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderColor: themeColors.border || '#334155',
                        marginBottom: Math.max(insets.bottom, 16),
                    }
                ]}>
                    <View style={styles.header}>
                        <View style={styles.headerLeft}>
                            <Icon name="cloud-upload-outline" size={24} color={themeColors.primary || '#3b82f6'} style={styles.headerIcon} />
                            <Text style={[styles.title, { color: themeColors.text || '#fff' }]}>Upload File</Text>
                        </View>
                        <TouchableOpacity onPress={handleClose} disabled={submitting}>
                            <Icon name="close" size={22} color={themeColors.textMuted || '#94a3b8'} />
                        </TouchableOpacity>
                    </View>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    {/* File Drop / Select Area */}
                    <TouchableOpacity
                        style={[
                            styles.dropZone,
                            {
                                borderColor: selectedFile ? (themeColors.primary || '#3b82f6') : (themeColors.border || '#334155'),
                                backgroundColor: themeColors.bg || '#0f172a',
                            }
                        ]}
                        onPress={handlePickFile}
                        disabled={submitting}
                    >
                        {selectedFile ? (
                            <View style={styles.filePreview}>
                                <Icon name="file-check-outline" size={44} color="#10b981" />
                                <Text style={[styles.fileName, { color: themeColors.text || '#fff' }]} numberOfLines={1}>
                                    {selectedFile.name}
                                </Text>
                                <Text style={[styles.fileMeta, { color: themeColors.textMuted || '#94a3b8' }]}>
                                    {formatBytes(selectedFile.size)} • {selectedFile.type || 'Binary file'}
                                </Text>
                                <Text style={[styles.repickText, { color: themeColors.primary || '#3b82f6' }]}>
                                    Tap to choose a different file
                                </Text>
                            </View>
                        ) : (
                            <View style={styles.emptyDrop}>
                                <Icon name="folder-upload-outline" size={44} color={themeColors.textMuted || '#94a3b8'} />
                                <Text style={[styles.dropTitle, { color: themeColors.text || '#fff' }]}>
                                    Select from Device Storage
                                </Text>
                                <Text style={[styles.dropSub, { color: themeColors.textMuted || '#94a3b8' }]}>
                                    Documents, images, videos, audio, archives
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <View style={styles.btnRow}>
                        <TouchableOpacity
                            style={[styles.btn, styles.cancelBtn, { borderColor: themeColors.border || '#334155' }]}
                            onPress={handleClose}
                            disabled={submitting}
                        >
                            <Text style={[styles.btnText, { color: themeColors.textMuted || '#94a3b8' }]}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.btn,
                                styles.uploadBtn,
                                {
                                    backgroundColor: selectedFile ? (themeColors.primary || '#3b82f6') : (themeColors.accent || '#334155'),
                                    opacity: selectedFile ? 1 : 0.6,
                                }
                            ]}
                            onPress={handleUpload}
                            disabled={!selectedFile || submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <View style={styles.btnContent}>
                                    <Icon name="upload" size={16} color="#fff" style={styles.btnIcon} />
                                    <Text style={styles.uploadBtnText}>Upload</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerIcon: {
        marginRight: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    errorText: {
        color: '#ef4444',
        fontSize: 13,
        marginBottom: 10,
        textAlign: 'center',
    },
    dropZone: {
        borderWidth: 2,
        borderStyle: 'dashed',
        borderRadius: 14,
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        minHeight: 160,
    },
    emptyDrop: {
        alignItems: 'center',
    },
    dropTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        marginTop: 10,
    },
    dropSub: {
        fontSize: 12,
        marginTop: 4,
        textAlign: 'center',
    },
    filePreview: {
        alignItems: 'center',
    },
    fileName: {
        fontSize: 15,
        fontWeight: 'bold',
        marginTop: 8,
        textAlign: 'center',
    },
    fileMeta: {
        fontSize: 12,
        marginTop: 3,
    },
    repickText: {
        fontSize: 12,
        fontWeight: '600',
        marginTop: 10,
    },
    btnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    btn: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 10,
        minWidth: 90,
        alignItems: 'center',
    },
    cancelBtn: {
        borderWidth: 1,
    },
    uploadBtn: {},
    btnText: {
        fontWeight: '600',
        fontSize: 14,
    },
    btnContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    btnIcon: {
        marginRight: 6,
    },
    uploadBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
