import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { db, type User } from '../data';
import {
  sendResetPasswordEmail,
  sendSafely,
  sendTwoFactorChangedEmail,
  sendVerificationEmail,
} from '../services/email';
import { verifyGoogleCredential } from '../services/google';
import {
  createOneTimeToken,
  createTwoFactorSecret,
  hashToken,
  HOUR,
  twoFactorQr,
  verifyTwoFactorCode,
} from '../services/security';
import { AppError } from '../utils/AppError';
import { signToken, signTwoFactorToken, toPublicUser, verifyToken } from '../utils/helpers';

/**
 * შესვლის დასრულება (პაროლით ან Google-ით):
 *  - თუ 2FA ჩართულია -> ვაბრუნებთ დროებით ტოკენს და ველოდებით კოდს (POST /auth/2fa/login)
 *  - თუ არა -> ჩვეულებრივ ტოკენს
 */
function finishLogin(res: Response, user: User, status = 200) {
  if (user.isBlocked) throw new AppError('შენი ანგარიში დაბლოკილია', 403);

  if (user.twoFactorEnabled) {
    return res.status(200).json({ twoFactorRequired: true, tempToken: signTwoFactorToken(user.id) });
  }
  res.status(status).json({ token: signToken(user.id), user: toPublicUser(user) });
}

// POST /api/auth/register
export const register = async (req: Request, res: Response) => {
  const { name, email, phone, password, accountType, agencyName, licenseNumber } = req.body;

  if (await db.users.findByEmail(email)) {
    throw new AppError('ეს ელ-ფოსტა უკვე დარეგისტრირებულია', 409);
  }

  const verification = createOneTimeToken(24 * HOUR);
  const user = await db.users.create({
    name,
    email,
    phone,
    password: await bcrypt.hash(password, 10),
    accountType,
    agencyName: accountType === 'agent' ? agencyName : null,
    licenseNumber: accountType === 'agent' ? licenseNumber : null,
    verificationToken: verification.hash,
    verificationExpires: verification.expires,
  });

  sendSafely(() => sendVerificationEmail(user.email, user.name, verification.raw));

  // რეგისტრაციისთანავე შედის, მაგრამ განცხადების დასამატებლად ელ-ფოსტა უნდა დაადასტუროს
  res.status(201).json({ token: signToken(user.id), user: toPublicUser(user) });
};

// POST /api/auth/login
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await db.users.findByEmail(email);
  if (user && !user.password) {
    throw new AppError('ეს ანგარიში Google-ით არის შექმნილი - გამოიყენე „Google-ით შესვლა“', 400);
  }
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('ელ-ფოსტა ან პაროლი არასწორია', 401);
  }

  finishLogin(res, user);
};

// POST /api/auth/google  { credential }
// თუ ამ ელ-ფოსტით მომხმარებელი არ არსებობს - იქმნება, თუ არსებობს - Google ებმება მის ანგარიშს
export const googleLogin = async (req: Request, res: Response) => {
  const profile = await verifyGoogleCredential(req.body.credential);

  let user = await db.users.findByEmail(profile.email);
  let created = false;

  if (!user) {
    user = await db.users.create({
      name: profile.name,
      email: profile.email,
      phone: '',
      password: '', // პაროლი არ აქვს - შეუძლია მოგვიანებით პროფილიდან დააყენოს
      googleId: profile.googleId,
      avatar: profile.avatar,
      emailVerified: true, // Google-მა ელ-ფოსტა უკვე დაადასტურა
    });
    created = true;
  } else if (!user.googleId || !user.emailVerified) {
    user = await db.users.update(user.id, {
      googleId: user.googleId ?? profile.googleId,
      avatar: user.avatar ?? profile.avatar,
      emailVerified: true,
      verificationToken: null,
      verificationExpires: null,
    });
  }

  finishLogin(res, user, created ? 201 : 200);
};

// GET /api/auth/me
export const getMe = async (req: Request, res: Response) => {
  res.json({ user: toPublicUser(req.user!) });
};

// PATCH /api/auth/me
export const updateMe = async (req: Request, res: Response) => {
  const me = req.user!;
  const data = { ...req.body };
  // ლიცენზიის შეცვლისას აგენტი თავიდან უნდა დაადასტუროს ადმინმა
  if (data.licenseNumber !== undefined && data.licenseNumber !== me.licenseNumber) data.agentVerified = false;
  if (data.accountType && data.accountType !== 'agent') data.agentVerified = false;

  const user = await db.users.update(me.id, data);
  res.json({ user: toPublicUser(user) });
};

// PATCH /api/auth/password
export const changePassword = async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const me = req.user!;

  // Google-ით რეგისტრირებულს პაროლი ჯერ არ აქვს - პირველად დაყენებისას მიმდინარე არ სჭირდება
  if (me.password && !(await bcrypt.compare(currentPassword, me.password))) {
    throw new AppError('მიმდინარე პაროლი არასწორია', 400);
  }
  const user = await db.users.update(me.id, { password: await bcrypt.hash(newPassword, 10) });

  res.json({ message: me.password ? 'პაროლი შეიცვალა' : 'პაროლი დაყენდა', user: toPublicUser(user) });
};

// ================= ელ-ფოსტის დადასტურება =================

// POST /api/auth/verify-email  { token }
export const verifyEmail = async (req: Request, res: Response) => {
  const user = await db.users.findByVerificationToken(hashToken(req.body.token));
  if (!user || !user.verificationExpires || user.verificationExpires < new Date()) {
    throw new AppError('ბმული არასწორია ან ვადა გაუვიდა - მოითხოვე ახალი', 400);
  }

  const updated = await db.users.update(user.id, {
    emailVerified: true,
    verificationToken: null,
    verificationExpires: null,
  });
  res.json({ message: 'ელ-ფოსტა დადასტურდა!', user: toPublicUser(updated) });
};

