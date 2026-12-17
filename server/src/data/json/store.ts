/**
 * დროებითი "ბაზა" - ყველაფერი ინახება ერთ JSON ფაილში (server/data/db.json).
 * PostgreSQL-ზე გადასვლის შემდეგ ეს საქაღალდე (data/json) აღარ დაგვჭირდება.
 */
import fs from 'fs';
import path from 'path';
import type { Favorite, Inquiry, Payment, Property, User } from '../types';

interface DbShape {
  users: User[];
  properties: Property[];
  favorites: Favorite[];
  inquiries: Inquiry[];
  payments: Payment[];
}

const DB_FILE = path.join(process.cwd(), 'data', 'db.json');
const DATE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'bumpedAt',
  'vipUntil',
  'verificationExpires',
  'resetExpires',
  'paidAt',
]);

function reviveDates(_key: string, value: unknown) {
  if (DATE_FIELDS.has(_key) && typeof value === 'string') return new Date(value);
  return value;
}

class JsonStore {
  data: DbShape = { users: [], properties: [], favorites: [], inquiries: [], payments: [] };
  private saveTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.load();
  }

  private load() {
    if (!fs.existsSync(DB_FILE)) return;
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    if (raw.trim()) this.data = { ...this.data, ...JSON.parse(raw, reviveDates) };
  }

  /** ცვლილებებს ფაილში წერს (რამდენიმე სწრაფ ცვლილებას ერთად აერთიანებს) */
  save() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 50);
  }

  flush() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2));
  }

  reset() {
    this.data = { users: [], properties: [], favorites: [], inquiries: [], payments: [] };
    this.flush();
  }
}

export const store = new JsonStore();
