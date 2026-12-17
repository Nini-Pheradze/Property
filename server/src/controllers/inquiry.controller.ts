import type { Request, Response } from 'express';
import { db, type Inquiry } from '../data';
import { sendInquiryEmail, sendSafely } from '../services/email';
import { AppError } from '../utils/AppError';

/** მოთხოვნას ამატებს განცხადების მოკლე ინფორმაციას (სათაური, ფოტო) */
async function withProperty(items: Inquiry[]) {
  const ids = [...new Set(items.map((i) => i.propertyId))];
  const props = await Promise.all(ids.map((id) => db.properties.findById(id)));
  const map = new Map(props.filter(Boolean).map((p) => [p!.id, p!]));
  return items.map((i) => {
    const p = map.get(i.propertyId);
    return { ...i, property: p ? { id: p.id, title: p.title, image: p.images[0] ?? null, city: p.city } : null };
  });
}

// POST /api/properties/:id/inquiries  { name, email, phone, message }
export const createInquiry = async (req: Request, res: Response) => {
  const property = await db.properties.findById(String(req.params.id));
  if (!property) throw new AppError('განცხადება ვერ მოიძებნა', 404);
  if (req.user?.id === property.ownerId) throw new AppError('საკუთარ განცხადებაზე შეტყობინებას ვერ გაგზავნი', 400);

  const inquiry = await db.inquiries.create({
    ...req.body,
    propertyId: property.id,
    recipientId: property.ownerId,
    senderId: req.user?.id ?? null,
  });

  const owner = await db.users.findById(property.ownerId);
  if (owner) {
    await sendSafely(() => sendInquiryEmail(owner.email, owner.name, property.title, req.body));
  }

  res.status(201).json({ message: 'შეტყობინება გაიგზავნა - მალე დაგიკავშირდებიან', inquiry });
};

// GET /api/inquiries/received?status=new&page=1  (მესაკუთრე/აგენტი)
export const receivedInquiries = async (req: Request, res: Response) => {
  const status = ['new', 'read', 'closed'].includes(String(req.query.status))
    ? (String(req.query.status) as Inquiry['status'])
    : undefined;
  const result = await db.inquiries.findMany({
    recipientId: req.user!.id,
    status,
    page: Math.max(1, Number(req.query.page) || 1),
    limit: 20,
  });
  res.json({ ...result, items: await withProperty(result.items) });
};

// GET /api/inquiries/sent  (ჩემი გაგზავნილი)
export const sentInquiries = async (req: Request, res: Response) => {
  const result = await db.inquiries.findMany({
    senderId: req.user!.id,
    page: Math.max(1, Number(req.query.page) || 1),
    limit: 20,
  });
  res.json({ ...result, items: await withProperty(result.items) });
};

// PATCH /api/inquiries/:id  { status }
export const updateInquiry = async (req: Request, res: Response) => {
  const inquiry = await db.inquiries.findById(String(req.params.id));
  if (!inquiry) throw new AppError('შეტყობინება ვერ მოიძებნა', 404);
  if (inquiry.recipientId !== req.user!.id && req.user!.role !== 'admin') {
    throw new AppError('ეს შეტყობინება შენი არ არის', 403);
  }
  res.json({ inquiry: await db.inquiries.update(inquiry.id, { status: req.body.status }) });
};
