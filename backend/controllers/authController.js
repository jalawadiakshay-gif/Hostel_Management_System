import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendOTPEmail } from '../config/email.js';
import { sendTokenResponse } from '../middleware/auth.js';
import { sendError, fail } from '../utils/http.js';
import {
  HOSTELS,
  isAllowedEmail,
  LOGIN_LOCK_MS,
  PHONE_REGEX,
  normalizeEmail,
} from '../utils/constants.js';

const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

const isValidPassword = (password) => typeof password === 'string'
  && password.length >= MIN_PASSWORD_LENGTH
  && password.length <= MAX_PASSWORD_LENGTH;
const passwordRule = `Password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters`;

const minutes = (ms) => Math.max(1, Math.ceil(ms / 60000));

// 429 with a Retry-After header (seconds).
const tooManyRequests = (res, retryAfterMs, message) => {
  res.set('Retry-After', String(Math.max(1, Math.ceil(retryAfterMs / 1000))));
  return fail(res, 429, message);
};

const lockedMessage = (ms) => `Too many failed attempts. Try again in ${minutes(ms)} minutes, or reset your password.`;

const otpWaitMessage = (ms) => (ms <= 60000
  ? `Please wait ${Math.ceil(ms / 1000)} seconds before requesting another code.`
  : `Too many codes requested. Please try again in ${minutes(ms)} minutes.`);

const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
});

// @desc    Request a verification OTP (account must already be on the hostel list)
// @route   POST /api/auth/register
// @access  Public
export const requestOTP = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) return fail(res, 400, 'Please provide email');
    if (!isAllowedEmail(email)) return fail(res, 400, 'Please use a valid KLE Tech email address');

    const user = await User.findByEmail(email);

    // Registration is limited to residents an administrator has added.
    if (!user) {
      return fail(res, 403, 'Your email is not found in the hostel list. Please contact the administrator.');
    }

    if (user.isVerified && user.isPasswordSet) {
      return fail(res, 400, 'User already verified and password set. Please login.');
    }

    const issued = await User.issueOTPWithinLimits(user.id, 'verify');
    if (issued.retryAfterMs > 0) return tooManyRequests(res, issued.retryAfterMs, otpWaitMessage(issued.retryAfterMs));
    if (!issued.otp) {
      return fail(res, 403, 'Your email is not found in the hostel list. Please contact the administrator.');
    }

    const emailResult = await sendOTPEmail(email, issued.otp, user.name || 'Student', 'verify');

    if (!emailResult.success) {
      return fail(res, 500, 'Error sending OTP email. Please try again.');
    }

    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify within 10 minutes.',
      userId: user.id,
    });
  } catch (error) {
    return sendError(res, error, 'Request OTP');
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
export const verifyOTP = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { otp } = req.body;

    if (!email || !otp) return fail(res, 400, 'Please provide email and OTP');

    const user = await User.findByEmail(email);
    if (!user) return fail(res, 404, 'User not found');

    const result = await User.checkOTP(user, otp, 'verify');
    if (!result.ok) return fail(res, 400, result.reason);

    await User.update(user.id, { isVerified: true });

    const setupToken = jwt.sign(
      { id: user.id, purpose: 'password-setup' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' },
    );

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully. Please set your password.',
      userId: user.id,
      setupToken,
    });
  } catch (error) {
    return sendError(res, error, 'Verify OTP');
  }
};

// @desc    Set password after OTP verification
// @route   POST /api/auth/set-password
// @access  Public (requires the setup token from verify-otp)
export const setPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password, setupToken } = req.body;

    if (!email || !password || !setupToken) {
      return fail(res, 400, 'Email verification has expired. Please verify your email again.');
    }
    if (!isValidPassword(password)) return fail(res, 400, passwordRule);

    let decodedToken;
    try {
      decodedToken = jwt.verify(setupToken, process.env.JWT_SECRET);
    } catch {
      return fail(res, 401, 'Email verification has expired. Please verify your email again.');
    }

    if (decodedToken.purpose !== 'password-setup') {
      return fail(res, 401, 'Invalid password setup token. Please verify your email again.');
    }

    const user = await User.findById(decodedToken.id);

    if (!user || user.email !== email) {
      return fail(res, 404, 'Verified account does not match this email address.');
    }
    if (!user.isVerified) return fail(res, 400, 'Please verify your email first');
    if (user.isPasswordSet) {
      return fail(res, 400, 'Password is already set. Please log in or use "Forgot password".');
    }

    const updated = await User.update(user.id, { password, isPasswordSet: true });
    return sendTokenResponse(updated, 200, res, 'Password set successfully. You can now login.');
  } catch (error) {
    return sendError(res, error, 'Set password');
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (!email || !password) return fail(res, 400, 'Please provide email and password');

    const user = await User.findByEmail(email);

    if (!user) return fail(res, 401, 'Invalid credentials');
    if (!user.isVerified) return fail(res, 401, 'Please verify your email first');
    if (!user.isPasswordSet) return fail(res, 401, 'Please set your password first');

    // The attempt is counted before the password is checked, so a burst of
    // parallel guesses cannot get past the lockout.
    const attempt = await User.beginLoginAttempt(user.id);
    if (attempt.lockedMs > 0) return tooManyRequests(res, attempt.lockedMs, lockedMessage(attempt.lockedMs));

    const isMatch = await User.comparePassword(user, password);
    if (!isMatch) {
      if (attempt.locksNow) return tooManyRequests(res, LOGIN_LOCK_MS, lockedMessage(LOGIN_LOCK_MS));
      return fail(res, 401, 'Invalid credentials');
    }

    await User.clearLoginFailures(user.id);
    return sendTokenResponse(user, 200, res, 'Login successful');
  } catch (error) {
    return sendError(res, error, 'Login');
  }
};

