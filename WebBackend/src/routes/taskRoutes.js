import express from 'express';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import { TaskModel } from '../models/TaskModel.js';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import os from 'os';

const upload = multer({ dest: path.join(os.tmpdir(), 'cloudstorage_uploads') });

const router = express.Router();
router.use(requireDeviceToken);

/**
 * GET /api/devices/tasks
 * Fetch pending tasks for the authenticated device.
 */
router.get('/', async (req, res) => {
  try {
    const tasks = await TaskModel.getPending(req.device.id);
    return res.json({ success: true, tasks });
  } catch (err) {
    console.error('[Tasks] Fetch error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch tasks' });
  }
});

/**
 * POST /api/devices/tasks/:id/complete
 * Mark a task as completed (or failed).
 */
router.post('/:id/complete', async (req, res) => {
  try {
    const status = req.body.status || 'COMPLETED';
    await TaskModel.updateStatus(req.params.id, req.device.id, status);
    return res.json({ success: true });
  } catch (err) {
    console.error('[Tasks] Complete error:', err);
    return res.status(500).json({ success: false, message: 'Failed to complete task' });
  }
});

/**
 * PATCH /api/devices/tasks/:id/progress
 * Report task progress.
 */
router.patch('/:id/progress', async (req, res) => {
  try {
    const { progress, transferredBytes, totalBytes } = req.body;
    await TaskModel.updateProgress(req.params.id, req.device.id, progress || 0, transferredBytes || 0, totalBytes || 0);
    return res.json({ success: true });
  } catch (err) {
    console.error('[Tasks] Progress error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update progress' });
  }
});

/**
 * GET /api/devices/tasks/:id/download
 * Device downloads a file for a DOWNLOAD_FILE task.
 */
router.get('/:id/download', async (req, res) => {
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
});

/**
 * POST /api/devices/tasks/:id/upload
 * Device uploads a file for an UPLOAD_FILE task.
 */
router.post('/:id/upload', upload.single('file'), async (req, res) => {
  try {
    const { tempPath } = req.body;
    if (!req.file || !tempPath) {
      return res.status(400).json({ success: false, message: 'File and tempPath required' });
    }
    
    // Move uploaded file to the requested temp path
    fs.renameSync(req.file.path, tempPath);
    
    return res.json({ success: true, message: 'File uploaded' });
  } catch (err) {
    console.error('[Tasks] Upload error:', err);
    return res.status(500).json({ success: false, message: 'Upload failed' });
  }
});

export default router;
