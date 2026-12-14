import type { NextFunction, Request, Response } from 'express';
import type { ProfileService } from '../services/profile.service.js';
import type { ProgressionService } from '../services/progression.service.js';
import { buildSuccessResponse } from '../types/api.js';
import type { AuthoritativeProgressionDelta } from '../types/domain.js';
import { UnauthorizedError } from '../utils/errors.js';

export class ProgressionController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly progressionService: ProgressionService
  ) {}

  getMyProgression = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const { profile } = await this.profileService.getAuthenticatedProfile(req.auth.uid);
      const snapshot = this.progressionService.getProgressionSnapshot(profile);
      res.status(200).json(
        buildSuccessResponse(
          {
            userId: profile.userId,
            mutationsEnabled: this.progressionService.isMutationsEnabled(),
            progression: snapshot,
          },
          req.requestId
        )
      );
    } catch (error) {
      next(error);
    }
  };

  validateDeltaContract = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const delta = req.body as AuthoritativeProgressionDelta;
      const { profile } = await this.profileService.getAuthenticatedProfile(req.auth.uid);
      const preview = this.progressionService.previewProgressionDelta(
        req.auth.uid,
        profile,
        delta
      );

      res.status(200).json(
        buildSuccessResponse(
          {
            valid: true,
            mode: 'dry_run_only',
            mutationsEnabled: this.progressionService.isMutationsEnabled(),
            preview,
          },
          req.requestId
        )
      );
    } catch (error) {
      next(error);
    }
  };

  applyDelta = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const delta = req.body as AuthoritativeProgressionDelta;
      const outcome = await this.progressionService.applyProgressionDelta(req.auth.uid, delta);
      res.status(200).json(buildSuccessResponse(outcome, req.requestId));
    } catch (error) {
      next(error);
    }
  };
}
