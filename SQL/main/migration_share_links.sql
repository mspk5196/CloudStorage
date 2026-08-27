-- ============================================================
-- Migration: Enhanced share links
-- Adds password protection, expiry dates and download limits to
-- public link sharing on `files` and `folders`.
--
-- Run with:  mysql -u <user> -p cloudstorage < migration_share_links.sql
-- ============================================================

ALTER TABLE files
  ADD COLUMN link_password_hash VARCHAR(255) NULL,
  ADD COLUMN link_expires_at TIMESTAMP NULL,
  ADD COLUMN link_max_downloads INT NULL,
  ADD COLUMN link_download_count INT NOT NULL DEFAULT 0;

ALTER TABLE folders
  ADD COLUMN link_password_hash VARCHAR(255) NULL,
  ADD COLUMN link_expires_at TIMESTAMP NULL,
  ADD COLUMN link_max_downloads INT NULL,
  ADD COLUMN link_download_count INT NOT NULL DEFAULT 0;

CREATE INDEX idx_files_link_share ON files (link_share_id);
CREATE INDEX idx_folders_link_share ON folders (link_share_id);
