/**
 * Repository-ს ინტერფეისები.
 *
 * Controllers მონაცემებთან მხოლოდ ამ ინტერფეისებით მუშაობს და არ იცის,
 * სად ინახება ისინი (JSON ფაილში თუ PostgreSQL-ში).
 * PostgreSQL-ზე გადასვლისას დაიწერება ახალი იმპლემენტაცია (data/prisma/),
 * რომელიც ამავე ინტერფეისებს დააკმაყოფილებს.
 */
import type {
  AccountType,
  DealType,
  Inquiry,
  InquiryStatus,
  Payment,
  Paginated,
  Property,
  PropertyFilters,
  Role,
  User,
  VipLevel,
} from './types';

export type CreateUserInput = Pick<User, 'name' | 'email' | 'password' | 'phone'> & {
  role?: Role;
  accountType?: AccountType;
  agencyName?: string | null;
  licenseNumber?: string | null;
  bio?: string | null;
  agentVerified?: boolean;
  googleId?: string | null;
  avatar?: string | null;
  emailVerified?: boolean;
  verificationToken?: string | null;
  verificationExpires?: Date | null;
};
export type UpdateUserInput = Partial<Omit<User, 'id' | 'createdAt'>>;

export type CreatePropertyInput = Omit<
  Property,
  'id' | 'views' | 'vipLevel' | 'vipUntil' | 'bumpedAt' | 'createdAt' | 'updatedAt' | 'listingStatus'
> & { listingStatus?: Property['listingStatus'] };
export type UpdatePropertyInput = Partial<Omit<Property, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>;

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  /** ტოკენის ჰეშით ძებნა (ელ-ფოსტის დადასტურება) */
  findByVerificationToken(tokenHash: string): Promise<User | null>;
  /** ტოკენის ჰეშით ძებნა (პაროლის აღდგენა) */
  findByResetToken(tokenHash: string): Promise<User | null>;
  findMany(opts: {
    q?: string;
    accountType?: AccountType;
    agentVerified?: boolean;
    page: number;
    limit: number;
  }): Promise<Paginated<User>>;
  create(data: CreateUserInput): Promise<User>;
  update(id: string, data: UpdateUserInput): Promise<User>;
  count(): Promise<number>;
  countByAccountType(): Promise<Record<AccountType, number>>;
}

export interface PropertyStats {
  total: number;
  byDealType: Record<DealType, number>;
  byVipLevel: Record<VipLevel, number>;
  totalViews: number;
}

export interface PropertyRepository {
  findMany(filters: PropertyFilters): Promise<Paginated<Property>>;
  findById(id: string): Promise<Property | null>;
  create(data: CreatePropertyInput): Promise<Property>;
  update(id: string, data: UpdatePropertyInput): Promise<Property>;
  delete(id: string): Promise<void>;
  incrementViews(id: string): Promise<void>;
  /** ვადაგასულ VIP-ებს აბრუნებს 'none'-ზე */
  expireVips(now: Date): Promise<void>;
  stats(): Promise<PropertyStats>;
}

export type CreateInquiryInput = Omit<Inquiry, 'id' | 'status' | 'createdAt'>;

export interface InquiryRepository {
  create(data: CreateInquiryInput): Promise<Inquiry>;
  findById(id: string): Promise<Inquiry | null>;
  findMany(opts: {
    recipientId?: string;
    senderId?: string;
    status?: InquiryStatus;
    page: number;
    limit: number;
  }): Promise<Paginated<Inquiry>>;
  update(id: string, data: Partial<Pick<Inquiry, 'status'>>): Promise<Inquiry>;
  count(opts?: { recipientId?: string; status?: InquiryStatus }): Promise<number>;
}

export type CreatePaymentInput = Omit<Payment, 'id' | 'status' | 'createdAt' | 'paidAt' | 'stripeSessionId'>;

export interface PaymentRepository {
  create(data: CreatePaymentInput): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
  findBySessionId(sessionId: string): Promise<Payment | null>;
  findMany(opts: { userId?: string; status?: Payment['status']; page: number; limit: number }): Promise<Paginated<Payment>>;
  update(id: string, data: Partial<Pick<Payment, 'status' | 'stripeSessionId' | 'paidAt'>>): Promise<Payment>;
  /** შემოსავალი (მხოლოდ გადახდილი) */
  stats(): Promise<{ paidCount: number; revenue: number; byType: Record<'listing' | 'vip', number> }>;
}

export interface FavoriteRepository {
  /** ამატებს ან შლის; აბრუნებს true-ს თუ დაემატა */
  toggle(userId: string, propertyId: string): Promise<boolean>;
  listPropertyIds(userId: string): Promise<string[]>;
  /** რამდენმა შეინახა ეს განცხადებები რჩეულებში (მფლობელის სტატისტიკისთვის) */
  countForProperties(propertyIds: string[]): Promise<number>;
  count(): Promise<number>;
}

export interface Repositories {
  users: UserRepository;
  properties: PropertyRepository;
  favorites: FavoriteRepository;
  inquiries: InquiryRepository;
  payments: PaymentRepository;
}
