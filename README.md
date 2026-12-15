# KLE Hostel Maintenance Portal

A web application where hostel students report and track maintenance complaints, and administrators manage residents, assign staff, update statuses, and review feedback. All data is stored in **Firebase Cloud Firestore** (project `hostel-management-system-6c8f0`).

## Features

**Students**
- Register with a college email (`@kletech.ac.in`) using an emailed one-time code, then set a password.
- Forgot-password reset by emailed code, and password change from the profile page.
- Raise complaints with category, priority, and an optional photo (the photo field appears only when photo storage is configured).
- Track complaints with a progress timeline that includes notes from the hostel office, the target fix time, and an **Overdue** badge when it passes.
- Emails when staff are assigned and whenever the status changes, with a link to the complaint.
- **Reopen** a resolved complaint within 7 days if the problem is back (up to twice), with a reason.
- Withdraw a complaint while it is still pending and unassigned.
- See the staff on duty for their hostel, and rate resolved complaints.
- **Sign out on all devices** from the profile page.

**Administrators**
- Dashboard with complaint totals, an **Overdue** count, a 30-day chart of complaints raised and resolved (with a table view), a *Needs attention* list of the most overdue complaints, average resolution time over 30 days, and the feedback summary.
- Target fix times by priority: **High 24 hours, Medium 3 days, Low 7 days**. Change a complaint's priority (triage) and its deadline moves with it.
- A work queue: complaints open on **Open** (pending and in progress) by default, with **Overdue**, **Resolved**, and **All** views; history loads a page at a time. Filter by category, priority, hostel, or text; a full complaint ID is found directly. Export to CSV.
- Assign staff who serve the complaint's hostel; change status with an optional note that is emailed to the student.
- Email alerts for every new **High**-priority complaint and every reopened complaint, and an optional **daily summary** email (open, overdue, and the last 24 hours).
- Manage the student list: add one student, import a CSV file or a pasted list, edit details, or remove a student; see each student's open complaints. Only listed residents can register.
- Manage staff (shifts, hostels, availability), view categories, and read feedback.

**Security**
- JWT authentication with role-based access (student / admin). Sessions last 7 days; changing or resetting a password, or **Sign out on all devices**, ends every earlier session.
- One-time codes are stored hashed, expire after 10 minutes, and are discarded after 5 wrong attempts. Each account can request one code a minute and five an hour, so nobody can flood a mailbox.
- Five wrong passwords lock the account for 15 minutes (a password reset unlocks it). Limits are per account rather than per IP address, because a whole campus can share one address. Each limit is checked and updated in one Firestore transaction, and a login attempt is counted before the password is compared, so a burst of parallel requests cannot get past them.
- Passwords are hashed with bcrypt. Firestore security rules deny all direct client access; only the backend (Firebase Admin SDK) reads and writes data.
- Security headers on every response (Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy; Helmet on the API), and `Cache-Control: no-store` on API responses.
- A missing required setting (for example `JWT_SECRET`) makes the API answer 503 with a clear log message instead of failing unpredictably.

**Performance and cost**
- Totals on the dashboard and categories page use Firestore aggregation queries (about one read each) instead of reading every complaint; lists read only the open backlog, the last 30 days, or one page of history. This keeps the app within the Firestore free tier as complaints accumulate.
- The API runs in Vercel's Mumbai region (`bom1`), next to the Firestore database (`asia-south1`).
- Pages load on demand (code splitting), and hashed assets are cached for a year.

## Technology

- Frontend: React 19, Vite 7, React Router 7, Tailwind CSS, Axios.
- Backend: Node.js, Express, Firebase Admin SDK, JWT, Nodemailer, Multer, Helmet.
- Database: Firebase Cloud Firestore.
- Photo storage: Firebase Storage (optional, needs the Blaze plan).

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 7).
- The Firebase project with Cloud Firestore created, and a service account key.
- SMTP credentials (for example a Gmail app password) for verification codes and status emails.

## Setup

### 1. Create the Firestore database (one time)

