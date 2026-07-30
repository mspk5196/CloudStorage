import React, { useState, useEffect } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl,
} from 'react-native';
import { workspaceService } from '../../services/workspaceService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './WorkspacePage.styles';

export default function WorkspacePage({ navigation }) {
    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    useEffect(() => {
        loadWorkspaces();
    }, []);

    const loadWorkspaces = async () => {
        try {
            setLoading(true);
            const data = await workspaceService.getWorkspaces();
            setWorkspaces(Array.isArray(data) ? data : data.workspaces || []);
        } catch (error) {
            console.log('Error loading workspaces:', error.message);
            setWorkspaces([
                { id: 'ws-1', name: 'Personal Vault', description: 'Private encrypted cloud storage', role: 'OWNER', membersCount: 1 },
                { id: 'ws-2', name: 'MSPK Team Workspace', description: 'Shared team assets & releases', role: 'ADMIN', membersCount: 8 },
            ]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleCreateWorkspace = () => {
        Alert.prompt('New Workspace', 'Enter workspace name:', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Create',
                onPress: async (name) => {
                    if (!name) return;
                    try {
                        await workspaceService.createWorkspace(name, 'Created via Mobile App');
                        loadWorkspaces();
                    } catch (e) {
                        Alert.alert('Error', e.message);
                    }
                },
            },
        ]);
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('FilesTab', { screen: 'Files', params: { workspaceId: item.id } })}
        >
            <View style={styles.cardHeader}>
                <View style={styles.iconBadge}>
                    <Text style={styles.badgeText}>🏢</Text>
                </View>
                <View style={styles.headerTitleBox}>
                    <Text style={styles.title}>{item.name}</Text>
                    <Text style={styles.roleTag}>{item.role}</Text>
                </View>
            </View>
            <Text style={styles.description}>{item.description}</Text>
            <View style={styles.cardFooter}>
                <Text style={styles.footerText}>👥 {item.membersCount} Members</Text>
                <Text style={styles.actionText}>Open Files →</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Workspaces</Text>
                <TouchableOpacity style={styles.addBtn} onPress={handleCreateWorkspace}>
                    <Text style={styles.addBtnText}>+ New</Text>
                </TouchableOpacity>
            </View>

            {loading && !refreshing ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={themeColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={workspaces}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadWorkspaces(); }} tintColor={themeColors.primary} />
                    }
                />
            )}
        </View>
    );
}
