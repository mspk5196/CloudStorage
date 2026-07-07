import express from 'express';
import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import pool from '../config/db.js';

const router = express.Router();

import authclient from '../auth/authClient.js';

// Helper to get current user from token (optional auth)
async function optionalAuth(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.slice(7);
    const data = await authclient.verifyToken(token);
    return data?.user || null;
  } catch (err) {
    console.error('[Shared Routes] optionalAuth error:', err?.message || err);
    return null;
  }
}

/**
 * GET /api/shared/file/:linkShareId
 * Get metadata for a shared file.
 * - If link_enabled=true: public access (anonymous users can see)
 * - If link_enabled=false: restricted — user must be logged in and have email in file_acl
 */
router.get('/file/:linkShareId', async (req, res) => {
  try {
    // First try public access
    const file = await FileModel.getByLinkShareId(req.params.linkShareId);
    if (file) {
      return res.json({ success: true, data: file, accessMode: 'public' });
    }

    // Try restricted access: check if file exists at all
    const restrictedFile = await FileModel.getByLinkShareIdAny(req.params.linkShareId);
    if (!restrictedFile) {
      return res.status(404).json({ success: false, message: 'Shared link not found or has been disabled' });
    }

    // File exists but link is restricted — require auth
    const user = await optionalAuth(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'This file is restricted. Please sign in to access it.',
        code: 'AUTH_REQUIRED',
        linkShareId: req.params.linkShareId
      });
    }

    // Check if user's email or auth_user_id is in file_acl
    const { rows: [aclEntry] } = await pool.query(`
      SELECT * FROM file_acl
      WHERE file_id = $1 AND (auth_user_id = $2 OR email = $3)
      LIMIT 1
    `, [restrictedFile.id, user.id || user.userId, user.email]);

    if (!aclEntry) {
      return res.status(403).json({ success: false, message: 'You do not have access to this file. Request access from the owner.' });
    }

    return res.json({ success: true, data: restrictedFile, accessMode: 'restricted', accessLevel: aclEntry.access_level });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/shared/file/:linkShareId/download
 * Download a shared file. Handles both public and restricted access.
 */
router.get('/file/:linkShareId/download', async (req, res) => {
  try {
    let file = await FileModel.getByLinkShareId(req.params.linkShareId);
    let accessMode = 'public';

    if (!file) {
      const restrictedFile = await FileModel.getByLinkShareIdAny(req.params.linkShareId);
      if (!restrictedFile) {
        return res.status(404).json({ success: false, message: 'Shared link not found' });
      }
      // Check auth for restricted
      const user = await optionalAuth(req);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Authentication required', code: 'AUTH_REQUIRED' });
      }
      const { rows: [aclEntry] } = await pool.query(`
        SELECT * FROM file_acl
        WHERE file_id = $1 AND (auth_user_id = $2 OR email = $3)
        LIMIT 1
      `, [restrictedFile.id, user.id || user.userId, user.email]);
      if (!aclEntry) {
        return res.status(403).json({ success: false, message: 'No access to this file' });
      }
      file = restrictedFile;
      accessMode = 'restricted';
    }

    if (file.device_status !== 'ONLINE') {
      return res.status(400).json({ success: false, message: 'Source device is offline' });
    }

    // Proxy download from the connector device
    const downloadUrl = `http://localhost:59824/files/${file.id}/download?path=${encodeURIComponent(file.relative_path)}`;
    const response = await fetch(downloadUrl);
    if (!response.ok) {
      throw new Error(`Device responded with ${response.status}`);
    }

    res.setHeader('Content-Type', file.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${file.file_name}"`);
    if (file.file_size) res.setHeader('Content-Length', file.file_size);

    response.body.pipe(res);
  } catch (err) {
    console.error('[Shared Download]', err);
    res.status(500).json({ success: false, message: 'Failed to download shared file' });
  }
});

/**
 * GET /api/shared/folder/:linkShareId
 * Get metadata for a shared folder with similar public/restricted logic.
 */
router.get('/folder/:linkShareId', async (req, res) => {
  try {
    const folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (folder) {
      return res.json({ success: true, data: folder, accessMode: 'public' });
    }

    const restrictedFolder = await FolderModel.getByLinkShareIdAny(req.params.linkShareId);
    if (!restrictedFolder) {
      return res.status(404).json({ success: false, message: 'Shared link not found or has been disabled' });
    }

    const user = await optionalAuth(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'This folder is restricted. Please sign in to access it.',
        code: 'AUTH_REQUIRED',
        linkShareId: req.params.linkShareId
      });
    }

      const { rows: [aclEntry] } = await pool.query(`
        SELECT * FROM folder_acl
        WHERE folder_id = $1 AND (auth_user_id = $2 OR email = $3)
        LIMIT 1
      `, [restrictedFolder.id, user.id || user.userId, user.email]);

      if (!aclEntry) {
        return res.status(403).json({ success: false, message: 'You do not have access to this folder.' });
      }

    return res.json({ success: true, data: restrictedFolder, accessMode: 'restricted', accessLevel: aclEntry.access_level });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/shared/folder/:linkShareId/children
 * List contents of a shared folder.
 */
router.get('/folder/:linkShareId/children', async (req, res) => {
  try {
    let folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (!folder) {
      const restricted = await FolderModel.getByLinkShareIdAny(req.params.linkShareId);
      if (!restricted) return res.status(404).json({ success: false, message: 'Shared link not found' });
      const user = await optionalAuth(req);
      if (!user) return res.status(401).json({ success: false, message: 'Authentication required', code: 'AUTH_REQUIRED' });
      const { rows: [aclEntry] } = await pool.query(`
        SELECT * FROM folder_acl
        WHERE folder_id = $1 AND (auth_user_id = $2 OR email = $3) LIMIT 1
      `, [restricted.id, user.id || user.userId, user.email]);
      if (!aclEntry) return res.status(403).json({ success: false, message: 'No access to this folder' });
      folder = restricted;
    }

    const { rows: folders } = await pool.query(`
      SELECT id, name, created_at, updated_at FROM folders
      WHERE parent_folder_id = $1 AND workspace_id = $2 ORDER BY name ASC
    `, [folder.id, folder.workspace_id]);

    const { rows: files } = await pool.query(`
      SELECT id, file_name, file_extension, file_size, mime_type, last_modified_at, created_at
      FROM files WHERE folder_id = $1 AND workspace_id = $2 AND status = 'ACTIVE' ORDER BY file_name ASC
    `, [folder.id, folder.workspace_id]);

    return res.json({ success: true, data: { folders, files } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
