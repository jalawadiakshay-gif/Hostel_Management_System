import { Link } from 'react-router-dom';
import logo from '../../assets/kle_logo.png';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <nav className="bg-white shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-2">
              <img src={logo} alt="KLE Tech Logo" className="h-16 w-auto" />
            </div>
            <div className="flex space-x-6 items-center">
              <Link
                to="/login"
                className="text-gray-600 hover:text-kle-red font-medium transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-5 py-2 bg-kle-red text-white rounded-md hover:bg-red-700 transition-colors font-medium shadow-sm"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 mb-6 font-sans tracking-tight">
            Hostel Maintenance
            <span className="block text-kle-red mt-2">
              Made Simple
            </span>
          </h1>
          <p className="text-xl text-gray-500 mb-12 max-w-2xl mx-auto font-light">
            Seamlessly manage accommodation, report issues, and track progress. A centralized platform for the KLE Tech community.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-24">
            <Link
              to="/register"
              className="px-8 py-3 bg-kle-red text-white rounded-md text-lg font-medium hover:bg-red-700 shadow-md transition-colors"
            >
              Register as Student
            </Link>
            <Link
              to="/admin/login"
              className="px-8 py-3 bg-white text-kle-dark border border-gray-300 rounded-md text-lg font-medium hover:bg-gray-50 hover:border-gray-400 transition-colors"
            >
              Admin Login
            </Link>
          </div>
        </div>


        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          {/* Feature 1 */}
          <div className="bg-gray-50 rounded-xl p-8 border border-gray-100 hover:shadow-md transition-shadow group text-center">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-6 mx-auto shadow-sm group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-kle-red" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-3">Easy Reporting</h3>
            <p className="text-gray-500 text-sm">
              Report maintenance issues instantly. No paperwork needed.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-gray-50 rounded-xl p-8 border border-gray-100 hover:shadow-md transition-shadow group text-center">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-6 mx-auto shadow-sm group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-kle-red" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-3">Real-Time Tracking</h3>
            <p className="text-gray-500 text-sm">
              Track your complaint status in real-time. Know exactly when it's resolved.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-gray-50 rounded-xl p-8 border border-gray-100 hover:shadow-md transition-shadow group text-center">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-6 mx-auto shadow-sm group-hover:scale-110 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-kle-red" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-3">Quick Resolution</h3>
            <p className="text-gray-500 text-sm">
              Our staff responds quickly to ensure your comfort.
            </p>
          </div>
        </div>

        {/* How It Works Section */}
        <div className="py-12 border-t border-gray-100">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">How It Works</h2>
            <p className="text-gray-500 mt-2">Simple steps to get your issues resolved</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-12 left-1/6 right-1/6 h-0.5 bg-gray-200 -z-10"></div>

            <div className="text-center relative">
              <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white shadow-sm">
                <span className="text-3xl font-bold text-kle-red">1</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Login & Register</h3>
              <p className="text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">
                Use your college ID to log in to the portal securely.
              </p>
            </div>

            <div className="text-center relative">
              <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white shadow-sm">
                <span className="text-3xl font-bold text-kle-red">2</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Raise Complaint</h3>
              <p className="text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">
                Select the category, add details, and upload a photo if needed.
              </p>
            </div>

            <div className="text-center relative">
              <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white shadow-sm">
                <span className="text-3xl font-bold text-kle-red">3</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Get Resolved</h3>
              <p className="text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">
                Staff will attend to the issue and you'll get notified upon completion.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-kle-dark text-white mt-12 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-12 text-center md:text-left">
            <div>
              <div className="flex items-center justify-center md:justify-start space-x-2 mb-4">
                <div className="bg-white p-1 rounded">
                  <img src={logo} alt="Logo" className="h-8 w-auto" />
                </div>
                <span className="text-lg font-bold p-1">KLE Hostel Portal</span>
              </div>
              <p className="text-gray-400 text-sm">
                Excellence in student accommodation and facility management.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4 text-gray-200">Quick Links</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link to="/login" className="hover:text-white transition-colors">Student Login</Link></li>
                <li><Link to="/admin/login" className="hover:text-white transition-colors">Admin Login</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4 text-gray-200">Contact</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>KLE Tech Hostel Management, Hubballi</li>
                <li>hostel@kletech.ac.in</li>
                <li>+91 7892524951</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-700 mt-8 text-center text-gray-500 text-xs">
            <p>© 2025 KLE Technological University. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;