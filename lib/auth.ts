import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { env } from '@/lib/config';

/**
 * Single-administrator session handling.
 *
 * There is exactly one user: you. So there is no user table. Logging in means
 * producing an HMAC-signed token that says "administrator, valid until T",
 * and holding it in an HTTP-only cookie. Nothing about the session is trusted
 * from the client — the signature is verified on every request.
 */

const COOKIE_NAME = 'kp_admin_session';
const TOKEN_VERSION = 'v1';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function sign(payload: string): string {
  return createHmac('sha256', env.sessionSecret()).update(payload).digest('base64url');
}

/** Constant-time string comparison that does not leak length. */
function constantTimeEquals(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Checks a submitted password against ADMIN_PASSWORD. */
export function passwordMatches(submitted: string): boolean {
  return constantTimeEquals(submitted, env.adminPassword());
}

/** Builds a signed session token expiring in 30 days. */
export function createSessionToken(now = Date.now()): string {
  const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${TOKEN_VERSION}.${expiresAt}.${randomBytes(8).toString('hex')}`;
  return `${payload}.${sign(payload)}`;
}

/** Verifies a token's signature and expiry. */
export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;

  const lastDot = token.lastIndexOf('.');
  if (lastDot === -1) return false;

  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);
  if (!constantTimeEquals(signature, sign(payload))) return false;

  const [version, expiresAtRaw] = payload.split('.');
  if (version !== TOKEN_VERSION) return false;

  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt)) return false;

  return Date.now() < expiresAt;
}

/**
 * True when the current request carries a valid admin session.
 * Reading cookies() makes the calling route request-time, which is what we
 * want for the admin area.
 */
export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(COOKIE_NAME)?.value);
}

/**
 * Marks the current visitor as the administrator.
 * May only be called from a Server Action or Route Handler — cookies cannot
 * be set while a Server Component renders.
 */
export async function startAdminSession(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/** Clears the administrator session. */
export async function endAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/**
 * Guard for admin mutations. Server Actions are public POST endpoints, so
 * every one of them re-checks this — rendering a form only on the admin page
 * is not a security boundary.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error('Not authorised');
  }
}
