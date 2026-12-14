import http from 'node:http';
import { createApp } from './app.js';
import { loadBackendEnv, loadConfig } from './config/env.js';
import { initializeFirebaseAdmin } from './config/firebase.js';
import { createLogger } from './utils/logger.js';

function startServer(): void {
  const logger = createLogger(false);

  try {
    loadBackendEnv();
    const config = loadConfig(process.env);
    const firebase = initializeFirebaseAdmin(config);

    const app = createApp({
      firebase,
      corsOrigins: config.corsOrigins,
      rateLimitWindowMs: config.rateLimitWindowMs,
      rateLimitMaxRequests: config.rateLimitMaxRequests,
      trustProxy: config.trustProxy,
      logger,
      // Phase 3.3 hard safety lock: no live progression or economy mutations
      enableProgressionMutations: false,
      enableEconomyMutations: false,
    });

    const server = http.createServer(app);
    server.listen(config.port, '0.0.0.0', () => {
      logger.info('server_started', {
        port: config.port,
        nodeEnv: config.nodeEnv,
        projectId: config.firebaseProjectId,
        databaseId: config.firestoreDatabaseId,
        preferRestConfigured: firebase.preferRestConfigured,
        corsOriginsCount: config.corsOrigins.length,
      });
    });

    const shutdown = (signal: string) => {
      logger.info('server_shutting_down', { signal });
      server.close(() => {
        logger.info('server_stopped', { signal });
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('server_startup_failed', {
      errorName: error instanceof Error ? error.name : 'StartupError',
      errorMessage: error instanceof Error ? error.message : 'Unable to start server',
    });
    process.exit(1);
  }
}

startServer();
