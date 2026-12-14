import { isEmailConfigured } from './email.js';

const hasFirebaseCredentials = (env) => Boolean(
  env.FIREBASE_SERVICE_ACCOUNT_PATH
  || env.FIREBASE_SERVICE_ACCOUNT
  || (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY)
  || env.GOOGLE_APPLICATION_CREDENTIALS
  || env.FIRESTORE_EMULATOR_HOST,
);

// Check the environment once at startup. Problems stop the API from serving
// requests (it answers 503 instead of failing in confusing ways); warnings
// are only logged. Values are never printed, only which setting is missing.
export const checkConfig = (env = process.env) => {
  const production = env.NODE_ENV === 'production';
  const problems = [];
  const warnings = [];

  if (!env.JWT_SECRET) problems.push('JWT_SECRET is not set.');
  else if (production && env.JWT_SECRET.length < 32) {
    warnings.push('JWT_SECRET is shorter than 32 characters; use a long random value.');
  }

  if (production) {
    if (!hasFirebaseCredentials(env)) problems.push('Firebase credentials are not set (FIREBASE_SERVICE_ACCOUNT).');
    if (!isEmailConfigured()) warnings.push('Email (SMTP) is not configured: sign-up and password reset codes cannot be sent.');
    if (!env.ADMIN_EMAIL) warnings.push('ADMIN_EMAIL is not set: no administrator can register or receive alerts.');
    if (!env.CRON_SECRET) warnings.push('CRON_SECRET is not set: the daily summary email is disabled.');
  }

  return { problems, warnings };
};

export default checkConfig;
