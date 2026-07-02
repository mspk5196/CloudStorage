-- ============================================================
-- Migration: Add device_token to devices table
-- Compatible with MySQL 5.7 / 8.0
-- ============================================================

SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME   = 'devices'
    AND COLUMN_NAME  = 'device_token'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE devices ADD COLUMN device_token VARCHAR(255) NULL UNIQUE AFTER last_seen, ADD INDEX idx_device_token (device_token)',
  'SELECT ''device_token column already exists'' AS status'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
