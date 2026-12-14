# KLE Hostel Maintenance Portal — Project Report

14 December 2026

## Abstract

The KLE Hostel Maintenance Portal is a web application that replaces paper and phone-based maintenance requests in the KLE Technological University hostels. Students report problems such as leaks, electrical faults, or broken furniture, follow each complaint through a progress timeline, and rate the repair. Administrators manage the resident list, assign hostel staff, update statuses with notes that are emailed to the student, and track performance on a dashboard.

The system is built with React on the frontend and Node.js/Express on the backend, with **Firebase Cloud Firestore** as its only database (project `hostel-management-system-6c8f0`). In this review the database layer was migrated from MongoDB to Firestore, nine defects were fixed, and eight features were added. All 13 automated API tests pass, the frontend builds without lint errors, and the backend is connected to the live Firestore database.

## Introduction

**Problem.** Hostel maintenance requests are usually made in person or by phone to wardens and attendants. Requests get lost, students cannot see whether anyone is working on them, and the hostel office has no record of how many problems occur, how long repairs take, or how satisfied residents are.

**Objectives.**

1. Let each resident raise a complaint in under a minute, with category, priority, and an optional photo.
2. Show students the live status of every complaint and who is handling it.
3. Give administrators one place to triage, assign, and resolve complaints across five hostels: Sahyadri, Nrupatunga, Shambhavi, Shalamala, and Saraswati.
4. Restrict access to verified college accounts (`@kletech.ac.in`) that the hostel office has approved.
5. Collect feedback after each repair and report resolution time and ratings.

**Users.** Two roles use the system: *students* (hostel residents) and *administrators* (hostel office staff and wardens). Maintenance staff (managers and attendants) are records in the system, not login accounts.

## Technology stack

| Layer | Technology | Version | Purpose |
| --- | --- | --- | --- |
| Frontend | React | 19.2 | User interface |
| Frontend | Vite | 7.2 | Development server and production build |
| Frontend | React Router | 7.10 | Page routing and role-protected routes |
| Frontend | Tailwind CSS | 3.4 | Styling |
| Frontend | Axios | 1.13 | HTTP client with token handling |
| Backend | Node.js + Express | 22 / 4.18 | REST API |
| Backend | Firebase Admin SDK | 14.6 | Firestore and Storage access |
| Backend | jsonwebtoken, bcryptjs | 9.0 / 2.4 | Login tokens and password hashing |
| Backend | Nodemailer | 10.6 | Verification codes and status emails |
| Backend | Multer | 2.5 | Photo upload handling |
| Database | Firebase Cloud Firestore | — | All application data |
| File storage | Firebase Storage (optional), Cloudinary (optional) | — | Complaint photos |

## System architecture

The system has three tiers: a React single-page app in the browser, a Node.js/Express REST API, and Firebase services. The browser never connects to Firebase directly.

![System architecture](architecture.png)

Each request passes through the route, the JWT and role check, and a controller; the models are the only code that reads or writes Firestore. Email goes out through SMTP, and photos go to Firebase Storage when a bucket is configured (dashed: optional).

## Database design

All data lives in four Cloud Firestore collections in project `hostel-management-system-6c8f0`. Documents use Firestore auto-generated ids. Each query uses at most one equality filter, so no composite indexes are needed.

| Collection | Key fields | Notes |
| --- | --- | --- |
| `users` | email, name, role (`student` or `admin`), hostelName, block, roomNumber, branch, phoneNumber, password (bcrypt hash), isVerified, isPasswordSet, otp (hash), otpExpiry, otpPurpose, otpAttempts, createdAt, updatedAt | Email is unique; enforced in a transaction when an account is created |
| `complaints` | complaintId (`CMP-XXXXXXXX`), studentId, title, description, category, priority, hostelName, block, roomNumber, status, assignedToId, imageUrl, imageRef, imageProvider, feedback {rating, comment, submittedAt}, resolvedAt, history [{status, note, by, at}], createdAt, updatedAt | studentId and assignedToId reference `users` and `staff` |
| `staff` | name, role (`Manager` or `Attendee`), phone, shift, startTime, endTime, hostels [], specialization, isAvailable, notes, createdAt, updatedAt | hostels lists which hostels the person serves |
| `categories` | name, description, isActive, createdAt, updatedAt | Document id is the category name; complaint counts are computed when read |

