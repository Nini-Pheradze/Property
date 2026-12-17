import type { Request, Response } from 'express';
import { env } from '../config/env';
import {
  ACCOUNT_TYPE_LABELS,
  AMENITY_LABELS,
  BUILD_STATUS_LABELS,
  CITIES,
  CONDITION_LABELS,
  DEAL_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  SORT_LABELS,
  VIP_LABELS,
  VIP_PRICES_PER_DAY,
} from '../config/labels';
import { paymentsEnabled } from '../services/payments';
import { saveImages } from '../services/storage';
import { AppError } from '../utils/AppError';

// GET /api/meta - ყველა ჩამონათვალი ფორმებისა და ფილტრებისთვის
export const getMeta = (_req: Request, res: Response) => {
  res.json({
    accountTypes: ACCOUNT_TYPE_LABELS,
    dealTypes: DEAL_TYPE_LABELS,
    propertyTypes: PROPERTY_TYPE_LABELS,
    statuses: BUILD_STATUS_LABELS,
    conditions: CONDITION_LABELS,
    amenities: AMENITY_LABELS,
    vipLevels: VIP_LABELS,
    vipPricesPerDay: VIP_PRICES_PER_DAY,
    sortOptions: SORT_LABELS,
    cities: CITIES,
    usdToGel: env.usdToGel,
    payments: {
      enabled: paymentsEnabled,
      listingFee: paymentsEnabled ? env.stripe.listingFee : 0,
      currency: env.stripe.currency.toUpperCase(),
    },
  });
};

// POST /api/uploads (multipart/form-data, ველი "images") -> { urls: [...] }
export const uploadImages = async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (!files.length) throw new AppError('აირჩიე მინიმუმ ერთი ფოტო', 400);
  res.status(201).json({ urls: await saveImages(files) });
};
