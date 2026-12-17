import type { Request, Response } from 'express';
import { db } from '../data';
import { parseQuery } from '../middleware/validate';
import { AppError } from '../utils/AppError';
import { toPublicUser } from '../utils/helpers';
import { paginationSchema } from '../validation/schemas';

// GET /api/admin/stats
export const getStats = async (_req: Request, res: Response) => {
  const [users, accountTypes, properties, favorites, inquiries, pendingAgents] = await Promise.all([
    db.users.count(),
    db.users.countByAccountType(),
    db.properties.stats(),
    db.favorites.count(),
    db.inquiries.count(),
    db.users.findMany({ accountType: 'agent', agentVerified: false, page: 1, limit: 1 }).then((r) => r.total),
  ]);
  res.json({ users, accountTypes, favorites, inquiries, pendingAgents, properties });
};

// GET /api/admin/users?q=&page=&accountType=agent&pending=1
export const listUsers = async (req: Request, res: Response) => {
  const query = parseQuery(paginationSchema, req.query);
  const accountType = ['buyer', 'owner', 'agent'].includes(String(req.query.accountType))
    ? (String(req.query.accountType) as 'buyer' | 'owner' | 'agent')
    : undefined;
  const result = await db.users.findMany({
    ...query,
    accountType,
    agentVerified: req.query.pending === '1' ? false : undefined,
  });
  res.json({ ...result, items: result.items.map(toPublicUser) });
};

// PATCH /api/admin/users/:id  { isBlocked?: boolean, role?: 'user' | 'admin' }
export const updateUser = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (id === req.user!.id) throw new AppError('საკუთარ ანგარიშს ვერ შეცვლი', 400);
  if (!(await db.users.findById(id))) throw new AppError('მომხმარებელი ვერ მოიძებნა', 404);

  const user = await db.users.update(id, req.body);
  res.json({ user: toPublicUser(user) });
};
