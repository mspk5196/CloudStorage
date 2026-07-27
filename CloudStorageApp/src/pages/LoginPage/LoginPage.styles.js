import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0f1c',
    },
    scrollContent: {
        padding: 24,
        justifyContent: 'center',
        flexGrow: 1,
    },
    headerContainer: {
        alignItems: 'center',
        marginBottom: 32,
    },
    logoBadge: {
        width: 64,
        height: 64,
        borderRadius: 16,
        backgroundColor: '#1e293b',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#334155',
    },
    logoIcon: {
        fontSize: 32,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#f8fafc',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: '#94a3b8',
        textAlign: 'center',
    },
    formCard: {
        backgroundColor: '#111827',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: '#1e293b',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#cbd5e1',
        marginBottom: 8,
        marginTop: 12,
    },
    input: {
        backgroundColor: '#1a2236',
        borderRadius: 10,
        padding: 14,
        color: '#f1f5f9',
        fontSize: 15,
        borderWidth: 1,
        borderColor: '#334155',
    },
    forgotBtn: {
        alignSelf: 'flex-end',
        marginVertical: 12,
    },
    forgotText: {
        color: '#60a5fa',
        fontSize: 13,
    },
    button: {
        backgroundColor: '#3b82f6',
        borderRadius: 10,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 12,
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
        color: '#94a3b8',
        fontSize: 14,
    },
    linkText: {
        color: '#60a5fa',
        fontSize: 14,
        fontWeight: 'bold',
    },
});
