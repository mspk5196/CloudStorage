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
    Linking,
    Image,
} from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { HOST_IP } from '../../utils/env';
import { getStyles } from './LoginPage.styles';

export default function LoginPage({ navigation }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [googleSubmitting, setGoogleSubmitting] = useState(false);

    const { login, googleLogin } = useAuth();
    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const GOOGLE_CLIENT_ID = '988458222119-2hoh20jdck2jqaos0s5o4kjvccqfqqnf.apps.googleusercontent.com';

    useEffect(() => {
        try {
            GoogleSignin.configure({
                webClientId: GOOGLE_CLIENT_ID,
                offlineAccess: true,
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
            await login(email.trim(), password);
        } catch (error) {
            Alert.alert('Login Failed', error.message || 'Invalid credentials');
        } finally {
            setSubmitting(false);
        }
    };

    const launchBrowserOAuth = async () => {
        const redirectUri = `http://${HOST_IP}:3001/api/auth/google-callback`;
        const oauthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid%20email%20profile&prompt=select_account`;
        await Linking.openURL(oauthUrl);
    };

    const handleGoogleLogin = async () => {
        try {
            setGoogleSubmitting(true);
            await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
            // Clear any cached session so Google forces account selection dialog
            await GoogleSignin.signOut().catch(() => {});
            const response = await GoogleSignin.signIn();
            const idToken = response.data?.idToken || response.idToken;

            if (!idToken) {
                throw new Error('Could not retrieve Google ID Token.');
            }

            await googleLogin(idToken);
        } catch (error) {
            console.log('Google Sign-In Error Code:', error.code, error.message);

            if (error.code === statusCodes.SIGN_IN_CANCELLED) {
                console.log('User cancelled Google Sign-In');
            } else if (
                error.code === statusCodes.DEVELOPER_ERROR ||
                error.code === '10' ||
                String(error.message).includes('DEVELOPER_ERROR') ||
                String(error.message).includes('10')
            ) {
                console.log('DEVELOPER_ERROR detected (SHA-1 missing in Google Cloud Console). Falling back to browser OAuth...');
                try {
                    await launchBrowserOAuth();
                } catch (browserErr) {
                    Alert.alert(
                        'Developer Setup Required',
                        'Google Play Services returned DEVELOPER_ERROR.\n\nTo enable native Google login, register this app SHA-1 fingerprint in Google Cloud Console:\n\n5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25'
                    );
                }
            } else {
                // Fallback to browser OAuth on any unhandled error
                try {
                    await launchBrowserOAuth();
                } catch (e) {
                    Alert.alert('Google Auth Failed', error.message || 'Could not sign in with Google');
                }
            }
        } finally {
            setGoogleSubmitting(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView contentContainerStyle={styles.scrollContent}>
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
                    <TouchableOpacity
                        style={styles.googleBtn}
                        onPress={handleGoogleLogin}
                        disabled={googleSubmitting}
                    >
                        {googleSubmitting ? (
                            <ActivityIndicator color={themeColors.text} />
                        ) : (
                            <>
                                <Text style={styles.googleIcon}>🌐</Text>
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
                    <TextInput
                        style={styles.input}
                        placeholder="you@example.com"
                        placeholderTextColor={themeColors.textMuted}
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <Text style={styles.label}>Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="••••••••"
                        placeholderTextColor={themeColors.textMuted}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />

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

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Don't have an account? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                        <Text style={styles.linkText}>Create Account</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
