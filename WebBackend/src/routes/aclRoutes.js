import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { ACLModel } from '../models/ACLModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { FileModel } from '../models/FileModel.js';
import authclient from '../auth/authClient.js';
import pool from '../config/db.js';

const router = express.Router({ mergeParams: true }); // inherits :workspaceId
router.use(requireAuth);

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId || u.auth_user_id || u.id || u.user_id || u.sub
      || u.user?.id || u.user?.userId || u.user?.sub;
}

function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email;
}

async function assertOwner(req, res) {
  const authUserId = getAuthUserId(req);
  const ws = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
  if (!ws) { res.status(404).json({ success: false, message: 'Workspace not found' }); return null; }
  if (!ws.is_owner) { res.status(403).json({ success: false, message: 'Owner access required' }); return null; }
  return { ws, authUserId };
}

/** Resolve an email to an auth_user_id via MSPK, or return null */
async function lookupUserByEmail(email) {
  try {
    const MSPK_BASE_URL = 'https://cpanel-backend.mspkapps.in/api/v1';
    const apiKey = process.env.MSPK_AUTH_API_KEY;
    const apiSecret = process.env.MSPK_AUTH_API_SECRET;
    const url = `${MSPK_BASE_URL}/${encodeURIComponent(apiKey)}/users/lookup?email=${encodeURIComponent(email)}`;
    const r = await fetch(url, {
      headers: { 'X-API-Key': apiKey, 'X-API-Secret': apiSecret }
    });
    const data = await r.json();
    return data?.data?.id || data?.data?.userId || null;
  } catch {
    return null;
  }
}

