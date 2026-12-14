import { randomInt, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/firebase.js';
import { fromDoc, byNewest, compact, isValidId, toMillis } from '../utils/firestore.js';
import { normalizeHostelName } from '../utils/hostel.js';
import {
  HOSTELS,
  KLE_EMAIL_REGEX,
  isAllowedEmail,
  LOGIN_LOCK_MS,
  LOGIN_MAX_FAILURES,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_PER_HOUR,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
  normalizeEmail,
} from '../utils/constants.js';

// Firestore collection: users
// Fields: email, name, role ('student' | 'admin'), roomNumber, block, hostelName,
// branch, phoneNumber, password (bcrypt hash), isVerified, isPasswordSet,
// otp, otpExpiry, otpPurpose, otpAttempts, otpSentAt, otpWindowStart, otpSendCount,
// failedLogins, lockedUntil, tokenVersion, createdAt, updatedAt.

// Never sent to the browser.
const SECRET_FIELDS = [
  'password', 'otp', 'otpExpiry', 'otpPurpose', 'otpAttempts',
  'otpSentAt', 'otpWindowStart', 'otpSendCount', 'failedLogins', 'lockedUntil', 'tokenVersion',
];
const HOUR_MS = 60 * 60 * 1000;

const collection = () => getDb().collection('users');

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 400;
  }
}

const hashPassword = async (password) => bcrypt.hash(password, await bcrypt.genSalt(10));

// Remove secrets before a user object leaves the API.
const toPublic = (user) => {
  if (!user) return null;
  const copy = { ...user };
  SECRET_FIELDS.forEach((field) => delete copy[field]);
  return copy;
};

const isAdminEmail = (email) => {
  const normalized = normalizeEmail(email);
  const configured = normalizeEmail(process.env.ADMIN_EMAIL);
  return Boolean(normalized) && (normalized === configured || normalized.startsWith('admin@'));
};

// Accept "Nrupatunga Hostel", "nrupatunga", etc. and store the canonical name.
const canonicalHostel = (name) => HOSTELS.find(
  (hostel) => normalizeHostelName(hostel) === normalizeHostelName(name),
) || name;

const validateStudentFields = ({ name, roomNumber, block, hostelName }) => {
  if (!name || String(name).trim().length < 2) throw new ValidationError('Name is required');
  if (!roomNumber || !String(roomNumber).trim()) throw new ValidationError('Room number is required');
  if (!block || !String(block).trim()) throw new ValidationError('Block is required');
  if (!HOSTELS.includes(hostelName)) {
    throw new ValidationError(`Hostel must be one of: ${HOSTELS.join(', ')}`);
  }
};

const findById = async (id) => {
  if (!isValidId(id)) return null;
  return fromDoc(await collection().doc(id).get());
};

const findByEmail = async (email) => {
  const snapshot = await collection().where('email', '==', normalizeEmail(email)).limit(1).get();
  return snapshot.empty ? null : fromDoc(snapshot.docs[0]);
};

// Create a pre-approved account. The account must verify its email by OTP and
// choose a password before it can log in.
const create = async ({
  email,
  name,
  role = 'student',
  roomNumber,
  block,
  hostelName,
  branch,
  phoneNumber,
}) => {
  const normalizedEmail = normalizeEmail(email);
  hostelName = hostelName ? canonicalHostel(hostelName) : hostelName; // eslint-disable-line no-param-reassign
  if (!(role === 'admin' ? isAllowedEmail(normalizedEmail) : KLE_EMAIL_REGEX.test(normalizedEmail))) {
    throw new ValidationError('Please use a valid KLE Tech email address (@kletech.ac.in)');
  }
  if (!['student', 'admin'].includes(role)) throw new ValidationError('Invalid role');
  if (role === 'student') validateStudentFields({ name, roomNumber, block, hostelName });
  if (role === 'admin' && !isAdminEmail(normalizedEmail)) {
    throw new ValidationError('Admin email must match ADMIN_EMAIL or start with admin@');
  }

  const db = getDb();
  const ref = collection().doc();
  const now = new Date();
  const data = compact({
    email: normalizedEmail,
    name: String(name || '').trim() || 'User',
    role,
    roomNumber: roomNumber ? String(roomNumber).trim() : undefined,
    block: block ? String(block).trim() : undefined,
    hostelName: hostelName || undefined,
    branch: branch ? String(branch).trim() : undefined,
    phoneNumber: phoneNumber ? String(phoneNumber).trim() : undefined,
    // A random password that is never shown keeps the account unusable until setup.
    password: await hashPassword(randomBytes(32).toString('base64url')),
    isVerified: false,
    isPasswordSet: false,
    createdAt: now,
    updatedAt: now,
  });

  // A transaction makes the email uniqueness check and the insert atomic.
  await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(
      collection().where('email', '==', normalizedEmail).limit(1),
    );
    if (!existing.empty) {
      const error = new ValidationError(`An account with ${normalizedEmail} already exists`);
      error.statusCode = 409;
      throw error;
    }
    transaction.set(ref, data);
  });

  return { _id: ref.id, id: ref.id, ...data };
};

