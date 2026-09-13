import rateLimit from 'express-rate-limit';

/**
 * Rate limiters for the MSPK Cloud Storage API.
 * Each limiter is applied per-IP and can be tuned via env vars.
 */

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000; // 15 min

function messageHandler(message) {
  return (_req, res) => res.status(429).json({ success: false, message, code: 'RATE_LIMITED' });
}

/** General API limiter — generous ceiling for all routes. */
export const apiLimiter = rateLimit({
  windowMs,
  max: Number(process.env.RATE_LIMIT_MAX) || 3000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for background device workers with device tokens
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Device ')) return true;
    return false;
  },
  handler: messageHandler('Too many requests, please try again later'),
});

/** Stricter limiter for auth endpoints (brute-force mitigation). */
export const authLimiter = rateLimit({
  windowMs,
  max: Number(process.env.RATE_LIMIT_AUTH_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // only count failed attempts
  handler: messageHandler('Too many authentication attempts, please try again later'),
});

/** Limiter for public share-link access (prevents link brute-forcing). */
export const sharedLimiter = rateLimit({
  windowMs,
  max: Number(process.env.RATE_LIMIT_SHARED_MAX) || 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: messageHandler('Too many requests to shared links'),
});

/** Upload limiter — prevents upload flooding. */
export const uploadLimiter = rateLimit({
  windowMs,
  max: Number(process.env.RATE_LIMIT_UPLOAD_MAX) || 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: messageHandler('Upload rate limit exceeded'),
});
