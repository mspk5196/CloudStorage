-- ============================================================
-- Complete PostgreSQL Schema for MSPK CloudStorage Database
-- Database: cloudstorage
-- Compatible with PostgreSQL 12+
-- ============================================================

-- 1. WORKSPACES TABLE
CREATE TABLE IF NOT EXISTS workspaces (
    id BIGSERIAL PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    owner_auth_user_id VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_workspace_owner ON workspaces (owner_auth_user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_status ON workspaces (status);

-- 2. ROLES TABLE
CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (workspace_id, name)
);

-- 3. PERMISSIONS & ROLE PERMISSIONS
CREATE TABLE IF NOT EXISTS permissions (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS role_permissions (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (role_id, permission_id)
);

-- 4. WORKSPACE MEMBERS TABLE
CREATE TABLE IF NOT EXISTS workspace_members (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    name VARCHAR(255) NULL,
    email VARCHAR(255) NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    invite_token VARCHAR(255) NULL UNIQUE,
    invite_token_expires_at TIMESTAMP WITH TIME ZONE NULL,
    storage_limit_bytes BIGINT DEFAULT NULL,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (workspace_id, auth_user_id)
);

-- 5. WORKSPACE INVITATIONS TABLE
CREATE TABLE IF NOT EXISTS workspace_invitations (
    id BIGSERIAL PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    token VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING',
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    accepted_at TIMESTAMP WITH TIME ZONE NULL,
    accepted_by_auth_user_id VARCHAR(100) NULL,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. DEVICES (STORAGE CONNECTORS) TABLE
CREATE TABLE IF NOT EXISTS devices (
    id BIGSERIAL PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    device_name VARCHAR(255) NOT NULL,
    os_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'OFFLINE',
    last_seen TIMESTAMP WITH TIME ZONE NULL,
    device_token VARCHAR(255) NULL UNIQUE,
    storage_path TEXT NULL,
    total_storage_bytes BIGINT DEFAULT 0,
    used_space BIGINT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_device_user ON devices (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_device_status ON devices (status);
CREATE INDEX IF NOT EXISTS idx_device_token ON devices (device_token);

-- 7. DEVICE TASKS (SYNC QUEUE) TABLE
CREATE TABLE IF NOT EXISTS device_tasks (
    id BIGSERIAL PRIMARY KEY,
    device_id BIGINT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    error_message TEXT,
    completed_at TIMESTAMP WITH TIME ZONE,
    progress_percent INTEGER DEFAULT 0,
    transferred_bytes BIGINT DEFAULT 0,
    total_bytes BIGINT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_task_device_status ON device_tasks (device_id, status);

-- 8. DEVICE STORAGE STATS TABLE
CREATE TABLE IF NOT EXISTS device_storage (
    id BIGSERIAL PRIMARY KEY,
    device_id BIGINT NOT NULL UNIQUE REFERENCES devices(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    total_space BIGINT NOT NULL DEFAULT 0,
    used_space BIGINT NOT NULL DEFAULT 0,
    free_space BIGINT NOT NULL DEFAULT 0,
    last_scan_at TIMESTAMP WITH TIME ZONE NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. FOLDERS TABLE
CREATE TABLE IF NOT EXISTS folders (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    device_id BIGINT NULL REFERENCES devices(id) ON DELETE SET NULL,
    parent_folder_id BIGINT NULL REFERENCES folders(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    deleted_at TIMESTAMP WITH TIME ZONE NULL,
    link_share_id VARCHAR(255),
    link_enabled BOOLEAN DEFAULT FALSE,
    link_access_level VARCHAR(50) DEFAULT 'READ',
    link_password_hash VARCHAR(255),
    link_expires_at TIMESTAMP WITH TIME ZONE,
    link_max_downloads INT,
    link_download_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. FILES TABLE
CREATE TABLE IF NOT EXISTS files (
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
    last_modified_at TIMESTAMP WITH TIME ZONE NULL,
    deleted_at TIMESTAMP WITH TIME ZONE NULL,
    link_share_id VARCHAR(255),
    link_enabled BOOLEAN DEFAULT FALSE,
    link_access_level VARCHAR(50) DEFAULT 'READ',
    link_password_hash VARCHAR(255),
    link_expires_at TIMESTAMP WITH TIME ZONE,
    link_max_downloads INT,
    link_download_count INT DEFAULT 0,
    created_by_auth_user_id VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_file_workspace ON files (workspace_id);
CREATE INDEX IF NOT EXISTS idx_file_folder ON files (folder_id);
CREATE INDEX IF NOT EXISTS idx_file_status ON files (status);
CREATE INDEX IF NOT EXISTS idx_files_link_share ON files (link_share_id);
CREATE INDEX IF NOT EXISTS idx_folders_link_share ON folders (link_share_id);

-- 11. FOLDER & FILE ACCESS CONTROL (ACL) TABLES
CREATE TABLE IF NOT EXISTS folder_acl (
    id BIGSERIAL PRIMARY KEY,
    folder_id BIGINT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    access_level VARCHAR(20) NOT NULL DEFAULT 'READ',
    storage_limit_bytes BIGINT NULL,
    granted_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(folder_id, auth_user_id)
);

CREATE TABLE IF NOT EXISTS file_acl (
    id BIGSERIAL PRIMARY KEY,
    file_id BIGINT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    access_level VARCHAR(20) NOT NULL DEFAULT 'READ',
    granted_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(file_id, auth_user_id)
);

-- 12. USER PROFILES TABLE (SECONDARY EMAIL VERIFICATION)
CREATE TABLE IF NOT EXISTS user_profiles (
    auth_user_id VARCHAR(255) PRIMARY KEY,
    secondary_email VARCHAR(255) NULL,
    secondary_email_token VARCHAR(255) NULL,
    secondary_mail_verified BOOLEAN DEFAULT FALSE
);

-- 13. CONNECTOR RELEASES TABLE (LOCAL DESKTOP CONNECTOR RELEASES)
CREATE TABLE IF NOT EXISTS connector_releases (
    id SERIAL PRIMARY KEY,
    version VARCHAR(50) NOT NULL UNIQUE,
    release_notes TEXT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT DEFAULT 0,
    is_latest BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. ACTIVITY LOGS & AUDIT LOGS
CREATE TABLE IF NOT EXISTS activity_logs (
    id BIGSERIAL PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    auth_user_id VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT NULL,
    metadata JSONB NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- SEED PERMISSIONS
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
('SHARE_FILES', 'Share Files', 'Share files and folders')
ON CONFLICT (code) DO NOTHING;
