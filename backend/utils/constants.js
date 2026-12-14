export const HOSTELS = ['Sahyadri', 'Nrupatunga', 'Shambhavi', 'Shalamala', 'Saraswati'];
export const CATEGORIES = ['Plumbing', 'Electrical', 'Carpentry', 'Cleaning', 'Other'];
export const STATUSES = ['Pending', 'In Progress', 'Resolved'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const STAFF_ROLES = ['Manager', 'Attendee'];
export const SPECIALIZATIONS = ['General', 'Plumbing', 'Electrical', 'Carpentry', 'Cleaning'];

export const KLE_EMAIL_REGEX = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;
export const PHONE_REGEX = /^[6-9]\d{9}$/;

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

// College addresses, plus the one administrator address configured in ADMIN_EMAIL
// (which may be outside the college domain).
export const isAllowedEmail = (email) => {
  const normalized = normalizeEmail(email);
  const admin = normalizeEmail(process.env.ADMIN_EMAIL);
  return KLE_EMAIL_REGEX.test(normalized) || (Boolean(admin) && normalized === admin);
};
