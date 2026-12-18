/**
 * Repository-ების MongoDB იმპლემენტაცია (Mongoose).
 * იგივე ფუნქციები, რაც data/json/index.ts-ში - controllers-მა განსხვავება არ იცის.
 */
import mongoose, { type QueryFilter, type SortOrder } from 'mongoose';

type FilterQuery<T> = QueryFilter<T>;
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
  type Paginated,
  type Payment,
  type Property,
  type PropertyFilters,
  type User,
  type VipLevel,
} from '../types';
import { FavoriteModel, InquiryModel, PaymentModel, PropertyModel, UserModel } from './models';

// ---------- დამხმარეები ----------

/** Mongo-ს დოკუმენტი -> ჩვენი ობიექტი (_id -> id) */
function toEntity<T>(doc: unknown): T {
  if (!doc) return doc as T;
  const { _id, vipRank: _vipRank, ...rest } = doc as Record<string, unknown>;
  return { id: String(_id), ...rest } as T;
}
const toEntities = <T>(docs: unknown[]) => docs.map((d) => toEntity<T>(d));

function paginated<T>(items: T[], total: number, page: number, limit: number): Paginated<T> {
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** რეგულარული გამოსახულების სპეციალური სიმბოლოების გაქცევა (ძებნისთვის) */
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const VIP_RANK: Record<VipLevel, number> = { none: 0, vip: 1, vip_plus: 2, super_vip: 3 };

function notFound(entity: string, id: string): never {
  throw new Error(`${entity} ${id} not found`);
}

// ================= მომხმარებლები =================

const users: UserRepository = {
  async findById(id) {
    return toEntity<User | null>(await UserModel.findById(id).lean());
  },
  async findByEmail(email) {
    return toEntity<User | null>(await UserModel.findOne({ email: email.toLowerCase() }).lean());
  },
  async findByVerificationToken(hash) {
    return toEntity<User | null>(await UserModel.findOne({ verificationToken: hash }).lean());
  },
  async findByResetToken(hash) {
    return toEntity<User | null>(await UserModel.findOne({ resetToken: hash }).lean());
  },
  async findMany({ q, accountType, agentVerified, page, limit }) {
    const filter: FilterQuery<unknown> = {};
    if (accountType) filter.accountType = accountType;
    if (agentVerified !== undefined) filter.agentVerified = agentVerified;
    if (q) {
      const re = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: re }, { email: re }, { phone: re }];
    }
    const [items, total] = await Promise.all([
      UserModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      UserModel.countDocuments(filter),
    ]);
    return paginated(toEntities<User>(items), total, page, limit);
  },
  async create(data) {
    const doc = await UserModel.create({ ...data, email: data.email.toLowerCase() });
    return toEntity<User>(doc.toObject());
  },
  async update(id, data) {
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: { ...data, ...(data.email ? { email: data.email.toLowerCase() } : {}) } },
      { returnDocument: 'after' },
    ).lean();
    return toEntity<User>(doc) ?? notFound('User', id);
  },
  async count() {
    return UserModel.countDocuments();
  },
  async countByAccountType() {
    const rows = await UserModel.aggregate<{ _id: string; total: number }>([
      { $group: { _id: '$accountType', total: { $sum: 1 } } },
    ]);
    const result = Object.fromEntries(ACCOUNT_TYPES.map((t) => [t, 0])) as Record<(typeof ACCOUNT_TYPES)[number], number>;
    for (const r of rows) if (r._id in result) result[r._id as keyof typeof result] = r.total;
    return result;
  },
};

// ================= განცხადებები =================

/** ფილტრები -> Mongo-ს query */
function propertyFilter(f: PropertyFilters): FilterQuery<unknown> {
  const q: FilterQuery<unknown> = {};
  const and: FilterQuery<unknown>[] = [];

  if (f.dealType) q.dealType = f.dealType;
  if (f.propertyType) q.propertyType = f.propertyType;
  if (f.city) q.city = f.city;
  if (f.district) q.district = f.district;
  if (f.status) q.status = f.status;
  if (f.condition) q.condition = f.condition;
  if (f.listingStatus) q.listingStatus = f.listingStatus;
  if (f.ownerId) q.ownerId = f.ownerId;

  if (f.minPriceUsd !== undefined || f.maxPriceUsd !== undefined) {
    q.priceUsd = { ...(f.minPriceUsd !== undefined && { $gte: f.minPriceUsd }), ...(f.maxPriceUsd !== undefined && { $lte: f.maxPriceUsd }) };
  }
  if (f.minArea !== undefined || f.maxArea !== undefined) {
    q.area = { ...(f.minArea !== undefined && { $gte: f.minArea }), ...(f.maxArea !== undefined && { $lte: f.maxArea }) };
  }
  if (f.minFloor !== undefined || f.maxFloor !== undefined) {
    q.floor = { ...(f.minFloor !== undefined && { $gte: f.minFloor }), ...(f.maxFloor !== undefined && { $lte: f.maxFloor }) };
  }
  if (f.amenities?.length) q.amenities = { $all: f.amenities };
  if (f.vipLevels?.length) q.vipLevel = { $in: f.vipLevels };
  if (f.ids) q._id = { $in: f.ids };
  if (f.excludeId) q._id = { ...(q._id ?? {}), $ne: f.excludeId };

  // ოთახები: [1, 2, 5] -> rooms ∈ {1, 2} ან rooms >= 5
  if (f.rooms?.length) {
    const exact = f.rooms.filter((r) => r < 5);
    const or: FilterQuery<unknown>[] = [];
    if (exact.length) or.push({ rooms: { $in: exact } });
    if (f.rooms.some((r) => r >= 5)) or.push({ rooms: { $gte: 5 } });
    and.push({ $or: or });
  }

  if (f.q) {
    const re = new RegExp(escapeRegex(f.q), 'i');
    and.push({ $or: [{ title: re }, { description: re }, { street: re }, { district: re }, { city: re }] });
  }

  if (and.length) q.$and = and;
  return q;
}

