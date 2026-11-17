import { StyleSheet } from 'react-native';

export const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    header: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    topHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    titleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
    },
    actionButtonsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    addBtn: {
        backgroundColor: colors.primary,
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
    },
    addBtnText: {
        color: '#ffffff',
        fontWeight: '600',
        fontSize: 12,
    },
    uploadBtn: {
        backgroundColor: colors.accent,
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'row',
        alignItems: 'center',
    },
    uploadBtnText: {
        color: colors.text,
        fontWeight: '600',
        fontSize: 12,
    },
    selectToggleBtn: {
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        flexDirection: 'row',
        alignItems: 'center',
    },
    selectToggleBtnActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    selectToggleBtnText: {
        color: colors.primaryLight,
        fontWeight: '600',
        fontSize: 12,
    },
    selectToggleBtnTextActive: {
        color: '#ffffff',
    },
    workspacePickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    workspacePill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.accent,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
    },
    workspacePillText: {
        color: colors.primaryLight,
        fontWeight: 'bold',
        fontSize: 13,
        marginRight: 6,
    },

    // ── Offline Warning Banner ──
    offlineBanner: {
        marginHorizontal: 16,
        marginTop: 10,
        padding: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.3)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    offlineBannerLeft: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        flex: 1,
        marginRight: 10,
    },
    offlineTextCol: {
        flex: 1,
    },
    offlineTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 2,
    },
    offlineTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#f59e0b',
    },
    offlineBadge: {
        backgroundColor: 'rgba(245, 158, 11, 0.2)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    offlineBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#f59e0b',
    },
    offlineDesc: {
        fontSize: 11,
        color: colors.textMuted,
        lineHeight: 15,
    },
    offlineRefreshBtn: {
        backgroundColor: colors.card,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.3)',
        flexDirection: 'row',
        alignItems: 'center',
    },
    offlineRefreshText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#f59e0b',
    },

    // ── Selection Bar ──
    selectionBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    selectionTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: colors.text,
    },
    selectionActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    selectionActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        backgroundColor: colors.accent,
    },
    selectionActionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primaryLight,
    },
    deleteActionBtn: {
        backgroundColor: '#ef4444',
    },
    deleteActionText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },

    // ── Search & Breadcrumbs ──
    searchBar: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 4,
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderRadius: 10,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: colors.border,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 8,
        color: colors.text,
        fontSize: 13,
    },
    breadcrumbBar: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    breadcrumbScroll: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    crumbItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        backgroundColor: 'transparent',
    },
    activeCrumbItem: {
        backgroundColor: colors.accent,
    },
    crumbText: {
        color: colors.textMuted,
        fontSize: 12,
        fontWeight: '500',
    },
    activeCrumbText: {
        color: colors.primaryLight,
        fontWeight: 'bold',
    },
    crumbSeparator: {
        marginHorizontal: 2,
    },

    // ── File List ──
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 6,
    },
    fileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        padding: 12,
        borderRadius: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    fileCardSelected: {
        borderColor: colors.primary,
        backgroundColor: 'rgba(59, 130, 246, 0.08)',
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: colors.border,
        marginRight: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxChecked: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    fileDetails: {
        flex: 1,
    },
    fileName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 2,
    },
    fileMeta: {
        fontSize: 11,
        color: colors.textMuted,
    },
    openBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        backgroundColor: 'rgba(59, 130, 246, 0.12)',
        marginRight: 6,
    },
    openBadgeText: {
        fontSize: 11,
        color: colors.primaryLight,
        fontWeight: '700',
    },
    menuDots: {
        padding: 4,
    },
    centerContainer: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        color: colors.textMuted,
        fontSize: 14,
    },

    // ── Modals & Bottom Sheets ──
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.card,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        borderTopWidth: 1,
        borderColor: colors.border,
        maxHeight: '70%',
    },
    modalHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: colors.text,
    },
    workspaceOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    workspaceOptionText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
    },
    activeWorkspaceText: {
        color: colors.primaryLight,
    },

    // ── Item Actions Bottom Sheet ──
    actionSheetContent: {
        backgroundColor: colors.card,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 16,
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderColor: colors.border,
        maxHeight: '80%',
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        marginBottom: 8,
    },
    sheetIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    sheetHeaderInfo: {
        flex: 1,
        marginRight: 8,
    },
    sheetItemTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 2,
    },
    sheetItemMeta: {
        fontSize: 12,
        color: colors.textMuted,
    },
    sheetActionsList: {
        marginTop: 4,
    },
    sheetActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    sheetActionDelete: {
        borderBottomWidth: 0,
        marginTop: 4,
    },
    sheetActionIcon: {
        marginRight: 14,
        width: 24,
        textAlign: 'center',
    },
    sheetActionTextGroup: {
        flex: 1,
    },
    sheetActionLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 1,
    },
    sheetActionSub: {
        fontSize: 11,
        color: colors.textMuted,
    },
});