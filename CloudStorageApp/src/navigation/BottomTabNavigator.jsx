import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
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

    const bottomPadding = Math.max(insets.bottom, 10);
    const tabHeight = 54 + bottomPadding;

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: themeColors.tabBg,
                    borderTopColor: themeColors.tabBorder,
                    borderTopWidth: 1,
                    height: tabHeight,
                    paddingBottom: bottomPadding,
                    paddingTop: 6,
                    elevation: 10,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 4,
                },
                tabBarActiveTintColor: themeColors.primary,
                tabBarInactiveTintColor: themeColors.textMuted,
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                    marginTop: 2,
                },
            }}
        >
            <Tab.Screen
                name="FilesTab"
                component={FileBrowserPage}
                options={{
                    title: 'Files',
                    tabBarIcon: ({ color }) => <Icon name="folder-multiple" size={22} color={color} />,
                }}
            />
            <Tab.Screen
                name="WorkspacesTab"
                component={WorkspacePage}
                options={{
                    title: 'Workspaces',
                    tabBarIcon: ({ color }) => <Icon name="domain" size={22} color={color} />,
                }}
            />
            <Tab.Screen
                name="DevicesTab"
                component={DevicesPage}
                options={{
                    title: 'Devices',
                    tabBarIcon: ({ color }) => <Icon name="laptop" size={22} color={color} />,
                }}
            />
            <Tab.Screen
                name="SharedTab"
                component={SharedPage}
                options={{
                    title: 'Shared',
                    tabBarIcon: ({ color }) => <Icon name="share-variant" size={22} color={color} />,
                }}
            />
            <Tab.Screen
                name="SettingsTab"
                component={SettingsPage}
                options={{
                    title: 'Settings',
                    tabBarIcon: ({ color }) => <Icon name="cog-outline" size={22} color={color} />,
                }}
            />
        </Tab.Navigator>
    );
}
