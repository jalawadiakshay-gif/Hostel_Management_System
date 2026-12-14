import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getComplaints } from '../../services/api';
import Navbar from '../Shared/Navbar';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);


  const fetchData = async () => {
    try {
      setLoading(true);

      // Fetch complaints
      const complaintsRes = await getComplaints({ limit: 100 });

      // Get complaints array from response
      let complaintsData = [];
      if (Array.isArray(complaintsRes.data?.complaints)) {
        complaintsData = complaintsRes.data.complaints;
      } else if (Array.isArray(complaintsRes.data)) {
        complaintsData = complaintsRes.data;
      } else if (complaintsRes.data?.complaints) {
        complaintsData = [complaintsRes.data.complaints].flat();
      }

      // Calculate stats from complaints
      const calculateStats = (complaints) => {
        const stats = {
          total: complaints.length,
          pending: 0,
          inProgress: 0,
          resolved: 0
        };

        complaints.forEach(complaint => {
          const status = (complaint.status || '').toLowerCase();

          if (status.includes('pending')) {
            stats.pending++;
          } else if (status.includes('progress') || status.includes('in progress')) {
            stats.inProgress++;
          } else if (status.includes('resolved') || status.includes('completed')) {
            stats.resolved++;
          } else {
            stats.pending++;
          }
        });

        return stats;
      };

      // Set the calculated stats
      setStats(calculateStats(complaintsData));

      // Set recent complaints (first 5)
      setRecentComplaints(complaintsData.slice(0, 5));

    } catch (error) {
      console.error('Error fetching data:', error);
      setStats({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
      setRecentComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const statCards = [
    {
      title: 'Total Complaints',
      value: stats.total,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Pending',
      value: stats.pending,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'In Progress',
      value: stats.inProgress,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
      bgColor: 'bg-indigo-50',
    },
    {
      title: 'Resolved',
      value: stats.resolved,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bgColor: 'bg-green-50',
    },
  ];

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
            {user?.hostelName}, Room {user?.roomNumber}, Block {user?.block}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-lg shadow-sm p-6 border border-gray-100"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 ${stat.bgColor} rounded-full flex items-center justify-center`}>
                  {stat.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Link
            to="/student/raise-complaint"
            className="bg-kle-red rounded-lg p-6 text-white hover:bg-red-700 transition-colors shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Raise New Complaint</h3>
                <p className="text-red-100 text-sm">Report a maintenance issue quickly</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
          </Link>

          <Link
            to="/student/staff"
            className="bg-white rounded-lg p-6 border border-gray-200 hover:border-kle-red hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-kle-red transition-colors">View Staff</h3>
                <p className="text-gray-600 text-sm">See who's available today</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400 group-hover:text-kle-red transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </Link>
        </div>

        {/* Recent Complaints */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Recent Complaints</h2>
            <Link
              to="/student/complaints"
              className="text-kle-red hover:text-red-700 text-sm font-medium"
            >
              View All →
            </Link>
          </div>

          <div className="p-6">
            {recentComplaints.length === 0 ? (
              <div className="text-center py-8">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-600 mb-4 text-sm">No complaints yet</p>
                <Link
                  to="/student/raise-complaint"
                  className="inline-block px-4 py-2 bg-kle-red text-white text-sm rounded-md hover:bg-red-700 transition-colors"
                >
                  Raise Your First Complaint
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentComplaints.map((complaint) => (
                  <Link
                    key={complaint._id}
                    to={`/student/complaints/${complaint._id}`}
                    className="block p-4 rounded-md border border-gray-100 hover:border-kle-red/50 hover:bg-red-50/10 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-1">
                          <span className="text-xs font-mono text-gray-500 bg-gray-50 px-2 py-1 rounded mb-2 inline-block">
                            #{complaint.complaintId}
                          </span>
                          <h3 className="font-semibold text-gray-900 text-sm">{complaint.title}</h3>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide border ${complaint.status === 'Resolved' ? 'bg-green-50 text-green-700 border-green-200' :
                            complaint.status === 'In Progress' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                              'bg-yellow-50 text-yellow-700 border-yellow-200'
                            }`}>
                            {complaint.status}
                          </span>
                          {complaint.isOverdue && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide border bg-red-50 text-red-700 border-red-200">
                              Overdue
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 line-clamp-1 mb-2">{complaint.description}</p>
                        <div className="flex items-center space-x-4 text-xs text-gray-400">
                          <div className="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            {complaint.category}
                          </div>
                          <div className="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            {new Date(complaint.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      {complaint.imageUrl && (
                        <img
                          src={complaint.imageUrl}
                          alt="Complaint"
                          className="w-16 h-16 rounded-md object-cover ml-4 border border-gray-100"
                        />
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
