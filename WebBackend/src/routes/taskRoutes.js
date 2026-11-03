import express from 'express';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import * as taskController from '../controllers/taskController.js';
import multer from 'multer';
import path from 'path';
import os from 'os';
import fs from 'fs';

const uploadDir = path.join(os.tmpdir(), 'cloudstorage_uploads');
if (!fs.existsSync(uploadDir)) {
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
  } catch (_) {}
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024 * 1024, // 10 GB limit per file
    files: 10
  }
});

const router = express.Router();
router.use(requireDeviceToken);

router.get('/', taskController.getTasks);
router.post('/:id/complete', taskController.completeTask);
router.patch('/:id/progress', taskController.updateProgress);
router.get('/:id/download', taskController.downloadTaskFile);
router.post('/:id/upload', upload.single('file'), taskController.uploadTaskFile);

export default router;
