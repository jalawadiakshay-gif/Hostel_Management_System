import { randomBytes } from 'node:crypto';
import { getDb, AggregateField } from '../config/firebase.js';
import { fromDoc, compact, isValidId, toMillis } from '../utils/firestore.js';
import {
  CATEGORIES,
  DAY_MS,
  HOSTELS,
  MAX_REOPENS,
  OPEN_STATUSES,
  PRIORITIES,
  REOPEN_WINDOW_DAYS,
  STATUSES,
  resolutionTargetMs,
} from '../utils/constants.js';
import User from './User.js';
import Staff from './Staff.js';

// Firestore collection: complaints
// Fields: complaintId (CMP-XXXXXXXX), studentId, title, description, category,
// priority, roomNumber, block, hostelName, imageUrl, imageRef, imageProvider,
// status, assignedToId, feedback { rating, comment, submittedAt }, resolvedAt,
// openedAt (start of the current open period), dueAt (openedAt + target for the
// priority), reopenCount, history [{ status, note, by, at }], createdAt, updatedAt.
//
// Every query below uses at most one field per filter or sort, so Firestore's
// automatic single-field indexes are enough: no composite indexes to deploy.

const collection = () => getDb().collection('complaints');

export const EMPTY_FEEDBACK = { rating: null, comment: null, submittedAt: null };

export const COMPLAINT_ID_REGEX = /^CMP-[0-9A-F]{8}$/;
const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGE_SIZE = 500;
// Safety cap for queries that are naturally small (one student's complaints,
// the open backlog), so a runaway collection can never cost unbounded reads.
const SAFETY_CAP = 2000;

const pick = (object, fields) => (object
  ? Object.fromEntries(fields.filter((field) => field in object).map((field) => [field, object[field]]))
  : null);

const STUDENT_FIELDS = ['_id', 'id', 'name', 'email', 'roomNumber', 'block', 'hostelName', 'phoneNumber'];
const STAFF_FIELDS = ['_id', 'id', 'name', 'role', 'phone', 'shift'];

// Deadline of the current open period. Complaints created before deadlines
// existed fall back to createdAt.
const dueAtOf = (complaint) => (complaint.dueAt
  ? toMillis(complaint.dueAt)
  : toMillis(complaint.openedAt || complaint.createdAt) + resolutionTargetMs(complaint.priority));

const isOpen = (complaint) => OPEN_STATUSES.includes(complaint.status);

const isOverdue = (complaint, now = Date.now()) => isOpen(complaint) && dueAtOf(complaint) < now;

const reopenDeadline = (complaint) => toMillis(complaint.resolvedAt) + REOPEN_WINDOW_DAYS * DAY_MS;

const canReopen = (complaint, now = Date.now()) => complaint.status === 'Resolved'
  && Boolean(complaint.resolvedAt)
  && now <= reopenDeadline(complaint)
  && (complaint.reopenCount || 0) < MAX_REOPENS;

// Fields computed when a complaint is sent to the browser.
const decorate = (complaint, now = Date.now()) => ({
  ...complaint,
  dueAt: new Date(dueAtOf(complaint)),
  isOverdue: isOverdue(complaint, now),
  canReopen: canReopen(complaint, now),
  reopenCount: complaint.reopenCount || 0,
});

// Attach `student` and `assignedTo` objects (the API shape the frontend uses).
const populate = async (complaints) => {
  const list = Array.isArray(complaints) ? complaints : [complaints];
  const [students, staff] = await Promise.all([
    User.getManyByIds(list.map((c) => c.studentId)),
    Staff.getManyByIds(list.map((c) => c.assignedToId).filter(Boolean)),
  ]);

  const now = Date.now();
  const populated = list.map((complaint) => ({
    ...decorate(complaint, now),
    student: pick(students.get(complaint.studentId), STUDENT_FIELDS),
    assignedTo: complaint.assignedToId ? pick(staff.get(complaint.assignedToId), STAFF_FIELDS) : null,
  }));

  return Array.isArray(complaints) ? populated : populated[0];
};

const generateComplaintId = () => `CMP-${randomBytes(4).toString('hex').toUpperCase()}`;

// Fields that start a new open period (on creation and when reopened).
const openPeriod = (priority, now = new Date()) => ({
  openedAt: now,
  dueAt: new Date(now.getTime() + resolutionTargetMs(priority)),
});

