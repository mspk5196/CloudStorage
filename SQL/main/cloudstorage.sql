/*
 Navicat Premium Dump SQL

 Source Server         : SQL_DATABASES
 Source Server Type    : MySQL
 Source Server Version : 80040 (8.0.40)
 Source Host           : localhost:3306
 Source Schema         : cloudstorage

 Target Server Type    : MySQL
 Target Server Version : 80040 (8.0.40)
 File Encoding         : 65001

 Date: 04/07/2026 15:57:20
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for activity_logs
-- ----------------------------
DROP TABLE IF EXISTS `activity_logs`;
CREATE TABLE `activity_logs`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `action` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `entity_type` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `entity_id` bigint UNSIGNED NULL DEFAULT NULL,
  `metadata` json NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `fk_activity_workspace`(`workspace_id` ASC) USING BTREE,
  CONSTRAINT `fk_activity_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 3 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of activity_logs
-- ----------------------------
INSERT INTO `activity_logs` VALUES (1, 1, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'CREATE', 'WORKSPACE', 1, NULL, '2026-07-02 11:23:41');
INSERT INTO `activity_logs` VALUES (2, 2, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'CREATE', 'WORKSPACE', 2, NULL, '2026-07-02 11:23:45');

-- ----------------------------
-- Table structure for device_storage
-- ----------------------------
DROP TABLE IF EXISTS `device_storage`;
CREATE TABLE `device_storage`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_id` bigint UNSIGNED NOT NULL,
  `storage_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `total_space` bigint UNSIGNED NOT NULL DEFAULT 0,
  `used_space` bigint UNSIGNED NOT NULL DEFAULT 0,
  `free_space` bigint UNSIGNED NOT NULL DEFAULT 0,
  `last_scan_at` datetime NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uq_device_id`(`device_id` ASC) USING BTREE,
  CONSTRAINT `fk_storage_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 1154 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of device_storage
-- ----------------------------
INSERT INTO `device_storage` VALUES (158, 1, 'M:\\Cloud', 103594188800, 49436401664, 0, '2026-07-04 10:27:20', '2026-07-03 09:39:21', '2026-07-04 15:57:20');

-- ----------------------------
-- Table structure for device_tasks
-- ----------------------------
DROP TABLE IF EXISTS `device_tasks`;
CREATE TABLE `device_tasks`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_id` bigint UNSIGNED NOT NULL,
  `action` enum('CREATE_FOLDER','DELETE_FOLDER','DOWNLOAD_FILE','UPLOAD_FILE','DELETE_FILE','RENAME_FILE') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `payload` json NOT NULL,
  `status` enum('PENDING','COMPLETED','FAILED') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'PENDING',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_device_status`(`device_id` ASC, `status` ASC) USING BTREE,
  CONSTRAINT `fk_task_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 9 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of device_tasks
-- ----------------------------
INSERT INTO `device_tasks` VALUES (1, 1, 'CREATE_FOLDER', '{\"path\": \"test3\"}', 'COMPLETED', '2026-07-04 15:09:19', '2026-07-04 15:09:23');
INSERT INTO `device_tasks` VALUES (2, 1, 'DOWNLOAD_FILE', '{\"size\": 27562, \"tempPath\": \"C:\\\\Users\\\\prane\\\\AppData\\\\Local\\\\Temp\\\\cloudstorage_uploads\\\\534282c298fe2e28d926256ed37c1882\", \"targetPath\": \"test3/MSPK_APPS_LOGO.jpg\"}', 'COMPLETED', '2026-07-04 15:12:48', '2026-07-04 15:12:48');
INSERT INTO `device_tasks` VALUES (3, 1, 'DOWNLOAD_FILE', '{\"size\": 223378, \"tempPath\": \"C:\\\\Users\\\\prane\\\\AppData\\\\Local\\\\Temp\\\\cloudstorage_uploads\\\\6499afa409f15f2ccf0556dae17b395b\", \"targetPath\": \"test3/android_devoloper_profile-removebg.png\"}', 'COMPLETED', '2026-07-04 15:29:13', '2026-07-04 15:29:18');
INSERT INTO `device_tasks` VALUES (4, 1, 'DOWNLOAD_FILE', '{\"size\": 270520, \"tempPath\": \"C:\\\\Users\\\\prane\\\\AppData\\\\Local\\\\Temp\\\\cloudstorage_uploads\\\\4656e9740357bcf8e9f33e404ffa0b27\", \"targetPath\": \"test3/header.jpg\"}', 'COMPLETED', '2026-07-04 15:31:05', '2026-07-04 15:31:08');
INSERT INTO `device_tasks` VALUES (5, 1, 'UPLOAD_FILE', '{\"tempPath\": \"C:\\\\Users\\\\prane\\\\AppData\\\\Local\\\\Temp\\\\cloudstorage_dl_1783159726184_2\", \"sourcePath\": \"test3/android_devoloper_profile-removebg.png\"}', 'COMPLETED', '2026-07-04 15:38:46', '2026-07-04 15:38:51');
INSERT INTO `device_tasks` VALUES (6, 1, 'RENAME_FILE', '{\"newName\": \"header1.jpg\", \"oldPath\": \"test3/header.jpg\"}', 'COMPLETED', '2026-07-04 15:50:09', '2026-07-04 15:50:14');
INSERT INTO `device_tasks` VALUES (7, 1, 'RENAME_FILE', '{\"newName\": \"header1.jpg\", \"oldPath\": \"test3/header.jpg\"}', 'FAILED', '2026-07-04 15:50:20', '2026-07-04 15:50:24');
INSERT INTO `device_tasks` VALUES (8, 1, 'RENAME_FILE', '{\"newName\": \"header.jpg\", \"oldPath\": \"test3/header1.jpg\"}', 'COMPLETED', '2026-07-04 15:54:13', '2026-07-04 15:54:15');

-- ----------------------------
-- Table structure for devices
-- ----------------------------
DROP TABLE IF EXISTS `devices`;
CREATE TABLE `devices`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `device_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `os_type` enum('WINDOWS','LINUX','MAC') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `status` enum('ONLINE','OFFLINE','DISCONNECTED','DELETED') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT 'OFFLINE',
  `last_seen` datetime NULL DEFAULT NULL,
  `device_token` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `storage_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `total_storage_bytes` bigint UNSIGNED NULL DEFAULT NULL,
  `used_space` bigint UNSIGNED NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uuid`(`uuid` ASC) USING BTREE,
  UNIQUE INDEX `device_token`(`device_token` ASC) USING BTREE,
  INDEX `fk_device_workspace`(`workspace_id` ASC) USING BTREE,
  INDEX `idx_device_user`(`auth_user_id` ASC) USING BTREE,
  INDEX `idx_device_status`(`status` ASC) USING BTREE,
  INDEX `idx_device_token`(`device_token` ASC) USING BTREE,
  CONSTRAINT `fk_device_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 2 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of devices
-- ----------------------------
INSERT INTO `devices` VALUES (1, '8c296e48-8594-4b01-a36f-6fc26ae09245', 2, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'MSPK', 'WINDOWS', 'ONLINE', '2026-07-04 15:57:20', 'dt_fed427e1d5a4f077b299e8c607c51b16a6a500e93fdb4e9b5cc8c14fbc8ac53d', 'M:\\Cloud', 103594188800, 49436401664, '2026-07-02 11:25:00', '2026-07-04 15:57:20');

-- ----------------------------
-- Table structure for files
-- ----------------------------
DROP TABLE IF EXISTS `files`;
CREATE TABLE `files`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `folder_id` bigint UNSIGNED NULL DEFAULT NULL,
  `device_id` bigint UNSIGNED NOT NULL,
  `file_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `file_extension` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `mime_type` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `file_size` bigint UNSIGNED NOT NULL,
  `file_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `relative_path` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `status` enum('ACTIVE','DELETED','MOVED') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT 'ACTIVE',
  `last_modified_at` datetime NULL DEFAULT NULL,
  `deleted_at` datetime NULL DEFAULT NULL,
  `created_by_auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `fk_file_device`(`device_id` ASC) USING BTREE,
  INDEX `idx_file_workspace`(`workspace_id` ASC) USING BTREE,
  INDEX `idx_file_folder`(`folder_id` ASC) USING BTREE,
  INDEX `idx_file_status`(`status` ASC) USING BTREE,
  CONSTRAINT `fk_file_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_file_folder` FOREIGN KEY (`folder_id`) REFERENCES `folders` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_file_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 6 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of files
-- ----------------------------
INSERT INTO `files` VALUES (1, 2, 3, 1, 'MSPK_APPS_LOGO.jpg', 'jpg', 'application/octet-stream', 27562, '4de5d55a27ace415977bc6015a911be2ec52767538b9c3894f921543d7f4ea33', 'test3/MSPK_APPS_LOGO.jpg', 'ACTIVE', '2026-07-04 15:12:48', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:35:26', '2026-07-04 15:57:20');
INSERT INTO `files` VALUES (2, 2, 3, 1, 'android_devoloper_profile-removebg.png', 'png', 'application/octet-stream', 223378, '57cab147a30e9feb0725dd3b6fb40901b473d6ca5b72d91d1a54523a1279049f', 'test3/android_devoloper_profile-removebg.png', 'ACTIVE', '2026-07-04 15:29:18', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:35:26', '2026-07-04 15:57:20');
INSERT INTO `files` VALUES (3, 2, 3, 1, 'header.jpg', 'jpg', 'application/octet-stream', 270520, '2e72593bbcb31408792473329a78d8bf454da814b13bdb84301468d20d66533d', 'test3/header.jpg', 'DELETED', '2026-07-04 15:31:08', '2026-07-04 15:50:34', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:35:26', '2026-07-04 15:50:34');
INSERT INTO `files` VALUES (4, 2, 3, 1, 'header1.jpg', 'jpg', 'application/octet-stream', 270520, '5aa405ffb69d2c0f16266291b872729f41402e2df55498d17a8b731f0603d8c0', 'test3/header1.jpg', 'DELETED', '2026-07-04 15:31:08', '2026-07-04 15:54:15', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:50:34', '2026-07-04 15:54:15');
INSERT INTO `files` VALUES (5, 2, 3, 1, 'header.jpg', 'jpg', 'application/octet-stream', 270520, '2e72593bbcb31408792473329a78d8bf454da814b13bdb84301468d20d66533d', 'test3/header.jpg', 'ACTIVE', '2026-07-04 15:31:08', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:54:15', '2026-07-04 15:57:20');

-- ----------------------------
-- Table structure for folder_acl
-- ----------------------------
DROP TABLE IF EXISTS `folder_acl`;
CREATE TABLE `folder_acl`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `folder_id` bigint UNSIGNED NOT NULL,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `access_level` enum('READ','WRITE','FULL') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'READ',
  `storage_limit_bytes` bigint UNSIGNED NULL DEFAULT NULL COMMENT 'NULL = unlimited',
  `granted_by` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uq_acl_user_folder`(`folder_id` ASC, `auth_user_id` ASC) USING BTREE,
  INDEX `idx_acl_user`(`auth_user_id` ASC) USING BTREE,
  INDEX `idx_acl_workspace`(`workspace_id` ASC) USING BTREE,
  CONSTRAINT `fk_acl_folder` FOREIGN KEY (`folder_id`) REFERENCES `folders` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_acl_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of folder_acl
-- ----------------------------
INSERT INTO `folder_acl` VALUES (3, 3, 2, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'FULL', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:31:19', '2026-07-04 15:31:19');

-- ----------------------------
-- Table structure for folders
-- ----------------------------
DROP TABLE IF EXISTS `folders`;
CREATE TABLE `folders`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `device_id` bigint UNSIGNED NULL DEFAULT NULL,
  `parent_folder_id` bigint UNSIGNED NULL DEFAULT NULL,
  `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_by_auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `fk_folder_workspace`(`workspace_id` ASC) USING BTREE,
  INDEX `fk_folder_device`(`device_id` ASC) USING BTREE,
  INDEX `fk_parent_folder`(`parent_folder_id` ASC) USING BTREE,
  CONSTRAINT `fk_folder_device` FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_folder_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_parent_folder` FOREIGN KEY (`parent_folder_id`) REFERENCES `folders` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of folders
-- ----------------------------
INSERT INTO `folders` VALUES (3, 2, 1, NULL, 'test3', '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-04 15:09:19', '2026-07-04 15:09:19');

-- ----------------------------
-- Table structure for permissions
-- ----------------------------
DROP TABLE IF EXISTS `permissions`;
CREATE TABLE `permissions`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `code`(`code` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 12 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of permissions
-- ----------------------------
INSERT INTO `permissions` VALUES (1, 'MANAGE_WORKSPACE', 'Manage Workspace', 'Manage workspace settings', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (2, 'MANAGE_MEMBERS', 'Manage Members', 'Invite and remove members', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (3, 'MANAGE_ROLES', 'Manage Roles', 'Create and modify roles', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (4, 'MANAGE_DEVICES', 'Manage Devices', 'Manage storage devices', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (5, 'VIEW_FILES', 'View Files', 'View files and folders', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (6, 'UPLOAD_FILES', 'Upload Files', 'Upload files', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (7, 'DOWNLOAD_FILES', 'Download Files', 'Download files', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (8, 'DELETE_FILES', 'Delete Files', 'Delete files', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (9, 'CREATE_FOLDER', 'Create Folder', 'Create folders', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (10, 'DELETE_FOLDER', 'Delete Folder', 'Delete folders', '2026-07-02 11:17:48');
INSERT INTO `permissions` VALUES (11, 'SHARE_FILES', 'Share Files', 'Share files and folders', '2026-07-02 11:17:48');

-- ----------------------------
-- Table structure for role_permissions
-- ----------------------------
DROP TABLE IF EXISTS `role_permissions`;
CREATE TABLE `role_permissions`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` bigint UNSIGNED NOT NULL,
  `permission_id` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uq_role_permission`(`role_id` ASC, `permission_id` ASC) USING BTREE,
  INDEX `fk_rp_permission`(`permission_id` ASC) USING BTREE,
  CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 34 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of role_permissions
-- ----------------------------
INSERT INTO `role_permissions` VALUES (1, 1, 9, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (2, 1, 8, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (3, 1, 10, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (4, 1, 7, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (5, 1, 4, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (6, 1, 2, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (7, 1, 3, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (8, 1, 1, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (9, 1, 11, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (10, 1, 6, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (11, 1, 5, '2026-07-02 11:23:41');
INSERT INTO `role_permissions` VALUES (16, 2, 9, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (17, 2, 8, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (18, 2, 10, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (19, 2, 7, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (20, 2, 4, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (21, 2, 2, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (22, 2, 3, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (23, 2, 1, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (24, 2, 11, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (25, 2, 6, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (26, 2, 5, '2026-07-02 11:23:45');
INSERT INTO `role_permissions` VALUES (31, 3, 7, '2026-07-03 09:59:58');
INSERT INTO `role_permissions` VALUES (32, 3, 5, '2026-07-03 09:59:58');

-- ----------------------------
-- Table structure for roles
-- ----------------------------
DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `is_default` tinyint(1) NULL DEFAULT 0,
  `created_by_auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uq_workspace_role`(`workspace_id` ASC, `name` ASC) USING BTREE,
  CONSTRAINT `fk_roles_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of roles
-- ----------------------------
INSERT INTO `roles` VALUES (1, 1, 'Owner', 'Full workspace control', 0, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-02 11:23:41', '2026-07-02 11:23:41');
INSERT INTO `roles` VALUES (2, 2, 'Owner', 'Full workspace control', 0, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-02 11:23:45', '2026-07-02 11:23:45');
INSERT INTO `roles` VALUES (3, 2, 'Member', 'Default member role', 1, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', '2026-07-03 09:59:58', '2026-07-03 09:59:58');

-- ----------------------------
-- Table structure for workspace_invitations
-- ----------------------------
DROP TABLE IF EXISTS `workspace_invitations`;
CREATE TABLE `workspace_invitations`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `role_id` bigint UNSIGNED NOT NULL,
  `token` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `status` enum('PENDING','ACCEPTED','REVOKED','EXPIRED') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT 'PENDING',
  `expires_at` datetime NOT NULL,
  `accepted_at` datetime NULL DEFAULT NULL,
  `accepted_by_auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `created_by_auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uuid`(`uuid` ASC) USING BTREE,
  INDEX `fk_invitation_workspace`(`workspace_id` ASC) USING BTREE,
  INDEX `fk_invitation_role`(`role_id` ASC) USING BTREE,
  CONSTRAINT `fk_invitation_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_invitation_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of workspace_invitations
-- ----------------------------

-- ----------------------------
-- Table structure for workspace_members
-- ----------------------------
DROP TABLE IF EXISTS `workspace_members`;
CREATE TABLE `workspace_members`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `workspace_id` bigint UNSIGNED NOT NULL,
  `auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `role_id` bigint UNSIGNED NOT NULL,
  `joined_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uq_workspace_user`(`workspace_id` ASC, `auth_user_id` ASC) USING BTREE,
  INDEX `fk_member_role`(`role_id` ASC) USING BTREE,
  CONSTRAINT `fk_member_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_member_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of workspace_members
-- ----------------------------
INSERT INTO `workspace_members` VALUES (1, 1, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 1, '2026-07-02 11:23:41', '2026-07-02 11:23:41', '2026-07-02 11:23:41');
INSERT INTO `workspace_members` VALUES (2, 2, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 2, '2026-07-02 11:23:45', '2026-07-02 11:23:45', '2026-07-02 11:23:45');
INSERT INTO `workspace_members` VALUES (3, 2, '718eeda8-6ff1-4791-9f20-5e5594689793', 3, '2026-07-03 09:59:58', '2026-07-03 09:59:58', '2026-07-04 15:44:59');

-- ----------------------------
-- Table structure for workspaces
-- ----------------------------
DROP TABLE IF EXISTS `workspaces`;
CREATE TABLE `workspaces`  (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `owner_auth_user_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `status` enum('ACTIVE','SUSPENDED','DELETED') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uuid`(`uuid` ASC) USING BTREE,
  INDEX `idx_owner`(`owner_auth_user_id` ASC) USING BTREE,
  INDEX `idx_status`(`status` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 3 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of workspaces
-- ----------------------------
INSERT INTO `workspaces` VALUES (1, '86ab3fc8-2917-4504-9079-00553bbb94aa', 'MyHome2', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'ACTIVE', '2026-07-02 11:23:41', '2026-07-02 11:23:41');
INSERT INTO `workspaces` VALUES (2, 'a3ea901e-2324-42d4-97aa-342649f699f6', 'MyHome', NULL, '1e98d322-656c-42a5-8c3b-d5b7f5a650f8', 'ACTIVE', '2026-07-02 11:23:45', '2026-07-02 11:23:45');

SET FOREIGN_KEY_CHECKS = 1;
