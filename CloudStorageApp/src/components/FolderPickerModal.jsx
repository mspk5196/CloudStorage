import React, { useState, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { fileService } from '../services/fileService';

export default function FolderPickerModal({
    visible,
    onClose,
    title = 'Select Destination Folder',
    actionLabel = 'Confirm Destination',
    workspaceId,
    disabledFolderId = null,
    onConfirm,
    themeColors = { bgCard: '#1e293b', textPrimary: '#f8fafc', textMuted: '#94a3b8', border: '#334155', accent: '#3b82f6' }
}) {
    const [folders, setFolders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedFolderId, setSelectedFolderId] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (visible && workspaceId) {
            setLoading(true);
            setSelectedFolderId(null);
            fileService.getFiles(workspaceId, null)
                .then(items => {
                    const folderList = (items || []).filter(i => i.isFolder);
                    setFolders(folderList);
                })
                .catch(() => setFolders([]))
                .finally(() => setLoading(false));
        }
    }, [visible, workspaceId]);

    if (!visible) return null;

    const handleConfirm = async () => {
        setSubmitting(true);
        try {
            await onConfirm(selectedFolderId);
            onClose();
        } catch (e) {
            console.log('Move/Copy error:', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard || '#1e293b' }]}>
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: themeColors.textPrimary || '#fff' }]}>{title}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Text style={styles.closeBtn}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator size="large" color="#3b82f6" style={{ marginVertical: 30 }} />
                    ) : (
                        <FlatList
                            data={[{ id: null, name: '🏠 Workspace Root (Home)', isRoot: true }, ...folders]}
                            keyExtractor={(item) => String(item.id || 'root')}
                            renderItem={({ item }) => {
                                const isSelected = selectedFolderId === item.id;
                                const isDisabled = disabledFolderId && String(item.id) === String(disabledFolderId);

                                return (
                                    <TouchableOpacity
                                        style={[
                                            styles.folderItem,
                                            isSelected && styles.selectedFolderItem,
                                            isDisabled && styles.disabledFolderItem,
                                        ]}
                                        disabled={isDisabled}
                                        onPress={() => setSelectedFolderId(item.id)}
                                    >
                                        <Text style={styles.folderIcon}>{item.isRoot ? '🏠' : '📁'}</Text>
                                        <Text style={[styles.folderName, { color: themeColors.textPrimary || '#fff' }]}>
                                            {item.name}
                                        </Text>
                                        {isSelected && <Text style={styles.checkMark}>✓</Text>}
                                    </TouchableOpacity>
                                );
                            }}
                            style={styles.list}
                        />
                    )}

                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} disabled={submitting || loading}>
                            {submitting ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <Text style={styles.confirmBtnText}>{actionLabel}</Text>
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
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxHeight: '80%',
        borderRadius: 16,
        padding: 20,
        elevation: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 17,
        fontWeight: 'bold',
    },
    closeBtn: {
        fontSize: 18,
        color: '#94a3b8',
        padding: 4,
    },
    list: {
        maxHeight: 280,
    },
    folderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 6,
        backgroundColor: 'rgba(255,255,255,0.04)',
    },
    selectedFolderItem: {
        backgroundColor: 'rgba(59,130,246,0.2)',
        borderWidth: 1,
        borderColor: '#3b82f6',
    },
    disabledFolderItem: {
        opacity: 0.4,
    },
    folderIcon: {
        fontSize: 18,
        marginRight: 10,
    },
    folderName: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
    },
    checkMark: {
        color: '#3b82f6',
        fontWeight: 'bold',
        fontSize: 16,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
        marginTop: 16,
    },
    cancelBtn: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#475569',
    },
    cancelBtnText: {
        color: '#94a3b8',
        fontSize: 14,
    },
    confirmBtn: {
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 8,
        backgroundColor: '#3b82f6',
    },
    confirmBtnText: {
        color: '#ffffff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
