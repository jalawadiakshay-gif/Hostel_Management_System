import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import complaintRoutes from './routes/complaints.js';
import staffRoutes from './routes/staff.js';
import adminRoutes from './routes/admin.js';
import cronRoutes from './routes/cron.js';
import { checkConfig } from './config/checkConfig.js';
import { isImageStorageConfigured } from './config/storage.js';
import {
  CATEGORIES,
  HOSTELS,
  MAX_REOPENS,
  REOPEN_WINDOW_DAYS,
  RESOLUTION_TARGET_HOURS,
} from './utils/constants.js';

// The Express application, separate from server startup so tests and the
// Vercel function (api/index.js) can use it.
const app = express();

const { problems, warnings } = checkConfig();
problems.forEach((problem) => console.error(`❌ Configuration error: ${problem}`));
warnings.forEach((warning) => console.warn(`⚠️  Configuration warning: ${warning}`));

app.disable('x-powered-by');
// Behind one proxy (Vercel's edge, or a local reverse proxy): trust its X-Forwarded-* headers.
app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use(
  cors({
    origin: (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((url) => url.trim()),
    credentials: true,
  }),
);

// API responses are per-user and must never be stored by browsers or proxies.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// A misconfigured deployment answers 503 with a clear message instead of
// failing in confusing ways (the details are in the server log).
if (problems.length > 0) {
  app.use('/api', (req, res) => res.status(503).json({
    success: false,
    message: 'The server is not configured correctly. Please contact the administrator.',
  }));
}

app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cron', cronRoutes);

// Public settings the web app adapts to (for example, hiding photo uploads
// when no storage bucket is configured).
app.get('/api/config', (req, res) => {
  res.status(200).json({
    success: true,
    config: {
      photoUploads: isImageStorageConfigured(),
      reopenWindowDays: REOPEN_WINDOW_DAYS,
      maxReopens: MAX_REOPENS,
      resolutionTargetHours: RESOLUTION_TARGET_HOURS,
      categories: CATEGORIES,
      hostels: HOSTELS,
      emergencyPhone: process.env.EMERGENCY_PHONE?.trim() || null,
    },
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'KLE Hostel Maintenance Portal API',
    version: '2.1.0',
    database: 'Firebase Cloud Firestore',
    endpoints: {
      auth: '/api/auth',
      complaints: '/api/complaints',
      staff: '/api/staff',
      admin: '/api/admin',
      config: '/api/config',
      health: '/api/health',
    },
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request is too large' });
  }
  console.error('Global error:', err);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Server error' : (err.message || 'Server error'),
  });
});

export default app;