**Fixed values.** Status: Pending, In Progress, Resolved. Priority: Low, Medium, High. Category: Plumbing, Electrical, Carpentry, Cleaning, Other.

**Access rules.** `firestore.rules` denies all direct client reads and writes. Only the backend, using the Firebase Admin SDK with a service account, touches the database.

## Modules and features

### Authentication module

- **Registration by invitation:** only residents on the hostel list can register. The student enters their college email, receives a 6-digit code, verifies it, and sets a password.
- **Login** for students and a separate admin login page.
- **Forgot password:** a reset code is emailed to registered accounts.
- **Change password** from the profile page.

### Student module

| Page | What the student can do |
| --- | --- |
| Dashboard | See totals (pending, in progress, resolved) and the five latest complaints |
| Raise Complaint | Submit title, description, category, priority, and an optional photo (JPEG, PNG, GIF, WebP, up to 5 MB); room and hostel come from the profile |
| My Complaints | Filter own complaints by status and category |
| Complaint details | Read full details, the assigned staff member, and a progress timeline with office notes; withdraw a pending, unassigned complaint |
| Staff | See managers and attendants on shift now for their hostel, with phone numbers |
| Feedback | Rate resolved complaints from 1 to 5 stars with a comment |
| Profile | Update name, phone, hostel, block, and room; change password |

### Administrator module

| Page | What the administrator can do |
| --- | --- |
| Dashboard | Complaint totals, complaints by category, students, staff on duty, average resolution time, open high-priority count, feedback average |
| Complaints | Search and filter by status, category, priority, and hostel; assign staff who serve that hostel; change status with an optional note emailed to the student; delete; export to CSV |
| Students | Add one student, import a pasted list, edit details, remove; see who has registered and each student's complaint count |
| Staff | Add, edit, and delete staff; set shifts, hostels, and specialisation; mark on leave; load the default staff list |
| Categories | See complaint counts per category |
| Feedback | Ratings distribution, average rating, and every comment |

### Notifications

Emails are sent for verification codes, password reset codes, and every status change (with the office note, when given).

## API reference

The REST API is served under `/api`. Protected routes need a `Bearer` token from login. Every response has `success` and, on error, `message`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | /auth/register | Public | Send a verification code to a listed resident |
| POST | /auth/verify-otp | Public | Verify the code; returns a 10-minute password-setup token |
| POST | /auth/set-password | Public (setup token) | Set the first password and log in |
| POST | /auth/login | Public | Log in with email and password |
| POST | /auth/forgot-password | Public | Email a password reset code |
| POST | /auth/reset-password | Public | Reset the password with the code |
| GET | /auth/me | Logged in | Current user |
| PUT | /auth/profile | Logged in | Update profile |
| PUT | /auth/change-password | Logged in | Change password |
| POST | /auth/logout | Logged in | Clear the login cookie |
| GET | /complaints | Logged in | List (students: own only); filters status, category, priority, hostel, search, limit |
| GET | /complaints/stats | Logged in | Status totals |
| GET | /complaints/:id | Owner or admin | One complaint with history |
| POST | /complaints | Student | Create (multipart, optional `image`) |
| PUT | /complaints/:id/feedback | Owner | Rate a resolved complaint |
| DELETE | /complaints/:id/withdraw | Owner | Withdraw a pending, unassigned complaint |
| PUT | /complaints/:id/status | Admin | Change status, optional note |
| PUT | /complaints/:id/assign | Admin | Assign an available staff member serving that hostel |
| DELETE | /complaints/:id | Admin | Delete |
| GET | /staff, /staff/:id | Logged in | List or read staff |
| GET | /staff/available | Logged in | Available staff (students: their hostel only) |
| POST, PUT, DELETE | /staff, /staff/:id | Admin | Add, update, delete staff |
| PUT | /staff/:id/availability | Admin | Mark available or on leave |
| POST | /staff/initialize | Admin | Load the default staff list once |
| GET | /admin/dashboard | Admin | Dashboard statistics |
| GET | /admin/analytics | Admin | 30-day trend, priorities, average resolution, oldest open |
| GET, POST | /admin/students | Admin | List or add students |
| POST | /admin/students/bulk | Admin | Import up to 500 students |
| PUT, DELETE | /admin/students/:id | Admin | Update or remove a student |
| GET | /admin/categories | Admin | Categories with counts |
| POST | /admin/categories/initialize | Admin | Create missing default categories |
| GET | /admin/feedback | Admin | All rated complaints |
| GET | /health | Public | Health check |

