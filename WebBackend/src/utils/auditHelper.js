import pool from '../config/db.js';

/**
 * Record a structured governance/permission event into audit_logs.
 * Non-throwing so audit failures never break primary mutations.
 */
export async function logWorkspaceEvent({
  workspaceId,
  authUserId,
  userEmail = null,
  action,
  itemType = null,
  itemId = null,
  itemName = null,
  details = null,
}) {
  try {
    await pool.query(`
      INSERT INTO audit_logs (workspace_id, auth_user_id, user_email, action, item_type, item_id, item_name, details, status_code)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 200)
    `, [
      workspaceId || null,
      authUserId ? String(authUserId) : 'system',
      userEmail,
      action,
      itemType,
      itemId ? parseInt(itemId, 10) || null : null,
      itemName,
      details ? JSON.stringify(details) : null,
    ]);
  } catch (err) {
    console.warn('[AuditHelper] Failed to log event:', action, err.message);
  }
}
