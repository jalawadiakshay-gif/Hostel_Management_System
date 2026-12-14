export const normalizeHostelName = (name) => String(name || '')
  .trim()
  .replace(/\s+hostel$/i, '')
  .toLowerCase();

export const staffServesHostel = (staff, hostelName) => (
  Array.isArray(staff?.hostels)
  && staff.hostels.some((name) => normalizeHostelName(name) === normalizeHostelName(hostelName))
);
