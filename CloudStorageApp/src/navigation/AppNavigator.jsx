import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { TransferProvider } from '../context/TransferContext';
import { versionService } from '../services/versionService';
import AppUpdateModal from '../components/AppUpdateModal';
import TransferBanner from '../components/TransferBanner';

import LoginPage from '../pages/LoginPage/LoginPage';
import RegisterPage from '../pages/RegisterPage/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage/ForgotPasswordPage';
import TrashPage from '../pages/TrashPage/TrashPage';
import DownloadsPage from '../pages/DownloadsPage/DownloadsPage';
import SharedPage from '../pages/SharedPage/SharedPage';
import BottomTabNavigator from './BottomTabNavigator';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    const { isAuthenticated, loading } = useAuth();
    const { themeColors } = useTheme();

    const [updateInfo, setUpdateInfo] = useState(null);
    const [updateModalVisible, setUpdateModalVisible] = useState(false);

    useEffect(() => {
        versionService.checkForUpdate().then((info) => {
            if (info && info.updateAvailable) {
                setUpdateInfo(info);
                setUpdateModalVisible(true);
            }
        }).catch(() => {});
    }, []);

    if (loading) {
        return (
            <View style={{ flex: 1, backgroundColor: themeColors.bg, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={themeColors.primary} />
            </View>
        );
    }

    return (
        <TransferProvider>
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
                            <Stack.Screen name="Shared" component={SharedPage} />
                        </>
                    )}
                </Stack.Navigator>

                {isAuthenticated && <TransferBanner />}

                <AppUpdateModal
                    visible={updateModalVisible}
                    updateInfo={updateInfo}
                    onClose={() => setUpdateModalVisible(false)}
                />
            </NavigationContainer>
        </TransferProvider>
    );
}
