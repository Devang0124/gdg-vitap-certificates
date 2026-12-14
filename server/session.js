import crypto from 'node:crypto';
import { SERVER_CONFIG } from './config.js';

export const SESSION_COOKIE_NAME = 'gdg_session';
export const OAUTH_STATE_COOKIE_NAME = 'gdg_oauth_state';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signPayload(encodedPayload) {
  if (!SERVER_CONFIG.sessionSecret) {
    throw new Error('SESSION_SECRET is not configured.');
  }
  return crypto
    .createHmac('sha256', SERVER_CONFIG.sessionSecret)
    .update(encodedPayload)
    .digest('base64url');
}

export function isHttpsRequest(req) {
  return (
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    SERVER_CONFIG.appBaseUrl.startsWith('https://')
  );
}

export function createSessionToken(user) {
  const payload = {
    email: user.email.trim().toLowerCase(),
    name: user.name || '',
    picture: user.picture || '',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  let expected;
  try {
    expected = signPayload(encoded);
  } catch {
    return null;
  }

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(encoded));
    if (!payload.email || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(req, res, user) {
  const token = createSessionToken(user);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function clearSessionCookie(req, res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
  });
}

export function getSessionUser(req) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  return verifySessionToken(token);
}

export function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  req.user = user;
  return next();
}

export function requireAdmin(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (!SERVER_CONFIG.adminEmails.includes(user.email.toLowerCase())) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  req.user = user;
  return next();
}
