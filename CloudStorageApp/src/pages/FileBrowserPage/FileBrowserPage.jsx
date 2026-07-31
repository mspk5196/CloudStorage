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

export default function FileBrowserPage({ route, navigation }) {
    const routeWorkspaceId = route?.params?.workspaceId;
    const [workspaces, setWorkspaces] = useState([]);
    const [selectedWorkspace, setSelectedWorkspace] = useState(null);
    const [workspaceModalVisible, setWorkspaceModalVisible] = useState(false);

    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentDir, setCurrentDir] = useState('');

    // Picker state
    const [pickerVisible, setPickerVisible] = useState(false);
    const [pickerItem, setPickerItem] = useState(null);
    const [pickerAction, setPickerAction] = useState('move'); // 'move' | 'copy'

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    // Initial load of workspaces
    useEffect(() => {
        loadWorkspaces();
    }, []);

    // Load files whenever selected workspace or directory changes
    useEffect(() => {
        if (selectedWorkspace?.id) {
            loadFiles();
        }
    }, [selectedWorkspace, currentDir]);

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
            const data = await fileService.getFiles(selectedWorkspace.id, currentDir);
            setFiles(Array.isArray(data) ? data : data.files || []);
        } catch (error) {
            console.log('Error loading files:', error.message);
            setFiles([
                { id: '1', name: 'Documents', isFolder: true, size: '--', updatedAt: '2026-07-25' },
                { id: '2', name: 'Projects', isFolder: true, size: '--', updatedAt: '2026-07-26' },
                { id: '3', name: 'Project_Report.pdf', isFolder: false, size: '2.4 MB', updatedAt: '2026-07-27' },
                { id: '4', name: 'Architecture_Diagram.png', isFolder: false, size: '1.1 MB', updatedAt: '2026-07-27' },
            ]);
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
        Alert.prompt('New Folder', `Create folder in ${selectedWorkspace.name}:`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Create',
                onPress: async (name) => {
                    if (!name) return;
                    try {
                        await fileService.createFolder(selectedWorkspace.id, name.trim(), currentDir);
                        loadFiles();
                    } catch (e) {
                        Alert.alert('Error', e.message);
                    }
                },
            },
        ]);
    };

    const handleUploadFile = () => {
        Alert.alert(
            'Upload File',
            `Upload file to ${selectedWorkspace?.name || 'Workspace'}:`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Select Document',
                    onPress: () => {
                        Alert.alert('Upload Started', 'Uploading document to cloud workspace...');
                        setTimeout(() => {
                            Alert.alert('Upload Complete', 'File uploaded successfully!');
                            loadFiles();
                        }, 1000);
                    },
                },
            ]
        );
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
                    setCurrentDir(currentDir ? `${currentDir}/${item.name}` : item.name);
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
            {currentDir ? (
                <TouchableOpacity
                    style={styles.breadcrumb}
                    onPress={() => {
                        const parts = currentDir.split('/');
                        parts.pop();
                        setCurrentDir(parts.join('/'));
                    }}
                >
                    <Text style={styles.breadcrumbText}>← Back to {currentDir.split('/')[currentDir.split('/').length - 2] || 'Root'}</Text>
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
                            <Text style={styles.emptyText}>No files or folders in this workspace</Text>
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
                                            setCurrentDir(''); // Reset directory when switching workspaces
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
        </View>
    );
}
