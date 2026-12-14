// End-to-end API tests.
//   npm test               -> in-memory Firestore stand-in (no setup needed)
//   npm run test:emulator  -> real Firestore emulator (needs the Firebase CLI and Java 21+)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.EMAIL_DEV_MODE = 'true';
process.env.ADMIN_EMAIL = 'warden@kletech.ac.in';
process.env.FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'hostel-management-system-6c8f0';
for (const key of ['EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_FROM', 'FIREBASE_STORAGE_BUCKET', 'CLOUDINARY_CLOUD_NAME']) {
  delete process.env[key];
}

const useEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const firebase = await import('../config/firebase.js');
if (!useEmulator) {
  const { createFakeFirestore } = await import('./support/fakeFirestore.js');
  firebase.setDbForTesting(createFakeFirestore());
}

const { default: app } = await import('../app.js');
const { default: User } = await import('../models/User.js');
const { default: Category } = await import('../models/Category.js');

let server;
let base;

const call = async (method, path, { token, body, form } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) {
    payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await fetch(`${base}${path}`, { method, headers, body: payload });
  return { status: response.status, data: await response.json() };
};

// Register an existing (pre-approved) account and return a login token.
const completeRegistration = async (email, password) => {
  const requested = await call('POST', '/api/auth/register', { body: { email } });
  assert.equal(requested.status, 200, requested.data.message);

  const user = await User.findByEmail(email);
  const otp = await User.issueOTP(user.id, 'verify'); // codes are stored hashed; issue a known one
  const verified = await call('POST', '/api/auth/verify-otp', { body: { email, otp } });
  assert.equal(verified.status, 200, verified.data.message);

  const set = await call('POST', '/api/auth/set-password', {
    body: { email, password, setupToken: verified.data.setupToken },
  });
  assert.equal(set.status, 200, set.data.message);
  assert.equal(set.data.user.password, undefined, 'password hash must not be returned');
  return set.data.token;
};

before(async () => {
  if (useEmulator) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
      { method: 'DELETE' },
    );
  }
  await firebase.connectDB();
  await Category.initializeCategories();
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => {
  server.close(resolve);
}));

const state = {};

test('health and unknown routes', async () => {
  assert.equal((await call('GET', '/api/health')).status, 200);
  assert.equal((await call('GET', '/api/nope')).status, 404);
});

test('registration is limited to residents on the hostel list', async () => {
  const notListed = await call('POST', '/api/auth/register', { body: { email: 'stranger@kletech.ac.in' } });
  assert.equal(notListed.status, 403);
  const badDomain = await call('POST', '/api/auth/register', { body: { email: 'someone@gmail.com' } });
  assert.equal(badDomain.status, 400);
});

test('admin account registers and logs in', async () => {
  await User.create({ email: 'warden@kletech.ac.in', name: 'Hostel Warden', role: 'admin' });
  await completeRegistration('warden@kletech.ac.in', 'adminpass1');

  const login = await call('POST', '/api/auth/login', { body: { email: 'warden@kletech.ac.in', password: 'adminpass1' } });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, 'admin');
  state.admin = login.data.token;

  const wrong = await call('POST', '/api/auth/login', { body: { email: 'warden@kletech.ac.in', password: 'nope123' } });
  assert.equal(wrong.status, 401);
});

