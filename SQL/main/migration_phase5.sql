-- ============================================================
-- Migration: Phase 5 — Device Task Queue for File Sync
-- ============================================================

CREATE TABLE IF NOT EXISTS device_tasks (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    device_id   BIGINT UNSIGNED NOT NULL,
    
    action      ENUM('CREATE_FOLDER', 'DELETE_FOLDER', 'DOWNLOAD_FILE', 'UPLOAD_FILE', 'DELETE_FILE') NOT NULL,
    payload     JSON NOT NULL,
    status      ENUM('PENDING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_task_device
        FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
        
    INDEX idx_device_status (device_id, status)
);

SELECT 'Phase 5 migration complete' AS status;
