import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { forgotPassword, resetPassword } from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import logo from '../../assets/kle_logo.png';

const inputClass = 'w-full px-4 py-3 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red transition-all';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const loginPath = location.state?.from === 'admin' ? '/admin/login' : '/login';

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const sendCode = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const response = await forgotPassword({ email });
      setInfo(response.data.message);
      setStep('reset');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send a reset code. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit code from your email');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await resetPassword({ email, otp, password });
      navigate(loginPath, { replace: true, state: { message: 'Password reset. Please log in with your new password.' } });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reset the password. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 relative">
      <Link to={loginPath} className="absolute top-8 left-8 flex items-center text-gray-500 hover:text-kle-red transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to Login
      </Link>

      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-4">
            <img src={logo} alt="KLE Logo" style={{ height: '60px', width: 'auto' }} />
          </Link>
          <h2 className="text-3xl font-extrabold text-gray-900">Reset Password</h2>
          <p className="text-gray-500 mt-2">
            {step === 'email'
              ? 'Enter your registered college email to receive a reset code'
              : `Enter the code sent to ${email} and choose a new password`}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8 border border-gray-100">
          {error && (
            <div role="alert" className="mb-6 p-4 bg-red-50 border-l-4 border-kle-red rounded-r-md">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}
          {info && (
            <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-r-md">
              <p className="text-green-700 text-sm">{info}</p>
            </div>
          )}

          {step === 'email' ? (
            <form onSubmit={sendCode} className="space-y-5">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700 mb-2">College Email</label>
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  required
                  className={inputClass}
                  placeholder="01fe23bcs100@kletech.ac.in"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-kle-red text-white rounded-md font-semibold hover:bg-red-700 transition-all disabled:opacity-50"
              >
                {loading ? 'Sending code…' : 'Send Reset Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={submitReset} className="space-y-5">
              <div>
                <label htmlFor="reset-otp" className="block text-sm font-medium text-gray-700 mb-2">6-digit code</label>
                <input
                  id="reset-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setError(''); }}
                  required
                  className={`${inputClass} tracking-[0.5em] text-center font-mono text-lg`}
                  placeholder="••••••"
                />
              </div>
              <div>
                <label htmlFor="reset-password" className="block text-sm font-medium text-gray-700 mb-2">New password</label>
                <input
                  id="reset-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  required
                  minLength={6}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="reset-confirm" className="block text-sm font-medium text-gray-700 mb-2">Confirm new password</label>
                <input
                  id="reset-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                  required
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-kle-red text-white rounded-md font-semibold hover:bg-red-700 transition-all disabled:opacity-50"
              >
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={sendCode}
                disabled={loading}
                className="w-full text-sm text-kle-red hover:text-red-700 font-medium disabled:opacity-50"
              >
                Send a new code
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