test('admin manages the student list', async () => {
  const added = await call('POST', '/api/admin/students', {
    token: state.admin,
    body: { email: '01fe23bcs100@kletech.ac.in', name: 'Asha Rao', roomNumber: '204', block: 'A', hostelName: 'Nrupatunga' },
  });
  assert.equal(added.status, 201, added.data.message);
  state.studentId = added.data.student.id;

  const duplicate = await call('POST', '/api/admin/students', {
    token: state.admin,
    body: { email: '01fe23bcs100@kletech.ac.in', name: 'Asha Rao', roomNumber: '204', block: 'A', hostelName: 'Nrupatunga' },
  });
  assert.equal(duplicate.status, 409);

  const bulk = await call('POST', '/api/admin/students/bulk', {
    token: state.admin,
    body: {
      students: [
        { email: '01fe23bcs101@kletech.ac.in', name: 'Ravi K', roomNumber: '105', block: 'B', hostelName: 'Sahyadri' },
        { email: '01fe23bcs100@kletech.ac.in', name: 'Dup', roomNumber: '1', block: 'A', hostelName: 'Nrupatunga' },
        { email: 'bad@gmail.com', name: 'Bad', roomNumber: '1', block: 'A', hostelName: 'Nrupatunga' },
        { email: '01fe23bcs102@kletech.ac.in', name: 'No Hostel', roomNumber: '1', block: 'A', hostelName: 'Unknown' },
      ],
    },
  });
  assert.equal(bulk.status, 200);
  assert.equal(bulk.data.added, 1);
  assert.equal(bulk.data.failed, 3);

  const list = await call('GET', '/api/admin/students', { token: state.admin });
  assert.equal(list.data.count, 2);
  assert.ok(list.data.students.every((s) => s.password === undefined && s.otp === undefined));
});

test('student OTP rejects wrong codes and locks after too many attempts', async () => {
  const email = '01fe23bcs101@kletech.ac.in';
  const user = await User.findByEmail(email);
  await User.issueOTP(user.id, 'verify');
  for (let i = 0; i < 4; i += 1) {
    const r = await call('POST', '/api/auth/verify-otp', { body: { email, otp: '000000' } });
    assert.equal(r.status, 400);
  }
  const locked = await call('POST', '/api/auth/verify-otp', { body: { email, otp: '000000' } });
  assert.match(locked.data.message, /Too many/);
});

test('student registers, updates profile, and raises complaints', async () => {
  state.student = await completeRegistration('01fe23bcs100@kletech.ac.in', 'studpass1');

  const me = await call('GET', '/api/auth/me', { token: state.student });
  assert.equal(me.data.user.hostelName, 'Nrupatunga');

  const profile = await call('PUT', '/api/auth/profile', {
    token: state.student,
    body: { phoneNumber: '9876543210', roomNumber: '205', hostelName: 'Nrupatunga' },
  });
  assert.equal(profile.status, 200, profile.data.message);
  assert.equal(profile.data.user.roomNumber, '205');

  const badHostel = await call('PUT', '/api/auth/profile', { token: state.student, body: { hostelName: 'Mars' } });
  assert.equal(badHostel.status, 400);

  const created = await call('POST', '/api/complaints', {
    token: state.student,
    form: { title: 'Leaking tap', description: 'The bathroom tap leaks all night', category: 'Plumbing', priority: 'High' },
  });
  assert.equal(created.status, 201, created.data.message);
  assert.match(created.data.complaint.complaintId, /^CMP-[0-9A-F]{8}$/);
  assert.equal(created.data.complaint.student.name, 'Asha Rao');
  assert.equal(created.data.complaint.roomNumber, '205');
  state.complaintId = created.data.complaint.id;

  const second = await call('POST', '/api/complaints', {
    token: state.student,
    form: { title: 'Fan noise', description: 'Ceiling fan makes noise', category: 'Electrical' },
  });
  assert.equal(second.status, 201);
  state.secondId = second.data.complaint.id;

  const invalid = await call('POST', '/api/complaints', {
    token: state.student,
    form: { title: 'x', description: 'y', category: 'Gardening' },
  });
  assert.equal(invalid.status, 400);

  const adminCannotCreate = await call('POST', '/api/complaints', {
    token: state.admin,
    form: { title: 'x', description: 'y', category: 'Other' },
  });
  assert.equal(adminCannotCreate.status, 403);
});

