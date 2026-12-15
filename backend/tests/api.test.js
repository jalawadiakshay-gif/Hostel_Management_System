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
for (const key of ['EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_FROM', 'FIREBASE_STORAGE_BUCKET', 'CRON_SECRET']) {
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
const { default: Complaint } = await import('../models/Complaint.js');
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
  return { status: response.status, headers: response.headers, data: await response.json() };
};

// Emails are printed (EMAIL_DEV_MODE) instead of sent; collect them during `action`.
const captureEmails = async (action) => {
  const emails = [];
  const original = console.log;
  console.log = (...args) => {
    const line = args.join(' ');
    if (line.includes('[EMAIL_DEV_MODE]')) emails.push(line);
    else original(...args);
  };
  try {
    const result = await action();
    return { result, emails };
  } finally {
    console.log = original;
  }
};

// Let an account request another code straight away (skips the one-minute wait).
const skipOtpCooldown = async (email) => {
  const user = await User.findByEmail(email);
  await User.update(user.id, { otpSentAt: new Date(Date.now() - 2 * 60 * 1000) });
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
  assert.equal(login.data.user.tokenVersion, undefined, 'internal fields must not be returned');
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

  // Parallel guesses are counted one by one: only five are ever compared.
  const otp = await User.issueOTP(user.id, 'verify');
  const wrongCode = otp === '000000' ? '111111' : '000000';
  const burst = await Promise.all(Array.from({ length: 8 }, () => (
    call('POST', '/api/auth/verify-otp', { body: { email, otp: wrongCode } })
  )));
  assert.ok(burst.every((r) => r.status === 400));
  assert.equal(burst.filter((r) => /attempt\(s\) left/.test(r.data.message)).length, 4);
  const afterBurst = await call('POST', '/api/auth/verify-otp', { body: { email, otp } });
  assert.equal(afterBurst.status, 400, 'the code is discarded after five wrong guesses');
});

test('verification codes are limited per account', async () => {
  const email = '01fe23bcs101@kletech.ac.in';
  await skipOtpCooldown(email);

  // A burst of parallel requests still sends only one code.
  const burst = await Promise.all(Array.from({ length: 4 }, () => call('POST', '/api/auth/register', { body: { email } })));
  assert.deepEqual(burst.map((r) => r.status).sort(), [200, 429, 429, 429]);

  const tooSoon = burst.find((r) => r.status === 429);
  assert.match(tooSoon.data.message, /wait \d+ seconds/);
  assert.ok(Number(tooSoon.headers.get('retry-after')) > 0);

  // Five codes in the current hour: the sixth must wait for the hour to pass.
  const user = await User.findByEmail(email);
  await User.update(user.id, {
    otpSentAt: new Date(Date.now() - 2 * 60 * 1000),
    otpWindowStart: new Date(Date.now() - 10 * 60 * 1000),
    otpSendCount: 5,
  });
  const hourly = await call('POST', '/api/auth/register', { body: { email } });
  assert.equal(hourly.status, 429);
  assert.match(hourly.data.message, /Too many codes/);

  await User.update(user.id, { otpWindowStart: new Date(Date.now() - 2 * 60 * 60 * 1000) });
  const nextHour = await call('POST', '/api/auth/register', { body: { email } });
  assert.equal(nextHour.status, 200, nextHour.data.message);
});

