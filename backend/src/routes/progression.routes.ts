import { Router, type RequestHandler } from 'express';
import type { ProgressionController } from '../controllers/progression.controller.js';
import { validateRequest } from '../middleware/validate.js';
import { progressionDeltaContractSchema } from '../validators/progression.validator.js';

export function createProgressionRouter(
  controller: ProgressionController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.get('/me', requireAuth, controller.getMyProgression);
  router.post(
    '/validate',
    requireAuth,
    validateRequest(progressionDeltaContractSchema, 'body'),
    controller.validateDeltaContract
  );
  router.post(
    '/apply',
    requireAuth,
    validateRequest(progressionDeltaContractSchema, 'body'),
    controller.applyDelta
  );

  return router;
}
