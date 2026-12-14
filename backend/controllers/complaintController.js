import Complaint, { EMPTY_FEEDBACK } from '../models/Complaint.js';
import Staff from '../models/Staff.js';
import { uploadImage, deleteImage } from '../config/storage.js';
import { deleteLocalFile } from '../middleware/upload.js';
import { describeLocation, notifyAdmins, notifyStudent } from '../services/notifications.js';
import { staffServesHostel } from '../utils/hostel.js';
import { sendError, fail } from '../utils/http.js';
import {
  CATEGORIES,
  MAX_REOPENS,
  PRIORITIES,
  REOPEN_WINDOW_DAYS,
  RESOLUTION_TARGET_HOURS,
  STATUSES,
} from '../utils/constants.js';

const MAX_NOTE_LENGTH = 500;
const MIN_REOPEN_REASON_LENGTH = 5;

const cleanNote = (note) => (note ? String(note).trim().slice(0, MAX_NOTE_LENGTH) : '');

const historyEntry = (status, note, by) => ({
  status,
  note: cleanNote(note),
  by,
  at: new Date(),
});

// @desc    Create new complaint
// @route   POST /api/complaints
// @access  Private (Student)
export const createComplaint = async (req, res) => {
  let uploaded = null;
  let complaintSaved = false;

  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const { category } = req.body;
    const priority = req.body.priority || 'Medium';

    if (!title || !description || !category) return fail(res, 400, 'Please provide all required fields');
    if (title.length > 200) return fail(res, 400, 'Title cannot exceed 200 characters');
    if (description.length > 1000) return fail(res, 400, 'Description cannot exceed 1000 characters');
    if (!CATEGORIES.includes(category)) return fail(res, 400, 'Please select a valid category');
    if (!PRIORITIES.includes(priority)) return fail(res, 400, 'Please select a valid priority');

    if (!req.user.roomNumber || !req.user.block || !req.user.hostelName) {
      return fail(res, 400, 'Complete your room, block, and hostel details in your profile before raising a complaint.');
    }

    if (req.file) {
      const result = await uploadImage(req.file.path, req.file.mimetype);
      if (!result.success) {
        return fail(
          res,
          result.notConfigured ? 503 : 502,
          result.notConfigured
            ? 'Photo uploads are not configured. Remove the photo or contact the administrator.'
            : 'Photo upload failed. Please try again.',
        );
      }
      uploaded = result;
    }

    const complaint = await Complaint.create({
      studentId: req.user.id,
      studentName: req.user.name,
      title,
      description,
      category,
      priority,
      roomNumber: req.user.roomNumber,
      block: req.user.block,
      hostelName: req.user.hostelName,
      imageUrl: uploaded?.url || null,
      imageRef: uploaded?.ref || null,
      imageProvider: uploaded?.provider || null,
    });
    complaintSaved = true;
    const populated = await Complaint.populate(complaint);

    // High-priority problems reach the hostel office straight away.
    if (priority === 'High') {
      await notifyAdmins({
        subject: `[High priority] ${complaint.complaintId}: ${title}`,
        title: 'New high-priority complaint',
        intro: `${req.user.name} reported a high-priority problem. Target: fix within ${RESOLUTION_TARGET_HOURS.High} hours.`,
        details: [
          ['Complaint', `${complaint.complaintId} - ${title}`],
          ['Category', category],
          ['Location', describeLocation(complaint)],
          ['Description', description],
        ],
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Complaint registered successfully',
      complaint: populated,
    });
  } catch (error) {
    if (uploaded && !complaintSaved) await deleteImage(uploaded);
    return sendError(res, error, 'Create complaint');
  } finally {
    if (req.file?.path) deleteLocalFile(req.file.path);
  }
};

const queryText = (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

// @desc    Get complaints (students: their own, admin: all, a page at a time)
// @route   GET /api/complaints?status=&category=&hostel=&priority=&search=&limit=&cursor=
// @access  Private
// status may also be 'open' (Pending + In Progress) or 'overdue'. When more
// history is available the response includes nextCursor; pass it as cursor.
export const getComplaints = async (req, res) => {
  try {
    const { complaints, nextCursor } = await Complaint.list({
      studentId: req.user.role === 'student' ? req.user.id : undefined,
      status: queryText(req.query.status),
      category: queryText(req.query.category),
      hostel: queryText(req.query.hostel),
      priority: queryText(req.query.priority),
      search: queryText(req.query.search)?.slice(0, 100),
      limit: req.query.limit,
      cursor: queryText(req.query.cursor),
    });

    const populated = await Complaint.populate(complaints);

    return res.status(200).json({
      success: true,
      count: populated.length,
      complaints: populated,
      nextCursor,
    });
  } catch (error) {
    return sendError(res, error, 'Get complaints');
  }
};

// @desc    Get single complaint
// @route   GET /api/complaints/:id
// @access  Private
export const getComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');

    if (req.user.role === 'student' && complaint.studentId !== req.user.id) {
      return fail(res, 403, 'Not authorized to view this complaint');
    }

    return res.status(200).json({ success: true, complaint: await Complaint.populate(complaint) });
  } catch (error) {
    return sendError(res, error, 'Get complaint');
  }
};

