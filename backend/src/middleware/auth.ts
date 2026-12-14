import type { NextFunction, Request, Response } from 'express';
import type { FirebaseAuthVerifier } from '../config/firebase.js';
import { UnauthorizedError } from '../utils/errors.js';

const BEARER_HEADER_REGEX = /^Bearer\s+(\S+)$/i;

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) {
    return null;
  }
  const match = BEARER_HEADER_REGEX.exec(authorizationHeader.trim());
  if (!match || !match[1]) {
    return null;
  }
  return match[1];
}

export function createFirebaseAuthMiddleware(
  authVerifier: FirebaseAuthVerifier,
  options: { checkRevoked?: boolean } = {}
) {
  const checkRevoked = options.checkRevoked ?? false;

  return async function requireFirebaseAuth(
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> {
    const token = extractBearerToken(req.header('authorization'));
    if (!token) {
      next(
        new UnauthorizedError(
          'En-tête Authorization Bearer manquant ou malformé.',
          'MISSING_AUTH_TOKEN'
        )
      );
      return;
    }

    try {
      const decoded = await authVerifier.verifyIdToken(token, checkRevoked);
      if (!decoded.uid || typeof decoded.uid !== 'string') {
        next(new UnauthorizedError('Jeton Firebase sans identifiant UID valide.', 'INVALID_AUTH_TOKEN'));
        return;
      }

      const customClaims: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(decoded)) {
        if (
          ![
            'aud',
            'auth_time',
            'email',
            'email_verified',
            'exp',
            'firebase',
            'iat',
            'iss',
            'name',
            'picture',
            'sub',
            'uid',
            'user_id',
          ].includes(key)
        ) {
          customClaims[key] = value;
        }
      }

      req.auth = {
        uid: decoded.uid,
        emailVerified: Boolean(decoded.email_verified),
        authTime: typeof decoded.auth_time === 'number' ? decoded.auth_time : undefined,
        isAdmin: decoded.admin === true,
        claims: customClaims,
      };
      next();
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';

      if (errorCode === 'auth/id-token-expired') {
        next(new UnauthorizedError('Le jeton Firebase a expiré.', 'AUTH_TOKEN_EXPIRED'));
        return;
      }
      if (errorCode === 'auth/id-token-revoked') {
        next(new UnauthorizedError('Le jeton Firebase a été révoqué.', 'AUTH_TOKEN_REVOKED'));
        return;
      }

      next(new UnauthorizedError('Jeton Firebase invalide.', 'INVALID_AUTH_TOKEN'));
    }
  };
}
