// import { Link } from 'react-router-dom';

// const LandingPage = () => {
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
//       {/* Header */}
//       <nav className="bg-white/80 backdrop-blur-sm shadow-sm sticky top-0 z-50">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <div className="flex justify-between items-center h-16">
//             <div className="flex items-center space-x-2">
//               <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
//                 <span className="text-white text-xl font-bold">🏠</span>
//               </div>
//               <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
//                 KLE Hostel Portal
//               </span>
//             </div>
//             <div className="flex space-x-4">
//               <Link
//                 to="/login"
//                 className="px-4 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors"
//               >
//                 Login
//               </Link>
//               <Link
//                 to="/register"
//                 className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transform hover:-translate-y-0.5 transition-all font-medium"
//               >
//                 Get Started
//               </Link>
//             </div>
//           </div>
//         </div>
//       </nav>

//       {/* Hero Section */}
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
//         <div className="text-center">
//           <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
//             Hostel Maintenance
//             <span className="block bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
//               Made Simple
//             </span>
//           </h1>
//           <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
//             Report issues, track progress, and get things fixed faster. Your comfort is our priority.
//           </p>

//           <div className="flex flex-col sm:flex-row gap-4 justify-center">
//             <Link
//               to="/register"
//               className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-lg font-semibold hover:shadow-2xl transform hover:-translate-y-1 transition-all"
//             >
//               Register as Student
//             </Link>
//             <Link
//               to="/admin/login"
//               className="px-8 py-4 bg-white text-gray-900 border-2 border-gray-200 rounded-xl text-lg font-semibold hover:border-blue-600 hover:shadow-lg transform hover:-translate-y-1 transition-all"
//             >
//               Admin Login
//             </Link>
//           </div>
//         </div>

//         {/* Features Grid */}
//         <div className="grid md:grid-cols-3 gap-8 mt-20">
//           {/* Feature 1 */}
//           <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all">
//             <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-6">
//               <span className="text-3xl">📝</span>
//             </div>
//             <h3 className="text-xl font-bold text-gray-900 mb-3">Easy Reporting</h3>
//             <p className="text-gray-600">
//               Report maintenance issues with photos in just a few clicks. No paperwork needed.
//             </p>
//           </div>

//           {/* Feature 2 */}
//           <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all">
//             <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mb-6">
//               <span className="text-3xl">📊</span>
//             </div>
//             <h3 className="text-xl font-bold text-gray-900 mb-3">Real-Time Tracking</h3>
//             <p className="text-gray-600">
//               Track your complaint status in real-time. Know exactly when it's being worked on.
//             </p>
//           </div>

//           {/* Feature 3 */}
//           <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all">
//             <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-6">
//               <span className="text-3xl">⚡</span>
//             </div>
//             <h3 className="text-xl font-bold text-gray-900 mb-3">Quick Resolution</h3>
//             <p className="text-gray-600">
//               Our staff responds quickly to resolve your issues. Average resolution time: 2 days.
//             </p>
//           </div>
//         </div>

//         {/* Stats Section */}
//         <div className="mt-20 bg-white rounded-2xl p-12 shadow-xl">
//           <div className="grid grid-cols-3 gap-8 text-center">
//             <div>
//               <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
//                 100+
//               </div>
//               <div className="text-gray-600 font-medium">Issues Resolved</div>
//             </div>
//             <div>
//               <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
//                 24/7
//               </div>
//               <div className="text-gray-600 font-medium">Support Available</div>
//             </div>
//             <div>
//               <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
//                 98%
//               </div>
//               <div className="text-gray-600 font-medium">Satisfaction Rate</div>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Footer */}
//       <footer className="bg-white border-t border-gray-200 mt-20">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//           <div className="text-center text-gray-600">
//             <p>© KLE Technological University - Hostel Management</p>
//             <p className="mt-2">Nrupatunga Hostel, Hubballi</p>
//           </div>
//         </div>
//       </footer>
//     </div>
//   );
// };
import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <nav className="bg-white/80 backdrop-blur-sm shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white text-xl font-bold">🏠</span>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                KLE Hostel Portal
              </span>
            </div>
            <div className="flex space-x-4">
              <Link
                to="/login"
                className="px-4 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transform hover:-translate-y-0.5 transition-all font-medium"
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
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Hostel Maintenance
            <span className="block bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Made Simple
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
            Report issues, track progress, and get things fixed faster. Your comfort is our priority.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-lg font-semibold hover:shadow-2xl transform hover:-translate-y-1 transition-all"
            >
              Register as Student
            </Link>
            <Link
              to="/admin/login"
              className="px-8 py-4 bg-white text-gray-900 border-2 border-gray-200 rounded-xl text-lg font-semibold hover:border-blue-600 hover:shadow-lg transform hover:-translate-y-1 transition-all"
            >
              Admin Login
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          {/* Feature 1 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">📝</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Easy Reporting</h3>
            <p className="text-gray-600">
              Report maintenance issues with photos in just a few clicks. No paperwork needed.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">📊</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Real-Time Tracking</h3>
            <p className="text-gray-600">
              Track your complaint status in real-time. Know exactly when it's being worked on.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all">
            <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">⚡</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Quick Resolution</h3>
            <p className="text-gray-600">
              Our staff responds quickly to resolve your issues. Average resolution time: 2 days.
            </p>
          </div>
        </div>

        {/* No Stats Section Here - It's been removed */}
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-xl font-bold">🏠</span>
                </div>
                <span className="text-xl font-bold">KLE Hostel Portal</span>
              </div>
              <p className="text-gray-400 text-sm">
                A comprehensive hostel management solution for KLE Technological University students.
              </p>
            </div>
            
            <div>
              <h3 className="font-bold text-lg mb-4">Quick Links</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/login" className="hover:text-white transition-colors duration-200">Student Login</Link></li>
                <li><Link to="/admin/login" className="hover:text-white transition-colors duration-200">Admin Login</Link></li>
                <li><Link to="/register" className="hover:text-white transition-colors duration-200">Register</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-lg mb-4">Contact Info</h3>
              <ul className="space-y-2 text-gray-400">
                <li>KLE Technological University</li>
                <li>Nrupatunga Hostel, Hubballi</li>
                <li>Email: hostel@kletech.ac.in</li>
                <li>Phone: +91 9876543210</li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-gray-800 text-center text-gray-500 text-sm">
            <p>© KLE Technological University - Hostel Management. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;