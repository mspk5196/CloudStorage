import React, { useState, useEffect, useCallback } from 'react';
import {
    Text,
    View,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl,
    Modal,
    TextInput,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { workspaceService } from '../../services/workspaceService';
import { nativeFileService } from '../../services/nativeFileService';
import { useTheme } from '../../context/ThemeContext';
import { hasCapability, isWorkspaceOwner } from '../../utils/permissions';
import WorkspaceRolesModal from '../../components/WorkspaceRolesModal';
import WorkspaceGroupModal from '../../components/WorkspaceGroupModal';
import WorkspaceTransferModal from '../../components/WorkspaceTransferModal';
import { getStyles } from './WorkspacePage.styles';

export default function WorkspacePage({ navigation }) {
    const insets = useSafeAreaInsets();
    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Create Workspace Modal
    const [createModalVisible, setCreateModalVisible] = useState(false);
    const [createName, setCreateName] = useState('');
    const [createDesc, setCreateDesc] = useState('');
    const [creating, setCreating] = useState(false);

    // Workspace Management Modal (All Website Features)
    const [activeWorkspace, setActiveWorkspace] = useState(null);
    const [activeWorkspaceDetails, setActiveWorkspaceDetails] = useState(null);
    const [manageTab, setManageTab] = useState('overview'); // 'overview' | 'members' | 'groups' | 'devices' | 'audit' | 'settings'

    // Tab Data States
    const [members, setMembers] = useState([]);
    const [devices, setDevices] = useState([]);
    const [roles, setRoles] = useState([]);
    const [groups, setGroups] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [pendingTransfer, setPendingTransfer] = useState(null);
    const [tabLoading, setTabLoading] = useState(false);

    // Sub-modals for Roles, Group Members, Ownership Transfer
    const [rolesModalVisible, setRolesModalVisible] = useState(false);
    const [activeGroup, setActiveGroup] = useState(null);
    const [transferModalVisible, setTransferModalVisible] = useState(false);

    // Group Create State
    const [createGroupVisible, setCreateGroupVisible] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupPoolGB, setNewGroupPoolGB] = useState('');
    const [newGroupAdminEmail, setNewGroupAdminEmail] = useState('');
    const [creatingGroup, setCreatingGroup] = useState(false);
    const [adminRequests, setAdminRequests] = useState([]);

    // Quota Edit Modal State
    const [quotaMember, setQuotaMember] = useState(null);
    const [quotaInputGB, setQuotaInputGB] = useState('');

    // Invite Member Modal
    const [inviteModalVisible, setInviteModalVisible] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteLimitGB, setInviteLimitGB] = useState('');
    const [inviting, setInviting] = useState(false);

    // Edit Settings
    const [editName, setEditName] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [savingSettings, setSavingSettings] = useState(false);
    const [copiedWsId, setCopiedWsId] = useState(false);

    // Delete Workspace Modal
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [deleteStep, setDeleteStep] = useState('request'); // 'request' | 'confirm'
    const [deleteCode, setDeleteCode] = useState('');
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const wsCtx = activeWorkspaceDetails || activeWorkspace;
    const ownerFlag = isWorkspaceOwner(wsCtx);
    const canViewMembers = ownerFlag || hasCapability(wsCtx, 'MEMBERS_VIEW');
    const canInviteMembers = ownerFlag || hasCapability(wsCtx, 'MEMBERS_INVITE');
    const canManageMembers = ownerFlag || hasCapability(wsCtx, 'MEMBERS_MANAGE');
    const canManageGroups = ownerFlag || hasCapability(wsCtx, 'GROUPS_MANAGE');
    const canViewDevices = ownerFlag || hasCapability(wsCtx, 'DEVICES_VIEW');
    const canViewAudit = ownerFlag || hasCapability(wsCtx, 'AUDIT_VIEW');
    const canManageSettings = ownerFlag || hasCapability(wsCtx, 'WORKSPACE_SETTINGS');
    const canDeleteWs = ownerFlag || hasCapability(wsCtx, 'WORKSPACE_DELETE');

    const handleCopyWsId = async (id) => {
        if (!id) return;
        try {
            await nativeFileService.copyToClipboard(id);
            setCopiedWsId(true);
            setTimeout(() => setCopiedWsId(false), 2000);
        } catch (e) {
            console.error('Copy ws id error:', e);
        }
    };

    const loadWorkspaces = useCallback(async () => {
        try {
            setLoading(true);
            const data = await workspaceService.getWorkspaces();
            setWorkspaces(Array.isArray(data) ? data : data.workspaces || []);
        } catch (error) {
            console.log('Error loading workspaces:', error.message);
            setWorkspaces([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadWorkspaces();
    }, [loadWorkspaces]);

    // Load sub-details when management modal opens or tab changes
    const loadWorkspaceTabDetails = useCallback(async (ws) => {
        if (!ws?.id) return;
        setTabLoading(true);
        try {
            const [details, mList, dList, rList, gList, reqList, auditRes, transferRes] = await Promise.all([
                workspaceService.getWorkspaceById(ws.id).catch(() => ws),
                workspaceService.getMembers(ws.id).catch(() => []),
                workspaceService.getWorkspaceDevices(ws.id).catch(() => []),
                workspaceService.getRoles(ws.id).catch(() => []),
                workspaceService.listGroups(ws.id).catch(() => []),
                workspaceService.listAdminRequests(ws.id).catch(() => []),
                workspaceService.getAuditLogs(ws.id, 40, 0).catch(() => ({ data: [] })),
                workspaceService.getPendingTransfer(ws.id).catch(() => null),
            ]);
            setActiveWorkspaceDetails(details || ws);
            setMembers(Array.isArray(mList) ? mList : []);
            setDevices(Array.isArray(dList) ? dList : []);
            setRoles(Array.isArray(rList) ? rList : []);
            setGroups(Array.isArray(gList) ? gList : []);
            setAdminRequests(Array.isArray(reqList) ? reqList : []);
            setAuditLogs(Array.isArray(auditRes?.data) ? auditRes.data : []);
            setPendingTransfer(transferRes || null);
            setEditName(ws.name || '');
            setEditDesc(ws.description || '');
        } catch (e) {
            console.error('Error loading workspace details:', e);
        } finally {
            setTabLoading(false);
        }
    }, []);

    const handleOpenManageModal = (ws, defaultTab = 'overview') => {
        setActiveWorkspace(ws);
        setManageTab(defaultTab);
        loadWorkspaceTabDetails(ws);
    };

    const handleCreateWorkspace = async () => {
        if (!createName.trim()) {
            Alert.alert('Required Field', 'Please enter a workspace name.');
            return;
        }
        setCreating(true);
        try {
            await workspaceService.createWorkspace(createName.trim(), createDesc.trim());
            setCreateModalVisible(false);
            setCreateName('');
            setCreateDesc('');
            loadWorkspaces();
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to create workspace');
        } finally {
            setCreating(false);
        }
    };

    const handleSaveSettings = async () => {
        if (!activeWorkspace?.id || !editName.trim()) return;
        setSavingSettings(true);
        try {
            await workspaceService.updateWorkspace(activeWorkspace.id, editName.trim(), editDesc.trim());
            Alert.alert('Success', 'Workspace details updated.');
            setActiveWorkspace(prev => ({ ...prev, name: editName.trim(), description: editDesc.trim() }));
            loadWorkspaces();
        } catch (e) {
            Alert.alert('Save Failed', e.message || 'Failed to update workspace');
        } finally {
            setSavingSettings(false);
        }
    };

    const handleOpenDeleteModal = () => {
        setDeleteStep('request');
        setDeleteCode('');
        setDeleteError('');
        setDeleteModalVisible(true);
    };

    const handleRequestDeleteCode = async () => {
        if (!activeWorkspace?.id) return;
        setDeleteLoading(true);
        setDeleteError('');
        try {
            await workspaceService.requestDeleteWorkspace(activeWorkspace.id);
            setDeleteStep('confirm');
        } catch (e) {
            setDeleteError(e.message || 'Failed to send security code');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleConfirmDeleteWorkspace = async () => {
        if (!activeWorkspace?.id || !deleteCode.trim()) return;
        setDeleteLoading(true);
        setDeleteError('');
        try {
            await workspaceService.confirmDeleteWorkspace(activeWorkspace.id, deleteCode.trim());
            setDeleteModalVisible(false);
            setActiveWorkspace(null);
            loadWorkspaces();
            Alert.alert('Workspace Deleted', 'The workspace has been permanently removed.');
        } catch (e) {
            setDeleteError(e.message || 'Failed to delete workspace');
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleInviteMember = async () => {
        if (!inviteEmail.trim() || !activeWorkspace?.id) return;
        setInviting(true);
        try {
            const limitBytes = inviteLimitGB ? parseFloat(inviteLimitGB) * 1073741824 : null;
            await workspaceService.addMember(activeWorkspace.id, inviteEmail.trim(), null, limitBytes);
            setInviteModalVisible(false);
            setInviteEmail('');
            setInviteLimitGB('');
            Alert.alert('Member Added', `Added "${inviteEmail.trim()}" to workspace.`);
            loadWorkspaceTabDetails(activeWorkspace);
        } catch (e) {
            Alert.alert('Invite Error', e.message || 'Failed to add member');
        } finally {
            setInviting(false);
        }
    };

    const handleRemoveMember = (member) => {
        if (!activeWorkspace?.id) return;
        Alert.alert('Remove Member', `Remove ${member.email || 'this user'} from the workspace?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Remove',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await workspaceService.removeMember(activeWorkspace.id, member.auth_user_id || member.id);
                        loadWorkspaceTabDetails(activeWorkspace);
                    } catch (e) {
                        Alert.alert('Error', e.message || 'Failed to remove member');
                    }
                },
            },
        ]);
    };

    const handleChangeMemberRole = (member) => {
        const assignableRoles = (roles || []).filter((r) => r.name?.toLowerCase() !== 'owner');
        if (assignableRoles.length === 0) {
            Alert.alert('Roles Unavailable', 'No assignable workspace roles found.');
            return;
        }
        Alert.alert(
            'Change Role',
            `Select role for ${member.name || member.email}:`,
            [
                { text: 'Cancel', style: 'cancel' },
                ...assignableRoles.map(r => ({
                    text: r.name,
                    onPress: async () => {
                        try {
                            await workspaceService.changeMemberRole(activeWorkspace.id, member.auth_user_id, r.id);
                            loadWorkspaceTabDetails(activeWorkspace);
                        } catch (e) {
                            Alert.alert('Error', e.message || 'Failed to update role');
                        }
                    },
                })),
            ]
        );
    };

    const handleSaveMemberQuota = async () => {
        if (!quotaMember || !activeWorkspace) return;
        try {
            const bytes = quotaInputGB.trim() ? Math.round(parseFloat(quotaInputGB) * 1073741824) : null;
            await workspaceService.updateStorageLimit(activeWorkspace.id, quotaMember.auth_user_id, bytes);
            setQuotaMember(null);
            setQuotaInputGB('');
            loadWorkspaceTabDetails(activeWorkspace);
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to update storage quota');
        }
    };

    const handleResendInvite = async (member) => {
        try {
            await workspaceService.resendInvite(activeWorkspace.id, member.auth_user_id);
            Alert.alert('Invite Sent', `Invitation resent to ${member.email || member.auth_user_id}.`);
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to resend invite');
        }
    };

    const handleRevokeInvite = (member) => {
        Alert.alert('Revoke Invite', `Revoke pending invitation for ${member.email}?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Revoke',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await workspaceService.revokeInvite(activeWorkspace.id, member.auth_user_id);
                        loadWorkspaceTabDetails(activeWorkspace);
                    } catch (e) {
                        Alert.alert('Error', e.message || 'Failed to revoke invite');
                    }
                },
            },
        ]);
    };

    const handleCreateGroup = async () => {
        if (!newGroupName.trim() || !activeWorkspace) return;
        setCreatingGroup(true);
        try {
            const poolBytes = newGroupPoolGB.trim() ? Math.round(parseFloat(newGroupPoolGB) * 1073741824) : null;
            await workspaceService.createGroup(activeWorkspace.id, {
                name: newGroupName.trim(),
                storageLimitBytes: poolBytes,
                adminEmail: newGroupAdminEmail.trim() || null,
            });
            setCreateGroupVisible(false);
            setNewGroupName('');
            setNewGroupPoolGB('');
            setNewGroupAdminEmail('');
            loadWorkspaceTabDetails(activeWorkspace);
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to create group');
        } finally {
            setCreatingGroup(false);
        }
    };

    const handleReviewAdminRequest = async (requestId, action) => {
        try {
            await workspaceService.reviewAdminRequest(activeWorkspace.id, requestId, action);
            loadWorkspaceTabDetails(activeWorkspace);
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to review request');
        }
    };

    const handleDeleteGroup = (group) => {
        Alert.alert('Delete Group', `Delete group "${group.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await workspaceService.deleteGroup(activeWorkspace.id, group.id);
                        loadWorkspaceTabDetails(activeWorkspace);
                    } catch (e) {
                        Alert.alert('Error', e.message || 'Failed to delete group');
                    }
                },
            },
        ]);
    };

    const renderItem = ({ item }) => {
        const isOwner = item.role === 'OWNER' || item.role === 'Owner';
        const hasOnline = item.device_status === 'ONLINE' || item.hasOnlineDevice;

        return (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <View style={styles.iconBadge}>
                        <Icon name="domain" size={22} color={themeColors.primary} />
                    </View>
                    <View style={styles.headerTitleBox}>
                        <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
                        <View style={styles.roleTag}>
                            <Text style={styles.roleTagText}>{item.role || 'Member'}</Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.menuDotsBtn}
                        onPress={() => handleOpenManageModal(item, 'settings')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Icon name="cog-outline" size={20} color={themeColors.textMuted} />
                    </TouchableOpacity>
                </View>

                {item.description ? (
                    <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
                ) : (
                    <Text style={[styles.description, { fontStyle: 'italic', opacity: 0.6 }]}>No description set</Text>
                )}

                {/* Metadata row */}
                <View style={styles.cardMetaRow}>
                    <View style={styles.metaItem}>
                        <Icon name="account-group-outline" size={15} color={themeColors.textMuted} />
                        <Text style={styles.metaText}>{item.membersCount || 1} Members</Text>
                    </View>

                    <View style={styles.metaItem}>
                        <View style={hasOnline ? styles.onlineDot : styles.offlineDot} />
                        <Text style={styles.metaText}>
                            {hasOnline ? 'Storage Online' : 'Connector Standby'}
                        </Text>
                    </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.cardFooter}>
                    <TouchableOpacity
                        style={styles.browseBtn}
                        onPress={() => navigation.navigate('FilesTab', { workspaceId: item.id })}
                        activeOpacity={0.8}
                    >
                        <Icon name="folder-open-outline" size={16} color="#ffffff" />
                        <Text style={styles.browseBtnText}>Browse Files</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.manageBtn}
                        onPress={() => handleOpenManageModal(item, 'overview')}
                        activeOpacity={0.8}
                    >
                        <Icon name="tune-vertical" size={16} color={themeColors.text} />
                        <Text style={styles.manageBtnText}>Manage</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Icon name="domain" size={22} color={themeColors.primary} style={{ marginRight: 8 }} />
                        <Text style={styles.headerTitle}>Workspaces</Text>
                    </View>
                    <Text style={styles.headerSubtitle}>
                        {workspaces.length} {workspaces.length === 1 ? 'workspace' : 'workspaces'} available
                    </Text>
                </View>
                <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => setCreateModalVisible(true)}
                    activeOpacity={0.8}
                >
                    <Icon name="plus" size={16} color="#ffffff" style={{ marginRight: 4 }} />
                    <Text style={styles.addBtnText}>New</Text>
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
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <Icon name="domain-off" size={54} color={themeColors.textMuted} style={{ opacity: 0.5, marginBottom: 8 }} />
                            <Text style={styles.emptyTitle}>No workspaces found</Text>
                            <Text style={styles.emptyText}>
                                Create a workspace to organize your files, manage storage connectors and collaborate with your team.
                            </Text>
                            <TouchableOpacity
                                style={styles.addBtn}
                                onPress={() => setCreateModalVisible(true)}
                            >
                                <Icon name="plus" size={16} color="#ffffff" style={{ marginRight: 4 }} />
                                <Text style={styles.addBtnText}>Create Workspace</Text>
                            </TouchableOpacity>
                        </View>
                    }
                />
            )}

            {/* ── Create Workspace Modal ── */}
            <Modal
                visible={createModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setCreateModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={[styles.modalOverlay, { justifyContent: 'center' }]}
                >
                    <View style={styles.dialogCard}>
                        <Text style={styles.dialogTitle}>New Workspace</Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Workspace Name</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="e.g. Personal Cloud, Engineering Vault"
                                placeholderTextColor={themeColors.textMuted}
                                value={createName}
                                onChangeText={setCreateName}
                                autoFocus
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Description (Optional)</Text>
                            <TextInput
                                style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
                                placeholder="Purpose of this workspace..."
                                placeholderTextColor={themeColors.textMuted}
                                value={createDesc}
                                onChangeText={setCreateDesc}
                                multiline
                            />
                        </View>

                        <View style={styles.dialogBtnRow}>
                            <TouchableOpacity
                                style={styles.dialogCancelBtn}
                                onPress={() => setCreateModalVisible(false)}
                                disabled={creating}
                            >
                                <Text style={styles.dialogCancelText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.dialogConfirmBtn}
                                onPress={handleCreateWorkspace}
                                disabled={creating}
                            >
                                {creating ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.dialogConfirmText}>Create</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* ── Workspace Management Modal Sheet (Matching Web Tabs) ── */}
            <Modal
                visible={!!activeWorkspace}
                transparent
                animationType="slide"
                onRequestClose={() => setActiveWorkspace(null)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={{ flex: 1 }}
                >
                    <TouchableOpacity
                        style={styles.modalOverlay}
                        activeOpacity={1}
                        onPress={() => setActiveWorkspace(null)}
                    >
                        <TouchableOpacity
                            activeOpacity={1}
                            style={[
                                styles.managementModal,
                                { paddingBottom: Math.max(insets.bottom + 16, 24) }
                            ]}
                            onPress={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <View style={styles.modalHeader}>
                                <View>
                                    <Text style={styles.modalHeaderTitle}>{activeWorkspace?.name}</Text>
                                    <Text style={styles.headerSubtitle}>
                                        Role: {activeWorkspace?.role || 'Member'}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => setActiveWorkspace(null)}>
                                    <Icon name="close" size={22} color={themeColors.textMuted} />
                                </TouchableOpacity>
                            </View>

                            {/* Navigation Tabs (Overview, Members, Groups, Devices, Settings) */}
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={{ flexGrow: 0, borderBottomWidth: 1, borderBottomColor: themeColors.border }}
                                contentContainerStyle={styles.tabBar}
                            >
                                <TouchableOpacity
                                    style={[styles.tabItem, manageTab === 'overview' && styles.activeTabItem]}
                                    onPress={() => setManageTab('overview')}
                                >
                                    <Icon
                                        name="chart-box-outline"
                                        size={16}
                                        color={manageTab === 'overview' ? themeColors.primaryLight : themeColors.textMuted}
                                    />
                                    <Text style={[styles.tabText, manageTab === 'overview' && styles.activeTabText]}>
                                        Overview
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.tabItem, manageTab === 'members' && styles.activeTabItem]}
                                    onPress={() => setManageTab('members')}
                                >
                                    <Icon
                                        name="account-group-outline"
                                        size={16}
                                        color={manageTab === 'members' ? themeColors.primaryLight : themeColors.textMuted}
                                    />
                                    <Text style={[styles.tabText, manageTab === 'members' && styles.activeTabText]}>
                                        Members ({members.length})
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.tabItem, manageTab === 'groups' && styles.activeTabItem]}
                                    onPress={() => setManageTab('groups')}
                                >
                                    <Icon
                                        name="folder-account-outline"
                                        size={16}
                                        color={manageTab === 'groups' ? themeColors.primaryLight : themeColors.textMuted}
                                    />
                                    <Text style={[styles.tabText, manageTab === 'groups' && styles.activeTabText]}>
                                        Groups ({groups.length})
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.tabItem, manageTab === 'devices' && styles.activeTabItem]}
                                    onPress={() => setManageTab('devices')}
                                >
                                    <Icon
                                        name="laptop"
                                        size={16}
                                        color={manageTab === 'devices' ? themeColors.primaryLight : themeColors.textMuted}
                                    />
                                    <Text style={[styles.tabText, manageTab === 'devices' && styles.activeTabText]}>
                                        Devices ({devices.length})
                                    </Text>
                                </TouchableOpacity>

                                {canViewAudit && (
                                    <TouchableOpacity
                                        style={[styles.tabItem, manageTab === 'audit' && styles.activeTabItem]}
                                        onPress={() => setManageTab('audit')}
                                    >
                                        <Icon
                                            name="history"
                                            size={16}
                                            color={manageTab === 'audit' ? themeColors.primaryLight : themeColors.textMuted}
                                        />
                                        <Text style={[styles.tabText, manageTab === 'audit' && styles.activeTabText]}>
                                            Audit ({auditLogs.length})
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                {canManageSettings && (
                                    <TouchableOpacity
                                        style={[styles.tabItem, manageTab === 'settings' && styles.activeTabItem]}
                                        onPress={() => setManageTab('settings')}
                                    >
                                        <Icon
                                            name="cog-outline"
                                            size={16}
                                            color={manageTab === 'settings' ? themeColors.primaryLight : themeColors.textMuted}
                                        />
                                        <Text style={[styles.tabText, manageTab === 'settings' && styles.activeTabText]}>
                                            Settings
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </ScrollView>

                            {/* Tab Content */}
                            <ScrollView
                                contentContainerStyle={styles.tabContent}
                                keyboardShouldPersistTaps="handled"
                                showsVerticalScrollIndicator={false}
                            >
                            {tabLoading ? (
                                <ActivityIndicator size="large" color={themeColors.primary} style={{ marginVertical: 40 }} />
                            ) : manageTab === 'overview' ? (
                                <View>
                                    <View style={styles.infoCard}>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Workspace ID</Text>
                                            <TouchableOpacity
                                                style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: themeColors.accent, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: themeColors.border }}
                                                onPress={() => handleCopyWsId(activeWorkspace?.id)}
                                                activeOpacity={0.7}
                                            >
                                                <Text selectable style={[styles.infoValue, { fontFamily: 'monospace', fontSize: 11, marginRight: 6 }]}>
                                                    {activeWorkspace?.id}
                                                </Text>
                                                <Icon
                                                    name={copiedWsId ? 'check' : 'content-copy'}
                                                    size={13}
                                                    color={copiedWsId ? '#10b981' : themeColors.primaryLight}
                                                />
                                            </TouchableOpacity>
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Access Role</Text>
                                            <Text style={[styles.infoValue, { color: themeColors.primaryLight }]}>
                                                {activeWorkspace?.role || 'Member'}
                                            </Text>
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Collaborators</Text>
                                            <Text style={styles.infoValue}>{members.length} members</Text>
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Storage Connectors</Text>
                                            <Text style={styles.infoValue}>{devices.length} linked</Text>
                                        </View>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.browseBtn}
                                        onPress={() => {
                                            const wsId = activeWorkspace?.id;
                                            setActiveWorkspace(null);
                                            navigation.navigate('FilesTab', { workspaceId: wsId });
                                        }}
                                        activeOpacity={0.8}
                                    >
                                        <Icon name="folder-open-outline" size={17} color="#ffffff" />
                                        <Text style={styles.browseBtnText}>Browse Files in Workspace</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : manageTab === 'members' ? (
                                <View>
                                    <View style={styles.membersHeaderRow}>
                                        <Text style={styles.sectionTitle}>Collaborators & Permissions</Text>
                                        <View style={{ flexDirection: 'row', gap: 8 }}>
                                            {canManageSettings && (
                                                <TouchableOpacity
                                                    style={[styles.inviteMemberBtn, { backgroundColor: themeColors.accent, borderWidth: 1, borderColor: themeColors.border }]}
                                                    onPress={() => setRolesModalVisible(true)}
                                                    activeOpacity={0.8}
                                                >
                                                    <Icon name="shield-account-outline" size={15} color={themeColors.primaryLight} />
                                                    <Text style={[styles.inviteMemberBtnText, { color: themeColors.primaryLight }]}>Roles</Text>
                                                </TouchableOpacity>
                                            )}
                                            {canInviteMembers && (
                                                <TouchableOpacity
                                                    style={styles.inviteMemberBtn}
                                                    onPress={() => setInviteModalVisible(true)}
                                                    activeOpacity={0.8}
                                                >
                                                    <Icon name="account-plus-outline" size={15} color="#ffffff" />
                                                    <Text style={styles.inviteMemberBtnText}>Add</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    </View>

                                    {members.length === 0 ? (
                                        <Text style={[styles.emptyText, { marginVertical: 20 }]}>No members invited yet</Text>
                                    ) : (
                                        members.map((m, idx) => {
                                            const usedGB = ((parseInt(m.storage_used_bytes || 0, 10)) / 1073741824).toFixed(2);
                                            const limitGB = m.storage_limit_bytes ? (parseInt(m.storage_limit_bytes, 10) / 1073741824).toFixed(1) : null;
                                            const isPending = m.status !== 'ACTIVE';
                                            return (
                                            <View key={m.id || idx} style={styles.memberRow}>
                                                <View style={styles.avatarBox}>
                                                    <Text style={styles.avatarText}>
                                                        {(m.name || m.email || 'U').charAt(0).toUpperCase()}
                                                    </Text>
                                                </View>
                                                <View style={styles.memberDetails}>
                                                    <Text style={styles.memberEmail} numberOfLines={1}>
                                                        {m.name || m.email}
                                                    </Text>
                                                    <Text style={{ fontSize: 11, color: themeColors.textMuted, marginTop: 2 }}>
                                                        {m.is_owner ? `${usedGB} GB / Unlimited` : `${usedGB} GB / ${limitGB ? `${limitGB} GB` : 'Unlimited'}`}
                                                        {isPending ? ' • Pending' : ''}
                                                    </Text>
                                                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                                                        <View style={styles.memberRoleBadge}>
                                                            <Text style={styles.memberRoleText}>{m.role_name || m.role || 'Member'}</Text>
                                                        </View>
                                                        {Array.isArray(m.groups) && m.groups.map(g => (
                                                            <View key={g.id} style={[styles.memberRoleBadge, { backgroundColor: (g.color || themeColors.primary) + '22' }]}>
                                                                <Text style={[styles.memberRoleText, { color: g.color || themeColors.primaryLight }]}>{g.name}</Text>
                                                            </View>
                                                        ))}
                                                    </View>
                                                </View>
                                                <View style={styles.memberActions}>
                                                    {isPending && canInviteMembers && (
                                                        <>
                                                            <TouchableOpacity
                                                                style={styles.memberActionBtn}
                                                                onPress={() => handleResendInvite(m)}
                                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                            >
                                                                <Icon name="email-fast-outline" size={18} color={themeColors.primaryLight} />
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={styles.memberActionBtn}
                                                                onPress={() => handleRevokeInvite(m)}
                                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                            >
                                                                <Icon name="close-circle-outline" size={18} color="#ef4444" />
                                                            </TouchableOpacity>
                                                        </>
                                                    )}
                                                    {!m.is_owner && canManageMembers && (
                                                        <>
                                                            <TouchableOpacity
                                                                style={styles.memberActionBtn}
                                                                onPress={() => {
                                                                    setQuotaMember(m);
                                                                    setQuotaInputGB(m.storage_limit_bytes ? (m.storage_limit_bytes / 1073741824).toFixed(1) : '');
                                                                }}
                                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                            >
                                                                <Icon name="harddisk" size={18} color={themeColors.primaryLight} />
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={styles.memberActionBtn}
                                                                onPress={() => handleChangeMemberRole(m)}
                                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                            >
                                                                <Icon name="account-edit-outline" size={18} color={themeColors.primaryLight} />
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                style={styles.memberActionBtn}
                                                                onPress={() => handleRemoveMember(m)}
                                                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                            >
                                                                <Icon name="delete-outline" size={18} color="#ef4444" />
                                                            </TouchableOpacity>
                                                        </>
                                                    )}
                                                </View>
                                            </View>
                                            );
                                        })
                                    )}
                                </View>
                            ) : manageTab === 'groups' ? (
                                <View>
                                    {adminRequests.filter(r => r.status === 'PENDING').length > 0 && (
                                        <View style={[styles.infoCard, { marginBottom: 12 }]}>
                                            <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>
                                                Pending Admin Requests ({adminRequests.filter(r => r.status === 'PENDING').length})
                                            </Text>
                                            {adminRequests.filter(r => r.status === 'PENDING').map(r => (
                                                <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
                                                    <View style={{ flex: 1, marginRight: 8 }}>
                                                        <Text style={styles.memberEmail} numberOfLines={1}>{r.group_name}</Text>
                                                        <Text style={{ fontSize: 11, color: themeColors.textMuted }} numberOfLines={1}>
                                                            New Admin: {r.target_email}
                                                        </Text>
                                                    </View>
                                                    <View style={{ flexDirection: 'row', gap: 6 }}>
                                                        <TouchableOpacity
                                                            style={[styles.dialogConfirmBtn, { paddingHorizontal: 10, paddingVertical: 6 }]}
                                                            onPress={() => handleReviewAdminRequest(r.id, 'APPROVE')}
                                                        >
                                                            <Text style={[styles.dialogConfirmText, { fontSize: 11 }]}>Approve</Text>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity
                                                            style={[styles.dialogDestructiveBtn, { paddingHorizontal: 10, paddingVertical: 6 }]}
                                                            onPress={() => handleReviewAdminRequest(r.id, 'REJECT')}
                                                        >
                                                            <Text style={[styles.dialogConfirmText, { fontSize: 11 }]}>Reject</Text>
                                                        </TouchableOpacity>
                                                    </View>
                                                </View>
                                            ))}
                                        </View>
                                    )}
                                    <View style={styles.membersHeaderRow}>
                                        <Text style={styles.sectionTitle}>Workspace Groups</Text>
                                        <TouchableOpacity
                                            style={styles.inviteMemberBtn}
                                            onPress={() => setCreateGroupVisible(true)}
                                            activeOpacity={0.8}
                                        >
                                            <Icon name="plus" size={15} color="#ffffff" />
                                            <Text style={styles.inviteMemberBtnText}>Create Group</Text>
                                        </TouchableOpacity>
                                    </View>
                                    {groups.length === 0 ? (
                                        <Text style={[styles.emptyText, { marginVertical: 20 }]}>No groups created yet</Text>
                                    ) : (
                                        groups.map((g) => (
                                            <TouchableOpacity
                                                key={g.id}
                                                style={styles.memberRow}
                                                activeOpacity={0.75}
                                                onPress={() => setActiveGroup(g)}
                                            >
                                                <View style={[styles.avatarBox, { backgroundColor: (g.color || themeColors.primary) + '25' }]}>
                                                    <Icon name="account-multiple-outline" size={18} color={g.color || themeColors.primary} />
                                                </View>
                                                <View style={styles.memberDetails}>
                                                    <Text style={styles.memberEmail} numberOfLines={1}>{g.name}</Text>
                                                    <Text style={{ fontSize: 11, color: themeColors.textMuted, marginTop: 2 }}>
                                                        {g.member_count || 0} member{g.member_count === 1 ? '' : 's'}
                                                        {g.storage_limit_bytes ? ` • Pool ${(g.storage_limit_bytes / 1073741824).toFixed(1)} GB` : ' • Unlimited pool'}
                                                    </Text>
                                                </View>
                                                {canManageGroups && (
                                                    <TouchableOpacity
                                                        style={styles.memberActionBtn}
                                                        onPress={() => handleDeleteGroup(g)}
                                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                    >
                                                        <Icon name="delete-outline" size={18} color="#ef4444" />
                                                    </TouchableOpacity>
                                                )}
                                            </TouchableOpacity>
                                        ))
                                    )}
                                </View>
                            ) : manageTab === 'devices' ? (
                                <View>
                                    <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Connected Storage Devices</Text>
                                    {devices.length === 0 ? (
                                        <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                                            <Icon name="laptop-off" size={44} color={themeColors.textMuted} style={{ opacity: 0.5, marginBottom: 8 }} />
                                            <Text style={styles.emptyTitle}>No Storage Connector Linked</Text>
                                            <Text style={styles.emptyText}>
                                                Install MyStor Connector on your machine to bind storage to this workspace.
                                            </Text>
                                        </View>
                                    ) : (
                                        devices.map((d, idx) => {
                                            const isOnline = d.status === 'ONLINE';
                                            return (
                                                <View key={d.id || idx} style={styles.deviceRow}>
                                                    <View style={[styles.deviceIconBox, { backgroundColor: isOnline ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)' }]}>
                                                        <Icon name="laptop" size={20} color={isOnline ? '#10b981' : '#f59e0b'} />
                                                    </View>
                                                    <View style={styles.deviceInfoCol}>
                                                        <Text style={styles.deviceRowName}>{d.device_name || d.deviceName || 'Connector'}</Text>
                                                        <Text style={styles.deviceRowPath} numberOfLines={1}>{d.storage_path || 'Default Storage'}</Text>
                                                    </View>
                                                    <View style={[styles.roleTag, { borderColor: isOnline ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)' }]}>
                                                        <Text style={[styles.roleTagText, { color: isOnline ? '#10b981' : '#f59e0b' }]}>
                                                            {d.status || 'STANDBY'}
                                                        </Text>
                                                    </View>
                                                </View>
                                            );
                                        })
                                    )}
                                </View>
                            ) : manageTab === 'audit' ? (
                                <View>
                                    <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Workspace Audit Logs</Text>
                                    {auditLogs.length === 0 ? (
                                        <Text style={[styles.emptyText, { marginVertical: 20 }]}>No audit events recorded yet</Text>
                                    ) : (
                                        auditLogs.map((log, idx) => (
                                            <View key={log.id || idx} style={styles.deviceRow}>
                                                <View style={[styles.deviceIconBox, { backgroundColor: themeColors.primary + '18' }]}>
                                                    <Icon name="shield-check-outline" size={18} color={themeColors.primaryLight} />
                                                </View>
                                                <View style={styles.deviceInfoCol}>
                                                    <Text style={styles.deviceRowName}>{log.action || 'EVENT'}</Text>
                                                    <Text style={styles.deviceRowPath} numberOfLines={1}>
                                                        {log.item_type ? `${log.item_type}: ` : ''}{log.item_name || log.auth_user_id || ''}
                                                    </Text>
                                                </View>
                                                <Text style={{ fontSize: 11, color: themeColors.textMuted }}>
                                                    {log.created_at ? new Date(log.created_at).toLocaleDateString() : ''}
                                                </Text>
                                            </View>
                                        ))
                                    )}
                                </View>
                            ) : (
                                <View>
                                    <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>Workspace Settings</Text>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.inputLabel}>Workspace Name</Text>
                                        <TextInput
                                            style={styles.textInput}
                                            value={editName}
                                            onChangeText={setEditName}
                                        />
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.inputLabel}>Description</Text>
                                        <TextInput
                                            style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
                                            value={editDesc}
                                            onChangeText={setEditDesc}
                                            multiline
                                        />
                                    </View>

                                    <TouchableOpacity
                                        style={styles.saveSettingsBtn}
                                        onPress={handleSaveSettings}
                                        disabled={savingSettings}
                                        activeOpacity={0.8}
                                    >
                                        {savingSettings ? (
                                            <ActivityIndicator size="small" color="#fff" />
                                        ) : (
                                            <Text style={styles.saveSettingsBtnText}>Save Changes</Text>
                                        )}
                                    </TouchableOpacity>

                                    {ownerFlag && (
                                        <TouchableOpacity
                                            style={[styles.browseBtn, { backgroundColor: '#f59e0b1a', borderWidth: 1, borderColor: '#f59e0b55', marginTop: 12 }]}
                                            onPress={() => setTransferModalVisible(true)}
                                            activeOpacity={0.8}
                                        >
                                            <Icon name="account-switch-outline" size={17} color="#f59e0b" />
                                            <Text style={[styles.browseBtnText, { color: '#f59e0b' }]}>
                                                {pendingTransfer ? `Transfer Pending (${pendingTransfer.to_email})` : 'Transfer Ownership'}
                                            </Text>
                                        </TouchableOpacity>
                                    )}

                                    {canDeleteWs && (
                                        <TouchableOpacity
                                            style={styles.deleteWorkspaceBtn}
                                            onPress={handleOpenDeleteModal}
                                            activeOpacity={0.8}
                                        >
                                            <Icon name="trash-can-outline" size={17} color="#ef4444" />
                                            <Text style={styles.deleteWorkspaceBtnText}>Delete Workspace</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}
                        </ScrollView>
                        </TouchableOpacity>
                    </TouchableOpacity>
                </KeyboardAvoidingView>
            </Modal>

            {/* ── Invite Member Modal ── */}
            <Modal
                visible={inviteModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setInviteModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={[styles.modalOverlay, { justifyContent: 'center' }]}
                >
                    <View style={styles.dialogCard}>
                        <Text style={styles.dialogTitle}>Add Member to Workspace</Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Member Email Address</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="colleague@example.com"
                                placeholderTextColor={themeColors.textMuted}
                                value={inviteEmail}
                                onChangeText={setInviteEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoFocus
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Storage Limit in GB (Optional)</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="e.g. 5, 10, or leave blank for unlimited"
                                placeholderTextColor={themeColors.textMuted}
                                value={inviteLimitGB}
                                onChangeText={setInviteLimitGB}
                                keyboardType="number-pad"
                            />
                        </View>

                        <View style={styles.dialogBtnRow}>
                            <TouchableOpacity
                                style={styles.dialogCancelBtn}
                                onPress={() => setInviteModalVisible(false)}
                                disabled={inviting}
                            >
                                <Text style={styles.dialogCancelText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.dialogConfirmBtn}
                                onPress={handleInviteMember}
                                disabled={inviting}
                            >
                                {inviting ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.dialogConfirmText}>Add Member</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* ── Delete Workspace Verification Modal ── */}
            <Modal
                visible={deleteModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => !deleteLoading && setDeleteModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={[styles.modalOverlay, { justifyContent: 'center' }]}
                >
                    <View style={styles.dialogCard}>
                        <Text style={styles.dialogTitle}>Delete Workspace</Text>

                        {deleteStep === 'request' ? (
                            <>
                                <View style={styles.deleteWarningBox}>
                                    <Text style={styles.deleteWarningText}>
                                        Warning: This action is permanent. All devices, files, and members associated with this workspace will be disconnected or removed immediately.
                                    </Text>
                                </View>

                                <Text style={{ fontSize: 13, color: themeColors.textSecondary, marginBottom: 14, lineHeight: 19 }}>
                                    To proceed, click "Send Code" below. A 6-digit security code will be sent to your email to authorize the deletion.
                                </Text>

                                {deleteError ? <Text style={styles.dialogErrorText}>{deleteError}</Text> : null}

                                <View style={styles.dialogBtnRow}>
                                    <TouchableOpacity
                                        style={styles.dialogCancelBtn}
                                        onPress={() => setDeleteModalVisible(false)}
                                        disabled={deleteLoading}
                                    >
                                        <Text style={styles.dialogCancelText}>Cancel</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.dialogDestructiveBtn}
                                        onPress={handleRequestDeleteCode}
                                        disabled={deleteLoading}
                                    >
                                        {deleteLoading ? (
                                            <ActivityIndicator size="small" color="#ffffff" />
                                        ) : (
                                            <Text style={styles.dialogConfirmText}>Send Code</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </>
                        ) : (
                            <>
                                <Text style={{ fontSize: 13, color: themeColors.textSecondary, marginBottom: 12, lineHeight: 18 }}>
                                    Enter the 6-digit security code sent to your email to permanently delete this workspace.
                                </Text>

                                <TextInput
                                    style={[styles.textInput, { textAlign: 'center', letterSpacing: 4, fontSize: 18, fontWeight: '700' }]}
                                    placeholder="000000"
                                    placeholderTextColor={themeColors.textMuted}
                                    value={deleteCode}
                                    onChangeText={setDeleteCode}
                                    keyboardType="number-pad"
                                    maxLength={6}
                                    autoFocus
                                />

                                {deleteError ? <Text style={styles.dialogErrorText}>{deleteError}</Text> : null}

                                <View style={[styles.dialogBtnRow, { justifyContent: 'space-between', alignItems: 'center' }]}>
                                    <TouchableOpacity
                                        onPress={handleRequestDeleteCode}
                                        disabled={deleteLoading}
                                        style={{ paddingVertical: 10 }}
                                    >
                                        <Text style={{ fontSize: 12, color: themeColors.primaryLight, textDecorationLine: 'underline' }}>
                                            Resend Code
                                        </Text>
                                    </TouchableOpacity>

                                    <View style={{ flexDirection: 'row', gap: 10 }}>
                                        <TouchableOpacity
                                            style={styles.dialogCancelBtn}
                                            onPress={() => setDeleteStep('request')}
                                            disabled={deleteLoading}
                                        >
                                            <Text style={styles.dialogCancelText}>Back</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={[styles.dialogDestructiveBtn, { opacity: deleteCode.trim().length !== 6 || deleteLoading ? 0.6 : 1 }]}
                                            onPress={handleConfirmDeleteWorkspace}
                                            disabled={deleteLoading || deleteCode.trim().length !== 6}
                                        >
                                            {deleteLoading ? (
                                                <ActivityIndicator size="small" color="#ffffff" />
                                            ) : (
                                                <Text style={styles.dialogConfirmText}>Confirm Delete</Text>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Member Quota Edit Modal */}
            <Modal visible={!!quotaMember} transparent animationType="fade" onRequestClose={() => setQuotaMember(null)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.modalOverlay, { justifyContent: 'center' }]}>
                    <View style={styles.dialogCard}>
                        <Text style={styles.dialogTitle}>Edit Storage Quota</Text>
                        <Text style={[styles.emptyText, { textAlign: 'left', marginBottom: 12 }]}>
                            {quotaMember?.name || quotaMember?.email} (leave empty for unlimited)
                        </Text>
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Storage Limit (GB)</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="e.g. 10"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="decimal-pad"
                                value={quotaInputGB}
                                onChangeText={setQuotaInputGB}
                            />
                        </View>
                        <View style={styles.dialogBtnRow}>
                            <TouchableOpacity style={styles.dialogCancelBtn} onPress={() => setQuotaMember(null)}>
                                <Text style={styles.dialogCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.dialogConfirmBtn} onPress={handleSaveMemberQuota}>
                                <Text style={styles.dialogConfirmText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Create Group Modal */}
            <Modal visible={createGroupVisible} transparent animationType="fade" onRequestClose={() => setCreateGroupVisible(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.modalOverlay, { justifyContent: 'center' }]}>
                    <View style={styles.dialogCard}>
                        <Text style={styles.dialogTitle}>Create Group</Text>
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Group Name</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="e.g. Engineering"
                                placeholderTextColor={themeColors.textMuted}
                                value={newGroupName}
                                onChangeText={setNewGroupName}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Group Admin Email (optional)</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Assign by email (workspace membership not required)"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={newGroupAdminEmail}
                                onChangeText={setNewGroupAdminEmail}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Storage Pool (GB, optional)</Text>
                            <TextInput
                                style={styles.textInput}
                                placeholder="Leave empty for unlimited"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="decimal-pad"
                                value={newGroupPoolGB}
                                onChangeText={setNewGroupPoolGB}
                            />
                        </View>
                        <View style={styles.dialogBtnRow}>
                            <TouchableOpacity style={styles.dialogCancelBtn} onPress={() => setCreateGroupVisible(false)}>
                                <Text style={styles.dialogCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.dialogConfirmBtn, { opacity: !newGroupName.trim() || creatingGroup ? 0.6 : 1 }]}
                                onPress={handleCreateGroup}
                                disabled={!newGroupName.trim() || creatingGroup}
                            >
                                <Text style={styles.dialogConfirmText}>{creatingGroup ? 'Creating…' : 'Create'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <WorkspaceRolesModal
                visible={rolesModalVisible}
                workspaceId={activeWorkspace?.id}
                roles={roles}
                isOwner={ownerFlag}
                currentUserRoleId={wsCtx?.role_id}
                onClose={() => setRolesModalVisible(false)}
                onUpdated={() => activeWorkspace && loadWorkspaceTabDetails(activeWorkspace)}
                themeColors={themeColors}
            />

            <WorkspaceGroupModal
                visible={!!activeGroup}
                workspaceId={activeWorkspace?.id}
                group={activeGroup}
                onClose={() => setActiveGroup(null)}
                onUpdated={() => activeWorkspace && loadWorkspaceTabDetails(activeWorkspace)}
                themeColors={themeColors}
            />

            <WorkspaceTransferModal
                visible={transferModalVisible}
                workspace={activeWorkspace}
                pendingTransfer={pendingTransfer}
                onClose={() => setTransferModalVisible(false)}
                onUpdated={() => {
                    loadWorkspaces();
                    if (activeWorkspace) loadWorkspaceTabDetails(activeWorkspace);
                }}
                themeColors={themeColors}
            />
        </SafeAreaView>
    );
}