## Security

- **Approved accounts only.** Registration works only for `@kletech.ac.in` emails that an administrator has added. Admin accounts must match `ADMIN_EMAIL` or start with `admin@`.
- **Passwords** are hashed with bcrypt (10 salt rounds) and never returned by the API.
- **One-time codes** are 6 digits from a cryptographic random source, stored as bcrypt hashes, valid for 10 minutes, tied to one purpose (verify or reset), and discarded after 5 wrong attempts.
- **Tokens.** Login issues a JWT valid for 30 days (header or `httpOnly` cookie). The password-setup token lasts 10 minutes and cannot call protected routes.
- **Role checks** on every protected route; students can read and change only their own complaints.
- **Database rules** deny all direct client access to Firestore and Storage; only the backend's service account can read or write.
- **Uploads** accept only image types up to 5 MB, saved under random file names; the local temporary file is deleted after upload.
- **Input validation** on every write (lengths, enums, phone format, time format), HTML escaping in emails, and CSV export guarded against spreadsheet formula injection.
- **Secrets** (`backend/.env`, `backend/serviceAccountKey.json`) are excluded from git.

## Work done in this review

The review on 14 December 2026 covered every backend and frontend source file. MongoDB was removed completely and Firestore is now the only database. The API's response format did not change, so existing pages kept working.

### Migration to Firebase

- Removed `mongoose`, the MongoDB connection module, and `MONGO_URI`; added `firebase-admin` 14.6.
- Rewrote the four data models (users, complaints, staff, categories) for Firestore, including references between complaints, students, and staff.
- Added Firebase project files: `.firebaserc`, `firebase.json` (emulator settings), `firestore.rules`, `storage.rules`, `firestore.indexes.json`.
- Credentials come from a service account file, an inline key, or key fields; the server checks them at startup and explains what to set if they are missing.
- Complaint photos go to Firebase Storage when a bucket is configured; Cloudinary remains an optional alternative for the free plan.
- Split the server into `app.js` (routes) and `server.js` (startup), and the seed script now writes to Firestore.

### Defects fixed

| Defect | Effect before the fix |
| --- | --- |
| Feedback list query matched complaints with an empty rating | Admin feedback page and dashboard counted complaints that had no feedback |
| Profile hostel change was ignored by the server | Students could not correct their hostel |
| No way to add residents except a one-student seed script | New students could never register |
| No password recovery | A forgotten password locked the account permanently |
| One-time codes stored in plain text with unlimited guesses | A code could be brute-forced |
| Status update crashed if the student account was deleted | Admin could not change those complaints |
| Admin profile showed hostel, block, and room fields | Confusing, unused fields for administrators |
| Staff fields (role, time, hostel) were not validated | Bad data could be saved |
| 15 lint errors in the frontend | Code quality checks failed |

### Features added

1. **Students page** for administrators: add, import a pasted list, edit, remove, see registration status.
2. **Forgot password** and **change password**.
3. **Progress timeline** on each complaint, with notes from the office.
4. **Status notes** emailed to the student with each status change.
5. **Withdraw** a pending complaint.
6. **Priority** badge and filter, and **CSV export** on the admin complaints page.
7. **Dashboard** additions: average resolution time and open high-priority complaints.
8. **Development email mode** that prints codes to the console when SMTP is not set up.

## Testing and verification

All 13 automated API tests pass, the frontend production build succeeds, ESLint reports no errors, and the backend runs against the live Firestore database.

| Test | Result |
| --- | --- |
| Health check and unknown routes | Pass |
| Registration limited to listed residents and college emails | Pass |
| Admin account registers and logs in; wrong password rejected | Pass |
| Admin adds a student, duplicate rejected, list import with 1 added and 3 rejected | Pass |
| Wrong code rejected and locked after 5 attempts | Pass |
| Student registers, updates profile, raises complaints; invalid category and admin create rejected | Pass |
| Listing, filters, search, access control, statistics | Pass |
| Staff initialise, add, validation, assignment by hostel, availability, delete | Pass |
| Status change with note and history; feedback once, only after resolution | Pass |
| Dashboard, categories, analytics; students blocked from admin routes | Pass |
| Withdraw only own pending complaints | Pass |
| Change password, forgot password, reset password | Pass |
| Delete complaint and student; removed student's token rejected | Pass |

**How the tests run.** `npm test` uses an in-memory stand-in for Firestore, so it needs no setup. `npm run test:emulator` runs the same tests against the official Firestore emulator; that needs Java 21, and the review machine has Java 17, so it was not run.

**Live checks on 14 December 2026.** With the service account key in place:

- `npm run seed` connected to Cloud Firestore and created the admin account (`admin@kletech.ac.in`) and the five categories.
- `npm run dev` started the API on port 5000; `/api/health` answered successfully.
- A verification code request for the admin account succeeded, and a request for an email not on the hostel list was correctly refused.

**Other checks.** The server refuses to start, with a clear message, when the JWT secret or Firebase credentials are missing. The frontend production build completes (main script 522 kB, 143 kB compressed). ESLint shows 0 errors and 11 advisory warnings about the data-loading pattern.

## Setup and deployment

Node.js 20.19 or newer is required. Steps 1–4 are already done on the development machine.

1. **Create Firestore** in the [Firebase console](https://console.firebase.google.com/project/hostel-management-system-6c8f0/firestore). *(Done.)*
2. **Service account key** saved as `backend/serviceAccountKey.json`. Keep it secret; git ignores it. *(Done.)*
3. **Backend configuration** in `backend/.env`: generated `JWT_SECRET`, `ADMIN_EMAIL=admin@kletech.ac.in`, and `EMAIL_DEV_MODE=true`. *(Done; SMTP values still to be filled in for real email delivery.)*
4. **Seed and start:** `npm run seed`, then `npm run dev` in `backend`. *(Done.)*
5. **Start the frontend:** in `frontend`, run `npm install`, copy `.env.example` to `.env`, then `npm run dev` and open `http://localhost:5173`.
6. **First use.** Verify the admin email at `/admin/register` (with `EMAIL_DEV_MODE` the code appears in the backend console) and set a password. Add residents on the **Students** page, load staff on the **Staff** page, then students register at `/register`.
7. **Email delivery.** Set `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` (for example a Gmail app password) and set `EMAIL_DEV_MODE=false`.
8. **Optional.** Deploy the security rules with `firebase deploy --only firestore:rules`. For photos, set `FIREBASE_STORAGE_BUCKET` (Blaze plan) or the Cloudinary keys.

**Production.** Build the frontend with `npm run build` and host the `dist` folder (for example on Firebase Hosting). Set `VITE_API_URL` to the deployed API address and `FRONTEND_URL` on the backend to the site's address. Run the backend on any Node.js host with `NODE_ENV=production`, where `EMAIL_DEV_MODE` is ignored.

## Limitations and future work

**Current limitations**

- Complaint lists are filtered and sorted in the server's memory, which suits a few thousand complaints; very large volumes would need Firestore indexes and pagination.
- Photo uploads need either the Firebase Blaze plan or a Cloudinary account.
- Maintenance staff do not log in; administrators update status on their behalf.
- The login token lasts 30 days and cannot be revoked early, except by removing the account.
- Until SMTP is configured, codes and notifications are printed to the backend console instead of emailed.

**Possible enhancements**

- A staff login so attendants can update their own assigned jobs.
- Push or SMS notifications in addition to email.
- Charts of the 30-day trend that the analytics API already returns.
- Automatic escalation of high-priority complaints left open for more than a set time.
- Spreadsheet (CSV file) upload for the student list, in addition to pasting.

## Conclusion

The portal now runs entirely on Firebase Cloud Firestore and covers the full complaint cycle, from approved registration through assignment, resolution, and feedback. It was migrated from MongoDB without changing the API, nine defects were fixed, eight features were added, all 13 API tests pass, and the backend is running against the live Firestore database. The remaining step for real use is to add SMTP settings so codes and notifications are emailed.
