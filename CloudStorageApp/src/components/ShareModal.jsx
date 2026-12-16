import React, { useState, useEffect, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    Share,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fileService } from '../services/fileService';
import { workspaceService } from '../services/workspaceService';
import { nativeFileService } from '../services/nativeFileService';
import { WEB_URL } from '../utils/env';

export default function ShareModal({
    visible,
    item,
    workspaceId,
    onClose,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155', bg: '#0f172a' }
}) {
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState([]);
    const [groups, setGroups] = useState([]);
    const [linkInfo, setLinkInfo] = useState({ enabled: false, accessLevel: 'READ', shareId: null });
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteLevel, setInviteLevel] = useState('READ');
    const [inviting, setInviting] = useState(false);
    const [updatingLink, setUpdatingLink] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const isBulk = Boolean(item && Array.isArray(item.bulkItems) && item.bulkItems.length > 0);
    const bulkItems = isBulk ? item.bulkItems : (item ? [item] : []);

    const loadAcl = useCallback(async () => {
        if (!item || !workspaceId) return;
        setLoading(true);
        try {
            const [groupList, aclRes] = await Promise.all([
                workspaceService.listGroups(workspaceId).catch(() => []),
                isBulk ? Promise.resolve(null) : fileService.getAcl(workspaceId, item.id, item.isFolder),
            ]);
            setGroups(Array.isArray(groupList) ? groupList : []);
            if (aclRes) {
                setEntries(aclRes.data || []);
                const linkData = aclRes.linkInfo || {};
                setLinkInfo({
                    enabled: !!(linkData.link_enabled ?? linkData.enabled ?? item.link_enabled),
                    accessLevel: linkData.link_access_level || linkData.accessLevel || item.link_access_level || 'READ',
                    shareId: linkData.link_share_id || linkData.shareId || item.link_share_id || null,
                });
            } else {
                setEntries([]);
                setLinkInfo({ enabled: false, accessLevel: 'READ', shareId: null });
            }
        } catch (e) {
            console.log('Error loading ACL:', e.message);
        } finally {
            setLoading(false);
        }
    }, [workspaceId, item, isBulk]);

    useEffect(() => {
        if (visible && item && workspaceId) {
            loadAcl();
            setInviteEmail('');
            setError('');
            setSuccess('');
        }
    }, [visible, item, workspaceId, loadAcl]);

    if (!visible || !item) return null;

    const handleInvite = async () => {
        const email = inviteEmail.trim();
        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address');
            return;
        }

        setInviting(true);
        setError('');
        setSuccess('');
        try {
            await Promise.all(
                bulkItems.map((target) =>
                    fileService.shareWithEmail(workspaceId, target.id, email, inviteLevel, target.isFolder)
                )
            );
            setSuccess(isBulk ? `Shared ${bulkItems.length} items with ${email}` : `Shared with ${email}`);
            setInviteEmail('');
            await loadAcl();
        } catch (e) {
            setError(e.message || 'Failed to share item');
        } finally {
            setInviting(false);
        }
    };

    const handleShareWithGroup = async (group) => {
        setInviting(true);
        setError('');
        setSuccess('');
        try {
            await Promise.all(
                bulkItems.map((target) =>
                    fileService.setGroupAcl(workspaceId, group.id, target.id, inviteLevel, target.isFolder)
                )
            );
            setSuccess(
                isBulk
                    ? `Shared ${bulkItems.length} items with group ${group.name}`
                    : `Shared with group ${group.name}`
            );
            await loadAcl();
        } catch (e) {
            setError(e.message || 'Failed to share with group');
        } finally {
            setInviting(false);
        }
    };

    const handleUpdateLevel = async (entry, newLevel) => {
        setError('');
        setSuccess('');
        try {
            if (entry.group_id) {
                await fileService.setGroupAcl(workspaceId, entry.group_id, item.id, newLevel, item.isFolder);
            } else {
                await fileService.updateAclEntry(workspaceId, item.id, entry.id, newLevel, item.isFolder);
            }
            setSuccess(`Updated access to ${newLevel === 'WRITE' ? 'Editor' : 'Viewer'}`);
            await loadAcl();
        } catch (e) {
            setError(e.message || 'Failed to update access level');
        }
    };

    const handleRevoke = async (entry) => {
        setError('');
        setSuccess('');
        try {
            if (entry.group_id) {
                await fileService.revokeGroupAcl(workspaceId, entry.group_id, item.id, item.isFolder);
            } else {
                await fileService.revokeAclEntry(workspaceId, item.id, entry.id, item.isFolder);
            }
            setSuccess('Access revoked');
            await loadAcl();
        } catch (e) {
            setError(e.message || 'Failed to revoke access');
        }
    };

    const handleToggleLink = async (enable) => {
        setUpdatingLink(true);
        setError('');
        setSuccess('');
        try {
            if (isBulk) {
                await Promise.all(
                    bulkItems.map((target) =>
                        fileService.setLinkSharing(workspaceId, target.id, enable, 'READ', target.isFolder)
                    )
                );
                setLinkInfo(prev => ({ ...prev, enabled: enable }));
                setSuccess(
                    enable
                        ? `Public link sharing enabled for ${bulkItems.length} items`
                        : `Public link sharing disabled for ${bulkItems.length} items`
                );
            } else {
                const res = await fileService.setLinkSharing(workspaceId, item.id, enable, 'READ', item.isFolder);
                setLinkInfo(prev => ({
                    ...prev,
                    enabled: enable,
                    shareId: res.linkShareId || prev.shareId,
                }));
                setSuccess(enable ? 'Public link sharing enabled' : 'Public link sharing disabled');
            }
            await loadAcl();
        } catch (e) {
            setError(e.message || 'Failed to update link sharing');
        } finally {
            setUpdatingLink(false);
        }
    };

    const getPublicUrl = () => {
        if (!linkInfo.enabled || !linkInfo.shareId) return null;
        const typeStr = item.isFolder ? 'folder' : 'file';
        return `${WEB_URL}/shared/${typeStr}/${linkInfo.shareId}`;
    };

    const handleCopyLink = async () => {
        const url = getPublicUrl();
        if (!url) {
            setError('Please enable General Access first before copying the link');
            return;
        }
        try {
            await nativeFileService.copyToClipboard(url);
            setSuccess('Public link copied to clipboard');
        } catch {
            setError('Failed to copy link');
        }
    };

    const handleShareLink = async () => {
        const url = getPublicUrl();
        if (!url) {
            setError('Please enable General Access toggle first before sharing public link');
            return;
        }
        try {
            await Share.share({
                title: item.name,
                message: `Check out ${item.name} on MyStor: ${url}`,
                url,
            });
            setSuccess('Public link shared');
        } catch (e) {
            console.log('Share error:', e.message);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <TouchableOpacity
                    style={{ flex: 1, width: '100%' }}
                    activeOpacity={1}
                    onPress={onClose}
                />
                <View style={[
                    styles.card,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderColor: themeColors.border || '#334155',
                        paddingBottom: Math.max(insets.bottom, 20),
                    }
                ]}>
                    {/* Header */}
                    <View style={[styles.header, { borderBottomColor: themeColors.border || '#334155' }]}>
                        <View style={styles.headerLeft}>
                            <Icon
                                name={item.isFolder ? 'folder-account' : 'file-account'}
                                size={24}
                                color={themeColors.primary || '#3b82f6'}
                                style={styles.headerIcon}
                            />
                            <View style={styles.headerTextCol}>
                                <Text style={[styles.title, { color: themeColors.text || '#fff' }]} numberOfLines={1}>
                                    Share "{item.name}"
                                </Text>
                                <Text style={[styles.subTitle, { color: themeColors.textMuted || '#94a3b8' }]}>
                                    {isBulk
                                        ? `Bulk Sharing (${bulkItems.length} items)`
                                        : item.isFolder
                                            ? 'Folder Permissions'
                                            : 'File Permissions'}
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Icon name="close" size={22} color={themeColors.textMuted || '#94a3b8'} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.scrollArea}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {success ? <Text style={styles.successText}>{success}</Text> : null}
                        {error ? <Text style={styles.errorText}>{error}</Text> : null}

                        {/* Invite People Section */}
                        <Text style={[styles.sectionHeading, { color: themeColors.textMuted || '#94a3b8' }]}>
                            ADD PEOPLE
                        </Text>
                        <View style={styles.inviteRow}>
                            <TextInput
                                style={[
                                    styles.input,
                                    {
                                        color: themeColors.text || '#fff',
                                        borderColor: themeColors.border || '#334155',
                                        backgroundColor: themeColors.bg || '#0f172a',
                                    }
                                ]}
                                placeholder="Enter email address"
                                placeholderTextColor={themeColors.textMuted || '#94a3b8'}
                                value={inviteEmail}
                                onChangeText={(t) => { setInviteEmail(t); setError(''); }}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={[styles.rolePill, { borderColor: themeColors.border || '#334155' }]}
                                onPress={() => setInviteLevel(prev => prev === 'READ' ? 'WRITE' : 'READ')}
                            >
                                <Text style={[styles.rolePillText, { color: themeColors.text || '#fff' }]}>
                                    {inviteLevel === 'READ' ? 'Viewer' : 'Editor'}
                                </Text>
                                <Icon name="chevron-down" size={14} color={themeColors.textMuted || '#94a3b8'} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.addBtn, { backgroundColor: themeColors.primary || '#3b82f6' }]}
                                onPress={handleInvite}
                                disabled={inviting}
                            >
                                {inviting ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Icon name="account-plus" size={18} color="#fff" />
                                )}
                            </TouchableOpacity>
                        </View>

                        {/* Share with Workspace Group */}
                        {groups.length > 0 && (
                            <View style={{ marginTop: 14 }}>
                                <Text style={[styles.sectionHeading, { color: themeColors.textMuted || '#94a3b8' }]}>
                                    SHARE WITH GROUP ({inviteLevel === 'READ' ? 'VIEWER' : 'EDITOR'})
                                </Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                                    {groups.map((g) => (
                                        <TouchableOpacity
                                            key={g.id}
                                            style={[styles.rolePill, { borderColor: themeColors.border || '#334155', backgroundColor: themeColors.bg || '#0f172a' }]}
                                            onPress={() => handleShareWithGroup(g)}
                                            disabled={inviting}
                                        >
                                            <Icon name="account-group-outline" size={14} color={themeColors.primary || '#3b82f6'} />
                                            <Text style={[styles.rolePillText, { color: themeColors.text || '#fff' }]}>{g.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        {/* People with Access */}
                        {!isBulk && (
                        <>
                        <Text style={[styles.sectionHeading, { color: themeColors.textMuted || '#94a3b8', marginTop: 18 }]}>
                            PEOPLE & GROUPS WITH ACCESS
                        </Text>
                        {loading ? (
                            <ActivityIndicator size="small" color={themeColors.primary || '#3b82f6'} style={styles.loader} />
                        ) : entries.length === 0 ? (
                            <Text style={[styles.emptyNotice, { color: themeColors.textMuted || '#94a3b8' }]}>
                                Only workspace members currently have access.
                            </Text>
                        ) : (
                            entries.map((entry) => {
                                const isGroupEntry = Boolean(entry.group_id);
                                const displayName = isGroupEntry
                                    ? (entry.group_name || 'Workspace Group')
                                    : (entry.email || entry.grantee_email || entry.auth_user_id || 'User');
                                const initial = (displayName[0] || 'U').toUpperCase();

                                return (
                                    <View
                                        key={entry.id || `grp-${entry.group_id}`}
                                        style={[
                                            styles.memberRow,
                                            {
                                                backgroundColor: themeColors.bg || '#0f172a',
                                                borderColor: themeColors.border || '#334155'
                                            }
                                        ]}
                                    >
                                        <View style={[styles.avatar, { backgroundColor: themeColors.accent || '#334155' }]}>
                                            {isGroupEntry ? (
                                                <Icon name="account-group-outline" size={17} color={themeColors.primary || '#3b82f6'} />
                                            ) : (
                                                <Text style={[styles.avatarText, { color: themeColors.primary || '#3b82f6' }]}>{initial}</Text>
                                            )}
                                        </View>
                                        <View style={styles.memberInfo}>
                                            <Text style={[styles.memberName, { color: themeColors.text || '#fff' }]} numberOfLines={1}>
                                                {displayName}
                                            </Text>
                                            <Text style={[styles.memberRole, { color: themeColors.textMuted || '#94a3b8' }]}>
                                                {isGroupEntry ? 'Group • ' : ''}{entry.access_level === 'WRITE' ? 'Editor' : 'Viewer'}
                                            </Text>
                                        </View>
                                        <TouchableOpacity
                                            style={styles.changeRoleBtn}
                                            onPress={() => handleUpdateLevel(entry, entry.access_level === 'READ' ? 'WRITE' : 'READ')}
                                        >
                                            <Text style={[styles.changeRoleText, { color: themeColors.primary || '#3b82f6' }]}>
                                                {entry.access_level === 'WRITE' ? 'Editor' : 'Viewer'}
                                            </Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={styles.revokeBtn}
                                            onPress={() => handleRevoke(entry)}
                                        >
                                            <Icon name="trash-can-outline" size={18} color="#ef4444" />
                                        </TouchableOpacity>
                                    </View>
                                );
                            })
                        )}
                        </>
                        )}

                        {/* General Access / Link Sharing */}
                        <Text style={[styles.sectionHeading, { color: themeColors.textMuted || '#94a3b8', marginTop: 22 }]}>
                            GENERAL ACCESS
                        </Text>
                        <View style={[styles.linkCard, { backgroundColor: themeColors.bg || '#0f172a', borderColor: themeColors.border || '#334155' }]}>
                            <View style={styles.linkHeader}>
                                <Icon
                                    name={linkInfo.enabled ? 'earth' : 'lock-outline'}
                                    size={22}
                                    color={linkInfo.enabled ? '#10b981' : themeColors.textMuted || '#94a3b8'}
                                />
                                <View style={styles.linkTextCol}>
                                    <Text style={[styles.linkTitle, { color: themeColors.text || '#fff' }]}>
                                        {linkInfo.enabled ? 'Anyone with the link' : 'Restricted'}
                                    </Text>
                                    <Text style={[styles.linkDesc, { color: themeColors.textMuted || '#94a3b8' }]}>
                                        {linkInfo.enabled
                                            ? 'Anyone on the internet with this link can view'
                                            : 'Only invited people can access'}
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={[styles.toggleBtn, linkInfo.enabled && styles.toggleBtnActive]}
                                    onPress={() => handleToggleLink(!linkInfo.enabled)}
                                    disabled={updatingLink}
                                >
                                    <Text style={[styles.toggleBtnText, linkInfo.enabled && styles.toggleBtnTextActive]}>
                                        {linkInfo.enabled ? 'Enabled' : 'Disabled'}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {!isBulk && (
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    <TouchableOpacity
                                        style={[styles.shareLinkBtn, { flex: 1, backgroundColor: themeColors.accent || '#334155', opacity: linkInfo.enabled ? 1 : 0.5 }]}
                                        onPress={handleCopyLink}
                                    >
                                        <Icon name="content-copy" size={16} color={themeColors.text || '#fff'} />
                                        <Text style={[styles.shareLinkText, { color: themeColors.text || '#fff' }]}>
                                            Copy Link
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.shareLinkBtn, { flex: 1, backgroundColor: themeColors.accent || '#334155', opacity: linkInfo.enabled ? 1 : 0.5 }]}
                                        onPress={handleShareLink}
                                    >
                                        <Icon name="share-variant" size={16} color={themeColors.text || '#fff'} />
                                        <Text style={[styles.shareLinkText, { color: themeColors.text || '#fff' }]}>
                                            Share
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    card: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: 1,
        maxHeight: '85%',
        paddingTop: 16,
        paddingHorizontal: 18,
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
        marginRight: 10,
    },
    headerIcon: {
        marginRight: 10,
    },
    headerTextCol: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    subTitle: {
        fontSize: 12,
        marginTop: 2,
    },
    closeBtn: {
        padding: 6,
    },
    scrollArea: {
        paddingVertical: 14,
    },
    errorText: {
        color: '#ef4444',
        fontSize: 13,
        marginBottom: 10,
    },
    successText: {
        color: '#10b981',
        fontSize: 13,
        marginBottom: 10,
        fontWeight: '600',
    },
    sectionHeading: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1,
        marginBottom: 8,
    },
    inviteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    input: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 9,
        fontSize: 13,
    },
    rolePill: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 10,
        gap: 4,
    },
    rolePillText: {
        fontSize: 12,
        fontWeight: '600',
    },
    addBtn: {
        width: 42,
        height: 42,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loader: {
        marginVertical: 16,
    },
    emptyNotice: {
        fontSize: 12,
        fontStyle: 'italic',
        paddingVertical: 8,
    },
    memberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 8,
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    avatarText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    memberInfo: {
        flex: 1,
    },
    memberName: {
        fontSize: 13,
        fontWeight: '600',
    },
    memberRole: {
        fontSize: 11,
        marginTop: 1,
    },
    changeRoleBtn: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        marginRight: 4,
    },
    changeRoleText: {
        fontSize: 12,
        fontWeight: '700',
    },
    revokeBtn: {
        padding: 6,
    },
    linkCard: {
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
    },
    linkHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    linkTextCol: {
        flex: 1,
        marginLeft: 10,
        marginRight: 8,
    },
    linkTitle: {
        fontSize: 13,
        fontWeight: 'bold',
    },
    linkDesc: {
        fontSize: 11,
        marginTop: 2,
    },
    toggleBtn: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        backgroundColor: 'rgba(148, 163, 184, 0.2)',
    },
    toggleBtnActive: {
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
    },
    toggleBtnText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#94a3b8',
    },
    toggleBtnTextActive: {
        color: '#10b981',
    },
    shareLinkBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 8,
    },
    shareLinkText: {
        fontSize: 13,
        fontWeight: '600',
    },
});
