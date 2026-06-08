<div align="center">

# 🏨 KLE Hostel Maintenance Portal

**A robust, full-stack MERN web application engineered to streamline and elevate hostel maintenance operations.**

[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

[Features](#-features) • [Tech Stack](#-technology-stack) • [Structure](#-project-structure) • [Installation](#-installation--setup)

</div>

---

## 📖 Overview
The **KLE Hostel Maintenance Portal** bridges the communication gap between students, maintenance staff, and hostel administrators. It ensures transparency, accountability, and speed in tracking and resolving maintenance issues—whether it's an electrical fault, plumbing leak, or carpentry repair.

---

## ✨ Features

### 🎓 For Students
*   **Secure Access:** Fast registration and login secured with OTP verification.
*   **Raise Complaints:** Submit detailed maintenance complaints with categorization and image attachments.
*   **Live Tracking:** Monitor the real-time status and progress of raised issues.
*   **Interactive Dialogue:** Add comments to active complaints for clarification with staff.
*   **Staff Directory:** Easily access available maintenance staff and their contact details.

### 🛡️ For Administrators
*   **Analytics Dashboard:** A bird's-eye view of system-wide statistics, active complaints, and resolution rates.
*   **Complaint Dispatch:** Review issues, update statuses, and assign them directly to specific maintenance staff.
*   **Staff Management:** Seamlessly onboard, edit, or remove maintenance personnel records.
*   **Dynamic Categories:** Create and manage diverse maintenance categories as the hostel's needs evolve.
*   **Feedback Loop:** Monitor and address student feedback to ensure high service quality.

---

## 🛠️ Technology Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router v7, Tailwind CSS, Axios, Context API |
| **Backend** | Node.js, Express.js, JWT, Bcryptjs, Multer (Local), Cloudinary (Cloud) |
| **Database** | MongoDB with Mongoose ORM |
| **Email Service**| Nodemailer (For OTPs & Notifications) |

---

## 📂 Project Structure

```text
HostelManagementSystem/
├── backend/                  # 🟢 Node.js Express API
│   ├── config/               # DB, Cloudinary, and Email configurations
│   ├── controllers/          # Business logic for routes
│   ├── middleware/           # JWT Auth and file upload middleware
│   ├── models/               # Mongoose database schemas
│   ├── routes/               # Express API endpoints
│   ├── scripts/              # DB Seeding and utility scripts
│   └── server.js             # API Entry Point
├── frontend/                 # 🔵 React SPA
│   ├── src/
│   │   ├── components/       # UI Components (Admin, Student, Auth, Shared)
│   │   ├── context/          # Global AuthContext
│   │   ├── services/         # Axios API interceptors
│   │   └── utils/            # Shared utilities & constants
│   ├── index.html            # HTML Template
│   └── vite.config.js        # Vite Configuration
```

---

## ⚙️ Prerequisites

Ensure you have the following installed and set up before proceeding:
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/) (Local instance or Atlas cluster)
- [Cloudinary Account](https://cloudinary.com/) (For cloud image uploads)
- **SMTP Email Provider** (e.g., Gmail with App Passwords for OTP dispatch)

---

## 💻 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/WebtechProjectOrg/HostelManagementSystem.git
cd HostelManagementSystem
```

### 2. Backend Setup
Navigate to the backend directory and install dependencies:
```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory with your configuration:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
MONGO_URI=your_mongodb_connection_string

# JWT Configuration
JWT_SECRET=your_jwt_secret_key

# Nodemailer / Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_app_password
EMAIL_FROM=your_email@gmail.com

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Boot up the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
Open a new terminal window, navigate to the frontend directory, and install dependencies:
```bash
cd frontend
npm install
```

Start the Vite development server:
```bash
npm run dev
```

### 4. Database Seeding (Optional)
To populate the database with initial dummy data (staff, categories, test admin), run the built-in seed script:
```bash
cd backend
node scripts/seedUsers.js
```

## 🤝 Contributing
Contributions make the open-source community an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License
Distributed under the **ISC License**.

<div align="center">
  <i>Built with ❤️ by the WebtechProjectOrg Team</i>
</div>
