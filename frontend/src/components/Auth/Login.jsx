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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 relative">
      {/* Back to Home - Absolute top left */}
      <Link to="/" className="absolute top-8 left-8 flex items-center text-gray-500 hover:text-kle-red transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to Home
      </Link>
      <div className="max-w-md w-full">
        {/* Logo & Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-4">
            <img src="https://upload.wikimedia.org/wikipedia/en/thumb/5/52/KLE_Technological_University_logo.svg/1200px-KLE_Technological_University_logo.svg.png"
              alt="KLE Logo" style={{ height: "60px", width: "auto" }} onError={(e) => { e.target.style.display = 'none'; }} />
          </Link>
          <h2 className="text-3xl font-extrabold text-gray-900">
            {isAdminLogin ? 'Admin Login' : 'Welcome Back'}
          </h2>
          <p className="text-gray-500 mt-2">
            {isAdminLogin
              ? 'Sign in to manage hostel operations'
              : 'Login to access your dashboard'}
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white rounded-lg shadow-md p-8 border border-gray-100">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-kle-red rounded-r-md">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}
          {/* Admin Registration Link */}
          {isAdminLogin && (
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                First time?{' '}
                <button
                  onClick={() => navigate('/admin/register')}
                  className="text-kle-red hover:text-red-700 font-medium"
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
                className="w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red transition-all"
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
                  className="w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red transition-all pr-12"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-kle-red text-white rounded-md font-semibold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-kle-red transition-all disabled:opacity-50"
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
              <p className="text-sm text-gray-500">
                Don't have an account?{' '}
                <Link to="/register" className="text-kle-red hover:text-red-700 font-medium">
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
              className="text-sm text-gray-500 hover:text-gray-900 font-medium"
            >
              ← Login as Student
            </Link>
          ) : (
            <Link
              to="/admin/login"
              className="text-sm text-gray-500 hover:text-gray-900 font-medium"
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