import { StyleSheet } from 'react-native';

export const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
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
    listContent: {
        padding: 16,
    },
    card: {
        backgroundColor: colors.card,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.border,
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
        backgroundColor: colors.accent,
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
        color: colors.text,
    },
    pathText: {
        fontSize: 12,
        color: colors.textMuted,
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
        borderTopColor: colors.border,
        paddingTop: 10,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    metaLabel: {
        color: colors.textMuted,
        fontSize: 13,
    },
    metaValue: {
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: '500',
    },
    centerContainer: {
        padding: 40,
        alignItems: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 12,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 6,
    },
    emptySubtitle: {
        fontSize: 13,
        color: colors.textMuted,
        textAlign: 'center',
        maxWidth: 240,
        lineHeight: 18,
    },
});
