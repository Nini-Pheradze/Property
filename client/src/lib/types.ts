// ტიპები - ემთხვევა სერვერის src/data/types.ts-ს

export type Role = 'user' | 'admin';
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
  isBlocked: boolean;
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
  owner?: { id: string; name: string; createdAt: string } | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface Meta {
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
