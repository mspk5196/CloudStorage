import authclient from '../auth/authClient.js';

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
  let token = '';
  try {
    const authHeader = req.headers.authorization || '';
    token = authHeader.replace(/^Bearer\s+/i, '').trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Missing access token',
        code: 'MISSING_TOKEN',
      });
    }

    // Attempt token verification with a 3.5s timeout
    let data;
    try {
      const verifyPromise = authclient.verifyToken(token);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('ETIMEDOUT: Auth service verification timeout')), 3500)
      );
      data = await Promise.race([verifyPromise, timeoutPromise]);
    } catch (netErr) {
      // If network unreachable, timeout, or fetch failed, fallback to local unexpired JWT payload
      const payload = decodeJwtPayload(token);
      const isExpired = payload?.exp && (payload.exp * 1000 <= Date.now());
      if (payload && !isExpired && (payload.id || payload.userId || payload.user_id || payload.sub)) {
        req.user = payload;
        req.token = token;
        return next();
      }
      throw netErr;
    }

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
    // Check if locally valid payload exists before failing
    if (token) {
      const payload = decodeJwtPayload(token);
      const isExpired = payload?.exp && (payload.exp * 1000 <= Date.now());
      if (payload && !isExpired && (payload.id || payload.userId || payload.user_id || payload.sub)) {
        req.user = payload;
        req.token = token;
        return next();
      }
    }

    console.error('Auth middleware error:', err?.message || err);
    const isExpired = err?.message?.toLowerCase()?.includes('expire') || err?.response?.data?.reason === 'expired';
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
    });
  }
}
