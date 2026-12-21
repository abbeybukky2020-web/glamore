import { v2 as cloudinary } from 'cloudinary';
import { env, features } from './env.js';
import ApiError, { serviceUnavailable } from '../utils/ApiError.js';

if (features.cloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

const NOT_CONFIGURED =
  'Image uploads are not configured yet. Add your Cloudinary cloud name, API key and API secret to server/.env and restart the server.';

/** Uploads a buffer to Cloudinary and returns a secure URL + public id. */
export function uploadImage(buffer, folder = 'glamore/products') {
  if (!features.cloudinary) {
    return Promise.reject(serviceUnavailable(NOT_CONFIGURED));
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1400, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          console.error('Cloudinary upload failed:', error?.message || error);
          return reject(new ApiError(502, 'Image upload failed. Please try again.'));
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

/** Deletes an asset from Cloudinary. Never throws (used during cleanup). */
export async function deleteImage(publicId) {
  if (!features.cloudinary || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.warn(`Could not delete Cloudinary asset ${publicId}:`, error?.message || error);
  }
}

export default cloudinary;
