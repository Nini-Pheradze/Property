import { Router } from 'express';
import * as admin from '../controllers/admin.controller';
import * as auth from '../controllers/auth.controller';
import * as dashboard from '../controllers/dashboard.controller';
import * as inquiries from '../controllers/inquiry.controller';
import * as favorites from '../controllers/favorite.controller';
import * as meta from '../controllers/meta.controller';
import * as payments from '../controllers/payment.controller';
import * as properties from '../controllers/property.controller';
import { optionalAuth, protect, requireSeller, requireVerified, restrictTo } from '../middleware/auth';
import { authLimiter, emailLimiter } from '../middleware/rateLimit';
import { uploadImages } from '../middleware/upload';
import { validate } from '../middleware/validate';
import {
  adminUpdateUserSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  inquirySchema,
  inquiryStatusSchema,
  loginSchema,
  propertySchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
  twoFactorCodeSchema,
  twoFactorLoginSchema,
  updateMeSchema,
  updatePropertySchema,
  vipSchema,
} from '../validation/schemas';
const router = Router();

// ---------- საერთო ----------
router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});
router.get('/meta', meta.getMeta);

// Sentry-ის შესამოწმებლად (მხოლოდ ადმინი): ტესტური შეცდომა
router.get('/debug-sentry', protect, restrictTo('admin'), () => {
  throw new Error('Sentry test error - Property API');
});
router.post('/uploads', protect, requireVerified, requireSeller, uploadImages, meta.uploadImages);

// ---------- ავტორიზაცია ----------
router.post('/auth/register', authLimiter, validate(registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(loginSchema), auth.login);
router.post('/auth/google', authLimiter, validate(googleLoginSchema), auth.googleLogin);
router.get('/auth/me', protect, auth.getMe);
router.patch('/auth/me', protect, validate(updateMeSchema), auth.updateMe);
router.patch('/auth/password', protect, validate(changePasswordSchema), auth.changePassword);

// ელ-ფოსტის დადასტურება
router.post('/auth/verify-email', validate(tokenSchema), auth.verifyEmail);
router.post('/auth/resend-verification', protect, emailLimiter, auth.resendVerification);

// პაროლის აღდგენა
router.post('/auth/forgot-password', emailLimiter, validate(forgotPasswordSchema), auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, validate(resetPasswordSchema), auth.resetPassword);

// 2FA
router.post('/auth/2fa/setup', protect, auth.setupTwoFactor);
router.post('/auth/2fa/enable', protect, validate(twoFactorCodeSchema), auth.enableTwoFactor);
router.post('/auth/2fa/disable', protect, validate(twoFactorCodeSchema), auth.disableTwoFactor);
router.post('/auth/2fa/login', authLimiter, validate(twoFactorLoginSchema), auth.loginTwoFactor);

// ---------- განცხადებები ----------
// ⚠️ /featured და /mine უნდა იყოს /:id-ზე ადრე, თორემ Express მათ id-დ აღიქვამს
router.get('/properties', optionalAuth, properties.listProperties);
router.get('/properties/featured', optionalAuth, properties.featuredProperties);
router.get('/properties/mine', protect, properties.myProperties);
router.get('/properties/:id', optionalAuth, properties.getProperty);
router.get('/properties/:id/similar', optionalAuth, properties.similarProperties);
router.post('/properties', protect, requireVerified, requireSeller, validate(propertySchema), properties.createProperty);
router.patch('/properties/:id', protect, validate(updatePropertySchema), properties.updateProperty);
router.delete('/properties/:id', protect, properties.deleteProperty);
router.patch('/properties/:id/bump', protect, properties.bumpProperty);
router.patch('/properties/:id/vip', protect, validate(vipSchema), properties.setVip);

// ---------- მოთხოვნები (leads) ----------
router.post('/properties/:id/inquiries', optionalAuth, emailLimiter, validate(inquirySchema), inquiries.createInquiry);
router.get('/inquiries/received', protect, inquiries.receivedInquiries);
router.get('/inquiries/sent', protect, inquiries.sentInquiries);
router.patch('/inquiries/:id', protect, validate(inquiryStatusSchema), inquiries.updateInquiry);

// ---------- გადახდები (Stripe) ----------
// webhook რეგისტრირებულია server.ts-ში (raw body სჭირდება)
router.post('/payments/listing/:propertyId', protect, payments.listingCheckout);
router.post('/payments/vip/:propertyId', protect, validate(vipSchema), payments.vipCheckout);
router.get('/payments/verify', protect, payments.verifyPayment);
router.get('/payments', protect, payments.myPayments);
router.get('/admin/payments', protect, restrictTo('admin'), payments.allPayments);

// ---------- პანელი და აგენტები ----------
router.get('/dashboard', protect, dashboard.getDashboard);
router.get('/agents', dashboard.listAgents);
router.get('/agents/:id', dashboard.getAgent);

// ---------- რჩეულები ----------
router.get('/favorites', protect, favorites.listFavorites);
router.get('/favorites/ids', protect, favorites.favoriteIds);
router.post('/favorites/:propertyId', protect, favorites.toggleFavorite);

// ---------- ადმინი ----------
// განცხადებების წაშლა/VIP ადმინს შეუძლია ზემოთ არსებული /properties/:id მარშრუტებით
router.get('/admin/stats', protect, restrictTo('admin'), admin.getStats);
router.get('/admin/users', protect, restrictTo('admin'), admin.listUsers);
router.patch(
  '/admin/users/:id',
  protect,
  restrictTo('admin'),
  validate(adminUpdateUserSchema),
  admin.updateUser,
);

export default router;
