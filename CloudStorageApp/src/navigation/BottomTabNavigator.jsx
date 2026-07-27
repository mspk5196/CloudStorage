import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';

import FileBrowserPage from '../pages/FileBrowserPage/FileBrowserPage';
import WorkspacePage from '../pages/WorkspacePage/WorkspacePage';
import DevicesPage from '../pages/DevicesPage/DevicesPage';
import SharedPage from '../pages/SharedPage/SharedPage';
import SettingsPage from '../pages/SettingsPage/SettingsPage';

const Tab = createBottomTabNavigator();

export default function BottomTabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: '#111827',
                    borderTopColor: '#1e293b',
                    height: 64,
                    paddingBottom: 8,
                    paddingTop: 8,
                },
                tabBarActiveTintColor: '#3b82f6',
                tabBarInactiveTintColor: '#64748b',
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '600',
                },
            }}
        >
            <Tab.Screen
                name="FilesTab"
                component={FileBrowserPage}
                options={{
                    title: 'Files',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>📁</Text>,
                }}
            />
            <Tab.Screen
                name="WorkspacesTab"
                component={WorkspacePage}
                options={{
                    title: 'Workspaces',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>🏢</Text>,
                }}
            />
            <Tab.Screen
                name="DevicesTab"
                component={DevicesPage}
                options={{
                    title: 'Devices',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>💻</Text>,
                }}
            />
            <Tab.Screen
                name="SharedTab"
                component={SharedPage}
                options={{
                    title: 'Shared',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>🔗</Text>,
                }}
            />
            <Tab.Screen
                name="SettingsTab"
                component={SettingsPage}
                options={{
                    title: 'Settings',
                    tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>⚙️</Text>,
                }}
            />
        </Tab.Navigator>
    );
}
