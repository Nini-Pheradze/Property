import type { NextFunction, Request, Response } from 'express';
import { db, type Role } from '../data';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/helpers';

function getToken(req: Request): string | null {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
}

/** მხოლოდ შესულ მომხმარებელს უშვებს; req.user-ში წერს მომხმარებელს */
export const protect = async (req: Request, _res: Response, next: NextFunction) => {
  const token = getToken(req);
  if (!token) throw new AppError('ჯერ შედი სისტემაში', 401);

  const { id, purpose } = verifyToken(token);
  // 2FA-ს დროებითი ტოკენით სხვა მოთხოვნებზე წვდომა არ შეიძლება
  if (purpose) throw new AppError('ჯერ შეიყვანე 2FA კოდი', 401);
  const user = await db.users.findById(id);
  if (!user) throw new AppError('მომხმარებელი აღარ არსებობს', 401);
  if (user.isBlocked) throw new AppError('შენი ანგარიში დაბლოკილია', 403);

  req.user = user;
  next();
};

/** თუ ტოკენი აქვს - req.user შეივსება, თუ არა - უბრალოდ გაატარებს */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const token = getToken(req);
  if (token) {
    try {
      const { id, purpose } = verifyToken(token);
      const user = purpose ? null : await db.users.findById(id);
      if (user && !user.isBlocked) req.user = user;
    } catch {
      // არასწორი ტოკენი - ვაგრძელებთ როგორც სტუმარი
    }
  }
  next();
};

/** მხოლოდ დადასტურებული ელ-ფოსტით (protect-ის შემდეგ) */
export const requireVerified = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user?.emailVerified) {
    throw new AppError('ჯერ დაადასტურე ელ-ფოსტა - ბმული გამოგიგზავნეთ წერილით', 403);
  }
  next();
};

/** განცხადების დამატება მხოლოდ მესაკუთრეს, აგენტს ან ადმინს შეუძლია */
export const requireSeller = (req: Request, _res: Response, next: NextFunction) => {
  const u = req.user;
  if (!u || (u.role !== 'admin' && u.accountType === 'buyer')) {
    throw new AppError('განცხადების დასამატებლად პროფილში აირჩიე ანგარიშის ტიპი „მესაკუთრე“ ან „აგენტი“', 403);
  }
  next();
};

export const restrictTo =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError('ამის უფლება არ გაქვს', 403);
    }
    next();
  };
