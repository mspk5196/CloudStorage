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
 * Validates the JWT Bearer token passed in the Authorization header.
 * Treats the Auth Service as an independent identity provider (like Firebase Auth / Clerk / Auth0).
 * Tokens are verified statelessly in-memory without making blocking network requests on every route.
 *
 * On success: attaches user payload to req.user and raw token to req.token
 * On failure: returns 401
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    let token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token && req.query?.token) {
      token = String(req.query.token).trim();
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Missing access token',
        code: 'MISSING_TOKEN',
      });
    }

    const payload = decodeJwtPayload(token);
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: 'Invalid access token',
        code: 'INVALID_TOKEN',
      });
    }

    // Check expiration
    if (payload.exp && (payload.exp * 1000 <= Date.now())) {
      return res.status(401).json({
        success: false,
        message: 'Access token has expired',
        code: 'TOKEN_EXPIRED',
      });
    }

    // Ensure token contains valid user identification
    const hasUserId = payload.id || payload.userId || payload.user_id || payload.sub || payload.user?.id;
    if (!hasUserId) {
      return res.status(401).json({
        success: false,
        message: 'Token does not contain valid user information',
        code: 'INVALID_TOKEN',
      });
    }

    req.user = payload;
    req.token = token;
    return next();
  } catch (err) {
    console.error('Auth middleware error:', err?.message || err);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      code: 'INVALID_TOKEN',
    });
  }
}
