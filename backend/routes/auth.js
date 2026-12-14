import express from 'express';
import {
  requestOTP,
  verifyOTP,
  setPassword,
  login,
  logout,
  logoutAll,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/register', requestOTP); // Request OTP for new user
router.post('/verify-otp', verifyOTP); // Verify OTP
router.post('/set-password', setPassword); // Set password after OTP verification
router.post('/login', login); // Login with email & password
router.post('/forgot-password', forgotPassword); // Email a password reset code
router.post('/reset-password', resetPassword); // Reset password with the code
router.post('/logout', logout); // Clear the session cookie (works even if the session has expired)

// Protected routes
router.get('/me', protect, getMe); // Get current user
router.post('/logout-all', protect, logoutAll); // Sign out on every device
router.put('/profile', protect, updateProfile); // Update profile
router.put('/change-password', protect, changePassword); // Change password

export default router;