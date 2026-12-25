import pool from '../config/db.js';
import { FileModel } from '../models/FileModel.js';
import { FolderModel } from '../models/FolderModel.js';
import { WorkspaceModel } from '../models/WorkspaceModel.js';
import { getWorkspaceMemberContext } from '../middleware/workspaceAuth.js';
import { TaskModel } from '../models/TaskModel.js';
import { DeviceModel } from '../models/DeviceModel.js';
import { ACLModel } from '../models/ACLModel.js';
import { createTempTransferPath } from '../utils/tempPaths.js';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const MSPK_MAGIC = Buffer.from('MSPK');
// Encryption key material — configurable via env. Must match the Connector's key.
// Falls back to the legacy default so existing encrypted files remain readable.
const ENC_KEY = crypto
  .createHash('sha256')
  .update(process.env.FILE_ENC_KEY_SECRET || 'MSPK_CLOUD_AT_REST_ENC_KEY_2026')
  .digest();

function getMimeType(fileName, fileExt, fallbackMime) {
  const ext = (fileExt || path.extname(fileName || '') || '').toLowerCase().replace(/^\./, '');
  const map = {
    pdf: 'application/pdf',
    txt: 'text/plain',
    md: 'text/markdown',
    csv: 'text/csv',
    json: 'application/json',
    html: 'text/html',
    css: 'text/css',
    js: 'text/javascript',
    ts: 'text/plain',
    py: 'text/x-python',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
    ico: 'image/x-icon',
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    mkv: 'video/x-matroska',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xls: 'application/vnd.ms-excel',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    doc: 'application/msword',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ppt: 'application/vnd.ms-powerpoint',
  };
  return map[ext] || fallbackMime || 'application/octet-stream';
}

