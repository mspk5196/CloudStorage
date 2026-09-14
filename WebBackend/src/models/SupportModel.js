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
          category VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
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
          ref_id VARCHAR(50),
          thread_id VARCHAR(100),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS feedback_ticket_messages (
          id SERIAL PRIMARY KEY,
          ticket_id INTEGER NOT NULL REFERENCES feedback_tickets(id) ON DELETE CASCADE,
          sender_type VARCHAR(20) NOT NULL,
          sender_id VARCHAR(255),
          sender_name VARCHAR(255),
          sender_email VARCHAR(255),
          message TEXT NOT NULL,
          attachments JSONB DEFAULT '[]'::jsonb,
          email_ref_id VARCHAR(50),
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
    refId,
    threadId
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
        system_info,
        ref_id,
        thread_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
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
      refId || null,
      threadId || null
    ]);
    return rows[0];
  },

  async getTicketsByUser(authUserId) {
    await this.initTable();
    const { rows } = await pool.query(`
      SELECT ft.*, w.name as workspace_name,
             (SELECT COUNT(*) FROM feedback_ticket_messages ftm WHERE ftm.ticket_id = ft.id) as reply_count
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
  },

  async getTicketMessages(ticketId) {
    await this.initTable();
    const { rows } = await pool.query(`
      SELECT * FROM feedback_ticket_messages
      WHERE ticket_id = $1
      ORDER BY created_at ASC
    `, [ticketId]);
    return rows;
  },

  async addTicketMessage({ ticketId, senderType, senderId, senderName, senderEmail, message, attachments = [], emailRefId = null }) {
    await this.initTable();
    const { rows } = await pool.query(`
      INSERT INTO feedback_ticket_messages (
        ticket_id,
        sender_type,
        sender_id,
        sender_name,
        sender_email,
        message,
        attachments,
        email_ref_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      ticketId,
      senderType,
      senderId || null,
      senderName || null,
      senderEmail || null,
      message,
      JSON.stringify(attachments),
      emailRefId
    ]);

    // Update ticket timestamp
    await pool.query(`UPDATE feedback_tickets SET updated_at = NOW() WHERE id = $1`, [ticketId]);

    return rows[0];
  },

  async updateTicketStatus(ticketId, status) {
    await this.initTable();
    const { rows } = await pool.query(`
      UPDATE feedback_tickets
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `, [status.toUpperCase(), ticketId]);
    return rows[0] || null;
  }
};

export default SupportModel;
