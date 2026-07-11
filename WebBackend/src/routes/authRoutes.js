import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import * as authController from '../controllers/authController.js';

const router = express.Router();

// ─── Public Routes ─────────────────────────────────────────────────────────
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/google', authController.googleAuth);
router.post('/google-code', authController.googleCode);
router.post('/debug-login', authController.debugLogin);
router.post('/verify-token', authController.verifyToken);
router.post('/resend-verification', authController.resendVerification);
router.post('/request-password-reset', authController.requestPasswordReset);
router.get('/verify-secondary', authController.verifySecondary);

// ─── Protected Profile Routes (JWT required) ───────────────────────────────
router.get('/profile', requireAuth, authController.getProfile);
router.patch('/profile', requireAuth, authController.updateProfile);
router.post('/request-change-password-link', requireAuth, authController.requestChangePasswordLink);

export default router;
