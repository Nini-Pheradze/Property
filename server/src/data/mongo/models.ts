/**
 * MongoDB-ის სქემები (Mongoose). ზუსტად ემთხვევა src/data/types.ts-ს.
 *
 * _id-ად ვიყენებთ UUID სტრიქონს (და არა ObjectId-ს) - ასე id ყველგან ჩვეულებრივი სტრიქონია
 * და კლიენტისთვის არაფერი იცვლება.
 */
import { randomUUID } from 'crypto';
import mongoose, { Schema } from 'mongoose';
import {
  ACCOUNT_TYPES,
  AMENITIES,
  BUILD_STATUSES,
  CONDITIONS,
  CURRENCIES,
  DEAL_TYPES,
  INQUIRY_STATUSES,
  LISTING_STATUSES,
  PAYMENT_TYPES,
  PROPERTY_TYPES,
  ROLES,
  VIP_LEVELS,
} from '../types';

const id = { type: String, default: () => randomUUID() };
const options = { versionKey: false as const };

// ---------- მომხმარებელი ----------
const userSchema = new Schema(
  {
    _id: id,
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, default: '' },
    phone: { type: String, default: '' },
    role: { type: String, enum: ROLES, default: 'user' },
    accountType: { type: String, enum: ACCOUNT_TYPES, default: 'buyer' },
    isBlocked: { type: Boolean, default: false },

    agencyName: { type: String, default: null },
    licenseNumber: { type: String, default: null },
    bio: { type: String, default: null },
    agentVerified: { type: Boolean, default: false },

    googleId: { type: String, default: null },
    avatar: { type: String, default: null },

    emailVerified: { type: Boolean, default: false },
    verificationToken: { type: String, default: null, index: true },
    verificationExpires: { type: Date, default: null },
    resetToken: { type: String, default: null, index: true },
    resetExpires: { type: Date, default: null },

    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, default: null },
    twoFactorTempSecret: { type: String, default: null },

    createdAt: { type: Date, default: Date.now },
  },
  options,
);

// ---------- განცხადება ----------
const propertySchema = new Schema(
  {
    _id: id,
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dealType: { type: String, enum: DEAL_TYPES, required: true },
    propertyType: { type: String, enum: PROPERTY_TYPES, required: true },
    status: { type: String, enum: [...BUILD_STATUSES, null], default: null },
    condition: { type: String, enum: [...CONDITIONS, null], default: null },

    price: { type: Number, required: true },
    currency: { type: String, enum: CURRENCIES, default: 'USD' },
    priceUsd: { type: Number, required: true },

    city: { type: String, required: true },
    district: { type: String, default: null },
    street: { type: String, required: true },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },

    area: { type: Number, required: true },
    rooms: { type: Number, default: null },
    bedrooms: { type: Number, default: null },
    bathrooms: { type: Number, default: null },
    floor: { type: Number, default: null },
    totalFloors: { type: Number, default: null },

    amenities: { type: [{ type: String, enum: AMENITIES }], default: [] },
    images: { type: [String], default: [] },

    listingStatus: { type: String, enum: LISTING_STATUSES, default: 'active' },
    vipLevel: { type: String, enum: VIP_LEVELS, default: 'none' },
    /** დალაგებისთვის: none=0, vip=1, vip_plus=2, super_vip=3 (ავტომატურად ივსება) */
    vipRank: { type: Number, default: 0 },
    vipUntil: { type: Date, default: null },
    views: { type: Number, default: 0 },
    contactName: { type: String, required: true },
    contactPhone: { type: String, required: true },

    ownerId: { type: String, ref: 'User', required: true, index: true },
    bumpedAt: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  options,
);
propertySchema.index({ listingStatus: 1, dealType: 1, propertyType: 1, city: 1, priceUsd: 1 });
propertySchema.index({ vipRank: -1, bumpedAt: -1 });

// ---------- რჩეული ----------
const favoriteSchema = new Schema(
  {
    userId: { type: String, ref: 'User', required: true },
    propertyId: { type: String, ref: 'Property', required: true, index: true },
    createdAt: { type: Date, default: Date.now },
  },
  options,
);
favoriteSchema.index({ userId: 1, propertyId: 1 }, { unique: true });

// ---------- მოთხოვნა (lead) ----------
const inquirySchema = new Schema(
  {
    _id: id,
    propertyId: { type: String, ref: 'Property', required: true, index: true },
    recipientId: { type: String, ref: 'User', required: true },
    senderId: { type: String, ref: 'User', default: null, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: INQUIRY_STATUSES, default: 'new' },
    createdAt: { type: Date, default: Date.now },
  },
  options,
);
inquirySchema.index({ recipientId: 1, status: 1 });

// ---------- გადახდა ----------
const paymentSchema = new Schema(
  {
    _id: id,
    userId: { type: String, ref: 'User', required: true, index: true },
    propertyId: { type: String, required: true },
    type: { type: String, enum: PAYMENT_TYPES, required: true },
    vipLevel: { type: String, enum: [...VIP_LEVELS, null], default: null },
    days: { type: Number, default: null },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    stripeSessionId: { type: String, default: null, index: true },
    createdAt: { type: Date, default: Date.now },
    paidAt: { type: Date, default: null },
  },
  options,
);

export const UserModel = mongoose.model('User', userSchema);
export const PropertyModel = mongoose.model('Property', propertySchema);
export const FavoriteModel = mongoose.model('Favorite', favoriteSchema);
export const InquiryModel = mongoose.model('Inquiry', inquirySchema);
export const PaymentModel = mongoose.model('Payment', paymentSchema);
