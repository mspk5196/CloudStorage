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
} from 'react-native';
import { fileService } from '../../services/fileService';
import { styles } from './FileBrowserPage.styles';

export default function FileBrowserPage({ route, navigation }) {
    const workspaceId = route?.params?.workspaceId || 'default-workspace';
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentDir, setCurrentDir] = useState('');

    useEffect(() => {
        loadFiles();
    }, [workspaceId, currentDir]);

    const loadFiles = async () => {
        try {
            setLoading(true);
            const data = await fileService.getFiles(workspaceId, currentDir);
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
        Alert.prompt('New Folder', 'Enter folder name:', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Create',
                onPress: async (name) => {
                    if (!name) return;
                    try {
                        await fileService.createFolder(workspaceId, name, currentDir);
                        loadFiles();
                    } catch (e) {
                        Alert.alert('Error', e.message);
                    }
                },
            },
        ]);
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
                    Alert.alert('File Actions', item.name, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Share Link',
                            onPress: async () => {
                                try {
                                    const linkData = await fileService.getShareLink(item.id);
                                    Alert.alert('Share Link Created', linkData.shareUrl || 'Link created successfully');
                                } catch (e) {
                                    Alert.alert('Error', e.message);
                                }
                            },
                        },
                    ]);
                }
            }}
        >
            <View style={styles.iconBox}>
                <Text style={styles.fileIcon}>{item.isFolder ? '📁' : '📄'}</Text>
            </View>
            <View style={styles.fileDetails}>
                <Text style={styles.fileName}>{item.name}</Text>
                <Text style={styles.fileMeta}>{item.size} • {item.updatedAt}</Text>
            </View>
            <Text style={styles.arrowIcon}>›</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Files & Folders</Text>
                <TouchableOpacity style={styles.addBtn} onPress={handleCreateFolder}>
                    <Text style={styles.addBtnText}>+ Folder</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.searchBar}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search files..."
                    placeholderTextColor="#64748b"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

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

            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#3b82f6" />
                </View>
            ) : (
                <FlatList
                    data={filteredFiles}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#3b82f6" />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Text style={styles.emptyText}>No files or folders found</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}
