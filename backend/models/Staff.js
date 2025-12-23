import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Staff name is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Staff role is required'],
      enum: ['Manager', 'Attendee'],
      default: 'Attendee',
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[+]?[\d\s-()]+$/, 'Please enter a valid phone number'],
    },
    shift: {
      type: String,
      required: [true, 'Shift timing is required'],
      trim: true,
      // Example: "09:00 AM - 05:00 PM"
    },
    startTime: {
      type: String, // Format: "HH:mm" (24-hour)
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: String, // Format: "HH:mm" (24-hour)
      required: [true, 'End time is required'],
    },
    hostels: {
      type: [String],
      required: [true, 'At least one hostel must be assigned'],
      default: ['Nrupatunga Hostel'],
      // enum: ['Sahyadri', 'Nrupatunga', 'Shambhavi', 'Shalamala', 'Saraswati'], // validation handled in controller
    },
    isAvailable: {
      type: Boolean,
      default: true, // false means on holiday/week off
    },
    specialization: {
      type: String,
      enum: ['General', 'Plumbing', 'Electrical', 'Carpentry', 'Cleaning'],
      default: 'General',
    },
    assignedComplaints: {
      type: Number,
      default: 0, // Track workload
    },
    notes: {
      type: String,
      trim: true,
      default: '', // Example: "Week off", "On leave till 15th Dec"
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
staffSchema.index({ isAvailable: 1, role: 1 });

// Virtual for staff status display
staffSchema.virtual('statusDisplay').get(function () {
  if (!this.isAvailable) {
    return this.notes || 'Not Available';
  }
  return `Available (${this.shift})`;
});

// Method to toggle availability
staffSchema.methods.toggleAvailability = function (reason = '') {
  this.isAvailable = !this.isAvailable;
  if (!this.isAvailable) {
    this.notes = reason;
  } else {
    this.notes = '';
  }
};

// Static method to get available staff
staffSchema.statics.getAvailable = function () {
  return this.find({ isAvailable: true }).sort({ role: 1, name: 1 });
};

// Static method to get staff by role
staffSchema.statics.getByRole = function (role) {
  return this.find({ role }).sort({ name: 1 });
};

// Static method to get managers
staffSchema.statics.getManagers = function () {
  return this.find({ role: 'Manager', isAvailable: true }).sort({ name: 1 });
};

// Static method to get attendees
staffSchema.statics.getAttendees = function () {
  return this.find({ role: 'Attendee', isAvailable: true }).sort({ name: 1 });
};

const Staff = mongoose.model('Staff', staffSchema);

export default Staff;