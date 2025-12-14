import Complaint from '../models/Complaint.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Staff from '../models/Staff.js';

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
export const getDashboardStats = async (req, res) => {
  try {
    // Get complaint stats
    const complaintStats = await Complaint.getStats();

    // Get category-wise stats
    const categoryStats = await Complaint.getCategoryStats();

    // Get total students
    const totalStudents = await User.countDocuments({ role: 'student' });

    // Get total staff
    const totalStaff = await Staff.countDocuments();
    const availableStaff = await Staff.countDocuments({ isAvailable: true });

    // Get recent complaints (last 5)
    const recentComplaints = await Complaint.find()
      .populate('student', 'name email roomNumber block')
      .sort({ createdAt: -1 })
      .limit(5);

    // Get complaints with feedback
    const feedbackCount = await Complaint.countDocuments({
      'feedback.rating': { $exists: true },
    });

    // Average feedback rating
    const feedbackStats = await Complaint.aggregate([
      { $match: { 'feedback.rating': { $exists: true } } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$feedback.rating' },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      stats: {
        complaints: complaintStats,
        categories: categoryStats,
        students: totalStudents,
        staff: {
          total: totalStaff,
          available: availableStaff,
        },
        feedback: {
          count: feedbackCount,
          averageRating: feedbackStats.length > 0 ? feedbackStats[0].averageRating : 0,
        },
        recentComplaints,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get all categories with complaint counts
// @route   GET /api/admin/categories
// @access  Private (Admin)
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.getAllWithCounts();

    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get all feedback/comments
// @route   GET /api/admin/feedback
// @access  Private (Admin)
export const getAllFeedback = async (req, res) => {
  try {
    const complaints = await Complaint.find({
      'feedback.rating': { $exists: true },
    })
      .populate('student', 'name email roomNumber block')
      .populate('assignedTo', 'name role')
      .sort({ 'feedback.submittedAt': -1 });

    const feedbackList = complaints.map((complaint) => ({
      complaintId: complaint._id,
      title: complaint.title,
      category: complaint.category,
      student: complaint.student,
      assignedTo: complaint.assignedTo,
      feedback: complaint.feedback,
      resolvedAt: complaint.resolvedAt,
    }));

    res.status(200).json({
      success: true,
      count: feedbackList.length,
      feedback: feedbackList,
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Initialize default categories
// @route   POST /api/admin/categories/initialize
// @access  Private (Admin) - Use once to populate data
export const initializeCategories = async (req, res) => {
  try {
    await Category.initializeCategories();

    const categories = await Category.find();

    res.status(200).json({
      success: true,
      message: 'Categories initialized successfully',
      categories,
    });
  } catch (error) {
    console.error('Initialize categories error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get all students
// @route   GET /api/admin/students
// @access  Private (Admin)
export const getAllStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' })
      .select('-password -otp -otpExpiry')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get complaints analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin)
export const getAnalytics = async (req, res) => {
  try {
    // Get complaints by status over time (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const complaintsTrend = await Complaint.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.date': 1 },
      },
    ]);

    // Get average resolution time
    const resolvedComplaints = await Complaint.find({
      status: 'Resolved',
      resolvedAt: { $exists: true },
    });

    let totalResolutionTime = 0;
    resolvedComplaints.forEach((complaint) => {
      const resolutionTime = complaint.resolvedAt - complaint.createdAt;
      totalResolutionTime += resolutionTime;
    });

    const averageResolutionTime =
      resolvedComplaints.length > 0
        ? totalResolutionTime / resolvedComplaints.length / (1000 * 60 * 60 * 24) // Convert to days
        : 0;

    // Get complaints by priority
    const priorityStats = await Complaint.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      analytics: {
        trend: complaintsTrend,
        averageResolutionDays: Math.round(averageResolutionTime * 10) / 10,
        priority: priorityStats,
      },
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};