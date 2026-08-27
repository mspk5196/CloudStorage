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
-- Run with:  psql -d cloudstorage -f migration_trash_restore.sql
-- ============================================================

ALTER TABLE files
  ADD COLUMN IF NOT EXISTS deleted_by_auth_user_id VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS purge_after TIMESTAMP NULL;

ALTER TABLE folders
  ADD COLUMN IF NOT EXISTS deleted_by_auth_user_id VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS purge_after TIMESTAMP NULL;

-- Index for fast trash listing per workspace
CREATE INDEX IF NOT EXISTS idx_files_deleted ON files (workspace_id, status, deleted_at)
  WHERE status = 'DELETED';
CREATE INDEX IF NOT EXISTS idx_folders_deleted ON folders (workspace_id, name)
  WHERE status IS NOT DISTINCT FROM 'DELETED';

-- ============================================================
-- NOTE: the base schema does not have a `status` column on
-- `folders` in all deployments. If the column is missing, add it:
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'folders' AND column_name = 'status'
  ) THEN
    ALTER TABLE folders ADD COLUMN status VARCHAR(50) DEFAULT 'ACTIVE';
    ALTER TABLE folders ADD COLUMN deleted_at TIMESTAMP NULL;
  END IF;
END $$;
