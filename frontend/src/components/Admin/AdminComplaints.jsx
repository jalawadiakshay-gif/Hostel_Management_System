import { useState, useEffect } from 'react';
import { getComplaints, updateComplaintStatus, assignComplaint, deleteComplaint, getAllStaff } from '../../services/api';
import Navbar from '../Shared/Navbar';
import { STATUS_COLORS, CATEGORIES } from '../../utils/constants';

const AdminComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [filter, categoryFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (categoryFilter !== 'all') params.category = categoryFilter;

      const [complaintsRes, staffRes] = await Promise.all([
        getComplaints(params),
        getAllStaff()
      ]);

      setComplaints(complaintsRes.data.complaints);
      setStaff(staffRes.data.staff);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (complaintId, newStatus) => {
    setActionLoading(true);
    try {
      await updateComplaintStatus(complaintId, newStatus);
      await fetchData();
      alert(`Complaint status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignStaff = async (complaintId, staffId) => {
    setActionLoading(true);
    try {
      await assignComplaint(complaintId, staffId);
      await fetchData();
      alert('Complaint assigned successfully');
      setShowModal(false);
      setSelectedComplaint(null);
    } catch (error) {
      console.error('Error assigning complaint:', error);
      alert('Failed to assign complaint');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (complaintId) => {
    if (!confirm('Are you sure you want to delete this complaint?')) return;

    setActionLoading(true);
    try {
      await deleteComplaint(complaintId);
      await fetchData();
      alert('Complaint deleted successfully');
    } catch (error) {
      console.error('Error deleting complaint:', error);
      alert('Failed to delete complaint');
    } finally {
      setActionLoading(false);
    }
  };

  const openAssignModal = (complaint) => {
    setSelectedComplaint(complaint);
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Manage Complaints</h1>
          <p className="text-gray-600 mt-2">View, assign, and resolve student complaints</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Status
              </label>
              <div className="flex flex-wrap gap-2">
                {['all', 'Pending', 'In Progress', 'Resolved'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      filter === status
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status === 'all' ? 'All' : status}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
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
            <p className="text-gray-600">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((complaint) => (
              <div
                key={complaint._id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{complaint.title}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[complaint.status]}`}>
                        {complaint.status}
                      </span>
                    </div>
                    <p className="text-gray-600 mb-3">{complaint.description}</p>
                    
                    {/* Meta Info */}
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <span>👤 {complaint.student?.name}</span>
                      <span>📧 {complaint.student?.email}</span>
                      <span>📁 {complaint.category}</span>
                      <span>📍 Room {complaint.roomNumber}, Block {complaint.block}</span>
                      <span>📅 {new Date(complaint.createdAt).toLocaleDateString()}</span>
                    </div>

                    {complaint.assignedTo && (
                      <div className="mt-2 text-sm text-blue-600">
                        ✓ Assigned to: {complaint.assignedTo.name} ({complaint.assignedTo.role})
                      </div>
                    )}
                  </div>

                  {complaint.imageUrl && (
                    <img
                      src={complaint.imageUrl}
                      alt="Complaint"
                      className="w-24 h-24 rounded-lg object-cover ml-4 cursor-pointer hover:scale-105 transition-transform"
                      onClick={() => window.open(complaint.imageUrl, '_blank')}
                    />
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-200">
                  {/* Status Buttons */}
                  {complaint.status !== 'In Progress' && (
                    <button
                      onClick={() => handleStatusChange(complaint._id, 'In Progress')}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
                    >
                      Mark In Progress
                    </button>
                  )}

                  {complaint.status !== 'Resolved' && (
                    <button
                      onClick={() => handleStatusChange(complaint._id, 'Resolved')}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                    >
                      Mark Resolved
                    </button>
                  )}

                  {complaint.status !== 'Pending' && (
                    <button
                      onClick={() => handleStatusChange(complaint._id, 'Pending')}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm font-medium hover:bg-yellow-700 transition-colors disabled:opacity-50"
                    >
                      Mark Pending
                    </button>
                  )}

                  {/* Assign Button */}
                  <button
                    onClick={() => openAssignModal(complaint)}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {complaint.assignedTo ? 'Reassign Staff' : 'Assign Staff'}
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDelete(complaint._id)}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Assign Staff Modal */}
        {showModal && selectedComplaint && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Assign Staff Member</h3>
              
              <div className="mb-6">
                <p className="text-sm text-gray-600 mb-2">Complaint: {selectedComplaint.title}</p>
                <p className="text-sm text-gray-600">Category: {selectedComplaint.category}</p>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto mb-6">
                {staff.filter(s => s.isAvailable).map((member) => (
                  <button
                    key={member._id}
                    onClick={() => handleAssignStaff(selectedComplaint._id, member._id)}
                    disabled={actionLoading}
                    className="w-full p-4 border border-gray-200 rounded-lg hover:border-blue-600 hover:bg-blue-50 transition-all text-left disabled:opacity-50"
                  >
                    <div className="font-semibold text-gray-900">{member.name}</div>
                    <div className="text-sm text-gray-600">{member.role} • {member.shift}</div>
                    {member.specialization && member.specialization !== 'General' && (
                      <div className="text-xs text-blue-600 mt-1">Specialization: {member.specialization}</div>
                    )}
                  </button>
                ))}

                {staff.filter(s => s.isAvailable).length === 0 && (
                  <p className="text-center text-gray-500 py-4">No available staff members</p>
                )}
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedComplaint(null);
                }}
                className="w-full py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminComplaints;