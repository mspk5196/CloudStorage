import authclient from '../auth/authClient.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import { AuthError } from '@mspkapps/auth-client';
import emailClient from '../services/emailClient.js';

/**
 * Proxies profile requests using the authclient npm package's authed() helper.
 * Since user/* endpoints require the Bearer scheme instead of UserToken,
 * we explicitly override the Authorization header in extra headers.
 */
async function mspkFetch(path, token, options = {}) {
  let parsedBody = options.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch (e) {
      // Keep as string if it's not JSON
    }
  }
  return authclient.authed(path, {
    method: options.method || 'GET',
    body: parsedBody,
    headers: {
      'Authorization': `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
}

function getAuthUserId(req) {
  const u = req.user;
  if (!u) return null;
  return u.userId
      || u.auth_user_id
      || u.id
      || u.user_id
      || u.sub
      || u.user?.id
      || u.user?.userId
      || u.user?.sub;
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

export const register = async (req, res) => {
  try {
    const { email, username, password, name, extra } = req.body;
    const resp = await authclient.register({ email, username, password, name, extra });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Registration failed');
  }
};

export const login = async (req, res) => {
  try {
    const { email, username, password, redirect_uri, state, platform } = req.body;
    const effectiveRedirectUri =
      redirect_uri || (platform === 'mobile' ? `${getPublicApiUrl(req)}/api/auth/mfa/callback` : undefined);

    const resp = effectiveRedirectUri
      ? await authclient.authed('auth/login', {
          method: 'POST',
          body: {
            ...(email ? { email } : { username }),
            password,
            redirect_uri: effectiveRedirectUri,
            ...(state ? { state } : {}),
          },
        })
      : await authclient.login({ email, username, password });
    console.log('[LOGIN] full response:', JSON.stringify(resp, null, 2));

    // If MFA challenge or onboarding is required, return immediately (includes mfa_redirect_url)
    if (resp?.mfa_required || resp?.mfa_setup_required) {
      return res.json(resp);
    }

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
    console.error('[LOGIN] failed —', {
      status:  err.status,
      code:    err.code,
      message: err.message,
      raw:     err.response ?? err,
    });
    return handleError(res, err, 'Login failed');
  }
};

export const googleAuth = async (req, res) => {
  try {
    const id_token = req.body?.id_token || req.body?.idToken || req.body?.credential;
    const access_token = req.body?.access_token || req.body?.accessToken;
    const token = id_token || access_token;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Google ID token or credential is required' });
    }
    const { redirect_uri, state, platform } = req.body || {};
    const effectiveRedirectUri =
      redirect_uri || (platform === 'mobile' ? `${getPublicApiUrl(req)}/api/auth/mfa/callback` : undefined);

    // Authenticate with MSPK Auth Service via @mspkapps/auth-client singleton
    const resp = effectiveRedirectUri
      ? await authclient.authed('auth/google', {
          method: 'POST',
          body: {
            id_token: token,
            redirect_uri: effectiveRedirectUri,
            ...(state ? { state } : {}),
          },
        })
      : await authclient.googleAuth({ id_token: token });
    console.log('[GOOGLE AUTH] response from MSPK Auth Service:', JSON.stringify(resp, null, 2));

    // If MFA challenge or onboarding is required, return immediately (includes mfa_redirect_url)
    if (resp?.mfa_required || resp?.mfa_setup_required) {
      return res.json(resp);
    }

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
};

export const googleCode = async (req, res) => {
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

    // If MFA challenge or onboarding is required, return immediately
    if (resp?.mfa_required || resp?.mfa_setup_required) {
      return res.json(resp);
    }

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
};

export const googleCallback = async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) {
      return res.status(400).send('<h3>Google authentication error: Missing code</h3>');
    }

    const host = req.get('host') || 'localhost:3001';
    const proto = req.protocol || 'http';
    const redirectUri = (req.query.state && req.query.state.startsWith('http'))
      ? req.query.state
      : `${proto}://${host}/api/auth/google-callback`;

    // Exchange the auth code for Google tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const tokenData = await tokenRes.json();
    if (tokenData.error || !tokenData.id_token) {
      return res.status(400).send(`<h3>Google OAuth Error: ${tokenData.error_description || tokenData.error || 'Token not received'}</h3>`);
    }

    const resp = await authclient.googleAuth({ id_token: tokenData.id_token });
    const userToken = resp?.data?.access_token || resp?.data?.accessToken || resp?.data?.user_token || resp?.user_token || resp?.token;

    if (!userToken) {
      return res.status(400).send('<h3>Authentication failed: No user token returned</h3>');
    }

    if (resp?.data?.user) {
      const u = resp.data.user;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
    }

    const deepLink = `mystor://auth?token=${encodeURIComponent(userToken)}`;
    return res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>MyStor Login</title>
          <style>
            body { font-family: sans-serif; background: #0f172a; color: #f8fafc; text-align: center; padding: 40px 20px; }
            .card { background: #1e293b; border-radius: 16px; padding: 30px; max-width: 400px; margin: 0 auto; border: 1px solid #334155; }
            .btn { display: inline-block; background: #2563eb; color: #fff; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>Authentication Successful</h2>
            <p>Redirecting you back to MyStor App...</p>
            <a href="${deepLink}" class="btn">Open MyStor App</a>
          </div>
          <script>
            window.location.href = "${deepLink}";
          </script>
        </body>
      </html>
    `);
  } catch (err) {
    console.error('[GOOGLE CALLBACK] Error:', err);
    return res.status(500).send(`<h3>Authentication error: ${err.message}</h3>`);
  }
};

export const debugLogin = async (req, res) => {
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
};

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const jsonStr = Buffer.from(parts[1], 'base64url').toString('utf8');
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

export const verifyToken = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'accessToken is required' });
    }
    const payload = decodeJwtPayload(accessToken);
    if (!payload || (payload.exp && payload.exp * 1000 <= Date.now())) {
      return res.json({
        success: true,
        valid: false,
        message: 'Invalid or expired token',
        reason: 'expired',
      });
    }
    return res.json({
      success: true,
      valid: true,
      data: payload,
    });
  } catch (err) {
    return handleError(res, err, 'Token verification failed');
  }
};

export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.body?.refreshToken || req.body?.refresh_token;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'refreshToken is required' });
    }
    const resp = await authclient.refreshToken({ refreshToken });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Token refresh failed');
  }
};

export const resendVerification = async (req, res) => {
  try {
    const { email, purpose } = req.body;
    const resp = await authclient.client.resendVerificationEmail({ email, purpose });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Resend verification failed');
  }
};

export const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;
    const resp = await authclient.client.requestPasswordReset({ email });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Password reset request failed');
  }
};

import crypto from 'crypto';

function getPublicApiUrl(req) {
  if (process.env.PUBLIC_API_URL) return process.env.PUBLIC_API_URL.replace(/\/$/, '');
  if (process.env.BACKEND_URL) return process.env.BACKEND_URL.replace(/\/$/, '');
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3001';
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const finalHost = (host === 'localhost' || host === '127.0.0.1')
    ? (process.env.PORT ? `localhost:${process.env.PORT}` : 'localhost:3001')
    : host;
  return `${proto}://${finalHost}`;
}

function createSecondaryVerificationToken(authUserId, email) {
  const secret = process.env.MSPK_AUTH_API_SECRET || 'mystor_secret_key';
  const payload = {
    uid: authUserId,
    email: (email || '').toLowerCase().trim(),
    nonce: crypto.randomBytes(16).toString('hex'),
    iat: Date.now()
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function parseAndVerifySecondaryToken(tokenStr) {
  if (!tokenStr || typeof tokenStr !== 'string' || !tokenStr.includes('.')) return null;
  const [encoded, sig] = tokenStr.split('.');
  const secret = process.env.MSPK_AUTH_API_SECRET || 'mystor_secret_key';
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (sig !== expectedSig) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!data.uid || !data.email) return null;
    // Expiration check: 24 hours
    if (Date.now() - data.iat > 24 * 60 * 60 * 1000) return null;
    return data;
  } catch (e) {
    return null;
  }
}

export const verifySecondary = async (req, res) => {
  try {
    const { token } = req.query;
    const tokenData = parseAndVerifySecondaryToken(token);

    if (!tokenData) {
      return res.status(400).send(`
        <!DOCTYPE html>
        <html>
        <head><title>Verification Link Expired</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background-color: #0f172a; color: #f8fafc;">
          <div style="max-width: 480px; padding: 32px; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
            <div style="width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%; background-color: rgba(239, 68, 68, 0.15); display: flex; align-items: center; justify-content: center; color: #ef4444; font-size: 28px; line-height: 1;">✕</div>
            <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 8px;">Verification Link Expired or Invalid</h2>
            <p style="color: #94a3b8; font-size: 14px; line-height: 1.5; margin: 0 0 24px;">This verification link is invalid or has expired because a new secondary email was requested.</p>
            <a href="/settings" style="display: inline-block; padding: 10px 20px; background-color: #0284c7; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">Go to Settings</a>
          </div>
        </body>
        </html>
      `);
    }

    // Immediately update Auth Server database via SDK
    try {
      await authclient.updateUser(tokenData.uid, {
        extra: {
          secondary_mail: tokenData.email,
          secondary_email: tokenData.email,
          secondary_mail_verified: true,
          secondary_email_verified: true,
          secondary_email_token: null
        }
      });
      console.log(`[VERIFY SECONDARY] User ${tokenData.uid} secondary email verified in Auth Server`);
    } catch (authErr) {
      console.error('[VERIFY SECONDARY] Failed to update user in Auth Server via SDK:', authErr);
    }

    if (tokenData.email) {
      emailClient.sendSecondaryEmailVerifiedAck({
        toEmail: tokenData.email
      }).catch(err => console.error('[VERIFY SECONDARY] Failed to send verification confirmation email:', err));
    }

    const frontendUrl = (process.env.WEB_ORIGIN || 'https://mystor.mspkapps.in').replace(/\/+$/, '');
    const settingsUrl = `${frontendUrl}/settings?secondary_verified=true&email=${encodeURIComponent(tokenData.email)}`;
    const safeEmail = String(tokenData.email || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    return res.status(200).send(`
      <!DOCTYPE html>
      <html>
      <head><title>Secondary Email Verified — MyStor</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background-color: #0f172a; color: #f8fafc;">
        <div style="max-width: 480px; width: 92%; padding: 32px; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
          <div style="width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%; background-color: rgba(16, 185, 129, 0.16); display: flex; align-items: center; justify-content: center; color: #10b981; font-size: 28px; line-height: 1;">✓</div>
          <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 8px;">Secondary Email Verified</h2>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">
            Your secondary email <strong style="color: #f8fafc;">${safeEmail}</strong> has been successfully verified for your MyStor account.
          </p>
          <a href="${settingsUrl}" style="display: inline-block; padding: 11px 22px; background-color: #0284c7; color: white; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">Continue to Settings</a>
        </div>
      </body>
      </html>
    `);
  } catch (err) {
    console.error('Verify secondary error:', err);
    return res.status(500).send('<h1>Internal Server Error</h1>');
  }
};

export const getProfile = async (req, res) => {
  try {
    const data = await mspkFetch('user/profile', req.token);
    if (!data.success) return res.status(400).json(data);

    if (data.data) {
      const u = data.data;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));

      // Normalize extra aliases
      if (typeof u.extra === 'string') {
        try { u.extra = JSON.parse(u.extra); } catch (_) { u.extra = {}; }
      } else if (!u.extra || typeof u.extra !== 'object') {
        u.extra = {};
      }
      if (secondaryEmail !== undefined && !isExplicitlyMarkingVerified && body.extra) {
        u.extra.secondary_mail = body.extra.secondary_mail;
        u.extra.secondary_email = body.extra.secondary_mail;
        u.extra.secondary_mail_verified = body.extra.secondary_mail_verified;
        u.extra.secondary_email_verified = body.extra.secondary_mail_verified;
      } else {
        const secMail = u.extra.secondary_mail || u.extra.secondary_email || null;
        const isSecVerified = u.extra.secondary_mail_verified === true || u.extra.secondary_email_verified === true;
        u.extra.secondary_mail = secMail;
        u.extra.secondary_email = secMail;
        u.extra.secondary_mail_verified = isSecVerified;
        u.extra.secondary_email_verified = isSecVerified;
      }
    }

    // Send email notification summarizing changed profile fields
    const recipientEmail = getUserEmail(req) || currentUserObj?.email;
    if (recipientEmail) {
      const changedFields = [];
      if (body.name !== undefined && body.name !== currentUserObj?.name) {
        changedFields.push(`Full Name: <strong>${String(body.name || '—').replace(/</g, '&lt;')}</strong>`);
      }
      if (body.username !== undefined && body.username !== currentUserObj?.username) {
        changedFields.push(`Username: <strong>${String(body.username || '—').replace(/</g, '&lt;')}</strong>`);
      }
      if (secondaryEmail !== undefined) {
        changedFields.push(`Secondary Email: <strong>${String(secondaryEmail || 'Removed').replace(/</g, '&lt;')}</strong>`);
      }
      if (changedFields.length > 0) {
        emailClient.sendProfileUpdatedNotification({
          toEmail: recipientEmail,
          changedFields,
        }).catch((err) => console.error('[UPDATE PROFILE] Failed to send profile update email:', err.message));
      }
    }

    return res.json(data);
  } catch (err) {
    console.error('[GET PROFILE] error:', err.message);
    return handleError(res, err, 'Get profile failed');
  }
};

export const updateProfile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const body = { ...req.body };
    const tfaCode = body.tfaCode || body.tfa_code || body.mfaCode || '';
    delete body.tfaCode;
    delete body.tfa_code;
    delete body.mfaCode;

    // Fetch current profile + MFA status for 2FA enforcement and change diffing
    let currentUserObj = null;
    let mfaEnabled = false;
    try {
      const [currentProfile, mfaResp] = await Promise.all([
        mspkFetch('user/profile', req.token).catch(() => null),
        authclient.authed('user/mfa/status', {
          method: 'GET',
          headers: { Authorization: `Bearer ${req.token}` },
        }).catch(() => null),
      ]);
      currentUserObj = currentProfile?.data?.user || currentProfile?.data || null;
      const mfaData = mfaResp?.data || mfaResp;
      mfaEnabled = mfaData?.mfa_enabled === true;
    } catch (_) {}

    if (mfaEnabled) {
      if (!String(tfaCode).trim()) {
        return res.status(400).json({
          success: false,
          requires2FA: true,
          message: '2FA verification code is required to update profile details',
        });
      }
      try {
        await authclient.authed('user/mfa/verify', {
          method: 'POST',
          body: { code: String(tfaCode).trim() },
          headers: { Authorization: `Bearer ${req.token}` },
        });
      } catch (mfaErr) {
        return res.status(400).json({
          success: false,
          requires2FA: true,
          message: mfaErr.message || 'Invalid 2FA verification code',
        });
      }
    }

    const hasExplicitSecondaryMail = body.secondary_mail !== undefined || body.secondary_email !== undefined;
    const secondaryEmail = hasExplicitSecondaryMail
      ? (body.secondary_mail ?? body.secondary_email)
      : undefined;

    // Check if client is explicitly setting verification flags (e.g. after verification link redirect)
    const isExplicitlyMarkingVerified = body.extra?.secondary_mail_verified === true;

    if (secondaryEmail !== undefined && !isExplicitlyMarkingVerified) {
      if (!body.extra || typeof body.extra !== 'object') {
        body.extra = {};
      } else {
        body.extra = { ...body.extra };
      }

      const cleanSecEmail = (secondaryEmail || '').trim().toLowerCase();

      if (cleanSecEmail) {
        // Fetch current profile to check if email actually changed
        let existingSecEmail = null;
        let existingSecVerified = false;
        try {
          const currentProfile = await mspkFetch('user/profile', req.token);
          const rawExtra = currentProfile?.data?.extra ?? currentProfile?.data?.user?.extra;
          const parsedExtra = typeof rawExtra === 'string'
            ? (() => { try { return JSON.parse(rawExtra); } catch { return {}; } })()
            : (rawExtra || {});
          existingSecEmail = (parsedExtra.secondary_mail || parsedExtra.secondary_email || '').toLowerCase().trim();
          existingSecVerified = parsedExtra.secondary_mail_verified === true || parsedExtra.secondary_email_verified === true;
        } catch (e) {
          // Continue if fetch fails
        }

        const isEmailChanged = cleanSecEmail !== existingSecEmail;

        if (isEmailChanged || !existingSecVerified) {
          // Generate new cryptographic verification token (invalidating any older link)
          const token = createSecondaryVerificationToken(authUserId, cleanSecEmail);
          body.extra.secondary_mail = cleanSecEmail;
          body.extra.secondary_email = cleanSecEmail;
          body.extra.secondary_mail_verified = false;
          body.extra.secondary_email_verified = false;
          body.extra.secondary_email_token = token;

          // Send verification email with fresh link
          const verificationLink = `${getPublicApiUrl(req)}/api/auth/verify-secondary?token=${encodeURIComponent(token)}`;
          emailClient.sendSecondaryEmailVerification({
            toEmail: cleanSecEmail,
            verificationLink
          }).catch(err => console.error('[UPDATE PROFILE] Failed to send verification email:', err));
        } else {
          // Email did not change and is already verified
          body.extra.secondary_mail = cleanSecEmail;
          body.extra.secondary_email = cleanSecEmail;
          body.extra.secondary_mail_verified = true;
          body.extra.secondary_email_verified = true;
          body.extra.secondary_email_token = null;
        }
      } else {
        // Clearing secondary email
        body.extra.secondary_mail = null;
        body.extra.secondary_email = null;
        body.extra.secondary_mail_verified = false;
        body.extra.secondary_email_verified = false;
        body.extra.secondary_email_token = null;
      }

      delete body.secondary_email;
      delete body.secondary_mail;
    }

    const data = await mspkFetch('user/profile', req.token, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });

    if (!data.success) return res.status(400).json(data);

    if (data.data) {
      const u = data.data.user || data.data;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      if (id) {
        WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
      }
      // Normalize extra aliases
      if (typeof u.extra === 'string') {
        try { u.extra = JSON.parse(u.extra); } catch (_) { u.extra = {}; }
      } else if (!u.extra || typeof u.extra !== 'object') {
        u.extra = {};
      }
      if (secondaryEmail !== undefined && !isExplicitlyMarkingVerified && body.extra) {
        u.extra.secondary_mail = body.extra.secondary_mail;
        u.extra.secondary_email = body.extra.secondary_mail;
        u.extra.secondary_mail_verified = body.extra.secondary_mail_verified;
        u.extra.secondary_email_verified = body.extra.secondary_mail_verified;
      } else {
        const secMail = u.extra.secondary_mail || u.extra.secondary_email || null;
        const isSecVerified = u.extra.secondary_mail_verified === true || u.extra.secondary_email_verified === true;
        u.extra.secondary_mail = secMail;
        u.extra.secondary_email = secMail;
        u.extra.secondary_mail_verified = isSecVerified;
        u.extra.secondary_email_verified = isSecVerified;
      }
    }

    // Send email notification summarizing changed profile fields
    const recipientEmail = getUserEmail(req) || currentUserObj?.email;
    if (recipientEmail) {
      const changedFields = [];
      if (body.name !== undefined && body.name !== currentUserObj?.name) {
        changedFields.push(`Full Name: <strong>${String(body.name || '—').replace(/</g, '&lt;')}</strong>`);
      }
      if (body.username !== undefined && body.username !== currentUserObj?.username) {
        changedFields.push(`Username: <strong>${String(body.username || '—').replace(/</g, '&lt;')}</strong>`);
      }
      if (secondaryEmail !== undefined) {
        changedFields.push(`Secondary Email: <strong>${String(secondaryEmail || 'Removed').replace(/</g, '&lt;')}</strong>`);
      }
      if (changedFields.length > 0) {
        emailClient.sendProfileUpdatedNotification({
          toEmail: recipientEmail,
          changedFields,
        }).catch((err) => console.error('[UPDATE PROFILE] Failed to send profile update email:', err.message));
      }
    }

    return res.json(data);
  } catch (err) {
    console.error('[UPDATE PROFILE] error:', err.message);
    return handleError(res, err, 'Update profile failed');
  }
};

export const requestChangePasswordLink = async (req, res) => {
  try {
    const email = req.body.email || req.user?.email;
    const resp = await authclient.client.requestChangePasswordLink({ email });
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'Change password link request failed');
  }
};

// ─── Hosted Redirect MFA Exchange & Mobile Deep-Link Callback ───────────────

async function exchangeHostedMfaCode(code) {
  if (typeof authclient.exchangeMfaCode === 'function') {
    return authclient.exchangeMfaCode(code);
  }
  return authclient.authed('auth/mfa/exchange', {
    method: 'POST',
    body: { code },
  });
}

/**
 * Exchanges a single-use hosted MFA callback ?code=... for session tokens (Web)
 */
export const exchangeMfaCode = async (req, res) => {
  try {
    const { code } = req.body || {};
    if (!code) {
      return res.status(400).json({ success: false, message: 'MFA exchange code is required' });
    }
    const resp = await exchangeHostedMfaCode(code);
    if (resp?.success && resp.data?.user) {
      const u = resp.data.user;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
    }
    return res.json(resp);
  } catch (err) {
    return handleError(res, err, 'MFA code exchange failed');
  }
};

/**
 * Mobile HTTPS callback for hosted redirect 2FA -> exchanges code and deep-links to mystor://auth
 */
export const mfaCallback = async (req, res) => {
  try {
    const { code } = req.query || {};
    if (!code) {
      return res.status(400).send('<h3>2FA verification error: Missing code</h3>');
    }
    const resp = await exchangeHostedMfaCode(String(code));
    const userToken =
      resp?.data?.access_token ||
      resp?.data?.accessToken ||
      resp?.data?.user_token ||
      resp?.user_token ||
      resp?.token;
    const refreshToken =
      resp?.data?.refresh_token ||
      resp?.data?.refreshToken ||
      resp?.refresh_token ||
      '';

    if (!userToken) {
      return res.status(400).send('<h3>2FA verification failed: No session token returned</h3>');
    }

    if (resp?.data?.user) {
      const u = resp.data.user;
      const id = u.id || u.user_id || u.userId || u.sub;
      const name = u.name || u.username;
      const mail = u.email;
      WorkspaceMemberModel.syncProfile(id, name, mail).catch(e => console.error(e));
    }

    const deepLink =
      `mystor://auth?token=${encodeURIComponent(userToken)}` +
      (refreshToken ? `&refresh_token=${encodeURIComponent(refreshToken)}` : '');

    return res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>MyStor 2FA Verified</title>
          <style>
            body { font-family: sans-serif; background: #0f172a; color: #f8fafc; text-align: center; padding: 40px 20px; }
            .card { background: #1e293b; border-radius: 16px; padding: 30px; max-width: 400px; margin: 0 auto; border: 1px solid #334155; }
            .btn { display: inline-block; background: #2563eb; color: #fff; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>Two-Factor Verification Complete</h2>
            <p>Redirecting you back to MyStor App...</p>
            <a href="${deepLink}" class="btn">Open MyStor App</a>
          </div>
          <script>
            window.location.href = "${deepLink}";
          </script>
        </body>
      </html>
    `);
  } catch (err) {
    console.error('[MFA CALLBACK] Error:', err);
    return res.status(500).send(`<h3>2FA verification error: ${err.message}</h3>`);
  }
};

/**
 * Gets MFA status for logged-in user
 */
export const getMFAStatus = async (req, res) => {
  try {
    const data = await mspkFetch('user/mfa/status', req.token);
    return res.json(data);
  } catch (err) {
    return handleError(res, err, 'Failed to fetch MFA status');
  }
};

/**
 * Initiates MFA setup for logged-in user (returns secret, qr_code, otpauth_url)
 */
export const setupUserMFA = async (req, res) => {
  try {
    const data = await mspkFetch('user/mfa/setup', req.token, { method: 'POST', body: {} });
    return res.json(data);
  } catch (err) {
    return handleError(res, err, 'Failed to initiate MFA setup');
  }
};

/**
 * Confirms MFA setup with TOTP code for logged-in user (returns backup_codes)
 */
export const confirmUserMFA = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Verification code is required' });
    }
    const data = await mspkFetch('user/mfa/confirm', req.token, { method: 'POST', body: { code } });
    return res.json(data);
  } catch (err) {
    return handleError(res, err, 'Failed to confirm MFA');
  }
};

/**
 * Regenerates backup recovery codes for logged-in user
 */
export const regenerateUserBackupCodes = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Verification code is required' });
    }
    const data = await mspkFetch('user/mfa/backup-codes/regenerate', req.token, { method: 'POST', body: { code } });
    return res.json(data);
  } catch (err) {
    return handleError(res, err, 'Failed to regenerate backup codes');
  }
};

/**
 * Disables MFA for logged-in user
 */
export const disableUserMFA = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Verification code is required' });
    }
    const data = await mspkFetch('user/mfa/disable', req.token, { method: 'POST', body: { code } });
    return res.json(data);
  } catch (err) {
    return handleError(res, err, 'Failed to disable MFA');
  }
};
