import { getDb } from '../config/firebase.js';
import { fromDoc } from '../utils/firestore.js';

// Firestore collection: categories (document id = category name)
// Fields: name, description, isActive, createdAt, updatedAt.
// Complaint counts are computed from the complaints collection when read, so
// they can never drift out of sync.

const collection = () => getDb().collection('categories');

export const DEFAULT_CATEGORIES = [
  { name: 'Plumbing', description: 'Water leaks, pipe issues, drainage' },
  { name: 'Electrical', description: 'Power issues, lights, switches' },
  { name: 'Carpentry', description: 'Furniture, doors, windows' },
  { name: 'Cleaning', description: 'Room cleaning, waste disposal' },
  { name: 'Other', description: 'General maintenance issues' },
];

// Create any default categories that are missing; existing ones are left untouched.
const initializeCategories = async () => {
  const db = getDb();
  const refs = DEFAULT_CATEGORIES.map((category) => collection().doc(category.name));
  const snapshots = await db.getAll(...refs);
  const batch = db.batch();
  const now = new Date();
  let created = 0;

  snapshots.forEach((snapshot, index) => {
    if (!snapshot.exists) {
      batch.set(refs[index], { ...DEFAULT_CATEGORIES[index], isActive: true, createdAt: now, updatedAt: now });
      created += 1;
    }
  });

  if (created > 0) await batch.commit();
  return created;
};

// Active categories with live complaint counts, most used first.
const getAllWithCounts = async (countsByName = {}) => {
  const snapshot = await collection().get();
  return snapshot.docs
    .map(fromDoc)
    .filter((category) => category.isActive !== false)
    .map((category) => ({ ...category, complaintCount: countsByName[category.name] || 0 }))
    .sort((a, b) => b.complaintCount - a.complaintCount || a.name.localeCompare(b.name));
};

const Category = { initializeCategories, getAllWithCounts };

export default Category;
