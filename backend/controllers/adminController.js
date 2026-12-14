import Complaint from '../models/Complaint.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Staff from '../models/Staff.js';
import { sendError, fail } from '../utils/http.js';
import { toMillis, byNewest } from '../utils/firestore.js';
import { HOSTELS, PHONE_REGEX } from '../utils/constants.js';

const DAY_MS = 1000 * 60 * 60 * 24;
const MAX_BULK_STUDENTS = 500;

const averageResolutionDays = (complaints) => {
  const resolved = complaints.filter((c) => c.status === 'Resolved' && c.resolvedAt && c.createdAt);
  if (resolved.length === 0) return 0;
  const total = resolved.reduce((sum, c) => sum + (toMillis(c.resolvedAt) - toMillis(c.createdAt)), 0);
  return Math.round((total / resolved.length / DAY_MS) * 10) / 10;
};

const feedbackSummary = (complaints) => {
  const rated = complaints.filter(Complaint.hasFeedback);
  const average = rated.length ? rated.reduce((sum, c) => sum + c.feedback.rating, 0) / rated.length : 0;
  return { count: rated.length, averageRating: average };
};

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
export const getDashboardStats = async (req, res) => {
  try {
    const [complaints, totalStudents, totalStaff, availableStaff] = await Promise.all([
      Complaint.list(),
      User.countByRole('student'),
      Staff.count(),
      Staff.count({ isAvailable: true }),
    ]);

    const hostelCounts = HOSTELS.map((hostel) => ({
      _id: hostel,
      count: complaints.filter((c) => c.hostelName === hostel).length,
    }));

    return res.status(200).json({
      success: true,
      stats: {
        complaints: Complaint.statusCounts(complaints),
        categories: Complaint.categoryCounts(complaints),
        hostels: hostelCounts,
        students: totalStudents,
        staff: { total: totalStaff, available: availableStaff },
        feedback: feedbackSummary(complaints),
        averageResolutionDays: averageResolutionDays(complaints),
        highPriorityOpen: complaints.filter((c) => c.priority === 'High' && c.status !== 'Resolved').length,
        recentComplaints: await Complaint.populate(complaints.slice(0, 5)),
      },
    });
  } catch (error) {
    return sendError(res, error, 'Get dashboard stats');
  }
};

// @desc    Get all categories with complaint counts
// @route   GET /api/admin/categories
// @access  Private (Admin)
export const getCategories = async (req, res) => {
  try {
    const counts = Object.fromEntries(
      Complaint.categoryCounts(await Complaint.list()).map((entry) => [entry._id, entry.count]),
    );
    const categories = await Category.getAllWithCounts(counts);
    return res.status(200).json({ success: true, count: categories.length, categories });
  } catch (error) {
    return sendError(res, error, 'Get categories');
  }
};

// @desc    Initialize default categories
// @route   POST /api/admin/categories/initialize
// @access  Private (Admin)
export const initializeCategories = async (req, res) => {
  try {
    const created = await Category.initializeCategories();
    const counts = Object.fromEntries(
      Complaint.categoryCounts(await Complaint.list()).map((entry) => [entry._id, entry.count]),
    );
    const categories = await Category.getAllWithCounts(counts);
    return res.status(200).json({
      success: true,
      message: created > 0 ? 'Categories initialized successfully' : 'Categories were already initialized',
      categories,
    });
  } catch (error) {
    return sendError(res, error, 'Initialize categories');
  }
};

// @desc    Get all feedback
// @route   GET /api/admin/feedback
// @access  Private (Admin)
export const getAllFeedback = async (req, res) => {
  try {
    const rated = (await Complaint.list())
      .filter(Complaint.hasFeedback)
      .sort((a, b) => toMillis(b.feedback.submittedAt) - toMillis(a.feedback.submittedAt));
    const populated = await Complaint.populate(rated);

    const feedback = populated.map((complaint) => ({
      complaintId: complaint.id,
      complaintCode: complaint.complaintId,
      title: complaint.title,
      category: complaint.category,
      student: complaint.student,
      assignedTo: complaint.assignedTo,
      feedback: complaint.feedback,
      resolvedAt: complaint.resolvedAt,
    }));

    return res.status(200).json({ success: true, count: feedback.length, feedback });
  } catch (error) {
    return sendError(res, error, 'Get feedback');
  }
};

// @desc    Get all students, with complaint counts
// @route   GET /api/admin/students
// @access  Private (Admin)
export const getAllStudents = async (req, res) => {
  try {
    const [students, complaints] = await Promise.all([User.listByRole('student'), Complaint.list()]);
    const counts = {};
    complaints.forEach((c) => { counts[c.studentId] = (counts[c.studentId] || 0) + 1; });

    const result = students.map((student) => ({
      ...User.toPublic(student),
      complaintCount: counts[student.id] || 0,
    }));

    return res.status(200).json({ success: true, count: result.length, students: result });
  } catch (error) {
    return sendError(res, error, 'Get students');
  }
};

const studentInput = (body) => ({
  email: body.email,
  name: body.name,
  roomNumber: body.roomNumber,
  block: body.block,
  hostelName: body.hostelName,
  branch: body.branch,
  phoneNumber: body.phoneNumber,
});

