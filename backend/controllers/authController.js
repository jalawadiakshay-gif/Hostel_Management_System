import User from '../models/User.js';
import { sendOTPEmail } from '../config/email.js';
import { sendTokenResponse } from '../middleware/auth.js';

// @desc    Register/Request OTP for new user
// @route   POST /api/auth/register
// @access  Public
export const requestOTP = async (req, res) => {
  try {
    const { email, name, roomNumber, block, phoneNumber } = req.body;

    // Validate required fields
    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and name',
      });
    }

    // Check if email is valid KLE email
    if (!email.endsWith('@kletech.ac.in')) {
      return res.status(400).json({
        success: false,
        message: 'Please use a valid KLE Tech email address',
      });
    }

    // Determine role based on email
    const role = User.isAdminEmail(email) ? 'admin' : 'student';

    // Check if user already exists
    let user = await User.findOne({ email }).select('+otp +otpExpiry');

    if (user && user.isVerified && user.isPasswordSet) {
      return res.status(400).json({
        success: false,
        message: 'User already registered. Please login.',
      });
    }

    // For students, require room and block
    if (role === 'student' && (!roomNumber || !block || !req.body.hostelName)) {
      return res.status(400).json({
        success: false,
        message: 'Hostel Name, Room number and block are required for students',
      });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    if (user) {
      // Update existing user
      user.otp = otp;
      user.otpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
      user.name = name;
      if (role === 'student') {
        user.roomNumber = roomNumber;
        user.block = block;
        user.hostelName = req.body.hostelName;
        user.phoneNumber = phoneNumber;
      }
      await user.save();
    } else {
      // Create new user
      user = await User.create({
        email,
        name,
        role,
        roomNumber: role === 'student' ? roomNumber : undefined,
        block: role === 'student' ? block : undefined,
        hostelName: role === 'student' ? req.body.hostelName : undefined,
        phoneNumber,
        password: 'temp123', // Temporary password, will be set later
        otp,
        otpExpiry: Date.now() + 10 * 60 * 1000,
      });
    }

    // Send OTP email
    const emailResult = await sendOTPEmail(email, otp, name);

    if (!emailResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Error sending OTP email. Please try again.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify within 10 minutes.',
      userId: user._id,
    });
  } catch (error) {
    console.error('Request OTP error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and OTP',
      });
    }

    // Find user with OTP
    const user = await User.findOne({ email }).select('+otp +otpExpiry');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Verify OTP
    if (!user.verifyOTP(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP',
      });
    }

    // Mark as verified
    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully. Please set your password.',
      userId: user._id,
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Set password after OTP verification
// @route   POST /api/auth/set-password
// @access  Public
export const setPassword = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (!user.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Please verify your email first',
      });
    }

    // Set new password
    user.password = password;
    user.isPasswordSet = true;
    await user.save();

    // Send token response
    sendTokenResponse(user, 200, res, 'Password set successfully. You can now login.');
  } catch (error) {
    console.error('Set password error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find user (include password for comparison)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    if (!user.isVerified) {
      return res.status(401).json({
        success: false,
        message: 'Please verify your email first',
      });
    }

    if (!user.isPasswordSet) {
      return res.status(401).json({
        success: false,
        message: 'Please set your password first',
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Send token response
    sendTokenResponse(user, 200, res, 'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  try {
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const { name, phoneNumber, roomNumber, block } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Update fields
    if (name) user.name = name;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (user.role === 'student') {
      if (roomNumber) user.roomNumber = roomNumber;
      if (block) user.block = block;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};