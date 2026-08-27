-- ============================================================
-- Migration: Enhanced share links
-- Adds password protection, expiry dates and download limits to
-- public link sharing on `files` and `folders`.
--
-- Run with:  psql -d cloudstorage -f migration_share_links.sql
-- ============================================================

ALTER TABLE files
  ADD COLUMN IF NOT EXISTS link_password_hash VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS link_expires_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS link_max_downloads INT NULL,
  ADD COLUMN IF NOT EXISTS link_download_count INT NOT NULL DEFAULT 0;

ALTER TABLE folders
  ADD COLUMN IF NOT EXISTS link_password_hash VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS link_expires_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS link_max_downloads INT NULL,
  ADD COLUMN IF NOT EXISTS link_download_count INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_files_link_share ON files (link_share_id)
  WHERE link_enabled = true;
CREATE INDEX IF NOT EXISTS idx_folders_link_share ON folders (link_share_id)
  WHERE link_enabled = true;