test('repeated wrong passwords lock the account for a while', async () => {
  const email = '01fe23bcs103@kletech.ac.in';
  const added = await call('POST', '/api/admin/students', {
    token: state.admin,
    body: { email, name: 'Lock Test', roomNumber: '301', block: 'C', hostelName: 'Sahyadri' },
  });
  assert.equal(added.status, 201, added.data.message);
  await completeRegistration(email, 'rightpass1');

  for (let i = 0; i < 4; i += 1) {
    const wrong = await call('POST', '/api/auth/login', { body: { email, password: 'wrongpass' } });
    assert.equal(wrong.status, 401);
  }
  const fifth = await call('POST', '/api/auth/login', { body: { email, password: 'wrongpass' } });
  assert.equal(fifth.status, 429);
  assert.match(fifth.data.message, /Too many failed attempts/);

  const whileLocked = await call('POST', '/api/auth/login', { body: { email, password: 'rightpass1' } });
  assert.equal(whileLocked.status, 429, 'the right password does not help while locked');

  const user = await User.findByEmail(email);
  await User.update(user.id, { lockedUntil: new Date(Date.now() - 1000) });
  const afterLock = await call('POST', '/api/auth/login', { body: { email, password: 'rightpass1' } });
  assert.equal(afterLock.status, 200, afterLock.data.message);

  const counterCleared = await call('POST', '/api/auth/login', { body: { email, password: 'wrongpass' } });
  assert.equal(counterCleared.status, 401, 'a successful login resets the failure count');

  // Parallel guesses cannot get past the lockout: after the first failure
  // above, four more passwords are checked and the rest are refused.
  const burst = await Promise.all(Array.from({ length: 10 }, () => (
    call('POST', '/api/auth/login', { body: { email, password: 'wrongpass' } })
  )));
  assert.equal(burst.filter((r) => r.status === 401).length, 3);
  assert.equal(burst.filter((r) => r.status === 429).length, 7);
  const stillLocked = await call('POST', '/api/auth/login', { body: { email, password: 'rightpass1' } });
  assert.equal(stillLocked.status, 429);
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

  const { result: created, emails: alerts } = await captureEmails(() => call('POST', '/api/complaints', {
    token: state.student,
    form: { title: 'Leaking tap', description: 'The bathroom tap leaks all night', category: 'Plumbing', priority: 'High' },
  }));
  assert.equal(created.status, 201, created.data.message);
  assert.ok(
    alerts.some((line) => line.includes('to warden@kletech.ac.in') && line.includes('[High priority]')),
    'administrators are emailed about a high-priority complaint',
  );
  assert.equal(created.data.complaint.isOverdue, false);
  assert.equal(
    new Date(created.data.complaint.dueAt).getTime() - new Date(created.data.complaint.createdAt).getTime(),
    24 * 60 * 60 * 1000,
    'high priority: fix within 24 hours',
  );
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

  // Another student can neither see nor change this complaint
  const other = await User.findByEmail('01fe23bcs101@kletech.ac.in');
  await User.update(other.id, { otpSentAt: null, otpSendCount: 0 }); // an earlier test used up the codes
  state.otherStudent = await completeRegistration('01fe23bcs101@kletech.ac.in', 'studpass2');
  const othersList = await call('GET', '/api/complaints', { token: state.otherStudent });
  assert.equal(othersList.data.count, 0);
  for (const [method, path, body] of [
    ['GET', ''],
    ['DELETE', '/withdraw'],
    ['PUT', '/reopen', { reason: 'It is leaking again' }],
    ['PUT', '/feedback', { rating: 1 }],
  ]) {
    const refused = await call(method, `/api/complaints/${state.complaintId}${path}`, { token: state.otherStudent, body });
    assert.equal(refused.status, 403, `${method} ${path || '/:id'} of another student`);
    assert.equal(refused.data.complaint, undefined);
  }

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
  const nrupatunga = staff.data.staff.find((m) => m.name === 'Sample Attendee 2');

  // Staff from another hostel cannot be assigned
  const wrongHostel = await call('PUT', `/api/complaints/${state.complaintId}/assign`, {
    token: state.admin, body: { staffId: added.data.staff.id },
  });
  assert.equal(wrongHostel.status, 400);

  const { result: assigned, emails } = await captureEmails(() => call('PUT', `/api/complaints/${state.complaintId}/assign`, {
    token: state.admin, body: { staffId: nrupatunga.id },
  }));
  assert.equal(assigned.status, 200, assigned.data.message);
  assert.ok(
    emails.some((line) => line.includes('to 01fe23bcs100@kletech.ac.in') && line.includes('Assigned to Sample Attendee 2')),
    'the student is emailed when staff are assigned',
  );
  assert.equal(assigned.data.complaint.status, 'In Progress');
  assert.equal(assigned.data.complaint.assignedTo.name, 'Sample Attendee 2');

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

test('deadlines, overdue flags, and priority triage', async () => {
  const before = await call('GET', `/api/complaints/${state.secondId}`, { token: state.admin });
  assert.equal(before.data.complaint.priority, 'Medium');
  assert.equal(
    new Date(before.data.complaint.dueAt).getTime() - new Date(before.data.complaint.createdAt).getTime(),
    72 * 60 * 60 * 1000,
  );

  const raised = await call('PUT', `/api/complaints/${state.secondId}/priority`, { token: state.admin, body: { priority: 'High' } });
  assert.equal(raised.status, 200, raised.data.message);
  assert.equal(
    new Date(raised.data.complaint.dueAt).getTime() - new Date(raised.data.complaint.createdAt).getTime(),
    24 * 60 * 60 * 1000,
    'the deadline moves with the priority',
  );
  assert.match(raised.data.complaint.history.at(-1).note, /Medium to High/);

  assert.equal((await call('PUT', `/api/complaints/${state.secondId}/priority`, { token: state.admin, body: { priority: 'High' } })).status, 400);
  assert.equal((await call('PUT', `/api/complaints/${state.secondId}/priority`, { token: state.admin, body: { priority: 'Urgent' } })).status, 400);
  assert.equal((await call('PUT', `/api/complaints/${state.secondId}/priority`, { token: state.student, body: { priority: 'Low' } })).status, 403);

  // Past its deadline, the complaint is overdue.
  await Complaint.update(state.secondId, { dueAt: new Date(Date.now() - 60 * 60 * 1000) });
  const overdue = await call('GET', '/api/complaints?status=overdue', { token: state.admin });
  assert.equal(overdue.data.count, 1);
  assert.equal(overdue.data.complaints[0].isOverdue, true);

  const open = await call('GET', '/api/complaints?status=open', { token: state.admin });
  assert.equal(open.data.count, 2);
});

test('complaint history is paged, and complaint IDs are found directly', async () => {
  const first = await call('GET', '/api/complaints?limit=1', { token: state.admin });
  assert.equal(first.data.count, 1);
  assert.ok(first.data.nextCursor);

  const second = await call('GET', `/api/complaints?limit=1&cursor=${first.data.nextCursor}`, { token: state.admin });
  assert.equal(second.data.count, 1);
  assert.notEqual(second.data.complaints[0].id, first.data.complaints[0].id);

  const third = await call('GET', `/api/complaints?limit=1&cursor=${second.data.nextCursor}`, { token: state.admin });
  assert.equal(third.data.count, 0);
  assert.equal(third.data.nextCursor, null);

  // The open and overdue lists are paged too: nothing is left out or repeated,
  // even when the last complaint of a page is resolved or deleted in between.
  const extra = [];
  for (let i = 0; i < 5; i += 1) {
    extra.push(await Complaint.create({
      studentId: state.studentId, studentName: 'Asha Rao', title: `Extra ${i}`, description: 'Paging', category: 'Other',
      priority: 'Low', hostelName: 'Nrupatunga', block: 'A', roomNumber: '204',
    }));
    // Two share a creation time, and all are overdue
    await Complaint.update(extra[i].id, { createdAt: new Date(Date.UTC(2026, 0, 1 + Math.min(i, 3))), dueAt: new Date(Date.UTC(2026, 0, 9 - i)) });
  }
  for (const status of ['open', 'overdue', 'Pending']) {
    const all = await call('GET', `/api/complaints?status=${status}`, { token: state.admin });
    assert.equal(all.data.nextCursor, null);
    const expected = all.data.complaints.map((c) => c.id);
    assert.ok(expected.length >= 5);
    const seen = [];
    let cursor = '';
    do {
      const page = await call('GET', `/api/complaints?status=${status}&limit=2&cursor=${cursor}`, { token: state.admin });
      assert.ok(page.data.count >= 1 && page.data.count <= 2);
      seen.push(...page.data.complaints.map((c) => c.id));
      cursor = page.data.nextCursor;
    } while (cursor);
    assert.deepEqual(seen, expected, status);
  }
  const overduePage = await call('GET', '/api/complaints?status=overdue&limit=1', { token: state.admin });
  assert.equal(overduePage.data.complaints[0].id, extra[4].id, 'the most overdue first');
  await Complaint.remove(extra[4].id);
  const afterDeleted = await call('GET', `/api/complaints?status=overdue&limit=1&cursor=${overduePage.data.nextCursor}`, { token: state.admin });
  assert.equal(afterDeleted.data.complaints[0].id, extra[3].id);
  await Promise.all(extra.slice(0, 4).map((c) => Complaint.remove(c.id)));

  const code = first.data.complaints[0].complaintId;
  const byId = await call('GET', `/api/complaints?search=${code.toLowerCase()}`, { token: state.admin });
  assert.equal(byId.data.count, 1);
  assert.equal(byId.data.complaints[0].complaintId, code);
});

test('public settings and security headers', async () => {
  const config = await call('GET', '/api/config');
  assert.equal(config.status, 200);
  assert.equal(config.data.config.photoUploads, false);
  assert.equal(config.data.config.reopenWindowDays, 7);

  const health = await call('GET', '/api/health');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.equal(health.headers.get('x-powered-by'), null);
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
  assert.equal(stats.students, 3);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.overdueComplaints[0].id, state.secondId);
  assert.equal(stats.highPriorityOpen, 1);
  assert.equal(stats.trend.length, 30);
  assert.deepEqual(stats.last30Days, { raised: 2, resolved: 1 });
  assert.equal(stats.trend.reduce((sum, day) => sum + day.raised, 0), 2);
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
  assert.equal(analytics.data.analytics.trend.length, 30);
  assert.equal(analytics.data.analytics.priority.find((p) => p._id === 'High').count, 2);

  const students = await call('GET', '/api/admin/students', { token: state.admin });
  const asha = students.data.students.find((s) => s.email === '01fe23bcs100@kletech.ac.in');
  assert.equal(asha.openComplaintCount, 1);

  const studentBlocked = await call('GET', '/api/admin/dashboard', { token: state.student });
  assert.equal(studentBlocked.status, 403);
});

test('students can reopen a recently resolved complaint', async () => {
  const path = `/api/complaints/${state.complaintId}/reopen`;
  assert.equal((await call('PUT', path, { token: state.admin, body: { reason: 'Still leaking' } })).status, 403);
  assert.equal((await call('PUT', path, { token: state.student, body: { reason: 'no' } })).status, 400);

  const { result: reopened, emails } = await captureEmails(() => call('PUT', path, {
    token: state.student, body: { reason: 'The tap started leaking again' },
  }));
  assert.equal(reopened.status, 200, reopened.data.message);
  const { complaint } = reopened.data;
  assert.equal(complaint.status, 'Pending');
  assert.equal(complaint.reopenCount, 1);
  assert.equal(complaint.resolvedAt, null);
  assert.equal(complaint.feedback.rating, null, 'the old rating no longer applies');
  assert.equal(complaint.canReopen, false);
  assert.match(complaint.history.at(-1).note, /started leaking again/);
  assert.ok(emails.some((line) => line.includes('to warden@kletech.ac.in') && line.includes('[Reopened]')));

  assert.equal((await call('PUT', path, { token: state.student, body: { reason: 'Again please' } })).status, 400, 'not resolved');

  const resolvedAgain = await call('PUT', `/api/complaints/${state.complaintId}/status`, {
    token: state.admin, body: { status: 'Resolved', note: 'Tap replaced' },
  });
  assert.equal(resolvedAgain.data.complaint.canReopen, true);

  // After the seven-day window a new complaint is needed instead.
  await Complaint.update(state.complaintId, { resolvedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) });
  const late = await call('PUT', path, { token: state.student, body: { reason: 'Leaking once more' } });
  assert.equal(late.status, 400);
  assert.match(late.data.message, /within 7 days/);
});

