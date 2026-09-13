-- =============================================================================
-- SQL Script to Remove All Files, Folders, and Sharing Details
-- MSPK CloudStorage Database Cleanup Script
-- =============================================================================

BEGIN;

-- 1. Remove file and folder access control lists (ACLs / individual user shares)
DELETE FROM file_acl;
DELETE FROM folder_acl;

-- 2. Remove all file records (metadata, trash, share links, versions)
DELETE FROM files;

-- 3. Remove all folder records (subfolders, root folders, folder share links)
-- Note: Self-referencing parent_folder_id will be cleared automatically by deleting all rows
DELETE FROM folders;

-- 4. Clean up any queued or pending device file/folder tasks
DELETE FROM device_tasks 
WHERE action IN ('DELETE_FILE', 'DELETE_FOLDER', 'FETCH_FILE', 'WIPE_STORAGE', 'INDEX_WORKSPACE');

-- 5. Optional: Clean up file/folder activity logs (uncomment if you want to wipe logs too)
-- DELETE FROM audit_logs WHERE item_type IN ('FILE', 'FOLDER');
-- DELETE FROM activity_logs WHERE entity_type IN ('FILE', 'FOLDER');

COMMIT;

-- =============================================================================
-- Alternative: Complete Fast Truncate with ID Sequence Reset (PostgreSQL)
-- Uncomment the following block if you want to completely wipe and reset auto-increment IDs:
--
-- TRUNCATE TABLE 
--   file_acl, 
--   folder_acl, 
--   files, 
--   folders 
-- RESTART IDENTITY CASCADE;
-- =============================================================================
