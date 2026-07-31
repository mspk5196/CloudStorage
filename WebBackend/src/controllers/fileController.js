import pool from '../config/db.js';
import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { TaskModel } from '../models/TaskModel.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { ACLModel } from '../models/ACLModel.js';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';

const MSPK_MAGIC = Buffer.from('MSPK');
const ENC_KEY = crypto.createHash('sha256').update('MSPK_CLOUD_AT_REST_ENC_KEY_2026').digest();

function sendDecryptedOrRawFile(filePath, downloadName, mimeType, res) {
  try {
    let isEncrypted = false;
    let iv = null;

    if (fs.existsSync(filePath)) {
      const fd = fs.openSync(filePath, 'r');
      const header = Buffer.alloc(20);
      const bytesRead = fs.readSync(fd, header, 0, 20, 0);
      fs.closeSync(fd);

      if (bytesRead >= 20 && header.subarray(0, 4).equals(MSPK_MAGIC)) {
        isEncrypted = true;
        iv = header.subarray(4, 20);
      }
    }

    res.setHeader('Content-Type', mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(downloadName)}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');

    if (isEncrypted) {
      const readStream = fs.createReadStream(filePath, { start: 20 });
      const decipher = crypto.createDecipheriv('aes-256-ctr', ENC_KEY, iv);
      readStream.pipe(decipher).pipe(res);
      readStream.on('end', () => {
        fs.unlink(filePath, () => {});
      });
      readStream.on('error', () => {
        fs.unlink(filePath, () => {});
      });
    } else {
      res.download(filePath, downloadName, (err) => {
        if (!err) fs.unlink(filePath, () => {});
      });
    }
  } catch (err) {
    console.error('Error serving decrypted file:', err);
    if (!res.headersSent) res.status(500).send('Error serving file');
  }
}

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId
      || u.auth_user_id
      || u.id
      || u.user_id
      || u.sub
      || u.user?.id
      || u.user?.userId
      || u.user?.sub;
}

function getUserEmail(req) {
  const u = req.user;
  if (!u) return null;
  return u.email || u.user?.email;
}

async function verifyWorkspaceAccess(workspaceId, authUserId) {
  const ws = await WorkspaceModel.checkExists(workspaceId);
  if (!ws) throw new Error('Workspace not found');
  return ws;
}

export const getFiles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { folderId, limit = 100, offset = 0 } = req.query;

    const files = await FileModel.getByWorkspace(req.params.workspaceId, {
      folderId: (folderId && folderId !== 'null' && folderId !== 'root' && folderId !== 'undefined') ? parseInt(folderId) : null,
      limit:    parseInt(limit),
      offset:   parseInt(offset),
    });

    const userEmail = getUserEmail(req);
    const enrichedFiles = [];
    for (const f of files) {
      const hasFull = await ACLModel.checkFileInheritedAccess(f.id, f.folder_id, req.params.workspaceId, authUserId, userEmail, 'FULL');
      const hasWrite = hasFull ? true : await ACLModel.checkFileInheritedAccess(f.id, f.folder_id, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      const hasRead = hasWrite ? true : await ACLModel.checkFileInheritedAccess(f.id, f.folder_id, req.params.workspaceId, authUserId, userEmail, 'READ');
      
      enrichedFiles.push({
        ...f,
        accessLevel: hasFull ? 'FULL' : (hasWrite ? 'WRITE' : (hasRead ? 'READ' : 'NONE')),
      });
    }

    return res.json({ success: true, data: enrichedFiles });
  } catch (err) {
    console.error('Get files error:', err);
    return res.status(err.message.includes('not found') ? 404 : 500).json({ success: false, message: err.message || 'Failed to fetch files' });
  }
};

export const getFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.query.workspaceId, authUserId);

    const file = await FileModel.getById(req.params.fileId, req.query.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    return res.json({ success: true, data: file });
  } catch (err) {
    console.error('Get file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch file' });
  }
};

export const getFileById = getFile;

export const uploadFiles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    let { folderId, deviceId } = req.body;
    const targetFolderId = (folderId && folderId !== 'null' && folderId !== 'undefined' && folderId !== 'root')
      ? parseInt(folderId)
      : null;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    let totalUploadSize = 0;
    for (const f of req.files) {
      totalUploadSize += f.size;
    }

    let limit = null;
    if (targetFolderId) {
      limit = await ACLModel.getEffectiveStorageLimit(targetFolderId, req.params.workspaceId, authUserId);
    }
    if (limit === null || limit === undefined) {
      const { rows: [acl] } = await pool.query(
        "SELECT storage_limit_bytes FROM folder_acl WHERE workspace_id = $1 AND auth_user_id = $2",
        [req.params.workspaceId, authUserId]
      );
      limit = acl?.storage_limit_bytes;
    }

    if (limit !== null && limit !== undefined) {
      const { rows: [consumption] } = await pool.query(
        "SELECT COALESCE(SUM(file_size), 0) as consumed FROM files WHERE workspace_id = $1 AND created_by_auth_user_id = $2 AND status = 'ACTIVE'",
        [req.params.workspaceId, authUserId]
      );
      const consumed = parseInt(consumption.consumed || 0);
      if (consumed + totalUploadSize > limit) {
        return res.status(400).json({
          success: false,
          message: `Upload exceeds storage quota. Limit: ${limit} bytes, Consumed: ${consumed} bytes, New Upload: ${totalUploadSize} bytes.`
        });
      }
    }

    if (!deviceId) {
      if (targetFolderId) {
        const parent = await FolderModel.getById(targetFolderId, req.params.workspaceId);
        if (parent) deviceId = parent.device_id;
      }
      if (!deviceId) {
        const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
        if (devices.length > 0) deviceId = devices[0].id;
      }
    }

    if (!deviceId) {
      return res.status(400).json({ success: false, message: 'No active device found for this workspace' });
    }

    let folderPath = '';
    if (targetFolderId) {
      folderPath = await FolderModel.getRelativePath(targetFolderId);
    }

    const fileRecords = [];
    for (const file of req.files) {
      let relPath = file.originalname;
      if (targetFolderId) {
        relPath = `${folderPath}/${file.originalname}`;
      }

      const fileExt = path.extname(file.originalname) || null;
      fileRecords.push({
        fileName: file.originalname,
        fileExtension: fileExt,
        mimeType: file.mimetype || 'application/octet-stream',
        fileSize: file.size,
        fileHash: null,
        relativePath: relPath,
        folderId: targetFolderId,
        lastModifiedAt: new Date().toISOString(),
        createdByAuthUserId: authUserId,
      });
      
      await TaskModel.create({
        deviceId: parseInt(deviceId),
        action: 'DOWNLOAD_FILE',
        payload: { 
          tempPath: file.path, 
          targetPath: relPath, 
          size: file.size 
        }
      });
    }

    await FileModel.upsertBatch(req.params.workspaceId, parseInt(deviceId), fileRecords);

    return res.json({ success: true, message: 'Upload queued' });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ success: false, message: 'Failed to queue upload' });
  }
};