test('complaint listing, filtering, search, and access control', async () => {
  const mine = await call('GET', '/api/complaints', { token: state.student });
  assert.equal(mine.data.count, 2);

  const filtered = await call('GET', '/api/complaints?category=Plumbing', { token: state.admin });
  assert.equal(filtered.data.count, 1);

  const searched = await call('GET', '/api/complaints?search=FAN', { token: state.admin });
  assert.equal(searched.data.count, 1);

  const one = await call('GET', `/api/complaints/${state.complaintId}`, { token: state.student });
  assert.equal(one.status, 200);
  assert.equal(one.data.complaint.history.length, 1);

  const missing = await call('GET', '/api/complaints/does-not-exist', { token: state.admin });
  assert.equal(missing.status, 404);

  const stats = await call('GET', '/api/complaints/stats', { token: state.student });
  assert.deepEqual(stats.data.stats, { total: 2, pending: 2, inProgress: 0, resolved: 0 });

  const noToken = await call('GET', '/api/complaints');
  assert.equal(noToken.status, 401);
});

test('admin manages staff and assigns a complaint', async () => {
  const init = await call('POST', '/api/staff/initialize', { token: state.admin });
  assert.equal(init.status, 201);
  assert.equal(init.data.count, 8);

  const again = await call('POST', '/api/staff/initialize', { token: state.admin });
  assert.equal(again.status, 400);

  const added = await call('POST', '/api/staff', {
    token: state.admin,
    body: { name: 'Test Plumber', role: 'Attendee', phone: '9876501234', shift: '09:00 AM - 05:00 PM', startTime: '09:00', endTime: '17:00', hostels: ['Sahyadri'], specialization: 'Plumbing' },
  });
  assert.equal(added.status, 201, added.data.message);

  const badPhone = await call('POST', '/api/staff', {
    token: state.admin,
    body: { name: 'Bad Phone', role: 'Attendee', phone: '123', shift: 'x', startTime: '09:00', endTime: '17:00' },
  });
  assert.equal(badPhone.status, 400);

  const staff = await call('GET', '/api/staff', { token: state.admin });
  assert.equal(staff.data.count, 9);
  const nrupatunga = staff.data.staff.find((m) => m.name === 'Venkatesh Lingaraddi');

  // Staff from another hostel cannot be assigned
  const wrongHostel = await call('PUT', `/api/complaints/${state.complaintId}/assign`, {
    token: state.admin, body: { staffId: added.data.staff.id },
  });
  assert.equal(wrongHostel.status, 400);

  const assigned = await call('PUT', `/api/complaints/${state.complaintId}/assign`, {
    token: state.admin, body: { staffId: nrupatunga.id },
  });
  assert.equal(assigned.status, 200, assigned.data.message);
  assert.equal(assigned.data.complaint.status, 'In Progress');
  assert.equal(assigned.data.complaint.assignedTo.name, 'Venkatesh Lingaraddi');

  const toggled = await call('PUT', `/api/staff/${added.data.staff.id}/availability`, {
    token: state.admin, body: { isAvailable: false, notes: 'On leave' },
  });
  assert.equal(toggled.data.staff.isAvailable, false);

  const available = await call('GET', '/api/staff/available', { token: state.student });
  assert.ok(available.data.staff.total > 0);
  assert.ok([...available.data.staff.managers, ...available.data.staff.attendees]
    .every((m) => m.hostels.some((h) => h.toLowerCase().startsWith('nrupatunga'))));

  const removed = await call('DELETE', `/api/staff/${added.data.staff.id}`, { token: state.admin });
  assert.equal(removed.status, 200);

  const studentCannotAdd = await call('POST', '/api/staff', { token: state.student, body: {} });
  assert.equal(studentCannotAdd.status, 403);
});

test('status updates, history notes, and feedback', async () => {
  const early = await call('PUT', `/api/complaints/${state.complaintId}/feedback`, {
    token: state.student, body: { rating: 5 },
  });
  assert.equal(early.status, 400);

  const resolved = await call('PUT', `/api/complaints/${state.complaintId}/status`, {
    token: state.admin, body: { status: 'Resolved', note: 'Washer replaced' },
  });
  assert.equal(resolved.status, 200, resolved.data.message);
  assert.ok(resolved.data.complaint.resolvedAt);
  assert.equal(resolved.data.complaint.history.at(-1).note, 'Washer replaced');
  assert.equal(resolved.data.complaint.history.length, 3);

  const feedback = await call('PUT', `/api/complaints/${state.complaintId}/feedback`, {
    token: state.student, body: { rating: 4, comment: 'Quick fix, thanks' },
  });
  assert.equal(feedback.status, 200, feedback.data.message);

  const twice = await call('PUT', `/api/complaints/${state.complaintId}/feedback`, {
    token: state.student, body: { rating: 5 },
  });
  assert.equal(twice.status, 400);

  const all = await call('GET', '/api/admin/feedback', { token: state.admin });
  assert.equal(all.data.count, 1, 'only complaints with a rating are listed');
  assert.equal(all.data.feedback[0].feedback.rating, 4);
});

