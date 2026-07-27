import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0f1c',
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
    listContent: {
        padding: 16,
    },
    card: {
        backgroundColor: '#111827',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#1e293b',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    iconBadge: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#1a2236',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    badgeText: {
        fontSize: 20,
    },
    headerInfo: {
        flex: 1,
    },
    deviceName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#f1f5f9',
    },
    pathText: {
        fontSize: 12,
        color: '#64748b',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    onlineBadge: {
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
    },
    offlineBadge: {
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
    },
    onlineText: {
        color: '#10b981',
        fontWeight: 'bold',
        fontSize: 11,
    },
    offlineText: {
        color: '#ef4444',
        fontWeight: 'bold',
        fontSize: 11,
    },
    cardBody: {
        borderTopWidth: 1,
        borderTopColor: '#1e293b',
        paddingTop: 10,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    metaLabel: {
        color: '#64748b',
        fontSize: 13,
    },
    metaValue: {
        color: '#cbd5e1',
        fontSize: 13,
        fontWeight: '500',
    },
    centerContainer: {
        padding: 40,
        alignItems: 'center',
    },
});
