import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getComplaints } from '../../services/api';
import Navbar from '../Shared/Navbar';
import { STATUS_COLORS, CATEGORIES } from '../../utils/constants';

const ComplaintsList = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    fetchComplaints();
  }, [filter, categoryFilter]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (categoryFilter !== 'all') params.category = categoryFilter;

      const response = await getComplaints(params);
      setComplaints(response.data.complaints);
    } catch (error) {
      console.error('Error fetching complaints:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending':
        return '⏳';
      case 'In Progress':
        return '🔧';
      case 'Resolved':
        return '✅';
      default:
        return '📝';
    }
  };

  const getCategoryIcon = (category) => {
    const cat = CATEGORIES.find((c) => c.value === category);
    return cat?.icon || '📁';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Complaints</h1>
            <p className="text-gray-600 mt-2">Track and manage your maintenance requests</p>
          </div>
          <Link
            to="/student/raise-complaint"
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
          >
            ➕ New Complaint
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Status
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filter === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilter('Pending')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filter === 'Pending'
                      ? 'bg-yellow-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Pending
                </button>
                <button
                  onClick={() => setFilter('In Progress')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filter === 'In Progress'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  In Progress
                </button>
                <button
                  onClick={() => setFilter('Resolved')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filter === 'Resolved'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Resolved
                </button>
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Complaints List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <span className="text-6xl mb-4 block">📝</span>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No complaints found</h3>
            <p className="text-gray-600 mb-6">
              {filter !== 'all' || categoryFilter !== 'all'
                ? 'Try adjusting your filters'
                : "You haven't raised any complaints yet"}
            </p>
            {filter === 'all' && categoryFilter === 'all' && (
              <Link
                to="/student/raise-complaint"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Raise Your First Complaint
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            {complaints.map((complaint) => (
              <Link
                key={complaint._id}
                to={`/student/complaints/${complaint._id}`}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:border-blue-600 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Header */}
                    <div className="flex items-center space-x-3 mb-3">
                      <span className="text-2xl">{getStatusIcon(complaint.status)}</span>
                      <h3 className="text-lg font-semibold text-gray-900">{complaint.title}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[complaint.status]}`}>
                        {complaint.status}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-gray-600 mb-4 line-clamp-2">{complaint.description}</p>

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center">
                        <span className="mr-1">{getCategoryIcon(complaint.category)}</span>
                        {complaint.category}
                      </span>
                      <span className="flex items-center">
                        <span className="mr-1">📍</span>
                        Room {complaint.roomNumber}, Block {complaint.block}
                      </span>
                      <span className="flex items-center">
                        <span className="mr-1">📅</span>
                        {new Date(complaint.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      {complaint.assignedTo && (
                        <span className="flex items-center text-blue-600">
                          <span className="mr-1">👤</span>
                          Assigned to {complaint.assignedTo.name}
                        </span>
                      )}
                    </div>

                    {/* Feedback Badge */}
                    {complaint.status === 'Resolved' && !complaint.feedback?.rating && (
                      <div className="mt-4 inline-flex items-center px-3 py-1 bg-yellow-50 text-yellow-700 rounded-lg text-sm">
                        <span className="mr-2">💬</span>
                        Feedback pending
                      </div>
                    )}
                  </div>

                  {/* Image Thumbnail */}
                  {complaint.imageUrl && (
                    <img
                      src={complaint.imageUrl}
                      alt="Complaint"
                      className="w-24 h-24 rounded-lg object-cover ml-6"
                    />
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintsList;