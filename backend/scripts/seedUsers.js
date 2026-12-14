import 'dotenv/config';
import connectDB from '../config/firebase.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { normalizeEmail } from '../utils/constants.js';

// Create (or update) the administrator account and an optional student account
// in Firestore. Seeded accounts verify by email OTP and choose their own password.

const seedAccount = async ({ email, name, role, studentDetails = {} }) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return null;

  const existing = await User.findByEmail(normalizedEmail);
  if (existing) {
    await User.update(existing.id, { name, role, ...studentDetails });
    console.log(`Updated ${role} account: ${normalizedEmail}`);
    return existing;
  }

  const user = await User.create({ email: normalizedEmail, name, role, ...studentDetails });
  console.log(`Seeded ${role} account: ${normalizedEmail}`);
  return user;
};

const seed = async () => {
  const adminEmail = normalizeEmail(process.env.SEED_ADMIN_EMAIL || process.env.ADMIN_EMAIL);
  if (!adminEmail) {
    throw new Error('Set SEED_ADMIN_EMAIL (or ADMIN_EMAIL) in backend/.env before seeding.');
  }
  if (!User.isAdminEmail(adminEmail)) {
    throw new Error('The seed admin email must match ADMIN_EMAIL or start with admin@.');
  }

  await connectDB();
  await seedAccount({
    email: adminEmail,
    name: process.env.SEED_ADMIN_NAME || 'Hostel Administrator',
    role: 'admin',
  });

  const studentEmail = normalizeEmail(process.env.SEED_STUDENT_EMAIL);
  if (studentEmail) {
    const studentDetails = {
      roomNumber: process.env.SEED_STUDENT_ROOM,
      block: process.env.SEED_STUDENT_BLOCK,
      hostelName: process.env.SEED_STUDENT_HOSTEL,
    };
    if (Object.values(studentDetails).some((value) => !value)) {
      throw new Error('Set SEED_STUDENT_ROOM, SEED_STUDENT_BLOCK, and SEED_STUDENT_HOSTEL for a student seed account.');
    }

    await seedAccount({
      email: studentEmail,
      name: process.env.SEED_STUDENT_NAME || 'Hostel Student',
      role: 'student',
      studentDetails,
    });
  }

  await Category.initializeCategories();
  console.log('Seeding complete. Seeded accounts must verify by email and set their own passwords.');
  console.log('Add more residents from the admin portal: Students → Add student / Import list.');
};

try {
  await seed();
  process.exit(0);
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exit(1);
}
