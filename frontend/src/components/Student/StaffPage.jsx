import { useState, useEffect } from 'react';
import { getAvailableStaff } from '../../services/api';
import Navbar from '../Shared/Navbar';

const StaffPage = () => {
  const [staff, setStaff] = useState({ managers: [], attendees: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      const response = await getAvailableStaff();
      setStaff(response.data.staff);
    } catch (error) {
      console.error('Error fetching staff:', error);
    } finally {
      setLoading(false);
    }
  };

  const StaffCard = ({ member }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start space-x-4">
        {/* Avatar */}
        <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
          <span className="text-white text-2xl font-bold">
            {member.name.charAt(0)}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{member.name}</h3>
          
          <div className="space-y-2 text-sm">
            <div className="flex items-center text-gray-600">
              <span className="mr-2">👔</span>
              <span className="font-medium">{member.role}</span>
            </div>
            
            <div className="flex items-center text-gray-600">
              <span className="mr-2">📞</span>
              <a href={`tel:${member.phone}`} className="hover:text-blue-600 transition-colors">
                {member.phone}
              </a>
            </div>
            
            <div className="flex items-center text-gray-600">
              <span className="mr-2">🕐</span>
              <span>{member.shift}</span>
            </div>

            {member.specialization && member.specialization !== 'General' && (
              <div className="flex items-center text-gray-600">
                <span className="mr-2">🔧</span>
                <span>{member.specialization}</span>
              </div>
            )}

            {member.notes && (
              <div className="flex items-start text-gray-600 bg-yellow-50 p-2 rounded-lg">
                <span className="mr-2">ℹ️</span>
                <span className="text-xs">{member.notes}</span>
              </div>
            )}
          </div>

          {/* Status Badge */}
          <div className="mt-3">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
              member.isAvailable
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              <span className={`w-2 h-2 rounded-full mr-2 ${
                member.isAvailable ? 'bg-green-500' : 'bg-gray-500'
              }`}></span>
              {member.isAvailable ? 'Available' : 'Not Available'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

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
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Hostel Staff</h1>
          <p className="text-gray-600 mt-2">
            View staff members and their availability - Nrupatunga Hostel
          </p>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
          <div className="flex items-start">
            <span className="text-3xl mr-4">ℹ️</span>
            <div>
              <h3 className="font-semibold text-blue-900 mb-1">Need Immediate Help?</h3>
              <p className="text-blue-800 text-sm">
                You can directly contact the staff members listed below during their shift hours. 
                For non-urgent issues, please raise a complaint through the system.
              </p>
            </div>
          </div>
        </div>

        {/* Managers Section */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Managers</h2>
            <span className="ml-3 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
              {staff.managers.length}
            </span>
          </div>

          {staff.managers.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <span className="text-4xl mb-2 block">👔</span>
              <p className="text-gray-600">No managers available currently</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {staff.managers.map((manager) => (
                <StaffCard key={manager._id} member={manager} />
              ))}
            </div>
          )}
        </div>

        {/* Attendees Section */}
        <div>
          <div className="flex items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Attendees</h2>
            <span className="ml-3 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium">
              {staff.attendees.length}
            </span>
          </div>

          {staff.attendees.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <span className="text-4xl mb-2 block">👷</span>
              <p className="text-gray-600">No attendees available currently</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {staff.attendees.map((attendee) => (
                <StaffCard key={attendee._id} member={attendee} />
              ))}
            </div>
          )}
        </div>

        {/* Contact Info */}
        <div className="mt-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-8 text-white">
          <h3 className="text-xl font-bold mb-4">Emergency Contact</h3>
          <p className="mb-4">
            For urgent maintenance issues outside of regular hours, please contact:
          </p>
          <div className="flex items-center text-lg font-semibold">
            <span className="mr-3">📞</span>
            <a href="tel:+917090013220" className="hover:underline">
              +91 70900 13220
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffPage;