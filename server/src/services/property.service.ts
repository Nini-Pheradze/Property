/**
 * განცხადებასთან დაკავშირებული საერთო ლოგიკა, რომელსაც რამდენიმე controller იყენებს.
 */
import { db, type Property, type PropertyFilters, type User } from '../data';
import { AppError } from '../utils/AppError';
import { priceBoth, toUsd } from '../utils/helpers';
import { propertyQuerySchema } from '../validation/schemas';
import { z } from 'zod';

/** query string -> PropertyFilters (ფასს დოლარში გადაიყვანს) */
export function buildFilters(query: z.infer<typeof propertyQuerySchema>): PropertyFilters {
  const { minPrice, maxPrice, currency, vip, ...rest } = query;
  return {
    ...rest,
    vipLevels: vip,
    minPriceUsd: minPrice !== undefined ? toUsd(minPrice, currency) : undefined,
    maxPriceUsd: maxPrice !== undefined ? toUsd(maxPrice, currency) : undefined,
  };
}

/** კლიენტისთვის: ფასი ორივე ვალუტაში, ფასი 1 მ²-ზე და არის თუ არა რჩეულებში */
export function serializeProperty(p: Property, favoriteIds?: Set<string>) {
  const { usd, gel } = priceBoth(p.price, p.currency);
  return {
    ...p,
    priceUsd: usd,
    priceGel: gel,
    pricePerSqm: {
      usd: Math.round(usd / p.area),
      gel: Math.round(gel / p.area),
    },
    isFavorite: favoriteIds ? favoriteIds.has(p.id) : false,
  };
}

export async function favoriteSet(user?: User): Promise<Set<string> | undefined> {
  if (!user) return undefined;
  return new Set(await db.favorites.listPropertyIds(user.id));
}

/** აბრუნებს განცხადებას, თუ მომხმარებელი მისი მფლობელი ან ადმინია */
export async function getOwnedProperty(id: string, user: User): Promise<Property> {
  const property = await db.properties.findById(id);
  if (!property) throw new AppError('განცხადება ვერ მოიძებნა', 404);
  if (property.ownerId !== user.id && user.role !== 'admin') {
    throw new AppError('ეს განცხადება შენი არ არის', 403);
  }
  return property;
}
