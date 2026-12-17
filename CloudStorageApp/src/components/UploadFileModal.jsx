import React, { useState, useRef } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pick, pickDirectory, types, errorCodes, isErrorWithCode } from '@react-native-documents/picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { nativeFileService } from '../services/nativeFileService';

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024; // 5 GB limit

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
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const abortControllerRef = useRef(null);

    if (!visible) return null;

    const handlePickFiles = async () => {
        try {
            setError('');
            const results = await pick({
                type: [types.allFiles],
                mode: 'import',
                allowMultiSelection: true,
            });

            if (results && results.length > 0) {
                // Check 5 GB limit for each file
                const oversized = results.filter(f => (f.size || 0) > MAX_FILE_SIZE);
                if (oversized.length > 0) {
                    setError(`"${oversized[0].name}" exceeds maximum allowed file size of 5 GB.`);
                    return;
                }

                const formatted = results.map(f => ({
                    uri: f.uri,
                    name: f.name || 'file',
                    type: f.type || 'application/octet-stream',
                    size: f.size || 0,
                }));

                setSelectedFiles(prev => {
                    const existingUris = new Set(prev.map(p => p.uri));
                    const newFiles = formatted.filter(f => !existingUris.has(f.uri));
                    return [...prev, ...newFiles];
                });
            }
        } catch (e) {
            if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
                return;
            }
            setError(e.message || 'Failed to select files');
        }
    };

    const handlePickFolder = async () => {
        try {
            setError('');
            const dir = await pickDirectory({ requestLongTermAccess: false });
            if (!dir?.uri) return;

            const listed = await nativeFileService.listDirectoryFiles(dir.uri);
            const rawFiles = listed?.files || [];
            if (rawFiles.length === 0) {
                setError(`Folder "${listed?.rootName || 'Selected'}" has no files to upload.`);
                return;
            }

            const oversized = rawFiles.filter(f => (f.size || 0) > MAX_FILE_SIZE);
            if (oversized.length > 0) {
                setError(`"${oversized[0].name}" exceeds maximum allowed file size of 5 GB.`);
                return;
            }

            const formatted = rawFiles.map(f => ({
                uri: f.uri,
                name: f.name || 'file',
                type: f.type || 'application/octet-stream',
                size: f.size || 0,
                relativePath: f.relativePath || f.name,
            }));

            setSelectedFiles(prev => {
                const existingUris = new Set(prev.map(p => p.uri));
                const newFiles = formatted.filter(f => !existingUris.has(f.uri));
                return [...prev, ...newFiles];
            });
        } catch (e) {
            if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
                return;
            }
            setError(e.message || 'Failed to select folder');
        }
    };

    const handleRemoveFile = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleCancelUpload = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setSubmitting(false);
        setError('Upload cancelled.');
    };

    const handleUpload = async () => {
        if (!selectedFiles || selectedFiles.length === 0) {
            setError('Please select at least one file to upload');
            return;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;
        setSubmitting(true);
        setError('');
        try {
            await onConfirm(selectedFiles, controller.signal);
            setSelectedFiles([]);
            onClose();
        } catch (e) {
            if (e.name === 'AbortError' || controller.signal.aborted) {
                setError('Upload cancelled.');
            } else {
                setError(e.message || 'Upload failed');
            }
        } finally {
            setSubmitting(false);
            abortControllerRef.current = null;
        }
    };

    const handleClose = () => {
        if (submitting) {
            handleCancelUpload();
        } else {
            setSelectedFiles([]);
            setError('');
            onClose();
        }
    };

    const totalBytes = selectedFiles.reduce((acc, f) => acc + (f.size || 0), 0);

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
                            <Text style={[styles.title, { color: themeColors.text || '#fff' }]}>Upload Files</Text>
                        </View>
                        <TouchableOpacity onPress={handleClose} disabled={submitting}>
                            <Icon name="close" size={22} color={themeColors.textMuted || '#94a3b8'} />
                        </TouchableOpacity>
                    </View>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    {/* Selected Files List or Initial Drop Area */}
                    {selectedFiles.length > 0 ? (
                        <View style={styles.filesContainer}>
                            <View style={styles.summaryBar}>
                                <Text style={[styles.summaryText, { color: themeColors.text }]}>
                                    {selectedFiles.length} {selectedFiles.length === 1 ? 'file' : 'files'} selected ({formatBytes(totalBytes)})
                                </Text>
                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                    <TouchableOpacity
                                        style={styles.addMoreBtn}
                                        onPress={handlePickFiles}
                                        disabled={submitting}
                                    >
                                        <Icon name="plus" size={14} color={themeColors.primaryLight || '#60a5fa'} />
                                        <Text style={[styles.addMoreText, { color: themeColors.primaryLight || '#60a5fa' }]}>Files</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.addMoreBtn}
                                        onPress={handlePickFolder}
                                        disabled={submitting}
                                    >
                                        <Icon name="folder-plus-outline" size={14} color={themeColors.primaryLight || '#60a5fa'} />
                                        <Text style={[styles.addMoreText, { color: themeColors.primaryLight || '#60a5fa' }]}>Folder</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <ScrollView style={styles.filesScroll} bounces={false}>
                                {selectedFiles.map((f, idx) => (
                                    <View
                                        key={f.uri + idx}
                                        style={[
                                            styles.fileRow,
                                            {
                                                backgroundColor: themeColors.bg || '#0f172a',
                                                borderColor: themeColors.border || '#334155',
                                            }
                                        ]}
                                    >
                                        <Icon name="file-document-outline" size={20} color={themeColors.primary || '#3b82f6'} style={{ marginRight: 10 }} />
                                        <View style={{ flex: 1, marginRight: 8 }}>
                                            <Text style={[styles.fileNameText, { color: themeColors.text }]} numberOfLines={1}>
                                                {f.relativePath || f.name}
                                            </Text>
                                            <Text style={[styles.fileMetaText, { color: themeColors.textMuted }]}>
                                                {formatBytes(f.size)}
                                            </Text>
                                        </View>
                                        <TouchableOpacity
                                            onPress={() => handleRemoveFile(idx)}
                                            disabled={submitting}
                                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                        >
                                            <Icon name="close-circle-outline" size={18} color="#ef4444" />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </ScrollView>
                        </View>
                    ) : (
                        <View style={{ gap: 10 }}>
                            <TouchableOpacity
                                style={[
                                    styles.dropZone,
                                    {
                                        borderColor: themeColors.border || '#334155',
                                        backgroundColor: themeColors.bg || '#0f172a',
                                    }
                                ]}
                                onPress={handlePickFiles}
                                disabled={submitting}
                                activeOpacity={0.7}
                            >
                                <View style={styles.emptyDrop}>
                                    <Icon name="file-upload-outline" size={40} color={themeColors.primaryLight || '#60a5fa'} />
                                    <Text style={[styles.dropTitle, { color: themeColors.text || '#fff' }]}>
                                        Select Files from Device
                                    </Text>
                                    <Text style={[styles.dropSub, { color: themeColors.textMuted || '#94a3b8' }]}>
                                        Multiple selection supported • Max 5 GB per file
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[
                                    styles.dropZone,
                                    {
                                        paddingVertical: 14,
                                        borderColor: themeColors.border || '#334155',
                                        backgroundColor: themeColors.bg || '#0f172a',
                                    }
                                ]}
                                onPress={handlePickFolder}
                                disabled={submitting}
                                activeOpacity={0.7}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                    <Icon name="folder-upload-outline" size={22} color={themeColors.primaryLight || '#60a5fa'} />
                                    <Text style={[styles.dropTitle, { color: themeColors.text || '#fff', marginTop: 0, fontSize: 14 }]}>
                                        Upload Whole Folder
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                    )}

                    {submitting && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 10 }}>
                            <ActivityIndicator size="small" color={themeColors.primary || '#3b82f6'} />
                            <Text style={{ color: themeColors.text || '#fff', fontSize: 13, fontWeight: '600' }}>
                                Uploading {selectedFiles.length} {selectedFiles.length === 1 ? 'file' : 'files'}...
                            </Text>
                        </View>
                    )}

                    <View style={styles.btnRow}>
                        <TouchableOpacity
                            style={[
                                styles.btn,
                                styles.cancelBtn,
                                {
                                    borderColor: submitting ? '#ef4444' : (themeColors.border || '#334155'),
                                    backgroundColor: submitting ? 'rgba(239, 68, 68, 0.12)' : 'transparent',
                                }
                            ]}
                            onPress={handleClose}
                        >
                            <Text style={[styles.btnText, { color: submitting ? '#ef4444' : (themeColors.textMuted || '#94a3b8'), fontWeight: submitting ? '700' : '600' }]}>
                                {submitting ? 'Cancel Upload' : 'Cancel'}
                            </Text>
                        </TouchableOpacity>

                        {!submitting && (
                            <TouchableOpacity
                                style={[
                                    styles.btn,
                                    styles.uploadBtn,
                                    {
                                        backgroundColor: selectedFiles.length > 0 ? (themeColors.primary || '#3b82f6') : (themeColors.accent || '#334155'),
                                        opacity: selectedFiles.length > 0 ? 1 : 0.6,
                                    }
                                ]}
                                onPress={handleUpload}
                                disabled={selectedFiles.length === 0}
                            >
                                <View style={styles.btnContent}>
                                    <Icon name="upload" size={16} color="#fff" style={styles.btnIcon} />
                                    <Text style={styles.uploadBtnText}>
                                        {selectedFiles.length > 1 ? `Upload (${selectedFiles.length})` : 'Upload'}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        width: '100%',
        maxWidth: 440,
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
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
        fontSize: 12,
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
        marginBottom: 18,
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
    filesContainer: {
        marginBottom: 18,
    },
    summaryBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    summaryText: {
        fontSize: 13,
        fontWeight: '600',
    },
    addMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    addMoreText: {
        fontSize: 12,
        fontWeight: '700',
    },
    filesScroll: {
        maxHeight: 180,
    },
    fileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 8,
    },
    fileNameText: {
        fontSize: 13,
        fontWeight: '600',
    },
    fileMetaText: {
        fontSize: 11,
        marginTop: 2,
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
