// ========== CRITICAL: dotenv must be FIRST ==========
import dotenv from 'dotenv';
dotenv.config();

// Debug environment variables
console.log('🔍 Environment Variables Check:');
console.log('NODE_ENV:', process.env.NODE_ENV || 'development');
console.log('PORT:', process.env.PORT || 5000);
console.log('FRONTEND_URL:', process.env.FRONTEND_URL || 'http://localhost:5173');
console.log('EMAIL_HOST:', process.env.EMAIL_HOST || '❌ NOT SET');
console.log('EMAIL_PORT:', process.env.EMAIL_PORT || '❌ NOT SET');
console.log('EMAIL_USER:', process.env.EMAIL_USER ? '✅ SET' : '❌ NOT SET');
console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '✅ SET' : '❌ NOT SET');
console.log('EMAIL_FROM:', process.env.EMAIL_FROM || '❌ NOT SET');
console.log('MONGODB_URI:', process.env.MONGO_URI ? '✅ SET' : '❌ NOT SET');
console.log('--------------------------------');

// Now import other modules
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from './config/db.js';

// Connect to MongoDB
connectDB();

// Initialize Express app
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Import routes
import authRoutes from './routes/auth.js';
import complaintRoutes from './routes/complaints.js';
import staffRoutes from './routes/staff.js';
import adminRoutes from './routes/admin.js';

// Test email endpoint (add before other routes for easy testing)
app.get('/api/test-email', async (req, res) => {
  try {
    // Dynamic import to avoid circular dependency
    const { sendOTPEmail } = await import('./utils/email.js');
    
    const result = await sendOTPEmail(
      'test@example.com',
      '123456',
      'Test User'
    );
    
    res.json({
      success: result.success,
      message: result.success ? 'Email sent successfully' : 'Failed to send email',
      error: result.error
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Email test failed',
      error: error.message
    });
  }
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/admin', adminRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: '🏠 KLE Hostel Maintenance Portal API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      complaints: '/api/complaints',
      staff: '/api/staff',
      admin: '/api/admin',
      testEmail: '/api/test-email',
    },
  });
});

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error:', err);

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('=================================');
  console.log('🚀 SERVER STARTED SUCCESSFULLY!');
  console.log('=================================');
  console.log(`📡 Server running on port: ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API URL: http://localhost:${PORT}`);
  console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log('=================================');
  console.log('📚 Available Routes:');
  console.log(`   - Root: http://localhost:${PORT}/`);
  console.log(`   - Auth: http://localhost:${PORT}/api/auth`);
  console.log(`   - Complaints: http://localhost:${PORT}/api/complaints`);
  console.log(`   - Staff: http://localhost:${PORT}/api/staff`);
  console.log(`   - Admin: http://localhost:${PORT}/api/admin`);
  console.log(`   - Test Email: http://localhost:${PORT}/api/test-email`);
  console.log(`   - Health Check: http://localhost:${PORT}/api/health`);
  console.log('=================================');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err);
  // Close server & exit process
  process.exit(1);
});