import Complaint from '../models/Complaint.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Staff from '../models/Staff.js';
import { sendError, fail } from '../utils/http.js';
import { toMillis } from '../utils/firestore.js';
import { DAY_MS, PHONE_REGEX } from '../utils/constants.js';

const MAX_BULK_STUDENTS = 500;
const TREND_DAYS = 30;
// Days are counted in the hostel's time zone, not the server's (UTC on Vercel).
const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

const dayKey = (date) => new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date(date));

// Complaints raised and resolved per day over the last `days` days, oldest first.
const dailyTrend = (raised, resolved, days, now = Date.now()) => {
  const trend = Array.from({ length: days }, (_, index) => ({
    date: dayKey(now - (days - 1 - index) * DAY_MS),
    raised: 0,
    resolved: 0,
  }));
  const byDate = new Map(trend.map((day) => [day.date, day]));
  raised.forEach((c) => { const day = byDate.get(dayKey(c.createdAt)); if (day) day.raised += 1; });
  resolved.forEach((c) => { const day = byDate.get(dayKey(c.resolvedAt)); if (day) day.resolved += 1; });
  return trend;
};

// Complaints raised and resolved in the last TREND_DAYS days. Each query reads
// only that window, so the cost does not grow with the age of the system.
const recentActivity = async (now = Date.now()) => {
  const since = new Date(now - TREND_DAYS * DAY_MS);
  const [raised, resolved] = await Promise.all([
    Complaint.listSince('createdAt', since),
    Complaint.listSince('resolvedAt', since),
  ]);
  const resolvedNow = resolved.filter((c) => c.status === 'Resolved');
  return {
    raised,
    resolved: resolvedNow,
    trend: dailyTrend(raised, resolvedNow, TREND_DAYS, now),
    averageResolutionDays: Complaint.averageResolutionDays(resolvedNow),
  };
};

const mostOverdueFirst = (a, b) => Complaint.dueAtOf(a) - Complaint.dueAtOf(b);

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
// Totals come from aggregation queries (about one read each); only the open
// backlog, the last 30 days and five recent complaints are read in full.
export const getDashboardStats = async (req, res) => {
  try {
    const now = Date.now();
    const [
      complaints, categories, hostels, totalStudents, totalStaff, availableStaff,
      feedback, open, recent, activity,
    ] = await Promise.all([
      Complaint.countByStatus(),
      Complaint.categoryCounts(),
      Complaint.hostelCounts(),
      User.countByRole('student'),
      Staff.count(),
      Staff.count({ isAvailable: true }),
      Complaint.feedbackSummary(),
      Complaint.listOpen(),
      Complaint.listRecent(5),
      recentActivity(now),
    ]);

    const overdue = open.filter((c) => Complaint.isOverdue(c, now)).sort(mostOverdueFirst);
    const [recentComplaints, overdueComplaints] = await Promise.all([
      Complaint.populate(recent),
      Complaint.populate(overdue.slice(0, 5)),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        complaints,
        categories,
        hostels,
        students: totalStudents,
        staff: { total: totalStaff, available: availableStaff },
        feedback,
        averageResolutionDays: activity.averageResolutionDays,
        highPriorityOpen: open.filter((c) => c.priority === 'High').length,
        overdue: overdue.length,
        overdueComplaints,
        recentComplaints,
        trend: activity.trend,
        last30Days: { raised: activity.raised.length, resolved: activity.resolved.length },
      },
    });
  } catch (error) {
    return sendError(res, error, 'Get dashboard stats');
  }
};

// @desc    Get all categories with complaint counts
// @route   GET /api/admin/categories
// @access  Private (Admin)
const countsByCategory = async () => Object.fromEntries(
  (await Complaint.categoryCounts()).map((entry) => [entry._id, entry.count]),
);

export const getCategories = async (req, res) => {
  try {
    const counts = await countsByCategory();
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
    const counts = await countsByCategory();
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

// @desc    Get feedback (the 500 most recent ratings)
// @route   GET /api/admin/feedback
// @access  Private (Admin)
export const getAllFeedback = async (req, res) => {
  try {
    const rated = (await Complaint.listRated(500))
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

// @desc    Get all students, with their open complaint counts
// @route   GET /api/admin/students
// @access  Private (Admin)
export const getAllStudents = async (req, res) => {
  try {
    const [students, open] = await Promise.all([User.listByRole('student'), Complaint.listOpen()]);
    const counts = {};
    open.forEach((c) => { counts[c.studentId] = (counts[c.studentId] || 0) + 1; });

    const result = students.map((student) => ({
      ...User.toPublic(student),
      openComplaintCount: counts[student.id] || 0,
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
    const now = Date.now();
    const [activity, priority, open] = await Promise.all([
      recentActivity(now),
      Complaint.priorityCounts(),
      Complaint.listOpen(),
    ]);

    return res.status(200).json({
      success: true,
      analytics: {
        trend: activity.trend,
        averageResolutionDays: activity.averageResolutionDays,
        priority,
        overdue: open.filter((c) => Complaint.isOverdue(c, now)).length,
        oldestOpen: open
          .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt))
          .slice(0, 5)
          .map(({ id, complaintId, title, createdAt, status }) => ({ id, complaintId, title, createdAt, status })),
      },
    });
  } catch (error) {
    return sendError(res, error, 'Get analytics');
  }
};
