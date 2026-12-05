import 'dotenv/config';
import pool from './db.js';

export async function autoMigrate() {
  try {
    // 1. workspace_members columns
    await pool.query(`
      ALTER TABLE workspace_members 
      ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'ACTIVE',
      ADD COLUMN IF NOT EXISTS name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS email VARCHAR(255),
      ADD COLUMN IF NOT EXISTS invite_token VARCHAR(255),
      ADD COLUMN IF NOT EXISTS invite_token_expires_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS storage_limit_bytes BIGINT DEFAULT NULL;

      UPDATE workspace_members 
      SET status = 'ACTIVE' 
      WHERE status IS NULL;
    `);

    // 2. workspaces columns
    await pool.query(`
      ALTER TABLE workspaces 
      ADD COLUMN IF NOT EXISTS delete_security_code VARCHAR(6),
      ADD COLUMN IF NOT EXISTS delete_security_code_expires_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS policy_settings JSONB DEFAULT '{}'::jsonb;
    `);

    // 2b. device_tasks columns
    await pool.query(`
      ALTER TABLE device_tasks 
      ADD COLUMN IF NOT EXISTS error_message TEXT,
      ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS progress_percent INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS transferred_bytes BIGINT DEFAULT 0,
      ADD COLUMN IF NOT EXISTS total_bytes BIGINT DEFAULT 0;
    `);

    // 2c. folders & files share/status columns
    await pool.query(`
      ALTER TABLE folders 
      ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'ACTIVE',
      ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS link_share_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS link_enabled BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS link_access_level VARCHAR(50) DEFAULT 'READ',
      ADD COLUMN IF NOT EXISTS link_password_hash VARCHAR(255),
      ADD COLUMN IF NOT EXISTS link_expires_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS link_max_downloads INT,
      ADD COLUMN IF NOT EXISTS link_download_count INT DEFAULT 0;

      ALTER TABLE files 
      ADD COLUMN IF NOT EXISTS link_share_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS link_enabled BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS link_access_level VARCHAR(50) DEFAULT 'READ',
      ADD COLUMN IF NOT EXISTS link_password_hash VARCHAR(255),
      ADD COLUMN IF NOT EXISTS link_expires_at TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS link_max_downloads INT,
      ADD COLUMN IF NOT EXISTS link_download_count INT DEFAULT 0;

      ALTER TABLE file_acl 
      ADD COLUMN IF NOT EXISTS email VARCHAR(255),
      ADD COLUMN IF NOT EXISTS granted_by VARCHAR(100);

      ALTER TABLE folder_acl 
      ADD COLUMN IF NOT EXISTS email VARCHAR(255),
      ADD COLUMN IF NOT EXISTS granted_by VARCHAR(100),
      ADD COLUMN IF NOT EXISTS storage_limit_bytes BIGINT,
      ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

      ALTER TABLE file_acl
      ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

      ALTER TABLE workspace_members
      ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

      ALTER TABLE roles
      ADD COLUMN IF NOT EXISTS capabilities JSONB DEFAULT NULL;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_device_storage_device_id ON device_storage (device_id);
    `);

    // 2d. Relax access_level check constraints on file_acl / folder_acl to allow DENY
    await pool.query(`
      DO $$
      DECLARE
        c_name TEXT;
      BEGIN
        FOR c_name IN
          SELECT conname FROM pg_constraint
          WHERE conrelid IN ('file_acl'::regclass, 'folder_acl'::regclass)
            AND contype = 'c'
            AND pg_get_constraintdef(oid) LIKE '%access_level%'
        LOOP
          EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS %I',
            (SELECT conrelid::regclass FROM pg_constraint WHERE conname = c_name LIMIT 1), c_name);
        END LOOP;
      END $$;
    `);

    // 2e. Workspace Groups, Group Members & Group ACLs
    await pool.query(`
      CREATE TABLE IF NOT EXISTS workspace_groups (
        id                  SERIAL PRIMARY KEY,
        workspace_id        INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        name                VARCHAR(120) NOT NULL,
        description         TEXT,
        storage_limit_bytes BIGINT DEFAULT NULL,
        color               VARCHAR(20) DEFAULT '#3b82f6',
        created_by          VARCHAR(255) NOT NULL,
        created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (workspace_id, name)
      );

      CREATE TABLE IF NOT EXISTS workspace_group_members (
        id                  SERIAL PRIMARY KEY,
        group_id            INTEGER NOT NULL REFERENCES workspace_groups(id) ON DELETE CASCADE,
        auth_user_id        VARCHAR(255) NOT NULL,
        email               VARCHAR(255),
        name                VARCHAR(255),
        role                VARCHAR(20) NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('GROUP_ADMIN', 'MEMBER')),
        storage_limit_bytes BIGINT DEFAULT NULL,
        expires_at          TIMESTAMP WITH TIME ZONE DEFAULT NULL,
        joined_at           TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        added_by            VARCHAR(255),
        UNIQUE (group_id, auth_user_id)
      );

      CREATE TABLE IF NOT EXISTS group_folder_acl (
        id           SERIAL PRIMARY KEY,
        group_id     INTEGER NOT NULL REFERENCES workspace_groups(id) ON DELETE CASCADE,
        folder_id    INTEGER NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
        access_level VARCHAR(20) NOT NULL DEFAULT 'READ' CHECK (access_level IN ('READ', 'WRITE', 'FULL', 'DENY')),
        granted_by   VARCHAR(255),
        granted_at   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        expires_at   TIMESTAMP WITH TIME ZONE DEFAULT NULL,
        UNIQUE (group_id, folder_id)
      );

      CREATE TABLE IF NOT EXISTS group_file_acl (
        id           SERIAL PRIMARY KEY,
        group_id     INTEGER NOT NULL REFERENCES workspace_groups(id) ON DELETE CASCADE,
        file_id      INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
        access_level VARCHAR(20) NOT NULL DEFAULT 'READ' CHECK (access_level IN ('READ', 'WRITE', 'FULL', 'DENY')),
        granted_by   VARCHAR(255),
        granted_at   TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        expires_at   TIMESTAMP WITH TIME ZONE DEFAULT NULL,
        UNIQUE (group_id, file_id)
      );

      CREATE INDEX IF NOT EXISTS idx_ws_groups_workspace ON workspace_groups(workspace_id);
      CREATE INDEX IF NOT EXISTS idx_ws_group_members_user ON workspace_group_members(auth_user_id);
      CREATE INDEX IF NOT EXISTS idx_ws_group_members_group ON workspace_group_members(group_id);

      -- 2f. Isolated Hierarchical Groups & Admin Change Requests
      ALTER TABLE workspace_groups
        ADD COLUMN IF NOT EXISTS parent_group_id INTEGER REFERENCES workspace_groups(id) ON DELETE CASCADE,
        ADD COLUMN IF NOT EXISTS root_folder_id  INTEGER REFERENCES folders(id) ON DELETE SET NULL;

      ALTER TABLE folders
        ADD COLUMN IF NOT EXISTS owner_group_id INTEGER REFERENCES workspace_groups(id) ON DELETE CASCADE;

      CREATE TABLE IF NOT EXISTS group_admin_requests (
        id                  SERIAL PRIMARY KEY,
        workspace_id        INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        group_id            INTEGER NOT NULL REFERENCES workspace_groups(id) ON DELETE CASCADE,
        requested_by        VARCHAR(255) NOT NULL,
        target_email        VARCHAR(255) NOT NULL,
        target_auth_user_id VARCHAR(255),
        status              VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
        note                TEXT,
        reviewed_by         VARCHAR(255),
        reviewed_at         TIMESTAMP WITH TIME ZONE,
        created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_folders_owner_group ON folders(owner_group_id);
      CREATE INDEX IF NOT EXISTS idx_ws_groups_parent ON workspace_groups(parent_group_id);
      CREATE INDEX IF NOT EXISTS idx_group_admin_req_group ON group_admin_requests(group_id, status);
    `);

    // 3. audit_logs table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
        auth_user_id VARCHAR(255) NOT NULL,
        user_email VARCHAR(255),
        action VARCHAR(255) NOT NULL,
        item_type VARCHAR(50),
        item_id INTEGER,
        item_name VARCHAR(255),
        ip_address VARCHAR(255),
        status_code INTEGER,
        details JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE audit_logs 
      ADD COLUMN IF NOT EXISTS user_email VARCHAR(255);
    `);

    // 5. feedback_tickets table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS feedback_tickets (
        id SERIAL PRIMARY KEY,
        auth_user_id VARCHAR(255) NOT NULL,
        user_email VARCHAR(255),
        user_name VARCHAR(255),
        category VARCHAR(50) NOT NULL,
        priority VARCHAR(20) DEFAULT 'NORMAL',
        subject VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
        attachment_path TEXT,
        attachment_name VARCHAR(255),
        attachment_size BIGINT,
        attachment_mime VARCHAR(100),
        system_info JSONB,
        status VARCHAR(50) DEFAULT 'OPEN',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 6. connector_releases table & multi-platform auto-update columns
    await pool.query(`
      CREATE TABLE IF NOT EXISTS connector_releases (
        id SERIAL PRIMARY KEY,
        version VARCHAR(50) NOT NULL,
        release_notes TEXT,
        file_path TEXT NOT NULL,
        file_size BIGINT DEFAULT 0,
        is_latest BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE connector_releases DROP CONSTRAINT IF EXISTS connector_releases_version_key;

      ALTER TABLE connector_releases
        ADD COLUMN IF NOT EXISTS os_type VARCHAR(50) DEFAULT 'windows',
        ADD COLUMN IF NOT EXISTS package_type VARCHAR(50) DEFAULT 'exe',
        ADD COLUMN IF NOT EXISTS architecture VARCHAR(50) DEFAULT 'amd64',
        ADD COLUMN IF NOT EXISTS checksum_sha256 VARCHAR(64),
        ADD COLUMN IF NOT EXISTS min_supported_version VARCHAR(50),
        ADD COLUMN IF NOT EXISTS channel VARCHAR(50) DEFAULT 'stable',
        ADD COLUMN IF NOT EXISTS download_url TEXT,
        ADD COLUMN IF NOT EXISTS install_instructions TEXT;

      UPDATE connector_releases
      SET 
        os_type = COALESCE(os_type, 'windows'),
        package_type = COALESCE(package_type, 'exe'),
        architecture = COALESCE(architecture, 'amd64')
      WHERE os_type IS NULL OR package_type IS NULL OR architecture IS NULL;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_connector_releases_ver_os_pkg 
        ON connector_releases(version, os_type, package_type, architecture);

      CREATE INDEX IF NOT EXISTS idx_connector_releases_latest_os 
        ON connector_releases(os_type, is_latest);

      CREATE INDEX IF NOT EXISTS idx_connector_releases_channel_os 
        ON connector_releases(channel, os_type, is_latest);
    `);

    console.log('✅ Auto-migrations verified successfully');
  } catch (err) {
    console.error('⚠️  Auto-migration warning:', err.message);
  }
}