test('the daily summary job needs the cron secret', async () => {
  const path = '/api/cron/daily-digest';
  assert.equal((await call('GET', path)).status, 503, 'disabled without CRON_SECRET');

  process.env.CRON_SECRET = 'test-cron-secret';
  try {
    assert.equal((await call('GET', path)).status, 401);
    assert.equal((await call('GET', path, { token: 'wrong-secret' })).status, 401);

    const { result: run, emails } = await captureEmails(() => call('GET', path, { token: 'test-cron-secret' }));
    assert.equal(run.status, 200, run.data.message);
    assert.equal(run.data.sent, true);
    assert.equal(run.data.summary.open, 1);
    assert.equal(run.data.summary.overdue, 1);
    assert.ok(emails.some((line) => line.includes('to warden@kletech.ac.in') && line.includes('Daily summary')));
  } finally {
    delete process.env.CRON_SECRET;
  }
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

  const otherDevice = (await call('POST', '/api/auth/login', { body: { email, password: 'studpass1' } })).data.token;

  const changed = await call('PUT', '/api/auth/change-password', {
    token: state.student, body: { currentPassword: 'studpass1', newPassword: 'studpass2' },
  });
  assert.equal(changed.status, 200, changed.data.message);
  assert.ok(changed.data.token, 'the device that changed the password gets a new session');

  // Sessions issued before the change end; the new one works.
  assert.equal((await call('GET', '/api/auth/me', { token: otherDevice })).status, 401);
  assert.equal((await call('GET', '/api/auth/me', { token: state.student })).status, 401);
  assert.equal((await call('GET', '/api/auth/me', { token: changed.data.token })).status, 200);
  state.student = changed.data.token;

  await skipOtpCooldown(email);
  const forgot = await call('POST', '/api/auth/forgot-password', { body: { email } });
  assert.equal(forgot.status, 200, forgot.data.message);

  const user = await User.findByEmail(email);
  const otp = await User.issueOTP(user.id, 'reset');

  const wrongPurpose = await call('POST', '/api/auth/verify-otp', { body: { email, otp } });
  assert.equal(wrongPurpose.status, 400, 'a reset code cannot be used for registration');

  const reset = await call('POST', '/api/auth/reset-password', { body: { email, otp, password: 'studpass3' } });
  assert.equal(reset.status, 200, reset.data.message);
  assert.equal((await call('GET', '/api/auth/me', { token: state.student })).status, 401, 'a reset ends every session');

  const login = await call('POST', '/api/auth/login', { body: { email, password: 'studpass3' } });
  assert.equal(login.status, 200);
  state.student = login.data.token;
});

test('sign out on every device', async () => {
  const email = '01fe23bcs100@kletech.ac.in';
  const second = (await call('POST', '/api/auth/login', { body: { email, password: 'studpass3' } })).data.token;

  const out = await call('POST', '/api/auth/logout-all', { token: second });
  assert.equal(out.status, 200, out.data.message);
  assert.equal((await call('GET', '/api/auth/me', { token: second })).status, 401);
  assert.equal((await call('GET', '/api/auth/me', { token: state.student })).status, 401);

  // Logging out works even without a valid session (it only clears the cookie).
  assert.equal((await call('POST', '/api/auth/logout')).status, 200);

  state.student = (await call('POST', '/api/auth/login', { body: { email, password: 'studpass3' } })).data.token;
});

test('admin deletes a complaint and a student', async () => {
  const deleted = await call('DELETE', `/api/complaints/${state.complaintId}`, { token: state.admin });
  assert.equal(deleted.status, 200);

  const removed = await call('DELETE', `/api/admin/students/${state.studentId}`, { token: state.admin });
  assert.equal(removed.status, 200);

  const tokenOfRemoved = await call('GET', '/api/auth/me', { token: state.student });
  assert.equal(tokenOfRemoved.status, 401);
});
