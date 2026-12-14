import { DEFAULT_AVATAR, AvatarConfig } from '../types/avatar';
import { UserProfile } from '../types/player';
import { CivicRank, clampGridPosition } from '../game/isometric';
import { VALID_DISTRICT_IDS, VALID_REGION_IDS, INITIAL_PROFILE_DEFAULTS } from './securityHelpers';

export const REQUIRED_PROFILE_KEYS = [
  'userId',
  'name',
  'tag',
  'rank',
  'xp',
  'tacoCoins',
  'regionId',
  'currentDistrictId',
  'status',
  'title',
  'clan',
  'bio',
  'avatar',
  'position',
  'createdAt',
  'updatedAt',
] as const;

export const REQUIRED_AVATAR_KEYS = [
  'gender',
  'skinTone',
  'hairStyle',
  'hairColor',
  'eyeStyle',
  'eyeColor',
  'outfit',
  'outfitColor',
  'accessory',
  'aura',
] as const;

const VALID_RANKS: readonly CivicRank[] = ['E', 'D', 'C', 'B', 'A', 'S'];
const VALID_GENDERS = ['shonen', 'shojo', 'cyber'] as const;
const VALID_HAIR_STYLES = ['spiky', 'shinobi', 'samurai_ponytail', 'cyber_bob', 'twin_tails', 'flowing'] as const;
const VALID_EYE_STYLES = ['sharp_hero', 'calm_orbs', 'cyber_reticle', 'mystic'] as const;
const VALID_OUTFITS = ['street_haori', 'shinobi_tactical', 'academy_uniform', 'cyber_jacket', 'champion_coat'] as const;
const VALID_ACCESSORIES = ['none', 'combat_scars', 'shonen_bandage', 'cyber_visor', 'ninja_mask', 'audio_headset'] as const;
const VALID_AURAS = ['none', 'golden_ki', 'cyber_cyan', 'purple_flame', 'spirit_wind'] as const;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const TAG_RE = /^#TC-[0-9]{4}$/;
const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export interface ProfileAuditResult {
  docId: string;
  compatible: boolean;
  missingKeys: string[];
  extraKeys: string[];
  blockingIssues: string[];
  warnings: string[];
  requiresManualReview: boolean;
}

export interface ProfileMigrationPlan {
  docId: string;
  needsMigration: boolean;
  requiresManualReview: boolean;
  manualReviewReasons: string[];
  changesSummary: string[];
  archivedExtraFields: Record<string, unknown>;
  before: Record<string, unknown>;
  after: UserProfile | null;
  postMigrationAudit: ProfileAuditResult | null;
}

export interface MigrationBackupRecord {
  docId: string;
  rawBefore: Record<string, unknown>;
  archivedExtraFields: Record<string, unknown>;
}

export interface MigrationBackupManifest {
  version: 1;
  projectId: string;
  databaseId: string;
  collection: 'player_profiles';
  createdAt: string;
  documentCount: number;
  records: MigrationBackupRecord[];
}

