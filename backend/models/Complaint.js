import { randomBytes } from 'node:crypto';
import { getDb } from '../config/firebase.js';
import { fromDoc, byNewest, compact, isValidId } from '../utils/firestore.js';
import User from './User.js';
import Staff from './Staff.js';

// Firestore collection: complaints
// Fields: complaintId (CMP-XXXXXXXX), studentId, title, description, category,
// priority, roomNumber, block, hostelName, imageUrl, imageRef, imageProvider,
// status, assignedToId, feedback { rating, comment, submittedAt }, resolvedAt,
// history [{ status, note, by, at }], createdAt, updatedAt.

const collection = () => getDb().collection('complaints');

export const EMPTY_FEEDBACK = { rating: null, comment: null, submittedAt: null };

const pick = (object, fields) => (object
  ? Object.fromEntries(fields.filter((field) => field in object).map((field) => [field, object[field]]))
  : null);

const STUDENT_FIELDS = ['_id', 'id', 'name', 'email', 'roomNumber', 'block', 'hostelName', 'phoneNumber'];
const STAFF_FIELDS = ['_id', 'id', 'name', 'role', 'phone', 'shift'];

// Attach `student` and `assignedTo` objects (the API shape the frontend uses).
const populate = async (complaints) => {
  const list = Array.isArray(complaints) ? complaints : [complaints];
  const [students, staff] = await Promise.all([
    User.getManyByIds(list.map((c) => c.studentId)),
    Staff.getManyByIds(list.map((c) => c.assignedToId).filter(Boolean)),
  ]);

  const populated = list.map((complaint) => ({
    ...complaint,
    student: pick(students.get(complaint.studentId), STUDENT_FIELDS),
    assignedTo: complaint.assignedToId ? pick(staff.get(complaint.assignedToId), STAFF_FIELDS) : null,
  }));

  return Array.isArray(complaints) ? populated : populated[0];
};

const generateComplaintId = () => `CMP-${randomBytes(4).toString('hex').toUpperCase()}`;

const create = async (data) => {
  const now = new Date();
  const record = compact({
    ...data,
    complaintId: generateComplaintId(),
    status: 'Pending',
    assignedToId: null,
    feedback: EMPTY_FEEDBACK,
    resolvedAt: null,
    history: [{ status: 'Pending', note: 'Complaint submitted', by: data.studentName || 'Student', at: now }],
    createdAt: now,
    updatedAt: now,
  });
  delete record.studentName;
  const ref = await collection().add(record);
  return { _id: ref.id, id: ref.id, ...record };
};

const findById = async (id) => {
  if (!isValidId(id)) return null;
  return fromDoc(await collection().doc(id).get());
};

// List complaints, newest first. Only one equality filter is sent to Firestore
// so no composite indexes are required; the rest is filtered in memory.
const list = async ({ studentId, status, category, hostel, priority, search, limit } = {}) => {
  let query = collection();
  if (studentId) query = query.where('studentId', '==', studentId);
  else if (status) query = query.where('status', '==', status);

  const snapshot = await query.get();
  const needle = String(search || '').trim().toLowerCase();

  let complaints = snapshot.docs
    .map(fromDoc)
    .filter((c) => (status ? c.status === status : true))
    .filter((c) => (category ? c.category === category : true))
    .filter((c) => (hostel ? c.hostelName === hostel : true))
    .filter((c) => (priority ? c.priority === priority : true))
    .filter((c) => (needle
      ? [c.complaintId, c.title, c.description].some((value) => String(value || '').toLowerCase().includes(needle))
      : true))
    .sort(byNewest());

  if (Number.isInteger(limit) && limit > 0) complaints = complaints.slice(0, limit);
  return complaints;
};

const update = async (id, patch) => {
  await collection().doc(id).update(compact({ ...patch, updatedAt: new Date() }));
  return findById(id);
};

const remove = (id) => collection().doc(id).delete();

const statusCounts = (complaints) => {
  const result = { total: complaints.length, pending: 0, inProgress: 0, resolved: 0 };
  complaints.forEach((complaint) => {
    if (complaint.status === 'Pending') result.pending += 1;
    if (complaint.status === 'In Progress') result.inProgress += 1;
    if (complaint.status === 'Resolved') result.resolved += 1;
  });
  return result;
};

// Same shape as the former MongoDB aggregation: [{ _id: category, count }].
const categoryCounts = (complaints) => {
  const counts = {};
  complaints.forEach((complaint) => {
    counts[complaint.category] = (counts[complaint.category] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([name, count]) => ({ _id: name, count }))
    .sort((a, b) => b.count - a.count);
};

const hasFeedback = (complaint) => Number.isInteger(complaint.feedback?.rating);

const Complaint = {
  create,
  findById,
  list,
  update,
  remove,
  populate,
  statusCounts,
  categoryCounts,
  hasFeedback,
};

export default Complaint;
