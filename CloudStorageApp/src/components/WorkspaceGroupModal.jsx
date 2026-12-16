import React, { useState, useEffect, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { workspaceService } from '../services/workspaceService';

export default function WorkspaceGroupModal({
    visible,
    workspaceId,
    group,
    onClose,
    onUpdated,
    themeColors,
}) {
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(false);
    const [groupData, setGroupData] = useState(group || null);
    const [emailInput, setEmailInput] = useState('');
    const [memberRole, setMemberRole] = useState('MEMBER');
    const [adding, setAdding] = useState(false);

    const loadGroupDetail = useCallback(async () => {
        if (!workspaceId || !group?.id) return;
        setLoading(true);
        try {
            const data = await workspaceService.getGroup(workspaceId, group.id);
            setGroupData(data || group);
        } catch {
            setGroupData(group);
        } finally {
            setLoading(false);
        }
    }, [workspaceId, group]);

    useEffect(() => {
        if (visible && group?.id) {
            loadGroupDetail();
            setEmailInput('');
            setMemberRole('MEMBER');
        }
    }, [visible, group, loadGroupDetail]);

    if (!visible || !group) return null;

    const members = groupData?.members || [];

    const handleAddMember = async () => {
        const email = emailInput.trim();
        if (!email || !email.includes('@')) {
            Alert.alert('Invalid Email', 'Enter a valid member email address.');
            return;
        }
        setAdding(true);
        try {
            await workspaceService.addGroupMember(workspaceId, group.id, {
                email,
                role: memberRole,
            });
            setEmailInput('');
            await loadGroupDetail();
            if (onUpdated) onUpdated();
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to add member to group');
        } finally {
            setAdding(false);
        }
    };

    const handleToggleRole = async (m) => {
        const nextRole = m.role === 'GROUP_ADMIN' ? 'MEMBER' : 'GROUP_ADMIN';
        try {
            await workspaceService.updateGroupMember(workspaceId, group.id, m.auth_user_id, { role: nextRole });
            await loadGroupDetail();
            if (onUpdated) onUpdated();
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to update group member role');
        }
    };

    const handleRemoveMember = (m) => {
        Alert.alert('Remove Member', `Remove ${m.email || m.auth_user_id} from ${group.name}?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Remove',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await workspaceService.removeGroupMember(workspaceId, group.id, m.auth_user_id);
                        await loadGroupDetail();
                        if (onUpdated) onUpdated();
                    } catch (e) {
                        Alert.alert('Error', e.message || 'Failed to remove group member');
                    }
                },
            },
        ]);
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={s.backdrop}>
                <View style={[s.sheet, { backgroundColor: themeColors.card, paddingBottom: Math.max(insets.bottom, 16) }]}>
                    <View style={[s.header, { borderBottomColor: themeColors.border }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <Icon name="account-group-outline" size={22} color={themeColors.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={[s.title, { color: themeColors.text }]} numberOfLines={1}>{group.name}</Text>
                                <Text style={{ fontSize: 12, color: themeColors.textMuted }}>
                                    {members.length} member{members.length !== 1 ? 's' : ''}
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Icon name="close" size={22} color={themeColors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                        <Text style={[s.sectionTitle, { color: themeColors.textMuted }]}>Add Member to Group</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                            <TextInput
                                style={[s.input, { flex: 1, color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.bg }]}
                                value={emailInput}
                                onChangeText={setEmailInput}
                                placeholder="member@example.com"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={[s.roleBtn, { borderColor: themeColors.border, backgroundColor: themeColors.bg }]}
                                onPress={() => setMemberRole((r) => (r === 'MEMBER' ? 'GROUP_ADMIN' : 'MEMBER'))}
                            >
                                <Text style={{ fontSize: 12, fontWeight: '700', color: themeColors.primaryLight }}>
                                    {memberRole === 'GROUP_ADMIN' ? 'Admin' : 'Member'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity
                            style={[s.addBtn, { backgroundColor: themeColors.primary }]}
                            onPress={handleAddMember}
                            disabled={adding}
                        >
                            {adding ? (
                                <ActivityIndicator size="small" color="#ffffff" />
                            ) : (
                                <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>Add to Group</Text>
                            )}
                        </TouchableOpacity>

                        <Text style={[s.sectionTitle, { color: themeColors.textMuted, marginTop: 20 }]}>Group Members</Text>
                        {loading ? (
                            <ActivityIndicator size="small" color={themeColors.primary} style={{ marginTop: 20 }} />
                        ) : members.length === 0 ? (
                            <Text style={{ color: themeColors.textMuted, fontSize: 13, marginTop: 8 }}>
                                No members in this group yet.
                            </Text>
                        ) : (
                            members.map((m) => (
                                <View key={m.auth_user_id} style={[s.memberRow, { borderColor: themeColors.border, backgroundColor: themeColors.bg }]}>
                                    <View style={{ flex: 1, paddingRight: 8 }}>
                                        <Text style={{ fontSize: 14, fontWeight: '600', color: themeColors.text }} numberOfLines={1}>
                                            {m.email || m.auth_user_id}
                                        </Text>
                                        <Text style={{ fontSize: 11, color: themeColors.textMuted, marginTop: 2 }}>
                                            {m.role === 'GROUP_ADMIN' ? 'Group Admin' : 'Group Member'}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        style={[s.smallBtn, { borderColor: themeColors.border }]}
                                        onPress={() => handleToggleRole(m)}
                                    >
                                        <Text style={{ fontSize: 11, fontWeight: '700', color: themeColors.primaryLight }}>
                                            {m.role === 'GROUP_ADMIN' ? 'Set Member' : 'Make Admin'}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={s.removeBtn} onPress={() => handleRemoveMember(m)}>
                                        <Icon name="trash-can-outline" size={16} color="#ef4444" />
                                    </TouchableOpacity>
                                </View>
                            ))
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { height: '82%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
    title: { fontSize: 17, fontWeight: '700' },
    sectionTitle: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 8 },
    input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
    roleBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
    addBtn: { height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    memberRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8, gap: 8 },
    smallBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
    removeBtn: { padding: 6 },
});
