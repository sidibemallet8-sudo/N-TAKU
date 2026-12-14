import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../utils/errors.js';

export function createStrictCorsMiddleware(allowedOrigins: readonly string[]) {
  const allowSet = new Set(allowedOrigins);

  return function strictCorsMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const origin = req.header('origin');

    // Non-browser clients (e.g. Railway healthcheck, curl) have no Origin header.
    if (!origin) {
      next();
      return;
    }

    res.setHeader('Vary', 'Origin');

    if (!allowSet.has(origin)) {
      next(
        new ForbiddenError(
          'Origine CORS non autorisée.',
          'CORS_ORIGIN_DENIED'
        )
      );
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Idempotency-Key, X-Request-Id'
    );
    res.setHeader('Access-Control-Max-Age', '600');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}
