import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ValidationError } from '../utils/errors.js';

type ValidationTarget = 'body' | 'params' | 'query';

export function validateRequest(schema: ZodTypeAny, target: ValidationTarget = 'body') {
  return function validateMiddleware(req: Request, _res: Response, next: NextFunction): void {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(
        new ValidationError('Données de requête invalides.', {
          target,
          issues: result.error.issues.map((issue) => ({
            path: issue.path.join('.') || target,
            message: issue.message,
          })),
        })
      );
      return;
    }

    if (target === 'body') {
      req.body = result.data;
    } else if (target === 'params') {
      req.params = result.data as Request['params'];
    } else {
      req.query = result.data as Request['query'];
    }
    next();
  };
}