const update = async (id, patch) => {
  const changes = compact({ ...patch, updatedAt: new Date() });
  if (changes.password) changes.password = await hashPassword(changes.password);
  await collection().doc(id).update(changes);
  return findById(id);
};

const remove = async (id) => collection().doc(id).delete();

const listByRole = async (role) => {
  const snapshot = await collection().where('role', '==', role).get();
  return snapshot.docs.map(fromDoc).sort(byNewest());
};

const countByRole = async (role) => {
  const snapshot = await collection().where('role', '==', role).count().get();
  return snapshot.data().count;
};

const getManyByIds = async (ids) => {
  const unique = [...new Set(ids.filter(isValidId))];
  if (unique.length === 0) return new Map();
  const snapshots = await getDb().getAll(...unique.map((id) => collection().doc(id)));
  return new Map(snapshots.filter((s) => s.exists).map((s) => [s.id, toPublic(fromDoc(s))]));
};

const comparePassword = (user, candidate) => bcrypt.compare(String(candidate || ''), user.password || '');

// Read the stored user, decide, and write in one transaction, so parallel
// requests cannot both act on the same old counter. decide(user) gets the
// current user (null if it was deleted) and returns { updates, result }.
const transact = (id, decide) => getDb().runTransaction(async (transaction) => {
  const ref = collection().doc(id);
  const { updates, result } = decide(fromDoc(await transaction.get(ref)));
  if (updates) transaction.update(ref, updates);
  return result;
});

// Milliseconds the account must wait before another code may be emailed
// (0 when one may be sent now): one code a minute and OTP_MAX_PER_HOUR an hour.
const otpRetryAfterMs = (user, now = Date.now()) => {
  if (user.otpSentAt) {
    const wait = toMillis(user.otpSentAt) + OTP_RESEND_COOLDOWN_MS - now;
    if (wait > 0) return wait;
  }
  if (user.otpWindowStart && (user.otpSendCount || 0) >= OTP_MAX_PER_HOUR) {
    const wait = toMillis(user.otpWindowStart) + HOUR_MS - now;
    if (wait > 0) return wait;
  }
  return 0;
};

// A new 6-digit code; only its bcrypt hash is stored.
const newCode = async () => {
  const otp = randomInt(100000, 1000000).toString();
  return { otp, hash: await bcrypt.hash(otp, 8) };
};

const otpIssueFields = (user, hash, purpose, now) => {
  const windowOpen = user.otpWindowStart && now - toMillis(user.otpWindowStart) < HOUR_MS;
  return {
    otp: hash,
    otpExpiry: new Date(now + OTP_TTL_MS),
    otpPurpose: purpose,
    otpAttempts: 0,
    otpSentAt: new Date(now),
    otpWindowStart: windowOpen ? user.otpWindowStart : new Date(now),
    otpSendCount: windowOpen ? (user.otpSendCount || 0) + 1 : 1,
    updatedAt: new Date(now),
  };
};

// Store a fresh code for the given purpose ('verify' or 'reset') if the
// account's sending limits allow it. The check and the write share one
// transaction, so a burst of requests cannot send more codes than allowed.
// Returns { otp } or { retryAfterMs } (otp is null if the user is gone).
const issueOTPWithinLimits = async (id, purpose) => {
  const { otp, hash } = await newCode();
  return transact(id, (user) => {
    if (!user) return { result: { otp: null, retryAfterMs: 0 } };
    const now = Date.now();
    const retryAfterMs = otpRetryAfterMs(user, now);
    if (retryAfterMs > 0) return { result: { otp: null, retryAfterMs } };
    return { updates: otpIssueFields(user, hash, purpose, now), result: { otp, retryAfterMs: 0 } };
  });
};

