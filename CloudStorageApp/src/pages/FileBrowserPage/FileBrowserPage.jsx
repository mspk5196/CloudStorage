import React, { useState, useEffect, useCallback, useRef } from 'react';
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
    ScrollView,
    DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService } from '../../services/fileService';
import { workspaceService } from '../../services/workspaceService';
import { deviceService } from '../../services/deviceService';
import { getAuthToken } from '../../services/api';
import { nativeFileService } from '../../services/nativeFileService';
import { API_URL } from '../../utils/env';
import { useTheme } from '../../context/ThemeContext';
import { useTransfers } from '../../context/TransferContext';
import { hasCapability, isWorkspaceOwner } from '../../utils/permissions';
import { getStyles } from './FileBrowserPage.styles';
import FolderPickerModal from '../../components/FolderPickerModal';
import CreateFolderModal from '../../components/CreateFolderModal';
import UploadFileModal from '../../components/UploadFileModal';
import RenameModal from '../../components/RenameModal';
import ShareModal from '../../components/ShareModal';

export function getFileIconMeta(item) {
    if (item.isFolder) {
        return { name: 'folder', color: '#f59e0b' };
    }
    const ext = (item.name || '').split('.').pop().toLowerCase();
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
    const docExts = ['doc', 'docx', 'txt', 'rtf', 'odt'];
    const sheetExts = ['xls', 'xlsx', 'csv'];
    const slideExts = ['ppt', 'pptx'];
    const videoExts = ['mp4', 'mov', 'webm', 'mkv', 'avi'];
    const audioExts = ['mp3', 'wav', 'ogg', 'm4a', 'flac'];
    const codeExts = ['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'py', 'java', 'c', 'cpp', 'sh', 'sql', 'md'];
    const zipExts = ['zip', 'rar', '7z', 'tar', 'gz'];

    if (imageExts.includes(ext)) return { name: 'file-image', color: '#ec4899' };
    if (ext === 'pdf') return { name: 'file-pdf-box', color: '#ef4444' };
    if (sheetExts.includes(ext)) return { name: 'file-excel', color: '#10b981' };
    if (slideExts.includes(ext)) return { name: 'file-powerpoint', color: '#f97316' };
    if (videoExts.includes(ext)) return { name: 'file-video', color: '#8b5cf6' };
    if (audioExts.includes(ext)) return { name: 'file-music', color: '#06b6d4' };
    if (codeExts.includes(ext)) return { name: 'file-code', color: '#6366f1' };
    if (zipExts.includes(ext)) return { name: 'folder-zip', color: '#eab308' };
    if (docExts.includes(ext)) return { name: 'file-document', color: '#3b82f6' };
    return { name: 'file-outline', color: '#94a3b8' };
}

export default function FileBrowserPage({ route, navigation }) {
    const insets = useSafeAreaInsets();
    const routeWorkspaceId = route?.params?.workspaceId;
    const routeFolderId = route?.params?.folderId;
    const routeFolderName = route?.params?.folderName;
    const routeSharedMode = route?.params?.sharedMode;
    const routeAccessLevel = route?.params?.accessLevel;
    const routeWorkspaceName = route?.params?.workspaceName;
    const [workspaces, setWorkspaces] = useState([]);
    const [selectedWorkspace, setSelectedWorkspace] = useState(null);
    const [sharedContext, setSharedContext] = useState(null);
    const [workspaceDetails, setWorkspaceDetails] = useState(null);
    const [workspaceModalVisible, setWorkspaceModalVisible] = useState(false);

    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [folderStack, setFolderStack] = useState([]); // Array of { id, name }

    const currentFolder = folderStack.length > 0 ? folderStack[folderStack.length - 1] : null;
    const currentFolderId = currentFolder?.id || null;

    // Devices & online status
    const [devices, setDevices] = useState([]);
    const [devicesLoading, setDevicesLoading] = useState(false);

    // Multi-selection state
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Search toggle
    const [searchVisible, setSearchVisible] = useState(false);

    // Item actions bottom sheet
    const [actionItem, setActionItem] = useState(null);

    // Opening file loading indicator
    const [openingFile, setOpeningFile] = useState(null);

    // Modals
    const [shareTarget, setShareTarget] = useState(null);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [pickerItem, setPickerItem] = useState(null);
    const [pickerAction, setPickerAction] = useState('move'); // 'move' | 'copy'
    const [createFolderVisible, setCreateFolderVisible] = useState(false);
    const [uploadFileVisible, setUploadFileVisible] = useState(false);
    const [renameTarget, setRenameTarget] = useState(null);
    const { trackNativeDownload } = useTransfers();

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const activeWorkspaceId = sharedContext ? sharedContext.workspaceId : selectedWorkspace?.id;
    const activeWorkspaceName = sharedContext ? sharedContext.workspaceName : selectedWorkspace?.name;
    const activeWsCtx = workspaceDetails || selectedWorkspace;
    const sharedLevel = sharedContext ? String(sharedContext.accessLevel || 'READ').toUpperCase() : null;
    const canUpload = sharedContext
        ? (sharedLevel === 'WRITE' || sharedLevel === 'FULL')
        : hasCapability(activeWsCtx, 'FILES_UPLOAD');
    const canCreateFolder = sharedContext
        ? (sharedLevel === 'WRITE' || sharedLevel === 'FULL')
        : hasCapability(activeWsCtx, 'FOLDERS_CREATE');
    const canDelete = sharedContext
        ? (sharedLevel === 'WRITE' || sharedLevel === 'FULL')
        : hasCapability(activeWsCtx, 'FILES_DELETE');
    const canShare = sharedContext
        ? (sharedLevel === 'FULL')
        : hasCapability(activeWsCtx, 'FILES_SHARE_EXTERNAL');
    const canModify = sharedContext
        ? (sharedLevel === 'WRITE' || sharedLevel === 'FULL')
        : (isWorkspaceOwner(activeWsCtx) || canUpload || canCreateFolder);

    // Check device online
    const isDeviceOnline = (d) => d.status === 'ONLINE';
    const onlineDevicesCount = devices.filter(isDeviceOnline).length;
    const hasOnlineDevice = onlineDevicesCount > 0;

    const loadWorkspaces = useCallback(async () => {
        try {
            const data = await workspaceService.getWorkspaces();
            const list = Array.isArray(data) ? data : data.workspaces || [];
            setWorkspaces(list);
            if (list.length > 0) {
                const matched = routeWorkspaceId
                    ? list.find((w) => String(w.id) === String(routeWorkspaceId))
                    : null;
                setSelectedWorkspace((prev) => matched || (prev && list.find((w) => String(w.id) === String(prev.id))) || list[0]);
            } else {
                setSelectedWorkspace(null);
            }
        } catch (e) {
            console.log('Error fetching workspaces:', e.message);
            setWorkspaces([]);
        }
    }, [routeWorkspaceId]);

    const loadDevices = useCallback(async (wsId) => {
        if (!wsId) return;
        setDevicesLoading(true);
        try {
            const devList = await deviceService.getDevices(wsId);
            setDevices(devList || []);
        } catch (e) {
            setDevices([]);
        } finally {
            setDevicesLoading(false);
        }
    }, []);

    const loadFiles = useCallback(async () => {
        if (!activeWorkspaceId) {
            setFiles([]);
            setLoading(false);
            setRefreshing(false);
            return;
        }
        try {
            setLoading(true);
            const data = await fileService.getFiles(activeWorkspaceId, currentFolderId);
            setFiles(Array.isArray(data) ? data : data.files || []);
        } catch (error) {
            console.log('Error loading files:', error.message);
            setFiles([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [activeWorkspaceId, currentFolderId]);

    useEffect(() => {
        loadWorkspaces();
    }, [loadWorkspaces]);

    useEffect(() => {
        if (routeFolderId && routeWorkspaceId) {
            const hasWorkspaceMembership = workspaces.some((w) => String(w.id) === String(routeWorkspaceId));
            if (routeSharedMode || !hasWorkspaceMembership) {
                setSharedContext({
                    workspaceId: routeWorkspaceId,
                    folderId: String(routeFolderId),
                    folderName: routeFolderName || 'Shared Folder',
                    accessLevel: routeAccessLevel || 'READ',
                    workspaceName: routeWorkspaceName || 'Shared',
                });
            } else {
                setSharedContext(null);
            }
            setFolderStack([{ id: String(routeFolderId), name: routeFolderName || 'Shared Folder' }]);
        }
    }, [routeWorkspaceId, routeFolderId, routeFolderName, routeSharedMode, routeAccessLevel, routeWorkspaceName, workspaces]);

    useEffect(() => {
        if (activeWorkspaceId) {
            loadFiles();
            loadDevices(activeWorkspaceId);
            if (!sharedContext) {
                workspaceService.getWorkspaceById(activeWorkspaceId)
                    .then((details) => setWorkspaceDetails(details || selectedWorkspace))
                    .catch(() => setWorkspaceDetails(selectedWorkspace));
            } else {
                setWorkspaceDetails(null);
            }
            setSelectedIds(new Set());
            setSelectionMode(false);
        }
    }, [activeWorkspaceId, sharedContext, selectedWorkspace, folderStack, loadFiles, loadDevices]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadFiles();
        if (activeWorkspaceId) {
            loadDevices(activeWorkspaceId);
        }
    };

    // ── Open File in Default Selection Tool ──
    const handleOpenInDefaultApp = async (file) => {
        if (!hasOnlineDevice) {
            Alert.alert(
                'Storage Device Offline',
                'The host storage connector is offline. File access requires an active connector running on your host machine. Do you want to try anyway?',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Try Anyway', onPress: () => performOpenInDefaultApp(file) }
                ]
            );
            return;
        }
        await performOpenInDefaultApp(file);
    };

    const performOpenInDefaultApp = async (file) => {
        try {
            setOpeningFile(file);
            const token = await getAuthToken();
            const inlineUrl = `${API_URL}/files/workspace/${activeWorkspaceId}/${file.id}/download?inline=true&token=${token}`;
            await nativeFileService.openInDefaultApp(inlineUrl, file.name, file.mimeType);
        } catch (e) {
            Alert.alert('Open Failed', e.message || 'Could not open file in device selection tool');
        } finally {
            setOpeningFile(null);
        }
    };

    // ── Download File ──
    const handleDownloadFile = async (file) => {
        if (!hasOnlineDevice) {
            Alert.alert(
                'Storage Device Offline',
                'The host storage connector is offline. The download may fail if the connector is not active.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Download Anyway', onPress: () => performDownload(file) }
                ]
            );
            return;
        }
        performDownload(file);
    };

    const performDownload = async (file) => {
        try {
            const token = await getAuthToken();
            const downloadUrl = `${API_URL}/files/workspace/${activeWorkspaceId}/${file.id}/download?token=${token}`;
            const res = await nativeFileService.downloadFile(downloadUrl, file.name, file.mimeType, {
                size: file.size,
                workspaceName: activeWorkspaceName,
            });
            if (res?.downloadId) {
                trackNativeDownload({
                    downloadId: res.downloadId,
                    name: file.name,
                    totalBytes: file.rawSize || 0,
                });
            }
        } catch (e) {
            Alert.alert('Download Error', e.message || 'Could not start download');
        }
    };

    // ── Download Folder as ZIP ──
    const handleDownloadFolder = async (folder) => {
        if (!activeWorkspaceId || !folder?.id) return;
        if (!hasOnlineDevice) {
            Alert.alert(
                'Storage Device Offline',
                'Cannot download folder: The storage connector for this workspace is currently offline. Please ensure the MyStor Connector app is running on the host device.'
            );
            return;
        }
        try {
            const res = await fileService.downloadFolder(activeWorkspaceId, folder.id, folder.name);
            if (res?.downloadId) {
                trackNativeDownload({
                    downloadId: res.downloadId,
                    name: `${folder.name}.zip`,
                    totalBytes: 0,
                });
            }
        } catch (e) {
            Alert.alert('Download Error', e.message || 'Could not download folder as zip');
        }
    };

    // ── Download Multi-Selected Items (Zipped) ──
    const handleDownloadSelected = async () => {
        if (!activeWorkspaceId || selectedIds.size === 0) return;
        if (!hasOnlineDevice) {
            Alert.alert(
                'Storage Device Offline',
                'Cannot download: The storage connector for this workspace is offline. Please start the MyStor Connector app on your host machine.'
            );
            return;
        }

        const selectedItems = files.filter(f => selectedIds.has(f.id));
        if (selectedItems.length === 0) return;

        try {
            let res;
            let zipName = 'Archive.zip';
            if (selectedItems.length === 1 && selectedItems[0].isFolder) {
                zipName = `${selectedItems[0].name}.zip`;
                res = await fileService.downloadFolder(activeWorkspaceId, selectedItems[0].id, selectedItems[0].name);
            } else if (selectedItems.length === 1 && !selectedItems[0].isFolder) {
                await performDownload(selectedItems[0]);
                setSelectionMode(false);
                setSelectedIds(new Set());
                return;
            } else {
                const fileIds = selectedItems.filter(i => !i.isFolder).map(i => i.id);
                const folderIds = selectedItems.filter(i => i.isFolder).map(i => i.id);
                const currentName = currentFolder?.name || activeWorkspaceName || 'files';
                zipName = `${currentName.replace(/[^a-zA-Z0-9_-]/g, '_')}_archive.zip`;
                res = await fileService.downloadBatch(activeWorkspaceId, fileIds, folderIds, zipName);
            }
            if (res?.downloadId) {
                trackNativeDownload({
                    downloadId: res.downloadId,
                    name: zipName,
                    totalBytes: 0,
                });
            }
            setSelectionMode(false);
            setSelectedIds(new Set());
        } catch (e) {
            Alert.alert('Download Error', e.message || 'Failed to download selected items');
        }
    };

    // ── Delete Single Item ──
    const handleDeleteItem = (item) => {
        Alert.alert('Confirm Delete', `Delete "${item.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        if (item.isFolder) {
                            await fileService.deleteFolder(activeWorkspaceId, item.id);
                        } else {
                            await fileService.deleteFile(activeWorkspaceId, item.id);
                        }
                        loadFiles();
                    } catch (e) {
                        Alert.alert('Delete Failed', e.message || 'Could not delete item');
                    }
                },
            },
        ]);
    };

    // ── Create Folder ──
    const handleCreateFolder = useCallback(() => {
        if (!activeWorkspaceId) return;
        if (!canCreateFolder) {
            Alert.alert('Permission Denied', 'Your role does not have permission to create folders in this workspace.');
            return;
        }
        setCreateFolderVisible(true);
    }, [activeWorkspaceId, canCreateFolder]);

    const handleConfirmCreateFolder = async (folderName) => {
        if (!activeWorkspaceId) return;
        await fileService.createFolder(activeWorkspaceId, folderName, currentFolderId);
        loadFiles();
    };

    // ── Upload File ──
    const handleUploadFile = useCallback(() => {
        if (!activeWorkspaceId) return;
        if (!canUpload) {
            Alert.alert('Permission Denied', 'Your role does not have permission to upload files in this workspace.');
            return;
        }
        if (!hasOnlineDevice) {
            Alert.alert(
                'Storage Device Offline',
                'Cannot upload files: The storage connector for this workspace is offline. Please start the MyStor Connector app on your host machine.'
            );
            return;
        }
        setUploadFileVisible(true);
    }, [activeWorkspaceId, canUpload, hasOnlineDevice]);

    const handleConfirmUploadFile = async (uploadList, onProgress, abortSignal) => {
        if (!activeWorkspaceId) return;
        const totalUploadBytes = uploadList.reduce((acc, f) => acc + (f.size || 0), 0);

        // Split files into size-bounded batches (<= 5 files, <= 25 MB) to stay safely under proxy limits
        const buildUploadBatches = (items, maxFiles = 5, maxBytes = 25 * 1024 * 1024) => {
            const batches = [];
            let current = [];
            let currentBytes = 0;
            for (const item of items) {
                const sz = Number(item.size || 0);
                if (current.length > 0 && (current.length >= maxFiles || currentBytes + sz > maxBytes)) {
                    batches.push(current);
                    current = [];
                    currentBytes = 0;
                }
                current.push(item);
                currentBytes += sz;
            }
            if (current.length > 0) batches.push(current);
            return batches;
        };

        const uploadBatchWithRetry = async (batch, targetFolderId, completedBytes) => {
            const batchSize = batch.reduce((acc, f) => acc + (f.size || 0), 0);
            for (let attempt = 1; attempt <= 3; attempt++) {
                if (abortSignal?.aborted) throw new Error('AbortError');
                try {
                    await fileService.uploadFiles(
                        activeWorkspaceId,
                        batch,
                        targetFolderId,
                        null,
                        abortSignal,
                        (loaded, total) => {
                            if (onProgress) {
                                const chunkTarget = batchSize > 0 ? batchSize : (total || 0);
                                const clampedLoaded = chunkTarget > 0 ? Math.min(loaded, chunkTarget) : loaded;
                                onProgress(completedBytes + clampedLoaded, totalUploadBytes);
                            }
                        }
                    );
                    return batchSize;
                } catch (chunkErr) {
                    if (abortSignal?.aborted || chunkErr?.name === 'AbortError' || attempt === 3) {
                        throw chunkErr;
                    }
                    await new Promise((r) => setTimeout(r, 1500 * attempt));
                }
            }
            return batchSize;
        };

        const hasRelativeFolders = uploadList.some((f) => f.relativePath && f.relativePath.includes('/'));
        if (!hasRelativeFolders) {
            let completedBytes = 0;
            for (const batch of buildUploadBatches(uploadList)) {
                completedBytes += await uploadBatchWithRetry(batch, currentFolderId, completedBytes);
                if (onProgress) onProgress(completedBytes, totalUploadBytes);
            }
            loadFiles();
            return;
        }

        const folderIdMap = { '': currentFolderId || null };
        const dirSet = new Set();
        for (const f of uploadList) {
            const rel = f.relativePath || f.name;
            const parts = rel.split('/');
            parts.pop();
            let acc = '';
            for (const seg of parts) {
                if (!seg) continue;
                acc = acc ? `${acc}/${seg}` : seg;
                dirSet.add(acc);
            }
        }

        const sortedDirs = Array.from(dirSet).sort((a, b) => a.split('/').length - b.split('/').length);
        for (const dirPath of sortedDirs) {
            if (abortSignal?.aborted) throw new Error('AbortError');
            const parts = dirPath.split('/');
            const name = parts[parts.length - 1];
            const parentPath = parts.slice(0, -1).join('/');
            const parentId = folderIdMap[parentPath] ?? null;
            const created = await fileService.createFolder(activeWorkspaceId, name, parentId);
            folderIdMap[dirPath] = created?.id ?? parentId;
        }

        const grouped = new Map();
        for (const f of uploadList) {
            const rel = f.relativePath || f.name;
            const parts = rel.split('/');
            parts.pop();
            const dirPath = parts.join('/');
            if (!grouped.has(dirPath)) grouped.set(dirPath, []);
            grouped.get(dirPath).push(f);
        }

        let completedBytes = 0;
        for (const [dirPath, dirFiles] of grouped.entries()) {
            const targetFolderId = folderIdMap[dirPath] ?? currentFolderId ?? null;
            for (const batch of buildUploadBatches(dirFiles)) {
                completedBytes += await uploadBatchWithRetry(batch, targetFolderId, completedBytes);
                if (onProgress) {
                    onProgress(completedBytes, totalUploadBytes);
                }
            }
        }
        loadFiles();
    };

    // Listen to center plus button in bottom tab bar
    useEffect(() => {
        const subFolder = DeviceEventEmitter.addListener('TRIGGER_CREATE_FOLDER', () => {
            handleCreateFolder();
        });
        const subUpload = DeviceEventEmitter.addListener('TRIGGER_UPLOAD_FILE', () => {
            handleUploadFile();
        });
        return () => {
            subFolder.remove();
            subUpload.remove();
        };
    }, [handleCreateFolder, handleUploadFile]);

    // ── Rename ──
    const handleConfirmRename = async (newName) => {
        if (!renameTarget || !activeWorkspaceId) return;
        await fileService.renameItem(activeWorkspaceId, renameTarget.id, newName, renameTarget.isFolder);
        loadFiles();
    };

    // ── Move / Copy Picker ──
    const handleConfirmPicker = async (targetFolderId) => {
        if (!pickerItem || !activeWorkspaceId) return;
        try {
            if (pickerAction === 'move') {
                await fileService.moveItem(activeWorkspaceId, pickerItem.id, targetFolderId, pickerItem.isFolder);
                Alert.alert('Moved', `"${pickerItem.name}" moved successfully`);
            } else {
                await fileService.copyItem(activeWorkspaceId, pickerItem.id, targetFolderId, pickerItem.isFolder);
                Alert.alert('Copied', `"${pickerItem.name}" copied successfully`);
            }
            loadFiles();
        } catch (e) {
            Alert.alert('Action Failed', e.message || 'Operation failed');
        }
    };

    // ── Multi-Selection & Bulk Delete ──
    const toggleSelect = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            if (next.size === 0) setSelectionMode(false);
            return next;
        });
    };

    const handleSelectAll = () => {
        if (selectedIds.size === filteredFiles.length) {
            setSelectedIds(new Set());
            setSelectionMode(false);
        } else {
            setSelectedIds(new Set(filteredFiles.map(f => f.id)));
        }
    };

    const handleBulkDelete = () => {
        if (selectedIds.size === 0) return;
        Alert.alert('Delete Selected', `Are you sure you want to delete ${selectedIds.size} item(s)?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: `Delete (${selectedIds.size})`,
                style: 'destructive',
                onPress: async () => {
                    try {
                        setLoading(true);
                        for (const id of selectedIds) {
                            const item = files.find(f => f.id === id);
                            if (item?.isFolder) {
                                await fileService.deleteFolder(activeWorkspaceId, id).catch(() => {});
                            } else {
                                await fileService.deleteFile(activeWorkspaceId, id).catch(() => {});
                            }
                        }
                        setSelectedIds(new Set());
                        setSelectionMode(false);
                        await loadFiles();
                    } catch (e) {
                        Alert.alert('Error', 'Failed to delete some items');
                    } finally {
                        setLoading(false);
                    }
                }
            }
        ]);
    };

    const filteredFiles = files.filter((f) =>
        f.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // ── Render Item Row ──
    const renderItem = ({ item }) => {
        const isSelected = selectedIds.has(item.id);
        const iconMeta = getFileIconMeta(item);
        const isOpeningThis = openingFile?.id === item.id;

        return (
            <TouchableOpacity
                style={[styles.fileCard, isSelected && styles.fileCardSelected]}
                activeOpacity={0.7}
                onPress={() => {
                    if (selectionMode) {
                        toggleSelect(item.id);
                    } else if (item.isFolder) {
                        setFolderStack(prev => [...prev, { id: item.id, name: item.name }]);
                    } else {
                        // Tapping a file directly opens in the device's default selection tool!
                        handleOpenInDefaultApp(item);
                    }
                }}
                onLongPress={() => {
                    if (!selectionMode) {
                        setSelectionMode(true);
                        setSelectedIds(new Set([item.id]));
                    } else {
                        toggleSelect(item.id);
                    }
                }}
            >
                {selectionMode ? (
                    <TouchableOpacity
                        style={[styles.checkbox, isSelected && styles.checkboxChecked]}
                        onPress={() => toggleSelect(item.id)}
                    >
                        {isSelected && <Icon name="check" size={14} color="#ffffff" />}
                    </TouchableOpacity>
                ) : null}

                <View style={[styles.iconBox, { backgroundColor: item.isFolder ? 'rgba(245, 158, 11, 0.12)' : 'rgba(59, 130, 246, 0.1)' }]}>
                    {isOpeningThis ? (
                        <ActivityIndicator size="small" color={themeColors.primary} />
                    ) : (
                        <Icon name={iconMeta.name} size={24} color={iconMeta.color} />
                    )}
                </View>

                <View style={styles.fileDetails}>
                    <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.fileMeta}>{item.size} • {item.updatedAt}</Text>
                </View>

                {/* Show "Open" badge for files when not in selection mode */}
                {!item.isFolder && !selectionMode ? (
                    <TouchableOpacity
                        style={styles.openBadge}
                        onPress={() => handleOpenInDefaultApp(item)}
                        disabled={isOpeningThis}
                    >
                        {isOpeningThis ? (
                            <>
                                <ActivityIndicator size="small" color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                                <Text style={styles.openBadgeText}>Opening...</Text>
                            </>
                        ) : (
                            <>
                                <Icon name="open-in-new" size={12} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                                <Text style={styles.openBadgeText}>Open</Text>
                            </>
                        )}
                    </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                    style={styles.menuDots}
                    onPress={() => setActionItem(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Icon name="dots-vertical" size={20} color={themeColors.textMuted} />
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            {/* Top Navigation & Action Header */}
            <View style={styles.header}>
                <View style={styles.headerTopRow}>
                    {/* Workspace Selector Pill */}
                    <TouchableOpacity
                        style={styles.workspacePill}
                        onPress={() => setWorkspaceModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <Icon name={sharedContext ? 'share-variant-outline' : 'domain'} size={17} color={themeColors.primaryLight} />
                        <Text style={styles.workspacePillText} numberOfLines={1}>
                            {sharedContext ? 'Shared Folder' : (selectedWorkspace?.name || 'No Workspace')}
                        </Text>
                        <Icon name="chevron-down" size={16} color={themeColors.textMuted} />
                    </TouchableOpacity>

                    {/* Header Right Action Icons */}
                    <View style={styles.headerActionsGroup}>
                        <TouchableOpacity
                            style={[styles.headerIconBtn, (searchVisible || searchQuery.length > 0) && styles.headerIconBtnActive]}
                            onPress={() => {
                                if (searchVisible && searchQuery.length > 0) {
                                    setSearchQuery('');
                                }
                                setSearchVisible(!searchVisible);
                            }}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon
                                name="magnify"
                                size={19}
                                color={(searchVisible || searchQuery.length > 0) ? '#ffffff' : themeColors.text}
                            />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.headerIconBtn}
                            onPress={() => navigation.navigate('Shared')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon name="share-variant-outline" size={19} color={themeColors.text} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.headerIconBtn}
                            onPress={() => navigation.navigate('Downloads')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon name="download-circle-outline" size={19} color={themeColors.text} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.headerIconBtn}
                            onPress={() => navigation.navigate('Trash', { workspaceId: activeWorkspaceId })}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon name="trash-can-outline" size={19} color={themeColors.text} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.headerIconBtn, selectionMode && styles.headerIconBtnActive]}
                            onPress={() => {
                                setSelectionMode(!selectionMode);
                                setSelectedIds(new Set());
                            }}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <Icon
                                name={selectionMode ? 'close' : 'checkbox-multiple-marked-outline'}
                                size={19}
                                color={selectionMode ? '#ffffff' : themeColors.text}
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Collapsible Search Input Bar */}
            {(searchVisible || searchQuery.length > 0) && (
                <View style={styles.searchBar}>
                    <View style={styles.searchInputContainer}>
                        <Icon name="magnify" size={18} color={themeColors.textMuted} style={styles.searchIcon} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search files & folders in this directory..."
                            placeholderTextColor={themeColors.textMuted}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoFocus={searchVisible && searchQuery.length === 0}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                <Icon name="close-circle" size={18} color={themeColors.textMuted} />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            )}

            {/* Interactive Breadcrumb Navigation & Item Count Toolbar */}
            <View style={styles.toolbarRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.breadcrumbScroll}>
                    {!sharedContext ? (
                        <TouchableOpacity
                            style={[styles.crumbItem, folderStack.length === 0 && styles.activeCrumbItem]}
                            onPress={() => setFolderStack([])}
                        >
                            <Icon
                                name="home-outline"
                                size={14}
                                color={folderStack.length === 0 ? themeColors.primaryLight : themeColors.textMuted}
                                style={{ marginRight: 4 }}
                            />
                            <Text style={[styles.crumbText, folderStack.length === 0 && styles.activeCrumbText]}>
                                Root
                            </Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            style={styles.crumbItem}
                            onPress={() => {
                                setSharedContext(null);
                                setFolderStack([]);
                                navigation.navigate('Shared');
                            }}
                        >
                            <Icon
                                name="share-variant-outline"
                                size={14}
                                color={themeColors.textMuted}
                                style={{ marginRight: 4 }}
                            />
                            <Text style={styles.crumbText}>
                                Shared
                            </Text>
                        </TouchableOpacity>
                    )}

                    {folderStack.map((f, idx) => (
                        <React.Fragment key={f.id}>
                            <Icon name="chevron-right" size={14} color={themeColors.textMuted} style={styles.crumbSeparator} />
                            <TouchableOpacity
                                style={[styles.crumbItem, idx === folderStack.length - 1 && styles.activeCrumbItem]}
                                onPress={() => setFolderStack(prev => prev.slice(0, idx + 1))}
                            >
                                <Icon
                                    name="folder-outline"
                                    size={14}
                                    color={idx === folderStack.length - 1 ? themeColors.primaryLight : themeColors.textMuted}
                                    style={{ marginRight: 4 }}
                                />
                                <Text style={[styles.crumbText, idx === folderStack.length - 1 && styles.activeCrumbText]}>
                                    {f.name}
                                </Text>
                            </TouchableOpacity>
                        </React.Fragment>
                    ))}
                </ScrollView>
                <Text style={styles.itemCountBadge}>
                    {filteredFiles.length} {filteredFiles.length === 1 ? 'item' : 'items'}
                </Text>
            </View>

            {/* Selection Toolbar (when selection mode active) */}
            {selectionMode ? (
                <View style={styles.selectionBar}>
                    <Text style={styles.selectionTitle}>{selectedIds.size} Selected</Text>
                    <View style={styles.selectionActions}>
                        <TouchableOpacity style={styles.selectionActionBtn} onPress={handleSelectAll}>
                            <Icon
                                name={selectedIds.size === filteredFiles.length ? 'checkbox-blank-outline' : 'checkbox-marked-outline'}
                                size={14}
                                color={themeColors.primaryLight}
                                style={{ marginRight: 4 }}
                            />
                            <Text style={styles.selectionActionText}>
                                {selectedIds.size === filteredFiles.length ? 'Deselect' : 'All'}
                            </Text>
                        </TouchableOpacity>

                        {selectedIds.size > 0 && canShare && (
                            <TouchableOpacity
                                style={[styles.selectionActionBtn, { backgroundColor: '#10b981', borderColor: '#10b981' }]}
                                onPress={() => {
                                    const selectedItems = filteredFiles.filter(f => selectedIds.has(f.id));
                                    if (selectedItems.length === 1) {
                                        setShareTarget(selectedItems[0]);
                                    } else if (selectedItems.length > 1) {
                                        setShareTarget({
                                            id: selectedItems[0].id,
                                            name: `${selectedItems.length} selected items`,
                                            isFolder: false,
                                            bulkItems: selectedItems,
                                        });
                                    }
                                }}
                            >
                                <Icon name="share-variant-outline" size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                <Text style={styles.downloadZipActionText}>Share</Text>
                            </TouchableOpacity>
                        )}

                        {selectedIds.size > 0 && (
                            <TouchableOpacity
                                style={[styles.selectionActionBtn, styles.downloadZipActionBtn]}
                                onPress={handleDownloadSelected}
                            >
                                <Icon name="folder-download-outline" size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                <Text style={styles.downloadZipActionText}>ZIP</Text>
                            </TouchableOpacity>
                        )}

                        {selectedIds.size > 0 && canDelete && (
                            <TouchableOpacity style={[styles.selectionActionBtn, styles.deleteActionBtn]} onPress={handleBulkDelete}>
                                <Icon name="trash-can-outline" size={14} color="#ffffff" style={{ marginRight: 4 }} />
                                <Text style={styles.deleteActionText}>Delete ({selectedIds.size})</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            ) : null}

            {/* Storage Device Offline Warning Banner */}
            {!devicesLoading && !hasOnlineDevice && (
                <View style={styles.offlineBanner}>
                    <View style={styles.offlineBannerLeft}>
                        <Icon name="alert-circle-outline" size={22} color="#f59e0b" style={{ marginRight: 8, marginTop: 1 }} />
                        <View style={styles.offlineTextCol}>
                            <View style={styles.offlineTitleRow}>
                                <Text style={styles.offlineTitle}>Storage Device Offline</Text>
                                <View style={styles.offlineBadge}>
                                    <Text style={styles.offlineBadgeText}>
                                        {devices.length === 0 ? 'No Device' : 'Disconnected'}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.offlineDesc}>
                                {devices.length === 0
                                    ? 'No host storage device connected to this workspace.'
                                    : 'Host connector is offline. File operations are paused until the connector starts.'}
                            </Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.offlineRefreshBtn}
                        onPress={() => loadDevices(activeWorkspaceId)}
                    >
                        <Icon name="refresh" size={14} color="#f59e0b" style={{ marginRight: 4 }} />
                        <Text style={styles.offlineRefreshText}>Check</Text>
                    </TouchableOpacity>
                </View>
            )}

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
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={[
                        styles.listContent,
                        { paddingBottom: Math.max(insets.bottom + 84, 100) }
                    ]}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={themeColors.primary} />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Icon name="folder-open-outline" size={54} color={themeColors.textMuted} style={{ opacity: 0.5, marginBottom: 8 }} />
                            <Text style={styles.emptyTitle}>This folder is empty</Text>
                            <Text style={styles.emptyText}>Upload files or create subfolders to start organizing</Text>
                            <View style={styles.emptyActionRow}>
                                <TouchableOpacity style={styles.emptyActionBtn} onPress={handleCreateFolder}>
                                    <Icon name="folder-plus-outline" size={15} color={themeColors.text} style={{ marginRight: 6 }} />
                                    <Text style={styles.emptyActionText}>New Folder</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.emptyActionBtn, styles.emptyActionBtnPrimary]} onPress={handleUploadFile}>
                                    <Icon name="cloud-upload-outline" size={15} color="#ffffff" style={{ marginRight: 6 }} />
                                    <Text style={[styles.emptyActionText, styles.emptyActionTextPrimary]}>Upload File</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    }
                />
            )}

            {/* Item Actions Bottom Sheet Modal */}
            <Modal
                visible={!!actionItem}
                transparent
                animationType="slide"
                onRequestClose={() => setActionItem(null)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setActionItem(null)}
                >
                    <View
                        style={[
                            styles.actionSheetContent,
                            { paddingBottom: Math.max(insets.bottom + 16, 24) }
                        ]}
                    >
                        {/* Header preview of item */}
                        {actionItem && (
                            <View style={styles.sheetHeader}>
                                <View style={[styles.sheetIconBox, { backgroundColor: actionItem.isFolder ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)' }]}>
                                    <Icon
                                        name={getFileIconMeta(actionItem).name}
                                        size={28}
                                        color={getFileIconMeta(actionItem).color}
                                    />
                                </View>
                                <View style={styles.sheetHeaderInfo}>
                                    <Text style={styles.sheetItemTitle} numberOfLines={1}>{actionItem.name}</Text>
                                    <Text style={styles.sheetItemMeta}>{actionItem.size} • {actionItem.updatedAt}</Text>
                                </View>
                                <TouchableOpacity onPress={() => setActionItem(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                    <Icon name="close" size={22} color={themeColors.textMuted} />
                                </TouchableOpacity>
                            </View>
                        )}

                        <ScrollView style={styles.sheetActionsList} bounces={false}>
                            {/* File-Only: Open with Device Default Selection Tool */}
                            {!actionItem?.isFolder && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        handleOpenInDefaultApp(target);
                                    }}
                                >
                                    <Icon name="open-in-new" size={22} color="#3b82f6" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Open in Default App</Text>
                                        <Text style={styles.sheetActionSub}>View with device's registered handler</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Share & Permissions (Files and Folders) */}
                            {canShare && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        setShareTarget(target);
                                    }}
                                >
                                    <Icon name="share-variant-outline" size={22} color="#10b981" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Share & Permissions</Text>
                                        <Text style={styles.sheetActionSub}>Invite users, groups & link access</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Move to Folder */}
                            {canModify && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        setPickerItem(target);
                                        setPickerAction('move');
                                        setPickerVisible(true);
                                    }}
                                >
                                    <Icon name="folder-move-outline" size={22} color="#f59e0b" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Move to Folder...</Text>
                                        <Text style={styles.sheetActionSub}>Transfer item to another destination</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Copy to Folder */}
                            {canModify && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        setPickerItem(target);
                                        setPickerAction('copy');
                                        setPickerVisible(true);
                                    }}
                                >
                                    <Icon name="content-copy" size={22} color="#06b6d4" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Copy to Folder...</Text>
                                        <Text style={styles.sheetActionSub}>Duplicate item into another destination</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Rename */}
                            {canModify && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        setRenameTarget(target);
                                    }}
                                >
                                    <Icon name="pencil-outline" size={22} color="#eab308" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Rename</Text>
                                        <Text style={styles.sheetActionSub}>Change file or folder title</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Folder: Download as ZIP */}
                            {actionItem?.isFolder && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        handleDownloadFolder(target);
                                    }}
                                >
                                    <Icon name="zip-box-outline" size={22} color="#0284c7" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Download as ZIP</Text>
                                        <Text style={styles.sheetActionSub}>Archive entire folder and save to device</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* File-Only: Download */}
                            {!actionItem?.isFolder && (
                                <TouchableOpacity
                                    style={styles.sheetActionRow}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        handleDownloadFile(target);
                                    }}
                                >
                                    <Icon name="download-outline" size={22} color="#0284c7" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={styles.sheetActionLabel}>Download File</Text>
                                        <Text style={styles.sheetActionSub}>Save copy directly to device</Text>
                                    </View>
                                </TouchableOpacity>
                            )}

                            {/* Delete */}
                            {canDelete && (
                                <TouchableOpacity
                                    style={[styles.sheetActionRow, styles.sheetActionDelete]}
                                    onPress={() => {
                                        const target = actionItem;
                                        setActionItem(null);
                                        handleDeleteItem(target);
                                    }}
                                >
                                    <Icon name="trash-can-outline" size={22} color="#ef4444" style={styles.sheetActionIcon} />
                                    <View style={styles.sheetActionTextGroup}>
                                        <Text style={[styles.sheetActionLabel, { color: '#ef4444' }]}>Delete</Text>
                                        <Text style={styles.sheetActionSub}>Remove from cloud vault</Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>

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
                    <View
                        style={[
                            styles.modalContent,
                            { paddingBottom: Math.max(insets.bottom + 16, 24) }
                        ]}
                    >
                        <View style={styles.modalHeaderRow}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Icon name="domain" size={22} color={themeColors.primary} style={{ marginRight: 8 }} />
                                <Text style={styles.modalTitle}>Select Workspace</Text>
                            </View>
                            <TouchableOpacity onPress={() => setWorkspaceModalVisible(false)}>
                                <Icon name="close" size={20} color={themeColors.textMuted} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={workspaces}
                            keyExtractor={(w) => String(w.id)}
                            ListEmptyComponent={
                                <Text style={{ color: themeColors.textMuted, fontSize: 13, textAlign: 'center', paddingVertical: 16 }}>
                                    No workspace memberships available.
                                </Text>
                            }
                            renderItem={({ item }) => {
                                const isSelected = !sharedContext && String(item.id) === String(selectedWorkspace?.id);
                                return (
                                    <TouchableOpacity
                                        style={styles.workspaceOption}
                                        onPress={() => {
                                            setSharedContext(null);
                                            setSelectedWorkspace(item);
                                            setFolderStack([]); // Reset folder stack when switching workspaces
                                            setWorkspaceModalVisible(false);
                                        }}
                                    >
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Icon
                                                name="briefcase-outline"
                                                size={18}
                                                color={isSelected ? themeColors.primaryLight : themeColors.textMuted}
                                                style={{ marginRight: 10 }}
                                            />
                                            <Text style={[styles.workspaceOptionText, isSelected && styles.activeWorkspaceText]}>
                                                {item.name} {item.role ? `(${item.role})` : ''}
                                            </Text>
                                        </View>
                                        {isSelected ? <Icon name="check" size={18} color={themeColors.primary} /> : null}
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Full-Featured Share & Permissions Modal (ACL + General Public Access) */}
            <ShareModal
                visible={!!shareTarget}
                item={shareTarget}
                workspaceId={activeWorkspaceId}
                onClose={() => setShareTarget(null)}
                themeColors={themeColors}
            />

            {/* Rename Modal */}
            <RenameModal
                visible={!!renameTarget}
                item={renameTarget}
                onClose={() => setRenameTarget(null)}
                onConfirm={handleConfirmRename}
                themeColors={themeColors}
            />

            {/* Move / Copy Destination Picker Modal */}
            <FolderPickerModal
                visible={pickerVisible}
                onClose={() => setPickerVisible(false)}
                title={pickerAction === 'move' ? `Move "${pickerItem?.name}" to...` : `Copy "${pickerItem?.name}" to...`}
                actionLabel={pickerAction === 'move' ? 'Move Here' : 'Copy Here'}
                workspaceId={activeWorkspaceId}
                disabledFolderId={pickerItem?.isFolder ? pickerItem?.id : null}
                onConfirm={handleConfirmPicker}
                themeColors={themeColors}
            />

            {/* Create Folder Modal */}
            <CreateFolderModal
                visible={createFolderVisible}
                onClose={() => setCreateFolderVisible(false)}
                onConfirm={handleConfirmCreateFolder}
                themeColors={themeColors}
            />

            {/* Upload File Modal (Native Document Picker) */}
            <UploadFileModal
                visible={uploadFileVisible}
                onClose={() => setUploadFileVisible(false)}
                onConfirm={handleConfirmUploadFile}
                themeColors={themeColors}
            />

            {/* Opening File Full-Screen Loading Modal */}
            <Modal
                visible={!!openingFile}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setOpeningFile(null)}
            >
                <View style={styles.openingLoaderBackdrop}>
                    <View style={styles.openingLoaderCard}>
                        <View style={styles.openingLoaderIconWrapper}>
                            <ActivityIndicator size="large" color={themeColors.primary} />
                        </View>
                        <Text style={styles.openingLoaderTitle}>Opening File</Text>
                        <Text style={styles.openingLoaderSubtitle} numberOfLines={2}>
                            {openingFile?.name}
                        </Text>
                        <Text style={styles.openingLoaderHint}>Launching in your device default viewer...</Text>
                        <TouchableOpacity
                            style={{
                                marginTop: 16,
                                paddingVertical: 8,
                                paddingHorizontal: 20,
                                borderRadius: 10,
                                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                borderWidth: 1,
                                borderColor: 'rgba(239, 68, 68, 0.3)',
                            }}
                            onPress={() => setOpeningFile(null)}
                        >
                            <Text style={{ color: '#ef4444', fontWeight: '600', fontSize: 13 }}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}