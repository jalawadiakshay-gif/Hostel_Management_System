import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getComplaints } from '../../services/api';
import Navbar from '../Shared/Navbar';
import { STATUS_COLORS } from '../../utils/constants';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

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

  const statCards = [
    {
      title: 'Total Complaints',
      value: stats.total,
      icon: '📊',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
    },
    {
      title: 'Pending',
      value: stats.pending,
      icon: '⏳',
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50',
      textColor: 'text-yellow-600',
    },
    {
      title: 'In Progress',
      value: stats.inProgress,
      icon: '🔧',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
      textColor: 'text-indigo-600',
    },
    {
      title: 'Resolved',
      value: stats.resolved,
      icon: '✅',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
    },
  ];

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
            Room {user?.roomNumber}, Block {user?.block}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`w-14 h-14 ${stat.bgColor} rounded-xl flex items-center justify-center`}>
                  <span className="text-3xl">{stat.icon}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Link
            to="/student/raise-complaint"
            className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white hover:shadow-lg transform hover:-translate-y-1 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Raise New Complaint</h3>
                <p className="text-blue-100">Report a maintenance issue quickly</p>
              </div>
              <span className="text-4xl">➕</span>
            </div>
          </Link>

          <Link
            to="/student/staff"
            className="bg-white rounded-xl p-6 border-2 border-gray-200 hover:border-blue-600 hover:shadow-lg transform hover:-translate-y-1 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">View Staff</h3>
                <p className="text-gray-600">See who's available today</p>
              </div>
              <span className="text-4xl">👥</span>
            </div>
          </Link>
        </div>

        {/* Recent Complaints */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Recent Complaints</h2>
            <Link
              to="/student/complaints"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              View All →
            </Link>
          </div>

          {recentComplaints.length === 0 ? (
            <div className="text-center py-12">
              <span className="text-6xl mb-4 block">📝</span>
              <p className="text-gray-600 mb-4">No complaints yet</p>
              <Link
                to="/student/raise-complaint"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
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
                  className="block p-4 rounded-lg border border-gray-200 hover:border-blue-600 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-semibold text-gray-900">{complaint.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[complaint.status]}`}>
                          {complaint.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-1">{complaint.description}</p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span>📁 {complaint.category}</span>
                        <span>📅 {new Date(complaint.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    {complaint.imageUrl && (
                      <img
                        src={complaint.imageUrl}
                        alt="Complaint"
                        className="w-16 h-16 rounded-lg object-cover ml-4"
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
  );
};

export default StudentDashboard;