import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send cookies with requests
});

// Add request interceptor to include token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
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
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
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

// Logout
export const logout = () => api.post('/auth/logout');

// Get current user
export const getCurrentUser = () => api.get('/auth/me');

// Update profile
export const updateProfile = (data) => api.put('/auth/profile', data);

// ==================== COMPLAINT ENDPOINTS ====================

// Create complaint with image
export const createComplaint = (formData) => {
  return api.post('/complaints', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

// Get all complaints
export const getComplaints = (params) => api.get('/complaints', { params });

// Get single complaint
export const getComplaint = (id) => api.get(`/complaints/${id}`);

// Get complaint statistics
export const getComplaintStats = () => api.get('/complaints/stats');

// Submit feedback for resolved complaint
export const submitFeedback = (id, data) => api.put(`/complaints/${id}/feedback`, data);

// Admin: Update complaint status
export const updateComplaintStatus = (id, status) => 
  api.put(`/complaints/${id}/status`, { status });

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

// Get all students
export const getAllStudents = () => api.get('/admin/students');

// Get analytics
export const getAnalytics = () => api.get('/admin/analytics');

export default api;