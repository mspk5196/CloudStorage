import React from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Linking,
    ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../context/ThemeContext';

export default function AppUpdateModal({ visible, updateInfo, onClose }) {
    const { themeColors } = useTheme();

    if (!updateInfo || !updateInfo.updateAvailable) return null;

    const isMandatory = updateInfo.isMandatory;
    const downloadUrl = updateInfo.downloadUrl;

    const handleUpdatePress = async () => {
        if (downloadUrl) {
            try {
                await Linking.openURL(downloadUrl);
            } catch (err) {
                console.error('[AppUpdateModal] Could not open update URL:', err);
            }
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={isMandatory ? () => {} : onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.modalCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
                    {/* Header Badge */}
                    <View style={styles.header}>
                        <View
                            style={[
                                styles.iconCircle,
                                {
                                    backgroundColor: isMandatory ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                                    borderColor: isMandatory ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.25)',
                                },
                            ]}
                        >
                            <Icon
                                name={isMandatory ? 'shield-alert' : 'rocket-launch'}
                                size={28}
                                color={isMandatory ? '#ef4444' : '#10b981'}
                            />
                        </View>

                        <Text style={[styles.title, { color: themeColors.text }]}>
                            {isMandatory ? 'Critical Update Required' : 'New Update Available'}
                        </Text>
                        <Text style={[styles.versionPill, { color: themeColors.primaryLight, backgroundColor: themeColors.accent }]}>
                            v{updateInfo.currentVersion}  {updateInfo.latestVersion}
                        </Text>
                    </View>

                    {/* Policy Notice */}
                    {isMandatory && (
                        <View style={styles.mandatoryNotice}>
                            <Icon name="alert-circle-outline" size={16} color="#ef4444" style={{ marginRight: 6 }} />
                            <Text style={styles.mandatoryNoticeText}>
                                This update includes critical stability or security fixes and must be installed to continue.
                            </Text>
                        </View>
                    )}

                    {/* Release Notes */}
                    <View style={styles.notesSection}>
                        <Text style={[styles.notesHeading, { color: themeColors.textSecondary }]}>What's New:</Text>
                        <ScrollView style={styles.notesScroll} showsVerticalScrollIndicator={false}>
                            <Text style={[styles.notesText, { color: themeColors.text }]}>
                                {updateInfo.releaseNotes}
                            </Text>
                        </ScrollView>
                    </View>

                    {/* Action Buttons */}
                    <View style={styles.actionRow}>
                        {!isMandatory && (
                            <TouchableOpacity
                                style={[styles.laterBtn, { borderColor: themeColors.border }]}
                                onPress={onClose}
                                activeOpacity={0.7}
                            >
                                <Text style={[styles.laterBtnText, { color: themeColors.textMuted }]}>Later</Text>
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity
                            style={[
                                styles.updateBtn,
                                { backgroundColor: isMandatory ? '#ef4444' : themeColors.primary },
                                isMandatory && { flex: 1 },
                            ]}
                            onPress={handleUpdatePress}
                            activeOpacity={0.8}
                        >
                            <Icon name="cloud-download-outline" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                            <Text style={styles.updateBtnText}>Update Now</Text>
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
        padding: 24,
    },
    modalCard: {
        width: '100%',
        maxWidth: 360,
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
    },
    header: {
        alignItems: 'center',
        marginBottom: 16,
    },
    iconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        marginBottom: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: 6,
    },
    versionPill: {
        fontSize: 12,
        fontWeight: '700',
        fontFamily: 'monospace',
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 12,
        overflow: 'hidden',
    },
    mandatoryNotice: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.08)',
        borderRadius: 12,
        padding: 10,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.2)',
    },
    mandatoryNoticeText: {
        flex: 1,
        fontSize: 11,
        color: '#ef4444',
        lineHeight: 15,
        fontWeight: '500',
    },
    notesSection: {
        marginBottom: 20,
    },
    notesHeading: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 6,
    },
    notesScroll: {
        maxHeight: 120,
        backgroundColor: 'rgba(0,0,0,0.03)',
        borderRadius: 10,
        padding: 10,
    },
    notesText: {
        fontSize: 12,
        lineHeight: 18,
    },
    actionRow: {
        flexDirection: 'row',
        gap: 10,
    },
    laterBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    laterBtnText: {
        fontSize: 14,
        fontWeight: '600',
    },
    updateBtn: {
        flex: 1.5,
        flexDirection: 'row',
        paddingVertical: 12,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    updateBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#ffffff',
    },
});

