-- ============================================================
-- Migration: Phase 3 — Folder ACL + Device Storage Stats columns
-- Run AFTER schema.sql (or against existing DB)
-- ============================================================

-- 1. Add storage columns to devices table (safe — skips if already exists)
SET @col1 = (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'devices' AND COLUMN_NAME = 'storage_path');
SET @col2 = (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'devices' AND COLUMN_NAME = 'total_storage_bytes');
SET @col3 = (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'devices' AND COLUMN_NAME = 'used_space');

SET @sql1 = IF(@col1 = 0,
    'ALTER TABLE devices ADD COLUMN storage_path TEXT NULL AFTER device_token',
    'SELECT "storage_path already exists" AS info');
PREPARE stmt FROM @sql1; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql2 = IF(@col2 = 0,
    'ALTER TABLE devices ADD COLUMN total_storage_bytes BIGINT UNSIGNED NULL AFTER storage_path',
    'SELECT "total_storage_bytes already exists" AS info');
PREPARE stmt FROM @sql2; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql3 = IF(@col3 = 0,
    'ALTER TABLE devices ADD COLUMN used_space BIGINT UNSIGNED NULL AFTER total_storage_bytes',
    'SELECT "used_space already exists" AS info');
PREPARE stmt FROM @sql3; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Create folder_acl table
CREATE TABLE IF NOT EXISTS folder_acl (
    id                   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    folder_id            BIGINT UNSIGNED NOT NULL,
    workspace_id         BIGINT UNSIGNED NOT NULL,
    auth_user_id         VARCHAR(100) NOT NULL,
    access_level         ENUM('READ','WRITE','FULL') NOT NULL DEFAULT 'READ',
    storage_limit_bytes  BIGINT UNSIGNED NULL COMMENT 'NULL = unlimited',
    granted_by           VARCHAR(100) NOT NULL,
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_acl_folder
        FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE,
    CONSTRAINT fk_acl_workspace
        FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,

    UNIQUE KEY uq_acl_user_folder (folder_id, auth_user_id),
    INDEX idx_acl_user (auth_user_id),
    INDEX idx_acl_workspace (workspace_id)
);

SELECT 'Phase 3 migration complete' AS status;
