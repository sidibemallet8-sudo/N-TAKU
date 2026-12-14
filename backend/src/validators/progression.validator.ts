import { z } from 'zod';
import {
  civicRankSchema,
  idSchema,
  idempotencyKeySchema,
  serverEconomicReasonSchema,
} from './common.js';

export const MAX_SINGLE_XP_DELTA = 2_500;
export const MAX_SINGLE_COINS_DELTA = 50_000;

/**
 * Strict validation schema for `AuthoritativeProgressionDelta`
 * (aligned with `src/services/progressionBackendContract.ts`).
 */
export const progressionDeltaContractSchema = z
  .object({
    targetUserId: idSchema,
    xpDelta: z.number().int().min(0).max(MAX_SINGLE_XP_DELTA),
    tacoCoinsDelta: z
      .number()
      .int()
      .min(-MAX_SINGLE_COINS_DELTA)
      .max(MAX_SINGLE_COINS_DELTA),
    newRank: civicRankSchema.optional(),
    newTitle: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .optional(),
    newClan: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .optional(),
    reason: serverEconomicReasonSchema,
    idempotencyKey: idempotencyKeySchema,
  })
  .strict()
  .refine(
    (data) =>
      data.xpDelta > 0 ||
      data.tacoCoinsDelta !== 0 ||
      data.newTitle !== undefined ||
      data.newClan !== undefined,
    'Un delta de progression doit modifier au moins un attribut autorisé.'
  );
