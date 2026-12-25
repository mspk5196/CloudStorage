import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import pool from '../config/db.js';
import authclient from '../auth/authClient.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const archiver = require('archiver');
import { TaskModel } from '../models/TaskModel.js';
import { createTempTransferPath } from '../utils/tempPaths.js';
import fs from 'fs';
import { verifyLinkPassword } from '../utils/linkPassword.js';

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
 * Guard for public link access: checks expiry, password, and download cap.
 * Password is read from (in order): req.body.linkPassword, ?pw= query param,
 * or the 'x-link-password' header.
 * Returns null if access is allowed, otherwise a { status, payload } to respond with.
 */
async function checkLinkAccess(item, req) {
  // Expired link
  if (item.link_expires_at && new Date(item.link_expires_at).getTime() <= Date.now()) {
    return {
      status: 410,
      payload: { success: false, message: 'This share link has expired', code: 'LINK_EXPIRED' },
    };
  }

  // Password-protected link
  if (item.link_password_hash) {
    const supplied = req.body?.linkPassword || req.query?.pw || req.headers['x-link-password'];
    if (!verifyLinkPassword(supplied, item.link_password_hash)) {
      return {
        status: 401,
        payload: {
          success: false,
          message: 'This share link is password protected',
          code: 'LINK_PASSWORD_REQUIRED',
          requiresPassword: true,
        },
      };
    }
  }

  // Download cap — only enforced on download endpoints (those call consumeLinkDownload)
  return null;
}

/**
 * Returns true if the link has hit its max-download cap.
 * Callers that actually serve a download must use Model.consumeLinkDownload()
 * to atomically increment the counter instead of this check alone.
 */
function linkCapReached(item) {
  return item.link_max_downloads != null && item.link_download_count >= item.link_max_downloads;
}

/** Verify targetFolderId is equal to or a descendant of rootFolderId within workspaceId */
async function isFolderDescendant(targetFolderId, rootFolderId, workspaceId) {
  const target = parseInt(targetFolderId, 10);
  const root = parseInt(rootFolderId, 10);
  if (!Number.isFinite(target) || !Number.isFinite(root)) return false;
  if (target === root) return true;
  let currentId = target;
  let depth = 0;
  while (currentId && depth < 50) {
    const { rows: [row] } = await pool.query(
      'SELECT id, parent_folder_id FROM folders WHERE id = $1 AND workspace_id = $2 AND status != \'DELETED\'',
      [currentId, workspaceId]
    );
    if (!row) return false;
    const parentId = row.parent_folder_id != null ? parseInt(row.parent_folder_id, 10) : null;
    if (parentId === root) return true;
    currentId = parentId;
    depth++;
  }
  return false;
}