// POST /api/auth/resend-verification  (შესული მომხმარებელი)
export const resendVerification = async (req: Request, res: Response) => {
  const me = req.user!;
  if (me.emailVerified) throw new AppError('ელ-ფოსტა უკვე დადასტურებულია', 400);

  const verification = createOneTimeToken(24 * HOUR);
  await db.users.update(me.id, {
    verificationToken: verification.hash,
    verificationExpires: verification.expires,
  });
  try {
    await sendVerificationEmail(me.email, me.name, verification.raw);
  } catch (err) {
    console.error('📧 წერილის გაგზავნა ვერ მოხერხდა:', (err as Error).message);
    throw new AppError('წერილის გაგზავნა ვერ მოხერხდა - სცადე მოგვიანებით', 502);
  }

  res.json({ message: `წერილი გაიგზავნა: ${me.email}` });
};

// ================= პაროლის აღდგენა =================

// POST /api/auth/forgot-password  { email }
export const forgotPassword = async (req: Request, res: Response) => {
  const user = await db.users.findByEmail(req.body.email);

  if (user && !user.isBlocked) {
    const reset = createOneTimeToken(HOUR);
    await db.users.update(user.id, { resetToken: reset.hash, resetExpires: reset.expires });
    sendSafely(() => sendResetPasswordEmail(user.email, user.name, reset.raw));
  }

  // ყოველთვის ერთი და იგივე პასუხი - ასე ვერავინ გაიგებს, რომელი ელ-ფოსტაა დარეგისტრირებული
  res.json({ message: 'თუ ეს ელ-ფოსტა დარეგისტრირებულია, აღდგენის ბმული გამოგიგზავნეთ' });
};

// POST /api/auth/reset-password  { token, password }
export const resetPassword = async (req: Request, res: Response) => {
  const user = await db.users.findByResetToken(hashToken(req.body.token));
  if (!user || !user.resetExpires || user.resetExpires < new Date()) {
    throw new AppError('ბმული არასწორია ან ვადა გაუვიდა - მოითხოვე ახალი', 400);
  }

  await db.users.update(user.id, {
    password: await bcrypt.hash(req.body.password, 10),
    resetToken: null,
    resetExpires: null,
    emailVerified: true, // ბმულზე გადასვლით ელ-ფოსტის ფლობა დაადასტურა
  });

  res.json({ message: 'პაროლი შეიცვალა - ახლა შეგიძლია შეხვიდე' });
};

// ================= 2FA (Google Authenticator) =================

// POST /api/auth/2fa/setup -> { qr, secret }  (ჯერ არ ირთვება - კოდით დადასტურება სჭირდება)
export const setupTwoFactor = async (req: Request, res: Response) => {
  const me = req.user!;
  if (me.twoFactorEnabled) throw new AppError('2FA უკვე ჩართულია', 400);

  const secret = createTwoFactorSecret();
  await db.users.update(me.id, { twoFactorTempSecret: secret });

  const { qr, otpauthUrl } = await twoFactorQr(secret, me.email);
  res.json({ qr, secret, otpauthUrl });
};

// POST /api/auth/2fa/enable  { code }
export const enableTwoFactor = async (req: Request, res: Response) => {
  const me = req.user!;
  if (me.twoFactorEnabled) throw new AppError('2FA უკვე ჩართულია', 400);
  if (!me.twoFactorTempSecret) throw new AppError('ჯერ დააჭირე „2FA-ს ჩართვას“', 400);
  if (!verifyTwoFactorCode(me.twoFactorTempSecret, req.body.code)) {
    throw new AppError('კოდი არასწორია - სცადე თავიდან', 400);
  }

  const user = await db.users.update(me.id, {
    twoFactorEnabled: true,
    twoFactorSecret: me.twoFactorTempSecret,
    twoFactorTempSecret: null,
  });
  sendSafely(() => sendTwoFactorChangedEmail(user.email, user.name, true));

  res.json({ message: '2FA ჩაირთო', user: toPublicUser(user) });
};

// POST /api/auth/2fa/disable  { code }
export const disableTwoFactor = async (req: Request, res: Response) => {
  const me = req.user!;
  if (!me.twoFactorEnabled || !me.twoFactorSecret) throw new AppError('2FA ჩართული არ არის', 400);
  if (!verifyTwoFactorCode(me.twoFactorSecret, req.body.code)) {
    throw new AppError('კოდი არასწორია', 400);
  }

  const user = await db.users.update(me.id, {
    twoFactorEnabled: false,
    twoFactorSecret: null,
    twoFactorTempSecret: null,
  });
  sendSafely(() => sendTwoFactorChangedEmail(user.email, user.name, false));

  res.json({ message: '2FA გაითიშა', user: toPublicUser(user) });
};

// POST /api/auth/2fa/login  { tempToken, code } -> შესვლის მეორე ნაბიჯი
export const loginTwoFactor = async (req: Request, res: Response) => {
  let payload;
  try {
    payload = verifyToken(req.body.tempToken);
  } catch {
    throw new AppError('დრო ამოიწურა - შედი თავიდან', 401);
  }
  if (payload.purpose !== '2fa') throw new AppError('არასწორი მოთხოვნა', 400);

  const user = await db.users.findById(payload.id);
  if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
    throw new AppError('შედი თავიდან', 401);
  }
  if (user.isBlocked) throw new AppError('შენი ანგარიში დაბლოკილია', 403);
  if (!verifyTwoFactorCode(user.twoFactorSecret, req.body.code)) {
    throw new AppError('კოდი არასწორია', 400);
  }

  res.json({ token: signToken(user.id), user: toPublicUser(user) });
};
