import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

import FileBrowserPage from '../pages/FileBrowserPage/FileBrowserPage';
import WorkspacePage from '../pages/WorkspacePage/WorkspacePage';
import DevicesPage from '../pages/DevicesPage/DevicesPage';
import SharedPage from '../pages/SharedPage/SharedPage';
import SettingsPage from '../pages/SettingsPage/SettingsPage';

const Tab = createBottomTabNavigator();

export default function BottomTabNavigator() {
    const insets = useSafeAreaInsets();
    const { themeColors } = useTheme();

    const bottomPadding = Math.max(insets.bottom, 8);
    const tabHeight = 56 + bottomPadding;

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: themeColors.tabBg,
                    borderTopColor: themeColors.tabBorder,
                    height: tabHeight,
                    paddingBottom: bottomPadding,
                    paddingTop: 6,
                    elevation: 8,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                },
                tabBarActiveTintColor: themeColors.primary,
                tabBarInactiveTintColor: themeColors.textMuted,
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                },
            }}
        >
            <Tab.Screen
                name="FilesTab"
                component={FileBrowserPage}
                options={{
                    title: 'Files',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 19 }}>📁</Text>,
                }}
            />
            <Tab.Screen
                name="WorkspacesTab"
                component={WorkspacePage}
                options={{
                    title: 'Workspaces',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 19 }}>🏢</Text>,
                }}
            />
            <Tab.Screen
                name="DevicesTab"
                component={DevicesPage}
                options={{
                    title: 'Devices',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 19 }}>💻</Text>,
                }}
            />
            <Tab.Screen
                name="SharedTab"
                component={SharedPage}
                options={{
                    title: 'Shared',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 19 }}>🔗</Text>,
                }}
            />
            <Tab.Screen
                name="SettingsTab"
                component={SettingsPage}
                options={{
                    title: 'Settings',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 19 }}>⚙️</Text>,
                }}
            />
        </Tab.Navigator>
    );
}
