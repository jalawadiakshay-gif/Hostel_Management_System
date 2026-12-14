export const HOSTELS = ['Sahyadri', 'Nrupatunga', 'Shambhavi', 'Shalamala', 'Saraswati'];
export const CATEGORIES = ['Plumbing', 'Electrical', 'Carpentry', 'Cleaning', 'Other'];
export const STATUSES = ['Pending', 'In Progress', 'Resolved'];
export const OPEN_STATUSES = ['Pending', 'In Progress'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const STAFF_ROLES = ['Manager', 'Attendee'];
export const SPECIALIZATIONS = ['General', 'Plumbing', 'Electrical', 'Carpentry', 'Cleaning'];

export const KLE_EMAIL_REGEX = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;
export const PHONE_REGEX = /^[6-9]\d{9}$/;

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

// One-time codes (registration and password reset)
export const OTP_TTL_MS = 10 * MINUTE_MS;
export const OTP_MAX_ATTEMPTS = 5;
// Limits per account, so nobody can flood a mailbox or use up the SMTP quota.
export const OTP_RESEND_COOLDOWN_MS = MINUTE_MS;
export const OTP_MAX_PER_HOUR = 5;

// Login lockout per account. Limits are kept per account, not per IP address,
// because a whole campus network can share one public address.
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_LOCK_MS = 15 * MINUTE_MS;

// Target time to fix a complaint, by priority. Open complaints past it are overdue.
export const RESOLUTION_TARGET_HOURS = { High: 24, Medium: 72, Low: 168 };
export const resolutionTargetMs = (priority) => (
  RESOLUTION_TARGET_HOURS[priority] || RESOLUTION_TARGET_HOURS.Medium
) * HOUR_MS;

// A student may reopen a resolved complaint within this window, a limited number of times.
export const REOPEN_WINDOW_DAYS = 7;
export const MAX_REOPENS = 2;

export const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

// College addresses, plus the one administrator address configured in ADMIN_EMAIL
// (which may be outside the college domain).
export const isAllowedEmail = (email) => {
  const normalized = normalizeEmail(email);
  const admin = normalizeEmail(process.env.ADMIN_EMAIL);
  return KLE_EMAIL_REGEX.test(normalized) || (Boolean(admin) && normalized === admin);
};
