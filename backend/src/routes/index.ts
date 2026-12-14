import { Router, type RequestHandler } from 'express';
import type { EconomyController } from '../controllers/economy.controller.js';
import type { GameEventsController } from '../controllers/gameEvents.controller.js';
import type { HealthController } from '../controllers/health.controller.js';
import type { ProfileController } from '../controllers/profile.controller.js';
import type { ProgressionController } from '../controllers/progression.controller.js';
import { createEconomyRouter } from './economy.routes.js';
import { createGameEventsRouter } from './gameEvents.routes.js';
import { createHealthRouter } from './health.routes.js';
import { createProfileRouter } from './profile.routes.js';
import { createProgressionRouter } from './progression.routes.js';

export interface V1RouterDependencies {
  requireAuth: RequestHandler;
  healthController: HealthController;
  profileController: ProfileController;
  progressionController: ProgressionController;
  economyController: EconomyController;
  gameEventsController: GameEventsController;
}

export function createV1Router(deps: V1RouterDependencies): Router {
  const router = Router();

  router.use('/health', createHealthRouter(deps.healthController));
  router.use('/profile', createProfileRouter(deps.profileController, deps.requireAuth));
  router.use('/progression', createProgressionRouter(deps.progressionController, deps.requireAuth));
  router.use('/economy', createEconomyRouter(deps.economyController, deps.requireAuth));
  router.use('/events', createGameEventsRouter(deps.gameEventsController, deps.requireAuth));

  return router;
}
