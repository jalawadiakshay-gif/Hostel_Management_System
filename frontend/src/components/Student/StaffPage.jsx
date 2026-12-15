import { useState, useEffect } from 'react';
import { getAvailableStaff } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useAppConfig } from '../../hooks/useAppConfig';
import Navbar from '../Shared/Navbar';

const StaffPage = () => {
  const { user } = useAuth();
  const emergencyPhone = useAppConfig()?.emergencyPhone;
  const [staff, setStaff] = useState({ managers: [], attendees: [] });
  const [loading, setLoading] = useState(true);


  const fetchStaff = async () => {
    try {
      const response = await getAvailableStaff();
      const allStaff = response.data.staff;

      // Filter based on current time
      const now = new Date();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentTimeValue = currentHours * 60 + currentMinutes;

      const filterByTime = (staffList) => {
        return staffList.filter(member => {
          if (!member.startTime || !member.endTime) return true; // Show if no times set (e.g. legacy)

          const [startH, startM] = member.startTime.split(':').map(Number);
          const [endH, endM] = member.endTime.split(':').map(Number);

          const startValue = startH * 60 + startM;
          const endValue = endH * 60 + endM;

          if (endValue < startValue) {
            // Overnight shift (e.g. 20:00 to 08:00)
            return currentTimeValue >= startValue || currentTimeValue <= endValue;
          } else {
            // Regular day shift
            return currentTimeValue >= startValue && currentTimeValue <= endValue;
          }
        });
      };

      setStaff({
        managers: filterByTime(allStaff.managers || []),
        attendees: filterByTime(allStaff.attendees || [])
      });
    } catch (error) {
      console.error('Error fetching staff:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const StaffCard = ({ member }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow group">
      <div className="flex items-start space-x-4">
        {/* Avatar */}
        <div className="w-16 h-16 bg-white border border-gray-100 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm group-hover:border-kle-red/20 transition-colors">
          <span className="text-kle-red text-2xl font-bold">
            {member.name.charAt(0).toUpperCase()}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1">
          <h3 className="text-lg font-bold text-gray-900 mb-1">{member.name}</h3>

          <div className="space-y-2 text-sm mt-3">
            <div className="flex items-center text-gray-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">{member.role}</span>
            </div>

            <div className="flex items-center text-gray-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
              <a href={`tel:${member.phone}`} className="hover:text-kle-red transition-colors">
                {member.phone}
              </a>
            </div>

            <div className="flex items-center text-gray-600">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <span>{member.shift}</span>
            </div>

            {member.specialization && member.specialization !== 'General' && (
              <div className="flex items-center text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                <span>{member.specialization}</span>
              </div>
            )}

            {member.notes && (
              <div className="flex items-start text-gray-600 bg-yellow-50 p-2 rounded-lg border border-yellow-100 mt-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-yellow-500 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <span className="text-xs">{member.notes}</span>
              </div>
            )}
          </div>

          {/* Status Badge */}
          <div className="mt-4 pt-3 border-t border-gray-50">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${member.isAvailable
              ? 'bg-green-50 text-green-700 border border-green-100'
              : 'bg-gray-100 text-gray-600 border border-gray-200'
              }`}>
              <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${member.isAvailable ? 'bg-green-500' : 'bg-gray-400'
                }`}></span>
              {member.isAvailable ? 'Available Now' : 'Currently Unavailable'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Hostel Staff</h1>
          <p className="text-gray-600 mt-2">
            View staff members and their availability{user?.hostelName ? ` - ${user.hostelName} Hostel` : ''}
          </p>
        </div>

        {/* Info Banner */}
        <div className="bg-white border border-l-4 border-l-kle-red border-gray-100 rounded-lg p-6 mb-8 shadow-sm">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-kle-red" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="font-semibold text-gray-900 mb-1">Need Immediate Help?</h3>
              <p className="text-gray-600 text-sm">
                You can directly contact the staff members listed below during their shift hours.
                For non-urgent issues, please raise a complaint through the system.
              </p>
            </div>
          </div>
        </div>

        {/* Managers Section */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">Managers</h2>
            <span className="ml-3 px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
              {staff.managers.length}
            </span>
          </div>

          {staff.managers.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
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
          <div className="flex items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">Attendees</h2>
            <span className="ml-3 px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
              {staff.attendees.length}
            </span>
          </div>

          {staff.attendees.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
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

        {/* Contact Info (shown when EMERGENCY_PHONE is set on the server) */}
        {emergencyPhone && (
        <div className="mt-8 bg-gradient-to-r from-red-800 to-kle-red rounded-xl p-8 text-white text-center sm:text-left sm:flex sm:items-center sm:justify-between shadow-lg">
          <div>
            <h3 className="text-xl font-bold mb-2">Emergency Contact</h3>
            <p className="text-red-100 opacity-90">
              For urgent maintenance issues outside of regular hours
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center justify-center sm:justify-start bg-white/10 backdrop-blur-sm rounded-lg px-6 py-3 border border-white/20 hover:bg-white/20 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            <a href={`tel:${emergencyPhone.replace(/[^\d+]/g, '')}`} className="text-xl font-bold hover:underline">
              {emergencyPhone}
            </a>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

export default StaffPage;