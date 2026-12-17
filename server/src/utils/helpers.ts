import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { PRIVATE_USER_FIELDS, type Currency, type PublicUser, type User } from '../data';

interface TokenPayload {
  id: string;
  /** '2fa' - დროებითი ტოკენი, მხოლოდ 2FA კოდის შესამოწმებლად */
  purpose?: '2fa';
}

/** ჩვეულებრივი სესიის ტოკენი */
export function signToken(userId: string): string {
  return jwt.sign({ id: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/** დროებითი ტოკენი (5 წუთი): პაროლი სწორია, მაგრამ 2FA კოდი ჯერ არ შეუყვანია */
export function signTwoFactorToken(userId: string): string {
  return jwt.sign({ id: userId, purpose: '2fa' }, env.jwtSecret, { expiresIn: '5m' });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, env.jwtSecret) as TokenPayload;
}

/** საიდუმლო ველებს (პაროლი, ტოკენები, 2FA საიდუმლო) აშორებს მომხმარებლის ობიექტს */
export function toPublicUser(user: User): PublicUser {
  const copy: Record<string, unknown> = { ...user };
  for (const field of PRIVATE_USER_FIELDS) delete copy[field];
  return {
    ...(copy as Omit<PublicUser, 'hasPassword'>),
    avatar: user.avatar ?? null,
    emailVerified: Boolean(user.emailVerified),
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    hasPassword: Boolean(user.password),
  };
}

/** ნებისმიერ ვალუტაში მითითებულ ფასს დოლარში გადაიყვანს */
export function toUsd(amount: number, currency: Currency): number {
  return currency === 'USD' ? amount : Math.round(amount / env.usdToGel);
}

/** ფასს ორივე ვალუტაში აბრუნებს - კლიენტისთვის ₾/$ გადამრთველისთვის */
export function priceBoth(price: number, currency: Currency) {
  const usd = toUsd(price, currency);
  const gel = currency === 'GEL' ? price : Math.round(price * env.usdToGel);
  return { usd, gel };
}
