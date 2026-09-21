import authclient from '../auth/authClient.js';

/**
 * requireAuth middleware
 *
 * Reads the MSPK Auth Service user_token from: Authorization: Bearer <user_token>
 * Frontend stores this token after login and sends it on every protected request.
 *
 * The auth-client's verifyToken() sends it as Authorization: Bearer internally
 * to the MSPK Auth Service to validate.
 *
 * On success: attaches decoded payload to req.user and raw token to req.token
 * On failure: 401
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Missing access token',
        code: 'MISSING_TOKEN',
      });
    }

    // Validate user_token against MSPK Auth Service
    const data = await authclient.verifyToken(token);
    if (!data || data.valid === false) {
      return res.status(401).json({
        success: false,
        message: data?.message || 'Invalid or expired token',
        code: data?.reason === 'expired' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
      });
    }

    req.user  = data;   // decoded user payload
    req.token = token;  // raw token (needed to set on authclient for profile calls)
    return next();
  } catch (err) {
    console.error('Auth middleware error:', err?.message || err);
    const isExpired = err?.message?.toLowerCase()?.includes('expire') || err?.response?.data?.reason === 'expired';
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
    });
  }
}
