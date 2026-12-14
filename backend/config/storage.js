import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { getBucket, isFirebaseStorageConfigured } from './firebase.js';

// Complaint photos are stored in Firebase Storage when FIREBASE_STORAGE_BUCKET is set.
// Without it, complaints are still accepted, just without photos.

export const isImageStorageConfigured = () => isFirebaseStorageConfigured();

const uploadToFirebase = async (filePath, mimetype) => {
  try {
    const bucket = getBucket();
    const destination = `complaints/${Date.now()}-${randomUUID()}${path.extname(filePath).toLowerCase()}`;
    const token = randomUUID();

    await bucket.upload(filePath, {
      destination,
      metadata: {
        contentType: mimetype,
        cacheControl: 'public, max-age=31536000',
        // A download token gives the same URL format as the Firebase client SDK.
        metadata: { firebaseStorageDownloadTokens: token },
      },
    });

    const url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(destination)}?alt=media&token=${token}`;
    return { success: true, url, ref: destination, provider: 'firebase' };
  } catch (error) {
    console.error('❌ Firebase Storage upload error:', error.message);
    return { success: false, error: error.message };
  }
};

export const uploadImage = async (filePath, mimetype) => {
  if (isFirebaseStorageConfigured()) return uploadToFirebase(filePath, mimetype);

  return { success: false, notConfigured: true, error: 'Image storage is not configured.' };
};

export const deleteImage = async ({ provider, ref } = {}) => {
  if (!ref) return { success: true };
  try {
    if (provider === 'firebase') {
      await getBucket().file(ref).delete({ ignoreNotFound: true });
      return { success: true };
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Image delete error:', error.message);
    return { success: false, error: error.message };
  }
};
