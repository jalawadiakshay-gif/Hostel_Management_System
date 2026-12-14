import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // Send cookies with requests
});

const publicAuthEndpoints = new Set([
  '/auth/register',
  '/auth/verify-otp',
  '/auth/set-password',
  '/auth/login',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/config',
]);

// Add request interceptor to include token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && !publicAuthEndpoints.has(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      // Expired credentials on a protected request should log the app out.
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH ENDPOINTS ====================

// Request OTP for registration
export const requestOTP = (data) => api.post('/auth/register', data);

// Verify OTP
export const verifyOTP = (data) => api.post('/auth/verify-otp', data);

// Set password after OTP verification
export const setPassword = (data) => api.post('/auth/set-password', data);

// Login
export const login = (data) => api.post('/auth/login', data);

// Logout (this device)
export const logout = () => api.post('/auth/logout');

// Sign out on every device
export const logoutAll = () => api.post('/auth/logout-all');

// Get current user
export const getCurrentUser = () => api.get('/auth/me');

// Update profile
export const updateProfile = (data) => api.put('/auth/profile', data);

// Change password (logged in)
export const changePassword = (data) => api.put('/auth/change-password', data);

// Forgot password: email a reset code
export const forgotPassword = (data) => api.post('/auth/forgot-password', data);

// Reset password with the emailed code
export const resetPassword = (data) => api.post('/auth/reset-password', data);

// Public settings (for example whether photo uploads are available)
export const getAppConfig = () => api.get('/config');

// ==================== COMPLAINT ENDPOINTS ====================

// Create complaint with image
export const createComplaint = (formData) => api.post('/complaints', formData);

// Get all complaints
export const getComplaints = (params) => api.get('/complaints', { params });

// Get single complaint
export const getComplaint = (id) => api.get(`/complaints/${id}`);

// Get complaint statistics
export const getComplaintStats = () => api.get('/complaints/stats');

// Submit feedback for resolved complaint
export const submitFeedback = (id, data) => api.put(`/complaints/${id}/feedback`, data);

// Student: withdraw a pending complaint
export const withdrawComplaint = (id) => api.delete(`/complaints/${id}/withdraw`);

// Student: reopen a recently resolved complaint
export const reopenComplaint = (id, reason) => api.put(`/complaints/${id}/reopen`, { reason });

// Admin: change a complaint's priority (moves its deadline)
export const updateComplaintPriority = (id, priority) => api.put(`/complaints/${id}/priority`, { priority });

// Admin: Update complaint status
export const updateComplaintStatus = (id, status, note = '') =>
  api.put(`/complaints/${id}/status`, { status, note });

// Admin: Assign complaint to staff
export const assignComplaint = (id, staffId) =>
  api.put(`/complaints/${id}/assign`, { staffId });

// Admin: Delete complaint
export const deleteComplaint = (id) => api.delete(`/complaints/${id}`);

// ==================== STAFF ENDPOINTS ====================

// Get all staff
export const getAllStaff = (params) => api.get('/staff', { params });

// Get available staff (for students)
export const getAvailableStaff = () => api.get('/staff/available');

// Admin: Add staff
export const addStaff = (data) => api.post('/staff', data);

// Admin: Update staff
export const updateStaff = (id, data) => api.put(`/staff/${id}`, data);

// Admin: Toggle staff availability
export const toggleStaffAvailability = (id, data) =>
  api.put(`/staff/${id}/availability`, data);

// Admin: Delete staff
export const deleteStaff = (id) => api.delete(`/staff/${id}`);

// Admin: Initialize default staff
export const initializeStaff = () => api.post('/staff/initialize');

// ==================== ADMIN ENDPOINTS ====================

// Get dashboard statistics
export const getDashboardStats = () => api.get('/admin/dashboard');

// Get all categories
export const getCategories = () => api.get('/admin/categories');

// Initialize categories
export const initializeCategories = () => api.post('/admin/categories/initialize');

// Get all feedback
export const getAllFeedback = () => api.get('/admin/feedback');

// Students (hostel list)
export const getAllStudents = () => api.get('/admin/students');
export const addStudent = (data) => api.post('/admin/students', data);
export const bulkAddStudents = (students) => api.post('/admin/students/bulk', { students });
export const updateStudent = (id, data) => api.put(`/admin/students/${id}`, data);
export const deleteStudent = (id) => api.delete(`/admin/students/${id}`);

// Get analytics
export const getAnalytics = () => api.get('/admin/analytics');

export default api;