function propertySort(sort: PropertyFilters['sort']): Record<string, SortOrder> {
  switch (sort) {
    case 'price_asc':
      return { priceUsd: 1, bumpedAt: -1 };
    case 'price_desc':
      return { priceUsd: -1, bumpedAt: -1 };
    case 'area_asc':
      return { area: 1, bumpedAt: -1 };
    case 'area_desc':
      return { area: -1, bumpedAt: -1 };
    default:
      return { vipRank: -1, bumpedAt: -1 };
  }
}

/** vipLevel-ის შეცვლისას vipRank-იც უნდა განახლდეს */
function withRank<T extends { vipLevel?: VipLevel }>(data: T) {
  return data.vipLevel ? { ...data, vipRank: VIP_RANK[data.vipLevel] } : data;
}

const properties: PropertyRepository = {
  async findMany(filters) {
    const query = propertyFilter(filters);
    const [items, total] = await Promise.all([
      PropertyModel.find(query)
        .sort(propertySort(filters.sort))
        .skip((filters.page - 1) * filters.limit)
        .limit(filters.limit)
        .lean(),
      PropertyModel.countDocuments(query),
    ]);
    return paginated(toEntities<Property>(items), total, filters.page, filters.limit);
  },
  async findById(id) {
    return toEntity<Property | null>(await PropertyModel.findById(id).lean());
  },
  async create(data) {
    const doc = await PropertyModel.create(withRank({ vipLevel: 'none' as VipLevel, ...data }));
    return toEntity<Property>(doc.toObject());
  },
  async update(id, data) {
    const doc = await PropertyModel.findByIdAndUpdate(
      id,
      { $set: { ...withRank(data), updatedAt: new Date() } },
      { returnDocument: 'after' },
    ).lean();
    return toEntity<Property>(doc) ?? notFound('Property', id);
  },
  async delete(id) {
    // MongoDB-ს არ აქვს "ON DELETE CASCADE" - დაკავშირებულ ჩანაწერებს ხელით ვშლით
    await Promise.all([
      PropertyModel.deleteOne({ _id: id }),
      FavoriteModel.deleteMany({ propertyId: id }),
      InquiryModel.deleteMany({ propertyId: id }),
    ]);
  },
  async incrementViews(id) {
    await PropertyModel.updateOne({ _id: id }, { $inc: { views: 1 } });
  },
  async expireVips(now) {
    await PropertyModel.updateMany(
      { vipLevel: { $ne: 'none' }, vipUntil: { $lt: now } },
      { $set: { vipLevel: 'none', vipRank: 0, vipUntil: null } },
    );
  },
  async stats() {
    const [byDeal, byVip, totals] = await Promise.all([
      PropertyModel.aggregate<{ _id: string; total: number }>([{ $group: { _id: '$dealType', total: { $sum: 1 } } }]),
      PropertyModel.aggregate<{ _id: string; total: number }>([{ $group: { _id: '$vipLevel', total: { $sum: 1 } } }]),
      PropertyModel.aggregate<{ total: number; views: number }>([
        { $group: { _id: null, total: { $sum: 1 }, views: { $sum: '$views' } } },
      ]),
    ]);
    const byDealType = Object.fromEntries(DEAL_TYPES.map((d) => [d, 0])) as PropertyStats['byDealType'];
    const byVipLevel = Object.fromEntries(VIP_LEVELS.map((v) => [v, 0])) as PropertyStats['byVipLevel'];
    for (const r of byDeal) if (r._id in byDealType) byDealType[r._id as keyof typeof byDealType] = r.total;
    for (const r of byVip) if (r._id in byVipLevel) byVipLevel[r._id as keyof typeof byVipLevel] = r.total;
    return { total: totals[0]?.total ?? 0, byDealType, byVipLevel, totalViews: totals[0]?.views ?? 0 };
  },
};

