import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pick, pickDirectory, types, errorCodes, isErrorWithCode } from '@react-native-documents/picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { nativeFileService } from '../services/nativeFileService';
import { useTransfers } from '../context/TransferContext';
import { formatBytes } from '../services/fileService';

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024; // 5 GB limit

export default function UploadFileModal({
    visible,
    onClose,
    onConfirm,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155', bg: '#0f172a' }
}) {
    const insets = useSafeAreaInsets();
    const { transfers, startUploadTransfer, setTransferBackgrounded, cancelTransfer } = useTransfers();
    // Each entry is either { kind: 'file', key, uri, name, type, size }
    // or { kind: 'folder', key, name, files, fileCount, size }
    const [selectedItems, setSelectedItems] = useState([]);
    const [activeTransferId, setActiveTransferId] = useState(null);
    const [error, setError] = useState('');

    if (!visible) return null;

    const backgroundActiveUpload = transfers.find(
        (t) => t.type === 'upload' && (t.status === 'IN_PROGRESS' || t.status === 'PENDING')
    );
    const activeTransfer = activeTransferId
        ? transfers.find((t) => t.id === activeTransferId)
        : backgroundActiveUpload || null;
    const submitting = Boolean(
        activeTransfer && (activeTransfer.status === 'IN_PROGRESS' || activeTransfer.status === 'PENDING')
    );

    const handlePickFiles = async () => {
        try {
            setError('');
            const results = await pick({
                type: [types.allFiles],
                mode: 'import',
                allowMultiSelection: true,
            });

            if (results && results.length > 0) {
                const oversized = results.filter(f => (f.size || 0) > MAX_FILE_SIZE);
                if (oversized.length > 0) {
                    setError(`"${oversized[0].name}" exceeds maximum allowed file size of 5 GB.`);
                    return;
                }

                const formatted = results.map(f => ({
                    kind: 'file',
                    key: f.uri,
                    uri: f.uri,
                    name: f.name || 'file',
                    type: f.type || 'application/octet-stream',
                    size: f.size || 0,
                }));

                setSelectedItems(prev => {
                    const existingKeys = new Set(prev.map(p => p.key));
                    const newItems = formatted.filter(f => !existingKeys.has(f.key));
                    return [...prev, ...newItems];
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

            const folderName = listed?.rootName || 'Folder';
            const folderSize = formatted.reduce((acc, f) => acc + (f.size || 0), 0);
            const folderItem = {
                kind: 'folder',
                key: dir.uri,
                name: folderName,
                files: formatted,
                fileCount: formatted.length,
                size: folderSize,
            };

            setSelectedItems(prev => {
                const existingKeys = new Set(prev.map(p => p.key));
                if (existingKeys.has(folderItem.key)) return prev;
                return [...prev, folderItem];
            });
        } catch (e) {
            if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
                return;
            }
            setError(e.message || 'Failed to select folder');
        }
    };

    const handleRemoveItem = (index) => {
        setSelectedItems(prev => prev.filter((_, i) => i !== index));
    };

    const flattenedFiles = selectedItems.flatMap((item) =>
        item.kind === 'folder' ? item.files : [item]
    );
    const totalBytes = selectedItems.reduce((acc, item) => acc + (item.size || 0), 0);
    const hasFolders = selectedItems.some((item) => item.kind === 'folder');

    const handleCancelUpload = async () => {
        const targetId = activeTransfer?.id || activeTransferId;
        if (targetId) {
            await cancelTransfer(targetId);
            setActiveTransferId(null);
        }
        setError('Upload cancelled.');
    };

    const handleRunInBackground = () => {
        const targetId = activeTransfer?.id || activeTransferId;
        if (targetId) {
            setTransferBackgrounded(targetId, true);
        }
        setActiveTransferId(null);
        setSelectedItems([]);
        setError('');
        onClose();
    };

    const handleUpload = async () => {
        if (flattenedFiles.length === 0) {
            setError('Please select at least one file or folder to upload');
            return;
        }

        setError('');
        const label =
            selectedItems.length === 1
                ? selectedItems[0].kind === 'folder'
                    ? `${selectedItems[0].name} (${selectedItems[0].fileCount} files)`
                    : selectedItems[0].name
                : `${selectedItems.length} items (${flattenedFiles.length} files)`;

        const { id, promise } = startUploadTransfer({
            name: label,
            totalBytes,
            isFolder: hasFolders,
            fileCount: flattenedFiles.length,
            runner: ({ signal, onProgress }) => onConfirm(flattenedFiles, onProgress, signal),
        });

        setActiveTransferId(id);

        try {
            await promise;
            setActiveTransferId((curr) => {
                if (curr === id) {
                    setSelectedItems([]);
                    onClose();
                    return null;
                }
                return curr;
            });
        } catch (e) {
            setActiveTransferId((curr) => {
                if (curr !== id) return curr; // already backgrounded
                if (e?.name === 'AbortError') {
                    setError('Upload cancelled.');
                } else {
                    setError(e?.message || 'Upload failed');
                }
                return null;
            });
        }
    };

    const handleClose = () => {
        if (submitting) {
            handleRunInBackground();
        } else {
            setSelectedItems([]);
            setActiveTransferId(null);
            setError('');
            onClose();
        }
    };

    const progressPct = activeTransfer ? Math.min(100, Math.max(0, activeTransfer.progress || 0)) : 0;
    const transferred = activeTransfer?.transferredBytes || 0;
    const transferTotal = activeTransfer?.totalBytes || totalBytes;
    const remaining = Math.max(0, transferTotal - transferred);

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
                            <Text style={[styles.title, { color: themeColors.text || '#fff' }]}>
                                {submitting ? 'Uploading' : 'Upload Files'}
                            </Text>
                        </View>
                        <TouchableOpacity onPress={handleClose}>
                            <Icon name={submitting ? 'arrow-collapse-down' : 'close'} size={22} color={themeColors.textMuted || '#94a3b8'} />
                        </TouchableOpacity>
                    </View>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    {/* Selected Items List or Initial Drop Area */}
                    {selectedItems.length > 0 ? (
                        <View style={styles.filesContainer}>
                            <View style={styles.summaryBar}>
                                <Text style={[styles.summaryText, { color: themeColors.text }]}>
                                    {selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'} ({formatBytes(totalBytes)})
                                </Text>
                                {!submitting && (
                                    <View style={{ flexDirection: 'row', gap: 10 }}>
                                        <TouchableOpacity
                                            style={styles.addMoreBtn}
                                            onPress={handlePickFiles}
                                        >
                                            <Icon name="plus" size={14} color={themeColors.primaryLight || '#60a5fa'} />
                                            <Text style={[styles.addMoreText, { color: themeColors.primaryLight || '#60a5fa' }]}>Files</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.addMoreBtn}
                                            onPress={handlePickFolder}
                                        >
                                            <Icon name="folder-plus-outline" size={14} color={themeColors.primaryLight || '#60a5fa'} />
                                            <Text style={[styles.addMoreText, { color: themeColors.primaryLight || '#60a5fa' }]}>Folder</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>

                            <ScrollView style={styles.filesScroll} bounces={false}>
                                {selectedItems.map((item, idx) => (
                                    <View
                                        key={item.key + idx}
                                        style={[
                                            styles.fileRow,
                                            {
                                                backgroundColor: themeColors.bg || '#0f172a',
                                                borderColor: themeColors.border || '#334155',
                                            }
                                        ]}
                                    >
                                        <Icon
                                            name={item.kind === 'folder' ? 'folder-outline' : 'file-document-outline'}
                                            size={20}
                                            color={item.kind === 'folder' ? '#f59e0b' : (themeColors.primary || '#3b82f6')}
                                            style={{ marginRight: 10 }}
                                        />
                                        <View style={{ flex: 1, marginRight: 8 }}>
                                            <Text style={[styles.fileNameText, { color: themeColors.text }]} numberOfLines={1}>
                                                {item.name}
                                            </Text>
                                            <Text style={[styles.fileMetaText, { color: themeColors.textMuted }]}>
                                                {item.kind === 'folder'
                                                    ? `${item.fileCount} ${item.fileCount === 1 ? 'file' : 'files'} · ${formatBytes(item.size)}`
                                                    : formatBytes(item.size)}
                                            </Text>
                                        </View>
                                        {!submitting && (
                                            <TouchableOpacity
                                                onPress={() => handleRemoveItem(idx)}
                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                            >
                                                <Icon name="close-circle-outline" size={18} color="#ef4444" />
                                            </TouchableOpacity>
                                        )}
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
                                        minHeight: 54,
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
                        <View style={{ marginBottom: 16, gap: 6 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={{ color: themeColors.text || '#fff', fontSize: 12.5, fontWeight: '600', flex: 1, marginRight: 8 }} numberOfLines={1}>
                                    {activeTransfer?.name || `Uploading ${flattenedFiles.length} ${flattenedFiles.length === 1 ? 'file' : 'files'}...`}
                                </Text>
                                <Text style={{ color: themeColors.primary || '#3b82f6', fontSize: 12.5, fontWeight: '700' }}>
                                    {progressPct}%
                                </Text>
                            </View>
                            <View style={{ height: 7, borderRadius: 99, overflow: 'hidden', backgroundColor: themeColors.bg || '#0f172a' }}>
                                <View
                                    style={{
                                        height: '100%',
                                        width: `${progressPct}%`,
                                        backgroundColor: themeColors.primary || '#3b82f6',
                                        borderRadius: 99,
                                    }}
                                />
                            </View>
                            <Text style={{ color: themeColors.textMuted || '#94a3b8', fontSize: 11.5 }}>
                                {transferTotal > 0
                                    ? `${formatBytes(transferred)} / ${formatBytes(transferTotal)} · ${formatBytes(remaining)} remaining`
                                    : `${formatBytes(transferred)} uploaded...`}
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
                            onPress={submitting ? handleCancelUpload : handleClose}
                        >
                            <Text style={[styles.btnText, { color: submitting ? '#ef4444' : (themeColors.textMuted || '#94a3b8'), fontWeight: submitting ? '700' : '600' }]}>
                                {submitting ? 'Cancel Upload' : 'Cancel'}
                            </Text>
                        </TouchableOpacity>

                        {submitting ? (
                            <TouchableOpacity
                                style={[
                                    styles.btn,
                                    styles.uploadBtn,
                                    { backgroundColor: themeColors.primary || '#3b82f6' }
                                ]}
                                onPress={handleRunInBackground}
                            >
                                <View style={styles.btnContent}>
                                    <Icon name="arrow-collapse-down" size={16} color="#fff" style={styles.btnIcon} />
                                    <Text style={styles.uploadBtnText}>Background</Text>
                                </View>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={[
                                    styles.btn,
                                    styles.uploadBtn,
                                    {
                                        backgroundColor: selectedItems.length > 0 ? (themeColors.primary || '#3b82f6') : (themeColors.accent || '#334155'),
                                        opacity: selectedItems.length > 0 ? 1 : 0.6,
                                    }
                                ]}
                                onPress={handleUpload}
                                disabled={selectedItems.length === 0}
                            >
                                <View style={styles.btnContent}>
                                    <Icon name="upload" size={16} color="#fff" style={styles.btnIcon} />
                                    <Text style={styles.uploadBtnText}>
                                        {flattenedFiles.length > 1 ? `Upload (${flattenedFiles.length})` : 'Upload'}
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
