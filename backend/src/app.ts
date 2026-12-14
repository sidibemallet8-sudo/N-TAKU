import express, { type Express } from 'express';
import helmet from 'helmet';
import type { FirebaseAdminClients } from './config/firebase.js';
import { EconomyController } from './controllers/economy.controller.js';
import { GameEventsController } from './controllers/gameEvents.controller.js';
import { HealthController } from './controllers/health.controller.js';
import { ProfileController } from './controllers/profile.controller.js';
import { ProgressionController } from './controllers/progression.controller.js';
import { createFirebaseAuthMiddleware } from './middleware/auth.js';
import { createStrictCorsMiddleware } from './middleware/cors.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createHttpRateLimiter } from './middleware/rateLimit.js';
import { createRequestContextMiddleware } from './middleware/requestContext.js';
import { createV1Router } from './routes/index.js';
import { EconomyService } from './services/economy.service.js';
import { GameEventsService } from './services/gameEvents.service.js';
import { HealthService } from './services/health.service.js';
import { ProfileService } from './services/profile.service.js';
import { ProgressionService } from './services/progression.service.js';
import { createLogger, type Logger } from './utils/logger.js';

export interface CreateAppOptions {
  firebase: FirebaseAdminClients;
  corsOrigins: readonly string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  trustProxy?: number;
  logger?: Logger;
  checkRevokedTokens?: boolean;
  /**
   * Explicitly stays `false` in Phase 3.3 runtime.
   */
  enableProgressionMutations?: boolean;
  enableEconomyMutations?: boolean;
}

export function createApp(options: CreateAppOptions): Express {
  const app = express();
  const logger = options.logger ?? createLogger(false);

  app.disable('x-powered-by');
  if (options.trustProxy && options.trustProxy > 0) {
    app.set('trust proxy', options.trustProxy);
  }

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(createRequestContextMiddleware(logger));
  app.use(createStrictCorsMiddleware(options.corsOrigins));
  app.use(
    createHttpRateLimiter({
      windowMs: options.rateLimitWindowMs,
      maxRequests: options.rateLimitMaxRequests,
    })
  );
  app.use(express.json({ limit: '16kb', strict: true }));

  const healthService = new HealthService(options.firebase);
  const profileService = new ProfileService(options.firebase.db);
  const progressionService = new ProgressionService(options.firebase.db, {
    mutationsEnabled: options.enableProgressionMutations ?? false,
  });
  const economyService = new EconomyService(options.firebase.db, {
    mutationsEnabled: options.enableEconomyMutations ?? false,
  });
  const gameEventsService = new GameEventsService(options.firebase.db);

  const healthController = new HealthController(healthService);
  const profileController = new ProfileController(profileService);
  const progressionController = new ProgressionController(profileService, progressionService);
  const economyController = new EconomyController(profileService, economyService);
  const gameEventsController = new GameEventsController(profileService, gameEventsService);

  const requireAuth = createFirebaseAuthMiddleware(options.firebase.auth, {
    checkRevoked: options.checkRevokedTokens ?? false,
  });

  // Top-level Railway / container health check
  app.get('/health', healthController.getHealth);

  // Versioned API v1
  app.use(
    '/api/v1',
    createV1Router({
      requireAuth,
      healthController,
      profileController,
      progressionController,
      economyController,
      gameEventsController,
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return app;
}
