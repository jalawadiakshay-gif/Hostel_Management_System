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

    // Group by role
    const managers = staff.filter((s) => s.role === 'Manager');
    const attendees = staff.filter((s) => s.role === 'Attendee');

    res.status(200).json({
      success: true,
      staff: {
        managers,
        attendees,
        total: staff.length,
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
    const { name, role, phone, shift, hostelName, specialization, isAvailable, notes } = req.body;

    // Validate required fields
    if (!name || !role || !phone || !shift) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (name, role, phone, shift)',
      });
    }

    const staff = await Staff.create({
      name,
      role,
      phone,
      shift,
      hostelName: hostelName || 'Nrupatunga Hostel',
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
    const { name, role, phone, shift, hostelName, specialization, isAvailable, notes } = req.body;

    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found',
      });
    }

    // Update fields
    if (name) staff.name = name;
    if (role) staff.role = role;
    if (phone) staff.phone = phone;
    if (shift) staff.shift = shift;
    if (hostelName) staff.hostelName = hostelName;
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
        shift: '09am to 05pm',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: true,
      },
      {
        name: 'VIJAY BALARADDI',
        role: 'Manager',
        phone: '7829063032',
        shift: '12pm to 08pm',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: true,
      },
      {
        name: 'Totayya B',
        role: 'Manager',
        phone: '+917090013220',
        shift: '08pm to 08am',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: true,
      },
      // Attendees
      {
        name: 'PARASHURAM KALYANI',
        role: 'Attendee',
        phone: '+91 89719 30985',
        shift: 'Week off',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: false,
        notes: 'Week off',
      },
      {
        name: 'Venkatesh Lingaraddi',
        role: 'Attendee',
        phone: '+91 63668 7882',
        shift: '08am to 04pm',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: true,
      },
      {
        name: 'Vinayak Aivarapalli',
        role: 'Attendee',
        phone: '+91 96116 01988',
        shift: '12pm to 08pm',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: true,
      },
      {
        name: 'Paramesh Balaraddi',
        role: 'Attendee',
        phone: '84310 59051',
        shift: '08pm to 08am',
        hostelName: 'Nrupatunga Hostel',
        isAvailable: true,
      },
      {
        name: 'BASAVARAJ KARIGAR',
        role: 'Attendee',
        phone: '+917338605877',
        shift: '08pm to 08am',
        hostelName: 'Nrupatunga Hostel',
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