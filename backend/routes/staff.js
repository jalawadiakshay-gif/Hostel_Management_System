import express from 'express';
import {
  getAllStaff,
  getAvailableStaff,
  getStaff,
  addStaff,
  updateStaff,
  toggleAvailability,
  deleteStaff,
  initializeStaff,
} from '../controllers/staffController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public route for students to see available staff
router.get('/available', protect, getAvailableStaff);

// Admin-only route to initialize default staff data (use once)
router.post('/initialize', protect, authorize('admin'), initializeStaff);

// Staff management routes (Admin only)
router.get('/', protect, getAllStaff);
router.get('/:id', protect, getStaff);
router.post('/', protect, authorize('admin'), addStaff);
router.put('/:id', protect, authorize('admin'), updateStaff);
router.put('/:id/availability', protect, authorize('admin'), toggleAvailability);
router.delete('/:id', protect, authorize('admin'), deleteStaff);

export default router;