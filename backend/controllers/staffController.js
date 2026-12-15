import Staff from '../models/Staff.js';
import { staffServesHostel } from '../utils/hostel.js';
import { sendError, fail } from '../utils/http.js';
import { HOSTELS, PHONE_REGEX, SPECIALIZATIONS, STAFF_ROLES } from '../utils/constants.js';

const isValidName = (name) => typeof name === 'string' && name.trim().length >= 3 && !/^(.)\1+$/.test(name.trim());
const isValidPhone = (phone) => typeof phone === 'string' && PHONE_REGEX.test(phone.replace(/\D/g, ''));
const isValidTime = (time) => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
const isValidHostelList = (hostels) => Array.isArray(hostels)
  && hostels.length > 0
  && hostels.every((hostel) => HOSTELS.some((name) => staffServesHostel({ hostels: [hostel] }, name)));

// Validate the fields that are present; `required` lists the ones that must be.
const validateStaff = (data, required = []) => {
  const missing = required.filter((field) => data[field] === undefined || data[field] === '');
  if (missing.length) return `Please provide all required fields (${missing.join(', ')})`;
  if (data.name !== undefined && !isValidName(data.name)) return 'Name must be at least 3 characters long and valid';
  if (data.phone !== undefined && !isValidPhone(data.phone)) return 'Please enter a valid 10-digit phone number';
  if (data.role !== undefined && !STAFF_ROLES.includes(data.role)) return `Role must be one of: ${STAFF_ROLES.join(', ')}`;
  if (data.specialization !== undefined && !SPECIALIZATIONS.includes(data.specialization)) return 'Invalid specialization';
  if (data.startTime !== undefined && !isValidTime(data.startTime)) return 'Start time must be in HH:mm format';
  if (data.endTime !== undefined && !isValidTime(data.endTime)) return 'End time must be in HH:mm format';
  if (data.hostels !== undefined && !isValidHostelList(data.hostels)) return 'Please select at least one valid hostel';
  if (data.isAvailable !== undefined && typeof data.isAvailable !== 'boolean') return 'isAvailable must be true or false';
  return null;
};

const pickStaffFields = (body) => {
  const fields = ['name', 'role', 'phone', 'shift', 'startTime', 'endTime', 'hostels', 'specialization', 'isAvailable', 'notes'];
  const picked = Object.fromEntries(fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));
  ['name', 'phone', 'shift', 'notes'].forEach((field) => {
    if (typeof picked[field] === 'string') picked[field] = picked[field].trim();
  });
  return picked;
};

// @desc    Get all staff
// @route   GET /api/staff
// @access  Private
export const getAllStaff = async (req, res) => {
  try {
    const { role, isAvailable } = req.query;
    const staff = await Staff.list({
      role,
      isAvailable: isAvailable === undefined ? undefined : isAvailable === 'true',
    });
    return res.status(200).json({ success: true, count: staff.length, staff });
  } catch (error) {
    return sendError(res, error, 'Get all staff');
  }
};

// @desc    Get available staff (students see only staff serving their hostel)
// @route   GET /api/staff/available
// @access  Private
export const getAvailableStaff = async (req, res) => {
  try {
    let staff = await Staff.list({ isAvailable: true });

    if (req.user?.role === 'student' && req.user.hostelName) {
      staff = staff.filter((member) => staffServesHostel(member, req.user.hostelName));
    }

    return res.status(200).json({
      success: true,
      staff: {
        managers: staff.filter((member) => member.role === 'Manager'),
        attendees: staff.filter((member) => member.role === 'Attendee'),
        total: staff.length,
      },
    });
  } catch (error) {
    return sendError(res, error, 'Get available staff');
  }
};

// @desc    Get single staff member
// @route   GET /api/staff/:id
// @access  Private
export const getStaff = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) return fail(res, 404, 'Staff member not found');
    return res.status(200).json({ success: true, staff });
  } catch (error) {
    return sendError(res, error, 'Get staff');
  }
};

// @desc    Add new staff member
// @route   POST /api/staff
// @access  Private (Admin)
export const addStaff = async (req, res) => {
  try {
    const data = {
      hostels: ['Nrupatunga'],
      specialization: 'General',
      isAvailable: true,
      notes: '',
      ...pickStaffFields(req.body),
    };

    const problem = validateStaff(data, ['name', 'role', 'phone', 'shift', 'startTime', 'endTime']);
    if (problem) return fail(res, 400, problem);

    const staff = await Staff.create(data);
    return res.status(201).json({ success: true, message: 'Staff member added successfully', staff });
  } catch (error) {
    return sendError(res, error, 'Add staff');
  }
};

// @desc    Update staff member
// @route   PUT /api/staff/:id
// @access  Private (Admin)
export const updateStaff = async (req, res) => {
  try {
    const existing = await Staff.findById(req.params.id);
    if (!existing) return fail(res, 404, 'Staff member not found');

    const changes = pickStaffFields(req.body);
    // Empty strings for required fields mean "unchanged", as before.
    ['name', 'role', 'phone', 'shift', 'startTime', 'endTime', 'specialization'].forEach((field) => {
      if (changes[field] === '') delete changes[field];
    });

    const problem = validateStaff(changes);
    if (problem) return fail(res, 400, problem);

    const staff = await Staff.update(existing.id, changes);
    return res.status(200).json({ success: true, message: 'Staff member updated successfully', staff });
  } catch (error) {
    return sendError(res, error, 'Update staff');
  }
};

// @desc    Toggle staff availability
// @route   PUT /api/staff/:id/availability
// @access  Private (Admin)
export const toggleAvailability = async (req, res) => {
  try {
    const { isAvailable, notes } = req.body;
    if (typeof isAvailable !== 'boolean') return fail(res, 400, 'Please provide isAvailable as true or false');

    const existing = await Staff.findById(req.params.id);
    if (!existing) return fail(res, 404, 'Staff member not found');

    const staff = await Staff.update(existing.id, { isAvailable, notes: String(notes || '').trim() });
    return res.status(200).json({
      success: true,
      message: `Staff member marked as ${isAvailable ? 'available' : 'unavailable'}`,
      staff,
    });
  } catch (error) {
    return sendError(res, error, 'Toggle availability');
  }
};

// @desc    Delete staff member
// @route   DELETE /api/staff/:id
// @access  Private (Admin)
export const deleteStaff = async (req, res) => {
  try {
    const existing = await Staff.findById(req.params.id);
    if (!existing) return fail(res, 404, 'Staff member not found');

    await Staff.remove(existing.id);
    return res.status(200).json({ success: true, message: 'Staff member deleted successfully' });
  } catch (error) {
    return sendError(res, error, 'Delete staff');
  }
};

// @desc    Add sample staff to an empty directory (placeholders, not real people)
// @route   POST /api/staff/initialize
// @access  Private (Admin) - use once to populate data
export const initializeStaff = async (req, res) => {
  try {
    if ((await Staff.count()) > 0) return fail(res, 400, 'Staff data already exists. Use update instead.');

    // The phone number is not a valid one on purpose: nobody can be called by
    // mistake, and saving an edit asks the administrator for a real number.
    const sampleStaff = [
      // Managers
      {
        name: 'Sample Manager 1',
        role: 'Manager',
        shift: '09:00 AM - 05:00 PM',
        startTime: '09:00',
        endTime: '17:00',
        hostels: ['Nrupatunga Hostel', 'Sahyadri'],
        isAvailable: true,
      },
      {
        name: 'Sample Manager 2',
        role: 'Manager',
        shift: '12:00 PM - 08:00 PM',
        startTime: '12:00',
        endTime: '20:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Sample Manager 3',
        role: 'Manager',
        shift: '08:00 PM - 08:00 AM',
        startTime: '20:00',
        endTime: '08:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      // Attendees
      {
        name: 'Sample Attendee 1',
        role: 'Attendee',
        shift: 'Week off',
        startTime: '00:00',
        endTime: '00:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: false,
        notes: 'Week off',
      },
      {
        name: 'Sample Attendee 2',
        role: 'Attendee',
        shift: '08:00 AM - 04:00 PM',
        startTime: '08:00',
        endTime: '16:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Sample Attendee 3',
        role: 'Attendee',
        shift: '12:00 PM - 08:00 PM',
        startTime: '12:00',
        endTime: '20:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Sample Attendee 4',
        role: 'Attendee',
        shift: '08:00 PM - 08:00 AM',
        startTime: '20:00',
        endTime: '08:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Sample Attendee 5',
        role: 'Attendee',
        shift: '08:00 PM - 08:00 AM',
        startTime: '20:00',
        endTime: '08:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
    ];

    const staff = await Staff.createMany(sampleStaff.map((member) => ({
      phone: '0000000000',
      specialization: 'General',
      notes: '',
      ...member,
    })));

    return res.status(201).json({
      success: true,
      message: 'Sample staff added. Replace them with your own staff.',
      count: staff.length,
      staff,
    });
  } catch (error) {
    return sendError(res, error, 'Initialize staff');
  }
};
