import crypto from 'crypto';

/**
 * Password hashing for protected share links.
 * Format: scrypt$<saltHex>$<hashHex>  (salt embedded, self-verifying)
 */
export function hashLinkPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyLinkPassword(password, stored) {
  if (!stored) return true; // no password set on the link
  if (!password) return false;
  const [scheme, salt, hash] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