// @desc    Update complaint status, with an optional note for the student
// @route   PUT /api/complaints/:id/status
// @access  Private (Admin)
export const updateComplaintStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!STATUSES.includes(status)) return fail(res, 400, 'Please provide a valid status');

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');

    const changes = {
      status,
      history: [...(complaint.history || []), historyEntry(status, note, req.user.name || 'Admin')],
    };

    if (status === 'Resolved') {
      changes.resolvedAt = new Date();
    } else {
      changes.resolvedAt = null;
      changes.feedback = EMPTY_FEEDBACK;
      // Moving a resolved complaint back to work starts a new deadline.
      if (complaint.status === 'Resolved') Object.assign(changes, Complaint.openPeriod(complaint.priority));
    }

    const updated = await Complaint.populate(await Complaint.update(complaint.id, changes));

    // Notify the student; a mail failure must not undo the status change.
    await notifyStudent(updated, status, cleanNote(note));

    return res.status(200).json({
      success: true,
      message: `Complaint status updated to ${status}`,
      complaint: updated,
    });
  } catch (error) {
    return sendError(res, error, 'Update status');
  }
};

// @desc    Assign complaint to staff
// @route   PUT /api/complaints/:id/assign
// @access  Private (Admin)
export const assignComplaint = async (req, res) => {
  try {
    const { staffId } = req.body;
    if (!staffId || typeof staffId !== 'string') return fail(res, 400, 'Please provide a valid staff ID');

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');

    const staff = await Staff.findById(staffId);
    if (!staff) return fail(res, 404, 'Staff member not found');
    if (!staff.isAvailable) return fail(res, 400, 'This staff member is currently unavailable');
    if (!staffServesHostel(staff, complaint.hostelName)) {
      return fail(res, 400, 'This staff member is not assigned to the complaint hostel');
    }

    const assignmentNote = `Assigned to ${staff.name} (${staff.role})`;
    const updated = await Complaint.populate(await Complaint.update(complaint.id, {
      assignedToId: staff.id,
      status: 'In Progress',
      resolvedAt: null,
      feedback: EMPTY_FEEDBACK,
      ...(complaint.status === 'Resolved' ? Complaint.openPeriod(complaint.priority) : {}),
      history: [
        ...(complaint.history || []),
        historyEntry('In Progress', assignmentNote, req.user.name || 'Admin'),
      ],
    }));

    // Tell the student who is coming; a mail failure must not undo the assignment.
    await notifyStudent(updated, 'In Progress', `${assignmentNote}.`);

    return res.status(200).json({
      success: true,
      message: 'Complaint assigned successfully',
      complaint: updated,
    });
  } catch (error) {
    return sendError(res, error, 'Assign complaint');
  }
};

// @desc    Change a complaint's priority (triage); the deadline moves with it
// @route   PUT /api/complaints/:id/priority
// @access  Private (Admin)
export const updateComplaintPriority = async (req, res) => {
  try {
    const { priority } = req.body;
    if (!PRIORITIES.includes(priority)) return fail(res, 400, 'Please select a valid priority');

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');
    if (complaint.priority === priority) return fail(res, 400, `Priority is already ${priority}`);

    const openedAt = complaint.openedAt || complaint.createdAt;
    const updated = await Complaint.update(complaint.id, {
      priority,
      dueAt: new Date(Complaint.dueAtOf({ openedAt, priority })),
      history: [
        ...(complaint.history || []),
        historyEntry(complaint.status, `Priority changed from ${complaint.priority} to ${priority}`, req.user.name || 'Admin'),
      ],
    });

    return res.status(200).json({
      success: true,
      message: `Priority changed to ${priority}`,
      complaint: await Complaint.populate(updated),
    });
  } catch (error) {
    return sendError(res, error, 'Update priority');
  }
};

// @desc    Reopen a resolved complaint when the problem is back
// @route   PUT /api/complaints/:id/reopen
// @access  Private (Student)
export const reopenComplaint = async (req, res) => {
  try {
    const reason = cleanNote(req.body.reason);
    if (reason.length < MIN_REOPEN_REASON_LENGTH) {
      return fail(res, 400, 'Please describe what is still wrong (at least 5 characters)');
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');
    if (complaint.studentId !== req.user.id) return fail(res, 403, 'Not authorized to reopen this complaint');
    if (complaint.status !== 'Resolved') return fail(res, 400, 'Only resolved complaints can be reopened');
    if ((complaint.reopenCount || 0) >= MAX_REOPENS) {
      return fail(res, 400, `This complaint has already been reopened ${MAX_REOPENS} times. Please raise a new complaint.`);
    }
    if (!Complaint.canReopen(complaint)) {
      return fail(res, 400, `Complaints can be reopened within ${REOPEN_WINDOW_DAYS} days of being resolved. Please raise a new complaint.`);
    }

    const updated = await Complaint.populate(await Complaint.update(complaint.id, {
      status: 'Pending',
      resolvedAt: null,
      feedback: EMPTY_FEEDBACK,
      reopenCount: (complaint.reopenCount || 0) + 1,
      ...Complaint.openPeriod(complaint.priority),
      history: [
        ...(complaint.history || []),
        historyEntry('Pending', `Reopened by the student: ${reason}`, req.user.name || 'Student'),
      ],
    }));

    await notifyAdmins({
      subject: `[Reopened] ${updated.complaintId}: ${updated.title}`,
      title: 'Complaint reopened',
      intro: `${req.user.name} says the problem is not fixed.`,
      details: [
        ['Complaint', `${updated.complaintId} - ${updated.title}`],
        ['Location', describeLocation(updated)],
        ['Reason', reason],
        ['Previously assigned to', updated.assignedTo ? `${updated.assignedTo.name} (${updated.assignedTo.role})` : 'Nobody'],
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Complaint reopened. The hostel office has been notified.',
      complaint: updated,
    });
  } catch (error) {
    return sendError(res, error, 'Reopen complaint');
  }
};

// @desc    Delete complaint
// @route   DELETE /api/complaints/:id
// @access  Private (Admin)
export const deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');

    await Complaint.remove(complaint.id);
    await deleteImage({ provider: complaint.imageProvider, ref: complaint.imageRef });

    return res.status(200).json({ success: true, message: 'Complaint deleted successfully' });
  } catch (error) {
    return sendError(res, error, 'Delete complaint');
  }
};

// @desc    Withdraw (delete) one's own complaint while it is still pending
// @route   DELETE /api/complaints/:id/withdraw
// @access  Private (Student)
export const withdrawComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');
    if (complaint.studentId !== req.user.id) return fail(res, 403, 'Not authorized to withdraw this complaint');
    if (complaint.status !== 'Pending' || complaint.assignedToId) {
      return fail(res, 400, 'Only pending complaints that are not yet assigned can be withdrawn');
    }

    await Complaint.remove(complaint.id);
    await deleteImage({ provider: complaint.imageProvider, ref: complaint.imageRef });

    return res.status(200).json({ success: true, message: 'Complaint withdrawn successfully' });
  } catch (error) {
    return sendError(res, error, 'Withdraw complaint');
  }
};

// @desc    Submit feedback for resolved complaint
// @route   PUT /api/complaints/:id/feedback
// @access  Private (Student)
export const submitFeedback = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return fail(res, 400, 'Please provide a rating between 1 and 5');
    }
    if (comment && String(comment).length > 500) return fail(res, 400, 'Feedback cannot exceed 500 characters');

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return fail(res, 404, 'Complaint not found');
    if (complaint.studentId !== req.user.id) {
      return fail(res, 403, 'Not authorized to provide feedback for this complaint');
    }
    if (complaint.status !== 'Resolved') return fail(res, 400, 'Can only provide feedback for resolved complaints');
    if (complaint.feedback?.submittedAt) {
      return fail(res, 400, 'Feedback has already been submitted for this complaint');
    }

    const updated = await Complaint.update(complaint.id, {
      feedback: {
        rating: numericRating,
        comment: String(comment || '').trim(),
        submittedAt: new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Feedback submitted successfully',
      complaint: await Complaint.populate(updated),
    });
  } catch (error) {
    return sendError(res, error, 'Submit feedback');
  }
};

// @desc    Get complaint statistics
// @route   GET /api/complaints/stats
// @access  Private
export const getComplaintStats = async (req, res) => {
  try {
    const stats = req.user.role === 'student'
      ? Complaint.statusCounts((await Complaint.list({ studentId: req.user.id })).complaints)
      : await Complaint.countByStatus();
    return res.status(200).json({ success: true, stats });
  } catch (error) {
    return sendError(res, error, 'Get stats');
  }
};
