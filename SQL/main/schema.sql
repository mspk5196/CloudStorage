SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS files;
DROP TABLE IF EXISTS folders;
DROP TABLE IF EXISTS device_storage;
DROP TABLE IF EXISTS devices;
DROP TABLE IF EXISTS workspace_invitations;
DROP TABLE IF EXISTS workspace_members;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS workspaces;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE workspaces (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,

    name VARCHAR(255) NOT NULL,
    description TEXT NULL,

    owner_auth_user_id VARCHAR(100) NOT NULL,

    status ENUM(
        'ACTIVE',
        'SUSPENDED',
        'DELETED'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_owner (owner_auth_user_id),
    INDEX idx_status (status)
);

CREATE TABLE roles (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    workspace_id BIGINT UNSIGNED NOT NULL,

    name VARCHAR(100) NOT NULL,
    description TEXT NULL,

    is_default BOOLEAN DEFAULT FALSE,

    created_by_auth_user_id VARCHAR(100) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_roles_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_workspace_role (
        workspace_id,
        name
    )
);

CREATE TABLE permissions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE role_permissions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    role_id BIGINT UNSIGNED NOT NULL,
    permission_id BIGINT UNSIGNED NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rp_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_rp_permission
        FOREIGN KEY (permission_id)
        REFERENCES permissions(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_role_permission (
        role_id,
        permission_id
    )
);

CREATE TABLE workspace_members (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    workspace_id BIGINT UNSIGNED NOT NULL,

    auth_user_id VARCHAR(100) NOT NULL,

    role_id BIGINT UNSIGNED NOT NULL,

    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_member_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_member_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT,

    UNIQUE KEY uq_workspace_user (
        workspace_id,
        auth_user_id
    )
);

CREATE TABLE workspace_invitations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    uuid CHAR(36) NOT NULL UNIQUE,

    workspace_id BIGINT UNSIGNED NOT NULL,

    email VARCHAR(255) NOT NULL,

    role_id BIGINT UNSIGNED NOT NULL,

    token VARCHAR(255) NOT NULL,

    status ENUM(
        'PENDING',
        'ACCEPTED',
        'REVOKED',
        'EXPIRED'
    ) DEFAULT 'PENDING',

    expires_at DATETIME NOT NULL,

    -- Audit: who accepted and when
    accepted_at DATETIME NULL,
    accepted_by_auth_user_id VARCHAR(100) NULL,

    created_by_auth_user_id VARCHAR(100) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_invitation_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_invitation_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT
);

CREATE TABLE devices (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    uuid CHAR(36) NOT NULL UNIQUE,

    workspace_id BIGINT UNSIGNED NOT NULL,

    auth_user_id VARCHAR(100) NOT NULL,

    device_name VARCHAR(255) NOT NULL,

    os_type ENUM(
        'WINDOWS',
        'LINUX',
        'MAC'
    ) NOT NULL,

    status ENUM(
        'ONLINE',
        'OFFLINE',
        'DISCONNECTED'
    ) DEFAULT 'OFFLINE',

    last_seen DATETIME NULL,

    -- Secret token generated on registration, used by Connector for heartbeat auth
    -- Stored by the Connector in %APPDATA%\MSPK\connector.json
    device_token VARCHAR(255) NULL UNIQUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_device_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    INDEX idx_device_user (auth_user_id),
    INDEX idx_device_status (status),
    INDEX idx_device_token (device_token)
);

CREATE TABLE device_storage (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    device_id BIGINT UNSIGNED NOT NULL,

    storage_path TEXT NOT NULL,

    total_space BIGINT UNSIGNED NOT NULL DEFAULT 0,
    used_space BIGINT UNSIGNED NOT NULL DEFAULT 0,
    free_space BIGINT UNSIGNED NOT NULL DEFAULT 0,

    last_scan_at DATETIME NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_storage_device
        FOREIGN KEY (device_id)
        REFERENCES devices(id)
        ON DELETE CASCADE
);

CREATE TABLE folders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    workspace_id BIGINT UNSIGNED NOT NULL,

    -- device_id: which storage device this folder physically lives on
    -- NULL = virtual/workspace-level folder not yet assigned to a device
    device_id BIGINT UNSIGNED NULL,

    parent_folder_id BIGINT UNSIGNED NULL,

    name VARCHAR(255) NOT NULL,

    created_by_auth_user_id VARCHAR(100) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_folder_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_folder_device
        FOREIGN KEY (device_id)
        REFERENCES devices(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_parent_folder
        FOREIGN KEY (parent_folder_id)
        REFERENCES folders(id)
        ON DELETE CASCADE
);

CREATE TABLE files (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    workspace_id BIGINT UNSIGNED NOT NULL,

    folder_id BIGINT UNSIGNED NULL,

    device_id BIGINT UNSIGNED NOT NULL,

    file_name VARCHAR(255) NOT NULL,
    file_extension VARCHAR(50) NULL,

    mime_type VARCHAR(255) NULL,

    file_size BIGINT UNSIGNED NOT NULL,

    file_hash VARCHAR(255) NULL,

    relative_path TEXT NOT NULL,

    -- Lifecycle status for soft-delete (Phase 4)
    status ENUM(
        'ACTIVE',
        'DELETED',
        'MOVED'
    ) DEFAULT 'ACTIVE',

    -- File system timestamps from Connector
    last_modified_at DATETIME NULL,
    deleted_at DATETIME NULL,

    created_by_auth_user_id VARCHAR(100) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_file_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_file_folder
        FOREIGN KEY (folder_id)
        REFERENCES folders(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_file_device
        FOREIGN KEY (device_id)
        REFERENCES devices(id)
        ON DELETE CASCADE,

    INDEX idx_file_workspace (workspace_id),
    INDEX idx_file_folder (folder_id),
    INDEX idx_file_status (status)
);

CREATE TABLE activity_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    workspace_id BIGINT UNSIGNED NOT NULL,

    auth_user_id VARCHAR(100) NOT NULL,

    action VARCHAR(100) NOT NULL,

    entity_type VARCHAR(100) NOT NULL,

    entity_id BIGINT UNSIGNED NULL,

    metadata JSON NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_activity_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE
);

INSERT INTO permissions (code, name, description) VALUES
('MANAGE_WORKSPACE', 'Manage Workspace', 'Manage workspace settings'),
('MANAGE_MEMBERS', 'Manage Members', 'Invite and remove members'),
('MANAGE_ROLES', 'Manage Roles', 'Create and modify roles'),
('MANAGE_DEVICES', 'Manage Devices', 'Manage storage devices'),
('VIEW_FILES', 'View Files', 'View files and folders'),
('UPLOAD_FILES', 'Upload Files', 'Upload files'),
('DOWNLOAD_FILES', 'Download Files', 'Download files'),
('DELETE_FILES', 'Delete Files', 'Delete files'),
('CREATE_FOLDER', 'Create Folder', 'Create folders'),
('DELETE_FOLDER', 'Delete Folder', 'Delete folders'),
('SHARE_FILES', 'Share Files', 'Share files and folders');