function sendDecryptedOrRawFile(filePath, downloadName, mimeType, res, inline = false) {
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

    const resolvedMime = getMimeType(downloadName, null, mimeType);
    const disposition = inline ? 'inline' : 'attachment';

    res.setHeader('Content-Type', resolvedMime);
    res.setHeader('Content-Disposition', `${disposition}; filename="${encodeURIComponent(downloadName)}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Type');

    if (isEncrypted) {
      const readStream = fs.createReadStream(filePath, { start: 20 });
      const decipher = crypto.createDecipheriv('aes-256-ctr', ENC_KEY, iv);
      const cleanup = () => fs.unlink(filePath, () => {});
      readStream.on('error', (err) => {
        console.error('Read stream error:', err.message);
        cleanup();
        if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to read file' });
        else res.destroy();
      });
      decipher.on('error', (err) => {
        console.error('Decipher stream error:', err.message);
        readStream.destroy();
        cleanup();
        if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to decrypt file' });
        else res.destroy();
      });
      res.on('close', () => {
        readStream.destroy();
        decipher.destroy();
        cleanup();
      });
      readStream.pipe(decipher).pipe(res);
      readStream.on('end', cleanup);
    } else {
      const readStream = fs.createReadStream(filePath);
      const cleanup = () => fs.unlink(filePath, () => {});
      readStream.on('error', (err) => {
        console.error('Read stream error:', err.message);
        cleanup();
        if (!res.headersSent) res.status(500).json({ success: false, message: 'Failed to read file' });
        else res.destroy();
      });
      res.on('close', () => {
        readStream.destroy();
        cleanup();
      });
      readStream.pipe(res);
      readStream.on('end', cleanup);
    }
  } catch (err) {
    console.error('Error serving file:', err);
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
  if (!workspaceId || workspaceId === 'undefined' || workspaceId === 'null') {
    const error = new Error('Workspace not found');
    error.statusCode = 404;
    throw error;
  }
  const ws = await WorkspaceModel.checkExists(workspaceId);
  if (!ws) {
    const error = new Error('Workspace not found');
    error.statusCode = 404;
    throw error;
  }
  return ws;
}

export const getFiles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const ws = await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { folderId, limit = 100, offset = 0 } = req.query;

    const files = await FileModel.getByWorkspace(ws.id, {
      folderId: (folderId && folderId !== 'null' && folderId !== 'root' && folderId !== 'undefined') ? parseInt(folderId) : null,
      limit:    parseInt(limit),
      offset:   parseInt(offset),
    });

    const userEmail = getUserEmail(req);
    const enrichedFiles = [];
    for (const f of files) {
      const hasFull = await ACLModel.checkFileInheritedAccess(f.id, f.folder_id, ws.id, authUserId, userEmail, 'FULL');
      const hasWrite = hasFull ? true : await ACLModel.checkFileInheritedAccess(f.id, f.folder_id, ws.id, authUserId, userEmail, 'WRITE');
      const hasRead = hasWrite ? true : await ACLModel.checkFileInheritedAccess(f.id, f.folder_id, ws.id, authUserId, userEmail, 'READ');

      if (!hasRead) continue;

      enrichedFiles.push({
        ...f,
        accessLevel: hasFull ? 'FULL' : (hasWrite ? 'WRITE' : 'READ'),
      });
    }

    return res.json({ success: true, data: enrichedFiles });
  } catch (err) {
    if (err.statusCode === 404 || err.message?.includes('not found')) {
      return res.status(404).json({ success: false, message: 'Workspace not found' });
    }
    console.error('Get files error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch files' });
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

    let { folderId, deviceId, batchId } = req.body;
    const targetFolderId = (folderId && folderId !== 'null' && folderId !== 'undefined' && folderId !== 'root')
      ? parseInt(folderId)
      : null;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    const userEmail = getUserEmail(req);
    const hasWriteAccess = await ACLModel.checkInheritedAccess(targetFolderId, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasWriteAccess) {
      return res.status(403).json({
        success: false,
        message: targetFolderId
          ? 'Permission denied: WRITE access required to upload to this folder'
          : 'Permission denied: You cannot upload files to the workspace root',
      });
    }
    if (!targetFolderId) {
      const ctx = await getWorkspaceMemberContext(req.params.workspaceId, authUserId);
      if (ctx?.member && !ctx.isOwner && !ctx.capabilities?.FILES_UPLOAD) {
        return res.status(403).json({ success: false, message: 'Permission denied: FILES_UPLOAD capability required' });
      }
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

    const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
    const onlineDevice = devices.find(d => d.status === 'ONLINE');

    let resolvedDeviceId = (deviceId && deviceId !== 'undefined' && deviceId !== 'null') ? parseInt(deviceId) : null;
    if (!resolvedDeviceId && targetFolderId) {
      const parent = await FolderModel.getById(targetFolderId, req.params.workspaceId);
      if (parent?.device_id) resolvedDeviceId = parseInt(parent.device_id);
    }

    const matchedDevice = resolvedDeviceId ? devices.find(d => Number(d.id) === Number(resolvedDeviceId)) : null;
    if (!matchedDevice || (matchedDevice.status !== 'ONLINE' && onlineDevice)) {
      resolvedDeviceId = (onlineDevice || devices[0])?.id || null;
    }

    deviceId = resolvedDeviceId;

    if (!deviceId) {
      return res.status(400).json({ success: false, message: 'No active device found for this workspace' });
    }

    let folderPath = '';
    if (targetFolderId) {
      folderPath = await FolderModel.getRelativePath(targetFolderId);
    }

    const pendingItems = [];
    for (const file of req.files) {
      let relPath = file.originalname;
      if (targetFolderId) {
        relPath = `${folderPath}/${file.originalname}`;
      }

      const fileExt = path.extname(file.originalname) || null;
      const record = {
        fileName: file.originalname,
        fileExtension: fileExt,
        mimeType: file.mimetype || 'application/octet-stream',
        fileSize: file.size,
        fileHash: null,
        relativePath: relPath,
        folderId: targetFolderId,
        lastModifiedAt: new Date().toISOString(),
        createdByAuthUserId: authUserId,
      };

      const downloadTaskId = await TaskModel.create({
        deviceId: parseInt(deviceId),
        action: 'DOWNLOAD_FILE',
        payload: {
          tempPath: file.path,
          targetPath: relPath,
          size: file.size,
          ...(batchId ? { batchId } : {}),
        }
      });
      console.log(`[Upload] Queued DOWNLOAD_FILE #${downloadTaskId} (${relPath}, ${file.size}B) -> device #${deviceId}`);
      pendingItems.push({ taskId: downloadTaskId, file, record, state: 'PENDING', error: null });
    }

    // Wait briefly (up to 6s) for the Connector to pick up/confirm saving files to physical storage
    // so immediate disk/permission failures fail fast without triggering Cloudflare's 100s timeout on large files.
    const maxWaitMs = 6000;
    const startWait = Date.now();
    while (Date.now() - startWait < maxWaitMs) {
      const unresolved = pendingItems.filter(it => it.state === 'PENDING' || it.state === 'IN_PROGRESS');
      if (unresolved.length === 0) break;

      await new Promise(r => setTimeout(r, 400));
      for (const item of unresolved) {
        const taskRow = await TaskModel.getById(item.taskId).catch(() => null);
        if (!taskRow) continue;
        if (taskRow.status === 'COMPLETED') {
          item.state = 'COMPLETED';
        } else if (taskRow.status === 'FAILED') {
          item.state = 'FAILED';
          item.error = taskRow.error_message || 'Host storage device failed to save the uploaded file';
          fs.unlink(item.file.path, () => {});
        } else if (taskRow.status === 'IN_PROGRESS') {
          item.state = 'IN_PROGRESS';
        }
      }
    }

    const deviceIsOnline = onlineDevice && Number(onlineDevice.id) === Number(deviceId);
    const anyProgressed = pendingItems.some(
      it => it.state === 'COMPLETED' || it.state === 'IN_PROGRESS'
    );
    const succeededRecords = [];
    const failedErrors = [];
    for (const item of pendingItems) {
      if (item.state === 'COMPLETED' || item.state === 'IN_PROGRESS') {
        succeededRecords.push(item.record);
      } else if (item.state === 'FAILED') {
        failedErrors.push(item.error);
      } else if (anyProgressed || deviceIsOnline) {
        // Connector is online / actively draining tasks; keep remaining PENDING tasks queued
        succeededRecords.push(item.record);
      } else {
        // Still PENDING with offline device — connector did not pick up the upload
        await TaskModel.updateStatus(item.taskId, parseInt(deviceId), 'FAILED', 'Storage connector did not pick up upload in time').catch(() => {});
        fs.unlink(item.file.path, () => {});
        failedErrors.push(`Storage connector did not pick up "${item.record.fileName}" in time`);
      }
    }

    if (succeededRecords.length > 0) {
      await FileModel.upsertBatch(req.params.workspaceId, parseInt(deviceId), succeededRecords);
    }

    if (succeededRecords.length === 0 && failedErrors.length > 0) {
      console.error(`[Upload] All files failed for device #${deviceId}: ${failedErrors[0]}`);
      return res.status(424).json({
        success: false,
        code: 'DEVICE_UPLOAD_FAILED',
        message: failedErrors[0],
      });
    }

    if (failedErrors.length > 0) {
      return res.json({
        success: true,
        message: `${succeededRecords.length} file(s) uploaded, ${failedErrors.length} failed (${failedErrors[0]})`,
        failedCount: failedErrors.length,
        errors: failedErrors,
      });
    }

    return res.json({ success: true, message: 'Upload completed' });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ success: false, message: 'Failed to queue upload' });
  }
};

