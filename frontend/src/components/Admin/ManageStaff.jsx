import { useState, useEffect } from 'react';
import { getAllStaff, addStaff, updateStaff, toggleStaffAvailability, deleteStaff, initializeStaff } from '../../services/api';
import Navbar from '../Shared/Navbar';

const ManageStaff = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    role: 'Attendee',
    phone: '',
    shift: '',
    specialization: 'General',
  });

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      const response = await getAllStaff();
      setStaff(response.data.staff);
    } catch (error) {
      console.error('Error fetching staff:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInitializeStaff = async () => {
    if (!confirm('This will add default staff data. Continue?')) return;

    setActionLoading(true);
    try {
      await initializeStaff();
      await fetchStaff();
      alert('Default staff data initialized successfully!');
    } catch (error) {
      console.error('Error initializing staff:', error);
      alert(error.response?.data?.message || 'Failed to initialize staff');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      if (editingStaff) {
        await updateStaff(editingStaff._id, formData);
        alert('Staff member updated successfully!');
      } else {
        await addStaff(formData);
        alert('Staff member added successfully!');
      }

      await fetchStaff();
      resetForm();
    } catch (error) {
      console.error('Error saving staff:', error);
      alert('Failed to save staff member');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEdit = (member) => {
    setEditingStaff(member);
    setFormData({
      name: member.name,
      role: member.role,
      phone: member.phone,
      shift: member.shift,
      specialization: member.specialization || 'General',
    });
    setShowModal(true);
  };

  const handleToggleAvailability = async (member) => {
    const newStatus = !member.isAvailable;
    let notes = '';

    if (!newStatus) {
      notes = prompt('Reason for unavailability (e.g., "Week off", "On leave"):') || '';
    }

    setActionLoading(true);
    try {
      await toggleStaffAvailability(member._id, { isAvailable: newStatus, notes });
      await fetchStaff();
      alert(`Staff member marked as ${newStatus ? 'available' : 'unavailable'}`);
    } catch (error) {
      console.error('Error toggling availability:', error);
      alert('Failed to update availability');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (memberId) => {
    if (!confirm('Are you sure you want to delete this staff member?')) return;

    setActionLoading(true);
    try {
      await deleteStaff(memberId);
      await fetchStaff();
      alert('Staff member deleted successfully!');
    } catch (error) {
      console.error('Error deleting staff:', error);
      alert('Failed to delete staff member');
    } finally {
      setActionLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      role: 'Attendee',
      phone: '',
      shift: '',
      specialization: 'General',
    });
    setEditingStaff(null);
    setShowModal(false);
  };

  const managers = staff.filter(s => s.role === 'Manager');
  const attendees = staff.filter(s => s.role === 'Attendee');

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Staff</h1>
            <p className="text-gray-600 mt-2">Add, edit, and manage hostel staff members</p>
          </div>
          <div className="flex gap-3">
            {staff.length === 0 && (
              <button
                onClick={handleInitializeStaff}
                disabled={actionLoading}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                Initialize Default Staff
              </button>
            )}
            <button
              onClick={() => setShowModal(true)}
              disabled={actionLoading}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all disabled:opacity-50"
            >
              ➕ Add Staff Member
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : staff.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <span className="text-6xl mb-4 block">👥</span>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Staff Members</h3>
            <p className="text-gray-600 mb-6">Click the button above to initialize default staff or add manually</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Managers */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                Managers
                <span className="ml-3 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                  {managers.length}
                </span>
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {managers.map((member) => (
                  <StaffCard
                    key={member._id}
                    member={member}
                    onEdit={handleEdit}
                    onToggleAvailability={handleToggleAvailability}
                    onDelete={handleDelete}
                    actionLoading={actionLoading}
                  />
                ))}
              </div>
            </div>

            {/* Attendees */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                Attendees
                <span className="ml-3 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                  {attendees.length}
                </span>
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {attendees.map((member) => (
                  <StaffCard
                    key={member._id}
                    member={member}
                    onEdit={handleEdit}
                    onToggleAvailability={handleToggleAvailability}
                    onDelete={handleDelete}
                    actionLoading={actionLoading}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">
                {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Manager">Manager</option>
                    <option value="Attendee">Attender</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Shift *</label>
                  <input
                    type="text"
                    value={formData.shift}
                    onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                    required
                    placeholder="e.g., 09am to 05pm"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Specialization</label>
                  <select
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="General">General</option>
                    <option value="Plumbing">Plumbing</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Carpentry">Carpentry</option>
                    <option value="Cleaning">Cleaning</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {actionLoading ? 'Saving...' : editingStaff ? 'Update' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const StaffCard = ({ member, onEdit, onToggleAvailability, onDelete, actionLoading }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
    <div className="flex items-start space-x-4 mb-4">
      <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
        <span className="text-white text-xl font-bold">{member.name.charAt(0)}</span>
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-gray-900">{member.name}</h3>
        <p className="text-sm text-gray-600">{member.role}</p>
      </div>
    </div>

    <div className="space-y-2 text-sm text-gray-600 mb-4">
      <div>📞 {member.phone}</div>
      <div>🕐 {member.shift}</div>
      {member.specialization && member.specialization !== 'General' && (
        <div>🔧 {member.specialization}</div>
      )}
      {member.notes && (
        <div className="bg-yellow-50 p-2 rounded text-xs">ℹ️ {member.notes}</div>
      )}
    </div>

    <div className="mb-4">
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
        member.isAvailable ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
      }`}>
        <span className={`w-2 h-2 rounded-full mr-2 ${member.isAvailable ? 'bg-green-500' : 'bg-gray-500'}`}></span>
        {member.isAvailable ? 'Available' : 'Not Available'}
      </span>
    </div>

    <div className="flex gap-2">
      <button
        onClick={() => onEdit(member)}
        disabled={actionLoading}
        className="flex-1 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors disabled:opacity-50"
      >
        Edit
      </button>
      <button
        onClick={() => onToggleAvailability(member)}
        disabled={actionLoading}
        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
          member.isAvailable
            ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
            : 'bg-green-50 text-green-700 hover:bg-green-100'
        }`}
      >
        {member.isAvailable ? 'Mark Off' : 'Mark On'}
      </button>
      <button
        onClick={() => onDelete(member._id)}
        disabled={actionLoading}
        className="py-2 px-3 bg-red-50 text-red-600 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  </div>
);

export default ManageStaff;