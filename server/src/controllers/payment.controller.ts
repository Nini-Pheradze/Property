import type { Request, Response } from 'express';
import { db, type Payment } from '../data';
import { parseQuery } from '../middleware/validate';
import { createCheckout, handleWebhook, verifySession } from '../services/payments';
import { getOwnedProperty } from '../services/property.service';
import { AppError } from '../utils/AppError';
import { paginationSchema } from '../validation/schemas';

/** გადახდას ამატებს განცხადების სათაურს */
async function withProperty(items: Payment[]) {
  return Promise.all(
    items.map(async (p) => {
      const property = await db.properties.findById(p.propertyId);
      return { ...p, property: property ? { id: property.id, title: property.title } : null };
    }),
  );
}

// POST /api/payments/listing/:propertyId -> { url }  (განცხადების გამოქვეყნება)
export const listingCheckout = async (req: Request, res: Response) => {
  const property = await getOwnedProperty(String(req.params.propertyId), req.user!);
  if (property.listingStatus === 'active') throw new AppError('განცხადება უკვე გამოქვეყნებულია', 400);

  const url = await createCheckout(req.user!, { type: 'listing', propertyId: property.id, propertyTitle: property.title });
  res.json({ url });
};

// POST /api/payments/vip/:propertyId  { level, days } -> { url }
export const vipCheckout = async (req: Request, res: Response) => {
  const property = await getOwnedProperty(String(req.params.propertyId), req.user!);
  const { level, days } = req.body;
  if (level === 'none') throw new AppError('აირჩიე VIP დონე', 400);
  if (property.listingStatus !== 'active') throw new AppError('ჯერ გამოაქვეყნე განცხადება', 400);

  const url = await createCheckout(req.user!, {
    type: 'vip',
    level,
    days,
    propertyId: property.id,
    propertyTitle: property.title,
  });
  res.json({ url });
};

// GET /api/payments/verify?session_id=...  (Stripe-დან დაბრუნების შემდეგ)
export const verifyPayment = async (req: Request, res: Response) => {
  const sessionId = String(req.query.session_id ?? '');
  if (!sessionId.startsWith('cs_')) throw new AppError('არასწორი სესია', 400);

  const payment = await verifySession(sessionId);
  if (payment.userId !== req.user!.id && req.user!.role !== 'admin') throw new AppError('ეს გადახდა შენი არ არის', 403);

  res.json({
    payment,
    message: payment.status === 'paid' ? 'გადახდა წარმატებით დასრულდა!' : 'გადახდა ჯერ არ დასრულებულა',
  });
};

// POST /api/payments/webhook  (Stripe-ი იძახებს; body - raw)
export const stripeWebhook = async (req: Request, res: Response) => {
  await handleWebhook(req.body as Buffer, req.headers['stripe-signature'] as string | undefined);
  res.json({ received: true });
};

// GET /api/payments - ჩემი გადახდები
export const myPayments = async (req: Request, res: Response) => {
  const { page, limit } = parseQuery(paginationSchema, req.query);
  const result = await db.payments.findMany({ userId: req.user!.id, page, limit });
  res.json({ ...result, items: await withProperty(result.items) });
};

// GET /api/admin/payments - ყველა გადახდა + შემოსავალი
export const allPayments = async (req: Request, res: Response) => {
  const { page, limit } = parseQuery(paginationSchema, req.query);
  const [result, stats] = await Promise.all([db.payments.findMany({ page, limit }), db.payments.stats()]);

  const items = await Promise.all(
    (await withProperty(result.items)).map(async (p) => {
      const user = await db.users.findById(p.userId);
      return { ...p, user: user ? { id: user.id, name: user.name, email: user.email } : null };
    }),
  );
  res.json({ ...result, items, stats });
};
