import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as auditController from '../controllers/auditController.js';

const router = express.Router({ mergeParams: true });
router.use(requireAuth);

router.get('/', auditController.getAuditLogs);

export default router;
