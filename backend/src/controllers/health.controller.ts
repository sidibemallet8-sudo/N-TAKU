import type { NextFunction, Request, Response } from 'express';
import type { HealthService } from '../services/health.service.js';
import { buildSuccessResponse } from '../types/api.js';

export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  getHealth = (req: Request, res: Response): void => {
    const status = this.healthService.getRuntimeHealth();
    res.status(200).json(buildSuccessResponse(status, req.requestId));
  };

  getFirebaseHealth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const firebaseHealth = await this.healthService.checkFirebaseHealth(
        req.header('authorization')
      );
      const httpStatus = firebaseHealth.status === 'ok' ? 200 : 503;
      res.status(httpStatus).json(buildSuccessResponse(firebaseHealth, req.requestId));
    } catch (error) {
      next(error);
    }
  };
}