export const downloadFile = async (req, res) => {
  let taskId = null;
  let fileDeviceId = null;
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);
    
    const file = await FileModel.getById(req.params.fileId, req.params.workspaceId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found' });

    fileDeviceId = file.device_id;

    // Check if target storage device is online before queuing download task
    const devices = await DeviceModel.getByWorkspace(req.params.workspaceId);
    const targetDevice = devices.find(d => Number(d.id) === Number(file.device_id));
    if (!targetDevice || targetDevice.status !== 'ONLINE') {
      const devName = targetDevice?.device_name || 'Storage device';
      return res.status(503).json({
        success: false,
        message: `${devName} is currently offline. Please ensure the MyStor Connector app is running on the host device.`
      });
    }

    const userEmail = getUserEmail(req);
    const hasAccess = await ACLModel.checkFileInheritedAccess(file.id, file.folder_id || null, req.params.workspaceId, authUserId, userEmail, 'READ');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: READ access required' });

    const tempPath = createTempTransferPath('dl', file.id);

    let downloadName = file.file_name || 'download';
    if (file.file_extension) {
      const extStr = file.file_extension.replace(/^\./, '');
      if (!downloadName.toLowerCase().endsWith('.' + extStr.toLowerCase())) {
        downloadName = `${downloadName}.${extStr}`;
      }
    }

    const isInline = req.query.inline === 'true';
    const isThumbnail = req.query.thumbnail === 'true';

    taskId = await TaskModel.create({
      deviceId: file.device_id,
      action: 'UPLOAD_FILE',
      payload: { 
        sourcePath: file.relative_path,
        tempPath: tempPath,
        size: file.file_size || 0,
        fileName: file.file_name,
        ...(isThumbnail ? { isThumbnail: true } : {})
      }
    });

    let attempts = 0;
    let settled = false;
    const interval = setInterval(async () => {
      if (settled) return;
      if (fs.existsSync(tempPath)) {
        settled = true;
        clearInterval(interval);
        // Mark task completed
        if (taskId && fileDeviceId) {
          TaskModel.updateStatus(taskId, fileDeviceId, 'COMPLETED').catch(() => {});
          TaskModel.updateProgress(taskId, fileDeviceId, 100, file.file_size || 0, file.file_size || 0).catch(() => {});
        }
        sendDecryptedOrRawFile(tempPath, downloadName, file.mime_type, res, isInline);
      } else {
        attempts++;
        if (attempts % 4 === 0 && taskId) {
          try {
            const taskRow = await TaskModel.getById(taskId);
            if (taskRow && taskRow.status === 'FAILED') {
              settled = true;
              clearInterval(interval);
              const errMsg = taskRow.error_message || 'Host storage device failed to supply the requested file';
              console.error(`[Download] Task #${taskId} failed for file #${file.id} (${file.relative_path}): ${errMsg}`);
              const isMissing = /no such file|cannot find the file|not found|ENOENT/i.test(errMsg);
              if (!res.headersSent) {
                res.status(isMissing ? 404 : 424).json({
                  success: false,
                  code: isMissing ? 'HOST_FILE_MISSING' : 'DEVICE_TRANSFER_FAILED',
                  message: isMissing
                    ? 'File is missing on the host storage device. Please verify the connector storage drive or re-upload the file.'
                    : errMsg,
                });
              }
              return;
            }
          } catch (_) {}
        }
        // Stay under Cloudflare's 100s timeout (160 * 500ms = 80s) so Express sends CORS headers
        if (attempts > 160) {
          settled = true;
          clearInterval(interval);
          console.error(`[Download] Task #${taskId} timed out after 80s waiting for file #${file.id} (${file.relative_path})`);
          if (taskId && fileDeviceId) {
            TaskModel.updateStatus(taskId, fileDeviceId, 'FAILED', 'Device timed out uploading file').catch(() => {});
          }
          if (!res.headersSent) res.status(504).json({ success: false, message: 'Device timed out uploading file' });
        }
      }
    }, 500);

    req.on('close', () => {
      if (!settled && !res.writableEnded) {
        settled = true;
        clearInterval(interval);
      }
    });
  } catch (err) {
    console.error('Download wait error:', err);
    if (taskId && fileDeviceId) {
      TaskModel.updateStatus(taskId, fileDeviceId, 'FAILED', err.message).catch(() => {});
    }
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
    const hasAccess = await ACLModel.checkFileInheritedAccess(file.id, file.folder_id || null, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    // Support permanent delete via ?permanent=true; default is soft-delete to trash.
    const permanent = req.query.permanent === 'true';

    if (permanent) {
      await FileModel.hardDeleteById(file.id, req.params.workspaceId);
      if (file.device_id) {
        try {
          await TaskModel.create({
            deviceId: file.device_id,
            action: 'DELETE_FILE',
            payload: { path: file.relative_path }
          });
        } catch (taskErr) {
          console.error('Failed to create DELETE_FILE task:', taskErr);
        }
      }
      return res.json({ success: true, message: 'File permanently deleted' });
    }

    await FileModel.deleteById(file.id, req.params.workspaceId, authUserId, null);
    return res.json({ success: true, message: 'File moved to trash' });
  } catch (err) {
    console.error('Delete file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete file' });
  }
};

