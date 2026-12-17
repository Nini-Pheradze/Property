/**
 * უსაფრთხოების დამხმარე ფუნქციები:
 *  - ერთჯერადი ტოკენები (ელ-ფოსტის დადასტურება, პაროლის აღდგენა)
 *  - 2FA (TOTP - Google Authenticator / Microsoft Authenticator)
 */
import { createHash, randomBytes } from 'crypto';
import { Secret, TOTP } from 'otpauth';
import QRCode from 'qrcode';

// ---------- ერთჯერადი ტოკენები ----------

export const hashToken = (raw: string) => createHash('sha256').update(raw).digest('hex');

/**
 * აბრუნებს { raw, hash, expires }:
 *  raw  - იგზავნება წერილში (ბმულში)
 *  hash - ინახება ბაზაში (ბაზის გაჟონვის შემთხვევაშიც ტოკენს ვერავინ გამოიყენებს)
 */
export function createOneTimeToken(validForMs: number) {
  const raw = randomBytes(32).toString('hex');
  return { raw, hash: hashToken(raw), expires: new Date(Date.now() + validForMs) };
}

export const HOUR = 60 * 60 * 1000;

// ---------- 2FA (TOTP) ----------

const ISSUER = 'Property';

function totp(secret: string, label: string) {
  return new TOTP({ issuer: ISSUER, label, secret: Secret.fromBase32(secret), digits: 6, period: 30 });
}

export function createTwoFactorSecret(): string {
  return new Secret({ size: 20 }).base32;
}

/** QR კოდი (data URL) Authenticator აპით დასასკანერებლად */
export async function twoFactorQr(secret: string, email: string) {
  const otpauthUrl = totp(secret, email).toString();
  return { otpauthUrl, qr: await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220 }) };
}

/** კოდის შემოწმება (±30 წამი დაშვებით, საათების მცირე აცდენისთვის) */
export function verifyTwoFactorCode(secret: string, code: string): boolean {
  return totp(secret, '').validate({ token: code, window: 1 }) !== null;
}
