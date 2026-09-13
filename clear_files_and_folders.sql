-- =============================================================================
-- SQL Script: Remove All Files, Folders, and Share Details
-- Database: PostgreSQL (MSPK CloudStorage)
-- =============================================================================

BEGIN;

-- 1. Remove file and folder access control lists (ACLs / member shares)
DELETE FROM file_acl;
DELETE FROM folder_acl;

-- 2. Remove all file records (metadata, trash, share links, versions)
DELETE FROM files;

-- 3. Remove all folder records (subfolders, root folders, folder share links)
DELETE FROM folders;

-- 4. Clean up any queued or pending device file/folder tasks
DELETE FROM device_tasks 
WHERE action IN ('DELETE_FILE', 'DELETE_FOLDER', 'FETCH_FILE', 'WIPE_STORAGE', 'INDEX_WORKSPACE');

-- 5. Optional: Clean up file/folder audit & activity logs (uncomment if desired)
-- DELETE FROM audit_logs WHERE item_type IN ('FILE', 'FOLDER');
-- DELETE FROM activity_logs WHERE entity_type IN ('FILE', 'FOLDER');

COMMIT;

-- =============================================================================
-- Alternative: Full Table Truncate with ID Sequence Reset
-- =============================================================================
-- TRUNCATE TABLE 
--   file_acl, 
--   folder_acl, 
--   files, 
--   folders 
-- RESTART IDENTITY CASCADE;
