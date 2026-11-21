import express from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import * as authController from '../controllers/authController.js';

const router = express.Router();

// ─── Public Routes (rate-limited for brute-force protection) ────────────────
router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/google', authLimiter, authController.googleAuth);
router.post('/google-code', authLimiter, authController.googleCode);
router.get('/google-callback', authController.googleCallback);
// Public MFA challenge and onboarding routes
router.post('/mfa/verify', authLimiter, authController.verifyMFALogin);
router.post('/mfa/setup-onboarding', authLimiter, authController.setupMFAOnboarding);
router.post('/mfa/confirm-onboarding', authLimiter, authController.confirmMFAOnboarding);
// Debug endpoint — only registered when ENABLE_DEBUG_LOGIN=true (never in production).
if (process.env.ENABLE_DEBUG_LOGIN === 'true') {
  router.post('/debug-login', authController.debugLogin);
}
router.post('/verify-token', authController.verifyToken);
router.post('/refresh-token', authController.refreshToken);
router.post('/resend-verification', authController.resendVerification);
router.post('/request-password-reset', authController.requestPasswordReset);
router.get('/verify-secondary', authController.verifySecondary);

// ─── Protected Profile & MFA Routes (JWT required) ─────────────────────────
router.get('/profile', requireAuth, authController.getProfile);
router.patch('/profile', requireAuth, authController.updateProfile);
router.post('/request-change-password-link', requireAuth, authController.requestChangePasswordLink);

// Protected user MFA settings routes
router.get('/mfa/status', requireAuth, authController.getMFAStatus);
router.post('/mfa/setup', requireAuth, authController.setupUserMFA);
router.post('/mfa/confirm', requireAuth, authController.confirmUserMFA);
router.post('/mfa/backup-codes/regenerate', requireAuth, authController.regenerateUserBackupCodes);
router.post('/mfa/disable', requireAuth, authController.disableUserMFA);

export default router;
