/*
 Navicat Premium Dump SQL

 Source Server         : LocalCloudStorage
 Source Server Type    : PostgreSQL
 Source Server Version : 160015 (160015)
 Source Host           : localhost:5435
 Source Catalog        : cloudstorage
 Source Schema         : public

 Target Server Type    : PostgreSQL
 Target Server Version : 160015 (160015)
 File Encoding         : 65001

 Date: 14/09/2026 20:34:13
*/


-- ----------------------------
-- Sequence structure for activity_logs_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."activity_logs_id_seq";
CREATE SEQUENCE "public"."activity_logs_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for connector_releases_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."connector_releases_id_seq";
CREATE SEQUENCE "public"."connector_releases_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 2147483647
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for device_storage_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."device_storage_id_seq";
CREATE SEQUENCE "public"."device_storage_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for device_tasks_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."device_tasks_id_seq";
CREATE SEQUENCE "public"."device_tasks_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for devices_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."devices_id_seq";
CREATE SEQUENCE "public"."devices_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for feedback_ticket_messages_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."feedback_ticket_messages_id_seq";
CREATE SEQUENCE "public"."feedback_ticket_messages_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 2147483647
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for feedback_tickets_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."feedback_tickets_id_seq";
CREATE SEQUENCE "public"."feedback_tickets_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 2147483647
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for file_acl_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."file_acl_id_seq";
CREATE SEQUENCE "public"."file_acl_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for files_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."files_id_seq";
CREATE SEQUENCE "public"."files_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for folder_acl_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."folder_acl_id_seq";
CREATE SEQUENCE "public"."folder_acl_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for folders_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."folders_id_seq";
CREATE SEQUENCE "public"."folders_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for permissions_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."permissions_id_seq";
CREATE SEQUENCE "public"."permissions_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for role_permissions_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."role_permissions_id_seq";
CREATE SEQUENCE "public"."role_permissions_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for roles_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."roles_id_seq";
CREATE SEQUENCE "public"."roles_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for workspace_invitations_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."workspace_invitations_id_seq";
CREATE SEQUENCE "public"."workspace_invitations_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for workspace_members_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."workspace_members_id_seq";
CREATE SEQUENCE "public"."workspace_members_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for workspaces_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."workspaces_id_seq";
CREATE SEQUENCE "public"."workspaces_id_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Table structure for activity_logs
-- ----------------------------
DROP TABLE IF EXISTS "public"."activity_logs";
CREATE TABLE "public"."activity_logs" (
  "id" int8 NOT NULL DEFAULT nextval('activity_logs_id_seq'::regclass),
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "action" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "entity_type" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "entity_id" int8,
  "metadata" jsonb,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of activity_logs
-- ----------------------------

-- ----------------------------
-- Table structure for connector_releases
-- ----------------------------
DROP TABLE IF EXISTS "public"."connector_releases";
CREATE TABLE "public"."connector_releases" (
  "id" int4 NOT NULL DEFAULT nextval('connector_releases_id_seq'::regclass),
  "version" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
  "release_notes" text COLLATE "pg_catalog"."default",
  "file_path" text COLLATE "pg_catalog"."default" NOT NULL,
  "file_size" int8 DEFAULT 0,
  "is_latest" bool DEFAULT true,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of connector_releases
-- ----------------------------

-- ----------------------------
-- Table structure for device_storage
-- ----------------------------
DROP TABLE IF EXISTS "public"."device_storage";
CREATE TABLE "public"."device_storage" (
  "id" int8 NOT NULL DEFAULT nextval('device_storage_id_seq'::regclass),
  "device_id" int8 NOT NULL,
  "storage_path" text COLLATE "pg_catalog"."default" NOT NULL,
  "total_space" int8 NOT NULL DEFAULT 0,
  "used_space" int8 NOT NULL DEFAULT 0,
  "free_space" int8 NOT NULL DEFAULT 0,
  "last_scan_at" timestamptz(6),
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of device_storage
-- ----------------------------

-- ----------------------------
-- Table structure for device_tasks
-- ----------------------------
DROP TABLE IF EXISTS "public"."device_tasks";
CREATE TABLE "public"."device_tasks" (
  "id" int8 NOT NULL DEFAULT nextval('device_tasks_id_seq'::regclass),
  "device_id" int8 NOT NULL,
  "action" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
  "payload" jsonb NOT NULL,
  "status" varchar(50) COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'PENDING'::character varying,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of device_tasks
-- ----------------------------

-- ----------------------------
-- Table structure for devices
-- ----------------------------
DROP TABLE IF EXISTS "public"."devices";
CREATE TABLE "public"."devices" (
  "id" int8 NOT NULL DEFAULT nextval('devices_id_seq'::regclass),
  "uuid" char(36) COLLATE "pg_catalog"."default" NOT NULL,
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "device_name" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "os_type" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'OFFLINE'::character varying,
  "last_seen" timestamptz(6),
  "device_token" varchar(255) COLLATE "pg_catalog"."default",
  "storage_path" text COLLATE "pg_catalog"."default",
  "total_storage_bytes" int8 DEFAULT 0,
  "used_space" int8 DEFAULT 0,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of devices
-- ----------------------------

-- ----------------------------
-- Table structure for feedback_ticket_messages
-- ----------------------------
DROP TABLE IF EXISTS "public"."feedback_ticket_messages";
CREATE TABLE "public"."feedback_ticket_messages" (
  "id" int4 NOT NULL DEFAULT nextval('feedback_ticket_messages_id_seq'::regclass),
  "ticket_id" int4 NOT NULL,
  "sender_type" varchar(20) COLLATE "pg_catalog"."default" NOT NULL,
  "sender_id" varchar(255) COLLATE "pg_catalog"."default",
  "sender_name" varchar(255) COLLATE "pg_catalog"."default",
  "sender_email" varchar(255) COLLATE "pg_catalog"."default",
  "message" text COLLATE "pg_catalog"."default" NOT NULL,
  "attachments" jsonb DEFAULT '[]'::jsonb,
  "email_ref_id" varchar(50) COLLATE "pg_catalog"."default",
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of feedback_ticket_messages
-- ----------------------------

-- ----------------------------
-- Table structure for feedback_tickets
-- ----------------------------
DROP TABLE IF EXISTS "public"."feedback_tickets";
CREATE TABLE "public"."feedback_tickets" (
  "id" int4 NOT NULL DEFAULT nextval('feedback_tickets_id_seq'::regclass),
  "auth_user_id" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "user_email" varchar(255) COLLATE "pg_catalog"."default",
  "user_name" varchar(255) COLLATE "pg_catalog"."default",
  "category" varchar(50) COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'GENERAL'::character varying,
  "priority" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'NORMAL'::character varying,
  "subject" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default" NOT NULL,
  "workspace_id" int4,
  "attachment_path" text COLLATE "pg_catalog"."default",
  "attachment_name" varchar(255) COLLATE "pg_catalog"."default",
  "attachment_size" int8,
  "attachment_mime" varchar(100) COLLATE "pg_catalog"."default",
  "system_info" jsonb,
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'OPEN'::character varying,
  "ref_id" varchar(50) COLLATE "pg_catalog"."default",
  "thread_id" varchar(100) COLLATE "pg_catalog"."default",
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of feedback_tickets
-- ----------------------------
INSERT INTO "public"."feedback_tickets" VALUES (1, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'ks4606132@gmail.com', 'mspk', 'BUG_REPORT', 'NORMAL', 'test', 'test', NULL, NULL, NULL, NULL, NULL, '{"language": "en-US", "platform": "Win32", "viewport": "1536x730", "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36", "submittedAt": "2026-09-14T13:42:11.512Z", "screenResolution": "1536x864"}', 'OPEN', NULL, NULL, '2026-09-14 13:42:15.76868+00', '2026-09-14 13:42:15.76868+00');
INSERT INTO "public"."feedback_tickets" VALUES (2, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'ks4606132@gmail.com', 'mspk', 'BUG_REPORT', 'NORMAL', 'test', 'test', NULL, NULL, NULL, NULL, NULL, '{"language": "en-US", "platform": "Win32", "viewport": "1536x730", "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36", "submittedAt": "2026-09-14T13:46:28.640Z", "screenResolution": "1536x864"}', 'OPEN', NULL, NULL, '2026-09-14 13:46:33.248805+00', '2026-09-14 13:46:33.248805+00');
INSERT INTO "public"."feedback_tickets" VALUES (3, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'ks4606132@gmail.com', 'mspk', 'BUG_REPORT', 'NORMAL', 'test', 'test', NULL, NULL, NULL, NULL, NULL, '{"language": "en-US", "platform": "Win32", "viewport": "1536x730", "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36", "submittedAt": "2026-09-14T14:51:20.515Z", "screenResolution": "1536x864"}', 'OPEN', NULL, NULL, '2026-09-14 14:51:25.657545+00', '2026-09-14 14:51:25.657545+00');

-- ----------------------------
-- Table structure for file_acl
-- ----------------------------
DROP TABLE IF EXISTS "public"."file_acl";
CREATE TABLE "public"."file_acl" (
  "id" int8 NOT NULL DEFAULT nextval('file_acl_id_seq'::regclass),
  "file_id" int8 NOT NULL,
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "access_level" varchar(20) COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'READ'::character varying,
  "granted_by" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of file_acl
-- ----------------------------

-- ----------------------------
-- Table structure for files
-- ----------------------------
DROP TABLE IF EXISTS "public"."files";
CREATE TABLE "public"."files" (
  "id" int8 NOT NULL DEFAULT nextval('files_id_seq'::regclass),
  "workspace_id" int8 NOT NULL,
  "folder_id" int8,
  "device_id" int8 NOT NULL,
  "file_name" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "file_extension" varchar(50) COLLATE "pg_catalog"."default",
  "mime_type" varchar(255) COLLATE "pg_catalog"."default",
  "file_size" int8 NOT NULL,
  "file_hash" varchar(255) COLLATE "pg_catalog"."default",
  "relative_path" text COLLATE "pg_catalog"."default" NOT NULL,
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVE'::character varying,
  "last_modified_at" timestamptz(6),
  "deleted_at" timestamptz(6),
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of files
-- ----------------------------

-- ----------------------------
-- Table structure for folder_acl
-- ----------------------------
DROP TABLE IF EXISTS "public"."folder_acl";
CREATE TABLE "public"."folder_acl" (
  "id" int8 NOT NULL DEFAULT nextval('folder_acl_id_seq'::regclass),
  "folder_id" int8 NOT NULL,
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "access_level" varchar(20) COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'READ'::character varying,
  "storage_limit_bytes" int8,
  "granted_by" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of folder_acl
-- ----------------------------

-- ----------------------------
-- Table structure for folders
-- ----------------------------
DROP TABLE IF EXISTS "public"."folders";
CREATE TABLE "public"."folders" (
  "id" int8 NOT NULL DEFAULT nextval('folders_id_seq'::regclass),
  "workspace_id" int8 NOT NULL,
  "device_id" int8,
  "parent_folder_id" int8,
  "name" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of folders
-- ----------------------------

-- ----------------------------
-- Table structure for permissions
-- ----------------------------
DROP TABLE IF EXISTS "public"."permissions";
CREATE TABLE "public"."permissions" (
  "id" int8 NOT NULL DEFAULT nextval('permissions_id_seq'::regclass),
  "code" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "name" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of permissions
-- ----------------------------
INSERT INTO "public"."permissions" VALUES (1, 'MANAGE_WORKSPACE', 'Manage Workspace', 'Manage workspace settings', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (2, 'MANAGE_MEMBERS', 'Manage Members', 'Invite and remove members', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (3, 'MANAGE_ROLES', 'Manage Roles', 'Create and modify roles', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (4, 'MANAGE_DEVICES', 'Manage Devices', 'Manage storage devices', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (5, 'VIEW_FILES', 'View Files', 'View files and folders', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (6, 'UPLOAD_FILES', 'Upload Files', 'Upload files', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (7, 'DOWNLOAD_FILES', 'Download Files', 'Download files', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (8, 'DELETE_FILES', 'Delete Files', 'Delete files', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (9, 'CREATE_FOLDER', 'Create Folder', 'Create folders', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (10, 'DELETE_FOLDER', 'Delete Folder', 'Delete folders', '2026-09-14 13:38:35.065243+00');
INSERT INTO "public"."permissions" VALUES (11, 'SHARE_FILES', 'Share Files', 'Share files and folders', '2026-09-14 13:38:35.065243+00');

-- ----------------------------
-- Table structure for role_permissions
-- ----------------------------
DROP TABLE IF EXISTS "public"."role_permissions";
CREATE TABLE "public"."role_permissions" (
  "id" int8 NOT NULL DEFAULT nextval('role_permissions_id_seq'::regclass),
  "role_id" int8 NOT NULL,
  "permission_id" int8 NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of role_permissions
-- ----------------------------

-- ----------------------------
-- Table structure for roles
-- ----------------------------
DROP TABLE IF EXISTS "public"."roles";
CREATE TABLE "public"."roles" (
  "id" int8 NOT NULL DEFAULT nextval('roles_id_seq'::regclass),
  "workspace_id" int8 NOT NULL,
  "name" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "is_default" bool DEFAULT false,
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of roles
-- ----------------------------

-- ----------------------------
-- Table structure for user_profiles
-- ----------------------------
DROP TABLE IF EXISTS "public"."user_profiles";
CREATE TABLE "public"."user_profiles" (
  "auth_user_id" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "secondary_email" varchar(255) COLLATE "pg_catalog"."default",
  "secondary_email_token" varchar(255) COLLATE "pg_catalog"."default",
  "secondary_mail_verified" bool DEFAULT false
)
;

-- ----------------------------
-- Records of user_profiles
-- ----------------------------

-- ----------------------------
-- Table structure for workspace_invitations
-- ----------------------------
DROP TABLE IF EXISTS "public"."workspace_invitations";
CREATE TABLE "public"."workspace_invitations" (
  "id" int8 NOT NULL DEFAULT nextval('workspace_invitations_id_seq'::regclass),
  "uuid" char(36) COLLATE "pg_catalog"."default" NOT NULL,
  "workspace_id" int8 NOT NULL,
  "email" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "role_id" int8 NOT NULL,
  "token" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'PENDING'::character varying,
  "expires_at" timestamptz(6) NOT NULL,
  "accepted_at" timestamptz(6),
  "accepted_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default",
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of workspace_invitations
-- ----------------------------

-- ----------------------------
-- Table structure for workspace_members
-- ----------------------------
DROP TABLE IF EXISTS "public"."workspace_members";
CREATE TABLE "public"."workspace_members" (
  "id" int8 NOT NULL DEFAULT nextval('workspace_members_id_seq'::regclass),
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "role_id" int8 NOT NULL,
  "joined_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of workspace_members
-- ----------------------------

-- ----------------------------
-- Table structure for workspaces
-- ----------------------------
DROP TABLE IF EXISTS "public"."workspaces";
CREATE TABLE "public"."workspaces" (
  "id" int8 NOT NULL DEFAULT nextval('workspaces_id_seq'::regclass),
  "uuid" char(36) COLLATE "pg_catalog"."default" NOT NULL,
  "name" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "owner_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVE'::character varying,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of workspaces
-- ----------------------------

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."activity_logs_id_seq"
OWNED BY "public"."activity_logs"."id";
SELECT setval('"public"."activity_logs_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."connector_releases_id_seq"
OWNED BY "public"."connector_releases"."id";
SELECT setval('"public"."connector_releases_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."device_storage_id_seq"
OWNED BY "public"."device_storage"."id";
SELECT setval('"public"."device_storage_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."device_tasks_id_seq"
OWNED BY "public"."device_tasks"."id";
SELECT setval('"public"."device_tasks_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."devices_id_seq"
OWNED BY "public"."devices"."id";
SELECT setval('"public"."devices_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."feedback_ticket_messages_id_seq"
OWNED BY "public"."feedback_ticket_messages"."id";
SELECT setval('"public"."feedback_ticket_messages_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."feedback_tickets_id_seq"
OWNED BY "public"."feedback_tickets"."id";
SELECT setval('"public"."feedback_tickets_id_seq"', 3, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."file_acl_id_seq"
OWNED BY "public"."file_acl"."id";
SELECT setval('"public"."file_acl_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."files_id_seq"
OWNED BY "public"."files"."id";
SELECT setval('"public"."files_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."folder_acl_id_seq"
OWNED BY "public"."folder_acl"."id";
SELECT setval('"public"."folder_acl_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."folders_id_seq"
OWNED BY "public"."folders"."id";
SELECT setval('"public"."folders_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."permissions_id_seq"
OWNED BY "public"."permissions"."id";
SELECT setval('"public"."permissions_id_seq"', 11, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."role_permissions_id_seq"
OWNED BY "public"."role_permissions"."id";
SELECT setval('"public"."role_permissions_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."roles_id_seq"
OWNED BY "public"."roles"."id";
SELECT setval('"public"."roles_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."workspace_invitations_id_seq"
OWNED BY "public"."workspace_invitations"."id";
SELECT setval('"public"."workspace_invitations_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."workspace_members_id_seq"
OWNED BY "public"."workspace_members"."id";
SELECT setval('"public"."workspace_members_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."workspaces_id_seq"
OWNED BY "public"."workspaces"."id";
SELECT setval('"public"."workspaces_id_seq"', 1, false);

-- ----------------------------
-- Primary Key structure for table activity_logs
-- ----------------------------
ALTER TABLE "public"."activity_logs" ADD CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table connector_releases
-- ----------------------------
ALTER TABLE "public"."connector_releases" ADD CONSTRAINT "connector_releases_version_key" UNIQUE ("version");

-- ----------------------------
-- Primary Key structure for table connector_releases
-- ----------------------------
ALTER TABLE "public"."connector_releases" ADD CONSTRAINT "connector_releases_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table device_storage
-- ----------------------------
ALTER TABLE "public"."device_storage" ADD CONSTRAINT "device_storage_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table device_tasks
-- ----------------------------
CREATE INDEX "idx_task_device_status" ON "public"."device_tasks" USING btree (
  "device_id" "pg_catalog"."int8_ops" ASC NULLS LAST,
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table device_tasks
-- ----------------------------
ALTER TABLE "public"."device_tasks" ADD CONSTRAINT "device_tasks_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table devices
-- ----------------------------
CREATE INDEX "idx_device_status" ON "public"."devices" USING btree (
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_device_token" ON "public"."devices" USING btree (
  "device_token" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_device_user" ON "public"."devices" USING btree (
  "auth_user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table devices
-- ----------------------------
ALTER TABLE "public"."devices" ADD CONSTRAINT "devices_uuid_key" UNIQUE ("uuid");
ALTER TABLE "public"."devices" ADD CONSTRAINT "devices_device_token_key" UNIQUE ("device_token");

-- ----------------------------
-- Primary Key structure for table devices
-- ----------------------------
ALTER TABLE "public"."devices" ADD CONSTRAINT "devices_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table feedback_ticket_messages
-- ----------------------------
CREATE INDEX "idx_feedback_ticket_messages_ticket_id" ON "public"."feedback_ticket_messages" USING btree (
  "ticket_id" "pg_catalog"."int4_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table feedback_ticket_messages
-- ----------------------------
ALTER TABLE "public"."feedback_ticket_messages" ADD CONSTRAINT "feedback_ticket_messages_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table feedback_tickets
-- ----------------------------
CREATE INDEX "idx_feedback_tickets_auth_user" ON "public"."feedback_tickets" USING btree (
  "auth_user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_feedback_tickets_status" ON "public"."feedback_tickets" USING btree (
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table feedback_tickets
-- ----------------------------
ALTER TABLE "public"."feedback_tickets" ADD CONSTRAINT "feedback_tickets_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table file_acl
-- ----------------------------
ALTER TABLE "public"."file_acl" ADD CONSTRAINT "file_acl_file_id_auth_user_id_key" UNIQUE ("file_id", "auth_user_id");

-- ----------------------------
-- Primary Key structure for table file_acl
-- ----------------------------
ALTER TABLE "public"."file_acl" ADD CONSTRAINT "file_acl_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table files
-- ----------------------------
CREATE INDEX "idx_file_folder" ON "public"."files" USING btree (
  "folder_id" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_file_status" ON "public"."files" USING btree (
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_file_workspace" ON "public"."files" USING btree (
  "workspace_id" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table files
-- ----------------------------
ALTER TABLE "public"."files" ADD CONSTRAINT "files_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table folder_acl
-- ----------------------------
ALTER TABLE "public"."folder_acl" ADD CONSTRAINT "folder_acl_folder_id_auth_user_id_key" UNIQUE ("folder_id", "auth_user_id");

-- ----------------------------
-- Primary Key structure for table folder_acl
-- ----------------------------
ALTER TABLE "public"."folder_acl" ADD CONSTRAINT "folder_acl_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table folders
-- ----------------------------
ALTER TABLE "public"."folders" ADD CONSTRAINT "folders_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table permissions
-- ----------------------------
ALTER TABLE "public"."permissions" ADD CONSTRAINT "permissions_code_key" UNIQUE ("code");

-- ----------------------------
-- Primary Key structure for table permissions
-- ----------------------------
ALTER TABLE "public"."permissions" ADD CONSTRAINT "permissions_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table role_permissions
-- ----------------------------
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_role_id_permission_id_key" UNIQUE ("role_id", "permission_id");

-- ----------------------------
-- Primary Key structure for table role_permissions
-- ----------------------------
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table roles
-- ----------------------------
ALTER TABLE "public"."roles" ADD CONSTRAINT "roles_workspace_id_name_key" UNIQUE ("workspace_id", "name");

-- ----------------------------
-- Primary Key structure for table roles
-- ----------------------------
ALTER TABLE "public"."roles" ADD CONSTRAINT "roles_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table user_profiles
-- ----------------------------
ALTER TABLE "public"."user_profiles" ADD CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("auth_user_id");

-- ----------------------------
-- Uniques structure for table workspace_invitations
-- ----------------------------
ALTER TABLE "public"."workspace_invitations" ADD CONSTRAINT "workspace_invitations_uuid_key" UNIQUE ("uuid");

-- ----------------------------
-- Primary Key structure for table workspace_invitations
-- ----------------------------
ALTER TABLE "public"."workspace_invitations" ADD CONSTRAINT "workspace_invitations_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table workspace_members
-- ----------------------------
ALTER TABLE "public"."workspace_members" ADD CONSTRAINT "workspace_members_workspace_id_auth_user_id_key" UNIQUE ("workspace_id", "auth_user_id");

-- ----------------------------
-- Primary Key structure for table workspace_members
-- ----------------------------
ALTER TABLE "public"."workspace_members" ADD CONSTRAINT "workspace_members_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table workspaces
-- ----------------------------
CREATE INDEX "idx_workspace_owner" ON "public"."workspaces" USING btree (
  "owner_auth_user_id" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_workspace_status" ON "public"."workspaces" USING btree (
  "status" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table workspaces
-- ----------------------------
ALTER TABLE "public"."workspaces" ADD CONSTRAINT "workspaces_uuid_key" UNIQUE ("uuid");

-- ----------------------------
-- Primary Key structure for table workspaces
-- ----------------------------
ALTER TABLE "public"."workspaces" ADD CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Foreign Keys structure for table activity_logs
-- ----------------------------
ALTER TABLE "public"."activity_logs" ADD CONSTRAINT "activity_logs_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table device_storage
-- ----------------------------
ALTER TABLE "public"."device_storage" ADD CONSTRAINT "device_storage_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "public"."devices" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table device_tasks
-- ----------------------------
ALTER TABLE "public"."device_tasks" ADD CONSTRAINT "device_tasks_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "public"."devices" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table devices
-- ----------------------------
ALTER TABLE "public"."devices" ADD CONSTRAINT "devices_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table feedback_ticket_messages
-- ----------------------------
ALTER TABLE "public"."feedback_ticket_messages" ADD CONSTRAINT "feedback_ticket_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."feedback_tickets" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table feedback_tickets
-- ----------------------------
ALTER TABLE "public"."feedback_tickets" ADD CONSTRAINT "feedback_tickets_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table file_acl
-- ----------------------------
ALTER TABLE "public"."file_acl" ADD CONSTRAINT "file_acl_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."file_acl" ADD CONSTRAINT "file_acl_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table files
-- ----------------------------
ALTER TABLE "public"."files" ADD CONSTRAINT "files_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "public"."devices" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."files" ADD CONSTRAINT "files_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "public"."folders" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "public"."files" ADD CONSTRAINT "files_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table folder_acl
-- ----------------------------
ALTER TABLE "public"."folder_acl" ADD CONSTRAINT "folder_acl_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "public"."folders" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."folder_acl" ADD CONSTRAINT "folder_acl_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table folders
-- ----------------------------
ALTER TABLE "public"."folders" ADD CONSTRAINT "folders_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "public"."devices" ("id") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "public"."folders" ADD CONSTRAINT "folders_parent_folder_id_fkey" FOREIGN KEY ("parent_folder_id") REFERENCES "public"."folders" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."folders" ADD CONSTRAINT "folders_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table role_permissions
-- ----------------------------
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table roles
-- ----------------------------
ALTER TABLE "public"."roles" ADD CONSTRAINT "roles_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table workspace_invitations
-- ----------------------------
ALTER TABLE "public"."workspace_invitations" ADD CONSTRAINT "workspace_invitations_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "public"."workspace_invitations" ADD CONSTRAINT "workspace_invitations_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table workspace_members
-- ----------------------------
ALTER TABLE "public"."workspace_members" ADD CONSTRAINT "workspace_members_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "public"."workspace_members" ADD CONSTRAINT "workspace_members_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;
