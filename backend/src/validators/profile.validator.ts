import { z } from 'zod';
import { PROTECTED_ECONOMIC_AND_PROGRESSION_FIELDS } from '../types/domain.js';
import {
  avatarConfigSchema,
  civicRankSchema,
  districtIdSchema,
  idSchema,
  isoTimestampSchema,
  positionSchema,
  regionIdSchema,
  TAG_REGEX,
} from './common.js';

/**
 * Mirrors the exact 16-field blueprint enforced by `isValidProfile()` in `firestore.rules`.
 */
export const userProfileSchema = z
  .object({
    userId: idSchema,
    name: z
      .string()
      .max(32)
      .refine((v) => v.trim().length >= 2, 'Le nom doit contenir au moins 2 caractères.'),
    tag: z.string().regex(TAG_REGEX, 'Format de tag #TC-0000 requis.'),
    rank: civicRankSchema,
    xp: z.number().int().min(0),
    tacoCoins: z.number().int().min(0),
    regionId: regionIdSchema,
    currentDistrictId: districtIdSchema,
    status: z
      .string()
      .max(64)
      .refine((v) => v.trim().length >= 1, 'Le statut ne peut pas être vide.'),
    title: z
      .string()
      .max(64)
      .refine((v) => v.trim().length >= 1, 'Le titre ne peut pas être vide.'),
    clan: z
      .string()
      .max(64)
      .refine((v) => v.trim().length >= 1, 'Le clan ne peut pas être vide.'),
    bio: z.string().max(280),
    avatar: avatarConfigSchema,
    position: positionSchema,
    createdAt: isoTimestampSchema,
    updatedAt: isoTimestampSchema,
  })
  .strict();

export const profileUserIdParamSchema = z
  .object({
    userId: idSchema,
  })
  .strict();

export const clientSafeProfileUpdateSchema = z
  .object({
    name: z
      .string()
      .max(32)
      .refine((v) => v.trim().length >= 2, 'Le nom doit contenir au moins 2 caractères.')
      .optional(),
    bio: z.string().max(280).optional(),
    status: z
      .string()
      .max(64)
      .refine((v) => v.trim().length >= 1, 'Le statut ne peut pas être vide.')
      .optional(),
    avatar: avatarConfigSchema.optional(),
    currentDistrictId: districtIdSchema.optional(),
    position: positionSchema.optional(),
  })
  .strict();

export function detectForbiddenClientProfileFields(payload: unknown): string[] {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return [];
  }
  const forbiddenSet = new Set<string>(PROTECTED_ECONOMIC_AND_PROGRESSION_FIELDS);
  return Object.keys(payload as Record<string, unknown>).filter((key) => forbiddenSet.has(key));
}
