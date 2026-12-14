import { randomInt, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/firebase.js';
import { fromDoc, byNewest, compact, isValidId } from '../utils/firestore.js';
import { normalizeHostelName } from '../utils/hostel.js';
import {
  HOSTELS,
  KLE_EMAIL_REGEX,
  isAllowedEmail,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  normalizeEmail,
} from '../utils/constants.js';

// Firestore collection: users
// Fields: email, name, role ('student' | 'admin'), roomNumber, block, hostelName,
// branch, phoneNumber, password (bcrypt hash), isVerified, isPasswordSet,
// otp, otpExpiry, otpPurpose, otpAttempts, createdAt, updatedAt.

const SECRET_FIELDS = ['password', 'otp', 'otpExpiry', 'otpPurpose', 'otpAttempts'];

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

// Store a fresh OTP for the given purpose ('verify' or 'reset') and return it.
const issueOTP = async (id, purpose) => {
  const otp = randomInt(100000, 1000000).toString();
  await collection().doc(id).update({
    otp: await bcrypt.hash(otp, 8),
    otpExpiry: new Date(Date.now() + OTP_TTL_MS),
    otpPurpose: purpose,
    otpAttempts: 0,
    updatedAt: new Date(),
  });
  return otp;
};

const clearOTP = (id) => collection().doc(id).update({
  otp: null,
  otpExpiry: null,
  otpPurpose: null,
  otpAttempts: 0,
});

// Check an OTP. Wrong guesses are counted and the code is discarded after
// OTP_MAX_ATTEMPTS failures. Returns { ok, reason }.
const checkOTP = async (user, candidate, purpose) => {
  if (!user.otp || !user.otpExpiry || user.otpPurpose !== purpose) {
    return { ok: false, reason: 'No active code. Please request a new one.' };
  }
  if (Date.now() > new Date(user.otpExpiry).getTime()) {
    await clearOTP(user.id);
    return { ok: false, reason: 'This code has expired. Please request a new one.' };
  }

  const matches = await bcrypt.compare(String(candidate || ''), user.otp);
  if (!matches) {
    const attempts = (user.otpAttempts || 0) + 1;
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await clearOTP(user.id);
      return { ok: false, reason: 'Too many incorrect attempts. Please request a new code.' };
    }
    await collection().doc(user.id).update({ otpAttempts: attempts });
    return { ok: false, reason: `Invalid code. ${OTP_MAX_ATTEMPTS - attempts} attempt(s) left.` };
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
  checkOTP,
  toPublic,
  isAdminEmail,
  validateStudentFields,
  canonicalHostel,
};

export default User;
