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

 Date: 15/09/2026 21:40:36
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
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of activity_logs
-- ----------------------------
INSERT INTO "public"."activity_logs" VALUES (4, 7, '718eeda8-6ff1-4791-9f20-5e5594689793', 'CREATE', 'WORKSPACE', 7, NULL, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."activity_logs" VALUES (5, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'CREATE', 'WORKSPACE', 8, NULL, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."activity_logs" VALUES (6, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'CREATE', 'WORKSPACE', 9, NULL, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."activity_logs" VALUES (7, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'CREATE', 'WORKSPACE', 10, NULL, '2026-09-15 15:25:14.219772');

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
INSERT INTO "public"."audit_logs" VALUES (27, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/devices/register', 'WORKSPACE', NULL, NULL, '::1', 201, NULL, '2026-07-26 12:45:06.243745+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (28, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-26 12:45:30.898639+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (29, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/60', 'FILE', 60, 'mspk_resume.pdf', NULL, 200, NULL, '2026-07-26 12:47:32.88238+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (30, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-26 12:47:36.231558+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (31, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/61', 'FILE', 61, 'mspk_resume.pdf', NULL, 200, NULL, '2026-07-26 12:53:03.978842+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (32, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-26 12:53:07.519911+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (33, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/62', 'FILE', 62, 'mspk_resume.pdf', NULL, 200, NULL, '2026-07-26 13:02:05.806397+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (34, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-26 13:02:12.554707+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (35, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/workspaces/8/folders/', 'FOLDER', NULL, NULL, '::1', 201, NULL, '2026-07-26 13:25:30.974989+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (36, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-26 13:25:44.021611+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (37, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/devices/register', 'WORKSPACE', NULL, NULL, '::1', 201, NULL, '2026-07-28 10:21:07.073831+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (38, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/65', 'FILE', 65, 'enc_4af8ca5cabdffbdfe381880017e0b710.dat', NULL, 200, NULL, '2026-07-28 10:21:37.573447+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (39, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/66', 'FILE', 66, 'enc_9d01a8fd8e3b509d67eae7b8786a8e02.dat', NULL, 200, NULL, '2026-07-28 10:21:37.701254+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (40, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-28 10:21:49.980556+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (41, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/69', 'FILE', 69, 'enc_1c504ef6130bf0e615b6ac5c864e5cb5.dat', NULL, 200, NULL, '2026-07-28 10:42:54.050545+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (42, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/workspaces/8/folders/100', 'FOLDER', 100, NULL, NULL, 200, NULL, '2026-07-28 10:42:57.426152+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (43, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/workspaces/8/folders/', 'FOLDER', NULL, NULL, '::1', 201, NULL, '2026-07-28 10:43:00.622856+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (44, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-28 10:43:04.599434+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (45, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/workspaces/8/folders/106', 'FOLDER', 106, NULL, NULL, 200, NULL, '2026-07-31 04:03:17.669722+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (46, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETE /api/files/workspace/8/71', 'FILE', 71, 'enc_29eb900877331d88c4f7160ee545ab33.dat', NULL, 200, NULL, '2026-07-31 04:03:19.554941+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (47, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-31 04:03:24.556713+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (48, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/workspaces/8/folders/', 'FOLDER', NULL, NULL, '::1', 201, NULL, '2026-07-31 04:03:43.425603+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (49, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 500, NULL, '2026-07-31 04:03:53.883054+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (50, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 500, NULL, '2026-07-31 04:04:03.511488+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (51, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-07-31 04:33:26.484917+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (52, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/72/move', 'FILE', 72, 'mspk_resume.pdf', NULL, 500, NULL, '2026-07-31 05:47:49.450089+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (53, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/72/move', 'FILE', 72, 'mspk_resume.pdf', NULL, 500, NULL, '2026-07-31 05:48:03.631741+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (54, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'POST /api/files/workspace/8/72/move', 'FILE', 72, 'mspk_resume.pdf (in test)', NULL, 200, NULL, '2026-07-31 05:53:27.93243+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (55, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/devices/register', 'WORKSPACE', NULL, NULL, '::1', 201, NULL, '2026-08-05 10:02:01.281681+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (56, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/files/workspace/9/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-08-05 10:04:24.570286+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (57, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/workspaces/9/folders/', 'FOLDER', NULL, NULL, '::1', 201, NULL, '2026-08-05 10:04:45.731293+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (58, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/files/workspace/9/74/copy', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', NULL, 200, NULL, '2026-08-05 10:05:02.488137+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (59, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/files/workspace/9/75/move', 'FILE', 75, 'TaskApp_User_Import_Template (3).xlsx (in test)', NULL, 200, NULL, '2026-08-05 10:05:13.804896+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (60, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/workspaces/9/folders/', 'FOLDER', NULL, NULL, '::ffff:10.150.251.189', 201, NULL, '2026-08-05 10:06:57.648434+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (61, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/devices/register', 'WORKSPACE', NULL, NULL, '::1', 201, NULL, '2026-09-13 14:04:10.091505+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (62, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/74', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', '::1', 500, NULL, '2026-09-13 14:18:47.9448+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (63, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/74', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', '::1', 500, NULL, '2026-09-13 14:18:59.204191+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (64, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/74', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', '::1', 500, NULL, '2026-09-13 14:33:36.329905+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (65, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/74', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', '::1', 500, NULL, '2026-09-13 14:34:13.683773+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (66, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/files/workspace/9/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-09-13 14:37:35.240891+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (67, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/76', 'FILE', 76, 'PRANESH KARTHI M S.pdf', '::1', 500, NULL, '2026-09-13 14:37:40.595258+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (68, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/74', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', '::1', 500, NULL, '2026-09-13 14:56:23.485343+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (69, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/76', 'FILE', 76, 'PRANESH KARTHI M S.pdf', '::1', 500, NULL, '2026-09-13 14:56:39.663616+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (70, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/74', 'FILE', 74, 'TaskApp_User_Import_Template (3).xlsx', '::1', 500, NULL, '2026-09-13 14:56:57.736554+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (71, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/76', 'FILE', 76, 'PRANESH KARTHI M S.pdf', '::1', 500, NULL, '2026-09-13 15:03:10.804718+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (72, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/76', 'FILE', 76, 'PRANESH KARTHI M S.pdf', '::ffff:127.0.0.1', 500, NULL, '2026-09-13 15:03:10.805182+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (73, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'POST /api/files/workspace/9/upload', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-09-13 15:41:13.898076+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (74, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/77', 'FILE', 77, 'PRANESH KARTHI M S.pdf', '::1', 500, NULL, '2026-09-13 15:41:24.837787+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (75, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETE /api/files/workspace/9/77', 'FILE', 77, 'PRANESH KARTHI M S.pdf', '::1', 200, NULL, '2026-09-13 16:05:02.876498+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (76, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Uploaded File', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-09-14 11:04:51.469543+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (77, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Share Link', 'ACCESS_CONTROL', 82, NULL, '::1', 200, NULL, '2026-09-14 12:32:59.725183+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (78, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Deleted File', 'FILE', 82, 'PRANESH KARTHI M S.pdf', '::1', 200, NULL, '2026-09-14 12:43:33.806727+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (79, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Uploaded File', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-09-14 12:43:40.089253+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (80, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Uploaded File', 'FILE', NULL, 'Uploaded File(s)', '::1', 200, NULL, '2026-09-14 12:44:05.66548+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (81, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Deleted File', 'FILE', 83, 'PRANESH KARTHI M S.pdf', '::1', 200, NULL, '2026-09-14 12:44:21.471167+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (82, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Deleted File', 'FILE', 83, NULL, '::1', 200, NULL, '2026-09-14 12:44:44.13631+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (83, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'Deleted Workspace', 'WORKSPACE', NULL, NULL, '::1', 200, NULL, '2026-09-14 12:44:57.218111+00', 'praneshkarthims@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (84, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Uploaded File', 'FILE', NULL, 'Uploaded File(s)', '::ffff:172.21.0.3', 200, NULL, '2026-09-15 09:06:01.926866+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (85, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Folder', 'FOLDER', NULL, NULL, '::ffff:172.21.0.3', 201, NULL, '2026-09-15 09:06:06.711757+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (87, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Deleted File', 'FILE', 84, 'PRANESH KARTHI M S.pdf', '::ffff:172.21.0.4', 200, NULL, '2026-09-15 14:20:11.410402+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (88, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Item', 'WORKSPACE', NULL, NULL, '::ffff:172.21.0.1', 201, NULL, '2026-09-15 15:25:39.09391+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (89, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Uploaded File', 'FILE', NULL, 'Uploaded File(s)', '::ffff:172.21.0.4', 200, NULL, '2026-09-15 15:26:19.818193+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (90, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Folder', 'FOLDER', NULL, NULL, '::ffff:172.21.0.4', 201, NULL, '2026-09-15 15:26:32.117584+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (91, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Item', 'ACCESS_CONTROL', 116, NULL, '::ffff:172.21.0.4', 200, NULL, '2026-09-15 15:26:54.394709+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (92, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Uploaded File', 'FILE', NULL, 'Uploaded File(s)', '::ffff:172.21.0.4', 200, NULL, '2026-09-15 15:44:43.863152+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (93, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Item', 'ACCESS_CONTROL', 116, NULL, '::ffff:172.21.0.4', 200, NULL, '2026-09-15 15:45:19.988005+00', 'ks4606132@gmail.com');
INSERT INTO "public"."audit_logs" VALUES (94, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'Created Share Link', 'ACCESS_CONTROL', 116, NULL, '::ffff:172.21.0.4', 200, NULL, '2026-09-15 15:45:55.925428+00', 'ks4606132@gmail.com');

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
INSERT INTO "public"."connector_releases" VALUES (1, '1.0.0', 'Initial Release of MSPK Cloud Storage Connector for Windows.', 'G:\MY PROJECTS\CloudStorage\WebBackend\uploads\releases\CloudStorageConnector_v1.0.0.exe', 10605056, 't', '2026-07-26 13:22:29.303295+00');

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
INSERT INTO "public"."device_storage" VALUES (4380, 3, 'T:\', 21473783808, 84934656, 21388849152, '2026-08-05 15:31:13.936', '2026-07-26 18:15:06.231913', '2026-07-26 18:15:06.231913');
INSERT INTO "public"."device_storage" VALUES (5955, 4, 'T:\', 21473783808, 84955136, 21388828672, '2026-09-14 19:05:26.013', '2026-08-05 15:32:01.260206', '2026-08-05 15:32:01.260206');
INSERT INTO "public"."device_storage" VALUES (8019, 5, 'T:\', 21473783808, 85811200, 21387972608, '2026-09-15 16:10:38.615', '2026-09-15 15:25:39.065521', '2026-09-15 15:25:39.065521');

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
INSERT INTO "public"."device_tasks" VALUES (64, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\f74f55044fbee3793ccca245f3eb26eb", "targetPath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:15:30.886256', '2026-07-26 18:15:31.359776', NULL, '2026-07-26 12:45:31.373265+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (73, 3, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1785070946195_63", "sourcePath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:32:26.197048', '2026-07-26 18:32:30.824264', NULL, '2026-07-26 13:02:30.864357+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (66, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\231e1fe1caaa377cc2d856f75faddb32", "targetPath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:17:36.223688', '2026-07-26 18:17:39.736279', NULL, '2026-07-26 12:47:39.793389+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (67, 3, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1785070086072_61", "sourcePath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:18:06.074212', '2026-07-26 18:18:09.693365', NULL, '2026-07-26 12:48:09.724367+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (80, 3, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1785235244431_68", "sourcePath": "enc_29eb900877331d88c4f7160ee545ab33.dat"}', 'COMPLETED', '2026-07-28 16:10:44.432994', '2026-07-28 16:10:47.180246', NULL, '2026-07-28 10:40:47.205976+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (74, 3, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1785072322656_63", "sourcePath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:55:22.65753', '2026-07-26 18:55:23.383772', NULL, '2026-07-26 13:25:23.43774+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (69, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\3ac1916db09bd743824f95798417aa72", "targetPath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:23:07.507586', '2026-07-26 18:23:09.69597', NULL, '2026-07-26 12:53:09.745938+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (75, 3, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-07-26 18:55:30.972578', '2026-07-26 18:55:30.972578', NULL, '2026-07-26 13:25:33.366571+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (70, 3, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1785070491015_62", "sourcePath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:24:51.017354', '2026-07-26 18:24:54.720224', NULL, '2026-07-26 12:54:54.760786+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (72, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\28c9b9836d16c32734dbd3431f86f80a", "targetPath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-26 18:32:12.545098', '2026-07-26 18:32:15.826318', NULL, '2026-07-26 13:02:15.882177+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (76, 3, 'DOWNLOAD_FILE', '{"size": 76237, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\a460a8bcaf4f4c69909f6df6e2a4a1da", "targetPath": "test/sem2.pdf"}', 'COMPLETED', '2026-07-26 18:55:44.013403', '2026-07-26 18:55:48.362327', NULL, '2026-07-26 13:25:48.379631+00', 100, 76237, 76237);
INSERT INTO "public"."device_tasks" VALUES (79, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\6524e6b306d4ec38397da5939ed03fc6", "targetPath": "test/mspk_resume.pdf"}', 'COMPLETED', '2026-07-28 15:51:49.972166', '2026-07-28 15:51:52.197422', NULL, '2026-07-28 10:21:52.218142+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (83, 3, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-07-28 16:13:00.621323', '2026-07-28 16:13:00.621323', NULL, '2026-07-28 10:43:02.111041+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (90, 4, 'DOWNLOAD_FILE', '{"size": 9586, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\d7fd085f2807cae7ff72d1aebc27aa5f", "targetPath": "TaskApp_User_Import_Template (3).xlsx"}', 'COMPLETED', '2026-08-05 15:34:24.537515', '2026-08-05 15:34:26.598327', NULL, '2026-08-05 10:04:26.650598+00', 100, 9586, 9586);
INSERT INTO "public"."device_tasks" VALUES (89, 3, 'DOWNLOAD_FILE', '{"size": 18802, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\be8ee4abaa454fa045e037f00ea0aad1", "targetPath": "test/mspk_resume.docx"}', 'COMPLETED', '2026-07-31 10:03:26.429051', '2026-07-31 10:05:02.754485', NULL, '2026-07-31 04:35:02.80712+00', 100, 18802, 18802);
INSERT INTO "public"."device_tasks" VALUES (84, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\aafd0059d6339358ffc21af25a6ad065", "targetPath": "test/mspk_resume.pdf"}', 'COMPLETED', '2026-07-28 16:13:04.591858', '2026-07-28 16:13:07.199879', NULL, '2026-07-28 10:43:07.240645+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (87, 3, 'DOWNLOAD_FILE', '{"size": 70113, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\071ccdf7816aaf2950b1716b37e2e6a0", "targetPath": "mspk_resume.pdf"}', 'COMPLETED', '2026-07-31 09:33:24.519535', '2026-07-31 09:33:30.851123', NULL, '2026-07-31 04:03:31.29379+00', 100, 70113, 70113);
INSERT INTO "public"."device_tasks" VALUES (88, 3, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-07-31 09:33:43.422395', '2026-07-31 09:33:43.422395', NULL, '2026-07-31 04:03:48.42361+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (91, 4, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-08-05 15:34:45.69876', '2026-08-05 15:34:45.69876', NULL, '2026-08-05 10:04:46.347161+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (92, 4, 'CREATE_FOLDER', '{"path": "Test1"}', 'COMPLETED', '2026-08-05 15:36:57.647043', '2026-08-05 15:36:57.647043', NULL, '2026-08-05 10:07:01.29541+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (93, 4, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1785924474755_74", "sourcePath": "TaskApp_User_Import_Template (3).xlsx"}', 'COMPLETED', '2026-08-05 15:37:54.756291', '2026-08-05 15:37:56.317314', NULL, '2026-08-05 10:07:56.39302+00', 100, 9586, 9586);
INSERT INTO "public"."device_tasks" VALUES (94, 4, 'UPLOAD_FILE', '{"tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_dl_1789309103128_74", "sourcePath": "TaskApp_User_Import_Template (3).xlsx"}', 'COMPLETED', '2026-09-13 19:48:23.132001', '2026-09-13 19:48:25.202325', NULL, '2026-09-13 14:18:25.316927+00', 100, 9586, 9586);
INSERT INTO "public"."device_tasks" VALUES (95, 4, 'DOWNLOAD_FILE', '{"size": 124548, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\9346bf24974d34cc540056d3bddbb707", "targetPath": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-13 20:07:35.212088', '2026-09-13 20:07:36.652926', NULL, '2026-09-13 14:37:36.772341+00', 100, 124548, 124548);
INSERT INTO "public"."device_tasks" VALUES (96, 4, 'DOWNLOAD_FILE', '{"size": 124548, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\d1f862cb2b003e4e6e345e7485ef7121", "targetPath": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-13 21:11:13.849979', '2026-09-13 21:11:16.494979', NULL, '2026-09-13 15:41:16.569114+00', 100, 124548, 124548);
INSERT INTO "public"."device_tasks" VALUES (97, 4, 'DOWNLOAD_FILE', '{"size": 124548, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\1a35a086ee45fde8bd10cd69bfec7513", "targetPath": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-14 16:34:51.440234', '2026-09-14 16:34:56.317251', NULL, '2026-09-14 11:04:56.345384+00', 100, 124548, 124548);
INSERT INTO "public"."device_tasks" VALUES (98, 4, 'DELETE_FILE', '{"path": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-14 18:13:40.08005', '2026-09-14 18:13:40.08005', NULL, '2026-09-14 12:43:50.533503+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (99, 4, 'DELETE_FILE', '{"path": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-14 18:13:40.083598', '2026-09-14 18:13:40.083598', NULL, '2026-09-14 12:43:51.059697+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (100, 4, 'DOWNLOAD_FILE', '{"size": 124548, "tempPath": "C:\\Users\\prane\\AppData\\Local\\Temp\\cloudstorage_uploads\\8e2f9beec8c3cd345ec8bfe2ad6905ab", "targetPath": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-14 18:14:05.629178', '2026-09-14 18:14:13.220425', NULL, '2026-09-14 12:44:13.511682+00', 100, 124548, 124548);
INSERT INTO "public"."device_tasks" VALUES (101, 4, 'DELETE_FILE', '{"path": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-14 18:14:44.128354', '2026-09-14 18:14:44.128354', NULL, '2026-09-14 12:44:46.496589+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (102, 3, 'WIPE_DEVICE', '{}', 'PENDING', '2026-09-14 18:14:57.203739', '2026-09-14 18:14:57.203739', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (103, 4, 'DOWNLOAD_FILE', '{"size": 124548, "tempPath": "/tmp/cloudstorage_uploads/e5c23c218984d3fdf61df4961c611b3e", "targetPath": "PRANESH KARTHI M S.pdf"}', 'PENDING', '2026-09-15 09:06:01.914381', '2026-09-15 09:06:01.914381', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (104, 4, 'CREATE_FOLDER', '{"path": "test"}', 'PENDING', '2026-09-15 09:06:06.702793', '2026-09-15 09:06:06.702793', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (105, 4, 'DELETE_FOLDER', '{"path": "test"}', 'PENDING', '2026-09-15 15:23:28.654792', '2026-09-15 15:23:28.654792', NULL, NULL, 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (106, 5, 'DOWNLOAD_FILE', '{"size": 124548, "tempPath": "/tmp/cloudstorage_uploads/aac3dd6104f806a78ffdb5f5706a188a", "targetPath": "PRANESH KARTHI M S.pdf"}', 'COMPLETED', '2026-09-15 15:26:19.792715', '2026-09-15 15:26:23.913121', NULL, '2026-09-15 15:26:23.992158+00', 100, 124548, 124548);
INSERT INTO "public"."device_tasks" VALUES (107, 5, 'CREATE_FOLDER', '{"path": "test"}', 'COMPLETED', '2026-09-15 15:26:32.110779', '2026-09-15 15:26:32.110779', NULL, '2026-09-15 15:26:33.540281+00', 0, 0, 0);
INSERT INTO "public"."device_tasks" VALUES (108, 5, 'DOWNLOAD_FILE', '{"size": 76237, "tempPath": "/tmp/cloudstorage_uploads/f939c821d52791e6e5daa9b89536130b", "targetPath": "test/sem2.pdf"}', 'COMPLETED', '2026-09-15 15:44:43.826722', '2026-09-15 15:44:47.008273', NULL, '2026-09-15 15:44:47.050012+00', 100, 76237, 76237);
INSERT INTO "public"."device_tasks" VALUES (109, 5, 'UPLOAD_FILE', '{"tempPath": "/tmp/cloudstorage_shared_dl_1789487102225_86", "sourcePath": "test/sem2.pdf"}', 'COMPLETED', '2026-09-15 15:45:02.227668', '2026-09-15 15:45:03.383091', NULL, '2026-09-15 15:45:03.40792+00', 100, 76237, 76237);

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
INSERT INTO "public"."devices" VALUES (4, 'b97131a1-9a23-4bb9-b475-1857d0a27fab', 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'MSPK', 'WINDOWS', 'ONLINE', '2026-09-14 19:05:25.997787', 'dt_4baed2d8480bf7335a1c5df675e04931ba4c55fbceb3d8349bce0494147a965b', '2026-08-05 15:32:01.260206', '2026-08-05 15:32:01.260206');
INSERT INTO "public"."devices" VALUES (3, '2ef919cd-02ad-4b09-be1e-3547ccd575ab', 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 'MSPK', 'WINDOWS', 'DELETED', '2026-08-05 15:31:13.877337', 'dt_1ae7402e5ff8412c16a980354b5a92ff89945bcf0f7060a70d724c5dc101a4f6', '2026-07-26 18:15:06.231913', '2026-07-26 18:15:06.231913');
INSERT INTO "public"."devices" VALUES (5, '4b6c9f6a-6ba3-484a-a536-7c8932a61ba0', 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'MSPK1', 'WINDOWS', 'ONLINE', '2026-09-15 16:10:38.601925', 'dt_47be9b32f383500350d166a4fa62285915648c423a1a48354e2609e5b42809b7', '2026-09-15 15:25:39.065521', '2026-09-15 15:25:39.065521');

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
  "category" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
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
  "created_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP,
  "ref_id" varchar(50) COLLATE "pg_catalog"."default",
  "thread_id" varchar(100) COLLATE "pg_catalog"."default",
  "updated_at" timestamptz(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Records of feedback_tickets
-- ----------------------------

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
  "email" varchar(255) COLLATE "pg_catalog"."default",
  "granted_by" varchar(100) COLLATE "pg_catalog"."default"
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
  "last_modified_at" timestamp(6),
  "deleted_at" timestamp(6),
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "link_share_id" uuid,
  "link_access_level" varchar(10) COLLATE "pg_catalog"."default",
  "link_enabled" bool DEFAULT false,
  "deleted_by_auth_user_id" varchar(255) COLLATE "pg_catalog"."default",
  "purge_after" timestamptz(6),
  "link_password_hash" varchar(255) COLLATE "pg_catalog"."default",
  "link_expires_at" timestamptz(6),
  "link_max_downloads" int4,
  "link_download_count" int4 DEFAULT 0
)
;

-- ----------------------------
-- Records of files
-- ----------------------------
INSERT INTO "public"."files" VALUES (84, 9, NULL, 4, 'PRANESH KARTHI M S.pdf', '.pdf', 'application/pdf', 124548, NULL, 'PRANESH KARTHI M S.pdf', 'DELETED', '2026-09-15 09:06:01.914', '2026-09-15 15:23:28.665237', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-09-15 09:06:01.9237', '2026-09-15 09:06:01.9237', NULL, NULL, 'f', 'a98c7da7-8919-4752-81b1-6eb52313f629', NULL, NULL, NULL, NULL, 0);
INSERT INTO "public"."files" VALUES (85, 10, NULL, 5, 'PRANESH KARTHI M S.pdf', '.pdf', 'application/pdf', 124548, NULL, 'PRANESH KARTHI M S.pdf', 'ACTIVE', '2026-09-15 15:26:19.792', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-09-15 15:26:19.811851', '2026-09-15 15:26:19.811851', NULL, NULL, 'f', NULL, NULL, NULL, NULL, NULL, 0);
INSERT INTO "public"."files" VALUES (86, 10, 116, 5, 'sem2.pdf', '.pdf', 'application/pdf', 76237, NULL, 'test/sem2.pdf', 'ACTIVE', '2026-09-15 15:44:43.825', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-09-15 15:44:43.8513', '2026-09-15 15:44:43.8513', NULL, NULL, 'f', NULL, NULL, NULL, NULL, NULL, 0);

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
INSERT INTO "public"."folder_acl" VALUES (9, 116, 10, 'praneshkarthims@gmail.com', 'READ', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-09-15 15:45:54.851458', '2026-09-15 15:45:54.851458', 'praneshkarthims@gmail.com');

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
  "created_by_auth_user_id" varchar(100) COLLATE "pg_catalog"."default",
  "created_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "link_share_id" uuid,
  "link_access_level" varchar(10) COLLATE "pg_catalog"."default",
  "link_enabled" bool DEFAULT false,
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVE'::character varying,
  "deleted_at" timestamptz(6),
  "deleted_by_auth_user_id" varchar(255) COLLATE "pg_catalog"."default",
  "link_password_hash" varchar(255) COLLATE "pg_catalog"."default",
  "link_expires_at" timestamptz(6),
  "link_max_downloads" int4,
  "link_download_count" int4 DEFAULT 0
)
;

-- ----------------------------
-- Records of folders
-- ----------------------------
INSERT INTO "public"."folders" VALUES (111, 7, NULL, NULL, '__test_delete_folder__', NULL, '2026-09-13 21:30:16.349413', '2026-09-13 21:30:16.349413', NULL, NULL, 'f', 'ACTIVE', NULL, NULL, NULL, NULL, NULL, 0);
INSERT INTO "public"."folders" VALUES (112, 7, NULL, NULL, '__test_delete_folder__', NULL, '2026-09-13 21:31:14.527944', '2026-09-13 21:31:14.527944', NULL, NULL, 'f', 'ACTIVE', NULL, NULL, NULL, NULL, NULL, 0);
INSERT INTO "public"."folders" VALUES (113, 7, NULL, NULL, '__test_delete_folder__', NULL, '2026-09-13 21:31:39.756389', '2026-09-13 21:31:39.756389', NULL, NULL, 'f', 'ACTIVE', NULL, NULL, NULL, NULL, NULL, 0);
INSERT INTO "public"."folders" VALUES (116, 10, 5, NULL, 'test', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-09-15 15:26:32.088303', '2026-09-15 15:26:32.088303', '4eb47516-ad2b-4fc0-9ee0-1d5f0bfad4f7', 'READ', 'f', 'ACTIVE', NULL, NULL, NULL, NULL, NULL, 1);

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
INSERT INTO "public"."role_permissions" VALUES (40, 8, 1, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (41, 8, 2, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (42, 8, 3, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (43, 8, 4, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (44, 8, 5, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (45, 8, 6, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (46, 8, 7, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (47, 8, 8, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (48, 8, 9, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (49, 8, 10, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (50, 8, 11, '2026-07-26 18:10:53.520816');
INSERT INTO "public"."role_permissions" VALUES (51, 9, 1, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (52, 9, 2, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (53, 9, 3, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (54, 9, 4, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (55, 9, 5, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (56, 9, 6, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (57, 9, 7, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (58, 9, 8, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (59, 9, 9, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (60, 9, 10, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (61, 9, 11, '2026-07-26 18:14:42.011537');
INSERT INTO "public"."role_permissions" VALUES (62, 10, 1, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (63, 10, 2, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (64, 10, 3, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (65, 10, 4, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (66, 10, 5, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (67, 10, 6, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (68, 10, 7, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (69, 10, 8, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (70, 10, 9, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (71, 10, 10, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (72, 10, 11, '2026-08-05 15:31:24.394298');
INSERT INTO "public"."role_permissions" VALUES (73, 11, 1, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (74, 11, 2, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (75, 11, 3, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (76, 11, 4, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (77, 11, 5, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (78, 11, 6, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (79, 11, 7, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (80, 11, 8, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (81, 11, 9, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (82, 11, 10, '2026-09-15 15:25:14.219772');
INSERT INTO "public"."role_permissions" VALUES (83, 11, 11, '2026-09-15 15:25:14.219772');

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
INSERT INTO "public"."roles" VALUES (8, 7, 'Owner', 'Full workspace control', 'f', '718eeda8-6ff1-4791-9f20-5e5594689793', '2026-07-26 18:10:53.520816', '2026-07-26 18:10:53.520816');
INSERT INTO "public"."roles" VALUES (9, 8, 'Owner', 'Full workspace control', 'f', '718eeda8-6ff1-4791-9f20-5e5594689793', '2026-07-26 18:14:42.011537', '2026-07-26 18:14:42.011537');
INSERT INTO "public"."roles" VALUES (10, 9, 'Owner', 'Full workspace control', 'f', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-08-05 15:31:24.394298', '2026-08-05 15:31:24.394298');
INSERT INTO "public"."roles" VALUES (11, 10, 'Owner', 'Full workspace control', 'f', 'a98c7da7-8919-4752-81b1-6eb52313f629', '2026-09-15 15:25:14.219772', '2026-09-15 15:25:14.219772');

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
INSERT INTO "public"."user_profiles" VALUES ('a98c7da7-8919-4752-81b1-6eb52313f629', 'tsvirtual216@gmail.com', NULL, 't');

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
  "email" varchar(255) COLLATE "pg_catalog"."default",
  "status" varchar(50) COLLATE "pg_catalog"."default" DEFAULT 'INACTIVE'::character varying,
  "invite_token" varchar(255) COLLATE "pg_catalog"."default",
  "invite_token_expires_at" timestamptz(6),
  "storage_limit_bytes" int8
)
;

-- ----------------------------
-- Records of workspace_members
-- ----------------------------
INSERT INTO "public"."workspace_members" VALUES (10, 9, 'a98c7da7-8919-4752-81b1-6eb52313f629', 10, '2026-08-05 15:31:24.394298', '2026-08-05 15:31:24.394298', '2026-08-05 15:31:24.394298', 'mspk', 'ks4606132@gmail.com', 'ACTIVE', NULL, NULL, NULL);
INSERT INTO "public"."workspace_members" VALUES (11, 10, 'a98c7da7-8919-4752-81b1-6eb52313f629', 11, '2026-09-15 15:25:14.219772', '2026-09-15 15:25:14.219772', '2026-09-15 15:25:14.219772', NULL, NULL, 'ACTIVE', NULL, NULL, NULL);
INSERT INTO "public"."workspace_members" VALUES (8, 7, '718eeda8-6ff1-4791-9f20-5e5594689793', 8, '2026-07-26 18:10:53.520816', '2026-07-26 18:10:53.520816', '2026-07-26 18:10:53.520816', 'PRANESH KARTHI M S', 'praneshkarthims@gmail.com', 'ACTIVE', NULL, NULL, NULL);
INSERT INTO "public"."workspace_members" VALUES (9, 8, '718eeda8-6ff1-4791-9f20-5e5594689793', 9, '2026-07-26 18:14:42.011537', '2026-07-26 18:14:42.011537', '2026-07-26 18:14:42.011537', 'PRANESH KARTHI M S', 'praneshkarthims@gmail.com', 'ACTIVE', NULL, NULL, NULL);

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
  "updated_at" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "delete_security_code" varchar(6) COLLATE "pg_catalog"."default",
  "delete_security_code_expires_at" timestamptz(6)
)
;

-- ----------------------------
-- Records of workspaces
-- ----------------------------
INSERT INTO "public"."workspaces" VALUES (7, '27b20c8c-9f33-44fa-afb2-6adc9a6e12f3', 'MSPK', NULL, '718eeda8-6ff1-4791-9f20-5e5594689793', 'DELETED', '2026-07-26 18:10:53.520816', '2026-07-26 18:10:53.520816', NULL, NULL);
INSERT INTO "public"."workspaces" VALUES (8, '7eefdd13-db8f-431b-a795-55d08c3778ce', 'MSPK', NULL, '718eeda8-6ff1-4791-9f20-5e5594689793', 'ACTIVE', '2026-07-26 18:14:42.011537', '2026-07-26 18:14:42.011537', '342437', '2026-09-14 12:49:50.014+00');
INSERT INTO "public"."workspaces" VALUES (9, '2e914bbe-056a-4936-8e0f-b482432196a6', 'MyHome', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'DELETED', '2026-08-05 15:31:24.394298', '2026-08-05 15:31:24.394298', NULL, NULL);
INSERT INTO "public"."workspaces" VALUES (10, 'a9bf832a-dfab-475e-95a0-9beb41c49b59', 'test', NULL, 'a98c7da7-8919-4752-81b1-6eb52313f629', 'ACTIVE', '2026-09-15 15:25:14.219772', '2026-09-15 15:25:14.219772', NULL, NULL);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."activity_logs_id_seq"
OWNED BY "public"."activity_logs"."id";
SELECT setval('"public"."activity_logs_id_seq"', 7, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."audit_logs_id_seq"
OWNED BY "public"."audit_logs"."id";
SELECT setval('"public"."audit_logs_id_seq"', 94, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."connector_releases_id_seq"
OWNED BY "public"."connector_releases"."id";
SELECT setval('"public"."connector_releases_id_seq"', 1, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."device_storage_id_seq"
OWNED BY "public"."device_storage"."id";
SELECT setval('"public"."device_storage_id_seq"', 8109, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."device_tasks_id_seq"
OWNED BY "public"."device_tasks"."id";
SELECT setval('"public"."device_tasks_id_seq"', 109, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."devices_id_seq"
OWNED BY "public"."devices"."id";
SELECT setval('"public"."devices_id_seq"', 5, true);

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
SELECT setval('"public"."feedback_tickets_id_seq"', 1, false);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."file_acl_id_seq"
OWNED BY "public"."file_acl"."id";
SELECT setval('"public"."file_acl_id_seq"', 4, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."files_id_seq"
OWNED BY "public"."files"."id";
SELECT setval('"public"."files_id_seq"', 86, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."folder_acl_id_seq"
OWNED BY "public"."folder_acl"."id";
SELECT setval('"public"."folder_acl_id_seq"', 9, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."folders_id_seq"
OWNED BY "public"."folders"."id";
SELECT setval('"public"."folders_id_seq"', 116, true);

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
SELECT setval('"public"."role_permissions_id_seq"', 83, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."roles_id_seq"
OWNED BY "public"."roles"."id";
SELECT setval('"public"."roles_id_seq"', 11, true);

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
SELECT setval('"public"."workspace_members_id_seq"', 11, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "public"."workspaces_id_seq"
OWNED BY "public"."workspaces"."id";
SELECT setval('"public"."workspaces_id_seq"', 10, true);

-- ----------------------------
-- Primary Key structure for table activity_logs
-- ----------------------------
ALTER TABLE "public"."activity_logs" ADD CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Primary Key structure for table audit_logs
-- ----------------------------
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Uniques structure for table connector_releases
-- ----------------------------
ALTER TABLE "public"."connector_releases" ADD CONSTRAINT "connector_releases_version_key" UNIQUE ("version");

-- ----------------------------
-- Primary Key structure for table connector_releases
-- ----------------------------
ALTER TABLE "public"."connector_releases" ADD CONSTRAINT "connector_releases_pkey" PRIMARY KEY ("id");

-- ----------------------------
-- Indexes structure for table device_storage
-- ----------------------------
CREATE UNIQUE INDEX "idx_device_storage_device_id" ON "public"."device_storage" USING btree (
  "device_id" "pg_catalog"."int8_ops" ASC NULLS LAST
);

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
ALTER TABLE "public"."workspace_members" ADD CONSTRAINT "workspace_members_invite_token_key" UNIQUE ("invite_token");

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
