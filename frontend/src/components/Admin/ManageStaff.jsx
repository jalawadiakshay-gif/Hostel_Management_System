import { useState, useEffect } from 'react';
import { getAllStaff, addStaff, updateStaff, toggleStaffAvailability, deleteStaff, initializeStaff } from '../../services/api';
import { HOSTEL_NAMES } from '../../utils/constants';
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
    hostels: [],
  });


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

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleInitializeStaff = async () => {
    if (!confirm('This adds 8 sample staff without real names or phone numbers. Continue?')) return;

    setActionLoading(true);
    try {
      await initializeStaff();
      await fetchStaff();
      alert('Sample staff added. Replace them with your own staff.');
    } catch (error) {
      console.error('Error initializing staff:', error);
      alert(error.response?.data?.message || 'Failed to initialize staff');
    } finally {
      setActionLoading(false);
    }
  };



  const parseShiftToTimes = (shiftString) => {
    try {
      const lower = shiftString.toLowerCase().replace(/\./g, '');
      const regex = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*(?:to|-)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/;
      const match = lower.match(regex);

      if (!match) return { startTime: '00:00', endTime: '00:00' };

      const to24 = (h, m, ap) => {
        let hour = parseInt(h);
        const min = m ? parseInt(m) : 0;
        if (ap === 'pm' && hour !== 12) hour += 12;
        if (ap === 'am' && hour === 12) hour = 0;
        return `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
      };

      const [_, h1, m1, ap1, h2, m2, ap2] = match;
      return {
        startTime: to24(h1, m1, ap1),
        endTime: to24(h2, m2, ap2)
      };
    } catch {
      return { startTime: '00:00', endTime: '00:00' };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    // Frontend Validation
    if (formData.name.trim().length < 3) {
      alert('Name must be at least 3 characters long');
      setActionLoading(false);
      return;
    }

    if (!/^[6-9]\d{9}$/.test(formData.phone.replace(/\D/g, ''))) {
      alert('Please enter a valid 10-digit phone number');
      setActionLoading(false);
      return;
    }

    // Parse extracted times from manual shift string
    const { startTime, endTime } = parseShiftToTimes(formData.shift);
    const finalData = { ...formData, startTime, endTime };

    try {
      if (editingStaff) {
        await updateStaff(editingStaff._id, finalData);
        alert('Staff member updated successfully!');
      } else {
        await addStaff(finalData);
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
      hostels: member.hostels || [],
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
      // alert(`Staff member marked as ${newStatus ? 'available' : 'unavailable'}`);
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
      hostels: [],
    });
    setEditingStaff(null);
    setShowModal(false);
  };

  const managers = staff.filter(s => s.role === 'Manager');
  const attendees = staff.filter(s => s.role === 'Attendee');

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Staff</h1>
            <p className="text-gray-600 mt-2">Add, edit, and manage hostel staff members</p>
          </div>
          <div className="flex gap-3">
            {staff.length === 0 && (
              <button
                onClick={handleInitializeStaff}
                disabled={actionLoading}
                className="px-6 py-2.5 bg-gray-800 text-white rounded-lg font-semibold hover:bg-gray-900 transition-colors disabled:opacity-50 text-sm shadow-sm"
              >
                Add Sample Staff
              </button>
            )}
            <button
              onClick={() => setShowModal(true)}
              disabled={actionLoading}
              className="px-6 py-2.5 bg-kle-red text-white number-md rounded-lg font-semibold hover:bg-red-700 transition-colors shadow-sm flex items-center text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Staff Member
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
          </div>
        ) : staff.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Staff Members</h3>
            <p className="text-gray-600 mb-6">Click the button above to initialize default staff or add manually</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Managers */}
            {managers.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                  Managers
                  <span className="ml-3 px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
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
            )}

            {/* Attendees */}
            {attendees.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                  Attendees
                  <span className="ml-3 px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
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
            )}
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm transition-all">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-gray-100 transform transition-all scale-100 max-h-[90vh] flex flex-col overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex-shrink-0 flex items-center bg-white z-10">
                <div className="h-8 w-1 bg-kle-red rounded-full mr-3"></div>
                <h3 className="text-xl font-bold text-gray-900">
                  {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
                </h3>
              </div>

              <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                <form id="staffForm" onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-transparent transition-all hover:border-gray-400"
                      placeholder="Enter staff name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Role *</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-transparent transition-all bg-white hover:border-gray-400"
                    >
                      <option value="Manager">Manager</option>
                      <option value="Attendee">Attender</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone *</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-transparent transition-all hover:border-gray-400"
                      placeholder="Enter phone number"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Shift *</label>
                    <input
                      type="text"
                      value={formData.shift}
                      onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                      required
                      placeholder="e.g., 09am to 05pm"
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-transparent transition-all hover:border-gray-400"
                    />
                    <p className="text-xs text-gray-500 mt-1">Format: 09am to 05pm</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Specialization</label>
                    <select
                      value={formData.specialization}
                      onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-transparent transition-all bg-white hover:border-gray-400"
                    >
                      <option value="General">General</option>
                      <option value="Plumbing">Plumbing</option>
                      <option value="Electrical">Electrical</option>
                      <option value="Carpentry">Carpentry</option>
                      <option value="Cleaning">Cleaning</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assigned Hostels *
                    </label>
                    <div className="space-y-2 bg-gray-50 p-3 rounded-lg border border-gray-200">
                      {HOSTEL_NAMES.map((hostel) => (
                        <label key={hostel} className="flex items-center space-x-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.hostels.includes(hostel)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  hostels: [...formData.hostels, hostel]
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  hostels: formData.hostels.filter(h => h !== hostel)
                                });
                              }
                            }}
                            className="h-4 w-4 text-kle-red rounded border-gray-300 focus:ring-kle-red transition duration-150 ease-in-out"
                          />
                          <span className="text-sm text-gray-700">{hostel}</span>
                        </label>
                      ))}
                    </div>
                    {formData.hostels.length === 0 && (
                      <p className="text-xs text-red-500 mt-1">Please select at least one hostel</p>
                    )}
                  </div>

                </form>
              </div>

              <div className="p-6 border-t border-gray-100 bg-gray-50 flex-shrink-0 flex gap-3 rounded-b-xl z-10">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-2.5 bg-white text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors border border-gray-300 shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="staffForm"
                  disabled={actionLoading}
                  className="flex-1 py-2.5 bg-kle-red text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 shadow-sm"
                >
                  {actionLoading ? 'Saving...' : editingStaff ? 'Update Staff' : 'Add Staff'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const StaffCard = ({ member, onEdit, onToggleAvailability, onDelete, actionLoading }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all group">
    <div className="flex items-start space-x-4 mb-4">
      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center flex-shrink-0 text-kle-red font-bold text-xl border border-gray-100 shadow-sm group-hover:border-kle-red/20 transition-colors">
        {member.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-bold text-gray-900 truncate text-lg">{member.name}</h3>
        <p className="text-sm text-gray-500 font-medium">{member.role}</p>
      </div>
    </div>

    <div className="space-y-2.5 text-sm text-gray-600 mb-5">
      <div className="flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
        {member.phone}
      </div>
      <div className="flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {member.shift}
      </div>
      {member.specialization && member.specialization !== 'General' && (
        <div className="flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {member.specialization}
        </div>
      )}
      {member.hostels && member.hostels.length > 0 && (
        <div className="flex items-start mt-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2.5 text-gray-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <div className="flex flex-wrap gap-1">
            {member.hostels.map((hostel, idx) => (
              <span key={idx} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded border border-gray-200">
                {hostel}
              </span>
            ))}
          </div>
        </div>
      )}
      {member.notes && (
        <div className="bg-yellow-50 p-2 rounded-lg text-xs text-yellow-800 flex items-start mt-2 border border-yellow-100">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {member.notes}
        </div>
      )}
    </div>

    <div className="mb-5 flex items-center justify-between">
      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${member.isAvailable ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${member.isAvailable ? 'bg-green-500' : 'bg-red-500'}`}></span>
        {member.isAvailable ? 'Available' : 'Unavailable'}
      </span>
    </div>

    <div className="flex gap-2">
      <button
        onClick={() => onEdit(member)}
        disabled={actionLoading}
        className="flex-1 py-2 bg-white text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 border border-gray-200 shadow-sm"
      >
        Edit
      </button>
      <button
        onClick={() => onToggleAvailability(member)}
        disabled={actionLoading}
        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 border ${member.isAvailable
          ? 'bg-red-50 text-red-700 hover:bg-red-100 border-red-200'
          : 'bg-green-50 text-green-700 hover:bg-green-100 border-green-200'
          }`}
      >
        {member.isAvailable ? 'Mark Off' : 'Mark On'}
      </button>
      <button
        onClick={() => onDelete(member._id)}
        disabled={actionLoading}
        className="py-2 px-3 bg-white text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50 border border-red-100 shadow-sm hover:border-red-200"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  </div>
);

export default ManageStaff;