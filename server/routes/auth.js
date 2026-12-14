import crypto from 'node:crypto';
import { Router } from 'express';
import { SERVER_CONFIG } from '../config.js';
import {
  OAUTH_STATE_COOKIE_NAME,
  clearSessionCookie,
  getSessionUser,
  isHttpsRequest,
  setSessionCookie,
} from '../session.js';

const router = Router();

function sanitizeNextPath(rawNext) {
  if (typeof rawNext !== 'string') return '/';
  if (!rawNext.startsWith('/') || rawNext.startsWith('//')) return '/';
  return rawNext;
}

function getCallbackUrl() {
  return `${SERVER_CONFIG.appBaseUrl}/api/auth/google/callback`;
}

router.get('/google', (req, res) => {
  if (!SERVER_CONFIG.googleClientId || !SERVER_CONFIG.googleClientSecret) {
    return res.status(500).send('Server OAuth is not configured.');
  }

  const nonce = crypto.randomBytes(24).toString('base64url');
  const nextPath = sanitizeNextPath(req.query.next);
  const statePayload = Buffer.from(
    JSON.stringify({ nonce, next: nextPath })
  ).toString('base64url');

  res.cookie(OAUTH_STATE_COOKIE_NAME, nonce, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    maxAge: 10 * 60 * 1000,
    path: '/',
  });

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', SERVER_CONFIG.googleClientId);
  authUrl.searchParams.set('redirect_uri', getCallbackUrl());
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('prompt', 'select_account');
  authUrl.searchParams.set('state', statePayload);

  return res.redirect(authUrl.toString());
});

router.get('/google/callback', async (req, res) => {
  const { code, state, error } = req.query;
  const expectedNonce = req.cookies?.[OAUTH_STATE_COOKIE_NAME];

  res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
  });

  if (error || !code || !state || !expectedNonce) {
    return res.redirect('/?authError=cancelled');
  }

  let parsedState;
  try {
    parsedState = JSON.parse(
      Buffer.from(String(state), 'base64url').toString('utf8')
    );
  } catch {
    return res.redirect('/?authError=invalid_state');
  }

  const receivedBuf = Buffer.from(String(parsedState.nonce || ''));
  const expectedBuf = Buffer.from(String(expectedNonce));
  if (
    receivedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    return res.redirect('/?authError=invalid_state');
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: SERVER_CONFIG.googleClientId,
        client_secret: SERVER_CONFIG.googleClientSecret,
        redirect_uri: getCallbackUrl(),
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect('/?authError=oauth_failed');
    }

    const tokenData = await tokenRes.json();
    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return res.redirect('/?authError=oauth_failed');
    }

    const profile = await userRes.json();
    if (!profile.email || !profile.email_verified) {
      return res.redirect('/?authError=email_unverified');
    }

    setSessionCookie(req, res, {
      email: profile.email,
      name: profile.name || profile.email,
      picture: profile.picture || '',
    });

    const nextPath = sanitizeNextPath(parsedState.next);
    return res.redirect(nextPath);
  } catch {
    return res.redirect('/?authError=oauth_failed');
  }
});

router.get('/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) {
    return res.json({ authenticated: false, user: null });
  }
  return res.json({
    authenticated: true,
    user: {
      email: user.email,
      name: user.name,
      picture: user.picture,
    },
  });
});

router.post('/logout', (req, res) => {
  clearSessionCookie(req, res);
  return res.json({ ok: true });
});

export default router;
