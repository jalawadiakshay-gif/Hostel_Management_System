import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Auth Components
import AdminRegister from './components/Auth/AdminRegister';
import LandingPage from './components/Auth/LandingPage';
import StudentRegister from './components/Auth/StudentRegister';
import Login from './components/Auth/Login';
import OTPVerification from './components/Auth/OTPVerification';
import SetPassword from './components/Auth/SetPassword';
import ForgotPassword from './components/Auth/ForgotPassword';


// Student Components
import StudentDashboard from './components/Student/StudentDashboard';
import RaiseComplaint from './components/Student/RaiseComplaint';
import ComplaintsList from './components/Student/ComplaintsList';
import ComplaintDetails from './components/Student/ComplaintDetails';
import StaffPage from './components/Student/StaffPage';
import Comments from './components/Student/Comments';
import Profile from './components/Student/Profile';

// Admin Components
import AdminDashboard from './components/Admin/AdminDashboard';
import AdminComplaints from './components/Admin/AdminComplaints';
import ManageStaff from './components/Admin/ManageStaff';
import Categories from './components/Admin/Categories';
import ViewFeedback from './components/Admin/ViewFeedback';
import ManageStudents from './components/Admin/ManageStudents';

// Shared Components
import ProtectedRoute from './components/Shared/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={<StudentRegister />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/verify-otp" element={<OTPVerification />} />
        <Route path="/set-password" element={<SetPassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/register" element={<AdminRegister />} />

        {/* Student Routes */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/raise-complaint"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <RaiseComplaint />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/complaints"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ComplaintsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/complaints/:id"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ComplaintDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/staff"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StaffPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/comments"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <Comments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/complaints"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminComplaints />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/staff"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageStaff />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ManageStudents />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categories"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Categories />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/feedback"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ViewFeedback />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
