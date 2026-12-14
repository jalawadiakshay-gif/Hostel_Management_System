import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// How long a login lasts. Changing or resetting the password ends it sooner.
const SESSION_DAYS = Number(process.env.SESSION_DAYS) > 0 ? Number(process.env.SESSION_DAYS) : 7;

// Protect routes - verify JWT token
export const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check for token in cookies (alternative)
    if (!token && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route. Please login.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please login again.',
      });
    }

    if (decoded.purpose) {
      return res.status(401).json({
        success: false,
        message: 'Password setup tokens cannot access protected routes.',
      });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Please login again.',
      });
    }

    // A password change or "sign out everywhere" raises tokenVersion, which
    // ends every session issued before it.
    if ((decoded.v || 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({
        success: false,
        message: 'Your session has ended. Please login again.',
      });
    }

    req.user = User.toPublic(user);
    return next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error in authentication',
    });
  }
};

// Authorize specific roles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this route`,
      });
    }

    next();
  };
};

// Check if user is verified
export const checkVerified = (req, res, next) => {
  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your email first',
    });
  }
  next();
};

// Generate JWT token. `v` is the account's token version at login.
export const generateToken = (user) => jwt.sign(
  { id: user.id, v: user.tokenVersion || 0 },
  process.env.JWT_SECRET,
  { expiresIn: `${SESSION_DAYS}d` },
);

// Send token response (cookie + JSON)
export const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = generateToken(user);

  const options = {
    expires: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
    httpOnly: true, // not readable by page scripts
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict',
  };

  res.status(statusCode).cookie('token', token, options).json({
    success: true,
    message,
    token,
    user: User.toPublic(user),
  });
};
