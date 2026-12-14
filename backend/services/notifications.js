import User from '../models/User.js';
import { appUrl, sendNoticeEmail, sendStatusUpdateEmail } from '../config/email.js';
import { normalizeEmail } from '../utils/constants.js';

// Emails never undo or block the change that triggered them: failures are
// logged and reported as { success: false }.

// Registered administrator accounts, plus the address in ADMIN_EMAIL.
export const adminRecipients = async () => {
  const admins = await User.listByRole('admin');
  const emails = new Set(admins.filter((admin) => admin.isVerified).map((admin) => admin.email));
  const configured = normalizeEmail(process.env.ADMIN_EMAIL);
  if (configured) emails.add(configured);
  return [...emails];
};

export const notifyAdmins = async (notice) => {
  try {
    const to = await adminRecipients();
    if (to.length === 0) return { success: false, error: 'No administrator email configured.' };
    return await sendNoticeEmail({ link: `${appUrl()}/admin/complaints`, linkLabel: 'Open complaints', ...notice, to });
  } catch (error) {
    console.error('Admin notification failed:', error.message);
    return { success: false, error: error.message };
  }
};

// Tell the student who raised a complaint about a change to it.
export const notifyStudent = async (complaint, status, note = '') => {
  try {
    if (!complaint.student?.email) return { success: false, error: 'Student has no email.' };
    return await sendStatusUpdateEmail(
      complaint.student.email,
      complaint.title,
      status,
      complaint.student.name,
      complaint.complaintId,
      note,
      `${appUrl()}/student/complaints/${complaint.id}`,
    );
  } catch (error) {
    console.error('Student notification failed:', error.message);
    return { success: false, error: error.message };
  }
};

export const describeLocation = (complaint) => (
  `${complaint.hostelName}, Block ${complaint.block}, Room ${complaint.roomNumber}`
);
