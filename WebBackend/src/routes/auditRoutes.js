import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import pool from '../config/db.js';

const router = express.Router({ mergeParams: true });
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

// GET /api/workspaces/:workspaceId/audit-logs
router.get('/', async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
    if (!ws || !ws.is_owner) {
      return res.status(403).json({ success: false, message: 'Owner access required' });
    }

    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const { rows } = await pool.query(`
      SELECT * FROM audit_logs
      WHERE workspace_id = $1
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `, [req.params.workspaceId, limit, offset]);

    const { rows: [{ count }] } = await pool.query(`
      SELECT COUNT(*) FROM audit_logs WHERE workspace_id = $1
    `, [req.params.workspaceId]);

    res.json({ success: true, data: rows, total: parseInt(count) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
