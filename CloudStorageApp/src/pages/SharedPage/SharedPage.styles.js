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
    icon: {
        fontSize: 24,
        marginRight: 12,
    },
    headerDetails: {
        flex: 1,
    },
    fileName: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#f1f5f9',
    },
    linkText: {
        fontSize: 12,
        color: '#60a5fa',
        marginTop: 2,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#1e293b',
        paddingTop: 10,
    },
    metaText: {
        color: '#64748b',
        fontSize: 12,
    },
    copyBtn: {
        backgroundColor: '#1e293b',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
    },
    copyBtnText: {
        color: '#60a5fa',
        fontSize: 12,
        fontWeight: '600',
    },
    centerContainer: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: '#64748b',
    },
});
