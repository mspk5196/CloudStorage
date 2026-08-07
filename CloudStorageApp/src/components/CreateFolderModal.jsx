import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';

export default function CreateFolderModal({
    visible,
    onClose,
    onConfirm,
    themeColors = { bgCard: '#1e293b', textPrimary: '#f8fafc', textMuted: '#94a3b8', border: '#334155', accent: '#3b82f6' }
}) {
    const [folderName, setFolderName] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    if (!visible) return null;

    const handleCreate = async () => {
        if (!folderName.trim()) {
            setError('Please enter a folder name');
            return;
        }
        setSubmitting(true);
        setError('');
        try {
            await onConfirm(folderName.trim());
            setFolderName('');
            onClose();
        } catch (e) {
            setError(e.message || 'Failed to create folder');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={[styles.card, { backgroundColor: themeColors.bgCard || '#1e293b' }]}>
                    <Text style={[styles.title, { color: themeColors.textPrimary || '#fff' }]}>New Folder</Text>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    <TextInput
                        style={[styles.input, { color: themeColors.textPrimary || '#fff', borderColor: themeColors.border || '#334155' }]}
                        placeholder="Folder Name (e.g., Documents)"
                        placeholderTextColor="#94a3b8"
                        value={folderName}
                        onChangeText={(t) => { setFolderName(t); setError(''); }}
                        autoFocus
                    />

                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.createBtn} onPress={handleCreate} disabled={submitting}>
                            {submitting ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <Text style={styles.createText}>Create Folder</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        width: '100%',
        borderRadius: 16,
        padding: 24,
        elevation: 5,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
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
        paddingVertical: 12,
        fontSize: 15,
        marginBottom: 20,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    btnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
    },
    cancelBtn: {
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#475569',
    },
    cancelText: {
        color: '#94a3b8',
        fontSize: 14,
    },
    createBtn: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        backgroundColor: '#3b82f6',
    },
    createText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
