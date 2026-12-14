import { z } from 'zod';
import {
  ACCESSORY_TYPES,
  AURA_TYPES,
  AVATAR_GENDERS,
  CIVIC_RANKS,
  EYE_STYLES,
  HAIR_STYLES,
  OUTFIT_TYPES,
  SERVER_ECONOMIC_REASONS,
  VALID_DISTRICT_IDS,
  VALID_REGION_IDS,
} from '../types/domain.js';

export const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const TAG_REGEX = /^#TC-[0-9]{4}$/;

export const idSchema = z
  .string()
  .trim()
  .min(1, 'Identifiant requis.')
  .max(128, 'Identifiant trop long.')
  .regex(ID_REGEX, 'Format d’identifiant invalide.');

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, 'Clé d’idempotence trop courte (min. 8 caractères).')
  .max(128, 'Clé d’idempotence trop longue.')
  .regex(/^[a-zA-Z0-9_:-]+$/, 'Caractères non autorisés dans la clé d’idempotence.');

export const isoTimestampSchema = z
  .string()
  .min(10, 'Horodatage ISO invalide.')
  .max(40, 'Horodatage ISO trop long.')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Horodatage ISO non parsable.');

export const hexColorSchema = z
  .string()
  .regex(HEX_COLOR_REGEX, 'Couleur hexadécimale #RRGGBB requise.');

export const regionIdSchema = z.enum(VALID_REGION_IDS);
export const districtIdSchema = z.enum(VALID_DISTRICT_IDS as [string, ...string[]]) as z.ZodType<
  (typeof VALID_DISTRICT_IDS)[number]
>;
export const civicRankSchema = z.enum(CIVIC_RANKS as [string, ...string[]]) as z.ZodType<
  (typeof CIVIC_RANKS)[number]
>;
export const serverEconomicReasonSchema = z.enum(
  SERVER_ECONOMIC_REASONS as [string, ...string[]]
) as z.ZodType<(typeof SERVER_ECONOMIC_REASONS)[number]>;

export const positionSchema = z
  .object({
    x: z.number().finite().min(0).max(13),
    y: z.number().finite().min(0).max(13),
  })
  .strict();

export const avatarConfigSchema = z
  .object({
    gender: z.enum(AVATAR_GENDERS),
    skinTone: hexColorSchema,
    hairStyle: z.enum(HAIR_STYLES),
    hairColor: hexColorSchema,
    eyeStyle: z.enum(EYE_STYLES),
    eyeColor: hexColorSchema,
    outfit: z.enum(OUTFIT_TYPES),
    outfitColor: hexColorSchema,
    accessory: z.enum(ACCESSORY_TYPES),
    aura: z.enum(AURA_TYPES),
  })
  .strict();
