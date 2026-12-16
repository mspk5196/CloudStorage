import React, { useState, useEffect, useMemo } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Switch,
    ActivityIndicator,
    Alert,
    StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { workspaceService } from '../services/workspaceService';
import { CAPABILITY_GROUPS } from '../utils/permissions';

export default function WorkspaceRolesModal({
    visible,
    workspaceId,
    roles = [],
    isOwner = false,
    currentUserRoleId = null,
    onClose,
    onUpdated,
    themeColors,
}) {
    const insets = useSafeAreaInsets();
    const [selectedRoleId, setSelectedRoleId] = useState(null);
    const [creatingNew, setCreatingNew] = useState(false);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [capabilities, setCapabilities] = useState({});
    const [saving, setSaving] = useState(false);

    const selectedRole = useMemo(
        () => roles.find((r) => String(r.id) === String(selectedRoleId)) || null,
        [roles, selectedRoleId]
    );

    useEffect(() => {
        if (visible && roles.length > 0 && !creatingNew) {
            const first = roles.find((r) => String(r.id) === String(selectedRoleId)) || roles[0];
            setSelectedRoleId(first.id);
        }
    }, [visible, roles, creatingNew, selectedRoleId]);

    useEffect(() => {
        if (creatingNew) {
            setName('');
            setDescription('');
            setCapabilities({});
            return;
        }
        if (selectedRole) {
            setName(selectedRole.name || '');
            setDescription(selectedRole.description || '');
            setCapabilities(
                selectedRole.capabilities && typeof selectedRole.capabilities === 'object'
                    ? { ...selectedRole.capabilities }
                    : {}
            );
        }
    }, [selectedRole, creatingNew]);

    if (!visible) return null;

    const isOwnerRole = !creatingNew && selectedRole?.name?.toLowerCase() === 'owner';
    const isBuiltIn = !creatingNew && Boolean(selectedRole?.is_default || isOwnerRole);
    const isOwnRole =
        !creatingNew &&
        !isOwner &&
        currentUserRoleId != null &&
        String(currentUserRoleId) === String(selectedRole?.id);
    const isReadOnly = isBuiltIn || isOwnRole;

    const toggleCapability = (key) => {
        if (isReadOnly) return;
        setCapabilities((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert('Validation', 'Role name is required.');
            return;
        }
        setSaving(true);
        try {
            if (creatingNew) {
                const created = await workspaceService.createRole(workspaceId, {
                    name: name.trim(),
                    description: description.trim(),
                    capabilities,
                });
                setCreatingNew(false);
                if (created?.id) setSelectedRoleId(created.id);
                Alert.alert('Success', 'Role created.');
            } else if (selectedRole) {
                await workspaceService.updateRole(workspaceId, selectedRole.id, {
                    name: name.trim(),
                    description: description.trim(),
                    capabilities,
                });
                Alert.alert('Success', 'Role permissions saved.');
            }
            if (onUpdated) await onUpdated();
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to save role');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = () => {
        if (!selectedRole || isReadOnly) return;
        Alert.alert(
            'Delete Role',
            `Delete role "${selectedRole.name}"? Members using this role will need reassignment.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        setSaving(true);
                        try {
                            await workspaceService.deleteRole(workspaceId, selectedRole.id);
                            setSelectedRoleId(null);
                            if (onUpdated) await onUpdated();
                        } catch (e) {
                            Alert.alert('Error', e.message || 'Failed to delete role');
                        } finally {
                            setSaving(false);
                        }
                    },
                },
            ]
        );
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={s.backdrop}>
                <View style={[s.sheet, { backgroundColor: themeColors.card, paddingBottom: Math.max(insets.bottom, 16) }]}>
                    <View style={[s.header, { borderBottomColor: themeColors.border }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Icon name="shield-account-outline" size={22} color={themeColors.primary} />
                            <Text style={[s.title, { color: themeColors.text }]}>Manage Roles</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Icon name="close" size={22} color={themeColors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    {/* Role Selector Chips */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.roleChipsRow}
                        style={{ maxHeight: 54, borderBottomWidth: 1, borderBottomColor: themeColors.border }}
                    >
                        {roles.map((r) => {
                            const active = !creatingNew && String(r.id) === String(selectedRole?.id);
                            return (
                                <TouchableOpacity
                                    key={r.id}
                                    style={[
                                        s.roleChip,
                                        { borderColor: themeColors.border, backgroundColor: themeColors.bg },
                                        active && { borderColor: themeColors.primary, backgroundColor: themeColors.primary + '22' },
                                    ]}
                                    onPress={() => {
                                        setCreatingNew(false);
                                        setSelectedRoleId(r.id);
                                    }}
                                >
                                    {r.is_default && (
                                        <Icon name="lock-outline" size={12} color={active ? themeColors.primaryLight : themeColors.textMuted} style={{ marginRight: 4 }} />
                                    )}
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: active ? themeColors.primaryLight : themeColors.text }}>
                                        {r.name}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                        <TouchableOpacity
                            style={[
                                s.roleChip,
                                { borderColor: themeColors.primary, borderStyle: 'dashed' },
                                creatingNew && { backgroundColor: themeColors.primary + '22' },
                            ]}
                            onPress={() => setCreatingNew(true)}
                        >
                            <Icon name="plus" size={14} color={themeColors.primaryLight} style={{ marginRight: 4 }} />
                            <Text style={{ fontSize: 13, fontWeight: '700', color: themeColors.primaryLight }}>New Role</Text>
                        </TouchableOpacity>
                    </ScrollView>

                    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                        {isBuiltIn && (
                            <View style={[s.noticeBanner, { backgroundColor: '#f59e0b1a', borderColor: '#f59e0b44' }]}>
                                <Icon name="lock-outline" size={16} color="#f59e0b" />
                                <Text style={{ color: '#f59e0b', fontSize: 12, flex: 1, marginLeft: 8 }}>
                                    Built-in roles are locked and cannot be modified.
                                </Text>
                            </View>
                        )}
                        {isOwnRole && !isBuiltIn && (
                            <View style={[s.noticeBanner, { backgroundColor: '#ef44441a', borderColor: '#ef444444' }]}>
                                <Icon name="alert-circle-outline" size={16} color="#ef4444" />
                                <Text style={{ color: '#ef4444', fontSize: 12, flex: 1, marginLeft: 8 }}>
                                    You cannot modify permissions for your own assigned role.
                                </Text>
                            </View>
                        )}

                        <Text style={[s.label, { color: themeColors.textMuted }]}>Role Name</Text>
                        <TextInput
                            style={[s.input, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.bg }]}
                            value={name}
                            onChangeText={setName}
                            editable={!isReadOnly}
                            placeholder="e.g. Content Editor"
                            placeholderTextColor={themeColors.textMuted}
                        />

                        <Text style={[s.label, { color: themeColors.textMuted, marginTop: 12 }]}>Description</Text>
                        <TextInput
                            style={[s.input, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.bg }]}
                            value={description}
                            onChangeText={setDescription}
                            editable={!isReadOnly}
                            placeholder="Role summary..."
                            placeholderTextColor={themeColors.textMuted}
                        />

                        {CAPABILITY_GROUPS.map((group) => (
                            <View key={group.title} style={{ marginTop: 18 }}>
                                <Text style={[s.groupTitle, { color: themeColors.primaryLight }]}>{group.title}</Text>
                                <View style={[s.groupCard, { borderColor: themeColors.border, backgroundColor: themeColors.bg }]}>
                                    {group.items.map((cap, idx) => {
                                        const val = isOwnerRole ? true : Boolean(capabilities[cap.key]);
                                        return (
                                            <View
                                                key={cap.key}
                                                style={[
                                                    s.capRow,
                                                    idx < group.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: themeColors.border },
                                                ]}
                                            >
                                                <View style={{ flex: 1, paddingRight: 10 }}>
                                                    <Text style={{ fontSize: 14, fontWeight: '600', color: themeColors.text }}>{cap.label}</Text>
                                                    <Text style={{ fontSize: 11, color: themeColors.textMuted, marginTop: 2 }}>{cap.helper}</Text>
                                                </View>
                                                <Switch
                                                    value={val}
                                                    onValueChange={() => toggleCapability(cap.key)}
                                                    disabled={isReadOnly}
                                                    trackColor={{ false: themeColors.border, true: themeColors.primary + '88' }}
                                                    thumbColor={val ? themeColors.primary : '#94a3b8'}
                                                />
                                            </View>
                                        );
                                    })}
                                </View>
                            </View>
                        ))}
                    </ScrollView>

                    {!isReadOnly && (
                        <View style={[s.footer, { borderTopColor: themeColors.border }]}>
                            {!creatingNew && selectedRole && (
                                <TouchableOpacity style={s.deleteBtn} onPress={handleDelete} disabled={saving}>
                                    <Icon name="trash-can-outline" size={18} color="#ef4444" />
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity
                                style={[s.saveBtn, { backgroundColor: themeColors.primary }]}
                                onPress={handleSave}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#ffffff" />
                                ) : (
                                    <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>
                                        {creatingNew ? 'Create Role' : 'Save Changes'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { height: '88%', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
    title: { fontSize: 17, fontWeight: '700' },
    roleChipsRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8, alignItems: 'center' },
    roleChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
    noticeBanner: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 10, borderWidth: 1, marginBottom: 14 },
    label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
    input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
    groupTitle: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 8 },
    groupCard: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
    capRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
    deleteBtn: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: '#ef444455', backgroundColor: '#ef444415', alignItems: 'center', justifyContent: 'center' },
    saveBtn: { flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
