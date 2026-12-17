import type { Request, Response } from 'express';
import { db } from '../data';
import { serializeProperty } from '../services/property.service';
import { AppError } from '../utils/AppError';
import { toPublicUser } from '../utils/helpers';

// GET /api/dashboard - პანელის სტატისტიკა (როლის მიხედვით)
export const getDashboard = async (req: Request, res: Response) => {
  const me = req.user!;

  const [favoriteIds, sent] = await Promise.all([
    db.favorites.listPropertyIds(me.id),
    db.inquiries.findMany({ senderId: me.id, page: 1, limit: 1 }).then((r) => r.total),
  ]);

  // მყიდველს მხოლოდ საკუთარი აქტივობა აქვს
  if (me.accountType === 'buyer' && me.role !== 'admin') {
    return res.json({ accountType: me.accountType, favorites: favoriteIds.length, sentInquiries: sent });
  }

  // მესაკუთრე / აგენტი: განცხადებების სტატისტიკა
  const mine = await db.properties.findMany({ ownerId: me.id, sort: 'newest', page: 1, limit: 1000 });
  const ids = mine.items.map((p) => p.id);
  const [savedByOthers, inquiriesTotal, inquiriesNew] = await Promise.all([
    db.favorites.countForProperties(ids),
    db.inquiries.count({ recipientId: me.id }),
    db.inquiries.count({ recipientId: me.id, status: 'new' }),
  ]);

  const top = [...mine.items].sort((a, b) => b.views - a.views).slice(0, 5);

  res.json({
    accountType: me.accountType,
    favorites: favoriteIds.length,
    sentInquiries: sent,
    listings: mine.total,
    pendingPayment: mine.items.filter((p) => p.listingStatus === 'pending_payment').length,
    activeVip: mine.items.filter((p) => p.vipLevel !== 'none').length,
    totalViews: mine.items.reduce((sum, p) => sum + p.views, 0),
    savedByOthers,
    inquiriesTotal,
    inquiriesNew,
    topListings: top.map((p) => serializeProperty(p)),
  });
};

// GET /api/agents - დადასტურებული აგენტები (საჯარო)
export const listAgents = async (req: Request, res: Response) => {
  const result = await db.users.findMany({
    accountType: 'agent',
    agentVerified: true,
    q: req.query.q ? String(req.query.q) : undefined,
    page: Math.max(1, Number(req.query.page) || 1),
    limit: 24,
  });

  const items = await Promise.all(
    result.items.map(async (u) => {
      const listings = await db.properties.findMany({ ownerId: u.id, listingStatus: 'active', sort: 'newest', page: 1, limit: 1 });
      const { email: _e, ...publicInfo } = toPublicUser(u);
      return { ...publicInfo, listings: listings.total };
    }),
  );
  res.json({ ...result, items });
};

// GET /api/agents/:id - აგენტის საჯარო პროფილი + განცხადებები
export const getAgent = async (req: Request, res: Response) => {
  const user = await db.users.findById(String(req.params.id));
  if (!user || user.accountType !== 'agent' || user.isBlocked) throw new AppError('აგენტი ვერ მოიძებნა', 404);

  const listings = await db.properties.findMany({
    ownerId: user.id,
    listingStatus: 'active',
    sort: 'newest',
    page: 1,
    limit: 50,
  });
  const { email: _e, ...publicInfo } = toPublicUser(user);
  res.json({ agent: publicInfo, listings: listings.items.map((p) => serializeProperty(p)) });
};
