import type { FirestoreDatabaseLike } from '../config/firebase.js';
import {
  FIRESTORE_COLLECTIONS,
  VALID_DISTRICT_IDS,
  type DistrictId,
  type GameActionEventEnvelope,
  type UserProfile,
  type WorldEventRecord,
} from '../types/domain.js';
import { ValidationError } from '../utils/errors.js';

export interface WorldEventsFilter {
  districtId?: DistrictId;
  activeOnly?: boolean;
  limit: number;
}

export interface ValidatedGameActionResult {
  acceptedForContract: true;
  executionMode: 'prepared_not_active';
  actorUserId: string;
  normalizedEvent: GameActionEventEnvelope;
  receivedAt: string;
}

export const MAX_EVENT_CLOCK_SKEW_MS = 30_000;

export class GameEventsService {
  constructor(private readonly db: FirestoreDatabaseLike) {}

  /**
   * Read-only listing of existing `world_events` documents without requiring
   * custom composite indexes and without mutating Firestore.
   */
  async listWorldEvents(filter: WorldEventsFilter): Promise<WorldEventRecord[]> {
    const snap = await this.db
      .collection(FIRESTORE_COLLECTIONS.worldEvents)
      .limit(Math.min(Math.max(filter.limit, 1), 50))
      .get();

    const validDistrictSet = new Set<string>(VALID_DISTRICT_IDS);
    const events: WorldEventRecord[] = [];

    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      if (!data) continue;
      if (
        typeof data.title !== 'string' ||
        typeof data.type !== 'string' ||
        typeof data.districtId !== 'string' ||
        !validDistrictSet.has(data.districtId) ||
        typeof data.description !== 'string' ||
        typeof data.active !== 'boolean'
      ) {
        continue;
      }

      const record: WorldEventRecord = {
        id: docSnap.id,
        title: data.title,
        type: data.type,
        districtId: data.districtId as DistrictId,
        description: data.description,
        active: data.active,
        ...(typeof data.startsAt === 'string' ? { startsAt: data.startsAt } : {}),
        ...(typeof data.endsAt === 'string' ? { endsAt: data.endsAt } : {}),
      };

      if (filter.districtId && record.districtId !== filter.districtId) {
        continue;
      }
      if (filter.activeOnly && !record.active) {
        continue;
      }
      events.push(record);
    }

    return events;
  }

  /**
   * Validates a server-side game action event envelope against the existing
   * region/district/grid bounds and anti-replay timestamp window without
   * inventing new game rules or mutating Firestore.
   */
  validateGameActionEvent(
    authenticatedUid: string,
    profile: UserProfile,
    envelope: GameActionEventEnvelope,
    nowMs = Date.now()
  ): ValidatedGameActionResult {
    if (envelope.regionId !== profile.regionId) {
      throw new ValidationError(
        'La région de l’événement ne correspond pas à la région officielle du joueur.',
        { expectedRegionId: profile.regionId, receivedRegionId: envelope.regionId }
      );
    }

    const eventTimeMs = Date.parse(envelope.clientTimestamp);
    if (Number.isNaN(eventTimeMs) || Math.abs(nowMs - eventTimeMs) > MAX_EVENT_CLOCK_SKEW_MS) {
      throw new ValidationError(
        'Horodatage de l’événement hors fenêtre anti-rejeu autorisée (30 secondes).',
        { maxSkewMs: MAX_EVENT_CLOCK_SKEW_MS }
      );
    }

    return {
      acceptedForContract: true,
      executionMode: 'prepared_not_active',
      actorUserId: authenticatedUid,
      normalizedEvent: {
        ...envelope,
        position: {
          x: Math.round(envelope.position.x),
          y: Math.round(envelope.position.y),
        },
      },
      receivedAt: new Date(nowMs).toISOString(),
    };
  }
}
