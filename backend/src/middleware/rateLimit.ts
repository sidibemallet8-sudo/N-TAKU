import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';
import type { ApiErrorResponse } from '../types/api.js';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
}

export function createHttpRateLimiter(options: RateLimiterOptions) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.maxRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req: Request) => req.path === '/health',
    handler: (req: Request, res: Response) => {
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Trop de requêtes effectuées. Veuillez réessayer ultérieurement.',
          requestId: req.requestId ?? 'unknown',
        },
      };
      res.status(429).json(body);
    },
  });
}
