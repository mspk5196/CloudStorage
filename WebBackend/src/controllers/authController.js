import authclient from '../auth/authClient.js';
import { WorkspaceMemberModel } from '../models/WorkspaceMemberModel.js';
import { AuthError } from '@mspkapps/auth-client';
import pool from '../config/db.js';
import crypto from 'crypto';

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

export const verifyToken = async (req, res) => {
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

export const verifySecondary = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).send('<h1>Invalid Verification Link</h1>');
    }

    // Verify token in local database
    const { rows } = await pool.query(`
      UPDATE user_profiles 
      SET secondary_mail_verified = true, secondary_email_token = null 
      WHERE secondary_email_token = $1 
      RETURNING *
    `, [token]);

    if (rows.length === 0) {
      return res.status(400).send('<h1>Invalid or Expired Verification Link</h1>');
    }

    const verifiedUser = rows[0];
    const secondaryEmail = verifiedUser.secondary_email;

    if (secondaryEmail) {
      try {
        await authclient.sendMail({
          to: secondaryEmail,
          subject: 'Secondary Email Verified Successfully',
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #4F46E5;">Verification Successful!</h2>
              <p>Your secondary email (<strong>${secondaryEmail}</strong>) has been successfully verified for your MSPK Cloud Storage account.</p>
              <p>You will now receive security notifications and verification codes at this address.</p>
              <br/>
              <p>Best regards,</p>
              <p>The MSPK Cloud Storage Team</p>
            </div>
          `,
          fromName: 'MSPK Cloud Storage'
        });
      } catch (mailErr) {
        console.error('Failed to send secondary email verification confirmation:', mailErr);
      }
    }

    // Redirect to frontend settings page
    const frontendUrl = process.env.WEB_ORIGIN || 'http://localhost:5174';
    return res.redirect(`${frontendUrl}/settings?secondary_verified=true`);
  } catch (err) {
    console.error('Verify secondary error:', err);
    return res.status(500).send('<h1>Internal Server Error</h1>');
  }
};

export const getProfile = async (req, res) => {
  try {
    const authUserId = getAuthUserId(req);
    const data = await mspkFetch('user/profile', req.token);
    if (!data.success) return res.status(400).json(data);

    // Fetch local user profile info (secondary email and verification status)
    const { rows } = await pool.query(
      'SELECT secondary_email, secondary_mail_verified FROM user_profiles WHERE auth_user_id = $1',
      [authUserId]
    );
    const profileRow = rows[0] || {};
    const localSecEmail = profileRow.secondary_email || null;
    const localSecVerified = profileRow.secondary_mail_verified || false;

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
        u.extra.secondary_mail_verified = localSecVerified;
        u.extra.secondary_email_verified = localSecVerified;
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
    const secondaryEmail = body.secondary_email || body.secondary_mail;

    if (secondaryEmail !== undefined) {
      // Check if it's already existing and verified
      const { rows: [existing] } = await pool.query(
        'SELECT secondary_email, secondary_mail_verified FROM user_profiles WHERE auth_user_id = $1',
        [authUserId]
      );

      const isDifferent = !existing || existing.secondary_email !== secondaryEmail;
      
      if (isDifferent) {
        const token = crypto.randomBytes(32).toString('hex');
        await pool.query(`
          INSERT INTO user_profiles (auth_user_id, secondary_email, secondary_email_token, secondary_mail_verified)
          VALUES ($1, $2, $3, false)
          ON CONFLICT (auth_user_id) DO UPDATE SET 
            secondary_email = EXCLUDED.secondary_email,
            secondary_email_token = EXCLUDED.secondary_email_token,
            secondary_mail_verified = false
        `, [authUserId, secondaryEmail || null, secondaryEmail ? token : null]);

        if (secondaryEmail) {
          // Send verification email using authclient.sendMail
          const verificationLink = `${req.protocol}://${req.get('host')}/api/auth/verify-secondary?token=${token}`;
          try {
            await authclient.sendMail({
              to: secondaryEmail,
              subject: 'Verify your secondary email',
              html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                  <h2>Verify your secondary email</h2>
                  <p>You recently added or updated your secondary email on MSPK Cloud Storage.</p>
                  <p>Please click the button below to verify this email address:</p>
                  <p style="margin: 30px 0;">
                    <a href="${verificationLink}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; display: inline-block;">Verify Email</a>
                  </p>
                  <p>Or copy and paste this link into your browser:</p>
                  <p style="color: #666; font-size: 14px;">${verificationLink}</p>
                </div>
              `,
              fromName: 'MSPK Cloud Storage'
            });
          } catch (mailErr) {
            console.error('Failed to send verification email:', mailErr);
          }
        }
      }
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

    // Fetch latest local secondary email and verification status
    const { rows } = await pool.query(
      'SELECT secondary_email, secondary_mail_verified FROM user_profiles WHERE auth_user_id = $1',
      [authUserId]
    );
    const profileRow = rows[0] || {};
    const localSecEmail = profileRow.secondary_email || null;
    const localSecVerified = profileRow.secondary_mail_verified || false;

    if (data.data) {
      if (!data.data.extra) data.data.extra = {};
      data.data.extra.secondary_email = localSecEmail;
      data.data.extra.secondary_mail = localSecEmail;
      data.data.extra.secondary_mail_verified = localSecVerified;
      data.data.extra.secondary_email_verified = localSecVerified;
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
