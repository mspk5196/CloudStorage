import express from 'express';
import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import pool from '../config/db.js';
import authclient from '../auth/authClient.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const archiver = require('archiver');
import { Readable } from 'stream';
import { TaskModel } from '../models/TaskModel.js';
import fs from 'fs';
import os from 'os';
import path from 'path';

const router = express.Router();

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
      
      const userId = user.id || user.userId;
      if (restrictedFile.owner_auth_user_id !== userId) {
        const { rows: [aclEntry] } = await pool.query(`
          SELECT * FROM file_acl
          WHERE file_id = $1 AND (auth_user_id = $2 OR email = $3)
          LIMIT 1
        `, [restrictedFile.id, userId, user.email]);
        if (!aclEntry) {
          return res.status(403).json({ success: false, message: 'No access to this file' });
        }
      }
      file = restrictedFile;
      accessMode = 'restricted';
    }

    if (file.device_status !== 'ONLINE') {
      return res.status(400).json({ success: false, message: 'Source device is offline' });
    }

    const tempPath = path.join(os.tmpdir(), `cloudstorage_shared_dl_${Date.now()}_${file.id}`);
    
    await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { sourcePath: file.relative_path, tempPath }
    });

    let attempts = 0;
    const interval = setInterval(() => {
      if (fs.existsSync(tempPath)) {
        clearInterval(interval);
        res.download(tempPath, file.file_name, (err) => {
          if (!err) fs.unlink(tempPath, () => {});
        });
      } else {
        attempts++;
        if (attempts > 60) {
          clearInterval(interval);
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);
  } catch (err) {
    console.error('[Shared Download]', err);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to download shared file' });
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

    const userId = user.id || user.userId;
    let accessLevel = 'READ';

    if (restrictedFolder.owner_auth_user_id !== userId) {
      const { rows: [aclEntry] } = await pool.query(`
        SELECT * FROM folder_acl
        WHERE folder_id = $1 AND (auth_user_id = $2 OR email = $3)
        LIMIT 1
      `, [restrictedFolder.id, userId, user.email]);

      if (!aclEntry) {
        return res.status(403).json({ success: false, message: 'You do not have access to this folder.' });
      }
      accessLevel = aclEntry.access_level;
    } else {
      accessLevel = 'OWNER';
    }

    return res.json({ success: true, data: restrictedFolder, accessMode: 'restricted', accessLevel });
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
      
      const userId = user.id || user.userId;
      if (restricted.owner_auth_user_id !== userId) {
        const { rows: [aclEntry] } = await pool.query(`
          SELECT * FROM folder_acl
          WHERE folder_id = $1 AND (auth_user_id = $2 OR email = $3) LIMIT 1
        `, [restricted.id, userId, user.email]);
        if (!aclEntry) return res.status(403).json({ success: false, message: 'No access to this folder' });
      }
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

/**
 * GET /api/shared/folder/:linkShareId/download/:fileId
 * Download a specific file inside a shared folder
 */
router.get('/folder/:linkShareId/download/:fileId', async (req, res) => {
  try {
    let folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (!folder) {
      const restricted = await FolderModel.getByLinkShareIdAny(req.params.linkShareId);
      if (!restricted) return res.status(404).json({ success: false, message: 'Shared link not found' });
      const user = await optionalAuth(req);
      if (!user) return res.status(401).json({ success: false, message: 'Authentication required', code: 'AUTH_REQUIRED' });
      const userId = user.id || user.userId;
      if (restricted.owner_auth_user_id !== userId) {
        const { rows: [aclEntry] } = await pool.query(`
          SELECT * FROM folder_acl WHERE folder_id = $1 AND (auth_user_id = $2 OR email = $3) LIMIT 1
        `, [restricted.id, userId, user.email]);
        if (!aclEntry) return res.status(403).json({ success: false, message: 'No access to this folder' });
      }
      folder = restricted;
    }

    const { rows: [file] } = await pool.query(`
      SELECT f.*, d.status as device_status
      FROM files f
      JOIN devices d ON d.id = f.device_id
      WHERE f.id = $1 AND f.folder_id = $2 AND f.workspace_id = $3 AND f.status = 'ACTIVE'
    `, [req.params.fileId, folder.id, folder.workspace_id]);
    
    if (!file) return res.status(404).json({ success: false, message: 'File not found in this folder' });
    if (file.device_status !== 'ONLINE') return res.status(400).json({ success: false, message: 'Source device is offline' });

    const tempPath = path.join(os.tmpdir(), `cloudstorage_shared_dl_${Date.now()}_${file.id}`);
    
    await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { sourcePath: file.relative_path, tempPath }
    });

    let attempts = 0;
    const interval = setInterval(() => {
      if (fs.existsSync(tempPath)) {
        clearInterval(interval);
        res.download(tempPath, file.file_name, (err) => {
          if (!err) fs.unlink(tempPath, () => {});
        });
      } else {
        attempts++;
        if (attempts > 60) {
          clearInterval(interval);
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);
  } catch (err) {
    console.error('[Shared Folder File Download]', err);
    res.status(500).json({ success: false, message: 'Failed to download file' });
  }
});

/**
 * POST /api/shared/folder/:linkShareId/download-batch
 * Batch download multiple files as ZIP from a shared folder
 */
router.post('/folder/:linkShareId/download-batch', express.json(), async (req, res) => {
  try {
    const { fileIds } = req.body;
    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({ success: false, message: 'fileIds array required' });
    }

    let folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (!folder) {
      const restricted = await FolderModel.getByLinkShareIdAny(req.params.linkShareId);
      if (!restricted) return res.status(404).json({ success: false, message: 'Shared link not found' });
      const user = await optionalAuth(req);
      if (!user) return res.status(401).json({ success: false, message: 'Authentication required', code: 'AUTH_REQUIRED' });
      const userId = user.id || user.userId;
      if (restricted.owner_auth_user_id !== userId) {
        const { rows: [aclEntry] } = await pool.query(`
          SELECT * FROM folder_acl WHERE folder_id = $1 AND (auth_user_id = $2 OR email = $3) LIMIT 1
        `, [restricted.id, userId, user.email]);
        if (!aclEntry) return res.status(403).json({ success: false, message: 'No access to this folder' });
      }
      folder = restricted;
    }

    const { rows: files } = await pool.query(`
      SELECT f.*, d.status as device_status
      FROM files f
      JOIN devices d ON d.id = f.device_id
      WHERE f.id = ANY($1::int[]) AND f.folder_id = $2 AND f.workspace_id = $3 AND f.status = 'ACTIVE'
    `, [fileIds, folder.id, folder.workspace_id]);

    if (files.length === 0) return res.status(404).json({ success: false, message: 'No valid files found' });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="shared_files_${folder.name}.zip"`);

    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.on('error', err => { throw err; });
    archive.pipe(res);

    for (const file of files) {
      if (file.device_status === 'ONLINE') {
        const tempPath = path.join(os.tmpdir(), `cloudstorage_shared_zip_${Date.now()}_${file.id}`);
        await TaskModel.create({
          deviceId: file.device_id,
          action: 'UPLOAD_FILE',
          payload: { sourcePath: file.relative_path, tempPath }
        });

        // Wait up to 30s per file
        let attempts = 0;
        let downloaded = false;
        while (attempts < 60) {
          if (fs.existsSync(tempPath)) {
            archive.append(fs.createReadStream(tempPath), { name: file.file_name });
            // Cannot unlink immediately because archive.append streams it asynchronously
            // We should ideally track these and unlink them after archive finishes, but for MVP it's okay, OS temp clears on reboot.
            downloaded = true;
            break;
          }
          await new Promise(r => setTimeout(r, 500));
          attempts++;
        }
        if (!downloaded) {
          console.warn(`[Batch Download] Skipping file ${file.id} - device timeout`);
        }
      }
    }
    
    await archive.finalize();
  } catch (err) {
    console.error('[Shared Folder Batch Download]', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to create zip archive' });
    }
  }
});

export default router;
