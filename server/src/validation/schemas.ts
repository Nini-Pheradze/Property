import { z } from 'zod';
import {
  ACCOUNT_TYPES,
  AMENITIES,
  INQUIRY_STATUSES,
  BUILD_STATUSES,
  CONDITIONS,
  CURRENCIES,
  DEAL_TYPES,
  PROPERTY_TYPES,
  SORT_OPTIONS,
  VIP_LEVELS,
} from '../data';

// მაგ. "555123456", "+995 555 12 34 56", "555-12-34-56"
const phone = z
  .string('მიუთითე ტელეფონის ნომერი')
  .trim()
  .refine((v) => /^\+?\d{9,12}$/.test(v.replace(/[\s()-]/g, '')), 'ტელეფონის ნომერი არასწორია');

// ---------- ავტორიზაცია ----------

const optionalText = (max: number) =>
  z.preprocess((v) => (v === '' ? null : v), z.string().trim().max(max).nullable().optional());

export const registerSchema = z.object({
  name: z.string('მიუთითე სახელი').trim().min(2, 'სახელი მინიმუმ 2 სიმბოლო'),
  email: z.email('ელ-ფოსტა არასწორია').trim().toLowerCase(),
  phone,
  password: z.string('მიუთითე პაროლი').min(6, 'პაროლი მინიმუმ 6 სიმბოლო'),
  accountType: z.enum(ACCOUNT_TYPES, 'აირჩიე ანგარიშის ტიპი').default('buyer'),
  agencyName: optionalText(100),
  licenseNumber: optionalText(50),
});

export const loginSchema = z.object({
  email: z.email('ელ-ფოსტა არასწორია').trim().toLowerCase(),
  password: z.string('შეიყვანე პაროლი').min(1, 'შეიყვანე პაროლი'),
});

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: phone.optional(),
  accountType: z.enum(ACCOUNT_TYPES).optional(),
  agencyName: optionalText(100),
  licenseNumber: optionalText(50),
  bio: optionalText(1000),
});

export const adminUpdateUserSchema = z.object({
  isBlocked: z.boolean().optional(),
  role: z.enum(['user', 'admin']).optional(),
  agentVerified: z.boolean().optional(),
});

export const inquirySchema = z.object({
  name: z.string('მიუთითე სახელი').trim().min(2, 'მიუთითე სახელი').max(80),
  email: z.email('ელ-ფოსტა არასწორია').trim().toLowerCase(),
  phone,
  message: z.string('დაწერე შეტყობინება').trim().min(5, 'შეტყობინება ძალიან მოკლეა').max(2000),
});

export const inquiryStatusSchema = z.object({ status: z.enum(INQUIRY_STATUSES) });

export const googleLoginSchema = z.object({
  credential: z.string('Google ტოკენი არ მოვიდა').min(20, 'Google ტოკენი არასწორია'),
});

const email = z.email('ელ-ფოსტა არასწორია').trim().toLowerCase();
const code = z
  .string('შეიყვანე კოდი')
  .trim()
  .regex(/^\d{6}$/, 'კოდი უნდა იყოს 6 ციფრი');

export const tokenSchema = z.object({ token: z.string('ტოკენი არ არის').min(10, 'ბმული არასწორია') });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({
  token: z.string('ტოკენი არ არის').min(10, 'ბმული არასწორია'),
  password: z.string('მიუთითე პაროლი').min(6, 'პაროლი მინიმუმ 6 სიმბოლო'),
});
export const twoFactorCodeSchema = z.object({ code });
export const twoFactorLoginSchema = z.object({ tempToken: z.string().min(10), code });

export const changePasswordSchema = z.object({
  // Google-ით რეგისტრირებულს მიმდინარე პაროლი არ აქვს, ამიტომ არასავალდებულოა
  currentPassword: z.string().optional().default(''),
  newPassword: z.string().min(6, 'პაროლი მინიმუმ 6 სიმბოლო'),
});

// ---------- განცხადება ----------

const optionalInt = z.coerce.number().int().min(0).nullable().optional();

