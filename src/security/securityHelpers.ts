import { DistrictId } from '../types/world';
import { UserProfile } from '../types/player';
import { clampGridPosition } from '../game/isometric';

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

export const VALID_REGION_IDS: readonly string[] = ['region_neo_taco_prime'] as const;

export const INITIAL_PROFILE_DEFAULTS = {
  rank: 'E' as const,
  xp: 50,
  tacoCoins: 500,
  regionId: 'region_neo_taco_prime',
  currentDistrictId: 'district_admin' as DistrictId,
  title: 'Citoyen Éveillé',
  clan: 'Indépendant',
};

export type MutableProfileFields = Pick<
  UserProfile,
  'name' | 'bio' | 'status' | 'avatar' | 'currentDistrictId' | 'position'
>;

export function sanitizeInitialCitizenName(displayName: string | null | undefined): string {
  const cleaned = (displayName || '').trim().slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'Citoyen Manga';
}

export function pickMutableProfileFields(
  data: Partial<UserProfile> & Record<string, unknown>
): Partial<MutableProfileFields> {
  const allowed: Partial<MutableProfileFields> = {};

  if (typeof data.name === 'string') {
    const trimmed = data.name.trim().slice(0, 32);
    if (trimmed.length >= 2) {
      allowed.name = trimmed;
    }
  }
  if (typeof data.bio === 'string') {
    allowed.bio = data.bio.slice(0, 280);
  }
  if (typeof data.status === 'string') {
    const trimmedStatus = data.status.trim().slice(0, 64);
    if (trimmedStatus.length >= 1) {
      allowed.status = trimmedStatus;
    }
  }
  if (data.avatar) {
    allowed.avatar = data.avatar;
  }
  if (
    typeof data.currentDistrictId === 'string' &&
    VALID_DISTRICT_IDS.includes(data.currentDistrictId as DistrictId)
  ) {
    allowed.currentDistrictId = data.currentDistrictId;
  }
  if (data.position) {
    allowed.position = clampGridPosition(data.position, 0, 13, 0, 13);
  }

  return allowed;
}

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function buildConversationId(uidA: string, uidB: string): string {
  if (!ID_PATTERN.test(uidA) || !ID_PATTERN.test(uidB)) {
    throw new Error('Identifiants de participants invalides.');
  }
  if (uidA === uidB) {
    throw new Error('Impossible de créer une conversation privée avec soi-même.');
  }
  const [first, second] = [uidA, uidB].sort();
  return `${first}__${second}`;
}

// Client-side anti-spam guard (UX & soft protection only).
// Unbypassable rate-limiting requires a dedicated server-side backend with Firebase Admin SDK.
const MIN_INTERVAL_MS = 1500;
const WINDOW_MS = 15_000;
const MAX_MESSAGES_PER_WINDOW = 5;
const DUPLICATE_COOLDOWN_MS = 5000;

interface RateLimitState {
  timestamps: number[];
  lastContent: string;
  lastSentAt: number;
}

const rateLimitByUser = new Map<string, RateLimitState>();

export interface RateLimitCheckResult {
  allowed: boolean;
  reason?: string;
}

export function checkPublicChatRateLimit(
  userId: string,
  content: string,
  now = Date.now()
): RateLimitCheckResult {
  const normalized = content.trim();
  const state = rateLimitByUser.get(userId) || {
    timestamps: [],
    lastContent: '',
    lastSentAt: 0,
  };

  if (state.lastSentAt > 0 && now - state.lastSentAt < MIN_INTERVAL_MS) {
    return {
      allowed: false,
      reason: 'Veuillez patienter un instant avant d’envoyer un autre message.',
    };
  }

  if (
    state.lastContent === normalized &&
    state.lastSentAt > 0 &&
    now - state.lastSentAt < DUPLICATE_COOLDOWN_MS
  ) {
    return {
      allowed: false,
      reason: 'Message identique détecté. Évitez les répétitions rapides.',
    };
  }

  const recentTimestamps = state.timestamps.filter((ts) => now - ts < WINDOW_MS);
  if (recentTimestamps.length >= MAX_MESSAGES_PER_WINDOW) {
    return {
      allowed: false,
      reason: 'Limite anti-spam atteinte (5 messages par 15 secondes).',
    };
  }

  rateLimitByUser.set(userId, {
    timestamps: [...recentTimestamps, now],
    lastContent: normalized,
    lastSentAt: now,
  });

  return { allowed: true };
}

export function resetPublicChatRateLimit(userId?: string) {
  if (userId) {
    rateLimitByUser.delete(userId);
  } else {
    rateLimitByUser.clear();
  }
}
