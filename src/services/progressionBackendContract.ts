/**
 * Architecture contract for future server-side privileged operations
 * (Firebase Admin SDK / Cloud Functions / Node.js Backend).
 *
 * IMPORTANT:
 * - No privileged backend endpoint is active yet in this founding version.
 * - Client-side Firestore Security Rules strictly forbid mutating `rank`, `xp`,
 *   `tacoCoins`, `title`, `clan`, or `world_events` from the browser.
 * - When a dedicated backend with Firebase Admin SDK is deployed, it will verify
 *   Firebase ID tokens (`admin.auth().verifyIdToken`), enforce authoritative game
 *   rules and server-side sliding-window rate limits, and perform atomic Firestore
 *   transactions on these protected fields.
 */

import { CivicRank } from '../game/isometric';

export type ServerEconomicReason =
  | 'quest_reward'
  | 'arena_victory'
  | 'market_purchase'
  | 'civic_grant'
  | 'admin_adjustment';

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

export interface ServerRateLimitPolicy {
  channel: 'public_messages' | 'private_messages' | 'presence_ping';
  minIntervalMs: number;
  maxEventsPerWindow: number;
  windowMs: number;
}

export const RECOMMENDED_SERVER_RATE_LIMITS: Record<
  ServerRateLimitPolicy['channel'],
  ServerRateLimitPolicy
> = {
  public_messages: {
    channel: 'public_messages',
    minIntervalMs: 1500,
    maxEventsPerWindow: 5,
    windowMs: 15000,
  },
  private_messages: {
    channel: 'private_messages',
    minIntervalMs: 800,
    maxEventsPerWindow: 10,
    windowMs: 15000,
  },
  presence_ping: {
    channel: 'presence_ping',
    minIntervalMs: 2000,
    maxEventsPerWindow: 20,
    windowMs: 60000,
  },
};

export interface PrivilegedProgressionGateway {
  /**
   * Future backend implementation will POST a signed Firebase ID token to a
   * server endpoint backed by Firebase Admin SDK.
   */
  applyProgressionDelta(delta: AuthoritativeProgressionDelta): Promise<never>;
}

export const unimplementedProgressionGateway: PrivilegedProgressionGateway = {
  async applyProgressionDelta() {
    throw new Error(
      'Les mutations d’XP, de rang et de Taco Coins nécessitent le backend Firebase Admin SDK (non encore déployé).'
    );
  },
};
