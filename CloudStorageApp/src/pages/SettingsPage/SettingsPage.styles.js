import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0f1c',
    },
    scrollContent: {
        paddingBottom: 32,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 56,
        paddingBottom: 16,
        backgroundColor: '#111827',
        borderBottomWidth: 1,
        borderBottomColor: '#1e293b',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#f8fafc',
    },
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#111827',
        margin: 16,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#1e293b',
    },
    avatarBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: '#1e293b',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    avatarText: {
        fontSize: 24,
        color: '#60a5fa',
        fontWeight: 'bold',
    },
    profileDetails: {
        flex: 1,
    },
    userName: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#f1f5f9',
    },
    userEmail: {
        fontSize: 13,
        color: '#94a3b8',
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
        color: '#64748b',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    card: {
        backgroundColor: '#111827',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1e293b',
    },
    quotaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    quotaText: {
        color: '#cbd5e1',
        fontSize: 13,
        fontWeight: '600',
    },
    quotaPercent: {
        color: '#60a5fa',
        fontSize: 13,
        fontWeight: 'bold',
    },
    progressBg: {
        height: 8,
        backgroundColor: '#1e293b',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#3b82f6',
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
        color: '#f1f5f9',
    },
    menuValue: {
        fontSize: 13,
        color: '#64748b',
    },
    menuArrow: {
        fontSize: 18,
        color: '#475569',
    },
    divider: {
        height: 1,
        backgroundColor: '#1e293b',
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
        color: '#475569',
        fontSize: 12,
        marginTop: 20,
    },
});
