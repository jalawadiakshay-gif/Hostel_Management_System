import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@kletech\.ac\.in$/,
        'Please use a valid KLE Tech email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
    },
    // Student-specific fields
    roomNumber: {
      type: String,
      required: function () {
        return this.role === 'student';
      },
    },
    block: {
      type: String,
      required: function () {
        return this.role === 'student';
      },
    },
    branch: {
      type: String, // Added branch field
      trim: true,
    },
    hostelName: {
      type: String,
      enum: ['Sahyadri', 'Nrupatunga', 'Shambhavi', 'Shalamala', 'Saraswati'],
      required: function () {
        return this.role === 'student';
      },
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    // Email verification
    isVerified: {
      type: Boolean,
      default: false,
    },
    otp: {
      type: String,
      select: false,
    },
    otpExpiry: {
      type: Date,
      select: false,
    },
    // Password setup tracking
    isPasswordSet: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  }
);

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  this.isPasswordSet = true;
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to generate OTP
userSchema.methods.generateOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
  this.otp = otp;
  this.otpExpiry = Date.now() + 10 * 60 * 1000; // OTP valid for 10 minutes
  return otp;
};

// Method to verify OTP
userSchema.methods.verifyOTP = function (candidateOTP) {
  if (!this.otp || !this.otpExpiry) {
    return false;
  }

  if (Date.now() > this.otpExpiry) {
    return false; // OTP expired
  }

  return this.otp === candidateOTP;
};

// Static method to check if email is admin
userSchema.statics.isAdminEmail = function (email) {
  return email === process.env.ADMIN_EMAIL || email.startsWith('admin@');
};

const User = mongoose.model('User', userSchema);

export default User;