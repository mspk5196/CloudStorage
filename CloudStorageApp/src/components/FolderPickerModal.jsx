import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    TextInput,
    ScrollView,
    Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService } from '../services/fileService';
import { fetchWithAuth } from '../services/api';
import { API_URL } from '../utils/env';

export default function FolderPickerModal({
    visible,
    onClose,
    title = 'Select Destination Folder',
    actionLabel = 'Move Here',
    workspaceId,
    disabledFolderId = null,
    onConfirm,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155', bg: '#0f172a' }
}) {
    const insets = useSafeAreaInsets();
    const [allFolders, setAllFolders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Navigation stack for nested folder drill-down: [{ id: null, name: 'Root' }, ...]
    const [navStack, setNavStack] = useState([{ id: null, name: 'Workspace Root' }]);
    // Currently highlighted/selected folder ID (defaults to current folder in navStack)
    const [selectedFolderId, setSelectedFolderId] = useState(null);

    // Create inline folder state
    const [showCreateFolder, setShowCreateFolder] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [creatingFolder, setCreatingFolder] = useState(false);

    const currentFolder = navStack[navStack.length - 1];
    const currentFolderId = currentFolder ? currentFolder.id : null;

    const loadAllFolders = useCallback(async () => {
        if (!workspaceId) return;
        try {
            setLoading(true);
            const res = await fetchWithAuth(`${API_URL}/workspaces/${workspaceId}/folders`);
            if (res.ok) {
                const data = await res.json();
                const rawList = data.data || data || [];
                setAllFolders(rawList);
            } else {
                setAllFolders([]);
            }
        } catch (e) {
            console.error('Failed to load folders:', e);
            setAllFolders([]);
        } finally {
            setLoading(false);
        }
    }, [workspaceId]);

    useEffect(() => {
        if (visible && workspaceId) {
            setNavStack([{ id: null, name: 'Workspace Root' }]);
            setSelectedFolderId(null);
            setShowCreateFolder(false);
            setNewFolderName('');
            loadAllFolders();
        }
    }, [visible, workspaceId, loadAllFolders]);

    // Compute cycle-prevented disabled IDs: disabledFolderId AND all its descendants
    const disabledIds = useMemo(() => {
        const set = new Set();
        if (!disabledFolderId) return set;
        set.add(String(disabledFolderId));

        let added = true;
        while (added) {
            added = false;
            for (const f of allFolders) {
                if (f.parent_folder_id && set.has(String(f.parent_folder_id)) && !set.has(String(f.id))) {
                    set.add(String(f.id));
                    added = true;
                }
            }
        }
        return set;
    }, [disabledFolderId, allFolders]);

    // Subfolders of the current directory
    const currentSubfolders = useMemo(() => {
        return allFolders.filter(f =>
            currentFolderId ? String(f.parent_folder_id) === String(currentFolderId) : !f.parent_folder_id
        );
    }, [allFolders, currentFolderId]);

    if (!visible) return null;

    const handleEnterFolder = (folder) => {
        if (disabledIds.has(String(folder.id))) {
            Alert.alert('Cannot Select', 'Cannot move a folder into itself or its subfolders.');
            return;
        }
        setNavStack(prev => [...prev, { id: String(folder.id), name: folder.name }]);
        setSelectedFolderId(String(folder.id));
    };

    const handleGoBack = () => {
        if (navStack.length > 1) {
            const next = navStack.slice(0, navStack.length - 1);
            setNavStack(next);
            setSelectedFolderId(next[next.length - 1].id);
        }
    };

    const handleJumpToCrumb = (idx) => {
        const next = navStack.slice(0, idx + 1);
        setNavStack(next);
        setSelectedFolderId(next[next.length - 1].id);
    };

    const handleCreateInlineFolder = async () => {
        if (!newFolderName.trim() || !workspaceId) return;
        setCreatingFolder(true);
        try {
            await fileService.createFolder(workspaceId, newFolderName.trim(), currentFolderId);
            setNewFolderName('');
            setShowCreateFolder(false);
            await loadAllFolders();
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to create folder');
        } finally {
            setCreatingFolder(false);
        }
    };

    const handleConfirm = async () => {
        setSubmitting(true);
        try {
            // Target is selectedFolderId or current viewed folder
            const target = selectedFolderId !== undefined ? selectedFolderId : currentFolderId;
            await onConfirm(target);
            onClose();
        } catch (e) {
            console.error('Destination error:', e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const destinationName = selectedFolderId
        ? (allFolders.find(f => String(f.id) === String(selectedFolderId))?.name || currentFolder.name)
        : currentFolder.name;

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
                        paddingBottom: Math.max(insets.bottom + 8, 20),
                    }
                ]}>
                    {/* Header */}
                    <View style={[styles.header, { borderBottomColor: themeColors.border || '#334155' }]}>
                        <View style={styles.headerLeft}>
                            <Icon name="folder-move-outline" size={22} color={themeColors.primary || '#3b82f6'} style={styles.headerIcon} />
                            <Text style={[styles.title, { color: themeColors.text || '#fff' }]}>{title}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} disabled={submitting}>
                            <Icon name="close" size={22} color={themeColors.textMuted || '#94a3b8'} />
                        </TouchableOpacity>
                    </View>

                    {/* Navigation Path Breadcrumbs with Back button */}
                    <View style={[styles.navBar, { borderBottomColor: themeColors.border || '#334155' }]}>
                        {navStack.length > 1 && (
                            <TouchableOpacity
                                style={[styles.backBtn, { backgroundColor: themeColors.accent || '#334155' }]}
                                onPress={handleGoBack}
                            >
                                <Icon name="arrow-left" size={18} color={themeColors.text || '#fff'} />
                            </TouchableOpacity>
                        )}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.crumbScroll}>
                            {navStack.map((crumb, idx) => (
                                <React.Fragment key={crumb.id || 'root'}>
                                    {idx > 0 && <Icon name="chevron-right" size={14} color={themeColors.textMuted} style={{ marginHorizontal: 2 }} />}
                                    <TouchableOpacity
                                        style={[
                                            styles.crumbItem,
                                            idx === navStack.length - 1 && { backgroundColor: themeColors.accent }
                                        ]}
                                        onPress={() => handleJumpToCrumb(idx)}
                                    >
                                        <Icon
                                            name={idx === 0 ? 'home-outline' : 'folder-outline'}
                                            size={14}
                                            color={idx === navStack.length - 1 ? themeColors.primaryLight : themeColors.textMuted}
                                            style={{ marginRight: 4 }}
                                        />
                                        <Text style={[
                                            styles.crumbText,
                                            { color: idx === navStack.length - 1 ? themeColors.primaryLight : themeColors.textMuted },
                                            idx === navStack.length - 1 && { fontWeight: 'bold' }
                                        ]}>
                                            {crumb.name}
                                        </Text>
                                    </TouchableOpacity>
                                </React.Fragment>
                            ))}
                        </ScrollView>

                        {/* Inline Create Folder Button */}
                        <TouchableOpacity
                            style={[styles.createFolderToggle, { backgroundColor: themeColors.accent }]}
                            onPress={() => setShowCreateFolder(!showCreateFolder)}
                        >
                            <Icon name="folder-plus-outline" size={16} color={themeColors.primaryLight} />
                        </TouchableOpacity>
                    </View>

                    {/* Inline Create Folder Bar */}
                    {showCreateFolder && (
                        <View style={[styles.createFolderRow, { backgroundColor: themeColors.bg, borderColor: themeColors.border }]}>
                            <TextInput
                                style={[styles.createFolderInput, { color: themeColors.text }]}
                                placeholder="New folder name..."
                                placeholderTextColor={themeColors.textMuted}
                                value={newFolderName}
                                onChangeText={setNewFolderName}
                                autoFocus
                            />
                            <TouchableOpacity
                                style={[styles.createFolderBtn, { backgroundColor: themeColors.primary }]}
                                onPress={handleCreateInlineFolder}
                                disabled={creatingFolder}
                            >
                                {creatingFolder ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.createFolderBtnText}>Create</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Subfolders List */}
                    {loading ? (
                        <ActivityIndicator size="large" color={themeColors.primary || '#3b82f6'} style={styles.loader} />
                    ) : (
                        <FlatList
                            data={currentSubfolders}
                            keyExtractor={(item) => String(item.id)}
                            renderItem={({ item }) => {
                                const isSelected = String(selectedFolderId) === String(item.id);
                                const isDisabled = disabledIds.has(String(item.id));
                                const hasChildren = allFolders.some(f => String(f.parent_folder_id) === String(item.id));

                                return (
                                    <TouchableOpacity
                                        style={[
                                            styles.folderItem,
                                            { backgroundColor: themeColors.bg || '#0f172a', borderColor: themeColors.border || '#334155' },
                                            isSelected && { borderColor: themeColors.primary || '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.12)' },
                                            isDisabled && styles.disabledFolderItem,
                                        ]}
                                        disabled={isDisabled}
                                        onPress={() => {
                                            setSelectedFolderId(String(item.id));
                                        }}
                                    >
                                        <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                                            <Icon
                                                name="folder"
                                                size={22}
                                                color="#f59e0b"
                                            />
                                        </View>
                                        <View style={styles.folderDetails}>
                                            <Text style={[
                                                styles.folderName,
                                                { color: themeColors.text || '#fff' },
                                                isSelected && { color: themeColors.primary || '#3b82f6', fontWeight: 'bold' }
                                            ]}>
                                                {item.name}
                                            </Text>
                                            {isDisabled ? (
                                                <Text style={styles.disabledLabel}>Current item or subfolder</Text>
                                            ) : (
                                                <Text style={styles.folderMeta}>Tap to select</Text>
                                            )}
                                        </View>

                                        {/* Drill-down enter button */}
                                        {!isDisabled && (
                                            <TouchableOpacity
                                                style={[styles.enterFolderBtn, { backgroundColor: themeColors.accent }]}
                                                onPress={() => handleEnterFolder(item)}
                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                            >
                                                <Text style={[styles.enterFolderText, { color: themeColors.primaryLight }]}>
                                                    Open
                                                </Text>
                                                <Icon name="chevron-right" size={16} color={themeColors.primaryLight} />
                                            </TouchableOpacity>
                                        )}
                                    </TouchableOpacity>
                                );
                            }}
                            ListEmptyComponent={
                                <View style={styles.emptyContainer}>
                                    <Icon name="folder-outline" size={40} color={themeColors.textMuted} style={{ opacity: 0.5, marginBottom: 6 }} />
                                    <Text style={[styles.emptyText, { color: themeColors.textMuted }]}>
                                        No subfolders in this directory
                                    </Text>
                                    <Text style={[styles.emptySubText, { color: themeColors.textMuted }]}>
                                        You can confirm destination to place items here, or create a new subfolder above.
                                    </Text>
                                </View>
                            }
                            style={styles.list}
                        />
                    )}

                    {/* Bottom Selected Summary & Action Footer */}
                    <View style={[styles.footer, { borderTopColor: themeColors.border || '#334155' }]}>
                        <View style={styles.destSummary}>
                            <Text style={[styles.destLabel, { color: themeColors.textMuted }]}>Target:</Text>
                            <Text style={[styles.destName, { color: themeColors.text }]} numberOfLines={1}>
                                {destinationName}
                            </Text>
                        </View>

                        <View style={styles.btnRow}>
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
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'flex-end',
    },
    modalCard: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: 1,
        paddingTop: 18,
        paddingHorizontal: 20,
        maxHeight: '80%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 12,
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

    // ── Breadcrumbs ──
    navBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
    },
    backBtn: {
        width: 30,
        height: 30,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    crumbScroll: {
        flexDirection: 'row',
        alignItems: 'center',
        flexGrow: 1,
    },
    crumbItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    crumbText: {
        fontSize: 12,
        fontWeight: '500',
    },
    createFolderToggle: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 8,
    },

    // ── Create Folder ──
    createFolderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 10,
        borderWidth: 1,
        marginTop: 8,
    },
    createFolderInput: {
        flex: 1,
        fontSize: 13,
        paddingVertical: 4,
        paddingHorizontal: 8,
    },
    createFolderBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
    },
    createFolderBtnText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: 'bold',
    },

    // ── List ──
    loader: {
        marginVertical: 40,
    },
    list: {
        marginVertical: 10,
        maxHeight: 280,
    },
    folderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
    },
    disabledFolderItem: {
        opacity: 0.4,
    },
    iconBox: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    folderDetails: {
        flex: 1,
    },
    folderName: {
        fontSize: 14,
        fontWeight: '600',
    },
    folderMeta: {
        fontSize: 11,
        color: '#94a3b8',
        marginTop: 1,
    },
    disabledLabel: {
        fontSize: 10,
        color: '#ef4444',
        marginTop: 1,
    },
    enterFolderBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        gap: 2,
    },
    enterFolderText: {
        fontSize: 12,
        fontWeight: '600',
    },

    emptyContainer: {
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 4,
    },
    emptySubText: {
        fontSize: 11,
        textAlign: 'center',
        lineHeight: 16,
    },

    // ── Footer ──
    footer: {
        paddingTop: 12,
        borderTopWidth: 1,
    },
    destSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 6,
    },
    destLabel: {
        fontSize: 12,
        fontWeight: '500',
    },
    destName: {
        fontSize: 13,
        fontWeight: 'bold',
        flex: 1,
    },
    btnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    btn: {
        paddingHorizontal: 18,
        paddingVertical: 11,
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
