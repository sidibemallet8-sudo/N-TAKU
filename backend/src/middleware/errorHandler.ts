import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { ApiErrorResponse } from '../types/api.js';
import { AppError, NotFoundError } from '../utils/errors.js';
import type { Logger } from '../utils/logger.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route introuvable : ${req.method} ${req.path}`, 'ROUTE_NOT_FOUND'));
}

export function createErrorHandler(logger: Logger) {
  return function errorHandler(
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction
  ): void {
    const requestId = req.requestId ?? 'unknown';

    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        logger.error('app_error', {
          requestId,
          code: err.code,
          statusCode: err.statusCode,
          message: err.message,
        });
      }
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
          requestId,
        },
      };
      res.status(err.statusCode).json(body);
      return;
    }

    if (err instanceof ZodError) {
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Données de requête invalides.',
          details: {
            issues: err.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
            })),
          },
          requestId,
        },
      };
      res.status(400).json(body);
      return;
    }

    if (err instanceof SyntaxError && 'body' in err) {
      const body: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'INVALID_JSON',
          message: 'Corps de requête JSON invalide.',
          requestId,
        },
      };
      res.status(400).json(body);
      return;
    }

    logger.error('unhandled_error', {
      requestId,
      errorName: err instanceof Error ? err.name : 'UnknownError',
      errorMessage: err instanceof Error ? err.message : 'Unexpected failure',
    });

    const body: ApiErrorResponse = {
      ok: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Une erreur interne est survenue.',
        requestId,
      },
    };
    res.status(500).json(body);
  };
}
