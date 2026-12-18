import { TaskModel } from '../models/TaskModel.js';
import fs from 'fs';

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
    await TaskModel.updateStatus(req.params.id, req.device.id, status);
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
    const { tempPath } = req.query; // Passed by device based on task payload
    if (!tempPath || !fs.existsSync(tempPath)) {
      return res.status(404).send('File not found');
    }
    return res.download(tempPath);
  } catch (err) {
    console.error('[Tasks] Download error:', err);
    return res.status(500).send('Download failed');
  }
};

export const uploadTaskFile = async (req, res) => {
  try {
    const { tempPath } = req.body;
    if (!req.file || !tempPath) {
      return res.status(400).json({ success: false, message: 'File and tempPath required' });
    }
    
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
    console.error('[Tasks] Upload error:', err);
    return res.status(500).json({ success: false, message: 'Upload failed' });
  }
};
