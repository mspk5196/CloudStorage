// Workspace capability metadata & permission helpers matching WebBackend + CloudStorageWeb

export const CAPABILITY_GROUPS = [
    {
        title: 'Files & Folders',
        items: [
            {
                key: 'FILES_UPLOAD',
                label: 'Upload Files',
                helper: 'Allow uploading new files into permitted workspace folders.',
            },
            {
                key: 'FILES_DELETE',
                label: 'Delete Files',
                helper: 'Allow moving files to trash and permanently removing items.',
            },
            {
                key: 'FILES_SHARE_EXTERNAL',
                label: 'Share Externally',
                helper: 'Allow creating public or password-protected external share links.',
            },
            {
                key: 'FOLDERS_CREATE',
                label: 'Create Folders',
                helper: 'Allow creating new folders and nested directory structures.',
            },
        ],
    },
    {
        title: 'Members & Groups',
        items: [
            {
                key: 'MEMBERS_VIEW',
                label: 'View Members',
                helper: 'Allow viewing the workspace member directory and roles.',
            },
            {
                key: 'MEMBERS_MANAGE',
                label: 'Manage Members & Quotas',
                helper: 'Allow updating member roles, permissions, and storage quotas.',
            },
            {
                key: 'MEMBERS_INVITE',
                label: 'Invite Members',
                helper: 'Allow inviting new collaborators to join this workspace.',
            },
            {
                key: 'GROUPS_MANAGE',
                label: 'Manage Groups',
                helper: 'Allow creating groups, assigning group admins, and managing pools.',
            },
        ],
    },
    {
        title: 'Workspace & Devices',
        items: [
            {
                key: 'DEVICES_VIEW',
                label: 'View Devices',
                helper: 'Allow viewing connected desktop storage connectors and status.',
            },
            {
                key: 'AUDIT_VIEW',
                label: 'View Audit Logs',
                helper: 'Allow inspecting workspace security and activity audit trails.',
            },
            {
                key: 'WORKSPACE_SETTINGS',
                label: 'Manage Workspace Settings & Roles',
                helper: 'Allow editing workspace settings and customizing roles.',
            },
            {
                key: 'WORKSPACE_DELETE',
                label: 'Delete Workspace',
                helper: 'Allow permanently deleting the entire workspace.',
            },
        ],
    },
];

export const hasCapability = (workspace, cap) => {
    if (!workspace) return false;
    if (workspace.is_owner) return true;
    const roleName = String(workspace.role_name || workspace.role || '').toLowerCase();
    if (roleName === 'owner') return true;
    const caps = workspace.capabilities || workspace.my_permissions || {};
    return Boolean(caps[cap]);
};

export const isWorkspaceOwner = (workspace) => {
    if (!workspace) return false;
    if (workspace.is_owner) return true;
    return String(workspace.role_name || workspace.role || '').toLowerCase() === 'owner';
};