// ─── Search ──────────────────────────────────────────────────────────────────

/** GET /api/files/workspace/:workspaceId/search?q=... — case-insensitive name/path search */
export const searchFiles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const q = (req.query.q || '').toString().trim();
    if (!q) return res.status(400).json({ success: false, message: 'Query parameter "q" is required' });
    if (q.length > 200) return res.status(400).json({ success: false, message: 'Query too long (max 200 chars)' });

    const { limit = 50, offset = 0 } = req.query;
    const files = await FileModel.search(req.params.workspaceId, q, {
      limit: Math.min(parseInt(limit) || 50, 100),
      offset: parseInt(offset) || 0,
    });

    return res.json({ success: true, data: files, query: q });
  } catch (err) {
    console.error('Search files error:', err);
    return res.status(500).json({ success: false, message: 'Failed to search files' });
  }
};

// ─── Trash / Restore ─────────────────────────────────────────────────────────

/** GET /api/files/workspace/:workspaceId/trash — list trashed files + folders */
export const getTrash = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { limit = 200, offset = 0 } = req.query;
    const [files, folders] = await Promise.all([
      FileModel.getDeletedByWorkspace(req.params.workspaceId, { limit: parseInt(limit), offset: parseInt(offset) }),
      FolderModel.getDeletedByWorkspace(req.params.workspaceId, { limit: parseInt(limit), offset: parseInt(offset) }),
    ]);

    return res.json({
      success: true,
      data: {
        files,
        folders,
        totalItems: files.length + folders.length,
      },
    });
  } catch (err) {
    console.error('Get trash error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch trash' });
  }
};

