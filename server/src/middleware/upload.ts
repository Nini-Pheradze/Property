import multer from 'multer';
import { AppError } from '../utils/AppError';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

/** ფოტოები მეხსიერებაში ინახება, მერე services/storage.ts ტვირთავს Cloudinary-ზე ან დისკზე */
export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 15 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(new AppError('დასაშვებია მხოლოდ JPG, PNG ან WEBP ფოტო', 400));
  },
}).array('images', 15);
