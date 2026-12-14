import type { NextFunction, Request, Response } from 'express';
import type { GameEventsService, WorldEventsFilter } from '../services/gameEvents.service.js';
import type { ProfileService } from '../services/profile.service.js';
import { buildSuccessResponse } from '../types/api.js';
import type { GameActionEventEnvelope } from '../types/domain.js';
import { UnauthorizedError } from '../utils/errors.js';

export class GameEventsController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly gameEventsService: GameEventsService
  ) {}

  listWorldEvents = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const filter = req.query as unknown as WorldEventsFilter;
      const events = await this.gameEventsService.listWorldEvents(filter);
      res.status(200).json(
        buildSuccessResponse(
          {
            count: events.length,
            events,
          },
          req.requestId
        )
      );
    } catch (error) {
      next(error);
    }
  };

  validateGameAction = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const envelope = req.body as GameActionEventEnvelope;
      const { profile } = await this.profileService.getAuthenticatedProfile(req.auth.uid);
      const result = this.gameEventsService.validateGameActionEvent(
        req.auth.uid,
        profile,
        envelope
      );
      res.status(200).json(buildSuccessResponse(result, req.requestId));
    } catch (error) {
      next(error);
    }
  };
}
