import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import LandingPage from './components/Auth/LandingPage';
import ProtectedRoute from './components/Shared/ProtectedRoute';
import ErrorBoundary from './components/Shared/ErrorBoundary';

// Pages load on demand, so the first visit downloads only what it needs.
// Auth
const AdminRegister = lazy(() => import('./components/Auth/AdminRegister'));
const StudentRegister = lazy(() => import('./components/Auth/StudentRegister'));
const Login = lazy(() => import('./components/Auth/Login'));
const OTPVerification = lazy(() => import('./components/Auth/OTPVerification'));
const SetPassword = lazy(() => import('./components/Auth/SetPassword'));
const ForgotPassword = lazy(() => import('./components/Auth/ForgotPassword'));

// Student
const StudentDashboard = lazy(() => import('./components/Student/StudentDashboard'));
const RaiseComplaint = lazy(() => import('./components/Student/RaiseComplaint'));
const ComplaintsList = lazy(() => import('./components/Student/ComplaintsList'));
const ComplaintDetails = lazy(() => import('./components/Student/ComplaintDetails'));
const StaffPage = lazy(() => import('./components/Student/StaffPage'));
const Comments = lazy(() => import('./components/Student/Comments'));
const Profile = lazy(() => import('./components/Student/Profile'));

// Admin
const AdminDashboard = lazy(() => import('./components/Admin/AdminDashboard'));
const AdminComplaints = lazy(() => import('./components/Admin/AdminComplaints'));
const ManageStaff = lazy(() => import('./components/Admin/ManageStaff'));
const Categories = lazy(() => import('./components/Admin/Categories'));
const ViewFeedback = lazy(() => import('./components/Admin/ViewFeedback'));
const ManageStudents = lazy(() => import('./components/Admin/ManageStudents'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50" role="status" aria-label="Loading">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
  </div>
);

function App() {
  return (
    <ErrorBoundary>
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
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
      </Suspense>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
