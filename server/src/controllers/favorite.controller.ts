import type { Request, Response } from 'express';
import { db } from '../data';
import { serializeProperty } from '../services/property.service';
import { AppError } from '../utils/AppError';

// GET /api/favorites - რჩეული განცხადებები
export const listFavorites = async (req: Request, res: Response) => {
  const ids = await db.favorites.listPropertyIds(req.user!.id);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 12);

  const result = await db.properties.findMany({ ids, listingStatus: 'active', sort: 'newest', page, limit });
  const favs = new Set(ids);

  res.json({ ...result, items: result.items.map((p) => serializeProperty(p, favs)) });
};

// GET /api/favorites/ids - მხოლოდ id-ები (გულის ღილაკების გასაფერადებლად)
export const favoriteIds = async (req: Request, res: Response) => {
  res.json({ ids: await db.favorites.listPropertyIds(req.user!.id) });
};

// POST /api/favorites/:propertyId - დამატება/წაშლა
export const toggleFavorite = async (req: Request, res: Response) => {
  const propertyId = String(req.params.propertyId);
  if (!(await db.properties.findById(propertyId))) {
    throw new AppError('განცხადება ვერ მოიძებნა', 404);
  }
  const isFavorite = await db.favorites.toggle(req.user!.id, propertyId);
  res.json({ isFavorite });
};
