import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { Logger } from '../utils/logger.js';

export function createRequestContextMiddleware(logger: Logger) {
  return function requestContextMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const incomingId = req.header('x-request-id');
    const requestId =
      incomingId && /^[a-zA-Z0-9_-]{8,64}$/.test(incomingId)
        ? incomingId
        : crypto.randomUUID();

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startedAt = Date.now();
    res.on('finish', () => {
      logger.info('http_request', {
        requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
        authenticated: Boolean(req.auth?.uid),
      });
    });

    next();
  };
}
