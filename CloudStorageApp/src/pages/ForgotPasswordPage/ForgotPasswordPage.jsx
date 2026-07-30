import React, { useState } from 'react';
import {
    Text,
    View,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { authService } from '../../services/authService';
import { useTheme } from '../../context/ThemeContext';
import { getStyles } from './ForgotPasswordPage.styles';

export default function ForgotPasswordPage({ navigation }) {
    const [email, setEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const { themeColors } = useTheme();
    const styles = getStyles(themeColors);

    const handleReset = async () => {
        if (!email) {
            Alert.alert('Error', 'Please enter your email address.');
            return;
        }

        try {
            setSubmitting(true);
            await authService.forgotPassword(email.trim());
            Alert.alert(
                'Check Your Email',
                'If an account exists with this email, a password reset link has been sent.',
                [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
            );
        } catch (error) {
            Alert.alert('Request Failed', error.message || 'Could not send reset email.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerContainer}>
                <Text style={styles.title}>Reset Password</Text>
                <Text style={styles.subtitle}>Enter your email to receive a password reset link</Text>
            </View>

            <View style={styles.formCard}>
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

                <TouchableOpacity
                    style={[styles.button, submitting && styles.buttonDisabled]}
                    onPress={handleReset}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Send Reset Link</Text>
                    )}
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.backBtn}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backText}>← Back to Login</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
