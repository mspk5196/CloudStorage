import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { ACLModel } from '../models/ACLModel.js';
import { createTempTransferPath } from '../utils/tempPaths.js';
import pool from '../config/db.js';
import * as archiverModule from 'archiver';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

function createZipArchive(options = { zlib: { level: 5 } }) {
  if (archiverModule.ZipArchive) {
    return new archiverModule.ZipArchive(options);
  }
  const arch = archiverModule.default || archiverModule;
  if (typeof arch === 'function') {
    return arch('zip', options);
  }
  throw new Error('Could not initialize zip archiver');
}

const MSPK_MAGIC = Buffer.from('MSPK');
const ENC_KEY = crypto
  .createHash('sha256')
  .update(process.env.FILE_ENC_KEY_SECRET || 'MSPK_CLOUD_AT_REST_ENC_KEY_2026')
  .digest();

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

async function verifyWorkspaceAccess(workspaceId, authUserId) {
  // Strict authorization is delegated to ACLModel.checkInheritedAccess
  const ws = await WorkspaceModel.checkExists(workspaceId);
  if (!ws) throw Object.assign(new Error('Workspace not found'), { status: 404 });
  return ws;
}

export const getFolders = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const wsMember = await WorkspaceModel.getById(req.params.workspaceId, authUserId);
    if (!wsMember) {
      const exists = await WorkspaceModel.checkExists(req.params.workspaceId);
      if (!exists) return res.status(404).json({ success: false, message: 'Workspace not found' });
    }
    const folders = await FolderModel.getByWorkspace(req.params.workspaceId);

    // Enrich folders with effective access levels and strictly filter out inaccessible folders
    const userEmail = getUserEmail(req);
    const enrichedFolders = [];
    for (const f of folders) {
      const hasFull = await ACLModel.checkInheritedAccess(f.id, req.params.workspaceId, authUserId, userEmail, 'FULL');
      const hasWrite = hasFull ? true : await ACLModel.checkInheritedAccess(f.id, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      const hasRead = hasWrite ? true : await ACLModel.checkInheritedAccess(f.id, req.params.workspaceId, authUserId, userEmail, 'READ');

      if (!hasRead) continue;

      enrichedFolders.push({
        ...f,
        accessLevel: hasFull ? 'FULL' : (hasWrite ? 'WRITE' : 'READ')
      });
    }

    // If a folder's parent is inaccessible (e.g. a sub-group root for its Group Admin), promote it to root for display
    const accessibleIds = new Set(enrichedFolders.map(f => String(f.id)));
    const normalizedFolders = enrichedFolders.map(f => (
      f.parent_folder_id && !accessibleIds.has(String(f.parent_folder_id))
        ? { ...f, parent_folder_id: null }
        : f
    ));

    return res.json({ success: true, data: normalizedFolders });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const createFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { name, parentFolderId, deviceId } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Folder name is required' });

    // Enforce ACL on parent folder (or workspace root if null)
    const userEmail = getUserEmail(req);
    if (parentFolderId) {
      const hasAccess = await ACLModel.checkInheritedAccess(parentFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });
    } else {
      // At root level, fallback to workspace level check
      const hasAccess = await ACLModel.checkInheritedAccess(null, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required at root' });
    }

    let resolvedDeviceId = deviceId;

    if (!resolvedDeviceId) {
      if (parentFolderId) {
        const parent = await FolderModel.getById(parentFolderId, req.params.workspaceId);
        if (parent) resolvedDeviceId = parent.device_id;
      } else {
        const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
        const onlineDevice = devices.find(d => d.status === 'ONLINE');
        if (onlineDevice || devices[0]) resolvedDeviceId = (onlineDevice || devices[0]).id;
      }
    }

    const folder = await FolderModel.create({
      workspaceId:    req.params.workspaceId,
      deviceId:       resolvedDeviceId || null,
      parentFolderId: parentFolderId || null,
      name,
      createdBy:      authUserId,
    });

    if (folder.device_id) {
      const relPath = await FolderModel.getRelativePath(folder.id);
      await TaskModel.create({
        deviceId: folder.device_id,
        action: 'CREATE_FOLDER',
        payload: { path: relPath }
      });
    }

    return res.status(201).json({ success: true, data: folder });
  } catch (err) {
    console.error('[Folders] Create error:', err);
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const renameFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    // Enforce ACL
    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(req.params.folderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'name is required' });
    const moves = await FolderModel.rename(req.params.folderId, req.params.workspaceId, name);
    if (!moves) return res.status(404).json({ success: false, message: 'Folder not found' });
    for (const mv of moves) {
      if (mv.deviceId) {
        await TaskModel.create({
          deviceId: mv.deviceId,
          action: 'MOVE_FILE',
          payload: { oldPath: mv.oldPath, newPath: mv.newPath },
        }).catch((e) => console.error('Failed to queue MOVE_FILE task on folder rename:', e));
      }
    }
    return res.json({ success: true, message: 'Folder renamed' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const deleteFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    // Enforce ACL
    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(req.params.folderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    const folder = await FolderModel.getById(req.params.folderId, req.params.workspaceId);
    if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });
    const relPath = await FolderModel.getRelativePath(folder.id);

    // Support permanent delete via ?permanent=true; default is soft-delete to trash.
    const permanent = req.query.permanent === 'true';

    if (permanent) {
      const ok = await FolderModel.delete(req.params.folderId, req.params.workspaceId);
      if (!ok) return res.status(404).json({ success: false, message: 'Folder not found' });

      if (folder.device_id) {
        await TaskModel.create({
          deviceId: folder.device_id,
          action: 'DELETE_FOLDER',
          payload: { path: relPath }
        });
      }
      return res.json({ success: true, message: 'Folder permanently deleted' });
    }

    // Soft-delete: move folder + descendants + contained files to trash
    const deletedIds = await FolderModel.softDelete(req.params.folderId, req.params.workspaceId, authUserId);
    if (deletedIds.length === 0) return res.status(404).json({ success: false, message: 'Folder not found' });

    return res.json({
      success: true,
      message: 'Folder moved to trash',
      data: { foldersTrashed: deletedIds.length },
    });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const moveFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    const { targetFolderId } = req.body;

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(req.params.folderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    if (targetFolderId) {
      const targetHasAccess = await ACLModel.checkInheritedAccess(targetFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!targetHasAccess) return res.status(403).json({ success: false, message: 'Permission denied on destination folder' });
    }

    const moves = await FolderModel.move(req.params.folderId, req.params.workspaceId, targetFolderId || null);
    for (const mv of moves || []) {
      if (mv.deviceId) {
        await TaskModel.create({
          deviceId: mv.deviceId,
          action: 'MOVE_FILE',
          payload: { oldPath: mv.oldPath, newPath: mv.newPath },
        }).catch((e) => console.error('Failed to queue MOVE_FILE task on folder move:', e));
      }
    }
    return res.json({ success: true, message: 'Folder moved successfully' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const copyFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    const { targetFolderId } = req.body;

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(req.params.folderId, req.params.workspaceId, authUserId, userEmail, 'READ');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: READ access required on source' });

    if (targetFolderId) {
      const targetHasAccess = await ACLModel.checkInheritedAccess(targetFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!targetHasAccess) return res.status(403).json({ success: false, message: 'Permission denied on destination folder' });
    }

    const { newFolderId, fileCopies } = await FolderModel.copy(req.params.folderId, req.params.workspaceId, targetFolderId || null, authUserId);
    for (const cp of fileCopies || []) {
      if (cp.deviceId) {
        await TaskModel.create({
          deviceId: cp.deviceId,
          action: 'COPY_FILE',
          payload: { oldPath: cp.oldPath, newPath: cp.newPath },
        }).catch((e) => console.error('Failed to queue COPY_FILE task on folder copy:', e));
      }
    }
    return res.json({ success: true, message: 'Folder copied successfully', newFolderId });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

/**
 * Helper to safely stream decrypted or raw file content into an archiver zip
 */
function appendFileToArchive(archive, tempPath, entryName) {
  let isEncrypted = false;
  let iv = null;
  try {
    if (fs.existsSync(tempPath)) {
      const fd = fs.openSync(tempPath, 'r');
      const header = Buffer.alloc(20);
      const bytesRead = fs.readSync(fd, header, 0, 20, 0);
      fs.closeSync(fd);
      if (bytesRead >= 20 && header.subarray(0, 4).equals(MSPK_MAGIC)) {
        isEncrypted = true;
        iv = header.subarray(4, 20);
      }
    }
  } catch (_) {}

  if (isEncrypted && iv) {
    const readStream = fs.createReadStream(tempPath, { start: 20 });
    const decipher = crypto.createDecipheriv('aes-256-ctr', ENC_KEY, iv);
    archive.append(readStream.pipe(decipher), { name: entryName });
  } else {
    archive.append(fs.createReadStream(tempPath), { name: entryName });
  }
}

/**
 * Download a folder as a ZIP archive
 * Preserves folder structure and decrypts encrypted files on-the-fly
 */
export const downloadFolder = async (req, res) => {
  const createdTempPaths = [];
  const cleanup = () => {
    createdTempPaths.forEach(p => {
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (_) {}
    });
  };
  res.on('finish', cleanup);
  res.on('close', cleanup);

  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const folder = await FolderModel.getById(req.params.folderId, req.params.workspaceId);
    if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(folder.id, req.params.workspaceId, authUserId, userEmail, 'READ');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: READ access required' });

    // Fetch all descendant folders and their files via recursive CTE
    const { rows: files } = await pool.query(`
      WITH RECURSIVE subfolders AS (
        SELECT id, parent_folder_id, name,
               CAST(name AS text) AS path
        FROM folders
        WHERE id = $1 AND workspace_id = $2 AND (status IS DISTINCT FROM 'DELETED')
        UNION ALL
        SELECT f.id, f.parent_folder_id, f.name,
               s.path || '/' || f.name AS path
        FROM folders f
        JOIN subfolders s ON f.parent_folder_id = s.id
        WHERE f.workspace_id = $2 AND (f.status IS DISTINCT FROM 'DELETED')
      )
      SELECT f.id, f.file_name, f.file_extension, f.file_size, f.mime_type, f.device_id, f.relative_path, f.folder_id,
             s.path as folder_path,
             d.status as device_status, d.device_name
      FROM files f
      JOIN subfolders s ON f.folder_id = s.id
      JOIN devices d ON d.id = f.device_id
      WHERE f.workspace_id = $2 AND f.status = 'ACTIVE'
    `, [folder.id, req.params.workspaceId]);

    // Check if any devices hosting these files are offline
    const offlineDevice = files.find(f => f.device_status !== 'ONLINE');
    if (offlineDevice) {
      return res.status(503).json({
        success: false,
        message: `${offlineDevice.device_name || 'Storage device'} is currently offline. Please ensure the MyStor Connector app is running on the host device.`
      });
    }

    const zipName = `${folder.name || 'folder'}.zip`;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(zipName)}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Type');

    const archive = createZipArchive({ zlib: { level: 5 } });
    archive.on('error', err => {
      console.error('[Archiver Error]:', err);
      if (!res.headersSent) res.status(500).json({ success: false, message: 'Archive error' });
    });
    archive.pipe(res);

    if (files.length === 0) {
      // Empty folder
      archive.append(Buffer.from(''), { name: `${folder.name}/.empty` });
      await archive.finalize();
      return;
    }

    for (const file of files) {
      const tempPath = createTempTransferPath('folder_zip', file.id);
      createdTempPaths.push(tempPath);

      let taskId = null;
      try {
        taskId = await TaskModel.create({
          deviceId: file.device_id,
          action: 'UPLOAD_FILE',
          payload: {
            sourcePath: file.relative_path,
            tempPath: tempPath,
            size: file.file_size || 0,
            fileName: file.file_name
          }
        });

        // Wait up to 30 seconds for connector to upload
        let attempts = 0;
        let ready = false;
        while (attempts < 60) {
          if (fs.existsSync(tempPath)) {
            ready = true;
            break;
          }
          if (attempts % 4 === 3 && taskId) {
            const tr = await TaskModel.getById(taskId).catch(() => null);
            if (tr?.status === 'FAILED') break;
          }
          await new Promise(r => setTimeout(r, 500));
          attempts++;
        }

        if (ready) {
          if (taskId) {
            TaskModel.updateStatus(taskId, file.device_id, 'COMPLETED').catch(() => {});
          }

          let ext = file.file_extension ? file.file_extension.replace(/^\./, '') : '';
          let downloadName = file.file_name || 'file';
          if (ext && !downloadName.toLowerCase().endsWith('.' + ext.toLowerCase())) {
            downloadName = `${downloadName}.${ext}`;
          }

          const entryName = file.folder_path
            ? `${file.folder_path}/${downloadName}`
            : `${folder.name}/${downloadName}`;

          appendFileToArchive(archive, tempPath, entryName);
        } else {
          if (taskId) {
            TaskModel.updateStatus(taskId, file.device_id, 'FAILED', 'Device timed out uploading file').catch(() => {});
          }
          console.warn(`[Folder Zip] Skipping file ${file.id} - device timeout`);
        }
      } catch (fErr) {
        console.error(`[Folder Zip] Error retrieving file ${file.id}:`, fErr);
      }
    }

    await archive.finalize();
  } catch (err) {
    console.error('[Folder Download Error]:', err);
    cleanup();
    if (!res.headersSent) {
      return res.status(err.status || 500).json({ success: false, message: err.message || 'Failed to download folder as zip' });
    }
  }
};

/**
 * Batch download multiple selected files & folders as a single ZIP archive
 */
export const downloadBatch = async (req, res) => {
  const createdTempPaths = [];
  const cleanup = () => {
    createdTempPaths.forEach(p => {
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (_) {}
    });
  };
  res.on('finish', cleanup);
  res.on('close', cleanup);

  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    let fileIds = req.body?.fileIds || (req.query?.fileIds ? String(req.query.fileIds).split(',').filter(Boolean) : []);
    let folderIds = req.body?.folderIds || (req.query?.folderIds ? String(req.query.folderIds).split(',').filter(Boolean) : []);
    if (fileIds.length === 0 && folderIds.length === 0) {
      return res.status(400).json({ success: false, message: 'No items selected for download' });
    }

    // Collect all files: direct fileIds + descendant files from folderIds
    let allFiles = [];

    if (fileIds.length > 0) {
      const { rows: directFiles } = await pool.query(`
        SELECT f.id, f.file_name, f.file_extension, f.file_size, f.mime_type, f.device_id, f.relative_path, f.folder_id,
               '' as folder_path,
               d.status as device_status, d.device_name
        FROM files f
        JOIN devices d ON d.id = f.device_id
        WHERE f.id = ANY($1::bigint[]) AND f.workspace_id = $2 AND f.status = 'ACTIVE'
      `, [fileIds, req.params.workspaceId]);
      allFiles.push(...directFiles);
    }

    if (folderIds.length > 0) {
      const { rows: folderFiles } = await pool.query(`
        WITH RECURSIVE subfolders AS (
          SELECT id, parent_folder_id, name,
                 CAST(name AS text) AS path
          FROM folders
          WHERE id = ANY($1::bigint[]) AND workspace_id = $2 AND (status IS DISTINCT FROM 'DELETED')
          UNION ALL
          SELECT f.id, f.parent_folder_id, f.name,
                 s.path || '/' || f.name AS path
          FROM folders f
          JOIN subfolders s ON f.parent_folder_id = s.id
          WHERE f.workspace_id = $2 AND (f.status IS DISTINCT FROM 'DELETED')
        )
        SELECT f.id, f.file_name, f.file_extension, f.file_size, f.mime_type, f.device_id, f.relative_path, f.folder_id,
               s.path as folder_path,
               d.status as device_status, d.device_name
        FROM files f
        JOIN subfolders s ON f.folder_id = s.id
        JOIN devices d ON d.id = f.device_id
        WHERE f.workspace_id = $2 AND f.status = 'ACTIVE'
      `, [folderIds, req.params.workspaceId]);
      allFiles.push(...folderFiles);
    }

    // Deduplicate files by id
    const seenIds = new Set();
    allFiles = allFiles.filter(f => {
      if (seenIds.has(f.id)) return false;
      seenIds.add(f.id);
      return true;
    });

    const offlineDevice = allFiles.find(f => f.device_status !== 'ONLINE');
    if (offlineDevice) {
      return res.status(503).json({
        success: false,
        message: `${offlineDevice.device_name || 'Storage device'} is currently offline. Please ensure the MyStor Connector app is running on the host device.`
      });
    }

    const zipName = `download_${Date.now()}.zip`;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(zipName)}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Type');

    const archive = createZipArchive({ zlib: { level: 5 } });
    archive.on('error', err => {
      console.error('[Batch Archiver Error]:', err);
      if (!res.headersSent) res.status(500).json({ success: false, message: 'Archive error' });
    });
    archive.pipe(res);

    for (const file of allFiles) {
      const tempPath = createTempTransferPath('batch_zip', file.id);
      createdTempPaths.push(tempPath);

      let taskId = null;
      try {
        taskId = await TaskModel.create({
          deviceId: file.device_id,
          action: 'UPLOAD_FILE',
          payload: {
            sourcePath: file.relative_path,
            tempPath: tempPath,
            size: file.file_size || 0,
            fileName: file.file_name
          }
        });

        let attempts = 0;
        let ready = false;
        while (attempts < 60) {
          if (fs.existsSync(tempPath)) {
            ready = true;
            break;
          }
          if (attempts % 4 === 3 && taskId) {
            const tr = await TaskModel.getById(taskId).catch(() => null);
            if (tr?.status === 'FAILED') break;
          }
          await new Promise(r => setTimeout(r, 500));
          attempts++;
        }

        if (ready) {
          if (taskId) {
            TaskModel.updateStatus(taskId, file.device_id, 'COMPLETED').catch(() => {});
          }

          let ext = file.file_extension ? file.file_extension.replace(/^\./, '') : '';
          let downloadName = file.file_name || 'file';
          if (ext && !downloadName.toLowerCase().endsWith('.' + ext.toLowerCase())) {
            downloadName = `${downloadName}.${ext}`;
          }

          const entryName = file.folder_path ? `${file.folder_path}/${downloadName}` : downloadName;
          appendFileToArchive(archive, tempPath, entryName);
        } else {
          if (taskId) {
            TaskModel.updateStatus(taskId, file.device_id, 'FAILED', 'Device timed out uploading file').catch(() => {});
          }
        }
      } catch (fErr) {
        console.error(`[Batch Zip] Error retrieving file ${file.id}:`, fErr);
      }
    }

    await archive.finalize();
  } catch (err) {
    console.error('[Batch Download Error]:', err);
    cleanup();
    if (!res.headersSent) {
      return res.status(err.status || 500).json({ success: false, message: err.message || 'Batch download failed' });
    }
  }
};