function isIsoLike(val: unknown): val is string {
  return typeof val === 'string' && val.length >= 10 && val.length <= 40;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * Evaluates a Firestore `player_profiles/{docId}` document against every
 * constraint enforced by `isValidProfile()` in `firestore.rules`.
 */
export function auditProfileDocument(
  docId: string,
  rawData: Record<string, unknown>
): ProfileAuditResult {
  const keys = Object.keys(rawData);
  const requiredSet = new Set<string>(REQUIRED_PROFILE_KEYS);

  const missingKeys = REQUIRED_PROFILE_KEYS.filter((k) => !(k in rawData));
  const extraKeys = keys.filter((k) => !requiredSet.has(k));
  const blockingIssues: string[] = [];
  const warnings: string[] = [];
  let requiresManualReview = false;

  if (!ID_RE.test(docId)) {
    blockingIssues.push(`ID de document invalide (${docId}).`);
    requiresManualReview = true;
  }

  if (missingKeys.length > 0) {
    blockingIssues.push(`Champs obligatoires manquants : ${missingKeys.join(', ')}.`);
  }
  if (extraKeys.length > 0) {
    blockingIssues.push(`Champs non autorisés présents : ${extraKeys.join(', ')}.`);
  }

  if (typeof rawData.userId !== 'string' || rawData.userId !== docId) {
    blockingIssues.push('`userId` absent ou différent de l’identifiant du document.');
  }

  if (
    typeof rawData.name !== 'string' ||
    rawData.name.trim().length < 2 ||
    rawData.name.length > 32
  ) {
    blockingIssues.push('`name` doit être une chaîne de 2 à 32 caractères (hors espaces).');
  } else if (rawData.name !== rawData.name.trim()) {
    warnings.push('`name` contient des espaces en début ou fin de chaîne.');
  }

  if (typeof rawData.tag !== 'string' || !TAG_RE.test(rawData.tag)) {
    blockingIssues.push('`tag` doit respecter le format `#TC-0000` (8 caractères).');
  }

  if (typeof rawData.rank !== 'string' || !VALID_RANKS.includes(rawData.rank as CivicRank)) {
    blockingIssues.push('`rank` invalide (attendu : E, D, C, B, A ou S).');
    requiresManualReview = true;
  }

  if (typeof rawData.xp !== 'number' || !Number.isInteger(rawData.xp) || rawData.xp < 0) {
    blockingIssues.push('`xp` doit être un entier >= 0.');
    if (typeof rawData.xp !== 'number' || !Number.isFinite(rawData.xp) || rawData.xp < 0) {
      requiresManualReview = true;
    }
  }

  if (
    typeof rawData.tacoCoins !== 'number' ||
    !Number.isInteger(rawData.tacoCoins) ||
    rawData.tacoCoins < 0
  ) {
    blockingIssues.push('`tacoCoins` doit être un entier >= 0.');
    if (
      typeof rawData.tacoCoins !== 'number' ||
      !Number.isFinite(rawData.tacoCoins) ||
      rawData.tacoCoins < 0
    ) {
      requiresManualReview = true;
    }
  }

  if (
    typeof rawData.regionId !== 'string' ||
    !VALID_REGION_IDS.includes(rawData.regionId)
  ) {
    blockingIssues.push('`regionId` hors liste autorisée.');
  }

  if (
    typeof rawData.currentDistrictId !== 'string' ||
    !VALID_DISTRICT_IDS.includes(rawData.currentDistrictId as (typeof VALID_DISTRICT_IDS)[number])
  ) {
    blockingIssues.push('`currentDistrictId` hors des 8 quartiers valides.');
  }

  if (
    typeof rawData.status !== 'string' ||
    rawData.status.trim().length < 1 ||
    rawData.status.length > 64
  ) {
    blockingIssues.push('`status` doit contenir entre 1 et 64 caractères.');
  }

  if (
    typeof rawData.title !== 'string' ||
    rawData.title.trim().length < 1 ||
    rawData.title.length > 64
  ) {
    blockingIssues.push('`title` doit contenir entre 1 et 64 caractères.');
  }

  if (
    typeof rawData.clan !== 'string' ||
    rawData.clan.trim().length < 1 ||
    rawData.clan.length > 64
  ) {
    blockingIssues.push('`clan` doit contenir entre 1 et 64 caractères.');
  }

  if (typeof rawData.bio !== 'string' || rawData.bio.length > 280) {
    blockingIssues.push('`bio` doit être une chaîne d’au plus 280 caractères.');
  }

  // Avatar check
  if (!isRecord(rawData.avatar)) {
    blockingIssues.push('`avatar` doit être un objet complet.');
  } else {
    const avatar = rawData.avatar;
    const avatarKeys = Object.keys(avatar);
    const reqAvatarSet = new Set<string>(REQUIRED_AVATAR_KEYS);
    const missingAv = REQUIRED_AVATAR_KEYS.filter((k) => !(k in avatar));
    const extraAv = avatarKeys.filter((k) => !reqAvatarSet.has(k));
    if (missingAv.length > 0) {
      blockingIssues.push(`Champs avatar manquants : ${missingAv.join(', ')}.`);
    }
    if (extraAv.length > 0) {
      blockingIssues.push(`Champs avatar non autorisés : ${extraAv.join(', ')}.`);
    }
    if (!VALID_GENDERS.includes(avatar.gender as (typeof VALID_GENDERS)[number])) {
      blockingIssues.push('`avatar.gender` invalide.');
    }
    if (!VALID_HAIR_STYLES.includes(avatar.hairStyle as (typeof VALID_HAIR_STYLES)[number])) {
      blockingIssues.push('`avatar.hairStyle` invalide.');
    }
    if (!VALID_EYE_STYLES.includes(avatar.eyeStyle as (typeof VALID_EYE_STYLES)[number])) {
      blockingIssues.push('`avatar.eyeStyle` invalide.');
    }
    if (!VALID_OUTFITS.includes(avatar.outfit as (typeof VALID_OUTFITS)[number])) {
      blockingIssues.push('`avatar.outfit` invalide.');
    }
    if (!VALID_ACCESSORIES.includes(avatar.accessory as (typeof VALID_ACCESSORIES)[number])) {
      blockingIssues.push('`avatar.accessory` invalide.');
    }
    if (!VALID_AURAS.includes(avatar.aura as (typeof VALID_AURAS)[number])) {
      blockingIssues.push('`avatar.aura` invalide.');
    }
    for (const colorKey of ['skinTone', 'hairColor', 'eyeColor', 'outfitColor'] as const) {
      const c = avatar[colorKey];
      if (typeof c !== 'string' || !HEX_COLOR_RE.test(c)) {
        blockingIssues.push(`\`avatar.${colorKey}\` doit être une couleur hexadécimale #RRGGBB.`);
      }
    }
  }

  // Position check
  if (!isRecord(rawData.position)) {
    blockingIssues.push('`position` doit être un objet `{ x, y }`.');
  } else {
    const posKeys = Object.keys(rawData.position);
    if (posKeys.length !== 2 || !('x' in rawData.position) || !('y' in rawData.position)) {
      blockingIssues.push('`position` doit contenir exactement les clés `x` et `y`.');
    } else if (
      typeof rawData.position.x !== 'number' ||
      typeof rawData.position.y !== 'number' ||
      !Number.isFinite(rawData.position.x) ||
      !Number.isFinite(rawData.position.y) ||
      rawData.position.x < 0 ||
      rawData.position.x > 13 ||
      rawData.position.y < 0 ||
      rawData.position.y > 13
    ) {
      blockingIssues.push('`position.x` et `position.y` doivent être des nombres dans [0..13].');
    }
  }

  if (!isIsoLike(rawData.createdAt)) {
    blockingIssues.push('`createdAt` doit être une date ISO valide.');
  }
  if (!isIsoLike(rawData.updatedAt)) {
    blockingIssues.push('`updatedAt` doit être une date ISO valide.');
  }

  return {
    docId,
    compatible: blockingIssues.length === 0,
    missingKeys,
    extraKeys,
    blockingIssues,
    warnings,
    requiresManualReview,
  };
}

function deterministicTagFromId(docId: string): string {
  let hash = 0;
  for (let i = 0; i < docId.length; i += 1) {
    hash = (hash * 31 + docId.charCodeAt(i)) % 9000;
  }
  return `#TC-${1000 + Math.abs(hash)}`;
}

function sanitizeAvatar(rawAvatar: unknown): AvatarConfig {
  const src = isRecord(rawAvatar) ? rawAvatar : {};
  return {
    gender: VALID_GENDERS.includes(src.gender as (typeof VALID_GENDERS)[number])
      ? (src.gender as AvatarConfig['gender'])
      : DEFAULT_AVATAR.gender,
    skinTone:
      typeof src.skinTone === 'string' && HEX_COLOR_RE.test(src.skinTone)
        ? src.skinTone
        : DEFAULT_AVATAR.skinTone,
    hairStyle: VALID_HAIR_STYLES.includes(src.hairStyle as (typeof VALID_HAIR_STYLES)[number])
      ? (src.hairStyle as AvatarConfig['hairStyle'])
      : DEFAULT_AVATAR.hairStyle,
    hairColor:
      typeof src.hairColor === 'string' && HEX_COLOR_RE.test(src.hairColor)
        ? src.hairColor
        : DEFAULT_AVATAR.hairColor,
    eyeStyle: VALID_EYE_STYLES.includes(src.eyeStyle as (typeof VALID_EYE_STYLES)[number])
      ? (src.eyeStyle as AvatarConfig['eyeStyle'])
      : DEFAULT_AVATAR.eyeStyle,
    eyeColor:
      typeof src.eyeColor === 'string' && HEX_COLOR_RE.test(src.eyeColor)
        ? src.eyeColor
        : DEFAULT_AVATAR.eyeColor,
    outfit: VALID_OUTFITS.includes(src.outfit as (typeof VALID_OUTFITS)[number])
      ? (src.outfit as AvatarConfig['outfit'])
      : DEFAULT_AVATAR.outfit,
    outfitColor:
      typeof src.outfitColor === 'string' && HEX_COLOR_RE.test(src.outfitColor)
        ? src.outfitColor
        : DEFAULT_AVATAR.outfitColor,
    accessory: VALID_ACCESSORIES.includes(src.accessory as (typeof VALID_ACCESSORIES)[number])
      ? (src.accessory as AvatarConfig['accessory'])
      : DEFAULT_AVATAR.accessory,
    aura: VALID_AURAS.includes(src.aura as (typeof VALID_AURAS)[number])
      ? (src.aura as AvatarConfig['aura'])
      : DEFAULT_AVATAR.aura,
  };
}

/**
 * Produces a non-destructive, zero-economic-advantage migration plan for a legacy
 * `player_profiles/{docId}` document.
 *
 * Strict invariants:
 * - NEVER resets historical `xp`, `rank`, or `tacoCoins`.
 * - NEVER grants extra `xp`, higher `rank`, or extra `tacoCoins`.
 * - Flags `requiresManualReview = true` and refuses automatic migration if `rank`,
 *   `xp`, or `tacoCoins` are missing, negative, or corrupted so no player loses or
 *   gains progress silently.
 * - Archives any stripped unknown fields in `archivedExtraFields` for backup/rollback.
 */
export function buildSafeMigratedProfile(
  docId: string,
  rawData: Record<string, unknown>,
  nowIso = new Date().toISOString()
): ProfileMigrationPlan {
  const initialAudit = auditProfileDocument(docId, rawData);
  const archivedExtraFields: Record<string, unknown> = {};
  for (const extraKey of initialAudit.extraKeys) {
    archivedExtraFields[extraKey] = rawData[extraKey];
  }

  if (initialAudit.compatible) {
    return {
      docId,
      needsMigration: false,
      requiresManualReview: false,
      manualReviewReasons: [],
      changesSummary: [],
      archivedExtraFields: {},
      before: rawData,
      after: rawData as unknown as UserProfile,
      postMigrationAudit: initialAudit,
    };
  }

  const manualReviewReasons: string[] = [];
  if (!ID_RE.test(docId)) {
    manualReviewReasons.push('ID de document non conforme aux règles de sécurité.');
  }
  if (typeof rawData.rank !== 'string' || !VALID_RANKS.includes(rawData.rank as CivicRank)) {
    manualReviewReasons.push('Rang historique manquant ou invalide — validation humaine requise.');
  }
  if (typeof rawData.xp !== 'number' || !Number.isFinite(rawData.xp) || rawData.xp < 0) {
    manualReviewReasons.push('XP historique manquant ou invalide — validation humaine requise.');
  }
  if (
    typeof rawData.tacoCoins !== 'number' ||
    !Number.isFinite(rawData.tacoCoins) ||
    rawData.tacoCoins < 0
  ) {
    manualReviewReasons.push('Solde TacoCoins historique manquant ou invalide — validation humaine requise.');
  }

  if (manualReviewReasons.length > 0) {
    return {
      docId,
      needsMigration: true,
      requiresManualReview: true,
      manualReviewReasons,
      changesSummary: [],
      archivedExtraFields,
      before: rawData,
      after: null,
      postMigrationAudit: null,
    };
  }

  // Economic & progression fields preserved strictly without advantage (floor only if float)
  const preservedRank = rawData.rank as CivicRank;
  const preservedXp = Math.floor(rawData.xp as number);
  const preservedCoins = Math.floor(rawData.tacoCoins as number);

  const changesSummary: string[] = [];
  if (preservedXp !== rawData.xp) {
    changesSummary.push(`xp normalisé en entier inférieur (${rawData.xp} -> ${preservedXp})`);
  }
  if (preservedCoins !== rawData.tacoCoins) {
    changesSummary.push(`tacoCoins normalisé en entier inférieur (${rawData.tacoCoins} -> ${preservedCoins})`);
  }

  const cleanedName =
    typeof rawData.name === 'string' && rawData.name.trim().length >= 2
      ? rawData.name.trim().slice(0, 32)
      : 'Citoyen Manga';
  if (cleanedName !== rawData.name) {
    changesSummary.push(`name normalisé (${String(rawData.name)} -> ${cleanedName})`);
  }

  const safeTag =
    typeof rawData.tag === 'string' && TAG_RE.test(rawData.tag)
      ? rawData.tag
      : deterministicTagFromId(docId);
  if (safeTag !== rawData.tag) {
    changesSummary.push(`tag complété au format officiel (${safeTag})`);
  }

  const safeRegion =
    typeof rawData.regionId === 'string' && VALID_REGION_IDS.includes(rawData.regionId)
      ? rawData.regionId
      : INITIAL_PROFILE_DEFAULTS.regionId;
  if (safeRegion !== rawData.regionId) {
    changesSummary.push(`regionId aligné sur ${safeRegion}`);
  }

  const safeDistrict =
    typeof rawData.currentDistrictId === 'string' &&
    VALID_DISTRICT_IDS.includes(rawData.currentDistrictId as (typeof VALID_DISTRICT_IDS)[number])
      ? rawData.currentDistrictId
      : INITIAL_PROFILE_DEFAULTS.currentDistrictId;
  if (safeDistrict !== rawData.currentDistrictId) {
    changesSummary.push(`currentDistrictId aligné sur ${safeDistrict}`);
  }

  const safeStatus =
    typeof rawData.status === 'string' && rawData.status.trim().length >= 1
      ? rawData.status.trim().slice(0, 64)
      : 'En exploration';
  if (safeStatus !== rawData.status) {
    changesSummary.push('status complété/normalisé');
  }

  const safeTitle =
    typeof rawData.title === 'string' && rawData.title.trim().length >= 1
      ? rawData.title.trim().slice(0, 64)
      : INITIAL_PROFILE_DEFAULTS.title;
  if (safeTitle !== rawData.title) {
    changesSummary.push('title complété/normalisé');
  }

  const safeClan =
    typeof rawData.clan === 'string' && rawData.clan.trim().length >= 1
      ? rawData.clan.trim().slice(0, 64)
      : INITIAL_PROFILE_DEFAULTS.clan;
  if (safeClan !== rawData.clan) {
    changesSummary.push('clan complété/normalisé');
  }

  const safeBio = typeof rawData.bio === 'string' ? rawData.bio.slice(0, 280) : '';
  if (safeBio !== rawData.bio) {
    changesSummary.push('bio complétée/tronquée à 280 caractères');
  }

  const safeAvatar = sanitizeAvatar(rawData.avatar);
  if (JSON.stringify(safeAvatar) !== JSON.stringify(rawData.avatar)) {
    changesSummary.push('avatar complété/sanitisé sur le schéma 10 champs');
  }

  const rawPos = isRecord(rawData.position) ? rawData.position : {};
  const safePosition = clampGridPosition(
    {
      x: typeof rawPos.x === 'number' && Number.isFinite(rawPos.x) ? rawPos.x : 7,
      y: typeof rawPos.y === 'number' && Number.isFinite(rawPos.y) ? rawPos.y : 7,
    },
    0,
    13,
    0,
    13
  );
  if (JSON.stringify(safePosition) !== JSON.stringify(rawData.position)) {
    changesSummary.push(`position bornée dans [0..13] (${safePosition.x}, ${safePosition.y})`);
  }

  const safeCreatedAt = isIsoLike(rawData.createdAt) ? rawData.createdAt : nowIso;
  if (safeCreatedAt !== rawData.createdAt) {
    changesSummary.push('createdAt complété');
  }

  if (initialAudit.extraKeys.length > 0) {
    changesSummary.push(
      `champs non autorisés archivés hors document : ${initialAudit.extraKeys.join(', ')}`
    );
  }

  const migrated: UserProfile = {
    userId: docId,
    name: cleanedName,
    tag: safeTag,
    rank: preservedRank,
    xp: preservedXp,
    tacoCoins: preservedCoins,
    regionId: safeRegion,
    currentDistrictId: safeDistrict,
    status: safeStatus,
    title: safeTitle,
    clan: safeClan,
    bio: safeBio,
    avatar: safeAvatar,
    position: safePosition,
    createdAt: safeCreatedAt,
    updatedAt: nowIso,
  };

  const postMigrationAudit = auditProfileDocument(
    docId,
    migrated as unknown as Record<string, unknown>
  );

  return {
    docId,
    needsMigration: true,
    requiresManualReview: !postMigrationAudit.compatible,
    manualReviewReasons: postMigrationAudit.compatible ? [] : postMigrationAudit.blockingIssues,
    changesSummary,
    archivedExtraFields,
    before: rawData,
    after: postMigrationAudit.compatible ? migrated : null,
    postMigrationAudit,
  };
}

export function createBackupManifest(
  projectId: string,
  databaseId: string,
  plans: ProfileMigrationPlan[],
  nowIso = new Date().toISOString()
): MigrationBackupManifest {
  const records: MigrationBackupRecord[] = plans
    .filter((p) => p.needsMigration)
    .map((p) => ({
      docId: p.docId,
      rawBefore: p.before,
      archivedExtraFields: p.archivedExtraFields,
    }));

  return {
    version: 1,
    projectId,
    databaseId,
    collection: 'player_profiles',
    createdAt: nowIso,
    documentCount: records.length,
    records,
  };
}
