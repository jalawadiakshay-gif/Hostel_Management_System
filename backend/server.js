// Load environment variables before importing modules that read them at startup.
import 'dotenv/config';
import app from './app.js';
import connectDB from './config/firebase.js';
import { isEmailConfigured } from './config/email.js';
import { isImageStorageConfigured } from './config/storage.js';
import Category from './models/Category.js';

const describeFirebaseCredentials = () => {
  if (process.env.FIRESTORE_EMULATOR_HOST) return `emulator (${process.env.FIRESTORE_EMULATOR_HOST})`;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) return 'service account file';
  if (process.env.FIREBASE_SERVICE_ACCOUNT) return 'service account (inline)';
  if (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) return 'service account fields';
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return 'GOOGLE_APPLICATION_CREDENTIALS';
  return '❌ NOT SET (will try Application Default Credentials)';
};

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required. Set it in backend/.env before starting the server.');
  }

  console.log('🔍 Configuration check:');
  console.log('  NODE_ENV:', process.env.NODE_ENV || 'development');
  console.log('  FRONTEND_URL:', process.env.FRONTEND_URL || 'http://localhost:5173');
  console.log('  Firebase credentials:', describeFirebaseCredentials());
  console.log('  Email (SMTP):', isEmailConfigured()
    ? '✅ configured'
    : `❌ not configured${process.env.EMAIL_DEV_MODE === 'true' ? ' (EMAIL_DEV_MODE: codes print to this console)' : ''}`);
  console.log('  Photo storage:', isImageStorageConfigured() ? '✅ configured' : '⚠️  not configured (photo attachments disabled)');
  console.log('  Daily summary job:', process.env.CRON_SECRET ? '✅ enabled (CRON_SECRET set)' : '⚠️  disabled (CRON_SECRET not set)');
  console.log('--------------------------------');

  await connectDB();

  // Make sure the default complaint categories exist.
  await Category.initializeCategories();

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 API running on http://localhost:${PORT} (health: /api/health)`);
  });
};

startServer().catch((error) => {
  console.error('❌ Failed to start server:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err);
  process.exit(1);
});
