-- =============================================================================
-- SQL Script: Truncate All User & Workspace Data Tables (Reset IDs)
-- Database: PostgreSQL (MSPK CloudStorage / MyStor)
--
-- PRESERVED TABLES (required for application functionality):
--   - connector_releases  (Windows / Linux desktop connector builds)
--   - app_releases        (Android / app version control releases)
-- =============================================================================

BEGIN;

DO $$
DECLARE
  target_tables TEXT[] := ARRAY[
    'support_ticket_messages',
    'feedback_tickets',
    'audit_logs',
    'file_acl',
    'folder_acl',
    'group_acl',
    'group_admin_requests',
    'workspace_group_members',
    'workspace_groups',
    'workspace_transfers',
    'device_tasks',
    'device_storage',
    'files',
    'folders',
    'devices',
    'workspace_members',
    'roles',
    'workspaces'
  ];
  existing_tables TEXT[];
  stmt TEXT;
BEGIN
  SELECT array_agg(format('%I', t))
  INTO existing_tables
  FROM unnest(target_tables) AS t
  WHERE to_regclass('public.' || t) IS NOT NULL;

  IF existing_tables IS NOT NULL AND array_length(existing_tables, 1) > 0 THEN
    stmt := 'TRUNCATE TABLE ' || array_to_string(existing_tables, ', ') || ' RESTART IDENTITY CASCADE;';
    EXECUTE stmt;
  END IF;
END $$;

COMMIT;
