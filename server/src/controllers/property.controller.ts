import type { Request, Response } from 'express';
import { db } from '../data';
import { parseQuery } from '../middleware/validate';
import {
  buildFilters,
  favoriteSet,
  getOwnedProperty,
  serializeProperty,
} from '../services/property.service';
import { AppError } from '../utils/AppError';
import { toUsd } from '../utils/helpers';
import { listingFeeRequired, paymentsEnabled } from '../services/payments';
import { propertyQuerySchema, type PropertyBody } from '../validation/schemas';

// GET /api/properties?dealType=sale&city=თბილისი&minPrice=50000&rooms=2,3&sort=price_asc&page=1
export const listProperties = async (req: Request, res: Response) => {
  await db.properties.expireVips(new Date());
  const filters = buildFilters(parseQuery(propertyQuerySchema, req.query));
  const result = await db.properties.findMany({ ...filters, listingStatus: 'active' });
  const favs = await favoriteSet(req.user);

  res.json({ ...result, items: result.items.map((p) => serializeProperty(p, favs)) });
};

// GET /api/properties/featured - SUPER VIP განცხადებები მთავარი გვერდისთვის
export const featuredProperties = async (req: Request, res: Response) => {
  await db.properties.expireVips(new Date());
  const limit = Math.min(Number(req.query.limit) || 8, 24);
  const result = await db.properties.findMany({
    vipLevels: ['super_vip'],
    listingStatus: 'active',
    sort: 'newest',
    page: 1,
    limit,
  });
  const favs = await favoriteSet(req.user);

  res.json({ items: result.items.map((p) => serializeProperty(p, favs)) });
};

// GET /api/properties/mine - ჩემი განცხადებები
export const myProperties = async (req: Request, res: Response) => {
  const query = parseQuery(propertyQuerySchema, req.query);
  const result = await db.properties.findMany({ ...buildFilters(query), ownerId: req.user!.id });
  const favs = await favoriteSet(req.user);

  res.json({ ...result, items: result.items.map((p) => serializeProperty(p, favs)) });
};

// GET /api/properties/:id
export const getProperty = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const property = await db.properties.findById(id);
  if (!property) throw new AppError('განცხადება ვერ მოიძებნა', 404);

  // გადაუხდელი განცხადება მხოლოდ მფლობელს და ადმინს უჩანს
  const canSeePending = req.user && (req.user.id === property.ownerId || req.user.role === 'admin');
  if (property.listingStatus === 'pending_payment' && !canSeePending) {
    throw new AppError('განცხადება ვერ მოიძებნა', 404);
  }

  // საკუთარი ნახვა არ ითვლება
  if (property.ownerId !== req.user?.id) {
    await db.properties.incrementViews(id);
    property.views += 1;
  }

  const owner = await db.users.findById(property.ownerId);
  const favs = await favoriteSet(req.user);

  res.json({
    property: {
      ...serializeProperty(property, favs),
      owner: owner
        ? {
            id: owner.id,
            name: owner.name,
            avatar: owner.avatar ?? null,
            accountType: owner.accountType ?? 'owner',
            agencyName: owner.agencyName ?? null,
            agentVerified: Boolean(owner.agentVerified),
            createdAt: owner.createdAt,
          }
        : null,
    },
  });
};

// GET /api/properties/:id/similar - იგივე ტიპის, იგივე ქალაქში
export const similarProperties = async (req: Request, res: Response) => {
  const property = await db.properties.findById(String(req.params.id));
  if (!property) throw new AppError('განცხადება ვერ მოიძებნა', 404);

  const result = await db.properties.findMany({
    dealType: property.dealType,
    propertyType: property.propertyType,
    city: property.city,
    excludeId: property.id,
    listingStatus: 'active',
    sort: 'newest',
    page: 1,
    limit: 4,
  });
  const favs = await favoriteSet(req.user);

  res.json({ items: result.items.map((p) => serializeProperty(p, favs)) });
};

// POST /api/properties
export const createProperty = async (req: Request, res: Response) => {
  const body = req.body as PropertyBody;
  const property = await db.properties.create({
    ...body,
    status: body.status ?? null,
    condition: body.condition ?? null,
    district: body.district ?? null,
    lat: body.lat ?? null,
    lng: body.lng ?? null,
    rooms: body.rooms ?? null,
    bedrooms: body.bedrooms ?? null,
    bathrooms: body.bathrooms ?? null,
    floor: body.floor ?? null,
    totalFloors: body.totalFloors ?? null,
    priceUsd: toUsd(body.price, body.currency),
    ownerId: req.user!.id,
    // თუ გამოქვეყნება ფასიანია - გადახდამდე არ ჩანს (ადმინს არ სჭირდება)
    listingStatus: listingFeeRequired() && req.user!.role !== 'admin' ? 'pending_payment' : 'active',
  });

  res.status(201).json({ property: serializeProperty(property) });
};

// PATCH /api/properties/:id
export const updateProperty = async (req: Request, res: Response) => {
  const existing = await getOwnedProperty(String(req.params.id), req.user!);
  const body = req.body as Partial<PropertyBody>;

  const price = body.price ?? existing.price;
  const currency = body.currency ?? existing.currency;

  const property = await db.properties.update(existing.id, {
    ...body,
    priceUsd: toUsd(price, currency),
  });

  res.json({ property: serializeProperty(property) });
};

// DELETE /api/properties/:id
export const deleteProperty = async (req: Request, res: Response) => {
  const property = await getOwnedProperty(String(req.params.id), req.user!);
  await db.properties.delete(property.id);
  res.status(204).end();
};

// PATCH /api/properties/:id/bump - "განახლება": განცხადება სიის თავში ადის
export const bumpProperty = async (req: Request, res: Response) => {
  const existing = await getOwnedProperty(String(req.params.id), req.user!);
  const property = await db.properties.update(existing.id, { bumpedAt: new Date() });
  res.json({ property: serializeProperty(property) });
};

// PATCH /api/properties/:id/vip  { level: 'super_vip', days: 7 }
// რეალური გადახდა არ ხდება - საჩვენებელი ფუნქციაა
export const setVip = async (req: Request, res: Response) => {
  // გადახდების ჩართვის შემდეგ VIP-ს მხოლოდ ადმინი რთავს პირდაპირ, სხვები - /payments/vip-ით
  if (paymentsEnabled && req.user!.role !== 'admin') {
    throw new AppError('VIP-ის ჩასართავად გამოიყენე გადახდა', 402);
  }
  const existing = await getOwnedProperty(String(req.params.id), req.user!);
  const { level, days } = req.body as { level: 'none' | 'vip' | 'vip_plus' | 'super_vip'; days: number };

  const vipUntil = level === 'none' ? null : new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const property = await db.properties.update(existing.id, { vipLevel: level, vipUntil });

  res.json({ property: serializeProperty(property) });
};
