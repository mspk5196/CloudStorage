import React, { useState, useEffect } from 'react';
import {
    Text,
    View,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Image,
    Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { HOST_IP, API_URL } from '../../utils/env';
import { authService } from '../../services/authService';
import { APP_VERSION } from '../../utils/version';
import { versionService } from '../../services/versionService';
import { getStyles } from './LoginPage.styles';

export default function LoginPage({ navigation }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [googleSubmitting, setGoogleSubmitting] = useState(false);

    // MFA States
    const [mfaStep, setMfaStep] = useState(null); // null | 'challenge' | 'onboarding' | 'backup_codes'
    const [mfaToken, setMfaToken] = useState('');
    const [mfaCode, setMfaCode] = useState('');
    const [mfaQrCode, setMfaQrCode] = useState('');
    const [mfaSecret, setMfaSecret] = useState('');
    const [backupCodes, setBackupCodes] = useState([]);
    const [pendingSession, setPendingSession] = useState(null);
    const [mfaLoading, setMfaLoading] = useState(false);
    const [installedVersion, setInstalledVersion] = useState(APP_VERSION);

    const { login, googleLogin, setSession } = useAuth();
    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const GOOGLE_CLIENT_ID = '988458222119-2hoh20jdck2jqaos0s5o4kjvccqfqqnf.apps.googleusercontent.com';

    useEffect(() => {
        versionService.getInstalledVersion()
            .then((info) => {
                if (info?.versionName) setInstalledVersion(info.versionName);
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        try {
            GoogleSignin.configure({
                webClientId: GOOGLE_CLIENT_ID,
                offlineAccess: false,
                scopes: ['email', 'profile'],
            });
        } catch (e) {
            console.log('GoogleSignin configure error:', e);
        }
    }, []);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Validation Error', 'Please enter email and password.');
            return;
        }

        try {
            setSubmitting(true);
            const result = await login(email.trim(), password);

            if (result.mfaRequired) {
                setMfaToken(result.mfaToken);
                setMfaStep('challenge');
                setMfaCode('');
                return;
            }

            if (result.mfaSetupRequired) {
                setMfaToken(result.mfaToken);
                try {
                    const obData = await authService.setupMFAOnboarding(result.mfaToken);
                    setMfaQrCode(obData.qr_code);
                    setMfaSecret(obData.secret);
                    setMfaStep('onboarding');
                    setMfaCode('');
                } catch (obErr) {
                    Alert.alert('MFA Setup Failed', obErr.message || 'Could not initiate MFA setup');
                }
                return;
            }
        } catch (error) {
            Alert.alert('Login Failed', error.message || 'Invalid credentials');
        } finally {
            setSubmitting(false);
        }
    };

    const handleGoogleLogin = async () => {
        try {
            setGoogleSubmitting(true);
            await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
            // Clear any cached session so Google forces account selection dialog
            await GoogleSignin.signOut().catch(() => {});
            const response = await GoogleSignin.signIn();

            if (!response || response.type === 'cancelled') {
                return;
            }

            let idToken = response.data?.idToken || response.idToken;
            let accessToken = response.data?.accessToken || response.accessToken;

            if (!idToken) {
                try {
                    const tokens = await GoogleSignin.getTokens();
                    if (tokens?.idToken) idToken = tokens.idToken;
                    if (!accessToken && tokens?.accessToken) accessToken = tokens.accessToken;
                } catch (tokErr) {
                    console.log('GoogleSignin getTokens error:', tokErr);
                }
            }

            if (!idToken && !accessToken) {
                throw new Error('Could not retrieve Google credentials.');
            }

            const result = await googleLogin(idToken, accessToken);

            if (result.mfaRequired) {
                setMfaToken(result.mfaToken);
                setMfaStep('challenge');
                setMfaCode('');
                return;
            }

            if (result.mfaSetupRequired) {
                setMfaToken(result.mfaToken);
                try {
                    const obData = await authService.setupMFAOnboarding(result.mfaToken);
                    setMfaQrCode(obData.qr_code);
                    setMfaSecret(obData.secret);
                    setMfaStep('onboarding');
                    setMfaCode('');
                } catch (obErr) {
                    Alert.alert('MFA Setup Failed', obErr.message || 'Could not initiate MFA setup');
                }
                return;
            }
        } catch (error) {
            console.log('Google Sign-In Error:', error.code, error.message);

            if (
                error.code === statusCodes.SIGN_IN_CANCELLED ||
                error.code === '12501' ||
                String(error.message).includes('12501') ||
                String(error.message).toLowerCase().includes('cancel')
            ) {
                // User cancelled or dismissed account picker - exit silently
                return;
            }

            Alert.alert('Google Sign-In Failed', error.message || 'Could not sign in with Google');
        } finally {
            setGoogleSubmitting(false);
        }
    };

    const handleVerifyMFA = async () => {
        if (!mfaCode.trim()) {
            Alert.alert('Validation Error', 'Please enter your authentication code.');
            return;
        }
        try {
            setMfaLoading(true);
            const res = await authService.verifyMFA(mfaToken, mfaCode);
            setSession(res.token, res.user);
        } catch (err) {
            Alert.alert('Verification Failed', err.message || 'Incorrect code');
        } finally {
            setMfaLoading(false);
        }
    };

    const handleConfirmOnboarding = async () => {
        if (!mfaCode.trim()) {
            Alert.alert('Validation Error', 'Please enter the code from your authenticator app.');
            return;
        }
        try {
            setMfaLoading(true);
            const res = await authService.confirmMFAOnboarding(mfaToken, mfaCode);
            if (res.backupCodes && res.backupCodes.length > 0) {
                setBackupCodes(res.backupCodes);
                setPendingSession(res);
                setMfaStep('backup_codes');
            } else {
                setSession(res.token, res.user);
            }
        } catch (err) {
            Alert.alert('Activation Failed', err.message || 'Could not verify code');
        } finally {
            setMfaLoading(false);
        }
    };

    const handleFinishBackupCodes = () => {
        if (pendingSession) {
            setSession(pendingSession.token, pendingSession.user);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                <View style={styles.headerContainer}>
                    <Image
                        source={require('../../assets/logo.png')}
                        style={{ width: 72, height: 72, borderRadius: 18, marginBottom: 14 }}
                        resizeMode="contain"
                    />
                    <Text style={styles.title}>MyStor</Text>
                    <Text style={styles.subtitle}>Sign in to access your files & workspaces</Text>
                </View>

                <View style={styles.formCard}>
                    {mfaStep === 'challenge' && (
                        <View>
                            <View style={styles.mfaHeader}>
                                <Text style={styles.mfaTitle}>Two-Factor Authentication</Text>
                                <Text style={styles.mfaSubtitle}>
                                    Enter the 6-digit code from your authenticator app, or an 8-character recovery backup code.
                                </Text>
                            </View>

                            <Text style={styles.label}>Authentication Code</Text>
                            <TextInput
                                style={[styles.input, { textAlign: 'center', letterSpacing: 2, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: 17 }]}
                                placeholder="123456 or recovery code"
                                placeholderTextColor={themeColors.textMuted}
                                value={mfaCode}
                                onChangeText={setMfaCode}
                                autoCapitalize="none"
                                autoFocus
                            />

                            <TouchableOpacity
                                style={[styles.button, mfaLoading && styles.buttonDisabled]}
                                onPress={handleVerifyMFA}
                                disabled={mfaLoading}
                            >
                                {mfaLoading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.buttonText}>Verify & Continue</Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setMfaStep(null)}
                                disabled={mfaLoading}
                            >
                                <Text style={styles.cancelBtnText}>Cancel & Back to Login</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {mfaStep === 'onboarding' && (
                        <View>
                            <View style={styles.mfaHeader}>
                                <Text style={styles.mfaTitle}>Setup Two-Factor Authentication</Text>
                                <Text style={styles.mfaSubtitle}>
                                    This app requires 2FA. Scan the QR code with Google Authenticator, Authy, or Microsoft Authenticator:
                                </Text>
                            </View>

                            {mfaQrCode ? (
                                <View style={styles.qrContainer}>
                                    <Image
                                        source={{ uri: mfaQrCode }}
                                        style={styles.qrImage}
                                        resizeMode="contain"
                                    />
                                </View>
                            ) : null}

                            {mfaSecret ? (
                                <View style={{ alignItems: 'center', marginVertical: 4 }}>
                                    <Text style={{ fontSize: 12, color: themeColors.textSecondary, marginBottom: 4 }}>
                                        Secret key (tap & hold to copy):
                                    </Text>
                                    <View style={styles.secretBox}>
                                        <Text selectable={true} style={styles.secretText}>
                                            {mfaSecret}
                                        </Text>
                                    </View>
                                </View>
                            ) : null}

                            <Text style={styles.label}>Enter 6-digit Code to Activate</Text>
                            <TextInput
                                style={[styles.input, { textAlign: 'center', letterSpacing: 4, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: 18 }]}
                                placeholder="123456"
                                placeholderTextColor={themeColors.textMuted}
                                keyboardType="number-pad"
                                maxLength={8}
                                value={mfaCode}
                                onChangeText={setMfaCode}
                                autoFocus
                            />

                            <TouchableOpacity
                                style={[styles.button, mfaLoading && styles.buttonDisabled]}
                                onPress={handleConfirmOnboarding}
                                disabled={mfaLoading}
                            >
                                {mfaLoading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.buttonText}>Activate & Sign In</Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setMfaStep(null)}
                                disabled={mfaLoading}
                            >
                                <Text style={styles.cancelBtnText}>Cancel & Back to Login</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {mfaStep === 'backup_codes' && (
                        <View>
                            <View style={styles.mfaHeader}>
                                <Text style={styles.mfaTitle}>Save Recovery Codes</Text>
                                <Text style={styles.mfaSubtitle}>
                                    These codes can be used to log in if you ever lose your authenticator device. Tap and save these safely:
                                </Text>
                            </View>

                            <View style={styles.backupGrid}>
                                {backupCodes.map((code, idx) => (
                                    <View key={idx} style={styles.backupItem}>
                                        <Text selectable={true} style={styles.backupText}>
                                            {code}
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            <TouchableOpacity
                                style={styles.button}
                                onPress={handleFinishBackupCodes}
                            >
                                <Text style={styles.buttonText}>I Have Saved My Codes → Proceed</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {!mfaStep && (
                        <View>
                            <TouchableOpacity
                                style={styles.googleBtn}
                                onPress={handleGoogleLogin}
                                disabled={googleSubmitting}
                            >
                                {googleSubmitting ? (
                                    <ActivityIndicator color={themeColors.text} />
                                ) : (
                                    <>
                                        <Icon name="google" size={18} color={themeColors.text} style={{ marginRight: 8 }} />
                                        <Text style={styles.googleBtnText}>Sign in with Google</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <View style={styles.dividerRow}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>or email</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            <Text style={styles.label}>Email Address</Text>
                            <View style={styles.inputContainer}>
                                <Icon name="email-outline" size={20} color={themeColors.textMuted} />
                                <TextInput
                                    style={styles.inputWithIcon}
                                    placeholder="you@example.com"
                                    placeholderTextColor={themeColors.textMuted}
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                            </View>

                            <Text style={styles.label}>Password</Text>
                            <View style={styles.inputContainer}>
                                <Icon name="lock-outline" size={20} color={themeColors.textMuted} />
                                <TextInput
                                    style={styles.inputWithIcon}
                                    placeholder="••••••••"
                                    placeholderTextColor={themeColors.textMuted}
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry={!showPassword}
                                />
                                <TouchableOpacity
                                    style={styles.eyeBtn}
                                    onPress={() => setShowPassword(!showPassword)}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                    <Icon
                                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                        size={20}
                                        color={themeColors.textMuted}
                                    />
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                                style={styles.forgotBtn}
                                onPress={() => navigation.navigate('ForgotPassword')}
                            >
                                <Text style={styles.forgotText}>Forgot password?</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.button, submitting && styles.buttonDisabled]}
                                onPress={handleLogin}
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.buttonText}>Sign In</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Don't have an account? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                        <Text style={styles.linkText}>Create Account</Text>
                    </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, marginBottom: 8 }}>
                    <TouchableOpacity onPress={() => Linking.openURL('https://mspkapps.in')} activeOpacity={0.7}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: themeColors.primaryLight || themeColors.primary, textDecorationLine: 'underline' }}>
                            MSPK Apps
                        </Text>
                    </TouchableOpacity>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: themeColors.textMuted }}>
                        {' · '}v{installedVersion}
                    </Text>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    </SafeAreaView>
    );
}
