import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';

export const SERVER_CONFIG = {
  port: Number(process.env.PORT || 3000),
  appBaseUrl: (process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  sessionSecret: process.env.SESSION_SECRET || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
  firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  workshopTitle: process.env.WORKSHOP_TITLE || 'Hands On Design Workshop',
  workshopDate: process.env.WORKSHOP_DATE || '12th December, 2026',
  chapterName:
    process.env.CHAPTER_NAME || 'Google Developer Groups On Campus - VIT-AP',
  certPrefix: process.env.CERT_PREFIX || 'GDG-VITAP-DW26',
};

export function validateServerEnv() {
  const missing = [];
  if (!SERVER_CONFIG.sessionSecret || SERVER_CONFIG.sessionSecret.length < 32) {
    missing.push('SESSION_SECRET (min 32 chars)');
  }
  if (!SERVER_CONFIG.googleClientId) missing.push('GOOGLE_CLIENT_ID');
  if (!SERVER_CONFIG.googleClientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (
    !SERVER_CONFIG.firebaseServiceAccountPath &&
    !SERVER_CONFIG.firebaseServiceAccountJson
  ) {
    missing.push('FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON');
  } else if (
    SERVER_CONFIG.firebaseServiceAccountPath &&
    !SERVER_CONFIG.firebaseServiceAccountJson
  ) {
    const resolved = path.resolve(SERVER_CONFIG.firebaseServiceAccountPath);
    if (!fs.existsSync(resolved)) {
      missing.push(`Service account file not found at ${resolved}`);
    }
  }
  if (SERVER_CONFIG.adminEmails.length === 0) {
    missing.push('ADMIN_EMAILS');
  }

  if (missing.length > 0) {
    console.warn(
      `[config] Configuration issues detected:\n  - ${missing.join('\n  - ')}`
    );
  }
}
