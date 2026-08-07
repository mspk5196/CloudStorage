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

export default function UploadFileModal({
    visible,
    onClose,
    onConfirm,
    themeColors = { bgCard: '#1e293b', textPrimary: '#f8fafc', textMuted: '#94a3b8', border: '#334155', accent: '#3b82f6' }
}) {
    const [fileName, setFileName] = useState('');
    const [fileType, setFileType] = useState('pdf');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    if (!visible) return null;

    const handleUpload = async () => {
        if (!fileName.trim()) {
            setError('Please enter a file name');
            return;
        }

        let fullName = fileName.trim();
        const extDot = `.${fileType}`;
        if (!fullName.toLowerCase().endsWith(extDot)) {
            fullName = `${fullName}${extDot}`;
        }

        const mimeTypes = {
            pdf: 'application/pdf',
            png: 'image/png',
            jpg: 'image/jpeg',
            txt: 'text/plain',
            docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            zip: 'application/zip',
        };

        const mockUri = `file:///storage/emulated/0/Download/${fullName}`;
        const fileObj = {
            uri: mockUri,
            name: fullName,
            type: mimeTypes[fileType] || 'application/octet-stream',
        };

        setSubmitting(true);
        setError('');
        try {
            await onConfirm(fileObj);
            setFileName('');
            onClose();
        } catch (e) {
            setError(e.message || 'Upload failed');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <View style={[styles.card, { backgroundColor: themeColors.bgCard || '#1e293b' }]}>
                    <Text style={[styles.title, { color: themeColors.textPrimary || '#fff' }]}>Upload Document / File</Text>

                    {error ? <Text style={styles.errorText}>{error}</Text> : null}

                    <Text style={styles.label}>File Name</Text>
                    <TextInput
                        style={[styles.input, { color: themeColors.textPrimary || '#fff', borderColor: themeColors.border || '#334155' }]}
                        placeholder="e.g. Project_Report"
                        placeholderTextColor="#94a3b8"
                        value={fileName}
                        onChangeText={(t) => { setFileName(t); setError(''); }}
                        autoFocus
                    />

                    <Text style={styles.label}>File Type</Text>
                    <View style={styles.typeRow}>
                        {['pdf', 'png', 'jpg', 'txt', 'docx'].map((t) => (
                            <TouchableOpacity
                                key={t}
                                style={[styles.typePill, fileType === t && styles.activePill]}
                                onPress={() => setFileType(t)}
                            >
                                <Text style={[styles.pillText, fileType === t && styles.activePillText]}>
                                    .{t}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.btnRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.uploadBtn} onPress={handleUpload} disabled={submitting}>
                            {submitting ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <Text style={styles.uploadText}>Upload File</Text>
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
    label: {
        fontSize: 12,
        color: '#94a3b8',
        fontWeight: '600',
        marginBottom: 6,
        textTransform: 'uppercase',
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
        marginBottom: 16,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    typeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 24,
    },
    typePill: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#475569',
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    activePill: {
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.2)',
    },
    pillText: {
        color: '#94a3b8',
        fontSize: 13,
        fontWeight: '600',
    },
    activePillText: {
        color: '#3b82f6',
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
    uploadBtn: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        backgroundColor: '#3b82f6',
    },
    uploadText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
