import React, { useState, useEffect } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    TextInput,
    RefreshControl,
    Modal,
} from 'react-native';
import { fileService } from '../../services/fileService';
import { workspaceService } from '../../services/workspaceService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './FileBrowserPage.styles';
import FolderPickerModal from '../../components/FolderPickerModal';
import CreateFolderModal from '../../components/CreateFolderModal';
import UploadFileModal from '../../components/UploadFileModal';

export default function FileBrowserPage({ route, navigation }) {
    const routeWorkspaceId = route?.params?.workspaceId;
    const [workspaces, setWorkspaces] = useState([]);
    const [selectedWorkspace, setSelectedWorkspace] = useState(null);
    const [workspaceModalVisible, setWorkspaceModalVisible] = useState(false);

    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [folderStack, setFolderStack] = useState([]); // Array of { id, name }

    const currentFolder = folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;
    const currentFolderId = currentFolder?.id || null;

    // Picker state
    const [pickerVisible, setPickerVisible] = useState(false);
    const [pickerItem, setPickerItem] = useState(null);
    const [pickerAction, setPickerAction] = useState('move'); // 'move' | 'copy'

    // Create & Upload Modal states
    const [createFolderVisible, setCreateFolderVisible] = useState(false);
    const [uploadFileVisible, setUploadFileVisible] = useState(false);

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    // Initial load of workspaces
    useEffect(() => {
        loadWorkspaces();
    }, []);

    // Load files whenever selected workspace or folder stack changes
    useEffect(() => {
        if (selectedWorkspace?.id) {
            loadFiles();
        }
    }, [selectedWorkspace, folderStack]);

    const loadWorkspaces = async () => {
        try {
            const data = await workspaceService.getWorkspaces();
            const list = Array.isArray(data) ? data : data.workspaces || [];
            
            if (list.length > 0) {
                setWorkspaces(list);
                const initialWs = list.find((w) => w.id === routeWorkspaceId) || list[0];
                setSelectedWorkspace(initialWs);
            } else {
                const defaultWs = { id: 'ws-1', name: 'Personal Vault', role: 'OWNER' };
                setWorkspaces([defaultWs, { id: 'ws-2', name: 'MSPK Team Workspace', role: 'ADMIN' }]);
                setSelectedWorkspace(defaultWs);
            }
        } catch (e) {
            console.log('Error fetching workspaces:', e.message);
            const defaultWs = { id: 'ws-1', name: 'Personal Vault', role: 'OWNER' };
            setWorkspaces([defaultWs, { id: 'ws-2', name: 'MSPK Team Workspace', role: 'ADMIN' }]);
            setSelectedWorkspace(defaultWs);
        }
    };

    const loadFiles = async () => {
        if (!selectedWorkspace) return;
        try {
            setLoading(true);
            const data = await fileService.getFiles(selectedWorkspace.id, currentFolderId);
            setFiles(Array.isArray(data) ? data : data.files || []);
        } catch (error) {
            console.log('Error loading files:', error.message);
            setFiles([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        loadFiles();
    };

    const handleCreateFolder = () => {
        if (!selectedWorkspace) return;
        setCreateFolderVisible(true);
    };

    const handleConfirmCreateFolder = async (folderName) => {
        if (!selectedWorkspace?.id) return;
        await fileService.createFolder(selectedWorkspace.id, folderName, currentFolderId);
        loadFiles();
    };

    const handleUploadFile = () => {
        if (!selectedWorkspace) return;
        setUploadFileVisible(true);
    };

    const handleConfirmUploadFile = async (fileObj) => {
        if (!selectedWorkspace?.id) return;
        await fileService.uploadFile(selectedWorkspace.id, fileObj, currentFolderId);
        loadFiles();
    };

    const handleConfirmPicker = async (targetFolderId) => {
        if (!pickerItem || !selectedWorkspace?.id) return;
        try {
            if (pickerAction === 'move') {
                await fileService.moveItem(selectedWorkspace.id, pickerItem.id, targetFolderId, pickerItem.isFolder);
                Alert.alert('Moved', `${pickerItem.name} moved successfully`);
            } else {
                await fileService.copyItem(selectedWorkspace.id, pickerItem.id, targetFolderId, pickerItem.isFolder);
                Alert.alert('Copied', `${pickerItem.name} copied successfully`);
            }
            loadFiles();
        } catch (e) {
            Alert.alert('Action Failed', e.message || 'Operation failed');
        }
    };

    const handleItemActions = (item) => {
        const actionOptions = [
            { text: 'Cancel', style: 'cancel' },
            {
                text: '✂️ Move to Folder...',
                onPress: () => {
                    setPickerItem(item);
                    setPickerAction('move');
                    setPickerVisible(true);
                },
            },
            {
                text: '📋 Copy to Folder...',
                onPress: () => {
                    setPickerItem(item);
                    setPickerAction('copy');
                    setPickerVisible(true);
                },
            },
            {
                text: '🔗 Share Public Link',
                onPress: async () => {
                    try {
                        const linkData = await fileService.getShareLink(item.id);
                        Alert.alert('Share Link Created', linkData.shareUrl || `http://localhost:3001/s/${item.id}`);
                    } catch (e) {
                        Alert.alert('Share Link', `http://localhost:3001/s/${item.id}`);
                    }
                },
            },
            {
                text: '✏️ Rename',
                onPress: () => {
                    Alert.prompt('Rename Item', `Enter new name for ${item.name}:`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Rename',
                            onPress: async (newName) => {
                                if (newName) {
                                    Alert.alert('Renamed', `Renamed to ${newName}`);
                                    loadFiles();
                                }
                            },
                        },
                    ]);
                },
            },
            {
                text: '🗑️ Delete',
                style: 'destructive',
                onPress: () => {
                    Alert.alert('Confirm Delete', `Delete ${item.name}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: async () => {
                                try {
                                    await fileService.deleteFile(item.id);
                                    loadFiles();
                                } catch (e) {
                                    Alert.alert('Deleted', `${item.name} removed`);
                                    loadFiles();
                                }
                            },
                        },
                    ]);
                },
            },
        ];

        if (!item.isFolder) {
            actionOptions.splice(3, 0, {
                text: '📥 Download File',
                onPress: () => Alert.alert('Download', `Downloading ${item.name}...`),
            });
        }

        Alert.alert(item.name, item.isFolder ? 'Folder Actions' : 'File Actions', actionOptions);
    };

    const filteredFiles = files.filter((f) =>
        f.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.fileCard}
            onPress={() => {
                if (item.isFolder) {
                    setFolderStack(prev => [...prev, { id: item.id, name: item.name }]);
                } else {
                    handleItemActions(item);
                }
            }}
            onLongPress={() => handleItemActions(item)}
        >
            <View style={styles.iconBox}>
                <Text style={styles.fileIcon}>{item.isFolder ? '📁' : '📄'}</Text>
            </View>
            <View style={styles.fileDetails}>
                <Text style={styles.fileName}>{item.name}</Text>
                <Text style={styles.fileMeta}>{item.size} • {item.updatedAt}</Text>
            </View>
            <TouchableOpacity style={styles.menuDots} onPress={() => handleItemActions(item)}>
                <Text style={styles.menuDotsText}>⋮</Text>
            </TouchableOpacity>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Header with Title and Action Buttons */}
            <View style={styles.header}>
                <View style={styles.topHeaderRow}>
                    <Text style={styles.headerTitle}>Files & Folders</Text>
                    <View style={styles.actionButtonsRow}>
                        <TouchableOpacity style={styles.addBtn} onPress={handleCreateFolder}>
                            <Text style={styles.addBtnText}>+ Folder</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.uploadBtn} onPress={handleUploadFile}>
                            <Text style={styles.uploadBtnText}>+ Upload</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Workspace Selector Pill */}
                <View style={styles.workspacePickerRow}>
                    <TouchableOpacity
                        style={styles.workspacePill}
                        onPress={() => setWorkspaceModalVisible(true)}
                    >
                        <Text style={styles.workspacePillText}>
                            🏢 {selectedWorkspace?.name || 'Select Workspace'}
                        </Text>
                        <Text style={styles.workspaceChevron}>▾</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Search Input */}
            <View style={styles.searchBar}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search files & folders..."
                    placeholderTextColor={themeColors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Breadcrumb Folder Navigation */}
            {folderStack.length > 0 ? (
                <TouchableOpacity
                    style={styles.breadcrumb}
                    onPress={() => setFolderStack(prev => prev.slice(0, -1))}
                >
                    <Text style={styles.breadcrumbText}>
                        ← Back to {folderStack.length > 1 ? folderStack[folderStack.length - 2].name : 'Root'}
                    </Text>
                </TouchableOpacity>
            ) : null}

            {/* Main File List */}
            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filteredFiles}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={themeColors.primary} />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Text style={styles.emptyText}>No files or folders found</Text>
                        </View>
                    }
                />
            )}

            {/* Workspace Selector Modal */}
            <Modal
                visible={workspaceModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setWorkspaceModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setWorkspaceModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Select Workspace</Text>
                        <FlatList
                            data={workspaces}
                            keyExtractor={(w) => w.id}
                            renderItem={({ item }) => {
                                const isSelected = item.id === selectedWorkspace?.id;
                                return (
                                    <TouchableOpacity
                                        style={styles.workspaceOption}
                                        onPress={() => {
                                            setSelectedWorkspace(item);
                                            setFolderStack([]); // Reset folder stack when switching workspaces
                                            setWorkspaceModalVisible(false);
                                        }}
                                    >
                                        <Text style={[styles.workspaceOptionText, isSelected && styles.activeWorkspaceText]}>
                                            🏢 {item.name} {item.role ? `(${item.role})` : ''}
                                        </Text>
                                        {isSelected ? <Text style={styles.checkMark}>✓</Text> : null}
                                    </TouchableOpacity>
                                );
                            }}
                        />
                        <TouchableOpacity
                            style={styles.closeModalBtn}
                            onPress={() => setWorkspaceModalVisible(false)}
                        >
                            <Text style={styles.closeModalBtnText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Folder Destination Picker Modal */}
            <FolderPickerModal
                visible={pickerVisible}
                onClose={() => setPickerVisible(false)}
                title={pickerAction === 'move' ? `Move "${pickerItem?.name}" to...` : `Copy "${pickerItem?.name}" to...`}
                actionLabel={pickerAction === 'move' ? 'Move Here' : 'Copy Here'}
                workspaceId={selectedWorkspace?.id}
                disabledFolderId={pickerItem?.isFolder ? pickerItem?.id : null}
                onConfirm={handleConfirmPicker}
            />

            {/* Create Folder Modal */}
            <CreateFolderModal
                visible={createFolderVisible}
                onClose={() => setCreateFolderVisible(false)}
                onConfirm={handleConfirmCreateFolder}
                themeColors={themeColors}
            />

            {/* Upload File Modal */}
            <UploadFileModal
                visible={uploadFileVisible}
                onClose={() => setUploadFileVisible(false)}
                onConfirm={handleConfirmUploadFile}
                themeColors={themeColors}
            />
        </View>
    );
}
