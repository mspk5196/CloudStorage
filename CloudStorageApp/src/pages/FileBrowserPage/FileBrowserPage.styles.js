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
    searchBar: {
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    searchInput: {
        backgroundColor: '#111827',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        color: '#f1f5f9',
        fontSize: 14,
        borderWidth: 1,
        borderColor: '#1e293b',
    },
    breadcrumb: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    breadcrumbText: {
        color: '#60a5fa',
        fontSize: 13,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 24,
    },
    fileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#111827',
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#1e293b',
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#1a2236',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    fileIcon: {
        fontSize: 20,
    },
    fileDetails: {
        flex: 1,
    },
    fileName: {
        fontSize: 15,
        fontWeight: '600',
        color: '#f1f5f9',
        marginBottom: 2,
    },
    fileMeta: {
        fontSize: 12,
        color: '#64748b',
    },
    arrowIcon: {
        fontSize: 20,
        color: '#475569',
        marginLeft: 8,
    },
    centerContainer: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        color: '#64748b',
        fontSize: 14,
    },
});
