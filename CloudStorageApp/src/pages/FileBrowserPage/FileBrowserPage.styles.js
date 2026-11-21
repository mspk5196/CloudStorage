import { StyleSheet } from 'react-native';

export const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },

    // ── Restructured Top App Bar ──
    header: {
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 10,
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    workspacePill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.accent,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
        maxWidth: '58%',
    },
    workspacePillText: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.primaryLight,
        marginHorizontal: 6,
    },
    headerActionsGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerIconBtn: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
    },
    headerIconBtnActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },

    // ── Search Input (Collapsible/Toggleable) ──
    searchBar: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 4,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.inputBg || colors.accent,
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

    // ── Secondary Toolbar (Breadcrumbs & Counter) ──
    toolbarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.card,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    breadcrumbScroll: {
        flexDirection: 'row',
        alignItems: 'center',
        flexGrow: 1,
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
    itemCountBadge: {
        fontSize: 11,
        color: colors.textMuted,
        fontWeight: '600',
        marginLeft: 8,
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

    // ── Selection Toolbar (When Selection Mode Active) ──
    selectionBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 10,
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
        gap: 6,
    },
    selectionActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: colors.accent,
        borderWidth: 1,
        borderColor: colors.border,
    },
    selectionActionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primaryLight,
    },
    downloadZipActionBtn: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    downloadZipActionText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    deleteActionBtn: {
        backgroundColor: '#ef4444',
        borderColor: '#ef4444',
    },
    deleteActionText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: 'bold',
    },

    // ── File & Folder List ──
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 90, // Leave room for FAB
    },
    fileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        padding: 12,
        borderRadius: 14,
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
        width: 42,
        height: 42,
        borderRadius: 12,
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
        padding: 6,
    },

    // ── Empty State ──
    centerContainer: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
        marginTop: 12,
        marginBottom: 4,
    },
    emptyText: {
        color: colors.textMuted,
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
        marginBottom: 16,
    },
    emptyActionRow: {
        flexDirection: 'row',
        gap: 10,
    },
    emptyActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    emptyActionBtnPrimary: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    emptyActionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text,
    },
    emptyActionTextPrimary: {
        color: '#ffffff',
    },

    // ── Floating Action Button (FAB) ──
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
    },

    // ── FAB Action Sheet Modal ──
    fabSheetOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'flex-end',
    },
    fabSheetContent: {
        backgroundColor: colors.card,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 16,
        borderTopWidth: 1,
        borderColor: colors.border,
    },
    fabSheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        marginBottom: 6,
    },
    fabSheetTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
    },
    fabActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    fabActionIconBox: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    fabActionTextCol: {
        flex: 1,
    },
    fabActionLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 2,
    },
    fabActionSub: {
        fontSize: 12,
        color: colors.textMuted,
    },

    // ── Generic Modal Overlays ──
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.card,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        borderTopWidth: 1,
        borderColor: colors.border,
        maxHeight: '75%',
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
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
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
    // ── Full-Screen Centered Loading Modal for Opening File ──
    openingLoaderBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 28,
    },
    openingLoaderCard: {
        width: '100%',
        maxWidth: 320,
        backgroundColor: colors.card,
        borderRadius: 24,
        paddingHorizontal: 24,
        paddingVertical: 28,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.45,
        shadowRadius: 20,
    },
    openingLoaderIconWrapper: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.accent,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    openingLoaderTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginBottom: 6,
        textAlign: 'center',
    },
    openingLoaderSubtitle: {
        fontSize: 13,
        color: colors.primaryLight,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 6,
    },
    openingLoaderHint: {
        fontSize: 11,
        color: colors.textMuted,
        textAlign: 'center',
    },
});