/** POST /api/files/workspace/:workspaceId/trash/files/:fileId/restore */
export const restoreFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const restored = await FileModel.restoreById(req.params.fileId, req.params.workspaceId);
    if (!restored) return res.status(404).json({ success: false, message: 'Trashed file not found' });

    // If the parent folder no longer exists (or is trashed), re-home to root.
    let movedToRoot = false;
    if (restored.folder_id != null) {
      const folder = await FolderModel.getById(restored.folder_id, req.params.workspaceId);
      if (!folder) {
        await pool.query(`UPDATE files SET folder_id = NULL WHERE id = $1`, [restored.id]);
        movedToRoot = true;
      }
    }

    return res.json({
      success: true,
      message: movedToRoot ? 'File restored to root (original folder no longer exists)' : 'File restored',
      data: { fileId: restored.id, movedToRoot },
    });
  } catch (err) {
    console.error('Restore file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to restore file' });
  }
};

/** DELETE /api/files/workspace/:workspaceId/trash/files/:fileId — permanent delete */
export const purgeFile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const purged = await FileModel.hardDeleteById(req.params.fileId, req.params.workspaceId);
    if (!purged) return res.status(404).json({ success: false, message: 'Trashed file not found' });

    // Queue connector task to wipe the encrypted blob from the device.
    await TaskModel.create({
      deviceId: purged.device_id,
      action: 'DELETE_FILE',
      payload: { path: purged.relative_path }
    });

    return res.json({ success: true, message: 'File permanently deleted' });
  } catch (err) {
    console.error('Purge file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to permanently delete file' });
  }
};

/** POST /api/files/workspace/:workspaceId/trash/folders/:folderId/restore */
export const restoreFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const restored = await FolderModel.restore(req.params.folderId, req.params.workspaceId);
    if (!restored) return res.status(404).json({ success: false, message: 'Trashed folder not found' });

    return res.json({
      success: true,
      message: 'Folder and contents restored',
      data: { folderId: restored.id },
    });
  } catch (err) {
    console.error('Restore folder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to restore folder' });
  }
};

/** DELETE /api/files/workspace/:workspaceId/trash/folders/:folderId — permanent delete */
export const purgeFolder = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const folder = await FolderModel.getById(req.params.folderId, req.params.workspaceId)
      || await FolderModel.getDeletedByWorkspace(req.params.workspaceId, { limit: 1000 })
          .then((rows) => rows.find((f) => String(f.id) === String(req.params.folderId)));
    if (!folder) return res.status(404).json({ success: false, message: 'Trashed folder not found' });

    const ok = await FolderModel.delete(req.params.folderId, req.params.workspaceId);
    if (!ok) return res.status(404).json({ success: false, message: 'Trashed folder not found' });

    if (folder.device_id) {
      await TaskModel.create({
        deviceId: folder.device_id,
        action: 'DELETE_FOLDER',
        payload: { path: folder.name }
      });
    }

    return res.json({ success: true, message: 'Folder permanently deleted' });
  } catch (err) {
    console.error('Purge folder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to permanently delete folder' });
  }
};

