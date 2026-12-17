/**
 * Repository-ების JSON იმპლემენტაცია.
 * PostgreSQL-ის დროს მის ნაცვლად იქნება data/prisma/index.ts, იგივე ფუნქციებით.
 */
import { randomUUID } from 'crypto';
import type {
  FavoriteRepository,
  InquiryRepository,
  PaymentRepository,
  PropertyRepository,
  PropertyStats,
  Repositories,
  UserRepository,
} from '../repositories';
import {
  ACCOUNT_TYPES,
  DEAL_TYPES,
  VIP_LEVELS,
  type Inquiry,
  type Payment,
  type Paginated,
  type Property,
  type PropertyFilters,
  type User,
} from '../types';
import { store } from './store';

/** ასლს აბრუნებს, რომ ქცევა რეალური ბაზის მსგავსი იყოს (გარედან ობიექტის შეცვლა ბაზას არ ცვლის) */
const clone = <T>(value: T): T => structuredClone(value);

const VIP_RANK: Record<Property['vipLevel'], number> = { none: 0, vip: 1, vip_plus: 2, super_vip: 3 };

function paginate<T>(all: T[], page: number, limit: number): Paginated<T> {
  const total = all.length;
  const start = (page - 1) * limit;
  return {
    items: all.slice(start, start + limit),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

function matches(p: Property, f: PropertyFilters): boolean {
  if (f.dealType && p.dealType !== f.dealType) return false;
  if (f.propertyType && p.propertyType !== f.propertyType) return false;
  if (f.city && p.city !== f.city) return false;
  if (f.district && p.district !== f.district) return false;
  if (f.status && p.status !== f.status) return false;
  if (f.condition && p.condition !== f.condition) return false;
  if (f.minPriceUsd !== undefined && p.priceUsd < f.minPriceUsd) return false;
  if (f.maxPriceUsd !== undefined && p.priceUsd > f.maxPriceUsd) return false;
  if (f.minArea !== undefined && p.area < f.minArea) return false;
  if (f.maxArea !== undefined && p.area > f.maxArea) return false;
  if (f.minFloor !== undefined && (p.floor === null || p.floor < f.minFloor)) return false;
  if (f.maxFloor !== undefined && (p.floor === null || p.floor > f.maxFloor)) return false;
  if (f.rooms?.length) {
    if (p.rooms === null) return false;
    const ok = f.rooms.some((r) => (r >= 5 ? p.rooms! >= 5 : p.rooms === r));
    if (!ok) return false;
  }
  if (f.amenities?.length && !f.amenities.every((a) => p.amenities.includes(a))) return false;
  if (f.vipLevels?.length && !f.vipLevels.includes(p.vipLevel)) return false;
  if (f.listingStatus && (p.listingStatus ?? 'active') !== f.listingStatus) return false;
  if (f.ownerId && p.ownerId !== f.ownerId) return false;
  if (f.ids && !f.ids.includes(p.id)) return false;
  if (f.excludeId && p.id === f.excludeId) return false;
  if (f.q) {
    const q = f.q.toLowerCase();
    const text = `${p.title} ${p.description} ${p.street} ${p.district ?? ''} ${p.city}`.toLowerCase();
    if (!text.includes(q)) return false;
  }
  return true;
}

function compare(a: Property, b: Property, sort: PropertyFilters['sort']): number {
  switch (sort) {
    case 'price_asc':
      return a.priceUsd - b.priceUsd;
    case 'price_desc':
      return b.priceUsd - a.priceUsd;
    case 'area_asc':
      return a.area - b.area;
    case 'area_desc':
      return b.area - a.area;
    case 'newest':
    default:
      // ჯერ VIP დონე, მერე ბოლოს განახლებული
      return VIP_RANK[b.vipLevel] - VIP_RANK[a.vipLevel] || b.bumpedAt.getTime() - a.bumpedAt.getTime();
  }
}

function notFound(entity: string, id: string): never {
  throw new Error(`${entity} ${id} not found`);
}

const users: UserRepository = {
  async findById(id) {
    return clone(store.data.users.find((u) => u.id === id) ?? null);
  },
  async findByEmail(email) {
    return clone(store.data.users.find((u) => u.email === email.toLowerCase()) ?? null);
  },
  async findByVerificationToken(tokenHash) {
    return clone(store.data.users.find((u) => u.verificationToken === tokenHash) ?? null);
  },
  async findByResetToken(tokenHash) {
    return clone(store.data.users.find((u) => u.resetToken === tokenHash) ?? null);
  },
  async findMany({ q, accountType, agentVerified, page, limit }) {
    let list = [...store.data.users];
    if (accountType) list = list.filter((u) => u.accountType === accountType);
    if (agentVerified !== undefined) list = list.filter((u) => Boolean(u.agentVerified) === agentVerified);
    if (q) {
      const s = q.toLowerCase();
      list = list.filter((u) => `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(s));
    }
    list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return clone(paginate(list, page, limit));
  },
  async create(data) {
    const user: User = {
      id: randomUUID(),
      name: data.name,
      email: data.email.toLowerCase(),
      password: data.password,
      phone: data.phone,
      role: data.role ?? 'user',
      accountType: data.accountType ?? 'buyer',
      isBlocked: false,
      agencyName: data.agencyName ?? null,
      licenseNumber: data.licenseNumber ?? null,
      bio: data.bio ?? null,
      agentVerified: data.agentVerified ?? false,
      googleId: data.googleId ?? null,
      avatar: data.avatar ?? null,
      emailVerified: data.emailVerified ?? false,
      verificationToken: data.verificationToken ?? null,
      verificationExpires: data.verificationExpires ?? null,
      resetToken: null,
      resetExpires: null,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorTempSecret: null,
      createdAt: new Date(),
    };
    store.data.users.push(user);
    store.save();
    return clone(user);
  },
  async update(id, data) {
    const user = store.data.users.find((u) => u.id === id) ?? notFound('User', id);
    Object.assign(user, data, data.email ? { email: data.email.toLowerCase() } : {});
    store.save();
    return clone(user);
  },
  async count() {
    return store.data.users.length;
  },
  async countByAccountType() {
    const result = Object.fromEntries(ACCOUNT_TYPES.map((t) => [t, 0])) as Record<(typeof ACCOUNT_TYPES)[number], number>;
    for (const u of store.data.users) result[u.accountType ?? 'buyer'] += 1;
    return result;
  },
};

const properties: PropertyRepository = {
  async findMany(filters) {
    const list = store.data.properties.filter((p) => matches(p, filters));
    list.sort((a, b) => compare(a, b, filters.sort));
    return clone(paginate(list, filters.page, filters.limit));
  },
  async findById(id) {
    return clone(store.data.properties.find((p) => p.id === id) ?? null);
  },
  async create(data) {
    const now = new Date();
    const property: Property = {
      ...data,
      listingStatus: data.listingStatus ?? 'active',
      id: randomUUID(),
      views: 0,
      vipLevel: 'none',
      vipUntil: null,
      bumpedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    store.data.properties.push(property);
    store.save();
    return clone(property);
  },
  async update(id, data) {
    const property = store.data.properties.find((p) => p.id === id) ?? notFound('Property', id);
    Object.assign(property, data, { updatedAt: new Date() });
    store.save();
    return clone(property);
  },
  async delete(id) {
    store.data.properties = store.data.properties.filter((p) => p.id !== id);
    store.data.favorites = store.data.favorites.filter((f) => f.propertyId !== id);
    store.data.inquiries = store.data.inquiries.filter((i) => i.propertyId !== id);
    store.save();
  },
  async incrementViews(id) {
    const property = store.data.properties.find((p) => p.id === id);
    if (property) {
      property.views += 1;
      store.save();
    }
  },
  async expireVips(now) {
    let changed = false;
    for (const p of store.data.properties) {
      if (p.vipLevel !== 'none' && p.vipUntil && p.vipUntil < now) {
        p.vipLevel = 'none';
        p.vipUntil = null;
        changed = true;
      }
    }
    if (changed) store.save();
  },
  async stats() {
    const all = store.data.properties;
    const byDealType = Object.fromEntries(DEAL_TYPES.map((d) => [d, 0])) as PropertyStats['byDealType'];
    const byVipLevel = Object.fromEntries(VIP_LEVELS.map((v) => [v, 0])) as PropertyStats['byVipLevel'];
    let totalViews = 0;
    for (const p of all) {
      byDealType[p.dealType] += 1;
      byVipLevel[p.vipLevel] += 1;
      totalViews += p.views;
    }
    return { total: all.length, byDealType, byVipLevel, totalViews };
  },
};

const favorites: FavoriteRepository = {
  async toggle(userId, propertyId) {
    const index = store.data.favorites.findIndex((f) => f.userId === userId && f.propertyId === propertyId);
    if (index >= 0) {
      store.data.favorites.splice(index, 1);
      store.save();
      return false;
    }
    store.data.favorites.push({ userId, propertyId, createdAt: new Date() });
    store.save();
    return true;
  },
  async listPropertyIds(userId) {
    return store.data.favorites
      .filter((f) => f.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((f) => f.propertyId);
  },
  async countForProperties(propertyIds) {
    const ids = new Set(propertyIds);
    return store.data.favorites.filter((f) => ids.has(f.propertyId)).length;
  },
  async count() {
    return store.data.favorites.length;
  },
};

const inquiries: InquiryRepository = {
  async create(data) {
    const inquiry: Inquiry = { ...data, id: randomUUID(), status: 'new', createdAt: new Date() };
    store.data.inquiries.push(inquiry);
    store.save();
    return clone(inquiry);
  },
  async findById(id) {
    return clone(store.data.inquiries.find((i) => i.id === id) ?? null);
  },
  async findMany({ recipientId, senderId, status, page, limit }) {
    const list = store.data.inquiries
      .filter(
        (i) =>
          (!recipientId || i.recipientId === recipientId) &&
          (!senderId || i.senderId === senderId) &&
          (!status || i.status === status),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return clone(paginate(list, page, limit));
  },
  async update(id, data) {
    const inquiry = store.data.inquiries.find((i) => i.id === id) ?? notFound('Inquiry', id);
    Object.assign(inquiry, data);
    store.save();
    return clone(inquiry);
  },
  async count(opts = {}) {
    return store.data.inquiries.filter(
      (i) => (!opts.recipientId || i.recipientId === opts.recipientId) && (!opts.status || i.status === opts.status),
    ).length;
  },
};

const payments: PaymentRepository = {
  async create(data) {
    const payment: Payment = {
      ...data,
      id: randomUUID(),
      status: 'pending',
      stripeSessionId: null,
      createdAt: new Date(),
      paidAt: null,
    };
    store.data.payments.push(payment);
    store.save();
    return clone(payment);
  },
  async findById(id) {
    return clone(store.data.payments.find((p) => p.id === id) ?? null);
  },
  async findBySessionId(sessionId) {
    return clone(store.data.payments.find((p) => p.stripeSessionId === sessionId) ?? null);
  },
  async findMany({ userId, status, page, limit }) {
    const list = store.data.payments
      .filter((p) => (!userId || p.userId === userId) && (!status || p.status === status))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return clone(paginate(list, page, limit));
  },
  async update(id, data) {
    const payment = store.data.payments.find((p) => p.id === id) ?? notFound('Payment', id);
    Object.assign(payment, data);
    store.save();
    return clone(payment);
  },
  async stats() {
    const paid = store.data.payments.filter((p) => p.status === 'paid');
    const byType = { listing: 0, vip: 0 };
    for (const p of paid) byType[p.type] += p.amount;
    return { paidCount: paid.length, revenue: paid.reduce((s, p) => s + p.amount, 0), byType };
  },
};

/** ყველა მონაცემის წაშლა (seed) */
export function resetJson() {
  store.reset();
}

/** ცვლილებების ფაილში ჩაწერა (სკრიპტის დასრულებამდე) */
export function flushJson() {
  store.flush();
}

export function createJsonRepositories(): Repositories {
  return { users, properties, favorites, inquiries, payments };
}
