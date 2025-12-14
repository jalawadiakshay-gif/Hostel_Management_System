import express from 'express';
import {
  requestOTP,
  verifyOTP,
  setPassword,
  login,
  logout,
  getMe,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/register', requestOTP); // Request OTP for new user
router.post('/verify-otp', verifyOTP); // Verify OTP
router.post('/set-password', setPassword); // Set password after OTP verification
router.post('/login', login); // Login with email & password

// Protected routes
router.get('/me', protect, getMe); // Get current user
router.post('/logout', protect, logout); // Logout
router.put('/profile', protect, updateProfile); // Update profile

export default router;