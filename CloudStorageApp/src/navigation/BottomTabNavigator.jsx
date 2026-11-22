import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    StyleSheet,
    DeviceEventEmitter,
    Platform,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../context/ThemeContext';

import FileBrowserPage from '../pages/FileBrowserPage/FileBrowserPage';
import WorkspacePage from '../pages/WorkspacePage/WorkspacePage';
import DevicesPage from '../pages/DevicesPage/DevicesPage';
import SettingsPage from '../pages/SettingsPage/SettingsPage';

const Tab = createBottomTabNavigator();

// Empty component for the center add tab
function DummyComponent() {
    return null;
}

export default function BottomTabNavigator({ navigation }) {
    const insets = useSafeAreaInsets();
    const { themeColors } = useTheme();
    const [sheetVisible, setSheetVisible] = useState(false);

    const bottomPadding = Math.max(insets.bottom, 10);
    const tabHeight = 56 + bottomPadding;

    const handleSelectAction = (actionType) => {
        setSheetVisible(false);
        try {
            navigation.navigate('MainApp', { screen: 'FilesTab' });
        } catch (_) {
            navigation.navigate('FilesTab');
        }
        setTimeout(() => {
            if (actionType === 'folder') {
                DeviceEventEmitter.emit('TRIGGER_CREATE_FOLDER');
            } else if (actionType === 'upload') {
                DeviceEventEmitter.emit('TRIGGER_UPLOAD_FILE');
            }
        }, 200);
    };

    return (
        <>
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
                        elevation: 12,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: -3 },
                        shadowOpacity: 0.14,
                        shadowRadius: 5,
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
                        tabBarIcon: ({ color }) => <Icon name="folder-multiple-outline" size={22} color={color} />,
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

                {/* ── Center Elevated Plus Button ── */}
                <Tab.Screen
                    name="CenterAddAction"
                    component={DummyComponent}
                    options={{
                        title: '',
                        tabBarButton: () => (
                            <View style={styles.centerButtonContainer}>
                                <TouchableOpacity
                                    style={[
                                        styles.centerButton,
                                        {
                                            backgroundColor: themeColors.primary,
                                            shadowColor: themeColors.primary,
                                        },
                                    ]}
                                    onPress={() => setSheetVisible(true)}
                                    activeOpacity={0.85}
                                >
                                    <Icon name="plus" size={30} color="#ffffff" />
                                </TouchableOpacity>
                            </View>
                        ),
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
                    name="SettingsTab"
                    component={SettingsPage}
                    options={{
                        title: 'Settings',
                        tabBarIcon: ({ color }) => <Icon name="cog-outline" size={22} color={color} />,
                    }}
                />
            </Tab.Navigator>

            {/* ── Center Plus Action Sheet ── */}
            <Modal
                visible={sheetVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setSheetVisible(false)}
            >
                <TouchableOpacity
                    style={styles.sheetOverlay}
                    activeOpacity={1}
                    onPress={() => setSheetVisible(false)}
                >
                    <View
                        style={[
                            styles.sheetCard,
                            {
                                backgroundColor: themeColors.card,
                                borderColor: themeColors.border,
                                paddingBottom: Math.max(insets.bottom + 16, 24),
                            },
                        ]}
                    >
                        {/* Drag Handle */}
                        <View style={[styles.dragHandle, { backgroundColor: themeColors.border }]} />

                        {/* Title Row */}
                        <View style={styles.sheetHeader}>
                            <Text style={[styles.sheetTitle, { color: themeColors.text }]}>Add to MyStor</Text>
                            <TouchableOpacity
                                onPress={() => setSheetVisible(false)}
                                style={styles.closeBtn}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Icon name="close" size={20} color={themeColors.textMuted} />
                            </TouchableOpacity>
                        </View>

                        {/* Options */}
                        <View style={styles.optionsList}>
                            <TouchableOpacity
                                style={[styles.optionRow, { borderColor: themeColors.border }]}
                                onPress={() => handleSelectAction('upload')}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.optionIconBox, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                                    <Icon name="file-upload-outline" size={24} color="#3b82f6" />
                                </View>
                                <View style={styles.optionTextCol}>
                                    <Text style={[styles.optionLabel, { color: themeColors.text }]}>Upload Files</Text>
                                    <Text style={[styles.optionSub, { color: themeColors.textMuted }]}>
                                        Select and upload documents, media, or archives
                                    </Text>
                                </View>
                                <Icon name="chevron-right" size={20} color={themeColors.textMuted} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.optionRow, { borderColor: themeColors.border }]}
                                onPress={() => handleSelectAction('folder')}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.optionIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                                    <Icon name="folder-plus-outline" size={24} color="#f59e0b" />
                                </View>
                                <View style={styles.optionTextCol}>
                                    <Text style={[styles.optionLabel, { color: themeColors.text }]}>New Folder</Text>
                                    <Text style={[styles.optionSub, { color: themeColors.textMuted }]}>
                                        Create a folder in the current directory
                                    </Text>
                                </View>
                                <Icon name="chevron-right" size={20} color={themeColors.textMuted} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    centerButtonContainer: {
        top: -18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    centerButton: {
        width: 54,
        height: 54,
        borderRadius: 27,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        borderWidth: 3,
        borderColor: '#ffffff',
    },
    sheetOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    sheetCard: {
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        paddingHorizontal: 20,
        paddingTop: 12,
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    dragHandle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        alignSelf: 'center',
        marginBottom: 14,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18,
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    closeBtn: {
        padding: 4,
    },
    optionsList: {
        gap: 12,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        backgroundColor: 'rgba(0,0,0,0.02)',
    },
    optionIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    optionTextCol: {
        flex: 1,
    },
    optionLabel: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 2,
    },
    optionSub: {
        fontSize: 12,
        lineHeight: 16,
    },
});