export const downloadFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(file.folder_id || null, req.params.workspaceId, authUserId, userEmail, 'READ');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: READ access required' });

    const tempPath = path.join(os.tmpdir(), `cloudstorage_dl_${Date.now()}_${file.id}`);

    let downloadName = file.file_name || 'download';
    if (file.file_extension) {
      const extStr = file.file_extension.replace(/^\./, '');
      if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
        downloadName = `${downloadName}.${extStr}`;
      }
    }

    const taskId = await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { 
        sourcePath: file.relative_path,
        tempPath: tempPath 
      }
    });

    let attempts = 0;
    const interval = setInterval(() => {
      if (fs.existsSync(tempPath)) {
        clearInterval(interval);
        sendDecryptedOrRawFile(tempPath, downloadName, file.mime_type, res);
      } else {
        attempts++;
        if (attempts > 60) {
          clearInterval(interval);
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);
  } catch (err) {
    console.error('Download wait error:', err);
    if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to initiate download' });
  }
};

export const deleteFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(file.folder_id || null, req.params.workspaceId, authUserId, userEmail, 'FULL');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: FULL access required' });

    await FileModel.deleteById(file.id, req.params.workspaceId);

    await TaskModel.create({
      deviceId: file.device_id,
      action: 'DELETE_FILE',
      payload: { path: file.relative_path }
    });

    return res.json({ success: true, message: 'File deleted' });
  } catch (err) {
    console.error('Delete file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete file' });
  }
};

export const renameFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });

    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkInheritedAccess(file.folder_id || null, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    await FileModel.rename(file.id, req.params.workspaceId, name);

    await TaskModel.create({
      deviceId: file.device_id,
      action: 'RENAME_FILE',
      payload: { oldPath: file.relative_path, newName: name }
    });

    return res.json({ success: true, message: 'File renamed' });
  } catch (err) {
    console.error('Rename file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to rename file' });
  }
};

export const getSharedFiles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const files = await FileModel.getSharedFiles(authUserId);
    return res.json({ success: true, data: files });
  } catch (err) {
    console.error('Get shared files error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch shared files' });
  }
};

export const getFileAcl = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    const acl = await ACLModel.getFileACL(req.params.fileId);
    return res.json({ success: true, data: acl });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const setFileAcl = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    const { targetAuthUserId, accessLevel } = req.body;
    await ACLModel.setFileACL(req.params.fileId, targetAuthUserId, accessLevel);
    return res.json({ success: true, message: 'ACL updated' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const indexFiles = async (req, res) => {
  try {
    const { workspaceId, files } = req.body;
    if (!workspaceId || !Array.isArray(files)) {
      return res.status(400).json({ success: false, message: 'workspaceId and files array required' });
    }
    const result = await FileModel.upsertBatch(workspaceId, req.device.id, files);
    return res.json({ success: true, data: result });
  } catch (err) {
    console.error('Index files error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const moveFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    const { targetFolderId } = req.body;

    const userEmail = getUserEmail(req);
    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const hasAccess = await ACLModel.checkFileInheritedAccess(file.id, file.folder_id, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    if (targetFolderId) {
      const targetHasAccess = await ACLModel.checkInheritedAccess(targetFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!targetHasAccess) return res.status(403).json({ success: false, message: 'Permission denied on destination folder' });
    }

    await FileModel.move(req.params.fileId, req.params.workspaceId, targetFolderId || null);
    return res.json({ success: true, message: 'File moved successfully' });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

export const copyFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    const { targetFolderId } = req.body;

    const userEmail = getUserEmail(req);
    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    const hasAccess = await ACLModel.checkFileInheritedAccess(file.id, file.folder_id, req.params.workspaceId, authUserId, userEmail, 'READ');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: READ access required' });

    if (targetFolderId) {
      const targetHasAccess = await ACLModel.checkInheritedAccess(targetFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
      if (!targetHasAccess) return res.status(403).json({ success: false, message: 'Permission denied on destination folder' });
    }

    const newFileId = await FileModel.copy(req.params.fileId, req.params.workspaceId, targetFolderId || null, authUserId);
    return res.json({ success: true, message: 'File copied successfully', newFileId });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};
