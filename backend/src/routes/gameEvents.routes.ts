import { Router, type RequestHandler } from 'express';
import type { GameEventsController } from '../controllers/gameEvents.controller.js';
import { validateRequest } from '../middleware/validate.js';
import {
  gameActionEventSchema,
  worldEventsQuerySchema,
} from '../validators/gameEvents.validator.js';

export function createGameEventsRouter(
  controller: GameEventsController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.get(
    '/world',
    requireAuth,
    validateRequest(worldEventsQuerySchema, 'query'),
    controller.listWorldEvents
  );
  router.post(
    '/validate',
    requireAuth,
    validateRequest(gameActionEventSchema, 'body'),
    controller.validateGameAction
  );

  return router;
}
