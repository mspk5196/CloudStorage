import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAuth } from '../middleware/requireAuth.js';
import * as supportController from '../controllers/supportController.js';

const router = express.Router();

// Ensure upload directory exists
const uploadDir = path.resolve('uploads/support_attachments');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `support_${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB max
});

// All support/feedback routes require authentication
router.post('/feedback', requireAuth, upload.single('attachment'), supportController.submitFeedback);
router.get('/feedback', requireAuth, supportController.getUserTickets);
router.get('/feedback/:ticketId/thread', requireAuth, supportController.getTicketThread);
router.post('/feedback/:ticketId/reply', requireAuth, upload.single('attachment'), supportController.replyToTicket);
router.get('/feedback/:ticketId/attachment', requireAuth, supportController.downloadAttachment);
router.get('/feedback/message/:messageId/attachment', requireAuth, supportController.downloadMessageAttachment);

export default router;
