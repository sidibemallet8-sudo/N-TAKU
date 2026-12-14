import { Router, type RequestHandler } from 'express';
import type { ProfileController } from '../controllers/profile.controller.js';
import { validateRequest } from '../middleware/validate.js';
import { profileUserIdParamSchema } from '../validators/profile.validator.js';

export function createProfileRouter(
  controller: ProfileController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.get('/me', requireAuth, controller.getMyProfile);
  router.patch('/me', requireAuth, controller.patchMyProfileGuard);
  router.get(
    '/:userId',
    requireAuth,
    validateRequest(profileUserIdParamSchema, 'params'),
    controller.getProfileById
  );

  return router;
}