/** Send access notification email */
async function sendAccessNotification({ toEmail, itemName, itemType, accessLevel, shareUrl, grantedBy }) {
  try {
    await authclient.sendMail({
      to: toEmail,
      subject: `${grantedBy} shared "${itemName}" with you`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#2563eb;">You have access to a ${itemType}</h2>
          <p><strong>${grantedBy}</strong> has shared the ${itemType} <strong>"${itemName}"</strong> with you.</p>
          <p>Access level: <strong>${accessLevel}</strong></p>
          <p>Click the link below to access it:</p>
          <a href="${shareUrl}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:white;border-radius:8px;text-decoration:none;font-weight:bold;">
            Open ${itemType}
          </a>
          <p style="margin-top:20px;color:#6b7280;font-size:0.875rem;">
            If the button doesn't work, copy this link: ${shareUrl}
          </p>
        </div>`,
      fromName: 'MSPK Cloud Storage'
    });
  } catch (e) {
    console.error('[ACL] Failed to send access notification:', e.message);
  }
}

// ================= FILE ACL ROUTES =================

/**
 * GET /api/workspaces/:workspaceId/acl/file/:fileId
 * Get all ACL entries for a file (admin/owner only).
 */
router.get('/file/:fileId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const entries = await ACLModel.getForFile(req.params.fileId);
    // Also get the file's link share info
    const { rows: [fileInfo] } = await pool.query(
      'SELECT link_share_id, link_access_level, link_enabled FROM files WHERE id = $1',
      [req.params.fileId]
    );
    return res.json({ success: true, data: entries, linkInfo: fileInfo || {} });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/workspaces/:workspaceId/acl/file/:fileId/share
 * Share a file with a specific email (without requiring workspace membership).
 * Body: { email, accessLevel }
 */
router.post('/file/:fileId/share', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { email, accessLevel = 'READ' } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    const currentUserEmail = getUserEmail(req);
    if (currentUserEmail && email.trim().toLowerCase() === currentUserEmail.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'You cannot share with yourself' });
    }

    const VALID_LEVELS = ['READ', 'WRITE'];
    if (!VALID_LEVELS.includes(accessLevel)) {
      return res.status(400).json({ success: false, message: `accessLevel must be one of: ${VALID_LEVELS.join(', ')}` });
    }

    const { rows: [existingAcl] } = await pool.query(`
      SELECT id FROM file_acl WHERE file_id = $1 AND lower(email) = lower($2)
    `, [req.params.fileId, email.trim()]);
    if (existingAcl) {
      return res.status(400).json({ success: false, message: 'This member has already been added to this file' });
    }

    // Try to look up user by email
    const authUserId = await lookupUserByEmail(email);

    // Rule A: Check if target user is already a workspace member (active or inactive)
    const { rows: [isWorkspaceMember] } = await pool.query(
      "SELECT id FROM workspace_members WHERE workspace_id = $1 AND (lower(email) = lower($2) OR auth_user_id = $3)",
      [req.params.workspaceId, email.trim(), authUserId || '']
    );
    if (isWorkspaceMember) {
      return res.status(400).json({ success: false, message: 'This user is a workspace member. Please manage their granular permissions via the Workspace Members tab.' });
    }

    // Get or create link_share_id so user can access via link
    const { rows: [fileInfo] } = await pool.query('SELECT * FROM files WHERE id = $1', [req.params.fileId]);
    if (!fileInfo) return res.status(404).json({ success: false, message: 'File not found' });

    let linkShareId = fileInfo.link_share_id;
    if (!linkShareId) {
      // Generate a link_share_id even if link sharing is disabled (restricted mode uses auth)
      const { v4: uuidv4 } = await import('uuid');
      linkShareId = uuidv4();
      await pool.query('UPDATE files SET link_share_id = $1 WHERE id = $2', [linkShareId, req.params.fileId]);
    }

    // Upsert the ACL entry with email
    if (authUserId) {
      // User exists in MSPK — store with auth_user_id
      await pool.query(`
        INSERT INTO file_acl (file_id, workspace_id, auth_user_id, access_level, email)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (id) DO UPDATE SET access_level = EXCLUDED.access_level, email = EXCLUDED.email
      `, [req.params.fileId, req.params.workspaceId, authUserId, accessLevel, email]);
    } else {
      // User not in MSPK yet — store by email only
      await pool.query(`
        INSERT INTO file_acl (file_id, workspace_id, auth_user_id, access_level, email)
        VALUES ($1, $2, $3, $4, $5)
      `, [req.params.fileId, req.params.workspaceId, email, accessLevel, email]);
    }

    // Build the share URL — restricted link (they need to login to see it)
    const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
    const shareUrl = `${origin}/shared/file/${linkShareId}`;

    // Send notification email
    const granterEmail = getUserEmail(req) || ctx.ws.owner_auth_user_id;
    await sendAccessNotification({
      toEmail: email,
      itemName: fileInfo.file_name,
      itemType: 'file',
      accessLevel,
      shareUrl,
      grantedBy: granterEmail
    });

    return res.json({ success: true, message: 'Access granted and notification sent', linkShareId });
  } catch (err) {
    console.error('[ACL] File Share error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/workspaces/:workspaceId/acl/file/:fileId/link
 * Toggle "Anyone with the link" public access.
 */
router.post('/file/:fileId/link', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const { enabled, accessLevel } = req.body;
    if (enabled && accessLevel && accessLevel !== 'READ') {
      return res.status(400).json({ success: false, message: 'Public link sharing is strictly limited to Read-Only access.' });
    }
    const linkShareId = await FileModel.setLinkSharing(req.params.fileId, req.params.workspaceId, enabled, accessLevel || 'READ');
    return res.json({ success: true, linkShareId });
  } catch (err) {
    console.error('[ACL] File link error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/workspaces/:workspaceId/acl/file/:fileId/:aclId
 */
router.put('/file/:fileId/:aclId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { accessLevel } = req.body;
    const VALID_LEVELS = ['READ', 'WRITE'];
    if (!VALID_LEVELS.includes(accessLevel)) {
      return res.status(400).json({ success: false, message: `accessLevel must be one of: ${VALID_LEVELS.join(', ')}` });
    }

    const { rows: [entry] } = await pool.query('SELECT * FROM file_acl WHERE id = $1 AND file_id = $2', [req.params.aclId, req.params.fileId]);
    if (!entry) return res.status(404).json({ success: false, message: 'ACL entry not found' });

    if (entry.auth_user_id === ctx.authUserId) {
      return res.status(400).json({ success: false, message: 'Cannot modify ACL for yourself' });
    }

    await pool.query('UPDATE file_acl SET access_level = $1 WHERE id = $2', [accessLevel, req.params.aclId]);

    // Send notification if email known
    if (entry.email) {
      const { rows: [fileInfo] } = await pool.query('SELECT file_name, link_share_id FROM files WHERE id = $1', [req.params.fileId]);
      const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
      const shareUrl = fileInfo?.link_share_id ? `${origin}/shared/file/${fileInfo.link_share_id}` : origin;
      await sendAccessNotification({
        toEmail: entry.email,
        itemName: fileInfo?.file_name || 'File',
        itemType: 'file',
        accessLevel,
        shareUrl,
        grantedBy: getUserEmail(req) || 'Owner'
      });
    }

    return res.json({ success: true, message: 'File access updated' });
  } catch (err) {
    console.error('[ACL] File Set error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId/acl/file/:fileId/:aclId
 */
router.delete('/file/:fileId/:aclId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const result = await pool.query('DELETE FROM file_acl WHERE id = $1 AND file_id = $2', [req.params.aclId, req.params.fileId]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'File ACL entry not found' });
    return res.json({ success: true, message: 'File access revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ================= FOLDER ACL ROUTES =================

/**
 * GET /api/workspaces/:workspaceId/acl/:folderId
 * Get all ACL entries for a folder (admin/owner only).
 */
router.get('/:folderId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const entries = await ACLModel.getForFolder(req.params.folderId);
    const { rows: [folderInfo] } = await pool.query(
      'SELECT link_share_id, link_access_level, link_enabled FROM folders WHERE id = $1',
      [req.params.folderId]
    );
    return res.json({ success: true, data: entries, linkInfo: folderInfo || {} });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/workspaces/:workspaceId/acl/:folderId/share
 * Share a folder with a specific email (without requiring workspace membership).
 */
router.post('/:folderId/share', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { email, accessLevel = 'READ' } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

    const currentUserEmail = getUserEmail(req);
    if (currentUserEmail && email.trim().toLowerCase() === currentUserEmail.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'You cannot share with yourself' });
    }

    const VALID_LEVELS = ['READ', 'WRITE'];
    if (!VALID_LEVELS.includes(accessLevel)) {
      return res.status(400).json({ success: false, message: `accessLevel must be one of: ${VALID_LEVELS.join(', ')}` });
    }

    const { rows: [existingAcl] } = await pool.query(`
      SELECT id FROM folder_acl WHERE folder_id = $1 AND lower(email) = lower($2)
    `, [req.params.folderId, email.trim()]);
    if (existingAcl) {
      return res.status(400).json({ success: false, message: 'This member has already been added to this folder' });
    }

    // Try to look up user by email
    const authUserId = await lookupUserByEmail(email);

    // Rule A: Check if target user is already a workspace member (active or inactive)
    const { rows: [isWorkspaceMember] } = await pool.query(
      "SELECT id FROM workspace_members WHERE workspace_id = $1 AND (lower(email) = lower($2) OR auth_user_id = $3)",
      [req.params.workspaceId, email.trim(), authUserId || '']
    );
    if (isWorkspaceMember) {
      return res.status(400).json({ success: false, message: 'This user is a workspace member. Please manage their granular permissions via the Workspace Members tab.' });
    }

    // Get or create link_share_id for the folder
    const { rows: [folderInfo] } = await pool.query('SELECT * FROM folders WHERE id = $1', [req.params.folderId]);
    if (!folderInfo) return res.status(404).json({ success: false, message: 'Folder not found' });

    let linkShareId = folderInfo.link_share_id;
    if (!linkShareId) {
      const { v4: uuidv4 } = await import('uuid');
      linkShareId = uuidv4();
      await pool.query('UPDATE folders SET link_share_id = $1 WHERE id = $2', [linkShareId, req.params.folderId]);
    }

    const targetUserId = authUserId || email; // fallback to email string as identifier
    if (targetUserId === ctx.authUserId) {
      return res.status(400).json({ success: false, message: 'Cannot grant access to yourself' });
    }

    await pool.query(`
      INSERT INTO folder_acl (folder_id, workspace_id, auth_user_id, access_level, granted_by, email)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (id) DO UPDATE SET access_level = EXCLUDED.access_level, email = EXCLUDED.email
    `, [req.params.folderId, req.params.workspaceId, targetUserId, accessLevel, ctx.authUserId, email]);

    // Build share URL
    const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
    const shareUrl = `${origin}/shared/folder/${linkShareId}`;

    // Send notification email
    await sendAccessNotification({
      toEmail: email,
      itemName: folderInfo.name,
      itemType: 'folder',
      accessLevel,
      shareUrl,
      grantedBy: getUserEmail(req) || 'Owner'
    });

    return res.json({ success: true, message: 'Access granted and notification sent', linkShareId });
  } catch (err) {
    console.error('[ACL] Folder Share error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/workspaces/:workspaceId/acl/:folderId/link
 * Toggle "Anyone with the link" public access.
 */
router.post('/:folderId/link', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const { enabled, accessLevel } = req.body;
    if (enabled && accessLevel && accessLevel !== 'READ') {
      return res.status(400).json({ success: false, message: 'Public link sharing is strictly limited to Read-Only access.' });
    }
    const linkShareId = await FolderModel.setLinkSharing(req.params.folderId, req.params.workspaceId, enabled, accessLevel || 'READ');
    return res.json({ success: true, linkShareId });
  } catch (err) {
    console.error('[ACL] Folder link error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/workspaces/:workspaceId/acl/:folderId/:aclId
 */
router.put('/:folderId/:aclId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;

    const { accessLevel, storageLimitBytes } = req.body;
    const limit = storageLimitBytes !== undefined && storageLimitBytes !== null ? parseInt(storageLimitBytes) : null;

    const VALID_LEVELS = ['READ', 'WRITE', 'FULL'];
    if (!VALID_LEVELS.includes(accessLevel)) {
      return res.status(400).json({ success: false, message: `accessLevel must be one of: ${VALID_LEVELS.join(', ')}` });
    }

    const { rows: [entry] } = await pool.query('SELECT * FROM folder_acl WHERE id = $1 AND folder_id = $2', [req.params.aclId, req.params.folderId]);
    if (!entry) return res.status(404).json({ success: false, message: 'ACL entry not found' });

    if (entry.auth_user_id === ctx.authUserId) {
      return res.status(400).json({ success: false, message: 'Cannot modify ACL for yourself' });
    }

    if (limit !== null && entry.auth_user_id) {
      // Downsizing Guardrail: check currently consumed space in workspace
      const { rows: [consumption] } = await pool.query(
        "SELECT COALESCE(SUM(file_size), 0) as consumed FROM files WHERE workspace_id = $1 AND created_by_auth_user_id = $2 AND status = 'ACTIVE'",
        [req.params.workspaceId, entry.auth_user_id]
      );
      const consumed = parseInt(consumption.consumed || 0);
      if (limit < consumed) {
        return res.status(400).json({
          success: false,
          message: `Cannot lower storage limit to ${limit} bytes. User is currently consuming ${consumed} bytes.`
        });
      }
    }

    await pool.query(
      'UPDATE folder_acl SET access_level = $1, storage_limit_bytes = $2, updated_at = NOW() WHERE id = $3',
      [accessLevel, limit, req.params.aclId]
    );

    // Send notification if email known
    if (entry.email) {
      const { rows: [folderInfo] } = await pool.query('SELECT name, link_share_id FROM folders WHERE id = $1', [req.params.folderId]);
      const origin = process.env.WEB_ORIGIN || 'http://localhost:5173';
      const shareUrl = folderInfo?.link_share_id ? `${origin}/shared/folder/${folderInfo.link_share_id}` : origin;
      await sendAccessNotification({
        toEmail: entry.email,
        itemName: folderInfo?.name || 'Folder',
        itemType: 'folder',
        accessLevel,
        shareUrl,
        grantedBy: getUserEmail(req) || 'Owner'
      });
    }

    return res.json({ success: true, message: 'Access updated' });
  } catch (err) {
    console.error('[ACL] Set error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/workspaces/:workspaceId/acl/:folderId/:aclId
 * Revoke a member's access to a folder.
 */
router.delete('/:folderId/:aclId', async (req, res) => {
  try {
    const ctx = await assertOwner(req, res);
    if (!ctx) return;
    const result = await pool.query('DELETE FROM folder_acl WHERE id = $1 AND folder_id = $2', [req.params.aclId, req.params.folderId]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'ACL entry not found' });
    return res.json({ success: true, message: 'Access revoked' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
