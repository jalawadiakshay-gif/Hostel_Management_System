import express from 'express';
import {
  createComplaint,
  getComplaints,
  getComplaint,
  updateComplaintStatus,
  updateComplaintPriority,
  assignComplaint,
  reopenComplaint,
  deleteComplaint,
  submitFeedback,
  getComplaintStats,
  withdrawComplaint,
} from '../controllers/complaintController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadSingle, handleUploadError } from '../middleware/upload.js';

const router = express.Router();

// Get complaint statistics
router.get('/stats', protect, getComplaintStats);

// Student routes
router.post('/', protect, authorize('student'), uploadSingle, handleUploadError, createComplaint);
router.get('/', protect, getComplaints); // Both students and admin can access
router.get('/:id', protect, getComplaint);
router.put('/:id/feedback', protect, authorize('student'), submitFeedback);
router.delete('/:id/withdraw', protect, authorize('student'), withdrawComplaint);
router.put('/:id/reopen', protect, authorize('student'), reopenComplaint);

// Admin routes
router.put('/:id/status', protect, authorize('admin'), updateComplaintStatus);
router.put('/:id/priority', protect, authorize('admin'), updateComplaintPriority);
router.put('/:id/assign', protect, authorize('admin'), assignComplaint);
router.delete('/:id', protect, authorize('admin'), deleteComplaint);

export default router;