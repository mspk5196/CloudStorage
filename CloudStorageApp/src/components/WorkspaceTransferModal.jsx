import React, { useState, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { workspaceService } from '../services/workspaceService';

export default function WorkspaceTransferModal({
    visible,
    workspace,
    pendingTransfer,
    onClose,
    onUpdated,
    themeColors,
}) {
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState('email'); // 'email' | 'verify'
    const [toEmail, setToEmail] = useState('');
    const [transferId, setTransferId] = useState(null);
    const [requires2FA, setRequires2FA] = useState(false);
    const [otpCode, setOtpCode] = useState('');
    const [tfaCode, setTfaCode] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (visible) {
            setStep('email');
            setToEmail('');
            setTransferId(null);
            setRequires2FA(false);
            setOtpCode('');
            setTfaCode('');
        }
    }, [visible]);

    if (!visible || !workspace) return null;

    const handleRequestTransfer = async () => {
        const email = toEmail.trim();
        if (!email || !email.includes('@')) {
            Alert.alert('Invalid Email', 'Enter the recipient email address.');
            return;
        }
        setLoading(true);
        try {
            const res = await workspaceService.requestTransfer(workspace.id, email);
            setTransferId(res.transferId);
            setRequires2FA(Boolean(res.requires2FA));
            setStep('verify');
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to initiate transfer');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyTransfer = async () => {
        if (!otpCode.trim()) {
            Alert.alert('Required', 'Enter the email OTP code.');
            return;
        }
        if (requires2FA && !tfaCode.trim()) {
            Alert.alert('Required', 'Enter your 2FA authenticator code.');
            return;
        }
        setLoading(true);
        try {
            await workspaceService.verifyTransfer(workspace.id, transferId, otpCode.trim(), tfaCode.trim());
            Alert.alert(
                'Transfer Invitation Sent',
                `An ownership transfer invitation has been sent to ${toEmail.trim()}. You remain the owner until they accept.`
            );
            if (onUpdated) await onUpdated();
            onClose();
        } catch (e) {
            Alert.alert('Verification Failed', e.message || 'Invalid OTP or 2FA code');
        } finally {
            setLoading(false);
        }
    };

    const handleCancelPending = async () => {
        if (!pendingTransfer?.id) return;
        setLoading(true);
        try {
            await workspaceService.cancelTransfer(workspace.id, pendingTransfer.id);
            Alert.alert('Cancelled', 'Pending ownership transfer has been cancelled.');
            if (onUpdated) await onUpdated();
            onClose();
        } catch (e) {
            Alert.alert('Error', e.message || 'Failed to cancel transfer');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.backdrop}>
                <View style={[s.card, { backgroundColor: themeColors.card, paddingBottom: Math.max(insets.bottom, 16) }]}>
                    <View style={s.header}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Icon name="account-switch-outline" size={22} color="#f59e0b" />
                            <Text style={[s.title, { color: themeColors.text }]}>Transfer Ownership</Text>
                        </View>
                        <TouchableOpacity onPress={onClose}>
                            <Icon name="close" size={22} color={themeColors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    {pendingTransfer ? (
                        <View style={{ marginTop: 12 }}>
                            <View style={[s.pendingBox, { borderColor: '#f59e0b55', backgroundColor: '#f59e0b15' }]}>
                                <Text style={{ color: '#f59e0b', fontWeight: '700', fontSize: 13 }}>
                                    Pending Transfer to {pendingTransfer.to_email}
                                </Text>
                                <Text style={{ color: themeColors.textMuted, fontSize: 12, marginTop: 4 }}>
                                    Waiting for recipient to accept the email invitation.
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={[s.btn, { backgroundColor: '#ef4444', marginTop: 14 }]}
                                onPress={handleCancelPending}
                                disabled={loading}
                            >
                                {loading ? <ActivityIndicator size="small" color="#fff" /> : (
                                    <Text style={{ color: '#fff', fontWeight: '700' }}>Cancel Pending Transfer</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    ) : step === 'email' ? (
                        <View style={{ marginTop: 12 }}>
                            <Text style={{ color: themeColors.textMuted, fontSize: 13, marginBottom: 12 }}>
                                Enter the email address of the new owner for "{workspace.name}". We will send an OTP to your email to confirm.
                            </Text>
                            <TextInput
                                style={[s.input, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.bg }]}
                                value={toEmail}
                                onChangeText={setToEmail}
                                placeholder="new-owner@example.com"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                            <TouchableOpacity
                                style={[s.btn, { backgroundColor: themeColors.primary, marginTop: 14 }]}
                                onPress={handleRequestTransfer}
                                disabled={loading}
                            >
                                {loading ? <ActivityIndicator size="small" color="#fff" /> : (
                                    <Text style={{ color: '#fff', fontWeight: '700' }}>Send Verification OTP</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={{ marginTop: 12 }}>
                            <Text style={{ color: themeColors.textMuted, fontSize: 13, marginBottom: 12 }}>
                                Enter the verification OTP sent to your email{requires2FA ? ' and your 2FA code' : ''}.
                            </Text>
                            <TextInput
                                style={[s.input, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.bg }]}
                                value={otpCode}
                                onChangeText={setOtpCode}
                                placeholder="Email OTP Code"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="number-pad"
                            />
                            {requires2FA && (
                                <TextInput
                                    style={[s.input, { color: themeColors.text, borderColor: themeColors.border, backgroundColor: themeColors.bg, marginTop: 10 }]}
                                    value={tfaCode}
                                    onChangeText={setTfaCode}
                                    placeholder="2FA Authenticator Code"
                                    placeholderTextColor={themeColors.textMuted}
                                    keyboardType="number-pad"
                                />
                            )}
                            <TouchableOpacity
                                style={[s.btn, { backgroundColor: '#f59e0b', marginTop: 14 }]}
                                onPress={handleVerifyTransfer}
                                disabled={loading}
                            >
                                {loading ? <ActivityIndicator size="small" color="#fff" /> : (
                                    <Text style={{ color: '#fff', fontWeight: '700' }}>Verify & Send Invitation</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 20 },
    card: { borderRadius: 18, padding: 18 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 17, fontWeight: '700' },
    input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
    btn: { height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    pendingBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
});
