import pool from '../config/db.js';

export const TaskModel = {
  /** Queue a new task for a device */
  async create({ deviceId, action, payload }) {
    const result = await pool.query(`
      INSERT INTO device_tasks (device_id, action, payload, status)
      VALUES ($1, $2, $3, 'PENDING') RETURNING id
    `, [deviceId, action, JSON.stringify(payload)]);
    return result.rows[0].id;
  },

  /** Get pending tasks for a device */
  async getPending(deviceId, limit = 50) {
    const { rows: rows } = await pool.query(`
      SELECT id, device_id, action, payload, status, error_message, created_at, updated_at, completed_at,
             progress_percent, transferred_bytes, total_bytes
      FROM device_tasks
      WHERE device_id = $1 AND status IN ('PENDING', 'IN_PROGRESS')
      ORDER BY created_at ASC
      LIMIT $2
    `, [deviceId, limit]);
    
    // Parse JSON payloads
    return rows.map(r => ({ ...r, id: Number(r.id), payload: typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload }));
  },

  async getById(taskId) {
    const { rows: [row] } = await pool.query(
      'SELECT id, device_id, action, payload, status, error_message, progress_percent, transferred_bytes FROM device_tasks WHERE id = $1',
      [taskId]
    );
    if (!row) return null;
    return {
      ...row,
      id: Number(row.id),
      payload: typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
    };
  },

  async updateStatus(taskId, deviceId, status, errorMessage = null) {
    const isCompleted = status === 'COMPLETED' || status === 'FAILED';
    const result = await pool.query(`
      UPDATE device_tasks
      SET status = $1, error_message = $2, completed_at = CASE WHEN $3::boolean THEN CURRENT_TIMESTAMP ELSE NULL END
      WHERE id = $4 AND device_id = $5
    `, [status, errorMessage, isCompleted, taskId, deviceId]);
    return result.rowCount > 0;
  },

  async cancelTask(taskId) {
    const result = await pool.query(`
      UPDATE device_tasks
      SET status = 'FAILED', error_message = 'Cancelled by user', completed_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND status IN ('PENDING', 'IN_PROGRESS')
    `, [taskId]);
    return result.rowCount > 0;
  },

  /** Update task progress */
  async updateProgress(taskId, deviceId, progressPercent, transferred, total) {
    await pool.query(`
      UPDATE device_tasks
      SET status = CASE WHEN status = 'PENDING' THEN 'IN_PROGRESS' ELSE status END,
          progress_percent = $1, transferred_bytes = $2, total_bytes = $3, updated_at = CURRENT_TIMESTAMP
      WHERE id = $4 AND device_id = $5
    `, [progressPercent, transferred, total, taskId, deviceId]);
  },

  /** Get recent tasks for a workspace (via its devices) */
  async getByWorkspace(workspaceId, limit = 50) {
    const { rows } = await pool.query(`
      SELECT t.id, t.device_id, t.action, t.payload, t.status, t.error_message, t.created_at, t.updated_at, t.completed_at,
             t.progress_percent, t.transferred_bytes, t.total_bytes,
             d.device_name,
             CASE 
               WHEN d.status = 'ONLINE' AND (d.last_seen IS NULL OR d.last_seen < NOW() - INTERVAL '90 seconds') THEN 'OFFLINE'
               ELSE d.status 
             END AS device_status
      FROM device_tasks t
      JOIN devices d ON d.id = t.device_id
      WHERE d.workspace_id = $1
      ORDER BY t.created_at DESC
      LIMIT $2
    `, [workspaceId, limit]);
    
    return rows.map(r => ({ ...r, id: Number(r.id), payload: typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload }));
  },

  /** Mark stale tasks as FAILED if they have been pending/in-progress for > 5 minutes without completion */
  async cleanStaleTasks() {
    const result = await pool.query(`
      UPDATE device_tasks
      SET status = 'FAILED', error_message = 'Task timed out: device is offline or unresponsive', completed_at = CURRENT_TIMESTAMP
      WHERE status IN ('PENDING', 'IN_PROGRESS')
        AND created_at < NOW() - INTERVAL '5 minutes'
    `);
    return result.rowCount;
  }
};
