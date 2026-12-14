/**
 * Authoritative World Taco (N-TAKU) domain types.
 * Strictly aligned with `firestore.rules`, `firebase-blueprint.json`,
 * `src/security/securityHelpers.ts`, `src/game/isometric.ts`, and
 * `src/services/progressionBackendContract.ts`.
 */

export type CivicRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export const CIVIC_RANKS: readonly CivicRank[] = ['E', 'D', 'C', 'B', 'A', 'S'] as const;

export const RANK_THRESHOLDS: Readonly<
  Record<CivicRank, { minXp: number; xpRequired: number; nextRank: CivicRank | null; title: string }>
> = {
  E: { minXp: 0, xpRequired: 200, nextRank: 'D', title: 'Citoyen Éveillé' },
  D: { minXp: 200, xpRequired: 500, nextRank: 'C', title: 'Aventurier Novice' },
  C: { minXp: 500, xpRequired: 1200, nextRank: 'B', title: 'Gardien de Quartier' },
  B: { minXp: 1200, xpRequired: 2500, nextRank: 'A', title: 'Vanguard Urbain' },
  A: { minXp: 2500, xpRequired: 5000, nextRank: 'S', title: 'Maître Émérite' },
  S: { minXp: 5000, xpRequired: 10000, nextRank: null, title: 'Légende de Taco Prime' },
};

export type DistrictId =
  | 'district_admin'
  | 'district_politics'
  | 'district_commerce'
  | 'district_missions'
  | 'district_residential'
  | 'district_combat'
  | 'district_events'
  | 'district_security';

export const VALID_DISTRICT_IDS: readonly DistrictId[] = [
  'district_admin',
  'district_politics',
  'district_commerce',
  'district_missions',
  'district_residential',
  'district_combat',
  'district_events',
  'district_security',
] as const;

export const VALID_REGION_IDS = ['region_neo_taco_prime'] as const;
export type RegionId = (typeof VALID_REGION_IDS)[number];

export const AVATAR_GENDERS = ['shonen', 'shojo', 'cyber'] as const;
export const HAIR_STYLES = [
  'spiky',
  'shinobi',
  'samurai_ponytail',
  'cyber_bob',
  'twin_tails',
  'flowing',
] as const;
export const EYE_STYLES = ['sharp_hero', 'calm_orbs', 'cyber_reticle', 'mystic'] as const;
export const OUTFIT_TYPES = [
  'street_haori',
  'shinobi_tactical',
  'academy_uniform',
  'cyber_jacket',
  'champion_coat',
] as const;
export const ACCESSORY_TYPES = [
  'none',
  'combat_scars',
  'shonen_bandage',
  'cyber_visor',
  'ninja_mask',
  'audio_headset',
] as const;
export const AURA_TYPES = [
  'none',
  'golden_ki',
  'cyber_cyan',
  'purple_flame',
  'spirit_wind',
] as const;

export interface Point2D {
  x: number;
  y: number;
}

export interface AvatarConfig {
  gender: (typeof AVATAR_GENDERS)[number];
  skinTone: string;
  hairStyle: (typeof HAIR_STYLES)[number];
  hairColor: string;
  eyeStyle: (typeof EYE_STYLES)[number];
  eyeColor: string;
  outfit: (typeof OUTFIT_TYPES)[number];
  outfitColor: string;
  accessory: (typeof ACCESSORY_TYPES)[number];
  aura: (typeof AURA_TYPES)[number];
}

export interface UserProfile {
  userId: string;
  name: string;
  tag: string;
  rank: CivicRank;
  xp: number;
  tacoCoins: number;
  regionId: RegionId;
  currentDistrictId: DistrictId;
  status: string;
  title: string;
  clan: string;
  bio: string;
  avatar: AvatarConfig;
  position: Point2D;
  createdAt: string;
  updatedAt: string;
}

export const PROTECTED_ECONOMIC_AND_PROGRESSION_FIELDS = [
  'rank',
  'xp',
  'tacoCoins',
  'title',
  'clan',
  'regionId',
  'userId',
  'tag',
  'createdAt',
] as const;

export type ServerEconomicReason =
  | 'quest_reward'
  | 'arena_victory'
  | 'market_purchase'
  | 'civic_grant'
  | 'admin_adjustment';

export const SERVER_ECONOMIC_REASONS: readonly ServerEconomicReason[] = [
  'quest_reward',
  'arena_victory',
  'market_purchase',
  'civic_grant',
  'admin_adjustment',
] as const;

export interface AuthoritativeProgressionDelta {
  targetUserId: string;
  xpDelta: number;
  tacoCoinsDelta: number;
  newRank?: CivicRank;
  newTitle?: string;
  newClan?: string;
  reason: ServerEconomicReason;
  idempotencyKey: string;
}

export interface ProgressionCalculationResult {
  previousXp: number;
  newXp: number;
  previousRank: CivicRank;
  computedRank: CivicRank;
  rankChanged: boolean;
  progressPercent: number;
  nextRank: CivicRank | null;
  xpRequiredForNextRank: number;
}

export type EconomyTransactionKind = 'credit' | 'debit';

export interface EconomyTransactionContract {
  targetUserId: string;
  kind: EconomyTransactionKind;
  amount: number;
  reason: ServerEconomicReason;
  referenceId: string;
  idempotencyKey: string;
}

export interface EconomicLedgerEntry {
  txId: string;
  userId: string;
  kind: EconomyTransactionKind;
  coinsDelta: number;
  xpDelta: number;
  balanceBefore: number;
  balanceAfter: number;
  rankBefore: CivicRank;
  rankAfter: CivicRank;
  reason: ServerEconomicReason;
  referenceId: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface WorldEventRecord {
  id: string;
  title: string;
  type: string;
  districtId: DistrictId;
  description: string;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
}

export type GameActionEventType =
  | 'district_visit'
  | 'building_interaction'
  | 'quest_action'
  | 'arena_action'
  | 'market_action';

export const GAME_ACTION_EVENT_TYPES: readonly GameActionEventType[] = [
  'district_visit',
  'building_interaction',
  'quest_action',
  'arena_action',
  'market_action',
] as const;

export interface GameActionEventEnvelope {
  eventType: GameActionEventType;
  regionId: RegionId;
  districtId: DistrictId;
  position: Point2D;
  targetId?: string;
  clientTimestamp: string;
  idempotencyKey: string;
}

export const FIRESTORE_COLLECTIONS = {
  playerProfiles: 'player_profiles',
  playerPresence: 'player_presence',
  publicMessages: 'public_messages',
  privateConversations: 'private_conversations',
  worldEvents: 'world_events',
  testCollection: 'test',
  // Future server-only collections (prepared in contracts, not written in Phase 3.3)
  economicLedger: 'economic_ledger',
  idempotencyKeys: 'idempotency_keys',
} as const;
