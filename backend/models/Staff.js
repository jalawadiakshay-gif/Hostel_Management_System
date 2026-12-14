import { getDb } from '../config/firebase.js';
import { fromDoc, compact, isValidId } from '../utils/firestore.js';

// Firestore collection: staff
// Fields: name, role ('Manager' | 'Attendee'), phone, shift, startTime, endTime,
// hostels[], isAvailable, specialization, notes, createdAt, updatedAt.

const collection = () => getDb().collection('staff');

// Managers first, then attendees, each alphabetically (same order as before).
const byRoleThenName = (a, b) => (
  String(a.role).localeCompare(String(b.role)) || String(a.name).localeCompare(String(b.name))
);

const list = async ({ role, isAvailable } = {}) => {
  const snapshot = await collection().get();
  return snapshot.docs
    .map(fromDoc)
    .filter((member) => (role ? member.role === role : true))
    .filter((member) => (isAvailable === undefined ? true : member.isAvailable === isAvailable))
    .sort(byRoleThenName);
};

const findById = async (id) => {
  if (!isValidId(id)) return null;
  return fromDoc(await collection().doc(id).get());
};

const create = async (data) => {
  const now = new Date();
  const record = compact({ ...data, createdAt: now, updatedAt: now });
  const ref = await collection().add(record);
  return { _id: ref.id, id: ref.id, ...record };
};

const createMany = async (items) => {
  const batch = getDb().batch();
  const now = new Date();
  const created = items.map((item) => {
    const ref = collection().doc();
    const record = compact({ ...item, createdAt: now, updatedAt: now });
    batch.set(ref, record);
    return { _id: ref.id, id: ref.id, ...record };
  });
  await batch.commit();
  return created;
};

const update = async (id, patch) => {
  await collection().doc(id).update(compact({ ...patch, updatedAt: new Date() }));
  return findById(id);
};

const remove = (id) => collection().doc(id).delete();

const count = async (filter = {}) => {
  let query = collection();
  if (filter.isAvailable !== undefined) query = query.where('isAvailable', '==', filter.isAvailable);
  const snapshot = await query.count().get();
  return snapshot.data().count;
};

const getManyByIds = async (ids) => {
  const unique = [...new Set(ids.filter(isValidId))];
  if (unique.length === 0) return new Map();
  const snapshots = await getDb().getAll(...unique.map((id) => collection().doc(id)));
  return new Map(snapshots.filter((s) => s.exists).map((s) => [s.id, fromDoc(s)]));
};

const Staff = { list, findById, create, createMany, update, remove, count, getManyByIds };

export default Staff;
