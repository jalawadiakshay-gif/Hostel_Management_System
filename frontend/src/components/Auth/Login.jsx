import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { login as loginAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const isAdminLogin = location.pathname.includes('admin');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await loginAPI(formData);

      if (response.data.success) {
        const { user, token } = response.data;
        
        // Check role matches login page
        if (isAdminLogin && user.role !== 'admin') {
          setError('Please use admin credentials to access admin panel');
          setLoading(false);
          return;
        }

        if (!isAdminLogin && user.role === 'admin') {
          setError('Admins should login through admin portal');
          setLoading(false);
          return;
        }

        // Login successful
        login(user, token);

        // Redirect to appropriate dashboard
        const redirectPath = user.role === 'admin' 
          ? '/admin/dashboard' 
          : '/student/dashboard';
        
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo & Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-2 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-2xl font-bold">
                {isAdminLogin ? '👨‍💼' : '🏠'}
              </span>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              KLE Hostel
            </span>
          </Link>
          <h2 className="text-3xl font-bold text-gray-900">
            {isAdminLogin ? 'Admin Login' : 'Welcome Back'}
          </h2>
          <p className="text-gray-600 mt-2">
            {isAdminLogin 
              ? 'Sign in to manage hostel operations' 
              : 'Login to access your dashboard'}
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}
          {/* Admin Registration Link */}
{isAdminLogin && (
  <div className="mt-6 text-center">
    <p className="text-sm text-gray-600">
      First time?{' '}
      <button
        onClick={() => navigate('/admin/register')}
        className="text-blue-600 hover:text-blue-700 font-medium"
      >
        Register as Admin
      </button>
    </p>
  </div>
)}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder={isAdminLogin ? 'admin@kletech.ac.in' : '01fe23bcs100@kletech.ac.in'}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all pr-12"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 text-xl"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Logging in...
                </span>
              ) : (
                `Login as ${isAdminLogin ? 'Admin' : 'Student'}`
              )}
            </button>
          </form>

          {/* Registration Link (Student only) */}
          {!isAdminLogin && (
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">
                  Register here
                </Link>
              </p>
            </div>
          )}
        </div>

        {/* Switch Login Type */}
        <div className="mt-6 text-center">
          {isAdminLogin ? (
            <Link
              to="/login"
              className="text-sm text-gray-600 hover:text-gray-900 font-medium"
            >
              ← Login as Student
            </Link>
          ) : (
            <Link
              to="/admin/login"
              className="text-sm text-gray-600 hover:text-gray-900 font-medium"
            >
              Login as Admin →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;