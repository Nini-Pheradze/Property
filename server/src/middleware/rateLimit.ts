import { rateLimit } from 'express-rate-limit';

/**
 * შეზღუდვა პაროლის გამოცნობის (brute force) და წერილების სპამის წინააღმდეგ:
 * ერთი IP-დან 15 წუთში მაქსიმუმ 20 მცდელობა.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { status: 'fail', message: 'ძალიან ბევრი მცდელობა - სცადე 15 წუთში' },
});

/** წერილის ხელახლა გაგზავნა: 10 წუთში მაქსიმუმ 3 */
export const emailLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { status: 'fail', message: 'წერილი უკვე გაიგზავნა - სცადე რამდენიმე წუთში' },
});
