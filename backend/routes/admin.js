import express from 'express';
import {
  getDashboardStats,
  getCategories,
  getAllFeedback,
  initializeCategories,
  getAllStudents,
  getAnalytics,
  addStudent,
  bulkAddStudents,
  updateStudent,
  deleteStudent,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// All routes are admin-only
router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/categories', getCategories);
router.post('/categories/initialize', initializeCategories); // Use once to populate
router.get('/feedback', getAllFeedback);
router.get('/students', getAllStudents);
router.post('/students', addStudent);
router.post('/students/bulk', bulkAddStudents);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);
router.get('/analytics', getAnalytics);

export default router;