/** Public metadata preview (no auth required) for restricted/password link cards */
export const getSharedMeta = async (req, res) => {
  try {
    const { type, linkShareId } = req.params;
    if (type === 'file') {
      const { rows: [row] } = await pool.query(`
        SELECT f.id, f.file_name, f.file_extension, f.file_size, f.mime_type, f.workspace_id,
               f.link_enabled, f.link_access_level, f.link_expires_at, f.link_max_downloads, f.link_download_count,
               (f.link_password_hash IS NOT NULL) AS requires_password,
               w.name AS workspace_name
        FROM files f
        JOIN workspaces w ON w.id = f.workspace_id
        WHERE f.link_share_id = $1 AND f.status = 'ACTIVE'
        LIMIT 1
      `, [linkShareId]);
      if (!row) return res.status(404).json({ success: false, message: 'Shared link not found' });
      return res.json({
        success: true,
        data: {
          itemType: 'file',
          itemName: row.file_name,
          fileSize: row.file_size,
          fileExtension: row.file_extension,
          mimeType: row.mime_type,
          workspaceId: row.workspace_id,
          workspaceName: row.workspace_name,
          accessMode: row.link_enabled ? 'public' : 'restricted',
          requiresPassword: !!row.requires_password,
          expiresAt: row.link_expires_at || null,
          maxDownloads: row.link_max_downloads ?? null,
          downloadCount: row.link_download_count ?? 0,
        },
      });
    }

    if (type === 'folder') {
      const { rows: [row] } = await pool.query(`
        SELECT fd.id, fd.name, fd.workspace_id,
               fd.link_enabled, fd.link_access_level, fd.link_expires_at, fd.link_max_downloads, fd.link_download_count,
               (fd.link_password_hash IS NOT NULL) AS requires_password,
               w.name AS workspace_name
        FROM folders fd
        JOIN workspaces w ON w.id = fd.workspace_id
        WHERE fd.link_share_id = $1 AND fd.status != 'DELETED'
        LIMIT 1
      `, [linkShareId]);
      if (!row) return res.status(404).json({ success: false, message: 'Shared link not found' });
      return res.json({
        success: true,
        data: {
          itemType: 'folder',
          itemName: row.name,
          workspaceId: row.workspace_id,
          workspaceName: row.workspace_name,
          accessMode: row.link_enabled ? 'public' : 'restricted',
          requiresPassword: !!row.requires_password,
          expiresAt: row.link_expires_at || null,
          maxDownloads: row.link_max_downloads ?? null,
          downloadCount: row.link_download_count ?? 0,
        },
      });
    }

    return res.status(400).json({ success: false, message: 'Invalid share type' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getSharedFile = async (req, res) => {
  try {
    // First try public access
    const file = await FileModel.getByLinkShareId(req.params.linkShareId);
    if (file) {
      const denied = await checkLinkAccess(file, req);
      if (denied) return res.status(denied.status).json(denied.payload);

      let accessLevel = file.link_access_level || 'READ';
      const user = await optionalAuth(req);
      if (user) {
        const userId = user.id || user.userId;
        if (file.owner_auth_user_id === userId) {
          accessLevel = 'OWNER';
        } else {
          const { rows: [aclEntry] } = await pool.query(`
            SELECT access_level FROM file_acl
            WHERE file_id = $1 AND (auth_user_id = $2 OR LOWER(email) = LOWER($3))
            LIMIT 1
          `, [file.id, userId, user.email || '']);
          if (aclEntry && (aclEntry.access_level === 'WRITE' || aclEntry.access_level === 'FULL')) {
            accessLevel = aclEntry.access_level;
          }
        }
      }

      // Strip sensitive link metadata from the public payload
      const { link_password_hash, ...safeFile } = file;
      return res.json({
        success: true,
        data: safeFile,
        accessMode: 'public',
        accessLevel,
        requiresPassword: !!file.link_password_hash,
        expiresAt: file.link_expires_at || null,
      });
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
};

export const downloadSharedFile = async (req, res) => {
  try {
    let file = await FileModel.getByLinkShareId(req.params.linkShareId);
    let accessMode = 'public';

    if (file) {
      const denied = await checkLinkAccess(file, req);
      if (denied) return res.status(denied.status).json(denied.payload);

      // Atomically claim a download slot against the max-downloads cap.
      const allowed = await FileModel.consumeLinkDownload(req.params.linkShareId);
      if (!allowed) {
        return res.status(429).json({ success: false, message: 'Download limit reached for this link', code: 'LINK_LIMIT_REACHED' });
      }
    }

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

    const tempPath = createTempTransferPath('shared_dl', file.id);

    const taskId = await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { sourcePath: file.relative_path, tempPath }
    });

    let attempts = 0;
    let settled = false;
    const interval = setInterval(async () => {
      if (settled) return;
      if (fs.existsSync(tempPath)) {
        settled = true;
        clearInterval(interval);
        let downloadName = file.file_name || 'download';
        if (file.file_extension) {
          const extStr = file.file_extension.replace(/^\./, '');
          if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
            downloadName = `${downloadName}.${extStr}`;
          }
        }
        res.setHeader('Content-Type', file.mime_type || 'application/octet-stream');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        if (req.query.inline === 'true') {
          res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(downloadName)}"`);
          res.sendFile(tempPath, (err) => {
            if (!err) fs.unlink(tempPath, () => {});
          });
        } else {
          res.download(tempPath, downloadName, (err) => {
            if (!err) fs.unlink(tempPath, () => {});
          });
        }
      } else {
        attempts++;
        if (attempts % 4 === 0 && taskId) {
          const tr = await TaskModel.getById(taskId).catch(() => null);
          if (tr?.status === 'FAILED') {
            settled = true;
            clearInterval(interval);
            if (!res.headersSent) {
              res.status(424).json({ success: false, message: tr.error_message || 'Host storage device failed to supply file' });
            }
            return;
          }
        }
        if (attempts > 160) {
          settled = true;
          clearInterval(interval);
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);
  } catch (err) {
    console.error('[Shared Download]', err);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to download shared file' });
  }
};

export const getSharedFolder = async (req, res) => {
  try {
    const folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (folder) {
      const denied = await checkLinkAccess(folder, req);
      if (denied) return res.status(denied.status).json(denied.payload);

      let accessLevel = folder.link_access_level || 'READ';
      const user = await optionalAuth(req);
      if (user) {
        const userId = user.id || user.userId;
        if (folder.owner_auth_user_id === userId) {
          accessLevel = 'OWNER';
        } else {
          const { rows: [aclEntry] } = await pool.query(`
            SELECT access_level FROM folder_acl
            WHERE folder_id = $1 AND (auth_user_id = $2 OR LOWER(email) = LOWER($3))
            LIMIT 1
          `, [folder.id, userId, user.email || '']);
          if (aclEntry && (aclEntry.access_level === 'WRITE' || aclEntry.access_level === 'FULL')) {
            accessLevel = aclEntry.access_level;
          }
        }
      }

      const { link_password_hash, ...safeFolder } = folder;
      return res.json({
        success: true,
        data: safeFolder,
        accessMode: 'public',
        accessLevel,
        requiresPassword: !!folder.link_password_hash,
        expiresAt: folder.link_expires_at || null,
      });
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
};

export const getSharedFolderChildren = async (req, res) => {
  try {
    let folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (folder) {
      const denied = await checkLinkAccess(folder, req);
      if (denied) return res.status(denied.status).json(denied.payload);
    }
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

    let targetFolderId = folder.id;
    const rawSubFolderId = req.query.subFolderId;
    if (rawSubFolderId && rawSubFolderId !== 'null' && rawSubFolderId !== 'undefined') {
      const valid = await isFolderDescendant(rawSubFolderId, folder.id, folder.workspace_id);
      if (!valid) {
        return res.status(403).json({ success: false, message: 'Subfolder is outside shared root' });
      }
      targetFolderId = parseInt(rawSubFolderId, 10);
    }

    const { rows: folders } = await pool.query(`
      SELECT id, name, created_at, updated_at FROM folders
      WHERE parent_folder_id = $1 AND workspace_id = $2 AND status != 'DELETED' ORDER BY name ASC
    `, [targetFolderId, folder.workspace_id]);

    const { rows: files } = await pool.query(`
      SELECT id, file_name, file_extension, file_size, mime_type, last_modified_at, created_at
      FROM files WHERE folder_id = $1 AND workspace_id = $2 AND status = 'ACTIVE' ORDER BY file_name ASC
    `, [targetFolderId, folder.workspace_id]);

    return res.json({ success: true, data: { folders, files, currentFolderId: targetFolderId } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const downloadSharedFolderFile = async (req, res) => {
  try {
    let folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (folder) {
      const denied = await checkLinkAccess(folder, req);
      if (denied) return res.status(denied.status).json(denied.payload);
      // Atomically claim a download slot against the folder link's cap.
      const allowed = await FolderModel.consumeLinkDownload(req.params.linkShareId);
      if (!allowed) {
        return res.status(429).json({ success: false, message: 'Download limit reached for this link', code: 'LINK_LIMIT_REACHED' });
      }
    }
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

    let targetFolderId = folder.id;
    const rawSubFolderId = req.query.subFolderId;
    if (rawSubFolderId && rawSubFolderId !== 'null' && rawSubFolderId !== 'undefined') {
      const valid = await isFolderDescendant(rawSubFolderId, folder.id, folder.workspace_id);
      if (!valid) return res.status(403).json({ success: false, message: 'Subfolder is outside shared root' });
      targetFolderId = parseInt(rawSubFolderId, 10);
    }

    const { rows: [file] } = await pool.query(`
      SELECT f.*, d.status as device_status
      FROM files f
      JOIN devices d ON d.id = f.device_id
      WHERE f.id = $1 AND f.folder_id = $2 AND f.workspace_id = $3 AND f.status = 'ACTIVE'
    `, [req.params.fileId, targetFolderId, folder.workspace_id]);
    
    if (!file) return res.status(404).json({ success: false, message: 'File not found in this folder' });
    if (file.device_status !== 'ONLINE') return res.status(400).json({ success: false, message: 'Source device is offline' });

    const tempPath = createTempTransferPath('shared_dl', file.id);

    const taskId = await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { sourcePath: file.relative_path, tempPath }
    });

    let attempts = 0;
    let settled = false;
    const interval = setInterval(async () => {
      if (settled) return;
      if (fs.existsSync(tempPath)) {
        settled = true;
        clearInterval(interval);
        let downloadName = file.file_name || 'download';
        if (file.file_extension) {
          const extStr = file.file_extension.replace(/^\./, '');
          if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
            downloadName = `${downloadName}.${extStr}`;
          }
        }
        res.setHeader('Content-Type', file.mime_type || 'application/octet-stream');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        if (req.query.inline === 'true') {
          res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(downloadName)}"`);
          res.sendFile(tempPath, (err) => {
            if (!err) fs.unlink(tempPath, () => {});
          });
        } else {
          res.download(tempPath, downloadName, (err) => {
            if (!err) fs.unlink(tempPath, () => {});
          });
        }
      } else {
        attempts++;
        if (attempts % 4 === 0 && taskId) {
          const tr = await TaskModel.getById(taskId).catch(() => null);
          if (tr?.status === 'FAILED') {
            settled = true;
            clearInterval(interval);
            if (!res.headersSent) {
              res.status(424).json({ success: false, message: tr.error_message || 'Host storage device failed to supply file' });
            }
            return;
          }
        }
        if (attempts > 160) {
          settled = true;
          clearInterval(interval);
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);
  } catch (err) {
    console.error('[Shared Folder File Download]', err);
    res.status(500).json({ success: false, message: 'Failed to download file' });
  }
};

export const downloadSharedFolderBatch = async (req, res) => {
  try {
    const { fileIds } = req.body;
    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({ success: false, message: 'fileIds array required' });
    }

    let folder = await FolderModel.getByLinkShareId(req.params.linkShareId);
    if (folder) {
      const denied = await checkLinkAccess(folder, req);
      if (denied) return res.status(denied.status).json(denied.payload);
      // Batch download counts as ONE download against the cap.
      const allowed = await FolderModel.consumeLinkDownload(req.params.linkShareId);
      if (!allowed) {
        return res.status(429).json({ success: false, message: 'Download limit reached for this link', code: 'LINK_LIMIT_REACHED' });
      }
    }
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
        const tempPath = createTempTransferPath('shared_zip', file.id);
        const taskId = await TaskModel.create({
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
            downloaded = true;
            break;
          }
          if (attempts % 4 === 3 && taskId) {
            const tr = await TaskModel.getById(taskId).catch(() => null);
            if (tr?.status === 'FAILED') break;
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
};
