import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { SERVER_CONFIG } from './config.js';

let firestoreInstance = null;

function loadServiceAccount() {
  if (SERVER_CONFIG.firebaseServiceAccountJson) {
    return JSON.parse(SERVER_CONFIG.firebaseServiceAccountJson);
  }
  if (SERVER_CONFIG.firebaseServiceAccountPath) {
    const resolved = path.resolve(SERVER_CONFIG.firebaseServiceAccountPath);
    const raw = fs.readFileSync(resolved, 'utf8');
    return JSON.parse(raw);
  }
  throw new Error('Firebase service account credentials are not configured.');
}

export function getDb() {
  if (firestoreInstance) return firestoreInstance;

  if (getApps().length === 0) {
    const serviceAccount = loadServiceAccount();
    initializeApp({
      credential: cert(serviceAccount),
    });
  }

  firestoreInstance = getFirestore();
  return firestoreInstance;
}
