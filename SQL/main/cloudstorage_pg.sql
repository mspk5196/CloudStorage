-- PostgreSQL Schema for CloudStorage

DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS files CASCADE;
DROP TABLE IF EXISTS folders CASCADE;
DROP TABLE IF EXISTS device_storage CASCADE;
DROP TABLE IF EXISTS device_tasks CASCADE;
DROP TABLE IF EXISTS devices CASCADE;
DROP TABLE IF EXISTS workspace_invitations CASCADE;
DROP TABLE IF EXISTS workspace_members CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS workspaces CASCADE;

CREATE TABLE workspaces (
    id BIGSERIAL PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,

    name VARCHAR(255) NOT NULL,
    description TEXT NULL,

    owner_auth_user_id VARCHAR(100) NOT NULL,

    status VARCHAR(50) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_workspace_owner ON workspaces (owner_auth_user_id);
CREATE INDEX idx_workspace_status ON workspaces (status);


CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,

    name VARCHAR(100) NOT NULL,
    description TEXT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_by_auth_user_id VARCHAR(100) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (workspace_id, name)
);


CREATE TABLE permissions (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE role_permissions (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (role_id, permission_id)
);


CREATE TABLE workspace_members (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    name VARCHAR(255) NULL,
    email VARCHAR(255) NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    invite_token VARCHAR(255) NULL UNIQUE,
    invite_token_expires_at TIMESTAMP NULL,
    storage_limit_bytes BIGINT DEFAULT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (workspace_id, auth_user_id)
);


CREATE TABLE workspace_invitations (
    id BIGSERIAL PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    token VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING',
    expires_at TIMESTAMP NOT NULL,
    accepted_at TIMESTAMP NULL,
    accepted_by_auth_user_id VARCHAR(100) NULL,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE devices (
    id BIGSERIAL PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    device_name VARCHAR(255) NOT NULL,
    os_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'OFFLINE',
    last_seen TIMESTAMP NULL,
    device_token VARCHAR(255) NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_device_user ON devices (auth_user_id);
CREATE INDEX idx_device_status ON devices (status);
CREATE INDEX idx_device_token ON devices (device_token);


CREATE TABLE device_tasks (
    id BIGSERIAL PRIMARY KEY,
    device_id BIGINT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_task_device_status ON device_tasks (device_id, status);


CREATE TABLE device_storage (
    id BIGSERIAL PRIMARY KEY,
    device_id BIGINT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    total_space BIGINT NOT NULL DEFAULT 0,
    used_space BIGINT NOT NULL DEFAULT 0,
    free_space BIGINT NOT NULL DEFAULT 0,
    last_scan_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE folders (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    device_id BIGINT NULL REFERENCES devices(id) ON DELETE SET NULL,
    parent_folder_id BIGINT NULL REFERENCES folders(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE files (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    folder_id BIGINT NULL REFERENCES folders(id) ON DELETE SET NULL,
    device_id BIGINT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_extension VARCHAR(50) NULL,
    mime_type VARCHAR(255) NULL,
    file_size BIGINT NOT NULL,
    file_hash VARCHAR(255) NULL,
    relative_path TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    last_modified_at TIMESTAMP NULL,
    deleted_at TIMESTAMP NULL,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_file_workspace ON files (workspace_id);
CREATE INDEX idx_file_folder ON files (folder_id);
CREATE INDEX idx_file_status ON files (status);


CREATE TABLE activity_logs (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT NULL,
    metadata JSONB NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
CREATE TABLE folder_acl (
    id BIGSERIAL PRIMARY KEY,
    folder_id BIGINT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    access_level VARCHAR(20) NOT NULL,
    storage_limit_bytes BIGINT NULL,
    granted_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(folder_id, auth_user_id)
);
