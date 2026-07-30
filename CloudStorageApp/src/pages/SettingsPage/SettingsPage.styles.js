import { StyleSheet } from 'react-native';

export const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    scrollContent: {
        paddingBottom: 32,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 56,
        paddingBottom: 16,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
    },
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        margin: 16,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
    },
    avatarBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    avatarText: {
        fontSize: 24,
        color: colors.primaryLight,
        fontWeight: 'bold',
    },
    profileDetails: {
        flex: 1,
    },
    userName: {
        fontSize: 17,
        fontWeight: 'bold',
        color: colors.text,
    },
    userEmail: {
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 2,
    },
    serviceTag: {
        fontSize: 11,
        color: '#10b981',
        fontWeight: '600',
        marginTop: 4,
    },
    section: {
        marginTop: 8,
        paddingHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textMuted,
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    card: {
        backgroundColor: colors.card,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.border,
    },
    themeSelectorRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    themeChip: {
        flex: 1,
        paddingVertical: 10,
        marginHorizontal: 3,
        borderRadius: 10,
        backgroundColor: colors.accent,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
    },
    activeThemeChip: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    themeChipText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    activeThemeChipText: {
        color: '#ffffff',
        fontWeight: 'bold',
    },
    quotaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    quotaText: {
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: '600',
    },
    quotaPercent: {
        color: colors.primaryLight,
        fontSize: 13,
        fontWeight: 'bold',
    },
    progressBg: {
        height: 8,
        backgroundColor: colors.accent,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.primary,
        borderRadius: 4,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    menuText: {
        fontSize: 15,
        color: colors.text,
    },
    menuValue: {
        fontSize: 13,
        color: colors.textMuted,
    },
    menuArrow: {
        fontSize: 18,
        color: colors.textMuted,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
    },
    logoutBtn: {
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
        marginHorizontal: 16,
        marginTop: 8,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    logoutBtnText: {
        color: '#ef4444',
        fontSize: 15,
        fontWeight: 'bold',
    },
    versionText: {
        textAlign: 'center',
        color: colors.textMuted,
        fontSize: 12,
        marginTop: 20,
    },
});
