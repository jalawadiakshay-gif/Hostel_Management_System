// import { v2 as cloudinary } from 'cloudinary';

// // Configure Cloudinary
// cloudinary.config({
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key: process.env.CLOUDINARY_API_KEY,
//   api_secret: process.env.CLOUDINARY_API_SECRET,
// });

// // Test Cloudinary connection
// const testCloudinaryConnection = async () => {
//   try {
//     await cloudinary.api.ping();
//     console.log('✅ Cloudinary connected successfully');
//   } catch (error) {
//     console.error('❌ Cloudinary connection error:', error.message);
//   }
// };

// testCloudinaryConnection();

// // Function to upload image to Cloudinary
// export const uploadToCloudinary = async (filePath, folder = 'hostel-complaints') => {
//   try {
//     const result = await cloudinary.uploader.upload(filePath, {
//       folder: folder,
//       resource_type: 'auto',
//       transformation: [
//         { width: 800, height: 800, crop: 'limit' }, // Resize large images
//         { quality: 'auto' }, // Optimize quality
//       ],
//     });

//     console.log('✅ Image uploaded to Cloudinary:', result.secure_url);
//     return {
//       success: true,
//       url: result.secure_url,
//       publicId: result.public_id,
//     };
//   } catch (error) {
//     console.error('❌ Cloudinary upload error:', error);
//     return {
//       success: false,
//       error: error.message,
//     };
//   }
// };

// // Function to delete image from Cloudinary
// export const deleteFromCloudinary = async (publicId) => {
//   try {
//     await cloudinary.uploader.destroy(publicId);
//     console.log('✅ Image deleted from Cloudinary');
//     return { success: true };
//   } catch (error) {
//     console.error('❌ Cloudinary delete error:', error);
//     return { success: false, error: error.message };
//   }
// };

// export default cloudinary;

import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary (only if credentials are provided)
if (process.env.CLOUDINARY_CLOUD_NAME && 
    process.env.CLOUDINARY_API_KEY && 
    process.env.CLOUDINARY_API_SECRET) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  // Test Cloudinary connection
  const testCloudinaryConnection = async () => {
    try {
      await cloudinary.api.ping();
      console.log('✅ Cloudinary connected successfully');
    } catch (error) {
      console.error('❌ Cloudinary connection error:', error.message);
    }
  };

  testCloudinaryConnection();
} else {
  console.log('⚠️  Cloudinary not configured (image upload disabled)');
}

// Function to upload image to Cloudinary
export const uploadToCloudinary = async (filePath, folder = 'hostel-complaints') => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: folder,
      resource_type: 'auto',
      transformation: [
        { width: 800, height: 800, crop: 'limit' }, // Resize large images
        { quality: 'auto' }, // Optimize quality
      ],
    });

    console.log('✅ Image uploaded to Cloudinary:', result.secure_url);
    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Function to delete image from Cloudinary
export const deleteFromCloudinary = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
    console.log('✅ Image deleted from Cloudinary');
    return { success: true };
  } catch (error) {
    console.error('❌ Cloudinary delete error:', error);
    return { success: false, error: error.message };
  }
};

export default cloudinary;