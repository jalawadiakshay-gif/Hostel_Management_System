import { v2 as cloudinary } from 'cloudinary';

export const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME
  && process.env.CLOUDINARY_API_KEY
  && process.env.CLOUDINARY_API_SECRET,
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export const uploadToCloudinary = async (filePath, folder = 'hostel-complaints') => {
  if (!isCloudinaryConfigured) {
    return { success: false, notConfigured: true, error: 'Cloudinary is not configured.' };
  }

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: 'image',
      transformation: [
        { width: 800, height: 800, crop: 'limit' },
        { quality: 'auto' },
      ],
    });

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error.message);
    return { success: false, error: error.message };
  }
};

export const deleteFromCloudinary = async (publicId) => {
  if (!isCloudinaryConfigured) return { success: false, notConfigured: true };

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return { success: true };
  } catch (error) {
    console.error('❌ Cloudinary delete error:', error.message);
    return { success: false, error: error.message };
  }
};

export default cloudinary;
