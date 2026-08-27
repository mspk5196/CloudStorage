-- ============================================================
-- Migration: Trash / Restore feature
-- Adds columns supporting trash retention & permanent deletion
-- tracking on `files` and `folders`.
--
-- The soft-delete infrastructure already exists:
--   status = 'ACTIVE' | 'DELETED' | 'MOVED'
--   deleted_at TIMESTAMP NULL
--
-- New in this migration:
--   deleted_by_auth_user_id — who trashed the item (for audit + "restore" permission)
--   purge_after             — optional scheduled auto-purge timestamp
--
-- Run with:  mysql -u <user> -p cloudstorage < migration_trash_restore.sql
-- ============================================================

ALTER TABLE files
  ADD COLUMN deleted_by_auth_user_id VARCHAR(100) NULL,
  ADD COLUMN purge_after TIMESTAMP NULL;

ALTER TABLE folders
  ADD COLUMN deleted_by_auth_user_id VARCHAR(100) NULL,
  ADD COLUMN purge_after TIMESTAMP NULL,
  ADD COLUMN status VARCHAR(50) DEFAULT 'ACTIVE',
  ADD COLUMN deleted_at TIMESTAMP NULL;

-- Index for fast trash listing per workspace
CREATE INDEX idx_files_deleted ON files (workspace_id, status, deleted_at);
CREATE INDEX idx_folders_deleted ON folders (workspace_id, status, deleted_at);
