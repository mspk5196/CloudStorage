import pool from '../config/db.js';

export const SupportModel = {
  async initTable() {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS feedback_tickets (
          id SERIAL PRIMARY KEY,
          auth_user_id VARCHAR(255) NOT NULL,
          user_email VARCHAR(255),
          user_name VARCHAR(255),
          category VARCHAR(50) NOT NULL,
          priority VARCHAR(20) DEFAULT 'NORMAL',
          subject VARCHAR(255) NOT NULL,
          description TEXT NOT NULL,
          workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
          attachment_path TEXT,
          attachment_name VARCHAR(255),
          attachment_size BIGINT,
          attachment_mime VARCHAR(100),
          system_info JSONB,
          status VARCHAR(50) DEFAULT 'OPEN',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } catch (err) {
      console.error('[SupportModel] initTable error:', err.message);
    }
  },

  async createTicket({
    authUserId,
    userEmail,
    userName,
    category,
    priority,
    subject,
    description,
    workspaceId,
    attachmentPath,
    attachmentName,
    attachmentSize,
    attachmentMime,
    systemInfo,
  }) {
    await this.initTable();
    const { rows } = await pool.query(`
      INSERT INTO feedback_tickets (
        auth_user_id,
        user_email,
        user_name,
        category,
        priority,
        subject,
        description,
        workspace_id,
        attachment_path,
        attachment_name,
        attachment_size,
        attachment_mime,
        system_info
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `, [
      authUserId,
      userEmail || null,
      userName || null,
      category || 'GENERAL',
      priority || 'NORMAL',
      subject,
      description,
      workspaceId ? parseInt(workspaceId) : null,
      attachmentPath || null,
      attachmentName || null,
      attachmentSize ? parseInt(attachmentSize) : null,
      attachmentMime || null,
      systemInfo ? JSON.stringify(systemInfo) : null,
    ]);
    return rows[0];
  },

  async getTicketsByUser(authUserId) {
    await this.initTable();
    const { rows } = await pool.query(`
      SELECT ft.*, w.name as workspace_name
      FROM feedback_tickets ft
      LEFT JOIN workspaces w ON w.id = ft.workspace_id
      WHERE ft.auth_user_id = $1
      ORDER BY ft.created_at DESC
    `, [authUserId]);
    return rows;
  },

  async getTicketById(ticketId) {
    await this.initTable();
    const { rows } = await pool.query(`
      SELECT ft.*, w.name as workspace_name
      FROM feedback_tickets ft
      LEFT JOIN workspaces w ON w.id = ft.workspace_id
      WHERE ft.id = $1
    `, [ticketId]);
    return rows[0] || null;
  }
};

export default SupportModel;
