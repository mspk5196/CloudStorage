import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../theme/colors';

const ThemeContext = createContext(null);
const THEME_KEY = 'app_theme_preference';

export const ThemeProvider = ({ children }) => {
    const systemScheme = useColorScheme(); // 'dark' | 'light' | null
    const [themePreference, setThemePrefState] = useState('system'); // 'system' | 'light' | 'dark'
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStoredTheme();
    }, []);

    const loadStoredTheme = async () => {
        try {
            const savedPref = await AsyncStorage.getItem(THEME_KEY);
            if (savedPref && ['system', 'light', 'dark'].includes(savedPref)) {
                setThemePrefState(savedPref);
            }
        } catch (e) {
            console.error('Failed to load theme preference:', e);
        } finally {
            setLoading(false);
        }
    };

    const setThemePreference = async (pref) => {
        try {
            setThemePrefState(pref);
            await AsyncStorage.setItem(THEME_KEY, pref);
        } catch (e) {
            console.error('Failed to save theme preference:', e);
        }
    };

    const effectiveScheme = themePreference === 'system' ? (systemScheme || 'dark') : themePreference;
    const isDark = effectiveScheme === 'dark';
    const themeColors = isDark ? colors.dark : colors.light;

    return (
        <ThemeContext.Provider
            value={{
                isDark,
                themePreference,
                setThemePreference,
                themeColors,
                systemScheme,
                loading,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return ctx;
};
