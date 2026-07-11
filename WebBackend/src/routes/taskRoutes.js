import express from 'express';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import * as taskController from '../controllers/taskController.js';
import multer from 'multer';
import path from 'path';
import os from 'os';

const upload = multer({ dest: path.join(os.tmpdir(), 'cloudstorage_uploads') });

const router = express.Router();
router.use(requireDeviceToken);

router.get('/', taskController.getTasks);
router.post('/:id/complete', taskController.completeTask);
router.patch('/:id/progress', taskController.updateProgress);
router.get('/:id/download', taskController.downloadTaskFile);
router.post('/:id/upload', upload.single('file'), taskController.uploadTaskFile);

export default router;