// @desc    Send a password reset code to a registered account
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!isAllowedEmail(email)) return fail(res, 400, 'Please use a valid KLE Tech email address');

    const user = await User.findByEmail(email);

    // Only accounts that finished registration can reset a password.
    if (!user || !user.isPasswordSet) {
      return fail(res, 404, 'No registered account uses this email. New residents should register first.');
    }

    const issued = await User.issueOTPWithinLimits(user.id, 'reset');
    if (issued.retryAfterMs > 0) return tooManyRequests(res, issued.retryAfterMs, otpWaitMessage(issued.retryAfterMs));
    if (!issued.otp) {
      return fail(res, 404, 'No registered account uses this email. New residents should register first.');
    }

    const emailResult = await sendOTPEmail(email, issued.otp, user.name || 'User', 'reset');
    if (!emailResult.success) return fail(res, 500, 'Error sending reset code. Please try again.');

    return res.status(200).json({
      success: true,
      message: 'A password reset code has been sent to your email.',
    });
  } catch (error) {
    return sendError(res, error, 'Forgot password');
  }
};

// @desc    Reset password with the emailed code
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { otp, password } = req.body;

    if (!email || !otp || !password) return fail(res, 400, 'Please provide email, code, and new password');
    if (!isValidPassword(password)) return fail(res, 400, passwordRule);

    const user = await User.findByEmail(email);
    if (!user) return fail(res, 400, 'Invalid or expired code');

    const result = await User.checkOTP(user, otp, 'reset');
    if (!result.ok) return fail(res, 400, result.reason);

    // A reset also unlocks the account and signs out every existing session.
    await User.update(user.id, {
      password,
      isVerified: true,
      isPasswordSet: true,
      failedLogins: 0,
      lockedUntil: null,
      tokenVersion: (user.tokenVersion || 0) + 1,
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully. Please log in with your new password.',
    });
  } catch (error) {
    return sendError(res, error, 'Reset password');
  }
};

// @desc    Change password for the logged-in user
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) return fail(res, 400, 'Please provide current and new password');
    if (!isValidPassword(newPassword)) {
      return fail(res, 400, `New password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters`);
    }
    if (currentPassword === newPassword) {
      return fail(res, 400, 'New password must be different from the current password');
    }

    const user = await User.findById(req.user.id);
    if (!user) return fail(res, 404, 'User not found');

    const isMatch = await User.comparePassword(user, currentPassword);
    if (!isMatch) return fail(res, 401, 'Current password is incorrect');

    // Other devices are signed out; this one gets a fresh session token.
    const updated = await User.update(user.id, {
      password: newPassword,
      tokenVersion: (user.tokenVersion || 0) + 1,
    });

    return sendTokenResponse(updated, 200, res, 'Password changed. Other devices have been signed out.');
  } catch (error) {
    return sendError(res, error, 'Change password');
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => res.status(200).json({ success: true, user: req.user });

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  res.clearCookie('token', sessionCookieOptions());
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
};

// @desc    Sign out on every device (ends all sessions, including this one)
// @route   POST /api/auth/logout-all
// @access  Private
export const logoutAll = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return fail(res, 404, 'User not found');
    await User.bumpTokenVersion(user);
    res.clearCookie('token', sessionCookieOptions());
    return res.status(200).json({ success: true, message: 'Signed out on all devices' });
  } catch (error) {
    return sendError(res, error, 'Logout all');
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const { name, phoneNumber, roomNumber, block, hostelName } = req.body;
    const changes = {};

    if (name !== undefined) {
      if (String(name).trim().length < 2 || String(name).trim().length > 100) {
        return fail(res, 400, 'Name must be 2 to 100 characters');
      }
      changes.name = String(name).trim();
    }

    if (phoneNumber !== undefined && phoneNumber !== '') {
      if (!PHONE_REGEX.test(String(phoneNumber).replace(/\D/g, ''))) {
        return fail(res, 400, 'Please enter a valid 10-digit phone number');
      }
      changes.phoneNumber = String(phoneNumber).trim();
    }

    if (req.user.role === 'student') {
      if (roomNumber) changes.roomNumber = String(roomNumber).trim();
      if (block) changes.block = String(block).trim();
      if (hostelName) {
        if (!HOSTELS.includes(hostelName)) return fail(res, 400, 'Please select a valid hostel');
        changes.hostelName = hostelName;
      }
    }

    const user = await User.update(req.user.id, changes);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: User.toPublic(user),
    });
  } catch (error) {
    return sendError(res, error, 'Update profile');
  }
};
