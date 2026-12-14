import type { NextFunction, Request, Response } from 'express';
import type { ProfileService } from '../services/profile.service.js';
import { buildSuccessResponse } from '../types/api.js';
import { NotImplementedError, UnauthorizedError, ValidationError } from '../utils/errors.js';
import { clientSafeProfileUpdateSchema } from '../validators/profile.validator.js';

export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  getMyProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const result = await this.profileService.getAuthenticatedProfile(req.auth.uid);
      res.status(200).json(buildSuccessResponse(result, req.requestId));
    } catch (error) {
      next(error);
    }
  };

  getProfileById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const requestedUserId = String(req.params.userId ?? '');
      const result = await this.profileService.getAuthenticatedProfile(
        req.auth.uid,
        requestedUserId
      );
      res.status(200).json(buildSuccessResponse(result, req.requestId));
    } catch (error) {
      next(error);
    }
  };

  patchMyProfileGuard = (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      // 1. Explicitly reject any economic, identity, or progression field tampering first (403)
      this.profileService.assertNoProtectedClientFields(req.body);

      // 2. Validate remaining fields strictly
      const parsed = clientSafeProfileUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError('Champs de mise à jour profil invalides.', {
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.') || 'body',
            message: issue.message,
          })),
        });
      }

      // 3. In Phase 3.3, safe cosmetic/position profile updates remain handled by Firestore rules
      throw new NotImplementedError(
        'Les mises à jour cosmétiques du profil restent gérées directement par le client sous firestore.rules en Phase 3.3 ; aucune mutation profil n’est activée côté backend.',
        'PROFILE_WRITE_NOT_ENABLED'
      );
    } catch (error) {
      next(error);
    }
  };
}
