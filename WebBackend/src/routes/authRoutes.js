import express from 'express';
import authclient from '../auth/authClient.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import { AuthError } from '@mspkapps/auth-client';
import { requireAuth } from '../middleware/requireAuth.js';
import pool from '../config/db.js';

const router = express.Router();

const MSPK_BASE_URL = 'https://cpanel-backend.mspkapps.in/api/v1';

/**
 * Direct fetch to MSPK Auth Service using Bearer token.
 * The authclient internally uses 'UserToken' scheme which is rejected
 * by user/* endpoints — those require 'Bearer' scheme.
 */
async function mspkFetch(path, token, options = {}) {
  // authclient uses keyInPath=true by default:
  // URL = baseUrl/{apiKey}/{path}
  const apiKey = process.env.MSPK_AUTH_API_KEY;
  const apiSecret = process.env.MSPK_AUTH_API_SECRET;
  const p = path.replace(/^\//, '');
  const url = `${MSPK_BASE_URL}/${encodeURIComponent(apiKey)}/${p}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-API-Key': apiKey,
      'X-API-Secret': apiSecret,
      ...(options.headers || {}),
    },
  });
  return res.json();
}

function handleError(res, err, fallback = 'Request failed') {
  if (err instanceof AuthError) {
    return res.status(err.status || 400).json({
      success: false,
      message: err.message || fallback,
      code: err.code || 'REQUEST_FAILED',
      data: err.response?.data ?? null,
    });
  }
  console.error('Unexpected auth error:', err);
  return res.status(500).json({ success: false, message: fallback, code: 'INTERNAL_ERROR' });
}

// ─── Public Routes ─────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * MSPK Auth returns: { success, data: { user_token, user } }
 */
router.post('/register', async (req, res) => {
  try {
    const { email, username, password, name, extra } = req.body;
    const resp = await authclient.register({ email, username, password, name, extra });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Registration failed');
  }
});

/**
 * POST /api/auth/login
 * MSPK Auth returns: { success, data: { user_token, user } }
 * Frontend stores user_token and sends as Authorization: Bearer on every request.
 */
router.post('/login', async (req, res) => {
  try {
    const { email, username, password } = req.body;
    const resp = await authclient.login({ email, username, password });
    console.log('[LOGIN] full response:', JSON.stringify(resp, null, 2));

    // Async sync profile to update name and email across workspaces
    if (resp?.success && resp.data?.user) {
      const u = resp.data.user;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
    }

    return res.json(resp);
  } catch (err) {
    // Log full error details from MSPK Auth so we can debug
    console.error('[LOGIN] failed —', {
      status:  err.status,
      code:    err.code,
      message: err.message,
      raw:     err.response ?? err,
    });
    return handleError(res, err, 'Login failed');
  }
});

/**
 * POST /api/auth/google
 * Accepts a Google id_token from the frontend (both web and connector).
 * Proxies it to MSPK Auth via authclient.googleAuth() — secrets never leave the backend.
 * Returns: { success, data: { user_token, user } }
 */
router.post('/google', async (req, res) => {
  try {
    const { id_token } = req.body;
    if (!id_token) {
      return res.status(400).json({ success: false, message: 'id_token is required' });
    }
    const resp = await authclient.googleAuth({ id_token });
    console.log('[GOOGLE AUTH] response:', JSON.stringify(resp, null, 2));

    // Sync profile if available
    if (resp?.success && resp.data?.user) {
      const u = resp.data.user;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
    }

    return res.json(resp);
  } catch (err) {
    console.error('[GOOGLE AUTH] failed —', err.message);
    return handleError(res, err, 'Google login failed');
  }
});

/**
 * POST /api/auth/google-code
 * Desktop connector loopback OAuth flow.
 * Accepts { code, redirect_uri } from the native app's local callback server.
 * Exchanges the auth code for an id_token (server-side, using GOOGLE_CLIENT_SECRET),
 * then authenticates via authclient.googleAuth().
 */
router.post('/google-code', async (req, res) => {
  try {
    const { code, redirect_uri } = req.body;
    if (!code || !redirect_uri) {
      return res.status(400).json({ success: false, message: 'code and redirect_uri are required' });
    }

    // Exchange the auth code for Google tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri,
        grant_type:    'authorization_code',
      }).toString(),
    });
    const tokenData = await tokenRes.json();

    if (tokenData.error) {
      console.error('[GOOGLE CODE] token exchange error:', tokenData);
      return res.status(400).json({ success: false, message: tokenData.error_description || tokenData.error });
    }

    const { id_token } = tokenData;
    if (!id_token) {
      return res.status(400).json({ success: false, message: 'No id_token in Google token response' });
    }

    // Now authenticate with MSPK Auth using the id_token
    const resp = await authclient.googleAuth({ id_token });
    console.log('[GOOGLE CODE] auth response:', JSON.stringify(resp, null, 2));

    if (resp?.success && resp.data?.user) {
      const u = resp.data.user;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
    }

    return res.json(resp);
  } catch (err) {
    console.error('[GOOGLE CODE] failed —', err.message);
    return handleError(res, err, 'Google code exchange failed');
  }
});

/**
 * POST /api/auth/debug-login  (DEV ONLY — remove before production)
 * Returns the raw MSPK Auth response so we can inspect the exact shape.
 */
router.post('/debug-login', async (req, res) => {
  const { email, username, password } = req.body;
  try {
    const raw = await authclient.login({ email, username, password });
    return res.json({ success: true, raw });
  } catch (err) {
    return res.status(err.status || 400).json({
      success: false,
      status:  err.status,
      message: err.message,
      code:    err.code,
      rawResponse: err.response ?? null,
    });
  }
});

/**
 * POST /api/auth/verify-token
 * The auth-client's verifyToken() sends the token as Authorization: Bearer <token>
 * in its own header — we must call it with the raw token from the request body.
 */
router.post('/verify-token', async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'accessToken is required' });
    }
    const data = await authclient.verifyToken(accessToken);
    return res.json({ success: true, data });
  } catch (err) {
    return handleError(res, err, 'Token verification failed');
  }
});

/**
 * POST /api/auth/resend-verification
 */
router.post('/resend-verification', async (req, res) => {
  try {
    const { email, purpose } = req.body;
    const resp = await authclient.client.resendVerificationEmail({ email, purpose });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Resend verification failed');
  }
});

/**
 * POST /api/auth/request-password-reset
 */
router.post('/request-password-reset', async (req, res) => {
  try {
    const { email } = req.body;
    const resp = await authclient.client.requestPasswordReset({ email });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Password reset request failed');
  }
});

// ─── Protected Profile Routes (JWT required) ───────────────────────────────

/**
 * GET /api/auth/profile
 * Returns the current user's profile from MSPK Auth Service.
 * The authclient must have the user_token set to call getProfile().
 */
router.get('/profile', requireAuth, async (req, res) => {
  try {
    // req.user.userId is the primary field in the MSPK JWT payload
    const data = await mspkFetch('user/profile', req.token);
    if (!data.success) return res.status(400).json(data);

    // Fetch local user profile info (secondary email)
    const { rows } = await pool.query(
      'SELECT secondary_email FROM user_profiles WHERE auth_user_id = $1',
      [req.user.userId]
    );
    const localSecEmail = rows[0]?.secondary_email || null;

    if (data.data) {
      const u = data.data;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));

      // Inject local secondary email
      if (localSecEmail) {
        if (!u.extra) u.extra = {};
        u.extra.secondary_email = localSecEmail;
        u.extra.secondary_mail = localSecEmail;
      }
    }

    return res.json(data);
  } catch (err) {
    console.error('[GET PROFILE] error:', err.message);
    return handleError(res, err, 'Get profile failed');
  }
});

/**
 * PATCH /api/auth/profile
 * Updates name, username, or other editable fields via MSPK Auth Service.
 * Local custom fields like secondary email are updated in the local DB.
 */
router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const body = { ...req.body };
    const secondaryEmail = body.secondary_email || body.secondary_mail;

    if (secondaryEmail !== undefined) {
      await pool.query(`
        INSERT INTO user_profiles (auth_user_id, secondary_email)
        VALUES ($1, $2)
        ON CONFLICT (auth_user_id) DO UPDATE SET secondary_email = EXCLUDED.secondary_email
      `, [req.user.userId, secondaryEmail || null]);
      delete body.secondary_email;
      delete body.secondary_mail;
    }

    let data;
    if (Object.keys(body).length > 0) {
      console.log('[UPDATE PROFILE] calling MSPK with body:', body);
      data = await mspkFetch('user/profile', req.token, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      console.log('[UPDATE PROFILE] MSPK response:', JSON.stringify(data));
    } else {
      // Only secondary email was updated, just fetch profile to return current state
      data = await mspkFetch('user/profile', req.token);
    }

    if (!data.success) return res.status(400).json(data);

    // Fetch latest local secondary email
    const { rows } = await pool.query(
      'SELECT secondary_email FROM user_profiles WHERE auth_user_id = $1',
      [req.user.userId]
    );
    const localSecEmail = rows[0]?.secondary_email || null;

    if (data.data) {
      if (!data.data.extra) data.data.extra = {};
      data.data.extra.secondary_email = localSecEmail;
      data.data.extra.secondary_mail = localSecEmail;
    }

    return res.json(data);
  } catch (err) {
    console.error('[UPDATE PROFILE] error:', err.message);
    return handleError(res, err, 'Update profile failed');
  }
});

/**
 * POST /api/auth/request-change-password-link
 * Sends a password change email to the user.
 */
router.post('/request-change-password-link', requireAuth, async (req, res) => {
  try {
    const email = req.body.email || req.user?.email;
    const resp = await authclient.client.requestChangePasswordLink({ email });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Change password link request failed');
  }
});

export default router;
