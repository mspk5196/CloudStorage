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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService } from '../services/fileService';

export default function FolderPickerModal({
    visible,
    onClose,
    title = 'Select Destination Folder',
    actionLabel = 'Confirm Destination',
    workspaceId,
    disabledFolderId = null,
    onConfirm,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155', bg: '#0f172a' }
}) {
    const insets = useSafeAreaInsets();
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
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[
                    styles.modalCard,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderColor: themeColors.border || '#334155',
                        paddingBottom: Math.max(insets.bottom, 16),
                    }
                ]}>
                    <View style={[styles.header, { borderBottomColor: themeColors.border || '#334155' }]}>
                        <View style={styles.headerLeft}>
                            <Icon name="folder-move-outline" size={22} color={themeColors.primary || '#3b82f6'} style={styles.headerIcon} />
                            <Text style={[styles.title, { color: themeColors.text || '#fff' }]}>{title}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} disabled={submitting}>
                            <Icon name="close" size={22} color={themeColors.textMuted || '#94a3b8'} />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator size="large" color={themeColors.primary || '#3b82f6'} style={styles.loader} />
                    ) : (
                        <FlatList
                            data={[{ id: null, name: 'Workspace Root (Home)', isRoot: true }, ...folders]}
                            keyExtractor={(item) => String(item.id || 'root')}
                            renderItem={({ item }) => {
                                const isSelected = selectedFolderId === item.id;
                                const isDisabled = disabledFolderId && String(item.id) === String(disabledFolderId);

                                return (
                                    <TouchableOpacity
                                        style={[
                                            styles.folderItem,
                                            { backgroundColor: themeColors.bg || '#0f172a', borderColor: themeColors.border || '#334155' },
                                            isSelected && { borderColor: themeColors.primary || '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.12)' },
                                            isDisabled && styles.disabledFolderItem,
                                        ]}
                                        disabled={isDisabled}
                                        onPress={() => setSelectedFolderId(item.id)}
                                    >
                                        <Icon
                                            name={item.isRoot ? 'home-outline' : 'folder-outline'}
                                            size={22}
                                            color={isSelected ? (themeColors.primary || '#3b82f6') : (themeColors.textMuted || '#94a3b8')}
                                            style={styles.folderIcon}
                                        />
                                        <Text style={[
                                            styles.folderName,
                                            { color: themeColors.text || '#fff' },
                                            isSelected && { color: themeColors.primary || '#3b82f6', fontWeight: 'bold' }
                                        ]}>
                                            {item.name}
                                        </Text>
                                        {isSelected && (
                                            <Icon name="check-circle" size={20} color={themeColors.primary || '#3b82f6'} style={styles.checkMark} />
                                        )}
                                    </TouchableOpacity>
                                );
                            }}
                            style={styles.list}
                        />
                    )}

                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={[styles.btn, styles.cancelBtn, { borderColor: themeColors.border || '#334155' }]}
                            onPress={onClose}
                            disabled={submitting}
                        >
                            <Text style={[styles.btnText, { color: themeColors.textMuted || '#94a3b8' }]}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.btn, styles.confirmBtn, { backgroundColor: themeColors.primary || '#3b82f6' }]}
                            onPress={handleConfirm}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#fff" />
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
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalCard: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: 1,
        paddingTop: 18,
        paddingHorizontal: 20,
        maxHeight: '75%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 14,
        borderBottomWidth: 1,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    headerIcon: {
        marginRight: 8,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1,
    },
    loader: {
        marginVertical: 40,
    },
    list: {
        marginVertical: 14,
    },
    folderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 13,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
    },
    disabledFolderItem: {
        opacity: 0.4,
    },
    folderIcon: {
        marginRight: 12,
    },
    folderName: {
        fontSize: 14,
        fontWeight: '500',
        flex: 1,
    },
    checkMark: {
        marginLeft: 8,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
        paddingTop: 6,
    },
    btn: {
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 10,
        minWidth: 85,
        alignItems: 'center',
    },
    cancelBtn: {
        borderWidth: 1,
    },
    confirmBtn: {},
    btnText: {
        fontWeight: '600',
        fontSize: 14,
    },
    confirmBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
