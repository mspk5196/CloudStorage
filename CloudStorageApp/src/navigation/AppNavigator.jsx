import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import LoginPage from '../pages/LoginPage/LoginPage';
import RegisterPage from '../pages/RegisterPage/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage/ForgotPasswordPage';
import TrashPage from '../pages/TrashPage/TrashPage';
import DownloadsPage from '../pages/DownloadsPage/DownloadsPage';
import BottomTabNavigator from './BottomTabNavigator';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    const { isAuthenticated, loading } = useAuth();
    const { themeColors } = useTheme();

    if (loading) {
        return (
            <View style={{ flex: 1, backgroundColor: themeColors.bg, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={themeColors.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {!isAuthenticated ? (
                    <>
                        <Stack.Screen name="Login" component={LoginPage} />
                        <Stack.Screen name="Register" component={RegisterPage} />
                        <Stack.Screen name="ForgotPassword" component={ForgotPasswordPage} />
                    </>
                ) : (
                    <>
                        <Stack.Screen name="MainApp" component={BottomTabNavigator} />
                        <Stack.Screen name="Trash" component={TrashPage} />
                        <Stack.Screen name="Downloads" component={DownloadsPage} />
                    </>
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
