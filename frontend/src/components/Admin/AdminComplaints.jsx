import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  getComplaints,
  updateComplaintStatus,
  updateComplaintPriority,
  assignComplaint,
  deleteComplaint,
  getAllStaff,
} from '../../services/api';
import Navbar from '../Shared/Navbar';
import { CATEGORIES, HOSTEL_NAMES, PRIORITIES } from '../../utils/constants';
import { getApiErrorMessage } from '../../utils/apiError';

const PRIORITY_STYLES = {
  High: 'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-gray-50 text-gray-600 border-gray-200',
};

const csvCell = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  // Quote every cell; neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const exportComplaintsCsv = (complaints) => {
  const header = ['Complaint ID', 'Title', 'Category', 'Priority', 'Status', 'Overdue', 'Hostel', 'Block', 'Room',
    'Student', 'Student Email', 'Assigned To', 'Created', 'Target Fix By', 'Resolved', 'Times Reopened', 'Rating', 'Feedback'];
  const rows = complaints.map((c) => [
    c.complaintId, c.title, c.category, c.priority, c.status, c.isOverdue ? 'Yes' : 'No',
    c.hostelName, c.block, c.roomNumber,
    c.student?.name, c.student?.email, c.assignedTo?.name,
    c.createdAt ? new Date(c.createdAt).toLocaleString() : '',
    c.status !== 'Resolved' && c.dueAt ? new Date(c.dueAt).toLocaleString() : '',
    c.resolvedAt ? new Date(c.resolvedAt).toLocaleString() : '',
    c.reopenCount || 0,
    c.feedback?.rating ?? '', c.feedback?.comment ?? '',
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `complaints-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

const normalizeHostel = (name) => String(name || '').trim().replace(/\s+hostel$/i, '').toLowerCase();

// The default view is the work queue (open complaints). Every view loads a page
// at a time: the most overdue first in Overdue, newest first in the others.
const STATUS_FILTERS = [
  ['open', 'Open'],
  ['overdue', 'Overdue'],
  ['Pending', 'Pending'],
  ['In Progress', 'In Progress'],
  ['Resolved', 'Resolved'],
  ['all', 'All'],
];
const PAGE_SIZE = 100;

const AdminComplaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState(() => {
    const requested = searchParams.get('status');
    return STATUS_FILTERS.some(([value]) => value === requested) ? requested : 'open';
  });
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [hostelFilter, setHostelFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const eligibleStaff = staff.filter((member) => (
    member.isAvailable
    && member.hostels?.some((hostel) => normalizeHostel(hostel) === normalizeHostel(selectedComplaint?.hostelName))
  ));


  const buildParams = () => {
    const params = { limit: PAGE_SIZE };
    if (filter !== 'all') params.status = filter;
    if (categoryFilter !== 'all') params.category = categoryFilter;
    if (hostelFilter !== 'all') params.hostel = hostelFilter;
    if (priorityFilter !== 'all') params.priority = priorityFilter;
    if (search.trim()) params.search = search.trim();
    return params;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await getComplaints(buildParams());
      setComplaints(response.data.complaints);
      setNextCursor(response.data.nextCursor || null);
      setLoadError('');
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Could not load complaints.'));
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const response = await getComplaints({ ...buildParams(), cursor: nextCursor });
      setComplaints((current) => {
        const shown = new Set(current.map((complaint) => complaint._id));
        return [...current, ...response.data.complaints.filter((complaint) => !shown.has(complaint._id))];
      });
      setNextCursor(response.data.nextCursor || null);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Could not load more complaints.'));
    } finally {
      setLoadingMore(false);
    }
  };

  // Staff are loaded once, for the assign dialog.
  useEffect(() => {
    getAllStaff()
      .then((response) => setStaff(response.data.staff))
      .catch((error) => setLoadError(getApiErrorMessage(error, 'Could not load staff.')));
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchData();
    }, 400); // Debounce search

    return () => clearTimeout(timeoutId);
  }, [filter, categoryFilter, hostelFilter, priorityFilter, search]);

  const handleStatusChange = async (complaintId, newStatus) => {
    // Cancel aborts; an empty note is fine. The note is emailed to the student.
    const note = window.prompt(`Change status to "${newStatus}".\nOptional note for the student (sent by email):`, '');
    if (note === null) return;
    setActionLoading(true);
    try {
      await updateComplaintStatus(complaintId, newStatus, note.trim());
      await fetchData();
    } catch (error) {
      console.error('Error updating status:', error);
      alert(getApiErrorMessage(error, 'Failed to update status'));
    } finally {
      setActionLoading(false);
    }
  };

  const handlePriorityChange = async (complaint, priority) => {
    if (priority === complaint.priority) return;
    setActionLoading(true);
    try {
      await updateComplaintPriority(complaint._id, priority);
      await fetchData();
    } catch (error) {
      alert(getApiErrorMessage(error, 'Failed to change priority'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignStaff = async (complaintId, staffId) => {
    if (!window.confirm('Are you sure you want to assign this staff member?')) return;
    setActionLoading(true);
    try {
      await assignComplaint(complaintId, staffId);
      await fetchData();
      setShowModal(false);
      setSelectedComplaint(null);
    } catch (error) {
      console.error('Error assigning complaint:', error);
      alert(getApiErrorMessage(error, 'Failed to assign complaint'));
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
    } catch (error) {
      console.error('Error deleting complaint:', error);
      alert(getApiErrorMessage(error, 'Failed to delete complaint'));
    } finally {
      setActionLoading(false);
    }
  };

  const openAssignModal = (complaint) => {
    setSelectedComplaint(complaint);
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Complaints</h1>
            <p className="text-gray-600 mt-2">View, assign, and resolve student complaints</p>
          </div>
          <button
            onClick={() => exportComplaintsCsv(complaints)}
            disabled={loading || complaints.length === 0}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            Export CSV ({complaints.length})
          </button>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
              </svg>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-kle-red focus:border-kle-red sm:text-sm transition duration-150 ease-in-out"
              placeholder="Search by Complaint ID (CMP-XXXXXXXX), title, or description..."
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            A full complaint ID is looked up across all complaints. Words are matched in the list below
            {filter === 'Resolved' || filter === 'all' ? ' (load more to search older complaints)' : ''}.
          </p>
        </div>

        {loadError && (
          <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{loadError}</div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Status
              </label>
              <div className="flex flex-wrap gap-2">
                {STATUS_FILTERS.map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => setFilter(value)}
                    aria-pressed={filter === value}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filter === value
                      ? (value === 'overdue' ? 'bg-red-700 text-white' : 'bg-gray-800 text-white')
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    {label}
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
                className="w-full px-4 py-2 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red transition-all"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Priority
              </label>
              <div className="flex flex-wrap gap-2">
                {['all', ...PRIORITIES.map((p) => p.value)].map((priority) => (
                  <button
                    key={priority}
                    onClick={() => setPriorityFilter(priority)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${priorityFilter === priority
                      ? 'bg-gray-800 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    {priority === 'all' ? 'All' : priority}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Hostel
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setHostelFilter('all')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${hostelFilter === 'all'
                    ? 'bg-gray-800 text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  All Hostels
                </button>
                {HOSTEL_NAMES.map((hostel) => (
                  <button
                    key={hostel}
                    onClick={() => setHostelFilter(hostel)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${hostelFilter === hostel
                      ? 'bg-kle-red text-white'
                      : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    {hostel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Complaints List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
          </div>
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {filter === 'open' ? 'No open complaints' : filter === 'overdue' ? 'Nothing is overdue' : 'No complaints found'}
            </h3>
            <p className="text-gray-600">
              {filter === 'open' || filter === 'overdue' ? 'Everything reported has been handled.' : 'Try adjusting your filters'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((complaint) => (
              <div
                key={complaint._id}
                className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4 gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 truncate">
                        <span className="text-gray-500 font-mono mr-2 text-base">#{complaint.complaintId}</span>
                        {complaint.title}
                      </h3>
                      <span className={`px-2.5 py-0.5 rounded text-xs font-medium uppercase tracking-wide border ${complaint.status === 'Resolved' ? 'bg-green-50 text-green-700 border-green-200' :
                        complaint.status === 'In Progress' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                          'bg-yellow-50 text-yellow-700 border-yellow-200'
                        }`}>
                        {complaint.status}
                      </span>
                      {complaint.priority && (
                        <span className={`px-2.5 py-0.5 rounded text-xs font-medium border ${PRIORITY_STYLES[complaint.priority] || PRIORITY_STYLES.Low}`}>
                          {complaint.priority} priority
                        </span>
                      )}
                      {complaint.isOverdue && (
                        <span className="px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wide border bg-red-600 text-white border-red-700">
                          Overdue
                        </span>
                      )}
                      {complaint.reopenCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded text-xs font-medium border bg-amber-50 text-amber-800 border-amber-200">
                          Reopened{complaint.reopenCount > 1 ? ` ×${complaint.reopenCount}` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-600 mb-3 text-sm">{complaint.description}</p>

                    {/* Meta Info */}
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-500">
                      <span className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        {complaint.student?.name}
                      </span>
                      <span className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        {complaint.student?.email}
                      </span>
                      <span className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        {complaint.category}
                      </span>
                      <span className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {complaint.hostelName}, Block {complaint.block}, Room {complaint.roomNumber}
                      </span>
                      <span className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {new Date(complaint.createdAt).toLocaleDateString()}
                      </span>
                      {complaint.status !== 'Resolved' && complaint.dueAt && (
                        <span className={`flex items-center ${complaint.isOverdue ? 'text-red-700 font-semibold' : ''}`}>
                          Target fix by {new Date(complaint.dueAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      )}
                    </div>

                    {complaint.assignedTo && (
                      <div className="mt-3 text-sm text-blue-600 font-medium flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Assigned to: {complaint.assignedTo.name} ({complaint.assignedTo.role})
                      </div>
                    )}
                  </div>

                  {complaint.imageUrl && (
                    <img
                      src={complaint.imageUrl}
                      alt="Complaint"
                      className="w-24 h-24 rounded-md object-cover ml-4 cursor-pointer hover:opacity-90 transition-opacity border border-gray-100"
                      onClick={() => window.open(complaint.imageUrl, '_blank')}
                    />
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-50 mt-4">
                  {/* Status Buttons */}
                  {complaint.status !== 'In Progress' && (
                    <button
                      onClick={() => handleStatusChange(complaint._id, 'In Progress')}
                      disabled={actionLoading}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-md text-sm font-medium hover:bg-indigo-100 transition-colors disabled:opacity-50 border border-indigo-200"
                    >
                      Mark In Progress
                    </button>
                  )}

                  {complaint.status !== 'Resolved' && (
                    <button
                      onClick={() => handleStatusChange(complaint._id, 'Resolved')}
                      disabled={actionLoading}
                      className="px-3 py-1.5 bg-green-50 text-green-700 rounded-md text-sm font-medium hover:bg-green-100 transition-colors disabled:opacity-50 border border-green-200"
                    >
                      Mark Resolved
                    </button>
                  )}

                  {complaint.status !== 'Pending' && (
                    <button
                      onClick={() => handleStatusChange(complaint._id, 'Pending')}
                      disabled={actionLoading}
                      className="px-3 py-1.5 bg-yellow-50 text-yellow-700 rounded-md text-sm font-medium hover:bg-yellow-100 transition-colors disabled:opacity-50 border border-yellow-200"
                    >
                      Mark Pending
                    </button>
                  )}

                  {/* Assign Button */}
                  <button
                    onClick={() => openAssignModal(complaint)}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md text-sm font-medium hover:bg-blue-100 transition-colors disabled:opacity-50 border border-blue-200"
                  >
                    {complaint.assignedTo ? 'Reassign Staff' : 'Assign Staff'}
                  </button>

                  {/* Priority (triage) */}
                  <label className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="sr-only sm:not-sr-only">Priority</span>
                    <select
                      value={complaint.priority}
                      onChange={(e) => handlePriorityChange(complaint, e.target.value)}
                      disabled={actionLoading}
                      aria-label={`Priority of ${complaint.complaintId}`}
                      className="px-2 py-1.5 rounded-md border border-gray-300 text-sm disabled:opacity-50"
                    >
                      {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </label>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDelete(complaint._id)}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-red-50 text-red-700 rounded-md text-sm font-medium hover:bg-red-100 transition-colors disabled:opacity-50 border border-red-200 ml-auto"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Next page (in Resolved and All, the filters apply to each page read) */}
        {!loading && nextCursor && (
          <div className="text-center pt-6">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="px-5 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              {loadingMore ? 'Loading…' : 'Load more complaints'}
            </button>
          </div>
        )}

        {/* Assign Staff Modal */}
        {showModal && selectedComplaint && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Assign Staff Member</h3>

              <div className="mb-6 bg-gray-50 p-4 rounded-md border border-gray-100">
                <p className="text-sm text-gray-700 mb-1"><span className="font-semibold">Complaint:</span> {selectedComplaint.title}</p>
                <p className="text-sm text-gray-700"><span className="font-semibold">Category:</span> {selectedComplaint.category}</p>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto mb-6 pr-2">
                {eligibleStaff.map((member) => (
                  <button
                    key={member._id}
                    onClick={() => handleAssignStaff(selectedComplaint._id, member._id)}
                    disabled={actionLoading}
                    className="w-full p-3 border border-gray-200 rounded-md hover:border-kle-red hover:bg-red-50 transition-all text-left disabled:opacity-50 group"
                  >
                    <div className="font-semibold text-gray-900 group-hover:text-kle-red">{member.name}</div>
                    <div className="text-xs text-gray-500">{member.role} • {member.shift}</div>
                    {member.specialization && member.specialization !== 'General' && (
                      <div className="text-xs text-blue-600 mt-1 font-medium ring-1 ring-blue-100 inline-block px-1.5 py-0.5 rounded bg-blue-50">Spec: {member.specialization}</div>
                    )}
                  </button>
                ))}

                {eligibleStaff.length === 0 && (
                  <p className="text-center text-gray-500 py-4 italic">No available staff members are assigned to this hostel</p>
                )}
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedComplaint(null);
                }}
                className="w-full py-2.5 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-200 transition-colors"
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
