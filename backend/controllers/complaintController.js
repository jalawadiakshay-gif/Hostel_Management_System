import Complaint, { EMPTY_FEEDBACK } from '../models/Complaint.js';
import Staff from '../models/Staff.js';
import { uploadImage, deleteImage } from '../config/storage.js';
import { deleteLocalFile } from '../middleware/upload.js';
import { sendStatusUpdateEmail } from '../config/email.js';
import { staffServesHostel } from '../utils/hostel.js';
import { sendError, fail } from '../utils/http.js';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants.js';

const MAX_NOTE_LENGTH = 500;

const historyEntry = (status, note, by) => ({
  status,
  note: note ? String(note).trim().slice(0, MAX_NOTE_LENGTH) : '',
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

    return res.status(201).json({
      success: true,
      message: 'Complaint registered successfully',
      complaint: await Complaint.populate(complaint),
    });
  } catch (error) {
    if (uploaded && !complaintSaved) await deleteImage(uploaded);
    return sendError(res, error, 'Create complaint');
  } finally {
    if (req.file?.path) deleteLocalFile(req.file.path);
  }
};

// @desc    Get all complaints (students: their own, admin: all)
// @route   GET /api/complaints
// @access  Private
export const getComplaints = async (req, res) => {
  try {
    const { status, category, hostel, priority, search } = req.query;
    const requestedLimit = Number.parseInt(req.query.limit, 10);

    const complaints = await Complaint.list({
      studentId: req.user.role === 'student' ? req.user.id : undefined,
      status,
      category,
      hostel,
      priority,
      search,
      limit: Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 1000) : undefined,
    });

    const populated = await Complaint.populate(complaints);

    return res.status(200).json({ success: true, count: populated.length, complaints: populated });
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
    }

    const updated = await Complaint.populate(await Complaint.update(complaint.id, changes));

    // Notify the student; a mail failure must not undo the status change.
    if (updated.student?.email) {
      await sendStatusUpdateEmail(
        updated.student.email,
        updated.title,
        status,
        updated.student.name,
        updated.complaintId,
        note ? String(note).trim().slice(0, MAX_NOTE_LENGTH) : '',
      );
    }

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

    const updated = await Complaint.update(complaint.id, {
      assignedToId: staff.id,
      status: 'In Progress',
      resolvedAt: null,
      feedback: EMPTY_FEEDBACK,
      history: [
        ...(complaint.history || []),
        historyEntry('In Progress', `Assigned to ${staff.name} (${staff.role})`, req.user.name || 'Admin'),
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Complaint assigned successfully',
      complaint: await Complaint.populate(updated),
    });
  } catch (error) {
    return sendError(res, error, 'Assign complaint');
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
    const complaints = await Complaint.list({
      studentId: req.user.role === 'student' ? req.user.id : undefined,
    });
    return res.status(200).json({ success: true, stats: Complaint.statusCounts(complaints) });
  } catch (error) {
    return sendError(res, error, 'Get stats');
  }
};
