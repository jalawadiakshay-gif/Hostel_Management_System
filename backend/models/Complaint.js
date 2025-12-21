import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    complaintId: {
      type: String,
      unique: true,
      // We will generate this manually before saving or use a default function
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Plumbing', 'Electrical', 'Carpentry', 'Cleaning', 'Other'],
      default: 'Other',
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
    },
    block: {
      type: String,
      required: [true, 'Block is required'],
      trim: true,
    },
    hostelName: {
      type: String,
      required: [true, 'Hostel Name is required'],
      enum: ['Sahyadri', 'Nrupatunga', 'Shambhavi', 'Shalamala', 'Saraswati'],
    },
    imageUrl: {
      type: String,
      default: null, // Optional photo attachment
    },
    imagePublicId: {
      type: String,
      default: null, // Cloudinary public ID for deletion
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      default: 'Pending',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null,
    },
    feedback: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
        default: null,
      },
      comment: {
        type: String,
        trim: true,
        maxlength: [500, 'Feedback cannot exceed 500 characters'],
        default: null,
      },
      submittedAt: {
        type: Date,
        default: null,
      },
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  }
);

// Index for faster queries
complaintSchema.index({ student: 1, status: 1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ createdAt: -1 });

// Virtual for complaint age (how many days old)
complaintSchema.virtual('ageInDays').get(function () {
  const now = new Date();
  const created = this.createdAt;
  const diffTime = Math.abs(now - created);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

// Method to mark complaint as resolved
complaintSchema.methods.markAsResolved = function () {
  this.status = 'Resolved';
  this.resolvedAt = new Date();
};

// Static method to get complaints by status
complaintSchema.statics.getByStatus = function (status) {
  return this.find({ status }).populate('student', 'name email roomNumber block');
};

// Static method to get stats
complaintSchema.statics.getStats = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  const result = {
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
  };

  stats.forEach((stat) => {
    result.total += stat.count;
    if (stat._id === 'Pending') result.pending = stat.count;
    if (stat._id === 'In Progress') result.inProgress = stat.count;
    if (stat._id === 'Resolved') result.resolved = stat.count;
  });

  return result;
};

// Static method to get category-wise stats
complaintSchema.statics.getCategoryStats = async function () {
  return await this.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
      },
    },
    {
      $sort: { count: -1 },
    },
  ]);
};

const Complaint = mongoose.model('Complaint', complaintSchema);

export default Complaint;