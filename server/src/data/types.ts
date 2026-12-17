/**
 * მონაცემთა ტიპები.
 * ეს ფაილი ზუსტად ემთხვევა მომავალ prisma/schema.prisma-ს,
 * რომ PostgreSQL-ზე გადასვლისას კოდი არ შეიცვალოს.
 */

export const ROLES = ['user', 'admin'] as const;
export type Role = (typeof ROLES)[number];

/** ანგარიშის ტიპი: მყიდველი/მქირავებელი, მესაკუთრე, აგენტი/ბროკერი */
export const ACCOUNT_TYPES = ['buyer', 'owner', 'agent'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** განცხადების გამოქვეყნების სტატუსი: გადახდამდე არ ჩანს საიტზე */
export const LISTING_STATUSES = ['pending_payment', 'active'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const PAYMENT_TYPES = ['listing', 'vip'] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export const INQUIRY_STATUSES = ['new', 'read', 'closed'] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const DEAL_TYPES = ['sale', 'rent', 'daily', 'pledge'] as const;
export type DealType = (typeof DEAL_TYPES)[number];

export const PROPERTY_TYPES = ['apartment', 'house', 'cottage', 'land', 'commercial', 'hotel'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const BUILD_STATUSES = ['new_building', 'old_building', 'under_construction'] as const;
export type BuildStatus = (typeof BUILD_STATUSES)[number];

export const CONDITIONS = [
  'newly_renovated',
  'renovated',
  'old_renovated',
  'white_frame',
  'black_frame',
  'green_frame',
] as const;
export type Condition = (typeof CONDITIONS)[number];

export const VIP_LEVELS = ['none', 'vip', 'vip_plus', 'super_vip'] as const;
export type VipLevel = (typeof VIP_LEVELS)[number];

export const CURRENCIES = ['GEL', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const AMENITIES = [
  'balcony',
  'elevator',
  'parking',
  'heating',
  'furniture',
  'air_conditioner',
  'internet',
  'storage',
  'pool',
  'garden',
] as const;
export type Amenity = (typeof AMENITIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  /** Google-ით რეგისტრირებულ მომხმარებელს პაროლი არ აქვს ('') */
  password: string;
  /** Google-ით რეგისტრაციისას შეიძლება ცარიელი იყოს ('') */
  phone: string;
  role: Role;
  accountType: AccountType;
  isBlocked: boolean;

  /** აგენტის პროფილი (მხოლოდ accountType = 'agent') */
  agencyName: string | null;
  licenseNumber: string | null;
  bio: string | null;
  /** ადმინმა დაადასტურა აგენტი */
  agentVerified: boolean;

  /** Google ანგარიშის ID (თუ Google-ით შევიდა) */
  googleId: string | null;
  avatar: string | null;

  /** ელ-ფოსტის დადასტურება */
  emailVerified: boolean;
  /** დადასტურების ტოკენის sha256 ჰეში (თავად ტოკენი მხოლოდ წერილშია) */
  verificationToken: string | null;
  verificationExpires: Date | null;

  /** პაროლის აღდგენის ტოკენის sha256 ჰეში */
  resetToken: string | null;
  resetExpires: Date | null;

  /** ორფაქტორიანი ავტორიზაცია (Google Authenticator) */
  twoFactorEnabled: boolean;
  twoFactorSecret: string | null;
  /** ჩართვის პროცესში მყოფი (ჯერ დაუდასტურებელი) საიდუმლო */
  twoFactorTempSecret: string | null;

  createdAt: Date;
}

/** ველები, რომლებიც კლიენტზე არასოდეს იგზავნება */
export const PRIVATE_USER_FIELDS = [
  'password',
  'googleId',
  'verificationToken',
  'verificationExpires',
  'resetToken',
  'resetExpires',
  'twoFactorSecret',
  'twoFactorTempSecret',
] as const;

/** მომხმარებელი საიდუმლო ველების გარეშე - მხოლოდ ეს იგზავნება კლიენტზე */
export type PublicUser = Omit<User, (typeof PRIVATE_USER_FIELDS)[number]> & { hasPassword: boolean };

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
  /** ფასი დოლარში - ფილტრისა და დალაგებისთვის, ავტომატურად ითვლება */
  priceUsd: number;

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

  amenities: Amenity[];
  images: string[];

  listingStatus: ListingStatus;
  vipLevel: VipLevel;
  vipUntil: Date | null;
  views: number;
  contactName: string;
  contactPhone: string;

  ownerId: string;
  bumpedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

/** Stripe გადახდა */
export interface Payment {
  id: string;
  userId: string;
  propertyId: string;
  type: PaymentType;
  /** VIP-ისთვის */
  vipLevel: VipLevel | null;
  days: number | null;
  /** თანხა თეთრებში (500 = 5.00 ₾) */
  amount: number;
  currency: string;
  status: PaymentStatus;
  stripeSessionId: string | null;
  createdAt: Date;
  paidAt: Date | null;
}

/** მოთხოვნა/შეტყობინება განცხადების მფლობელთან (lead) */
export interface Inquiry {
  id: string;
  propertyId: string;
  /** ვის მიუვიდა (განცხადების მფლობელი) */
  recipientId: string;
  /** ვინ გაგზავნა (თუ შესული იყო) */
  senderId: string | null;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: InquiryStatus;
  createdAt: Date;
}

export interface Favorite {
  userId: string;
  propertyId: string;
  createdAt: Date;
}

export const SORT_OPTIONS = ['newest', 'price_asc', 'price_desc', 'area_asc', 'area_desc'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

/** ძებნის ფილტრები - ერთნაირად მუშაობს JSON-ზეც და PostgreSQL-ზეც */
export interface PropertyFilters {
  q?: string;
  dealType?: DealType;
  propertyType?: PropertyType;
  city?: string;
  district?: string;
  status?: BuildStatus;
  condition?: Condition;
  /** ფასი დოლარში (კონტროლერი გადაიყვანს ლარიდან საჭიროების შემთხვევაში) */
  minPriceUsd?: number;
  maxPriceUsd?: number;
  minArea?: number;
  maxArea?: number;
  /** მაგ. [1, 2, 5] - 5 ნიშნავს "5 და მეტი" */
  rooms?: number[];
  minFloor?: number;
  maxFloor?: number;
  amenities?: Amenity[];
  vipLevels?: VipLevel[];
  /** საჯარო სიებში მხოლოდ 'active' */
  listingStatus?: ListingStatus;
  ownerId?: string;
  ids?: string[];
  excludeId?: string;
  sort: SortOption;
  page: number;
  limit: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}
