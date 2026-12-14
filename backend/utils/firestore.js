import { Timestamp } from '../config/firebase.js';

// Recursively convert Firestore Timestamps into JavaScript Dates so values
// serialize to ISO strings in API responses, as the frontend expects.
export const toPlain = (value) => {
  if (value instanceof Timestamp) return value.toDate();
  if (Array.isArray(value)) return value.map(toPlain);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, toPlain(inner)]));
  }
  return value;
};

// Convert a document snapshot into a plain object with `_id` (kept for API
// compatibility with the existing frontend) and `id`.
export const fromDoc = (snapshot) => {
  if (!snapshot?.exists) return null;
  return { _id: snapshot.id, id: snapshot.id, ...toPlain(snapshot.data()) };
};

// Document ids from URLs must be non-empty and must not contain a slash.
export const isValidId = (id) => typeof id === 'string' && id.length > 0 && id.length <= 128 && !id.includes('/');

export const toMillis = (value) => (value instanceof Date ? value.getTime() : new Date(value || 0).getTime());

// Sort helper: newest first by a date field.
export const byNewest = (field = 'createdAt') => (a, b) => toMillis(b[field]) - toMillis(a[field]);

// Remove keys whose value is undefined so they are not sent to Firestore.
export const compact = (object) => Object.fromEntries(
  Object.entries(object).filter(([, value]) => value !== undefined),
);