export const propertySchema = z.object({
  title: z.string('მიუთითე სათაური').trim().min(5, 'სათაური მინიმუმ 5 სიმბოლო').max(120),
  description: z.string().trim().max(5000).default(''),
  dealType: z.enum(DEAL_TYPES, 'აირჩიე გარიგების ტიპი'),
  propertyType: z.enum(PROPERTY_TYPES, 'აირჩიე ქონების ტიპი'),
  status: z.enum(BUILD_STATUSES).nullable().optional(),
  condition: z.enum(CONDITIONS).nullable().optional(),

  price: z.coerce.number('მიუთითე ფასი').int('ფასი უნდა იყოს მთელი რიცხვი').positive('მიუთითე ფასი'),
  currency: z.enum(CURRENCIES).default('USD'),

  city: z.string('მიუთითე ქალაქი').trim().min(2, 'მიუთითე ქალაქი'),
  district: z.string().trim().nullable().optional(),
  street: z.string('მიუთითე მისამართი').trim().min(2, 'მიუთითე მისამართი'),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),

  area: z.coerce.number('მიუთითე ფართი').positive('მიუთითე ფართი'),
  rooms: optionalInt,
  bedrooms: optionalInt,
  bathrooms: optionalInt,
  floor: z.coerce.number().int().nullable().optional(),
  totalFloors: optionalInt,

  amenities: z.array(z.enum(AMENITIES)).default([]),
  images: z.array(z.url()).max(15, 'მაქსიმუმ 15 ფოტო').default([]),

  contactName: z.string('მიუთითე საკონტაქტო სახელი').trim().min(2, 'მიუთითე საკონტაქტო სახელი'),
  contactPhone: phone,
});

export const updatePropertySchema = propertySchema.partial();

export const vipSchema = z.object({
  level: z.enum(VIP_LEVELS),
  days: z.coerce.number().int().min(1).max(90).default(7),
});

// ---------- ძებნის პარამეტრები (query string) ----------

/** "1,2,5" ან ["1","2"] -> [1, 2, 5] */
const csv = <T extends z.ZodType>(item: T) =>
  z.preprocess((v) => {
    if (v === undefined || v === '') return undefined;
    const arr = Array.isArray(v) ? v : String(v).split(',');
    return arr.map((s) => String(s).trim()).filter(Boolean);
  }, z.array(item).optional());

const num = z.preprocess((v) => (v === '' || v === undefined ? undefined : v), z.coerce.number().min(0).optional());
const emptyToUndef = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === '' ? undefined : v), s);

export const propertyQuerySchema = z.object({
  q: emptyToUndef(z.string().trim().optional()),
  dealType: emptyToUndef(z.enum(DEAL_TYPES).optional()),
  propertyType: emptyToUndef(z.enum(PROPERTY_TYPES).optional()),
  city: emptyToUndef(z.string().trim().optional()),
  district: emptyToUndef(z.string().trim().optional()),
  status: emptyToUndef(z.enum(BUILD_STATUSES).optional()),
  condition: emptyToUndef(z.enum(CONDITIONS).optional()),
  minPrice: num,
  maxPrice: num,
  currency: emptyToUndef(z.enum(CURRENCIES).default('USD')),
  minArea: num,
  maxArea: num,
  rooms: csv(z.coerce.number().int().min(1)),
  minFloor: emptyToUndef(z.coerce.number().int().optional()),
  maxFloor: emptyToUndef(z.coerce.number().int().optional()),
  amenities: csv(z.enum(AMENITIES)),
  vip: csv(z.enum(VIP_LEVELS)),
  sort: emptyToUndef(z.enum(SORT_OPTIONS).default('newest')),
  page: emptyToUndef(z.coerce.number().int().min(1).default(1)),
  limit: emptyToUndef(z.coerce.number().int().min(1).max(50).default(12)),
});

export const paginationSchema = z.object({
  q: emptyToUndef(z.string().trim().optional()),
  page: emptyToUndef(z.coerce.number().int().min(1).default(1)),
  limit: emptyToUndef(z.coerce.number().int().min(1).max(100).default(20)),
});

export type PropertyBody = z.infer<typeof propertySchema>;
