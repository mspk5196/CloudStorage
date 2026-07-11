import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireDeviceToken } from '../middleware/requireDeviceToken.js';
import * as deviceController from '../controllers/deviceController.js';

const router = express.Router();

// ─── User-authenticated routes ──────────────────────────────────────────────
router.post('/register', requireAuth, deviceController.registerDevice);
router.get('/workspace/:workspaceId', requireAuth, deviceController.getWorkspaceDevices);
router.patch('/:id/status', requireAuth, deviceController.updateDeviceStatus);
router.delete('/:id', requireAuth, deviceController.deleteDevice);

// ─── Device-token-authenticated routes (Connector) ──────────────────────────
router.post('/heartbeat', requireDeviceToken, deviceController.heartbeat);
router.post('/disconnect', requireDeviceToken, deviceController.disconnect);
router.patch('/storage-stats', requireDeviceToken, deviceController.updateStorageStats);

export default router;
