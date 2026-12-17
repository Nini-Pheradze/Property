import type { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({ status: 'fail', message: `მისამართი ვერ მოიძებნა: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ status: 'fail', message: err.message });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ status: 'fail', message: err.issues[0]?.message ?? 'არასწორი პარამეტრები' });
  }
  if (err instanceof TokenExpiredError) {
    return res.status(401).json({ status: 'fail', message: 'სესიას ვადა გაუვიდა, შედი თავიდან' });
  }
  if (err instanceof JsonWebTokenError) {
    return res.status(401).json({ status: 'fail', message: 'არასწორი ტოკენი, შედი თავიდან' });
  }
  if (err instanceof MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'ფოტო მაქსიმუმ 5MB უნდა იყოს'
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'მაქსიმუმ 15 ფოტო'
          : err.message;
    return res.status(400).json({ status: 'fail', message });
  }
  // Stripe-ის შეცდომები (არასწორი გასაღები, ვალუტა და ა.შ.)
  const errType = (err as unknown as { type?: unknown }).type;
  if (typeof errType === 'string' && errType.startsWith('Stripe')) {
    console.error('Stripe:', err.message);
    return res.status(502).json({ status: 'error', message: `გადახდის სისტემის შეცდომა: ${err.message}` });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ status: 'fail', message: 'არასწორი JSON' });
  }

  console.error(err);
  res.status(500).json({ status: 'error', message: 'სერვერის შეცდომა' });
};
