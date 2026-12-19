import { TaskModel } from '../models/TaskModel.js';
import fs from 'fs';
import path from 'path';

export const getTasks = async (req, res) => {
  try {
    const tasks = await TaskModel.getPending(req.device.id);
    return res.json({ success: true, tasks });
  } catch (err) {
    console.error('[Tasks] Fetch error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch tasks' });
  }
};

export const completeTask = async (req, res) => {
  try {
    const status = req.body.status || 'COMPLETED';
    const errorMessage = req.body.errorMessage || null;
    await TaskModel.updateStatus(req.params.id, req.device.id, status, errorMessage);
    if (status === 'FAILED') {
      console.warn(`[Tasks] Task #${req.params.id} FAILED on device #${req.device.id}: ${errorMessage || 'No error message provided'}`);
    } else if (status === 'COMPLETED') {
      const task = await TaskModel.getById(req.params.id).catch(() => null);
      if (task?.action === 'DOWNLOAD_FILE' && task.payload?.tempPath) {
        fs.unlink(task.payload.tempPath, () => {});
      }
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('[Tasks] Complete error:', err);
    return res.status(500).json({ success: false, message: 'Failed to complete task' });
  }
};

export const updateProgress = async (req, res) => {
  try {
    const { progress, transferredBytes, totalBytes } = req.body;
    await TaskModel.updateProgress(req.params.id, req.device.id, progress || 0, transferredBytes || 0, totalBytes || 0);
    return res.json({ success: true });
  } catch (err) {
    console.error('[Tasks] Progress error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update progress' });
  }
};

export const downloadTaskFile = async (req, res) => {
  try {
    const task = await TaskModel.getById(req.params.id);
    if (task && Number(task.device_id) !== Number(req.device.id)) {
      return res.status(403).send('Forbidden');
    }
    const tempPath = task?.payload?.tempPath || req.query.tempPath;
    if (!tempPath || !fs.existsSync(tempPath)) {
      console.warn(`[Tasks] Download task #${req.params.id} file not found: ${tempPath}`);
      return res.status(404).send('File not found');
    }
    const stat = fs.statSync(tempPath);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    const stream = fs.createReadStream(tempPath);
    stream.on('error', (err) => {
      console.error(`[Tasks] Stream error for task #${req.params.id}:`, err.message);
      if (!res.headersSent) res.status(500).send('Download failed');
      else res.destroy();
    });
    req.on('close', () => {
      if (!res.writableEnded) stream.destroy();
    });
    return stream.pipe(res);
  } catch (err) {
    console.error('[Tasks] Download error:', err);
    return res.status(500).send('Download failed');
  }
};

export const uploadTaskFile = async (req, res) => {
  try {
    const task = await TaskModel.getById(req.params.id);
    if (task && Number(task.device_id) !== Number(req.device.id)) {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const tempPath = task?.payload?.tempPath || req.body?.tempPath;
    if (!req.file || !tempPath) {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, message: 'File and tempPath required' });
    }

    fs.mkdirSync(path.dirname(tempPath), { recursive: true });

    // Move uploaded file to the requested temp path (handle cross-device EXDEV safely)
    try {
      fs.renameSync(req.file.path, tempPath);
    } catch (renameErr) {
      if (renameErr.code === 'EXDEV') {
        fs.copyFileSync(req.file.path, tempPath);
        fs.unlinkSync(req.file.path);
      } else {
        throw renameErr;
      }
    }

    // Mark task as completed
    await TaskModel.updateStatus(req.params.id, req.device.id, 'COMPLETED').catch(() => {});
    await TaskModel.updateProgress(req.params.id, req.device.id, 100).catch(() => {});

    return res.json({ success: true, message: 'File uploaded' });
  } catch (err) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    console.error('[Tasks] Upload error:', err);
    return res.status(500).json({ success: false, message: 'Upload failed' });
  }
};
