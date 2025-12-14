import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../Shared/Navbar';
import { STATUS_COLORS } from '../../utils/constants';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await getDashboardStats();
      setStats(response.data.stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  const complaintCards = [
    {
      title: 'Total Complaints',
      value: stats?.complaints?.total || 0,
      icon: '📊',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Pending',
      value: stats?.complaints?.pending || 0,
      icon: '⏳',
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'In Progress',
      value: stats?.complaints?.inProgress || 0,
      icon: '🔧',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
    },
    {
      title: 'Resolved',
      value: stats?.complaints?.resolved || 0,
      icon: '✅',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}! 👋
          </h1>
          <p className="text-gray-600 mt-2">
            Here's what's happening with your hostel today
          </p>
        </div>

        {/* Complaint Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {complaintCards.map((card, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                </div>
                <div className={`w-14 h-14 ${card.bgColor} rounded-xl flex items-center justify-center`}>
                  <span className="text-3xl">{card.icon}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Recent Complaints & Categories */}
          <div className="lg:col-span-2 space-y-6">
            {/* Recent Complaints */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Recent Complaints</h2>
                <Link
                  to="/admin/complaints"
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  View All →
                </Link>
              </div>

              {stats?.recentComplaints && stats.recentComplaints.length > 0 ? (
                <div className="space-y-4">
                  {stats.recentComplaints.map((complaint) => (
                    <Link
                      key={complaint._id}
                      to={`/admin/complaints`}
                      className="block p-4 rounded-lg border border-gray-200 hover:border-blue-600 hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="font-semibold text-gray-900">{complaint.title}</h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[complaint.status]}`}>
                              {complaint.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-1 mb-2">
                            {complaint.description}
                          </p>
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            <span>👤 {complaint.student?.name}</span>
                            <span>📁 {complaint.category}</span>
                            <span>📍 Room {complaint.roomNumber}</span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <span className="text-4xl block mb-2">📝</span>
                  No recent complaints
                </div>
              )}
            </div>

            {/* Categories Breakdown */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Complaints by Category</h2>
                <Link
                  to="/admin/categories"
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  Manage →
                </Link>
              </div>

              {stats?.categories && stats.categories.length > 0 ? (
                <div className="space-y-3">
                  {stats.categories.map((cat) => (
                    <div
                      key={cat._id}
                      className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
                    >
                      <span className="font-medium text-gray-900">{cat._id}</span>
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                        {cat.count}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">No data available</p>
              )}
            </div>
          </div>

          {/* Right Column - Quick Stats */}
          <div className="space-y-6">
            {/* Students & Staff */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl p-6 text-white">
              <h3 className="text-lg font-bold mb-4">System Overview</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="mr-2">👨‍🎓</span>
                    Total Students
                  </span>
                  <span className="text-2xl font-bold">{stats?.students || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="mr-2">👥</span>
                    Total Staff
                  </span>
                  <span className="text-2xl font-bold">{stats?.staff?.total || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <span className="mr-2">✅</span>
                    Available Staff
                  </span>
                  <span className="text-2xl font-bold">{stats?.staff?.available || 0}</span>
                </div>
              </div>
            </div>

            {/* Feedback Stats */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Feedback Overview</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Total Feedback</span>
                    <span className="text-xl font-bold text-gray-900">
                      {stats?.feedback?.count || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Average Rating</span>
                    <div className="flex items-center">
                      <span className="text-xl font-bold text-yellow-500 mr-1">
                        {stats?.feedback?.averageRating
                          ? stats.feedback.averageRating.toFixed(1)
                          : '0.0'}
                      </span>
                      <span className="text-yellow-400">★</span>
                    </div>
                  </div>
                </div>

                <Link
                  to="/admin/feedback"
                  className="block w-full py-2 text-center bg-blue-50 text-blue-600 rounded-lg font-medium hover:bg-blue-100 transition-colors"
                >
                  View All Feedback →
                </Link>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link
                  to="/admin/complaints"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors"
                >
                  <span className="mr-2">📝</span>
                  Manage Complaints
                </Link>
                <Link
                  to="/admin/staff"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors"
                >
                  <span className="mr-2">👥</span>
                  Manage Staff
                </Link>
                <Link
                  to="/admin/categories"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors"
                >
                  <span className="mr-2">📁</span>
                  View Categories
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;