import React, { useState, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export default function RenameModal({
    visible,
    item,
    onClose,
    onConfirm,
    themeColors = { card: '#1e293b', text: '#f8fafc', textMuted: '#94a3b8', border: '#334155', primary: '#3b82f6', accent: '#334155' }
}) {
    const insets = useSafeAreaInsets();
    const [name, setName] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (visible && item) {
            setName(item.name || '');
            setError('');
        }
    }, [visible, item]);

    if (!visible || !item) return null;

    const handleSave = async () => {
        const trimmed = name.trim();
        if (!trimmed) {
            setError('Please enter a name');
            return;
        }
        if (trimmed === item.name) {
            onClose();
            return;
        }

        setSubmitting(true);
        setError('');
        try {
            await onConfirm(trimmed);
            onClose();
        } catch (e) {
            setError(e.message || 'Failed to rename');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <TouchableOpacity
                    style={StyleSheet.absoluteFillObject}
                    activeOpacity={1}
                    onPress={onClose}
                />
                <View style={[
                    styles.card,
                    {
                        backgroundColor: themeColors.card || '#1e293b',
                        borderColor: themeColors.border || '#334155',
                        marginBottom: Math.max(insets.bottom, 16),
                    }
                ]}>
                    <View style={styles.headerRow}>
                        <Icon name="pencil-outline" size={22} color={themeColors.primary || '#3b82f6'} style={styles.headerIcon} />
                        <Text style={[styles.title, { color: themeColors.text || '#fff' }]}>
                            Rename {item.isFolder ? 'Folder' : 'File'}
                        </Text>
                    </View>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    <TextInput
                        style={[
                            styles.input,
                            {
                                color: themeColors.text || '#fff',
                                borderColor: themeColors.border || '#334155',
                                backgroundColor: themeColors.bg || '#0f172a',
                            }
                        ]}
                        value={name}
                        onChangeText={(t) => { setName(t); setError(''); }}
                        placeholder="Enter name"
                        placeholderTextColor={themeColors.textMuted || '#94a3b8'}
                        autoFocus
                        selectTextOnFocus
                    />

                    <View style={styles.btnRow}>
                        <TouchableOpacity
                            style={[styles.btn, styles.cancelBtn, { borderColor: themeColors.border || '#334155' }]}
                            onPress={onClose}
                            disabled={submitting}
                        >
                            <Text style={[styles.btnText, { color: themeColors.textMuted || '#94a3b8' }]}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.btn, styles.saveBtn, { backgroundColor: themeColors.primary || '#3b82f6' }]}
                            onPress={handleSave}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Text style={[styles.btnText, styles.saveBtnText]}>Rename</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        width: '100%',
        maxWidth: 380,
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
    },
    headerIcon: {
        marginRight: 8,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    errorText: {
        color: '#ef4444',
        fontSize: 13,
        marginBottom: 10,
    },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 15,
        marginBottom: 18,
    },
    btnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    btn: {
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 10,
        minWidth: 80,
        alignItems: 'center',
    },
    cancelBtn: {
        borderWidth: 1,
    },
    saveBtn: {},
    btnText: {
        fontWeight: '600',
        fontSize: 14,
    },
    saveBtnText: {
        color: '#ffffff',
    },
});
