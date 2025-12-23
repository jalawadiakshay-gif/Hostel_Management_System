import Complaint from '../models/Complaint.js';
import Category from '../models/Category.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';
import { deleteLocalFile } from '../middleware/upload.js';
import { sendStatusUpdateEmail } from '../config/email.js';

// @desc    Create new complaint
// @route   POST /api/complaints
// @access  Private (Student)
export const createComplaint = async (req, res) => {
  try {
    const { title, description, category, roomNumber, block, priority } = req.body;

    // Validate required fields
    if (!title || !description || !category || !roomNumber || !block || !req.body.hostelName) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
      });
    }

    let imageUrl = null;
    let imagePublicId = null;

    // Handle image upload if file exists
    if (req.file) {
      const uploadResult = await uploadToCloudinary(req.file.path);

      if (uploadResult.success) {
        imageUrl = uploadResult.url;
        imagePublicId = uploadResult.publicId;
      }

      // Delete local file after upload
      deleteLocalFile(req.file.path);
    }

    // Generate unique Complaint ID (e.g., CMP-738291)
    const complaintId = `CMP-${Math.floor(100000 + Math.random() * 900000)}`;

    // Create complaint
    const complaint = await Complaint.create({
      student: req.user.id,
      complaintId,
      title,
      description,
      category,
      roomNumber,
      block,
      hostelName: req.body.hostelName,
      imageUrl,
      imagePublicId,
      priority: priority || 'Medium',
    });

    // Increment category count
    await Category.incrementCount(category);

    // Populate student details
    await complaint.populate('student', 'name email roomNumber block');

    res.status(201).json({
      success: true,
      message: 'Complaint registered successfully',
      complaint,
    });
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get all complaints (for students: their own, for admin: all)
// @route   GET /api/complaints
// @access  Private
export const getComplaints = async (req, res) => {
  try {
    const { status, category, hostel, search } = req.query;

    let query = {};

    // Students can only see their own complaints
    if (req.user.role === 'student') {
      query.student = req.user.id;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Filter by hostel
    if (hostel) {
      query.hostelName = hostel;
    }

    // Search functionality
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { complaintId: searchRegex },
        { title: searchRegex },
        { description: searchRegex }
      ];
    }

    const complaints = await Complaint.find(query)
      .populate('student', 'name email roomNumber block phoneNumber')
      .populate('assignedTo', 'name role phone shift')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get single complaint
// @route   GET /api/complaints/:id
// @access  Private
export const getComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('student', 'name email roomNumber block phoneNumber')
      .populate('assignedTo', 'name role phone shift');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    // Students can only view their own complaints
    if (req.user.role === 'student' && complaint.student._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this complaint',
      });
    }

    res.status(200).json({
      success: true,
      complaint,
    });
  } catch (error) {
    console.error('Get complaint error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Update complaint status (Admin only)
// @route   PUT /api/complaints/:id/status
// @access  Private (Admin)
export const updateComplaintStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !['Pending', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid status',
      });
    }

    const complaint = await Complaint.findById(req.params.id).populate('student', 'name email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    complaint.status = status;

    if (status === 'Resolved') {
      complaint.resolvedAt = new Date();
    }

    await complaint.save();

    // Send email notification to student
    await sendStatusUpdateEmail(
      complaint.student.email,
      complaint.title,
      status,
      complaint.student.name,
      complaint.complaintId // Pass complaintId
    );

    res.status(200).json({
      success: true,
      message: `Complaint status updated to ${status}`,
      complaint,
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Assign complaint to staff (Admin only)
// @route   PUT /api/complaints/:id/assign
// @access  Private (Admin)
export const assignComplaint = async (req, res) => {
  try {
    const { staffId } = req.body;

    if (!staffId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide staff ID',
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    complaint.assignedTo = staffId;
    complaint.status = 'In Progress';
    await complaint.save();

    await complaint.populate('assignedTo', 'name role phone shift');

    res.status(200).json({
      success: true,
      message: 'Complaint assigned successfully',
      complaint,
    });
  } catch (error) {
    console.error('Assign complaint error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Delete complaint (Admin only)
// @route   DELETE /api/complaints/:id
// @access  Private (Admin)
export const deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    // Delete image from Cloudinary if exists
    if (complaint.imagePublicId) {
      await deleteFromCloudinary(complaint.imagePublicId);
    }

    // Decrement category count
    await Category.decrementCount(complaint.category);

    await complaint.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Complaint deleted successfully',
    });
  } catch (error) {
    console.error('Delete complaint error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Submit feedback for resolved complaint
// @route   PUT /api/complaints/:id/feedback
// @access  Private (Student)
export const submitFeedback = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a rating between 1 and 5',
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    // Check if complaint belongs to the student
    if (complaint.student.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to provide feedback for this complaint',
      });
    }

    if (complaint.status !== 'Resolved') {
      return res.status(400).json({
        success: false,
        message: 'Can only provide feedback for resolved complaints',
      });
    }

    complaint.feedback = {
      rating,
      comment: comment || '',
      submittedAt: new Date(),
    };

    await complaint.save();

    res.status(200).json({
      success: true,
      message: 'Feedback submitted successfully',
      complaint,
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get complaint statistics
// @route   GET /api/complaints/stats
// @access  Private
export const getComplaintStats = async (req, res) => {
  try {
    let query = {};

    // Students can only see their own stats
    if (req.user.role === 'student') {
      query.student = req.user.id;
    }

    const stats = await Complaint.aggregate([
      { $match: query },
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

    res.status(200).json({
      success: true,
      stats: result,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};