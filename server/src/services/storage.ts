/**
 * ფოტოების შენახვა.
 * თუ .env-ში Cloudinary-ს გასაღებებია - ტვირთავს Cloudinary-ზე,
 * თუ არა - ინახავს server/uploads საქაღალდეში (ლოკალური დეველოპმენტისთვის).
 */
import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

const useCloudinary = Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

if (useCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function uploadToCloudinary(file: Express.Multer.File): Promise<string> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'real-estate', resource_type: 'image' }, (error, result) => {
        if (error || !result) return reject(error ?? new Error('Cloudinary upload failed'));
        resolve(result.secure_url);
      })
      .end(file.buffer);
  });
}

async function saveToDisk(file: Express.Multer.File): Promise<string> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${EXT[file.mimetype] ?? 'jpg'}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `${env.serverUrl}/uploads/${name}`;
}

export async function saveImages(files: Express.Multer.File[]): Promise<string[]> {
  try {
    return await Promise.all(files.map((f) => (useCloudinary ? uploadToCloudinary(f) : saveToDisk(f))));
  } catch (err) {
    // Cloudinary-ს შეცდომა Error არ არის ({ message, http_code }) - გასაგებ ტექსტად ვაქცევთ
    const message = (err as { message?: string })?.message ?? String(err);
    console.error('ფოტოს ატვირთვა ვერ მოხერხდა:', err);
    throw new AppError(`ფოტოს ატვირთვა ვერ მოხერხდა: ${message}`, 502);
  }
}

export const storageMode = useCloudinary ? 'cloudinary' : 'local';
