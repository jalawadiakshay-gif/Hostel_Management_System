import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert, applicationDefault, getApps } from 'firebase-admin/app';
import {
  getFirestore, AggregateField, FieldValue, Timestamp,
} from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

// Firebase project used by this portal. Override with FIREBASE_PROJECT_ID if needed.
export const DEFAULT_PROJECT_ID = 'hostel-management-system-6c8f0';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const parseServiceAccount = (raw) => {
  const text = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  return JSON.parse(text);
};

// Resolve credentials from (in order): a service account file, an inline JSON/base64
// value, individual key fields, or Application Default Credentials. When the
// Firestore emulator is in use no credentials are needed.
const resolveCredential = () => {
  const {
    FIREBASE_SERVICE_ACCOUNT_PATH,
    FIREBASE_SERVICE_ACCOUNT,
    FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY,
    FIRESTORE_EMULATOR_HOST,
  } = process.env;

  if (FIREBASE_SERVICE_ACCOUNT_PATH) {
    const filePath = path.resolve(backendDir, FIREBASE_SERVICE_ACCOUNT_PATH);
    return cert(JSON.parse(readFileSync(filePath, 'utf8')));
  }

  if (FIREBASE_SERVICE_ACCOUNT) {
    return cert(parseServiceAccount(FIREBASE_SERVICE_ACCOUNT));
  }

  if (FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    return cert({
      projectId: process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    });
  }

  if (FIRESTORE_EMULATOR_HOST) return undefined;

  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.K_SERVICE && !process.env.FUNCTION_TARGET) {
    throw new Error(
      'Firebase credentials are not configured. Download a service account key (Firebase console → '
      + 'Project settings → Service accounts → Generate new private key), save it as '
      + 'backend/serviceAccountKey.json, and set FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json in backend/.env.',
    );
  }

  return applicationDefault();
};

let firestore;

const getApp = () => {
  const existing = getApps()[0];
  if (existing) return existing;

  const credential = resolveCredential();
  return initializeApp({
    ...(credential && { credential }),
    projectId: process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID,
    ...(process.env.FIREBASE_STORAGE_BUCKET && { storageBucket: process.env.FIREBASE_STORAGE_BUCKET }),
  });
};

export const getDb = () => {
  if (!firestore) {
    firestore = getFirestore(getApp());
    // Optional fields are often undefined in request bodies; skip them instead of failing writes.
    firestore.settings({ ignoreUndefinedProperties: true });
  }
  return firestore;
};

// Test hook: substitute an in-memory database (see tests/support/fakeFirestore.js).
export const setDbForTesting = (db) => {
  firestore = db;
};

export const isFirebaseStorageConfigured = () => Boolean(process.env.FIREBASE_STORAGE_BUCKET);

export const getBucket = () => getStorage(getApp()).bucket(process.env.FIREBASE_STORAGE_BUCKET);

// Verify that Firestore is reachable before the API starts accepting requests.
export const connectDB = async () => {
  const projectId = process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const db = getDb(); // throws a clear message when credentials are missing
  try {
    await db.collection('_health').limit(1).get();
    const target = process.env.FIRESTORE_EMULATOR_HOST
      ? `emulator at ${process.env.FIRESTORE_EMULATOR_HOST}`
      : 'Cloud Firestore';
    console.log(`✅ Firebase connected: ${projectId} (${target})`);
  } catch (error) {
    throw new Error(
      `Firebase Firestore connection failed for project "${projectId}": ${error.message}. `
      + 'Check the service account settings in backend/.env and that Firestore is created in the Firebase console.',
      { cause: error },
    );
  }
};

export { AggregateField, FieldValue, Timestamp };
export default connectDB;
