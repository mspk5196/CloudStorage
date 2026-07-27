import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0f1c',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
    addBtn: {
        backgroundColor: '#3b82f6',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    addBtnText: {
        color: '#ffffff',
        fontWeight: '600',
        fontSize: 13,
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
        marginBottom: 8,
    },
    iconBadge: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: '#1a2236',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    badgeText: {
        fontSize: 18,
    },
    headerTitleBox: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#f1f5f9',
    },
    roleTag: {
        backgroundColor: '#1e293b',
        color: '#60a5fa',
        fontSize: 11,
        fontWeight: '600',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    description: {
        color: '#94a3b8',
        fontSize: 13,
        marginBottom: 12,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        borderTopColor: '#1e293b',
        paddingTop: 10,
    },
    footerText: {
        color: '#64748b',
        fontSize: 12,
    },
    actionText: {
        color: '#60a5fa',
        fontSize: 12,
        fontWeight: 'bold',
    },
    centerContainer: {
        padding: 40,
        alignItems: 'center',
    },
});