test('admin dashboard, categories, and analytics', async () => {
  const dashboard = await call('GET', '/api/admin/dashboard', { token: state.admin });
  assert.equal(dashboard.status, 200);
  const { stats } = dashboard.data;
  assert.deepEqual(stats.complaints, { total: 2, pending: 1, inProgress: 0, resolved: 1 });
  assert.equal(stats.students, 2);
  assert.equal(stats.staff.total, 8);
  assert.equal(stats.feedback.count, 1);
  assert.equal(stats.feedback.averageRating, 4);
  assert.equal(stats.recentComplaints.length, 2);
  assert.ok(stats.categories.some((c) => c._id === 'Plumbing' && c.count === 1));

  const categories = await call('GET', '/api/admin/categories', { token: state.admin });
  assert.equal(categories.data.count, 5);
  assert.equal(categories.data.categories.find((c) => c.name === 'Plumbing').complaintCount, 1);

  const analytics = await call('GET', '/api/admin/analytics', { token: state.admin });
  assert.equal(analytics.status, 200);
  assert.ok(analytics.data.analytics.trend.length > 0);

  const studentBlocked = await call('GET', '/api/admin/dashboard', { token: state.student });
  assert.equal(studentBlocked.status, 403);
});

test('students can withdraw only their own pending complaints', async () => {
  const resolved = await call('DELETE', `/api/complaints/${state.complaintId}/withdraw`, { token: state.student });
  assert.equal(resolved.status, 400);

  const withdrawn = await call('DELETE', `/api/complaints/${state.secondId}/withdraw`, { token: state.student });
  assert.equal(withdrawn.status, 200, withdrawn.data.message);
});

test('password change and reset', async () => {
  const email = '01fe23bcs100@kletech.ac.in';
  const wrong = await call('PUT', '/api/auth/change-password', {
    token: state.student, body: { currentPassword: 'nope99', newPassword: 'another1' },
  });
  assert.equal(wrong.status, 401);

  const changed = await call('PUT', '/api/auth/change-password', {
    token: state.student, body: { currentPassword: 'studpass1', newPassword: 'studpass2' },
  });
  assert.equal(changed.status, 200, changed.data.message);

  const forgot = await call('POST', '/api/auth/forgot-password', { body: { email } });
  assert.equal(forgot.status, 200, forgot.data.message);

  const user = await User.findByEmail(email);
  const otp = await User.issueOTP(user.id, 'reset');

  const wrongPurpose = await call('POST', '/api/auth/verify-otp', { body: { email, otp } });
  assert.equal(wrongPurpose.status, 400, 'a reset code cannot be used for registration');

  const reset = await call('POST', '/api/auth/reset-password', { body: { email, otp, password: 'studpass3' } });
  assert.equal(reset.status, 200, reset.data.message);

  const login = await call('POST', '/api/auth/login', { body: { email, password: 'studpass3' } });
  assert.equal(login.status, 200);
});

test('admin deletes a complaint and a student', async () => {
  const deleted = await call('DELETE', `/api/complaints/${state.complaintId}`, { token: state.admin });
  assert.equal(deleted.status, 200);

  const removed = await call('DELETE', `/api/admin/students/${state.studentId}`, { token: state.admin });
  assert.equal(removed.status, 200);

  const tokenOfRemoved = await call('GET', '/api/auth/me', { token: state.student });
  assert.equal(tokenOfRemoved.status, 401);
});
