import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestOTP } from '../../services/api';

const AdminRegister = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    name: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate admin email
    if (!formData.email.includes('admin@') && !formData.email.startsWith('admin')) {
      setError('Please use an admin email address');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await requestOTP(formData);

      if (response.data.success) {
        sessionStorage.setItem('registrationEmail', formData.email);
        sessionStorage.setItem('registrationName', formData.name);

        navigate('/verify-otp', {
          state: {
            email: formData.email,
            fromRegistration: true
          }
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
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
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-4">
            <img src="https://upload.wikimedia.org/wikipedia/en/thumb/5/52/KLE_Technological_University_logo.svg/1200px-KLE_Technological_University_logo.svg.png"
              alt="KLE Logo" style={{ height: "60px", width: "auto" }} onError={(e) => { e.target.style.display = 'none'; }} />
          </Link>
          <h2 className="text-3xl font-extrabold text-gray-900">Admin Registration</h2>
          <p className="text-gray-500 mt-2">Register with admin email</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8 border border-gray-100">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-kle-red rounded-r-md">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red transition-all"
                placeholder="Admin Name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Admin Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red transition-all"
                placeholder="admin@kletech.ac.in"
              />
            </div>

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
                  Sending OTP...
                </span>
              ) : (
                'Continue with Email Verification'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">
              Already registered?{' '}
              <Link to="/admin/login" className="text-kle-red hover:text-red-700 font-medium">
                Login here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRegister;