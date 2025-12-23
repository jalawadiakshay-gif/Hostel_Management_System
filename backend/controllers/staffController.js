import Staff from '../models/Staff.js';

// @desc    Get all staff
// @route   GET /api/staff
// @access  Private
export const getAllStaff = async (req, res) => {
  try {
    const { role, isAvailable } = req.query;

    let query = {};

    if (role) {
      query.role = role;
    }

    if (isAvailable !== undefined) {
      query.isAvailable = isAvailable === 'true';
    }

    const staff = await Staff.find(query).sort({ role: 1, name: 1 });

    res.status(200).json({
      success: true,
      count: staff.length,
      staff,
    });
  } catch (error) {
    console.error('Get all staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get available staff (for students)
// @route   GET /api/staff/available
// @access  Private
export const getAvailableStaff = async (req, res) => {
  try {
    const staff = await Staff.find({ isAvailable: true }).sort({ role: 1, name: 1 });

    // START MODIFICATION
    let filteredStaff = staff;

    // Filter by hostel if user is a student
    if (req.user && req.user.role === 'student' && req.user.hostelName) {
      filteredStaff = staff.filter(s => s.hostels && s.hostels.includes(req.user.hostelName));
    }
    // END MODIFICATION

    // Group by role
    const managers = filteredStaff.filter((s) => s.role === 'Manager');
    const attendees = filteredStaff.filter((s) => s.role === 'Attendee');

    res.status(200).json({
      success: true,
      staff: {
        managers,
        attendees,
        total: filteredStaff.length,
      },
    });
  } catch (error) {
    console.error('Get available staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get single staff member
// @route   GET /api/staff/:id
// @access  Private
export const getStaff = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found',
      });
    }

    res.status(200).json({
      success: true,
      staff,
    });
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Add new staff member (Admin only)
// @route   POST /api/staff
// @access  Private (Admin)
export const addStaff = async (req, res) => {
  try {
    const { name, role, phone, shift, startTime, endTime, hostels, specialization, isAvailable, notes } = req.body;

    // Validate required fields
    if (!name || !role || !phone || !shift || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (name, role, phone, shift, start/end time)',
      });
    }

    // Strict Validation
    if (name.trim().length < 3 || /^(.)\1+$/.test(name.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Name must be at least 3 characters long and valid',
      });
    }

    // Phone validation (10 digits)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone.replace(/\D/g, ''))) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit phone number',
      });
    }

    const staff = await Staff.create({
      name,
      role,
      phone,
      shift,
      startTime,
      endTime,
      hostels: hostels || ['Nrupatunga Hostel'],
      specialization: specialization || 'General',
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      notes: notes || '',
    });

    res.status(201).json({
      success: true,
      message: 'Staff member added successfully',
      staff,
    });
  } catch (error) {
    console.error('Add staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Update staff member (Admin only)
// @route   PUT /api/staff/:id
// @access  Private (Admin)
export const updateStaff = async (req, res) => {
  try {
    const { name, role, phone, shift, startTime, endTime, hostels, specialization, isAvailable, notes } = req.body;

    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found',
      });
    }

    // Validation if updating name or phone
    if (name) {
      if (name.trim().length < 3 || /^(.)\1+$/.test(name.trim())) {
        return res.status(400).json({ success: false, message: 'Name must be at least 3 characters long' });
      }
      staff.name = name;
    }

    if (phone) {
      const phoneRegex = /^[6-9]\d{9}$/;
      if (!phoneRegex.test(phone.replace(/\D/g, ''))) {
        return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit phone number' });
      }
      staff.phone = phone;
    }

    // Update fields
    if (role) staff.role = role;
    if (shift) staff.shift = shift;
    if (startTime) staff.startTime = startTime;
    if (endTime) staff.endTime = endTime;
    if (hostels) staff.hostels = hostels;
    if (specialization) staff.specialization = specialization;
    if (isAvailable !== undefined) staff.isAvailable = isAvailable;
    if (notes !== undefined) staff.notes = notes;

    await staff.save();

    res.status(200).json({
      success: true,
      message: 'Staff member updated successfully',
      staff,
    });
  } catch (error) {
    console.error('Update staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Toggle staff availability (Admin only)
// @route   PUT /api/staff/:id/availability
// @access  Private (Admin)
export const toggleAvailability = async (req, res) => {
  try {
    const { isAvailable, notes } = req.body;

    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found',
      });
    }

    staff.isAvailable = isAvailable;
    staff.notes = notes || '';

    await staff.save();

    res.status(200).json({
      success: true,
      message: `Staff member marked as ${isAvailable ? 'available' : 'unavailable'}`,
      staff,
    });
  } catch (error) {
    console.error('Toggle availability error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Delete staff member (Admin only)
// @route   DELETE /api/staff/:id
// @access  Private (Admin)
export const deleteStaff = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found',
      });
    }

    await staff.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Staff member deleted successfully',
    });
  } catch (error) {
    console.error('Delete staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};

// @desc    Initialize default staff data
// @route   POST /api/staff/initialize
// @access  Private (Admin) - Use once to populate data
export const initializeStaff = async (req, res) => {
  try {
    // Check if staff already exists
    const existingStaff = await Staff.countDocuments();

    if (existingStaff > 0) {
      return res.status(400).json({
        success: false,
        message: 'Staff data already exists. Use update instead.',
      });
    }

    const defaultStaff = [
      // Managers
      {
        name: 'BASAYYA VASTRAD',
        role: 'Manager',
        phone: '7353112608',
        shift: '09:00 AM - 05:00 PM',
        startTime: '09:00',
        endTime: '17:00',
        hostels: ['Nrupatunga Hostel', 'Sahyadri'],
        isAvailable: true,
      },
      {
        name: 'VIJAY BALARADDI',
        role: 'Manager',
        phone: '7829063032',
        shift: '12:00 PM - 08:00 PM',
        startTime: '12:00',
        endTime: '20:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Totayya B',
        role: 'Manager',
        phone: '7090013220',
        shift: '08:00 PM - 08:00 AM',
        startTime: '20:00',
        endTime: '08:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      // Attendees
      {
        name: 'PARASHURAM KALYANI',
        role: 'Attendee',
        phone: '8971930985',
        shift: 'Week off',
        startTime: '00:00',
        endTime: '00:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: false,
        notes: 'Week off',
      },
      {
        name: 'Venkatesh Lingaraddi',
        role: 'Attendee',
        phone: '6366817882',
        shift: '08:00 AM - 04:00 PM',
        startTime: '08:00',
        endTime: '16:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Vinayak Aivarapalli',
        role: 'Attendee',
        phone: '9611601988',
        shift: '12:00 PM - 08:00 PM',
        startTime: '12:00',
        endTime: '20:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'Paramesh Balaraddi',
        role: 'Attendee',
        phone: '8431059051',
        shift: '08:00 PM - 08:00 AM',
        startTime: '20:00',
        endTime: '08:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
      {
        name: 'BASAVARAJ KARIGAR',
        role: 'Attendee',
        phone: '7338605877',
        shift: '08:00 PM - 08:00 AM',
        startTime: '20:00',
        endTime: '08:00',
        hostels: ['Nrupatunga Hostel'],
        isAvailable: true,
      },
    ];

    const staff = await Staff.insertMany(defaultStaff);

    res.status(201).json({
      success: true,
      message: 'Default staff data initialized successfully',
      count: staff.length,
      staff,
    });
  } catch (error) {
    console.error('Initialize staff error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error',
    });
  }
};