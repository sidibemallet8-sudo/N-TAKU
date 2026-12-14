import { Router, type RequestHandler } from 'express';
import type { EconomyController } from '../controllers/economy.controller.js';
import { validateRequest } from '../middleware/validate.js';
import { economyTransactionContractSchema } from '../validators/economy.validator.js';

export function createEconomyRouter(
  controller: EconomyController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.get('/me', requireAuth, controller.getMyEconomy);
  router.post(
    '/validate',
    requireAuth,
    validateRequest(economyTransactionContractSchema, 'body'),
    controller.validateTransaction
  );
  router.post(
    '/transactions',
    requireAuth,
    validateRequest(economyTransactionContractSchema, 'body'),
    controller.executeTransaction
  );

  return router;
}
