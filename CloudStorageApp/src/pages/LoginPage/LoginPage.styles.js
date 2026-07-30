import { StyleSheet } from 'react-native';

export const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    scrollContent: {
        padding: 24,
        justifyContent: 'center',
        flexGrow: 1,
    },
    headerContainer: {
        alignItems: 'center',
        marginBottom: 28,
    },
    logoBadge: {
        width: 64,
        height: 64,
        borderRadius: 16,
        backgroundColor: colors.card,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.border,
    },
    logoIcon: {
        fontSize: 32,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    formCard: {
        backgroundColor: colors.card,
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: colors.border,
    },
    googleBtn: {
        backgroundColor: colors.accent,
        borderRadius: 10,
        paddingVertical: 13,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: colors.border,
    },
    googleIcon: {
        fontSize: 18,
        marginRight: 10,
    },
    googleBtnText: {
        color: colors.text,
        fontSize: 15,
        fontWeight: 'bold',
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: colors.border,
    },
    dividerText: {
        color: colors.textMuted,
        paddingHorizontal: 12,
        fontSize: 12,
        textTransform: 'uppercase',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textSecondary,
        marginBottom: 8,
        marginTop: 8,
    },
    input: {
        backgroundColor: colors.inputBg,
        borderRadius: 10,
        padding: 14,
        color: colors.text,
        fontSize: 15,
        borderWidth: 1,
        borderColor: colors.inputBorder,
    },
    forgotBtn: {
        alignSelf: 'flex-end',
        marginVertical: 12,
    },
    forgotText: {
        color: colors.primary,
        fontSize: 13,
    },
    button: {
        backgroundColor: colors.primary,
        borderRadius: 10,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 8,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 28,
    },
    footerText: {
        color: colors.textSecondary,
        fontSize: 14,
    },
    linkText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: 'bold',
    },
});