const create = async (data) => {
  const now = new Date();
  const record = compact({
    ...data,
    complaintId: generateComplaintId(),
    status: 'Pending',
    assignedToId: null,
    feedback: EMPTY_FEEDBACK,
    resolvedAt: null,
    ...openPeriod(data.priority, now),
    reopenCount: 0,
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

const matchesFilters = ({ status, category, hostel, priority, search }, now) => {
  const needle = String(search || '').trim().toLowerCase();
  return (c) => (status === 'open' ? isOpen(c) : true)
    && (status === 'overdue' ? isOverdue(c, now) : true)
    && (STATUSES.includes(status) ? c.status === status : true)
    && (category ? c.category === category : true)
    && (hostel ? c.hostelName === hostel : true)
    && (priority ? c.priority === priority : true)
    && (needle
      ? [c.complaintId, c.title, c.description].some((value) => String(value || '').toLowerCase().includes(needle))
      : true);
};

const parsePageSize = (limit) => {
  const size = Number.parseInt(limit, 10);
  return Number.isInteger(size) && size > 0 ? Math.min(size, MAX_PAGE_SIZE) : null;
};

// Cursor for the lists sorted in memory: the sort time and id of the last
// complaint sent. It stays valid when that complaint is resolved or deleted
// before the next page is read.
const backlogCursor = (time, id) => `${time}_${id}`;
const parseBacklogCursor = (cursor) => {
  const [, time, id] = /^(\d+)_(.+)$/.exec(cursor || '') || [];
  return id ? { time: Number(time), id } : null;
};

// List complaints for the API.
//   - A student's own complaints, or a complaint ID search: one small query.
//   - status 'open' / 'overdue' / 'Pending' / 'In Progress': the open backlog,
//     newest first (overdue: the most overdue first).
//   - status 'Resolved' or no status: one page of history, newest first.
// With a `limit`, `nextCursor` is set when there may be more; send it back as
// `cursor` to get the next page.
// The remaining filters are applied in memory to what was read.
const list = async (options = {}) => {
  const { studentId, status, cursor } = options;
  const now = Date.now();
  const pageSize = parsePageSize(options.limit);
  const code = String(options.search || '').trim().toUpperCase();

  let query;
  let paged = false;
  if (studentId) {
    query = collection().where('studentId', '==', studentId).limit(SAFETY_CAP);
  } else if (COMPLAINT_ID_REGEX.test(code)) {
    query = collection().where('complaintId', '==', code).limit(1);
  } else if (status === 'open' || status === 'overdue') {
    query = collection().where('status', 'in', OPEN_STATUSES).limit(SAFETY_CAP);
  } else if (OPEN_STATUSES.includes(status)) {
    query = collection().where('status', '==', status).limit(SAFETY_CAP);
  } else {
    paged = true;
    // Resolved complaints have a resolvedAt date and open ones null, which sorts
    // last in descending order, so this lists the most recently resolved first.
    query = collection().orderBy(status === 'Resolved' ? 'resolvedAt' : 'createdAt', 'desc');
    if (isValidId(cursor)) {
      const cursorDoc = await collection().doc(cursor).get();
      if (cursorDoc.exists) query = query.startAfter(cursorDoc);
    }
    query = query.limit(pageSize || DEFAULT_PAGE_SIZE);
  }

  const scanned = (await query.get()).docs.map(fromDoc);
  const complaints = scanned.filter(matchesFilters(options, now));

  if (!paged) {
    const overdueFirst = status === 'overdue';
    const timeOf = overdueFirst ? dueAtOf : (c) => toMillis(c.createdAt);
    const compare = (a, b) => (overdueFirst ? a.time - b.time : b.time - a.time)
      || (a.id < b.id ? -1 : Number(a.id > b.id)); // same time: keep a fixed order
    const after = parseBacklogCursor(cursor);

    const rows = complaints
      .map((complaint) => ({ complaint, id: complaint.id, time: timeOf(complaint) }))
      .filter((row) => !after || compare(row, after) > 0)
      .sort(compare);
    const page = pageSize ? rows.slice(0, pageSize) : rows;
    const end = page.at(-1);
    return {
      complaints: page.map((row) => row.complaint),
      nextCursor: page.length < rows.length ? backlogCursor(end.time, end.id) : null,
    };
  }

  const last = scanned.at(-1);
  const nextCursor = scanned.length === (pageSize || DEFAULT_PAGE_SIZE)
    && !(status === 'Resolved' && last.status !== 'Resolved')
    ? last.id
    : null;

  return { complaints, nextCursor };
};

// Every open complaint (the working backlog).
const listOpen = async () => {
  const snapshot = await collection().where('status', 'in', OPEN_STATUSES).limit(SAFETY_CAP).get();
  return snapshot.docs.map(fromDoc);
};

const listRecent = async (count = 5) => {
  const snapshot = await collection().orderBy('createdAt', 'desc').limit(count).get();
  return snapshot.docs.map(fromDoc);
};

// Complaints whose `field` date is on or after `since` (e.g. raised or resolved recently).
const listSince = async (field, since) => {
  const snapshot = await collection().where(field, '>=', since).limit(SAFETY_CAP).get();
  return snapshot.docs.map(fromDoc);
};

const hasFeedback = (complaint) => Number.isInteger(complaint.feedback?.rating);

// Most recently rated complaints.
const listRated = async (max = 500) => {
  const snapshot = await collection().orderBy('feedback.submittedAt', 'desc').limit(max).get();
  return snapshot.docs.map(fromDoc).filter(hasFeedback);
};

const update = async (id, patch) => {
  await collection().doc(id).update(compact({ ...patch, updatedAt: new Date() }));
  return findById(id);
};

const remove = (id) => collection().doc(id).delete();

// Aggregation queries are billed as one read per 1,000 matching index entries,
// instead of one read per document.
const countWhere = async (field, value) => {
  const query = field ? collection().where(field, '==', value) : collection();
  const snapshot = await query.count().get();
  return snapshot.data().count;
};

const statusCounts = (complaints) => {
  const result = { total: complaints.length, pending: 0, inProgress: 0, resolved: 0 };
  complaints.forEach((complaint) => {
    if (complaint.status === 'Pending') result.pending += 1;
    if (complaint.status === 'In Progress') result.inProgress += 1;
    if (complaint.status === 'Resolved') result.resolved += 1;
  });
  return result;
};

const countByStatus = async () => {
  const [total, pending, inProgress, resolved] = await Promise.all([
    countWhere(),
    ...STATUSES.map((status) => countWhere('status', status)),
  ]);
  return { total, pending, inProgress, resolved };
};

// Same shape as the former MongoDB aggregation: [{ _id: name, count }], largest first.
const countByField = async (field, values) => {
  const counts = await Promise.all(values.map((value) => countWhere(field, value)));
  return values
    .map((value, index) => ({ _id: value, count: counts[index] }))
    .sort((a, b) => b.count - a.count);
};

const categoryCounts = () => countByField('category', CATEGORIES);
const hostelCounts = async () => {
  const counts = await countByField('hostelName', HOSTELS);
  return HOSTELS.map((hostel) => counts.find((entry) => entry._id === hostel));
};
const priorityCounts = () => countByField('priority', PRIORITIES);

const feedbackSummary = async () => {
  const snapshot = await collection()
    .where('feedback.rating', '>=', 1)
    .aggregate({ count: AggregateField.count(), average: AggregateField.average('feedback.rating') })
    .get();
  const { count, average } = snapshot.data();
  return { count, averageRating: average ? Math.round(average * 100) / 100 : 0 };
};

// Average days from report to resolution.
const averageResolutionDays = (complaints) => {
  const resolved = complaints.filter((c) => c.status === 'Resolved' && c.resolvedAt && c.createdAt);
  if (resolved.length === 0) return 0;
  const total = resolved.reduce((sum, c) => sum + (toMillis(c.resolvedAt) - toMillis(c.createdAt)), 0);
  return Math.round((total / resolved.length / DAY_MS) * 10) / 10;
};

const Complaint = {
  create,
  findById,
  list,
  listOpen,
  listRecent,
  listSince,
  listRated,
  update,
  remove,
  populate,
  openPeriod,
  isOpen,
  isOverdue,
  canReopen,
  dueAtOf,
  statusCounts,
  countByStatus,
  categoryCounts,
  hostelCounts,
  priorityCounts,
  feedbackSummary,
  averageResolutionDays,
  hasFeedback,
};

export default Complaint;
