import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

/** ამოწმებს req.body-ს zod სქემით; შეცდომისას აბრუნებს 400-ს ველების მიხედვით */
export const validate =
  (schema: z.ZodType) => (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      return res.status(400).json({
        status: 'fail',
        message: result.error.issues[0]?.message ?? 'არასწორი მონაცემები',
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };

/** query string-ის შემოწმება (Express 5-ში req.query მხოლოდ წასაკითხია, ამიტომ შედეგს ვაბრუნებთ) */
export function parseQuery<T extends z.ZodType>(schema: T, query: unknown): z.infer<T> {
  return schema.parse(query);
}
