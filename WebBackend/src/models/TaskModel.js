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
      SELECT id, action, payload, status, created_at
      FROM device_tasks
      WHERE device_id = $1 AND status = 'PENDING'
      ORDER BY created_at ASC
      LIMIT $2
    `, [deviceId, limit]);
    
    // Parse JSON payloads
    return rows.map(r => ({ ...r, payload: typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload }));
  },

  /** Update task status */
  async updateStatus(taskId, deviceId, status) {
    const result = await pool.query(`
      UPDATE device_tasks
      SET status = $1
      WHERE id = $2 AND device_id = $3
    `, [status, taskId, deviceId]);
    return result.rowCount > 0;
  }
};
