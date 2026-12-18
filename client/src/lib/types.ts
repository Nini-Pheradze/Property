// ტიპები - ემთხვევა სერვერის src/data/types.ts-ს

export type Role = 'user' | 'admin';
export type AccountType = 'buyer' | 'owner' | 'agent';
export type InquiryStatus = 'new' | 'read' | 'closed';
export type DealType = 'sale' | 'rent' | 'daily' | 'pledge';
export type PropertyType = 'apartment' | 'house' | 'cottage' | 'land' | 'commercial' | 'hotel';
export type BuildStatus = 'new_building' | 'old_building' | 'under_construction';
export type Condition =
  | 'newly_renovated'
  | 'renovated'
  | 'old_renovated'
  | 'white_frame'
  | 'black_frame'
  | 'green_frame';
export type VipLevel = 'none' | 'vip' | 'vip_plus' | 'super_vip';
export type Currency = 'GEL' | 'USD';
export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'area_asc' | 'area_desc';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  accountType: AccountType;
  isBlocked: boolean;
  avatar: string | null;
  agencyName: string | null;
  licenseNumber: string | null;
  bio: string | null;
  agentVerified: boolean;
  /** false - Google-ით რეგისტრირებულს პაროლი ჯერ არ დაუყენებია */
  hasPassword: boolean;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  dealType: DealType;
  propertyType: PropertyType;
  status: BuildStatus | null;
  condition: Condition | null;
  price: number;
  currency: Currency;
  priceUsd: number;
  priceGel: number;
  pricePerSqm: { usd: number; gel: number };
  city: string;
  district: string | null;
  street: string;
  lat: number | null;
  lng: number | null;
  area: number;
  rooms: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor: number | null;
  totalFloors: number | null;
  amenities: string[];
  images: string[];
  listingStatus: 'pending_payment' | 'active';
  vipLevel: VipLevel;
  vipUntil: string | null;
  views: number;
  contactName: string;
  contactPhone: string;
  ownerId: string;
  bumpedAt: string;
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
  owner?: {
    id: string;
    name: string;
    avatar: string | null;
    accountType: AccountType;
    agencyName: string | null;
    agentVerified: boolean;
    createdAt: string;
  } | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface Inquiry {
  id: string;
  propertyId: string;
  recipientId: string;
  senderId: string | null;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  property: { id: string; title: string; image: string | null; city: string } | null;
}

/** აგენტის საჯარო პროფილი */
export type Agent = Omit<User, 'email'> & { listings?: number };

export interface Meta {
  accountTypes: Record<AccountType, string>;
  dealTypes: Record<DealType, string>;
  propertyTypes: Record<PropertyType, string>;
  statuses: Record<BuildStatus, string>;
  conditions: Record<Condition, string>;
  amenities: Record<string, string>;
  vipLevels: Record<VipLevel, string>;
  vipPricesPerDay: Record<Exclude<VipLevel, 'none'>, number>;
  sortOptions: Record<SortOption, string>;
  cities: Record<string, string[]>;
  usdToGel: number;
  payments: { enabled: boolean; listingFee: number; currency: string };
}

export interface Payment {
  id: string;
  userId: string;
  propertyId: string;
  type: 'listing' | 'vip';
  vipLevel: VipLevel | null;
  days: number | null;
  /** თეთრებში */
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
  paidAt: string | null;
  property: { id: string; title: string } | null;
  user?: { id: string; name: string; email: string } | null;
}

/** განცხადების დამატების/რედაქტირების ფორმის მონაცემები */
export interface PropertyInput {
  title: string;
  description: string;
  dealType: DealType | '';
  propertyType: PropertyType | '';
  status: BuildStatus | null;
  condition: Condition | null;
  price: number | '';
  currency: Currency;
  city: string;
  district: string | null;
  street: string;
  lat: number | null;
  lng: number | null;
  area: number | '';
  rooms: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor: number | null;
  totalFloors: number | null;
  amenities: string[];
  images: string[];
  contactName: string;
  contactPhone: string;
}
