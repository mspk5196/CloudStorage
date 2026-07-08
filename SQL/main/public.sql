/*
 Navicat Premium Dump SQL

 Source Server         : POSTGRE_LOCAL
 Source Server Type    : PostgreSQL
 Source Server Version : 180003 (180003)
 Source Host           : localhost:5432
 Source Catalog        : cloudstorage
 Source Schema         : public

 Target Server Type    : PostgreSQL
 Target Server Version : 180003 (180003)
 File Encoding         : 65001

 Date: 07/07/2026 16:07:16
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
-- Sequence structure for audit_logs_id_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "public"."audit_logs_id_seq";
CREATE SEQUENCE "public"."audit_logs_id_seq" 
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
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of activity_logs
-- ----------------------------
INSERT INTO "public"."activity_logs" VALUES (1, 4, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'CREATE', 'WORKSPACE', 4, NULL, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."activity_logs" VALUES (2, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'CREATE', 'WORKSPACE', 5, NULL, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."activity_logs" VALUES (3, 6, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'CREATE', 'WORKSPACE', 6, NULL, '2026-07-07 14:08:14.726476');

-- ----------------------------
-- Table structure for audit_logs
-- ----------------------------
DROP TABLE IF EXISTS "public"."audit_logs";
CREATE TABLE "public"."audit_logs" (
  "id" int4 NOT NULL DEFAULT nextval('audit_logs_id_seq'::regclass),
  "workspace_id" int4,
  "auth_user_id" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "action" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "item_type" varchar(50) COLLATE "pg_catalog"."default",
  "item_id" int4,
  "item_name" varchar(255) COLLATE "pg_catalog"."default",
  "ip_address" varchar(255) COLLATE "pg_catalog"."default",
  "status_code" int4,
  "details" jsonb,
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "user_email" varchar(255) COLLATE "pg_catalog"."default"
)
;

-- ----------------------------
-- Records of audit_logs
-- ----------------------------
INSERT INTO "public"."audit_logs" VALUES (1, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'PUT /api/workspaces/5/acl/4/3', 'ACL', 4, NULL, '::1', 200, NULL, '2026-07-07 13:47:53.467766+05:30', NULL);
INSERT INTO "public"."audit_logs" VALUES (2, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'PUT /api/workspaces/5/acl/4/3', 'ACL', 4, NULL, '::1', 200, NULL, '2026-07-07 13:47:56.671246+05:30', NULL);
INSERT INTO "public"."audit_logs" VALUES (3, 5, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'PATCH /api/files/workspace/5/56', 'FILE', 56, NULL, '::1', 200, NULL, '2026-07-07 14:04:12.19164+05:30', NULL);
INSERT INTO "public"."audit_logs" VALUES (4, 5, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'POST /api/files/workspace/5/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-07 14:21:55.407034+05:30', 'mspkapps100@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (5, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/5/58', 'FILE', 58, 'easyappicon-icons-1775576473204.zip (in test)', NULL, 200, NULL, '2026-07-07 14:22:21.581268+05:30', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (6, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/workspaces/5/acl/file/57/link', 'ACL', 57, NULL, '::1', 200, NULL, '2026-07-07 14:23:17.295741+05:30', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (7, 6, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'POST /api/workspaces/6/members/', 'WORKSPACE', 6, NULL, '::1', 201, NULL, '2026-07-07 14:24:22.75904+05:30', 'mspkapps100@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (8, 6, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'DELETE /api/workspaces/6/members/mspkapps100@gmail.com', 'WORKSPACE', 6, NULL, '::1', 200, NULL, '2026-07-07 14:24:33.589377+05:30', 'mspkapps100@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (9, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/workspaces/5/members/', 'WORKSPACE', 5, NULL, '::1', 201, NULL, '2026-07-07 14:25:33.240585+05:30', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (10, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/workspaces/5/members/', 'WORKSPACE', 5, NULL, '::1', 400, NULL, '2026-07-07 14:29:09.769852+05:30', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (11, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/workspaces/5/members/', 'WORKSPACE', 5, NULL, '::1', 201, NULL, '2026-07-07 14:29:18.96792+05:30', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (12, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/workspaces/5/members/f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'WORKSPACE', 5, NULL, '::1', 200, NULL, '2026-07-07 14:29:27.99368+05:30', 'ks4606132@gmail.com');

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
  "last_scan_at" timestamp(6),
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of device_storage
-- ----------------------------
INSERT INTO "public"."device_storage" VALUES (1, 1, 'M:\Cloud', 103594188800, 49574072320, 0, '2026-07-06 20:42:54.659', '2026-07-06 08:58:37.525576', '2026-07-06 08:58:37.525576');
INSERT INTO "public"."device_storage" VALUES (989, 2, 'M:\Cloud', 103594188800, 49574207488, 0, '2026-07-07 16:07:00.333', '2026-07-07 09:08:30.257932', '2026-07-07 09:08:30.257932');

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
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "error_message" text COLLATE "pg_catalog"."default",
  "completed_at" timestamptz(6),
  "progress_percent" int4 DEFAULT 0,
  "transferred_bytes" int8 DEFAULT 0,
  "total_bytes" int8 DEFAULT 0
)
;

-- ----------------------------
-- Records of device_tasks
-- ----------------------------
INSERT INTO "public"."device_tasks" VALUES (1, 1, 'DOWNLOAD_FILE', '{"size": 223378, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\68b8667d3cb68e36eb958c3146e56f26", "targetPath": "android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 08:58:57.970079', '2026-07-06 08:58:57.970079', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (2, 1, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-07-06 08:59:09.649747', '2026-07-06 08:59:09.649747', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (3, 1, 'DOWNLOAD_FILE', '{"size": 223378, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\5c945623cb1d8b1fa83116cdc06e997e", "targetPath": "test/android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 09:04:26.42459', '2026-07-06 09:04:26.42459', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (4, 1, 'RENAME_FILE', '{"newName": "android_devoloper_profile-removebg1.png", "oldPath": "test/android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 09:30:06.95118', '2026-07-06 09:30:06.95118', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (5, 1, 'DOWNLOAD_FILE', '{"size": 60054728, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\d880ef782ebf84867afbfb484b9e3d60", "targetPath": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 09:57:06.738956', '2026-07-06 09:57:06.738956', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (6, 1, 'DELETE_FILE', '{"path": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 09:57:17.501056', '2026-07-06 09:57:17.501056', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (7, 1, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1783312374681_9", "sourcePath": "test/android_devoloper_profile-removebg1.png"}', 'COMPLETED', '2026-07-06 10:02:54.683274', '2026-07-06 10:02:54.683274', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (8, 1, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1783312392511_9", "sourcePath": "test/android_devoloper_profile-removebg1.png"}', 'COMPLETED', '2026-07-06 10:03:12.511947', '2026-07-06 10:03:12.511947', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (9, 1, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1783312398741_8", "sourcePath": "android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 10:03:18.742031', '2026-07-06 10:03:18.742031', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (10, 1, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1783312576897_8", "sourcePath": "android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 10:06:16.898417', '2026-07-06 10:06:16.898417', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (11, 1, 'DOWNLOAD_FILE', '{"size": 329995, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\b98dd66f60add1861e808def20ae5854", "targetPath": "test/receipt_for26.pdf"}', 'COMPLETED', '2026-07-06 10:06:28.493989', '2026-07-06 10:06:28.493989', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (12, 1, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1783312595027_10", "sourcePath": "test/receipt_for26.pdf"}', 'COMPLETED', '2026-07-06 10:06:35.029086', '2026-07-06 10:06:35.029086', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (13, 1, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1783313702124_8", "sourcePath": "android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 10:25:02.126603', '2026-07-06 10:25:02.126603', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (14, 1, 'RENAME_FILE', '{"newName": "android_devoloper_profile-removebg.png", "oldPath": "test/android_devoloper_profile-removebg1.png"}', 'COMPLETED', '2026-07-06 14:00:07.730434', '2026-07-06 14:00:07.730434', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (15, 1, 'DOWNLOAD_FILE', '{"size": 19373, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\2d635854c2ff08384afd394fb1d4f808", "targetPath": "test/ats_resume.docx"}', 'COMPLETED', '2026-07-06 14:00:13.421568', '2026-07-06 14:00:13.421568', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (16, 1, 'DELETE_FILE', '{"path": "test/ats_resume.docx"}', 'COMPLETED', '2026-07-06 14:00:28.357617', '2026-07-06 14:00:28.357617', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (17, 1, 'DOWNLOAD_FILE', '{"size": 70952, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\6af0a936ff75d86eb7a274acbbfc6af7", "targetPath": "test/certificate.jpg"}', 'COMPLETED', '2026-07-06 14:21:38.100537', '2026-07-06 14:21:38.100537', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (18, 1, 'DOWNLOAD_FILE', '{"size": 2315790, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\945d14f17c69d873ba93db5e78ef9802", "targetPath": "test/notebookfancontrol.1.6.3.setup.exe"}', 'COMPLETED', '2026-07-06 14:27:03.957447', '2026-07-06 14:27:03.957447', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (19, 1, 'DOWNLOAD_FILE', '{"size": 60054728, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\392fa5a0327cde71e4ac404d2276d59e", "targetPath": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 14:27:29.380252', '2026-07-06 14:27:29.380252', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (20, 1, 'DELETE_FILE', '{"path": "test/notebookfancontrol.1.6.3.setup.exe"}', 'COMPLETED', '2026-07-06 14:27:54.238695', '2026-07-06 14:27:54.238695', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (21, 1, 'DELETE_FILE', '{"path": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 14:28:06.632957', '2026-07-06 14:28:06.632957', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (22, 1, 'CREATE_FOLDER', '{"path": "test/nest"}', 'COMPLETED', '2026-07-06 14:30:09.688425', '2026-07-06 14:30:09.688425', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (23, 1, 'DELETE_FOLDER', '{"path": "test/nest"}', 'COMPLETED', '2026-07-06 14:30:23.250624', '2026-07-06 14:30:23.250624', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (24, 1, 'DELETE_FILE', '{"path": "test/android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 15:06:08.761057', '2026-07-06 15:06:08.761057', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (25, 1, 'DELETE_FILE', '{"path": "test/certificate.jpg"}', 'COMPLETED', '2026-07-06 15:06:11.042256', '2026-07-06 15:06:11.042256', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (26, 1, 'DELETE_FILE', '{"path": "test/receipt_for26.pdf"}', 'COMPLETED', '2026-07-06 15:06:12.687923', '2026-07-06 15:06:12.687923', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (28, 1, 'DELETE_FILE', '{"path": "test/android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 15:09:19.282609', '2026-07-06 15:09:19.282609', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (29, 1, 'DELETE_FILE', '{"path": "test/certificate.jpg"}', 'COMPLETED', '2026-07-06 15:09:21.046073', '2026-07-06 15:09:21.046073', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (30, 1, 'DELETE_FILE', '{"path": "test/receipt_for26.pdf"}', 'COMPLETED', '2026-07-06 15:09:22.040381', '2026-07-06 15:09:22.040381', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (32, 1, 'DELETE_FILE', '{"path": "test/Anthropic.claude-code-2.1.128@win32-x64.vsix"}', 'COMPLETED', '2026-07-06 15:17:20.029027', '2026-07-06 15:17:20.029027', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (33, 1, 'DELETE_FILE', '{"path": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 15:17:21.759835', '2026-07-06 15:17:21.759835', NULL, NULL, 100, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (27, 1, 'DOWNLOAD_FILE', '{"size": 82975595, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\8d5fda0e777220bd19dbc1a99d1f12c7", "targetPath": "test/Anthropic.claude-code-2.1.128@win32-x64.vsix"}', 'COMPLETED', '2026-07-06 15:06:50.821553', '2026-07-06 15:21:46.870985', NULL, NULL, 100, 82975595, 82975595);
INSERT INTO "public"."device_tasks" VALUES (31, 1, 'DOWNLOAD_FILE', '{"size": 60054728, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\0f855869579cc38b8420e78a0fc177a3", "targetPath": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 15:09:33.288534', '2026-07-06 15:21:47.654877', NULL, NULL, 100, 60054728, 60054728);
INSERT INTO "public"."device_tasks" VALUES (54, 2, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-07-07 11:03:26.653215', '2026-07-07 11:03:26.653215', NULL, '2026-07-07 11:03:30.406315+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (39, 1, 'DOWNLOAD_FILE', '{"size": 77568669, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\9d90e89330d5b7be71716fc4512f7dca", "targetPath": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:35:03.042402', '2026-07-06 15:35:06.396539', NULL, '2026-07-06 15:35:06.427303+05:30', 100, 77568669, 77568669);
INSERT INTO "public"."device_tasks" VALUES (40, 1, 'DELETE_FILE', '{"path": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:40:16.623377', '2026-07-06 15:40:16.623377', NULL, '2026-07-06 15:40:20.963102+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (44, 1, 'DOWNLOAD_FILE', '{"size": 3046033, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\f283bd72e755271c2bd81f259c268fc8", "targetPath": "Profile_Verification_Instructions.pdf"}', 'COMPLETED', '2026-07-06 15:41:10.154293', '2026-07-06 15:41:11.085796', NULL, '2026-07-06 15:41:11.100846+05:30', 100, 3046033, 3046033);
INSERT INTO "public"."device_tasks" VALUES (51, 1, 'DOWNLOAD_FILE', '{"size": 77568669, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\12e1c7617c03bd1fe0bbe0502de7213e", "targetPath": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:42:56.692179', '2026-07-06 15:43:01.37463', NULL, '2026-07-06 15:43:01.389265+05:30', 100, 77568669, 77568669);
INSERT INTO "public"."device_tasks" VALUES (41, 1, 'DOWNLOAD_FILE', '{"size": 77568669, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\7854af73c270e1acf77c63917ffcf8f8", "targetPath": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:40:29.256299', '2026-07-06 15:40:31.422273', NULL, '2026-07-06 15:40:31.438775+05:30', 100, 77568669, 77568669);
INSERT INTO "public"."device_tasks" VALUES (34, 1, 'DOWNLOAD_FILE', '{"size": 60054728, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\1eb9c1c1cb00e6b7d11a226e87f6e2df", "targetPath": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 15:22:38.506781', '2026-07-06 15:32:46.306969', NULL, '2026-07-06 15:32:46.316703+05:30', 100, 60054728, 60054728);
INSERT INTO "public"."device_tasks" VALUES (35, 1, 'DELETE_FILE', '{"path": "test/windowsdesktop-runtime-10.0.6-win-x64.exe"}', 'COMPLETED', '2026-07-06 15:29:31.440764', '2026-07-06 15:29:31.440764', NULL, '2026-07-06 15:32:46.345209+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (36, 1, 'DOWNLOAD_FILE', '{"size": 77568669, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\b42f0445311884127e9d4a089261201b", "targetPath": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:30:30.219525', '2026-07-06 15:32:46.638866', NULL, '2026-07-06 15:32:46.650887+05:30', 100, 77568669, 77568669);
INSERT INTO "public"."device_tasks" VALUES (45, 1, 'DOWNLOAD_FILE', '{"size": 887208, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\f71560e279d11e759a2e95dc69f163cf", "targetPath": "TaskApp.sql"}', 'COMPLETED', '2026-07-06 15:41:10.331523', '2026-07-06 15:41:11.124097', NULL, '2026-07-06 15:41:11.153944+05:30', 100, 887208, 887208);
INSERT INTO "public"."device_tasks" VALUES (37, 1, 'DELETE_FILE', '{"path": "android_devoloper_profile-removebg.png"}', 'COMPLETED', '2026-07-06 15:34:33.905978', '2026-07-06 15:34:33.905978', NULL, '2026-07-06 15:34:35.916178+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (42, 1, 'DOWNLOAD_FILE', '{"size": 174118, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\dc6914682f9e4fcdcf8b68060528966d", "targetPath": "nonacademic1_db (1).sql"}', 'COMPLETED', '2026-07-06 15:41:09.67817', '2026-07-06 15:41:10.930031', NULL, '2026-07-06 15:41:10.953473+05:30', 100, 174118, 174118);
INSERT INTO "public"."device_tasks" VALUES (38, 1, 'DELETE_FILE', '{"path": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:34:38.626909', '2026-07-06 15:34:38.626909', NULL, '2026-07-06 15:34:40.921434+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (46, 1, 'DELETE_FILE', '{"path": "nonacademic1_db (1).sql"}', 'COMPLETED', '2026-07-06 15:41:15.485832', '2026-07-06 15:41:15.485832', NULL, '2026-07-06 15:41:15.915441+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (43, 1, 'DOWNLOAD_FILE', '{"size": 329995, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\e504b029a255e4f017f80153d2301601", "targetPath": "receipt_for26.pdf"}', 'COMPLETED', '2026-07-06 15:41:09.894711', '2026-07-06 15:41:11.023151', NULL, '2026-07-06 15:41:11.033257+05:30', 100, 329995, 329995);
INSERT INTO "public"."device_tasks" VALUES (47, 1, 'DELETE_FILE', '{"path": "Profile_Verification_Instructions.pdf"}', 'COMPLETED', '2026-07-06 15:41:16.888792', '2026-07-06 15:41:16.888792', NULL, '2026-07-06 15:41:20.932194+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (48, 1, 'DELETE_FILE', '{"path": "receipt_for26.pdf"}', 'COMPLETED', '2026-07-06 15:41:18.571226', '2026-07-06 15:41:18.571226', NULL, '2026-07-06 15:41:20.943062+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (49, 1, 'DELETE_FILE', '{"path": "TaskApp.sql"}', 'COMPLETED', '2026-07-06 15:41:19.608894', '2026-07-06 15:41:19.608894', NULL, '2026-07-06 15:41:20.953221+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (50, 1, 'DELETE_FILE', '{"path": "test/EVS Feb 2026.rar"}', 'COMPLETED', '2026-07-06 15:42:41.638114', '2026-07-06 15:42:41.638114', NULL, '2026-07-06 15:42:45.913385+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (57, 2, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_shared_dl_1783405583174_56", "sourcePath": "test/aws-credit-slip.pdf"}', 'COMPLETED', '2026-07-07 11:56:23.174958', '2026-07-07 11:56:25.368439', NULL, '2026-07-07 11:56:25.391328+05:30', 100, 41991, 41991);
INSERT INTO "public"."device_tasks" VALUES (52, 2, 'DOWNLOAD_FILE', '{"size": 438128, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\cef34c4a6d388bbaa8b55b72bf12fe2f", "targetPath": "AGN HSS&HSC Import.xlsx"}', 'COMPLETED', '2026-07-07 09:09:07.279267', '2026-07-07 09:09:10.34474', NULL, '2026-07-07 09:09:10.738089+05:30', 100, 438128, 438128);
INSERT INTO "public"."device_tasks" VALUES (53, 2, 'DELETE_FILE', '{"path": "AGN HSS&HSC Import.xlsx"}', 'COMPLETED', '2026-07-07 11:02:51.406728', '2026-07-07 11:02:51.406728', NULL, '2026-07-07 11:02:55.343595+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (56, 2, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_shared_dl_1783405569141_56", "sourcePath": "test/aws-credit-slip.pdf"}', 'COMPLETED', '2026-07-07 11:56:09.142669', '2026-07-07 11:56:10.373612', NULL, '2026-07-07 11:56:10.42084+05:30', 100, 41991, 41991);
INSERT INTO "public"."device_tasks" VALUES (55, 2, 'DOWNLOAD_FILE', '{"size": 41991, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\c088fbd0383295785f166e7d324dbf9f", "targetPath": "test/aws-credit-slip.pdf"}', 'COMPLETED', '2026-07-07 11:16:52.911324', '2026-07-07 11:16:55.371454', NULL, '2026-07-07 11:16:55.386183+05:30', 100, 41991, 41991);
INSERT INTO "public"."device_tasks" VALUES (58, 2, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_shared_dl_1783406197565_56", "sourcePath": "test/aws-credit-slip.pdf"}', 'COMPLETED', '2026-07-07 12:06:37.567892', '2026-07-07 12:06:40.369409', NULL, '2026-07-07 12:06:40.411742+05:30', 100, 41991, 41991);
INSERT INTO "public"."device_tasks" VALUES (59, 2, 'RENAME_FILE', '{"newName": "aws-credit-sli.pdf", "oldPath": "test/aws-credit-slip.pdf"}', 'COMPLETED', '2026-07-07 14:04:12.183384', '2026-07-07 14:04:12.183384', NULL, '2026-07-07 14:04:15.349006+05:30', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (60, 2, 'DOWNLOAD_FILE', '{"size": 4328131, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\531530fdf340609a4432750775b8e229", "targetPath": "test/easyappicon-icons-1775576473204.zip"}', 'COMPLETED', '2026-07-07 14:21:55.390971', '2026-07-07 14:22:00.429085', NULL, '2026-07-07 14:22:00.451039+05:30', 100, 4328131, 4328131);
INSERT INTO "public"."device_tasks" VALUES (61, 2, 'DELETE_FILE', '{"path": "test/easyappicon-icons-1775576473204.zip"}', 'COMPLETED', '2026-07-07 14:22:21.577505', '2026-07-07 14:22:21.577505', NULL, '2026-07-07 14:22:25.28028+05:30', 0, 0, 0);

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
  "last_seen" timestamp(6),
  "device_token" varchar(255) COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of devices
-- ----------------------------
INSERT INTO "public"."devices" VALUES (2, '770fb780-3885-47da-b913-cfaa9d2fed95', 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'MSPK', 'WINDOWS', 'ONLINE', '2026-07-07 16:07:00.302826', 'dt_215897cf246f968030196706872342fcd9399f857e8cf0f47727cdb2d3cd9916', '2026-07-07 09:08:30.257932', '2026-07-07 09:08:30.257932');
INSERT INTO "public"."devices" VALUES (1, 'b18e6c11-4940-4c33-b9d6-7716fc5d351f', 4, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'MSPK', 'WINDOWS', 'OFFLINE', '2026-07-06 20:42:54.617573', 'dt_be85d145d253fbf5da00ad4817e43efb8c2780bfa8c49a4c55022afb6304acae', '2026-07-06 08:58:37.525576', '2026-07-06 08:58:37.525576');

-- ----------------------------
-- Table structure for file_acl
-- ----------------------------
DROP TABLE IF EXISTS "public"."file_acl";
CREATE TABLE "public"."file_acl" (
  "id" int8 NOT NULL DEFAULT nextval('file_acl_id_seq'::regclass),
  "file_id" int8 NOT NULL,
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "access_level" varchar(50) COLLATE "pg_catalog"."default" NOT NULL DEFAULT 'READ'::character varying,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "email" varchar(255) COLLATE "pg_catalog"."default"
)
;

-- ----------------------------
-- Records of file_acl
-- ----------------------------
INSERT INTO "public"."file_acl" VALUES (1, 55, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'FULL', '2026-07-07 09:12:55.805486', NULL);
INSERT INTO "public"."file_acl" VALUES (2, 55, 5, 'mspkapps100@gmail.com', 'READ', '2026-07-07 11:01:23.637064', 'mspkapps100@gmail.com');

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
  "last_modified_at" timestamp(6),
  "deleted_at" timestamp(6),
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "link_share_id" uuid,
  "link_access_level" varchar(10) COLLATE "pg_catalog"."default",
  "link_enabled" bool DEFAULT false
)
;

-- ----------------------------
-- Records of files
-- ----------------------------
INSERT INTO "public"."files" VALUES (1, 4, NULL, 1, 'MSPK_APPS_LOGO.jpg', 'jpg', 'application/octet-stream', 27562, '4de5d55a27ace415977bc6015a911be2ec52767538b9c3894f921543d7f4ea33', 'test3/MSPK_APPS_LOGO.jpg', 'DELETED', '2026-07-04 15:12:48', '2026-07-06 09:01:07.857218', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 08:58:37.686072', '2026-07-06 08:58:37.686072', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (2, 4, NULL, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '57cab147a30e9feb0725dd3b6fb40901b473d6ca5b72d91d1a54523a1279049f', 'test3/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-04 15:29:18', '2026-07-06 09:01:07.857218', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 08:58:37.686072', '2026-07-06 08:58:37.686072', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (3, 4, NULL, 1, 'header.jpg', 'jpg', 'application/octet-stream', 270520, '2e72593bbcb31408792473329a78d8bf454da814b13bdb84301468d20d66533d', 'test3/header.jpg', 'DELETED', '2026-07-04 15:31:08', '2026-07-06 09:01:07.857218', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 08:58:37.686072', '2026-07-06 08:58:37.686072', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (8, 4, NULL, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, 'c1c7507c972522765e242e6b962c3b83d1593510060d30a549c71508d8957d2c', 'android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:01:07', '2026-07-06 14:00:28.356779', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:57:17.635164', '2026-07-06 14:00:17.687981', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (52, 4, NULL, 1, 'Profile_Verification_Instructions.pdf', 'pdf', 'application/octet-stream', 3046033, '21df4af0c822fcf4bc2d716d7979232a795ea94590ef1a54267cf8f7ddda4f52', 'Profile_Verification_Instructions.pdf', 'DELETED', '2026-07-06 15:41:11', '2026-07-06 15:41:16.88781', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:41:10.151389', '2026-07-06 15:41:15.922548', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (11, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 14:00:28.356779', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:00:12.593592', '2026-07-06 14:00:17.687981', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (53, 4, NULL, 1, 'TaskApp.sql', 'sql', 'application/octet-stream', 887208, '9f6fe54881e445881d1e94fa3f566d933645a91c1788b5bee2eb132d7a0b9656', 'TaskApp.sql', 'DELETED', '2026-07-06 15:41:11', '2026-07-06 15:41:19.607874', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:41:10.32979', '2026-07-06 15:41:15.922548', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (5, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 09:30:07.714751', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:04:27.595129', '2026-07-06 09:29:37.714778', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (12, 4, 1, 1, 'ats_resume.docx', 'docx', 'application/octet-stream', 19373, '95f9f81308d79ebf8990c8290952cca49af0545d0bedde40dcc7bec0a65dc4b7', 'test/ats_resume.docx', 'DELETED', '2026-07-06 14:00:17', '2026-07-06 14:00:28.356779', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:00:17.687981', '2026-07-06 14:00:17.687981', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (10, 4, 1, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'cf5374ccdfb1079efc52100dc35b08e445cc36ffcc6d66f1c3ba6b92d1f108f2', 'test/receipt_for26.pdf', 'DELETED', '2026-07-06 10:06:32', '2026-07-06 14:00:28.356779', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 10:06:32.586415', '2026-07-06 14:00:17.687981', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (4, 4, NULL, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, 'c1c7507c972522765e242e6b962c3b83d1593510060d30a549c71508d8957d2c', 'android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:01:07', '2026-07-06 09:57:17.50018', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:01:07.834835', '2026-07-06 09:57:08.17198', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (6, 4, 1, 1, 'android_devoloper_profile-removebg1.png', 'png', 'application/octet-stream', 223378, 'dedadd2fcca48c21de8d744956338def15ab36383b697912595fd864089a5520', 'test/android_devoloper_profile-removebg1.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 09:57:17.50018', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:30:07.709854', '2026-07-06 09:57:08.17198', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (7, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 60054728, '82ec1d01cb18d68efdeb61d93032a60fd3cc07bcc7922dcb226ebd4217760f1c', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 09:57:07', '2026-07-06 09:57:17.50018', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:57:07.716703', '2026-07-06 09:57:08.17198', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (50, 4, NULL, 1, 'nonacademic1_db (1).sql', 'sql', 'application/octet-stream', 174118, 'ba255641aa9f6da988700c4bbf88cd7b109c7eafe8ba5a04b5293d962d1243f9', 'nonacademic1_db (1).sql', 'DELETED', '2026-07-06 15:41:10', '2026-07-06 15:41:15.483362', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:41:09.672931', '2026-07-06 15:41:11.161813', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (9, 4, 1, 1, 'android_devoloper_profile-removebg1.png', 'png', 'application/octet-stream', 223378, 'dedadd2fcca48c21de8d744956338def15ab36383b697912595fd864089a5520', 'test/android_devoloper_profile-removebg1.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 14:00:12.605858', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:57:17.635164', '2026-07-06 14:00:07.714629', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (14, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 14:27:54.237741', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:00:32.584074', '2026-07-06 14:27:37.714555', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (16, 4, 1, 1, 'certificate.jpg', 'jpg', 'application/octet-stream', 70952, 'd7a360756215cf0751e6ff0a6a403a14cde0034225984fd4a3650267970813d1', 'test/certificate.jpg', 'DELETED', '2026-07-06 14:21:42', '2026-07-06 14:27:54.237741', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:21:42.589422', '2026-07-06 14:27:37.714555', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (17, 4, 1, 1, 'notebookfancontrol.1.6.3.setup.exe', 'exe', 'application/octet-stream', 2315790, 'd1f2932ec85365f7595ccc0efc5cdc72bfab1995d3bbf9b79c5ba3cbdfc73c3c', 'test/notebookfancontrol.1.6.3.setup.exe', 'DELETED', '2026-07-06 14:27:07', '2026-07-06 14:27:54.237741', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:07.71709', '2026-07-06 14:27:37.714555', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (15, 4, 1, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'cf5374ccdfb1079efc52100dc35b08e445cc36ffcc6d66f1c3ba6b92d1f108f2', 'test/receipt_for26.pdf', 'DELETED', '2026-07-06 10:06:32', '2026-07-06 14:27:54.237741', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:00:32.584074', '2026-07-06 14:27:37.714555', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (18, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 60054728, '82ec1d01cb18d68efdeb61d93032a60fd3cc07bcc7922dcb226ebd4217760f1c', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 14:27:32', '2026-07-06 14:27:54.237741', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:33.070932', '2026-07-06 14:27:37.714555', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (19, 4, NULL, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, 'c1c7507c972522765e242e6b962c3b83d1593510060d30a549c71508d8957d2c', 'android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:01:07', '2026-07-06 14:28:06.627549', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:57.57877', '2026-07-06 14:27:57.57877', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (13, 4, NULL, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, 'c1c7507c972522765e242e6b962c3b83d1593510060d30a549c71508d8957d2c', 'android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:01:07', '2026-07-06 14:27:54.237741', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:00:32.584074', '2026-07-06 14:27:37.714555', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (20, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 14:28:06.627549', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:57.57877', '2026-07-06 14:27:57.57877', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (21, 4, 1, 1, 'certificate.jpg', 'jpg', 'application/octet-stream', 70952, 'd7a360756215cf0751e6ff0a6a403a14cde0034225984fd4a3650267970813d1', 'test/certificate.jpg', 'DELETED', '2026-07-06 14:21:42', '2026-07-06 14:28:06.627549', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:57.57877', '2026-07-06 14:27:57.57877', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (22, 4, 1, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'cf5374ccdfb1079efc52100dc35b08e445cc36ffcc6d66f1c3ba6b92d1f108f2', 'test/receipt_for26.pdf', 'DELETED', '2026-07-06 10:06:32', '2026-07-06 14:28:06.627549', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:57.57877', '2026-07-06 14:27:57.57877', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (23, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 60054728, '82ec1d01cb18d68efdeb61d93032a60fd3cc07bcc7922dcb226ebd4217760f1c', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 14:27:32', '2026-07-06 14:28:06.627549', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:27:57.57877', '2026-07-06 14:27:57.57877', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (51, 4, NULL, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'f676ec5adaa5ffedc1b4cd631b141f47c796f010494ca3bec6c58b6bb9d9008f', 'receipt_for26.pdf', 'DELETED', '2026-07-06 15:41:11', '2026-07-06 15:41:18.569243', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:41:09.892465', '2026-07-06 15:41:15.922548', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (31, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 15:16:48.199238', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:09:36.222812', '2026-07-06 15:16:36.252686', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (32, 4, 1, 1, 'certificate.jpg', 'jpg', 'application/octet-stream', 70952, 'd7a360756215cf0751e6ff0a6a403a14cde0034225984fd4a3650267970813d1', 'test/certificate.jpg', 'DELETED', '2026-07-06 14:21:42', '2026-07-06 15:16:48.199238', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:09:36.222812', '2026-07-06 15:16:36.252686', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (33, 4, 1, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'cf5374ccdfb1079efc52100dc35b08e445cc36ffcc6d66f1c3ba6b92d1f108f2', 'test/receipt_for26.pdf', 'DELETED', '2026-07-06 10:06:32', '2026-07-06 15:16:48.199238', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:09:36.222812', '2026-07-06 15:16:36.252686', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (36, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 60054728, '82ec1d01cb18d68efdeb61d93032a60fd3cc07bcc7922dcb226ebd4217760f1c', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:17:22', '2026-07-06 15:17:27.358666', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:17:22.468706', '2026-07-06 15:17:22.468706', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (28, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 15:09:19.281148', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:06:36.208284', '2026-07-06 15:09:06.263566', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (29, 4, 1, 1, 'certificate.jpg', 'jpg', 'application/octet-stream', 70952, 'd7a360756215cf0751e6ff0a6a403a14cde0034225984fd4a3650267970813d1', 'test/certificate.jpg', 'DELETED', '2026-07-06 14:21:42', '2026-07-06 15:09:21.044534', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:06:36.208284', '2026-07-06 15:09:06.263566', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (30, 4, 1, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'cf5374ccdfb1079efc52100dc35b08e445cc36ffcc6d66f1c3ba6b92d1f108f2', 'test/receipt_for26.pdf', 'DELETED', '2026-07-06 10:06:32', '2026-07-06 15:09:22.039498', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:06:36.208284', '2026-07-06 15:09:06.263566', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (25, 4, 1, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '67ced62cef9f9ab2555966f664163396677366b0ca9fcdc2f448599b1daf637e', 'test/android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:04:27', '2026-07-06 15:06:08.759329', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:28:07.588575', '2026-07-06 15:06:06.272398', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (26, 4, 1, 1, 'certificate.jpg', 'jpg', 'application/octet-stream', 70952, 'd7a360756215cf0751e6ff0a6a403a14cde0034225984fd4a3650267970813d1', 'test/certificate.jpg', 'DELETED', '2026-07-06 14:21:42', '2026-07-06 15:06:11.041415', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:28:07.588575', '2026-07-06 15:06:06.272398', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (38, 4, 1, 1, 'Anthropic.claude-code-2.1.128@win32-x64.vsix', 'vsix', 'application/octet-stream', 0, '8dc40e8d4efc79d80433997985e6adf2447d66293d83f1b3ac53eec2cb7e7b7d', 'test/Anthropic.claude-code-2.1.128@win32-x64.vsix', 'DELETED', '2026-07-06 15:18:06', '2026-07-06 15:18:08.093748', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:18:06.141425', '2026-07-06 15:18:06.141425', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (39, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 60054728, '82ec1d01cb18d68efdeb61d93032a60fd3cc07bcc7922dcb226ebd4217760f1c', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:29:31', '2026-07-06 15:29:31.439081', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:22:41.305549', '2026-07-06 15:29:31.413274', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (40, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 37158912, '786238992115d4539aef1eacdf5ea8e318c7098e34821780b7742ca1610e474a', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:29:36', '2026-07-06 15:29:36.42614', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:29:36.14251', '2026-07-06 15:29:36.14251', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (27, 4, 1, 1, 'receipt_for26.pdf', 'pdf', 'application/octet-stream', 329995, 'cf5374ccdfb1079efc52100dc35b08e445cc36ffcc6d66f1c3ba6b92d1f108f2', 'test/receipt_for26.pdf', 'DELETED', '2026-07-06 10:06:32', '2026-07-06 15:06:12.687304', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:28:07.588575', '2026-07-06 15:06:06.272398', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (34, 4, 1, 1, 'Anthropic.claude-code-2.1.128@win32-x64.vsix', 'vsix', 'application/octet-stream', 82975595, 'b4a3c6ebae2b701fbb59500d6555d9bfc3a48837ae21786b8790847fd0f96741', 'test/Anthropic.claude-code-2.1.128@win32-x64.vsix', 'DELETED', '2026-07-06 15:17:16', '2026-07-06 15:17:20.02553', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:16:48.188327', '2026-07-06 15:17:17.244034', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (35, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 60054728, '82ec1d01cb18d68efdeb61d93032a60fd3cc07bcc7922dcb226ebd4217760f1c', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:17:17', '2026-07-06 15:17:21.758679', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:16:48.188327', '2026-07-06 15:17:17.244034', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (43, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 23789568, 'cc03ac7c1d4ac23873546bf9f9e208aeca075ff95d4985cd55691196e6015437', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:30:36', '2026-07-06 15:30:36.942602', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:30:36.148009', '2026-07-06 15:30:36.148009', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (24, 4, NULL, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, 'c1c7507c972522765e242e6b962c3b83d1593510060d30a549c71508d8957d2c', 'android_devoloper_profile-removebg.png', 'DELETED', '2026-07-06 09:01:07', '2026-07-06 15:34:33.904575', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 14:28:07.588575', '2026-07-06 15:34:06.218699', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (37, 4, 1, 1, 'Anthropic.claude-code-2.1.128@win32-x64.vsix', 'vsix', 'application/octet-stream', 17825792, '09b50c71868ff0b8d204e52794f154e9ede5094cae89fa065cfbe7ce4578d942', 'test/Anthropic.claude-code-2.1.128@win32-x64.vsix', 'DELETED', '2026-07-06 15:17:36', '2026-07-06 15:17:37.304828', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:17:36.141767', '2026-07-06 15:17:36.141767', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (41, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 29687808, '839d2a9a9520bf3174f657a1929949881170a5ec17550567e80e4d7cb65755d1', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:30:06', '2026-07-06 15:30:06.64813', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:30:06.253279', '2026-07-06 15:30:06.253279', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (42, 4, 1, 1, 'EVS Feb 2026.rar', 'rar', 'application/octet-stream', 77568669, 'a4ed6580418ac95c1b229df67d36eff2175eefeb0bfbf482f94656083e76350f', 'test/EVS Feb 2026.rar', 'DELETED', '2026-07-06 15:32:46', '2026-07-06 15:34:38.625067', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:30:32.012861', '2026-07-06 15:34:36.147296', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (44, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 33947648, 'ab14f84c799271fa3f8e6e547ef6a921222e0b8a3c47ed675337792f1aa61028', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:31:06', '2026-07-06 15:31:07.787703', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:31:06.256988', '2026-07-06 15:31:06.256988', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (45, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 58720256, '94598b5dd6a64c7ada21b3c2785a876d636116cc361051bbfad8fd1d7bd20ce0', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:31:36', '2026-07-06 15:31:36.704061', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:31:36.144968', '2026-07-06 15:31:36.144968', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (58, 5, 4, 2, 'easyappicon-icons-1775576473204.zip', 'zip', 'application/octet-stream', 4328131, '45d7a8585ab5209ee96996797a437cb490847e913ac37a2ed07518a73117f39d', 'test/easyappicon-icons-1775576473204.zip', 'DELETED', '2026-07-07 14:22:00', '2026-07-07 14:22:21.575771', 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', '2026-07-07 14:21:55.399336', '2026-07-07 14:22:00.471314', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (46, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 56492032, '3a649ce6e6243704146e3fb4a34ba13b066e288600dd45a7383490444179d59a', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:32:06', '2026-07-06 15:32:07.04714', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:32:06.143139', '2026-07-06 15:32:06.143139', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (57, 5, 4, 2, 'aws-credit-sli.pdf', 'pdf', 'application/octet-stream', 41991, '474a800310978ab041e333042b99fd8fc3621c4f94999d8c9b0e782e5a3c02a2', 'test/aws-credit-sli.pdf', 'ACTIVE', '2026-07-07 11:16:55', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 14:04:15.381909', '2026-07-07 16:07:00.385724', '3dfe954f-5dba-4b5a-bd7f-1fa020f3b53e', 'READ', 't');
INSERT INTO "public"."files" VALUES (47, 4, 1, 1, 'windowsdesktop-runtime-10.0.6-win-x64.exe', 'exe', 'application/octet-stream', 52297728, '9fcd3164d2104ed264d7be31e18f14d1df1cd251ac83edecaaea303acc6598a7', 'test/windowsdesktop-runtime-10.0.6-win-x64.exe', 'DELETED', '2026-07-06 15:32:36', '2026-07-06 15:32:36.83599', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:32:36.147105', '2026-07-06 15:32:36.147105', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (55, 5, NULL, 2, 'AGN HSS&HSC Import.xlsx', 'xlsx', 'application/octet-stream', 438128, 'a05517b9b781be0c5317ea524f91cdd75548f8bb8cdf9f34bac140a7bea80b23', 'AGN HSS&HSC Import.xlsx', 'DELETED', '2026-07-07 09:09:10', '2026-07-07 11:02:51.40535', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 09:09:07.28429', '2026-07-07 11:02:30.382821', 'ebde9405-3361-461a-aead-4bb401f243b6', NULL, 'f');
INSERT INTO "public"."files" VALUES (49, 4, 1, 1, 'EVS Feb 2026.rar', 'rar', 'application/octet-stream', 77568669, 'a4ed6580418ac95c1b229df67d36eff2175eefeb0bfbf482f94656083e76350f', 'test/EVS Feb 2026.rar', 'DELETED', '2026-07-06 15:40:31', '2026-07-06 15:42:41.634794', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:40:29.253766', '2026-07-06 15:42:36.147784', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (56, 5, 4, 2, 'aws-credit-slip.pdf', 'pdf', 'application/octet-stream', 41991, '51c9e715bed120f7315b3a0d3579b3ca2e7f3757b677d0bfb50c39391da7f30a', 'test/aws-credit-slip.pdf', 'DELETED', '2026-07-07 11:16:55', '2026-07-07 14:04:15.390581', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 11:16:52.921881', '2026-07-07 14:04:00.38354', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (54, 4, 1, 1, 'EVS Feb 2026.rar', 'rar', 'application/octet-stream', 77568669, 'a4ed6580418ac95c1b229df67d36eff2175eefeb0bfbf482f94656083e76350f', 'test/EVS Feb 2026.rar', 'ACTIVE', '2026-07-06 15:43:01', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:42:56.684448', '2026-07-06 20:42:54.849398', NULL, NULL, 'f');
INSERT INTO "public"."files" VALUES (48, 4, 1, 1, 'EVS Feb 2026.rar', 'rar', 'application/octet-stream', 77568669, 'a4ed6580418ac95c1b229df67d36eff2175eefeb0bfbf482f94656083e76350f', 'test/EVS Feb 2026.rar', 'DELETED', '2026-07-06 15:35:06', '2026-07-06 15:40:16.621255', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 15:35:06.146268', '2026-07-06 15:40:06.25144', NULL, NULL, 'f');

-- ----------------------------
-- Table structure for folder_acl
-- ----------------------------
DROP TABLE IF EXISTS "public"."folder_acl";
CREATE TABLE "public"."folder_acl" (
  "id" int8 NOT NULL DEFAULT nextval('folder_acl_id_seq'::regclass),
  "folder_id" int8 NOT NULL,
  "workspace_id" int8 NOT NULL,
  "auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "access_level" varchar(20) COLLATE "pg_catalog"."default" NOT NULL,
  "storage_limit_bytes" int8,
  "granted_by" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "email" varchar(255) COLLATE "pg_catalog"."default"
)
;

-- ----------------------------
-- Records of folder_acl
-- ----------------------------
INSERT INTO "public"."folder_acl" VALUES (1, 1, 4, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'FULL', 10485760, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 09:56:23.867242', '2026-07-06 09:56:23.867242', NULL);
INSERT INTO "public"."folder_acl" VALUES (2, 1, 4, '718eeda8-6ff1-4791-9f20-5e5594689793', 'READ', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 13:59:54.187329', '2026-07-06 13:59:54.187329', NULL);
INSERT INTO "public"."folder_acl" VALUES (3, 4, 5, 'mspkapps100@gmail.com', 'WRITE', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 11:03:40.190958', '2026-07-07 13:47:55.548466', 'mspkapps100@gmail.com');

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
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "link_share_id" uuid,
  "link_access_level" varchar(10) COLLATE "pg_catalog"."default",
  "link_enabled" bool DEFAULT false
)
;

-- ----------------------------
-- Records of folders
-- ----------------------------
INSERT INTO "public"."folders" VALUES (1, 4, 1, NULL, 'test', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 08:59:09.642595', '2026-07-06 08:59:09.642595', NULL, NULL, 'f');
INSERT INTO "public"."folders" VALUES (4, 5, 2, NULL, 'test', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 11:03:26.647218', '2026-07-07 11:03:26.647218', 'd92a9d46-4a6b-44d2-99b0-38bc64a97190', NULL, 'f');

-- ----------------------------
-- Table structure for permissions
-- ----------------------------
DROP TABLE IF EXISTS "public"."permissions";
CREATE TABLE "public"."permissions" (
  "id" int8 NOT NULL DEFAULT nextval('permissions_id_seq'::regclass),
  "code" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "name" varchar(255) COLLATE "pg_catalog"."default" NOT NULL,
  "description" text COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of permissions
-- ----------------------------
INSERT INTO "public"."permissions" VALUES (1, 'MANAGE_WORKSPACE', 'Manage Workspace', 'Manage workspace settings', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (2, 'MANAGE_MEMBERS', 'Manage Members', 'Invite and remove members', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (3, 'MANAGE_ROLES', 'Manage Roles', 'Create and modify roles', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (4, 'MANAGE_DEVICES', 'Manage Devices', 'Manage storage devices', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (5, 'VIEW_FILES', 'View Files', 'View files and folders', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (6, 'UPLOAD_FILES', 'Upload Files', 'Upload files', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (7, 'DOWNLOAD_FILES', 'Download Files', 'Download files', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (8, 'DELETE_FILES', 'Delete Files', 'Delete files', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (9, 'CREATE_FOLDER', 'Create Folder', 'Create folders', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (10, 'DELETE_FOLDER', 'Delete Folder', 'Delete folders', '2026-07-04 16:07:44.512755');
INSERT INTO "public"."permissions" VALUES (11, 'SHARE_FILES', 'Share Files', 'Share files and folders', '2026-07-04 16:07:44.512755');

-- ----------------------------
-- Table structure for role_permissions
-- ----------------------------
DROP TABLE IF EXISTS "public"."role_permissions";
CREATE TABLE "public"."role_permissions" (
  "id" int8 NOT NULL DEFAULT nextval('role_permissions_id_seq'::regclass),
  "role_id" int8 NOT NULL,
  "permission_id" int8 NOT NULL,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of role_permissions
-- ----------------------------
INSERT INTO "public"."role_permissions" VALUES (1, 1, 1, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (2, 1, 2, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (3, 1, 3, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (4, 1, 4, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (5, 1, 5, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (6, 1, 6, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (7, 1, 7, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (8, 1, 8, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (9, 1, 9, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (10, 1, 10, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (11, 1, 11, '2026-07-06 08:57:36.069423');
INSERT INTO "public"."role_permissions" VALUES (12, 3, 5, '2026-07-06 10:26:53.607833');
INSERT INTO "public"."role_permissions" VALUES (13, 3, 7, '2026-07-06 10:26:53.607833');
INSERT INTO "public"."role_permissions" VALUES (14, 4, 1, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (15, 4, 2, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (16, 4, 3, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (17, 4, 4, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (18, 4, 5, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (19, 4, 6, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (20, 4, 7, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (21, 4, 8, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (22, 4, 9, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (23, 4, 10, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (24, 4, 11, '2026-07-07 09:07:55.499349');
INSERT INTO "public"."role_permissions" VALUES (25, 5, 1, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (26, 5, 2, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (27, 5, 3, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (28, 5, 4, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (29, 5, 5, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (30, 5, 6, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (31, 5, 7, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (32, 5, 8, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (33, 5, 9, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (34, 5, 10, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (35, 5, 11, '2026-07-07 14:08:14.726476');
INSERT INTO "public"."role_permissions" VALUES (36, 6, 5, '2026-07-07 14:24:22.750295');
INSERT INTO "public"."role_permissions" VALUES (37, 6, 7, '2026-07-07 14:24:22.750295');
INSERT INTO "public"."role_permissions" VALUES (38, 7, 5, '2026-07-07 14:25:33.222989');
INSERT INTO "public"."role_permissions" VALUES (39, 7, 7, '2026-07-07 14:25:33.222989');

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
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of roles
-- ----------------------------
INSERT INTO "public"."roles" VALUES (1, 4, 'Owner', 'Full workspace control', 'f', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 08:57:36.069423', '2026-07-06 08:57:36.069423');
INSERT INTO "public"."roles" VALUES (3, 4, 'Member', 'Default member role', 't', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-06 10:26:53.607833', '2026-07-06 10:26:53.607833');
INSERT INTO "public"."roles" VALUES (4, 5, 'Owner', 'Full workspace control', 'f', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 09:07:55.499349', '2026-07-07 09:07:55.499349');
INSERT INTO "public"."roles" VALUES (5, 6, 'Owner', 'Full workspace control', 'f', 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', '2026-07-07 14:08:14.726476', '2026-07-07 14:08:14.726476');
INSERT INTO "public"."roles" VALUES (6, 6, 'Member', 'Default member role', 't', 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', '2026-07-07 14:24:22.750295', '2026-07-07 14:24:22.750295');
INSERT INTO "public"."roles" VALUES (7, 5, 'Member', 'Default member role', 't', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-07-07 14:25:33.222989', '2026-07-07 14:25:33.222989');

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
  "expires_at" timestamp(6) NOT NULL,
  "accepted_at" timestamp(6),
  "accepted_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default",
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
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
  "joined_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "name" varchar(255) COLLATE "pg_catalog"."default",
  "email" varchar(255) COLLATE "pg_catalog"."default"
)
;

-- ----------------------------
-- Records of workspace_members
-- ----------------------------
INSERT INTO "public"."workspace_members" VALUES (2, 4, '718eeda8-6ff1-4791-9f20-5e5594689793', 3, '2026-07-06 10:26:53.607833', '2026-07-06 10:26:53.607833', '2026-07-06 10:26:53.607833', 'PRANESH KARTHI M S', 'praneshkarthims@gmail.com');
INSERT INTO "public"."workspace_members" VALUES (1, 4, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 1, '2026-07-06 08:57:36.069423', '2026-07-06 08:57:36.069423', '2026-07-06 08:57:36.069423', 'User', 'test@gmail.com');
INSERT INTO "public"."workspace_members" VALUES (3, 5, 'a98c7da7-8919-4752-81b1-6eb52313f629', 4, '2026-07-07 09:07:55.499349', '2026-07-07 09:07:55.499349', '2026-07-07 09:07:55.499349', 'mspk', 'ks4606132@gmail.com');
INSERT INTO "public"."workspace_members" VALUES (4, 6, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 5, '2026-07-07 14:08:14.726476', '2026-07-07 14:08:14.726476', '2026-07-07 14:08:14.726476', NULL, NULL);
INSERT INTO "public"."workspace_members" VALUES (7, 5, 'mspkapps100@gmail.com', 7, '2026-07-07 14:29:18.933673', '2026-07-07 14:29:18.933673', '2026-07-07 14:29:18.933673', NULL, 'mspkapps100@gmail.com');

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
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of workspaces
-- ----------------------------
INSERT INTO "public"."workspaces" VALUES (4, '727bf431-b9db-4ad9-a37e-2ab305f09ce3', 'MyHome', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'ACTIVE', '2026-07-06 08:57:36.069423', '2026-07-06 08:57:36.069423');
INSERT INTO "public"."workspaces" VALUES (5, 'cb76b67c-aa1b-42e5-9d8d-39d6df633a26', 'MyHome', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'ACTIVE', '2026-07-07 09:07:55.499349', '2026-07-07 09:07:55.499349');
INSERT INTO "public"."workspaces" VALUES (6, 'ed4e51f9-2146-44a9-9f84-c383f829ff38', 'test2', NULL, 'f83efb41-c0c9-4db8-9f13-c4caf105e23b', 'ACTIVE', '2026-07-07 14:08:14.726476', '2026-07-07 14:08:14.726476');

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."activity_logs_id_seq"
OWNED BY "public"."activity_logs"."id";
SELECT setval('"public"."activity_logs_id_seq"', 3, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."audit_logs_id_seq"
OWNED BY "public"."audit_logs"."id";
SELECT setval('"public"."audit_logs_id_seq"', 12, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."device_storage_id_seq"
OWNED BY "public"."device_storage"."id";
SELECT setval('"public"."device_storage_id_seq"', 1682, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."device_tasks_id_seq"
OWNED BY "public"."device_tasks"."id";
SELECT setval('"public"."device_tasks_id_seq"', 61, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."devices_id_seq"
OWNED BY "public"."devices"."id";
SELECT setval('"public"."devices_id_seq"', 2, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."file_acl_id_seq"
OWNED BY "public"."file_acl"."id";
SELECT setval('"public"."file_acl_id_seq"', 2, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."files_id_seq"
OWNED BY "public"."files"."id";
SELECT setval('"public"."files_id_seq"', 58, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."folder_acl_id_seq"
OWNED BY "public"."folder_acl"."id";
SELECT setval('"public"."folder_acl_id_seq"', 3, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."folders_id_seq"
OWNED BY "public"."folders"."id";
SELECT setval('"public"."folders_id_seq"', 4, true);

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
SELECT setval('"public"."role_permissions_id_seq"', 39, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."roles_id_seq"
OWNED BY "public"."roles"."id";
SELECT setval('"public"."roles_id_seq"', 7, true);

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
SELECT setval('"public"."workspace_members_id_seq"', 7, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."workspaces_id_seq"
OWNED BY "public"."workspaces"."id";
SELECT setval('"public"."workspaces_id_seq"', 6, true);

-- ----------------------------
-- Primary Key structure for table activity_logs
-- ----------------------------
ALTER TABLE "public"."activity_logs" ADD CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table audit_logs
-- ----------------------------
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table device_storage
-- ----------------------------
ALTER TABLE "public"."device_storage" ADD CONSTRAINT "unique_device_id" UNIQUE ("device_id");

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
-- Uniques structure for table files
-- ----------------------------
ALTER TABLE "public"."files" ADD CONSTRAINT "files_link_share_id_key" UNIQUE ("link_share_id");

-- ----------------------------
-- Primary Key structure for table files
-- ----------------------------
ALTER TABLE "public"."files" ADD CONSTRAINT "files_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table folder_acl
-- ----------------------------
ALTER TABLE "public"."folder_acl" ADD CONSTRAINT "folder_acl_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table folders
-- ----------------------------
ALTER TABLE "public"."folders" ADD CONSTRAINT "folders_link_share_id_key" UNIQUE ("link_share_id");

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
-- Foreign Keys structure for table audit_logs
-- ----------------------------
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces" ("id") ON DELETE CASCADE ON UPDATE NO ACTION;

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
