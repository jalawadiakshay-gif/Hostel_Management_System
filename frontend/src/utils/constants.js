// Complaint Categories
export const CATEGORIES = [
  { value: 'Plumbing', label: 'Plumbing', icon: '🚰', color: 'blue' },
  { value: 'Electrical', label: 'Electrical', icon: '💡', color: 'yellow' },
  { value: 'Carpentry', label: 'Carpentry', icon: '🪛', color: 'amber' },
  { value: 'Cleaning', label: 'Cleaning', icon: '🧹', color: 'green' },
  { value: 'Other', label: 'Other', icon: '🔧', color: 'gray' },
];

// Complaint Status
export const STATUS = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
};

// Status Colors
export const STATUS_COLORS = {
  Pending: 'bg-yellow-100 text-yellow-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Resolved: 'bg-green-100 text-green-800',
};

// Priority Levels
export const PRIORITIES = [
  { value: 'Low', label: 'Low', color: 'green' },
  { value: 'Medium', label: 'Medium', color: 'yellow' },
  { value: 'High', label: 'High', color: 'red' },
];

// Hostel Blocks
export const BLOCKS = ['A', 'B', 'C', 'D'];

export const HOSTEL_NAMES = [
  'Sahyadri',
  'Nrupatunga',
  'Shambhavi',
  'Shalamala',
  'Saraswati'
];

// API Base URL
export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Max file size for image upload (5MB)
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Allowed image formats
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

export default {
  CATEGORIES,
  STATUS,
  STATUS_COLORS,
  PRIORITIES,
  BLOCKS,
  API_BASE_URL,
  MAX_FILE_SIZE,
  ALLOWED_IMAGE_TYPES,
};
