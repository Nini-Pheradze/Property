import type { User } from '../data/types';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export {};