// @desc    Add a resident so they can register with OTP
// @route   POST /api/admin/students
// @access  Private (Admin)
export const addStudent = async (req, res) => {
  try {
    const input = studentInput(req.body);
    if (input.phoneNumber && !PHONE_REGEX.test(String(input.phoneNumber).replace(/\D/g, ''))) {
      return fail(res, 400, 'Please enter a valid 10-digit phone number');
    }
    const student = await User.create({ ...input, role: 'student' });
    return res.status(201).json({
      success: true,
      message: 'Student added. They can now register with their college email.',
      student: User.toPublic(student),
    });
  } catch (error) {
    return sendError(res, error, 'Add student');
  }
};

// @desc    Add many residents at once (e.g. a pasted roster)
// @route   POST /api/admin/students/bulk
// @access  Private (Admin)
export const bulkAddStudents = async (req, res) => {
  try {
    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
      return fail(res, 400, 'Please provide a list of students');
    }
    if (students.length > MAX_BULK_STUDENTS) {
      return fail(res, 400, `You can add at most ${MAX_BULK_STUDENTS} students at a time`);
    }

    const results = [];
    // Sequential creation keeps the per-email uniqueness check reliable.
    for (const [index, entry] of students.entries()) {
      try {
        const student = await User.create({ ...studentInput(entry || {}), role: 'student' });
        results.push({ row: index + 1, email: student.email, success: true });
      } catch (error) {
        if (!error.statusCode || error.statusCode >= 500) throw error;
        results.push({ row: index + 1, email: entry?.email || '', success: false, message: error.message });
      }
    }

    const added = results.filter((r) => r.success).length;
    return res.status(200).json({
      success: true,
      message: `${added} of ${results.length} students added`,
      added,
      failed: results.length - added,
      results,
    });
  } catch (error) {
    return sendError(res, error, 'Bulk add students');
  }
};

// @desc    Update a student's details
// @route   PUT /api/admin/students/:id
// @access  Private (Admin)
export const updateStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') return fail(res, 404, 'Student not found');

    const { name, roomNumber, block, hostelName, branch, phoneNumber } = req.body;
    const merged = {
      name: name ?? student.name,
      roomNumber: roomNumber ?? student.roomNumber,
      block: block ?? student.block,
      hostelName: User.canonicalHostel(hostelName ?? student.hostelName),
    };
    User.validateStudentFields(merged);
    if (phoneNumber && !PHONE_REGEX.test(String(phoneNumber).replace(/\D/g, ''))) {
      return fail(res, 400, 'Please enter a valid 10-digit phone number');
    }

    const updated = await User.update(student.id, {
      name: String(merged.name).trim(),
      roomNumber: String(merged.roomNumber).trim(),
      block: String(merged.block).trim(),
      hostelName: merged.hostelName,
      branch: branch !== undefined ? String(branch).trim() : undefined,
      phoneNumber: phoneNumber !== undefined ? String(phoneNumber).trim() : undefined,
    });

    return res.status(200).json({ success: true, message: 'Student updated', student: User.toPublic(updated) });
  } catch (error) {
    return sendError(res, error, 'Update student');
  }
};

// @desc    Remove a student from the hostel list (their complaints are kept)
// @route   DELETE /api/admin/students/:id
// @access  Private (Admin)
export const deleteStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') return fail(res, 404, 'Student not found');

    await User.remove(student.id);
    return res.status(200).json({ success: true, message: 'Student removed from the hostel list' });
  } catch (error) {
    return sendError(res, error, 'Delete student');
  }
};

// @desc    Get complaints analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin)
export const getAnalytics = async (req, res) => {
  try {
    const complaints = await Complaint.list();
    const since = Date.now() - 30 * DAY_MS;

    // [{ _id: { date, status }, count }] — same shape as the former aggregation.
    const trendMap = {};
    complaints
      .filter((c) => toMillis(c.createdAt) >= since)
      .forEach((c) => {
        const date = new Date(c.createdAt).toISOString().slice(0, 10);
        const key = `${date}|${c.status}`;
        trendMap[key] = (trendMap[key] || 0) + 1;
      });
    const trend = Object.entries(trendMap)
      .map(([key, count]) => {
        const [date, status] = key.split('|');
        return { _id: { date, status }, count };
      })
      .sort((a, b) => a._id.date.localeCompare(b._id.date));

    const priorityCounts = {};
    complaints.forEach((c) => { priorityCounts[c.priority] = (priorityCounts[c.priority] || 0) + 1; });

    return res.status(200).json({
      success: true,
      analytics: {
        trend,
        averageResolutionDays: averageResolutionDays(complaints),
        priority: Object.entries(priorityCounts).map(([name, count]) => ({ _id: name, count })),
        oldestOpen: complaints
          .filter((c) => c.status !== 'Resolved')
          .sort(byNewest())
          .reverse()
          .slice(0, 5)
          .map(({ id, complaintId, title, createdAt, status }) => ({ id, complaintId, title, createdAt, status })),
      },
    });
  } catch (error) {
    return sendError(res, error, 'Get analytics');
  }
};