// Store a fresh code without the sending limits and return it (tests and
// maintenance scripts; the API uses issueOTPWithinLimits).
const issueOTP = async (userOrId, purpose) => {
  const id = typeof userOrId === 'string' ? userOrId : userOrId.id;
  const { otp, hash } = await newCode();
  await transact(id, (user) => ({
    updates: user ? otpIssueFields(user, hash, purpose, Date.now()) : undefined,
  }));
  return otp;
};

// Milliseconds left on a login lockout (0 when the account is not locked).
const loginLockRemainingMs = (user, now = Date.now()) => (
  user.lockedUntil ? Math.max(0, toMillis(user.lockedUntil) - now) : 0
);

// Count a password attempt before the password is checked, in one transaction,
// so parallel requests cannot try more than LOGIN_MAX_FAILURES passwords per
// lockout. Returns { lockedMs } (> 0: refuse without checking) and locksNow
// (this attempt is the last one; if it fails, the account is now locked).
const beginLoginAttempt = (id) => transact(id, (user) => {
  if (!user) return { result: { lockedMs: 0, locksNow: false } };
  const now = Date.now();
  const lockedMs = loginLockRemainingMs(user, now);
  if (lockedMs > 0) return { result: { lockedMs, locksNow: false } };
  const failures = (user.failedLogins || 0) + 1;
  if (failures >= LOGIN_MAX_FAILURES) {
    return {
      updates: { failedLogins: 0, lockedUntil: new Date(now + LOGIN_LOCK_MS) },
      result: { lockedMs: 0, locksNow: true },
    };
  }
  return { updates: { failedLogins: failures }, result: { lockedMs: 0, locksNow: false } };
});

// A correct password clears the counted attempts and any lock.
const clearLoginFailures = (id) => collection().doc(id).update({ failedLogins: 0, lockedUntil: null });

// Sessions carry the account's token version; raising it signs out every
// device (used after a password change or reset, and by "sign out everywhere").
const bumpTokenVersion = async (user) => update(user.id, { tokenVersion: (user.tokenVersion || 0) + 1 });

const OTP_CLEARED = {
  otp: null,
  otpExpiry: null,
  otpPurpose: null,
  otpAttempts: 0,
};
const clearOTP = (id) => collection().doc(id).update(OTP_CLEARED);

// Check an OTP. Each guess is counted before it is compared, in one
// transaction, so parallel guesses cannot exceed OTP_MAX_ATTEMPTS; the code is
// discarded after OTP_MAX_ATTEMPTS wrong guesses. Returns { ok, reason }.
const checkOTP = async (user, candidate, purpose) => {
  const attempt = await transact(user.id, (current) => {
    if (!current?.otp || !current.otpExpiry || current.otpPurpose !== purpose) {
      return { result: { reason: 'No active code. Please request a new one.' } };
    }
    if (Date.now() > toMillis(current.otpExpiry)) {
      return { updates: OTP_CLEARED, result: { reason: 'This code has expired. Please request a new one.' } };
    }
    const attempts = (current.otpAttempts || 0) + 1;
    if (attempts > OTP_MAX_ATTEMPTS) {
      return { updates: OTP_CLEARED, result: { reason: 'Too many incorrect attempts. Please request a new code.' } };
    }
    return { updates: { otpAttempts: attempts }, result: { hash: current.otp, attempts } };
  });
  if (attempt.reason) return { ok: false, reason: attempt.reason };

  const matches = await bcrypt.compare(String(candidate || ''), attempt.hash);
  if (!matches) {
    if (attempt.attempts >= OTP_MAX_ATTEMPTS) {
      await clearOTP(user.id);
      return { ok: false, reason: 'Too many incorrect attempts. Please request a new code.' };
    }
    return { ok: false, reason: `Invalid code. ${OTP_MAX_ATTEMPTS - attempt.attempts} attempt(s) left.` };
  }

  await clearOTP(user.id);
  return { ok: true };
};

const User = {
  findById,
  findByEmail,
  create,
  update,
  remove,
  listByRole,
  countByRole,
  getManyByIds,
  comparePassword,
  issueOTP,
  issueOTPWithinLimits,
  otpRetryAfterMs,
  checkOTP,
  loginLockRemainingMs,
  beginLoginAttempt,
  clearLoginFailures,
  bumpTokenVersion,
  toPublic,
  isAdminEmail,
  validateStudentFields,
  canonicalHostel,
};

export default User;
