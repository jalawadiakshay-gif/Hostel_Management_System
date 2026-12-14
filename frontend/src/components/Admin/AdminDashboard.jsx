import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../utils/apiError';
import Navbar from '../Shared/Navbar';
import TrendChart from './TrendChart';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      const response = await getDashboardStats();
      setStats(response.data.stats);
      setError('');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not load the dashboard.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
        </div>
      </div>
    );
  }

  const complaintCards = [
    {
      title: 'Total Complaints',
      value: stats?.complaints?.total || 0,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Pending',
      value: stats?.complaints?.pending || 0,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'In Progress',
      value: stats?.complaints?.inProgress || 0,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
      bgColor: 'bg-indigo-50',
    },
    {
      title: 'Resolved',
      value: stats?.complaints?.resolved || 0,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bgColor: 'bg-green-50',
    },
    {
      title: 'Overdue',
      value: stats?.overdue || 0,
      to: '/admin/complaints?status=overdue',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m0 3.75h.008M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      ),
      bgColor: 'bg-red-50',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600 mt-2">
            Here's what's happening with your hostel today
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>
        )}

        {/* Complaint Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          {complaintCards.map((card) => {
            const body = (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                </div>
                <div className={`w-12 h-12 ${card.bgColor} rounded-full flex items-center justify-center`}>
                  {card.icon}
                </div>
              </div>
            );
            return card.to ? (
              <Link
                key={card.title}
                to={card.to}
                className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:border-red-200 transition-colors"
              >
                {body}
              </Link>
            ) : (
              <div key={card.title} className="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
                {body}
              </div>
            );
          })}
        </div>

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Trend, attention list, recent complaints & categories */}
          <div className="lg:col-span-2 space-y-6">
            {/* Last 30 days */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Last 30 days</h2>
              <TrendChart trend={stats?.trend || []} />
            </div>

            {/* Overdue complaints */}
            {stats?.overdueComplaints?.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-red-100 overflow-hidden">
                <div className="p-6 border-b border-red-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Needs attention</h2>
                    <p className="text-sm text-gray-500">Open complaints past their target time, most overdue first</p>
                  </div>
                  <Link to="/admin/complaints?status=overdue" className="text-kle-red hover:text-red-700 text-sm font-medium">
                    All overdue ({stats.overdue}) →
                  </Link>
                </div>
                <ul className="divide-y divide-gray-100">
                  {stats.overdueComplaints.map((complaint) => (
                    <li key={complaint._id} className="px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          <span className="font-mono text-gray-500 mr-2">#{complaint.complaintId}</span>
                          {complaint.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {complaint.hostelName}, Block {complaint.block}, Room {complaint.roomNumber} · {complaint.priority} priority · {complaint.status}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-red-700 whitespace-nowrap">
                        Due {new Date(complaint.dueAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recent Complaints */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Recent Complaints</h2>
                <Link
                  to="/admin/complaints"
                  className="text-kle-red hover:text-red-700 text-sm font-medium"
                >
                  View All →
                </Link>
              </div>

              <div className="p-6 pt-2">
                {stats?.recentComplaints && stats.recentComplaints.length > 0 ? (
                  <div className="space-y-4">
                    {stats.recentComplaints.map((complaint) => (
                      <Link
                        key={complaint._id}
                        to={`/admin/complaints`}
                        className="block p-4 rounded-md border border-gray-100 hover:border-kle-red/50 hover:bg-red-50/10 transition-all"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-semibold text-gray-900 text-sm">{complaint.title}</h3>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide border ${complaint.status === 'Resolved' ? 'bg-green-50 text-green-700 border-green-200' :
                                complaint.status === 'In Progress' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                  'bg-yellow-50 text-yellow-700 border-yellow-200'
                                }`}>
                                {complaint.status}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500 line-clamp-1 mb-2">
                              {complaint.description}
                            </p>
                            <div className="flex items-center space-x-4 text-xs text-gray-400">
                              <div className="flex items-center">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                {complaint.student?.name}
                              </div>
                              <div className="flex items-center">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                </svg>
                                {complaint.category}
                              </div>
                              <div className="flex items-center">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                Room {complaint.roomNumber}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-2 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    No recent complaints
                  </div>
                )}
              </div>
            </div>

            {/* Categories Breakdown */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Complaints by Category</h2>
                <Link
                  to="/admin/categories"
                  className="text-kle-red hover:text-red-700 text-sm font-medium"
                >
                  Manage →
                </Link>
              </div>

              {stats?.categories && stats.categories.length > 0 ? (
                <div className="space-y-3">
                  {stats.categories.map((cat) => (
                    <div
                      key={cat._id}
                      className="flex items-center justify-between p-3 rounded-md bg-gray-50 border border-gray-100"
                    >
                      <span className="font-medium text-gray-700 text-sm">{cat._id}</span>
                      <span className="px-2.5 py-0.5 bg-gray-200 text-gray-700 rounded-full text-xs font-semibold">
                        {cat.count}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4 text-sm">No data available</p>
              )}
            </div>
          </div>

          {/* Right Column - Quick Stats */}
          <div className="space-y-6">
            {/* Students & Staff */}
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 text-white shadow-md">
              <h3 className="text-lg font-bold mb-4 border-b border-gray-700 pb-2">System Overview</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center text-gray-300 text-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                    </svg>
                    Total Students
                  </span>
                  <span className="text-2xl font-bold">{stats?.students || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center text-gray-300 text-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    Total Staff
                  </span>
                  <span className="text-2xl font-bold">{stats?.staff?.total || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center text-gray-300 text-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Available Staff
                  </span>
                  <span className="text-2xl font-bold">{stats?.staff?.available || 0}</span>
                </div>
                <div className="flex items-center justify-between border-t border-gray-700 pt-4">
                  <span className="text-gray-300 text-sm">Avg. resolution (30 days)</span>
                  <span className="text-2xl font-bold">
                    {stats?.averageResolutionDays ? `${stats.averageResolutionDays} d` : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 text-sm">Open high-priority</span>
                  <span className={`text-2xl font-bold ${stats?.highPriorityOpen ? 'text-red-300' : ''}`}>
                    {stats?.highPriorityOpen || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Feedback Stats */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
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
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                  </div>
                </div>

                <Link
                  to="/admin/feedback"
                  className="block w-full py-2 text-center bg-gray-50 text-gray-600 rounded-md font-medium hover:bg-gray-100 transition-colors text-sm"
                >
                  View All Feedback →
                </Link>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link
                  to="/admin/complaints"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors flex items-center text-sm font-medium text-gray-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                  Manage Complaints
                </Link>
                <Link
                  to="/admin/students"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors flex items-center text-sm font-medium text-gray-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  </svg>
                  Manage Students
                </Link>
                <Link
                  to="/admin/staff"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors flex items-center text-sm font-medium text-gray-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Manage Staff
                </Link>
                <Link
                  to="/admin/categories"
                  className="block w-full py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg text-left transition-colors flex items-center text-sm font-medium text-gray-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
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