/** POST /api/files/workspace/:workspaceId/trash/empty — purge everything expired or all */
export const emptyTrash = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    await verifyWorkspaceAccess(req.params.workspaceId, authUserId);

    const { all = 'true' } = req.query;

    if (all === 'true') {
      // Purge ALL trashed items in this workspace
      const files = await FileModel.purgeExpired(req.params.workspaceId); // only purges expired
      // For "empty all", hard-delete every trashed row:
      const conn = await pool.connect();
      try {
        const { rows: fileRows } = await conn.query(`
          DELETE FROM files WHERE workspace_id = $1 AND status = 'DELETED'
          RETURNING id, device_id, relative_path
        `, [req.params.workspaceId]);
        const { rows: folderRows } = await conn.query(`
          DELETE FROM folders WHERE workspace_id = $1 AND status = 'DELETED'
          RETURNING id
        `, [req.params.workspaceId]);

        for (const f of fileRows) {
          await TaskModel.create({
            deviceId: f.device_id,
            action: 'DELETE_FILE',
            payload: { path: f.relative_path }
          });
        }
        return res.json({
          success: true,
          message: `Trash emptied: ${fileRows.length} files, ${folderRows.length} folders permanently deleted`,
          data: { filesPurged: fileRows.length, foldersPurged: folderRows.length },
        });
      } finally {
        conn.release();
      }
    }

    // Otherwise purge only items past their purge_after date
    const purged = await FileModel.purgeExpired(req.params.workspaceId);
    for (const f of purged) {
      await TaskModel.create({
        deviceId: f.device_id,
        action: 'DELETE_FILE',
        payload: { path: f.relative_path }
      });
    }
    return res.json({
      success: true,
      message: `${purged.length} expired item(s) purged`,
      data: { filesPurged: purged.length },
    });
  } catch (err) {
    console.error('Empty trash error:', err);
    return res.status(500).json({ success: false, message: 'Failed to empty trash' });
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
    const hasAccess = await ACLModel.checkFileInheritedAccess(file.id, file.folder_id || null, req.params.workspaceId, authUserId, userEmail, 'WRITE');
    if (!hasAccess) return res.status(403).json({ success: false, message: 'Permission denied: WRITE access required' });

    const renamed = await FileModel.rename(file.id, req.params.workspaceId, name);

    if (file.device_id && renamed?.oldPath && renamed?.newPath && renamed.oldPath !== renamed.newPath) {
      await TaskModel.create({
        deviceId: file.device_id,
        action: 'MOVE_FILE',
        payload: { oldPath: renamed.oldPath, newPath: renamed.newPath }
      });
    }

    return res.json({ success: true, message: 'File renamed' });
  } catch (err) {
    console.error('Rename file error:', err);
    return res.status(500).json({ success: false, message: 'Failed to rename file' });
  }
};

export const getSharedFiles = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const userEmail = getUserEmail(req);

    const [files, folders, outboundFiles, outboundFolders] = await Promise.all([
      FileModel.getSharedFiles(authUserId, userEmail),
      FolderModel.getSharedFolders(authUserId, userEmail),
      FileModel.getOutboundSharedFiles(authUserId),
      FolderModel.getOutboundSharedFolders(authUserId),
    ]);

    const inbound = [
      ...(folders || []).map(f => ({ ...f, item_type: 'folder' })),
      ...(files || []).map(f => ({ ...f, item_type: 'file' })),
    ];

    const outbound = [
      ...(outboundFolders || []).map(f => ({ ...f, item_type: 'folder' })),
      ...(outboundFiles || []).map(f => ({ ...f, item_type: 'file' })),
    ];

    return res.json({ 
      success: true, 
      data: inbound,
      inbound: inbound,
      outbound: outbound
    });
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
    const workspaceId = req.body.workspaceId || req.device?.workspace_id;
    const files = req.body.files || [];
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

    const moved = await FileModel.move(req.params.fileId, req.params.workspaceId, targetFolderId || null);
    if (moved?.deviceId && moved.oldPath && moved.newPath && moved.oldPath !== moved.newPath) {
      await TaskModel.create({
        deviceId: moved.deviceId,
        action: 'MOVE_FILE',
        payload: { oldPath: moved.oldPath, newPath: moved.newPath },
      }).catch((e) => console.error('Failed to queue MOVE_FILE task:', e));
    }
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

    const copied = await FileModel.copy(req.params.fileId, req.params.workspaceId, targetFolderId || null, authUserId);
    if (copied?.deviceId && copied.oldPath && copied.newPath) {
      await TaskModel.create({
        deviceId: copied.deviceId,
        action: 'COPY_FILE',
        payload: { oldPath: copied.oldPath, newPath: copied.newPath },
      }).catch((e) => console.error('Failed to queue COPY_FILE task:', e));
    }
    return res.json({ success: true, message: 'File copied successfully', newFileId: copied?.newFileId });
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message });
  }
};