// ================= რჩეულები =================

const favorites: FavoriteRepository = {
  async toggle(userId, propertyId) {
    const removed = await FavoriteModel.deleteOne({ userId, propertyId });
    if (removed.deletedCount) return false;
    await FavoriteModel.updateOne(
      { userId, propertyId },
      { $setOnInsert: { userId, propertyId, createdAt: new Date() } },
      { upsert: true },
    );
    return true;
  },
  async listPropertyIds(userId) {
    const rows = await FavoriteModel.find({ userId }).sort({ createdAt: -1 }).select('propertyId').lean();
    return rows.map((r) => r.propertyId);
  },
  async countForProperties(propertyIds) {
    if (!propertyIds.length) return 0;
    return FavoriteModel.countDocuments({ propertyId: { $in: propertyIds } });
  },
  async count() {
    return FavoriteModel.countDocuments();
  },
};

// ================= მოთხოვნები =================

const inquiries: InquiryRepository = {
  async create(data) {
    const doc = await InquiryModel.create(data);
    return toEntity<Inquiry>(doc.toObject());
  },
  async findById(id) {
    return toEntity<Inquiry | null>(await InquiryModel.findById(id).lean());
  },
  async findMany({ recipientId, senderId, status, page, limit }) {
    const filter: FilterQuery<unknown> = {};
    if (recipientId) filter.recipientId = recipientId;
    if (senderId) filter.senderId = senderId;
    if (status) filter.status = status;
    const [items, total] = await Promise.all([
      InquiryModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      InquiryModel.countDocuments(filter),
    ]);
    return paginated(toEntities<Inquiry>(items), total, page, limit);
  },
  async update(id, data) {
    const doc = await InquiryModel.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after' }).lean();
    return toEntity<Inquiry>(doc) ?? notFound('Inquiry', id);
  },
  async count(opts = {}) {
    const filter: FilterQuery<unknown> = {};
    if (opts.recipientId) filter.recipientId = opts.recipientId;
    if (opts.status) filter.status = opts.status;
    return InquiryModel.countDocuments(filter);
  },
};

// ================= გადახდები =================

const payments: PaymentRepository = {
  async create(data) {
    const doc = await PaymentModel.create(data);
    return toEntity<Payment>(doc.toObject());
  },
  async findById(id) {
    return toEntity<Payment | null>(await PaymentModel.findById(id).lean());
  },
  async findBySessionId(sessionId) {
    return toEntity<Payment | null>(await PaymentModel.findOne({ stripeSessionId: sessionId }).lean());
  },
  async findMany({ userId, status, page, limit }) {
    const filter: FilterQuery<unknown> = {};
    if (userId) filter.userId = userId;
    if (status) filter.status = status;
    const [items, total] = await Promise.all([
      PaymentModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      PaymentModel.countDocuments(filter),
    ]);
    return paginated(toEntities<Payment>(items), total, page, limit);
  },
  async update(id, data) {
    const doc = await PaymentModel.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after' }).lean();
    return toEntity<Payment>(doc) ?? notFound('Payment', id);
  },
  async stats() {
    const rows = await PaymentModel.aggregate<{ _id: 'listing' | 'vip'; total: number; revenue: number }>([
      { $match: { status: 'paid' } },
      { $group: { _id: '$type', total: { $sum: 1 }, revenue: { $sum: '$amount' } } },
    ]);
    const byType = { listing: 0, vip: 0 };
    let paidCount = 0;
    for (const r of rows) {
      byType[r._id] = r.revenue;
      paidCount += r.total;
    }
    return { paidCount, revenue: byType.listing + byType.vip, byType };
  },
};

// ================= კავშირი =================

export function createMongoRepositories(): Repositories {
  // Mongoose მოთხოვნებს "ინახავს", სანამ კავშირი დამყარდება - ამიტომ await აქ საჭირო არ არის
  mongoose.connect(process.env.MONGO_URI!).catch((err) => {
    console.error('❌ MongoDB-სთან დაკავშირება ვერ მოხერხდა:', err.message);
    process.exit(1);
  });
  return { users, properties, favorites, inquiries, payments };
}

/** ყველა კოლექციის გასუფთავება (seed-ისთვის) */
export async function resetMongo() {
  await mongoose.connection.asPromise();
  await Promise.all([
    UserModel.deleteMany({}),
    PropertyModel.deleteMany({}),
    FavoriteModel.deleteMany({}),
    InquiryModel.deleteMany({}),
    PaymentModel.deleteMany({}),
  ]);
  // ინდექსების შექმნა (unique email და ა.შ.)
  await Promise.all([UserModel, PropertyModel, FavoriteModel, InquiryModel, PaymentModel].map((m) => m.syncIndexes()));
}

export async function closeMongo() {
  await mongoose.disconnect();
}