1. Open the [Firebase console](https://console.firebase.google.com/project/hostel-management-system-6c8f0/firestore) for the project.
2. Choose **Build → Firestore Database → Create database**. Pick a location close to the users (for example `asia-south1`, Mumbai; it cannot be changed later) and start in **production mode**.
3. Go to **Project settings → Service accounts → Generate new private key**. Save the downloaded file as `backend/serviceAccountKey.json`. This file is a secret: it is listed in `.gitignore` and must never be committed or shared.
4. Optional: deploy the locked-down security rules from the repository root with `firebase deploy --only firestore:rules`.

### 2. Configure and start the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env`:

- `JWT_SECRET`: a long random string.
- `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` (already in the template).
- `ADMIN_EMAIL` and `SEED_ADMIN_EMAIL`: the administrator's email address.
- `EMAIL_*`: SMTP settings. For local testing without SMTP, set `EMAIL_DEV_MODE=true` and the codes are printed in the backend console.

Create the admin account and the default categories, then start the API:

```powershell
npm run seed
npm run dev
```

The API runs on `http://localhost:5000` (health check: `/api/health`).

### 3. Start the frontend

In a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. The development server proxies `/api` to the backend. For a deployed frontend, set `VITE_API_URL` to the backend API base URL, including `/api`.

### 4. First use

1. Open **Login as Admin → Verify Admin Email** (`/admin/register`), verify the admin email with the code, and choose a password.
2. In the admin portal, open **Students** and add residents (one at a time or **Import list**).
3. Open **Staff** and add the hostel staff. **Add Sample Staff** fills an empty directory with placeholders to try the portal; replace them before real use.
4. Students can now register at `/register` with their college email.

## Tests

```powershell
cd backend
npm test                 # API tests with an in-memory Firestore stand-in (no setup needed)
npm run test:emulator    # same tests on the real Firestore emulator (Firebase CLI + Java 21+)
```

The 21 tests cover registration, OTP limits and login lockout (including bursts of parallel requests), session revocation, complaints, assignment and status emails, deadlines and overdue flags, priority triage, paging, reopening, the dashboard, the daily summary job, and the security headers.

For the frontend, `npm run lint` and `npm run build` in `frontend/`.

## Deploying to Vercel

The whole app deploys as one Vercel project, `hostel-management-system`, configured by `vercel.json` in the repo root:

- `frontend/` is built with Vite and served as static files, and every page route falls back to `index.html`.
- `api/index.js` runs the Express app from `backend/` as a serverless function for `/api/*`. The frontend and API share one domain, so no CORS setup is needed.

Set these Environment Variables in the Vercel project (Settings → Environment Variables, Production):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | the same long random secret as `backend/.env` |
| `FIREBASE_PROJECT_ID` | `hostel-management-system-6c8f0` |
| `FIREBASE_SERVICE_ACCOUNT` | the service account JSON, base64-encoded (`base64 -w0 backend/serviceAccountKey.json`) |
| `ADMIN_EMAIL` | the administrator's email |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | SMTP settings (e.g. Gmail with an App Password) |
| `EMAIL_DEV_MODE` | `false` |
| `FRONTEND_URL` | the deployed URL(s), comma-separated |
| `CRON_SECRET` | optional: a long random string; enables the daily summary email |
| `EMERGENCY_PHONE` | optional: the number students see under "Emergency Contact" on the Staff page; not shown without it |

Deploy from the repo root with `npx vercel deploy --prod`. `.vercelignore` keeps `.env` files and service account keys out of the upload.

`vercel.json` also:

- runs the API in the Mumbai region (`bom1`), next to the Firestore database;
- schedules the daily summary (`/api/cron/daily-digest`) at 03:30 UTC (09:00 IST; the Hobby plan guarantees only the hour, so it arrives between about 08:30 and 09:30 IST). Vercel Cron sends `CRON_SECRET` as a bearer token; without the variable the job is disabled;
- sets the security headers and the Content-Security-Policy, and long-term caching for `/assets/*`. If photos are stored somewhere other than Firebase Storage, add that host to `img-src`.

Two catches:

- On the Hobby plan, Vercel only builds a deployment whose latest commit was authored by a member of the Vercel team.
- Uploaded photos need `FIREBASE_STORAGE_BUCKET`, because the serverless filesystem is temporary.

## Project structure

```text
backend/
  app.js        Express app (routes, middleware)
  server.js     Startup: configuration check, Firestore connection
  config/       Firebase, email, photo storage, and configuration check
  controllers/  API request handlers (including the scheduled daily summary)
  middleware/   Authentication and image upload handling
  models/       Firestore data access (users, complaints, staff, categories)
  routes/       Express API routes
  services/     Email notifications to students and administrators
  scripts/      Seed script (admin account, default categories)
  tests/        API tests
frontend/
  src/components/  Student, admin, authentication, and shared pages
  src/context/     Authentication state
  src/hooks/       Server settings (for example whether photo uploads are available)
  src/services/    API client
firebase.json, .firebaserc, firestore.rules, storage.rules   Firebase project configuration
```

## Firestore collections

| Collection   | Contents |
|--------------|----------|
| `users`      | Students and administrators: email, name, role, hostel, block, room, hashed password, verification state, sign-in limits |
| `complaints` | Complaint details, status, priority, target fix time, assigned staff, feedback, reopen count, and status history |
| `staff`      | Managers and attendees: phone, shift times, hostels served, availability |
| `categories` | Complaint categories (Plumbing, Electrical, Carpentry, Cleaning, Other) |

No composite indexes are needed: every query filters or sorts on at most one field, which Firestore's automatic single-field indexes cover.

## Troubleshooting

- **"Firebase credentials are not configured":** save the service account key as `backend/serviceAccountKey.json` and keep `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` in `backend/.env`.
- **"Cloud Firestore API has not been used" or `NOT_FOUND` at startup:** create the Firestore database in the Firebase console (step 1), wait a minute, and restart.
- **"Your email is not found in the hostel list":** an administrator must add the student on the **Students** page first.
- **OTP email cannot be sent:** check the SMTP values in `backend/.env`, or set `EMAIL_DEV_MODE=true` during local development.
- **Photo upload is missing from the complaint form:** set `FIREBASE_STORAGE_BUCKET` (Blaze plan). Complaints without photos work without it.
- **"Please wait … before requesting another code" or "Too many failed attempts":** these are the per-account limits; wait the time shown, or reset the password to unlock a locked account.
- **The API answers 503 "not configured correctly":** a required setting is missing; the server log names it.
- **No daily summary email:** set `CRON_SECRET` in Vercel and redeploy; it is sent only when there is something to report.
- **The page is blank when opened as a file:** start the frontend with `npm run dev` and use the URL printed by Vite.

## License

ISC
