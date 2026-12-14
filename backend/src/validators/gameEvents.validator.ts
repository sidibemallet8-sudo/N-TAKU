import { z } from 'zod';
import { GAME_ACTION_EVENT_TYPES } from '../types/domain.js';
import {
  districtIdSchema,
  idSchema,
  idempotencyKeySchema,
  isoTimestampSchema,
  positionSchema,
  regionIdSchema,
} from './common.js';

export const gameActionEventSchema = z
  .object({
    eventType: z.enum(GAME_ACTION_EVENT_TYPES as [string, ...string[]]) as z.ZodType<
      (typeof GAME_ACTION_EVENT_TYPES)[number]
    >,
    regionId: regionIdSchema,
    districtId: districtIdSchema,
    position: positionSchema,
    targetId: idSchema.optional(),
    clientTimestamp: isoTimestampSchema,
    idempotencyKey: idempotencyKeySchema,
  })
  .strict();

export const worldEventsQuerySchema = z
  .object({
    districtId: districtIdSchema.optional(),
    activeOnly: z
      .enum(['true', 'false'])
      .optional()
      .transform((val) => val === 'true'),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();
