import type { NextFunction, Request, Response } from 'express';
import type { EconomyService } from '../services/economy.service.js';
import type { ProfileService } from '../services/profile.service.js';
import { buildSuccessResponse } from '../types/api.js';
import type { EconomyTransactionContract } from '../types/domain.js';
import { UnauthorizedError } from '../utils/errors.js';

export class EconomyController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly economyService: EconomyService
  ) {}

  getMyEconomy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const { profile } = await this.profileService.getAuthenticatedProfile(req.auth.uid);
      const summary = this.economyService.getBalanceSummary(profile);
      res.status(200).json(buildSuccessResponse(summary, req.requestId));
    } catch (error) {
      next(error);
    }
  };

  validateTransaction = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const contract = req.body as EconomyTransactionContract;
      const { profile } = await this.profileService.getAuthenticatedProfile(req.auth.uid);
      const dryRun = this.economyService.validateTransactionContract(
        req.auth.uid,
        profile,
        contract
      );
      res.status(200).json(buildSuccessResponse(dryRun, req.requestId));
    } catch (error) {
      next(error);
    }
  };

  executeTransaction = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.auth?.uid) {
        throw new UnauthorizedError();
      }
      const contract = req.body as EconomyTransactionContract;
      const outcome = await this.economyService.executeAtomicTransaction(
        req.auth.uid,
        contract
      );
      res.status(200).json(buildSuccessResponse(outcome, req.requestId));
    } catch (error) {
      next(error);
    }
  };
}
