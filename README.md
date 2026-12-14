# KLE Hostel Maintenance Portal

A web application where hostel students report and track maintenance complaints, and administrators manage residents, assign staff, update statuses, and review feedback. All data is stored in **Firebase Cloud Firestore** (project `hostel-management-system-6c8f0`).

## Features

**Students**
- Register with a college email (`@kletech.ac.in`) using an emailed one-time code, then set a password.
- Forgot-password reset by emailed code, and password change from the profile page.
- Raise complaints with category, priority, and an optional photo.
- Track complaints with a progress timeline that includes notes from the hostel office.
- Withdraw a complaint while it is still pending and unassigned.
- See the staff on duty for their hostel, and rate resolved complaints.

**Administrators**
- Dashboard with complaint totals, category breakdown, average resolution time, open high-priority count, and feedback summary.
- Manage the student list: add one student, import a pasted list, edit details, or remove a student. Only listed residents can register.
- Filter complaints by status, category, priority, hostel, or text; assign staff who serve that hostel; change status with an optional note that is emailed to the student; export the list to CSV.
- Manage staff (shifts, hostels, availability), view categories, and read feedback.

**Security**
- JWT authentication with role-based access (student / admin).
- One-time codes are stored hashed, expire after 10 minutes, and are discarded after 5 wrong attempts.
- Passwords are hashed with bcrypt. Firestore security rules deny all direct client access; only the backend (Firebase Admin SDK) reads and writes data.

## Technology

- Frontend: React 19, Vite 7, React Router 7, Tailwind CSS, Axios.
- Backend: Node.js, Express, Firebase Admin SDK, JWT, Nodemailer, Multer.
- Database: Firebase Cloud Firestore.
- Photo storage: Firebase Storage (optional, needs the Blaze plan), with Cloudinary as an optional alternative.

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
3. Open **Staff → Initialize default staff** to load the hostel staff directory, or add staff manually.
4. Students can now register at `/register` with their college email.

## Tests

```powershell
cd backend
npm test                 # API tests with an in-memory Firestore stand-in (no setup needed)
npm run test:emulator    # same tests on the real Firestore emulator (Firebase CLI + Java 21+)
```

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

Deploy from the repo root with `npx vercel deploy --prod`. `.vercelignore` keeps `.env` files and service account keys out of the upload.

Two catches:

- On the Hobby plan, Vercel only builds a deployment whose latest commit was authored by a member of the Vercel team.
- Uploaded photos need `FIREBASE_STORAGE_BUCKET` or Cloudinary, because the serverless filesystem is temporary.

## Project structure

```text
backend/
  app.js        Express app (routes, middleware)
  server.js     Startup: configuration check, Firestore connection
  config/       Firebase, email, and photo storage setup
  controllers/  API request handlers
  middleware/   Authentication and image upload handling
  models/       Firestore data access (users, complaints, staff, categories)
  routes/       Express API routes
  scripts/      Seed script (admin account, default categories)
  tests/        API tests
frontend/
  src/components/  Student, admin, authentication, and shared pages
  src/context/     Authentication state
  src/services/    API client
firebase.json, .firebaserc, firestore.rules, storage.rules   Firebase project configuration
```

## Firestore collections

| Collection   | Contents |
|--------------|----------|
| `users`      | Students and administrators: email, name, role, hostel, block, room, hashed password, verification state |
| `complaints` | Complaint details, status, priority, assigned staff, feedback, and status history |
| `staff`      | Managers and attendees: phone, shift times, hostels served, availability |
| `categories` | Complaint categories (Plumbing, Electrical, Carpentry, Cleaning, Other) |

No composite indexes are needed.

## Troubleshooting

- **"Firebase credentials are not configured":** save the service account key as `backend/serviceAccountKey.json` and keep `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` in `backend/.env`.
- **"Cloud Firestore API has not been used" or `NOT_FOUND` at startup:** create the Firestore database in the Firebase console (step 1), wait a minute, and restart.
- **"Your email is not found in the hostel list":** an administrator must add the student on the **Students** page first.
- **OTP email cannot be sent:** check the SMTP values in `backend/.env`, or set `EMAIL_DEV_MODE=true` during local development.
- **Photo upload says it is not configured:** set `FIREBASE_STORAGE_BUCKET` (Blaze plan) or the Cloudinary values. Complaints without photos work without either.
- **The page is blank when opened as a file:** start the frontend with `npm run dev` and use the URL printed by Vite.

## License

ISC
