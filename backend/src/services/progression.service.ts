import crypto from 'node:crypto';
import type { FirestoreDatabaseLike } from '../config/firebase.js';
import {
  CIVIC_RANKS,
  FIRESTORE_COLLECTIONS,
  RANK_THRESHOLDS,
  type AuthoritativeProgressionDelta,
  type CivicRank,
  type EconomicLedgerEntry,
  type ProgressionCalculationResult,
  type UserProfile,
} from '../types/domain.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  NotImplementedError,
} from '../utils/errors.js';

export interface ProgressionServiceOptions {
  /**
   * MUST stay `false` during Phase 3.3 so no real progression mutations run in
   * production before full end-to-end audit and authorization.
   */
  mutationsEnabled?: boolean;
}

export interface ProgressionMutationOutcome {
  idempotentReplay: boolean;
  calculation: ProgressionCalculationResult;
  ledgerEntry: EconomicLedgerEntry;
}

const RANK_ORDER_INDEX: Readonly<Record<CivicRank, number>> = {
  E: 0,
  D: 1,
  C: 2,
  B: 3,
  A: 4,
  S: 5,
};

/**
 * Computes the authoritative civic rank from total XP using the official
 * `RANK_THRESHOLDS` table shared with `src/game/isometric.ts`.
 * Monotonic safeguard: never downgrades an already attained higher rank.
 */
export function computeRankFromXp(xp: number, currentRank: CivicRank = 'E'): CivicRank {
  const safeXp = Math.max(0, Math.floor(xp));
  let computedByXp: CivicRank = 'E';

  for (const rank of CIVIC_RANKS) {
    if (safeXp >= RANK_THRESHOLDS[rank].minXp) {
      computedByXp = rank;
    }
  }

  return RANK_ORDER_INDEX[computedByXp] >= RANK_ORDER_INDEX[currentRank]
    ? computedByXp
    : currentRank;
}

export function computeRankProgressPercent(xp: number, rank: CivicRank): number {
  const meta = RANK_THRESHOLDS[rank];
  if (!meta.nextRank) {
    return 100;
  }
  const progress = Math.min(100, Math.max(0, (xp / meta.xpRequired) * 100));
  return Math.round(progress);
}

export class ProgressionService {
  private readonly mutationsEnabled: boolean;

  constructor(
    private readonly db: FirestoreDatabaseLike,
    options: ProgressionServiceOptions = {}
  ) {
    this.mutationsEnabled = options.mutationsEnabled ?? false;
  }

  isMutationsEnabled(): boolean {
    return this.mutationsEnabled;
  }

  getProgressionSnapshot(profile: UserProfile): ProgressionCalculationResult {
    const meta = RANK_THRESHOLDS[profile.rank];
    return {
      previousXp: profile.xp,
      newXp: profile.xp,
      previousRank: profile.rank,
      computedRank: profile.rank,
      rankChanged: false,
      progressPercent: computeRankProgressPercent(profile.xp, profile.rank),
      nextRank: meta.nextRank,
      xpRequiredForNextRank: meta.xpRequired,
    };
  }

  /**
   * Pure deterministic calculation and contract verification (no Firestore write).
   */
  previewProgressionDelta(
    authenticatedUid: string,
    profile: UserProfile,
    delta: AuthoritativeProgressionDelta
  ): ProgressionCalculationResult {
    if (delta.targetUserId !== authenticatedUid || profile.userId !== authenticatedUid) {
      throw new ForbiddenError(
        'Le delta de progression ne correspond pas à l’utilisateur authentifié.',
        'UID_MISMATCH'
      );
    }

    const newXp = profile.xp + delta.xpDelta;
    if (!Number.isSafeInteger(newXp) || newXp < 0) {
      throw new ConflictError('Calcul d’XP résultant invalide.', 'INVALID_XP_RESULT');
    }

    const newCoins = profile.tacoCoins + delta.tacoCoinsDelta;
    if (!Number.isSafeInteger(newCoins) || newCoins < 0) {
      throw new ConflictError(
        'Le solde TacoCoins résultant ne peut pas être négatif.',
        'INSUFFICIENT_TACOCOINS'
      );
    }

    const computedRank = computeRankFromXp(newXp, profile.rank);
    if (delta.newRank !== undefined && delta.newRank !== computedRank) {
      throw new ConflictError(
        'Le rang demandé ne correspond pas au calcul officiel serveur.',
        'INVALID_RANK_OVERRIDE',
        { expectedRank: computedRank, providedRank: delta.newRank }
      );
    }

    const meta = RANK_THRESHOLDS[computedRank];
    return {
      previousXp: profile.xp,
      newXp,
      previousRank: profile.rank,
      computedRank,
      rankChanged: computedRank !== profile.rank,
      progressPercent: computeRankProgressPercent(newXp, computedRank),
      nextRank: meta.nextRank,
      xpRequiredForNextRank: meta.xpRequired,
    };
  }

  /**
   * Prepared atomic Firestore transaction for authoritative progression updates.
   * Disabled by default in Phase 3.3 (`mutationsEnabled = false`) to protect
   * production accounts until explicit post-audit activation.
   */
  async applyProgressionDelta(
    authenticatedUid: string,
    delta: AuthoritativeProgressionDelta
  ): Promise<ProgressionMutationOutcome> {
    if (!this.mutationsEnabled) {
      throw new NotImplementedError(
        'Les mutations de progression serveur sont préparées mais désactivées en Phase 3.3 (aucune modification en production sans audit et autorisation).',
        'PROGRESSION_MUTATIONS_DISABLED'
      );
    }

    if (delta.targetUserId !== authenticatedUid) {
      throw new ForbiddenError(
        'Impossible d’appliquer une progression pour un autre UID.',
        'UID_MISMATCH'
      );
    }

    const profileRef = this.db
      .collection(FIRESTORE_COLLECTIONS.playerProfiles)
      .doc(authenticatedUid);
    const idempotencyDocId = `${authenticatedUid}__${delta.idempotencyKey}`;
    const idempotencyRef = this.db
      .collection(FIRESTORE_COLLECTIONS.idempotencyKeys)
      .doc(idempotencyDocId);

    return this.db.runTransaction(async (tx) => {
      const existingIdempotency = await tx.get(idempotencyRef);
      if (existingIdempotency.exists) {
        const cached = existingIdempotency.data();
        if (cached && cached.calculation && cached.ledgerEntry) {
          return {
            idempotentReplay: true,
            calculation: cached.calculation as ProgressionCalculationResult,
            ledgerEntry: cached.ledgerEntry as EconomicLedgerEntry,
          };
        }
      }

      const profileSnap = await tx.get(profileRef);
      if (!profileSnap.exists) {
        throw new NotFoundError('Profil joueur introuvable.', 'PROFILE_NOT_FOUND');
      }

      const profile = profileSnap.data() as unknown as UserProfile;
      const calculation = this.previewProgressionDelta(authenticatedUid, profile, delta);

      const nowIso = new Date().toISOString();
      const txId = `prog_${crypto.randomUUID()}`;
      const newCoins = profile.tacoCoins + delta.tacoCoinsDelta;

      const ledgerEntry: EconomicLedgerEntry = {
        txId,
        userId: authenticatedUid,
        kind: delta.tacoCoinsDelta < 0 ? 'debit' : 'credit',
        coinsDelta: delta.tacoCoinsDelta,
        xpDelta: delta.xpDelta,
        balanceBefore: profile.tacoCoins,
        balanceAfter: newCoins,
        rankBefore: profile.rank,
        rankAfter: calculation.computedRank,
        reason: delta.reason,
        referenceId: delta.idempotencyKey,
        idempotencyKey: delta.idempotencyKey,
        createdAt: nowIso,
      };

      const ledgerRef = this.db.collection(FIRESTORE_COLLECTIONS.economicLedger).doc(txId);

      tx.update(profileRef, {
        xp: calculation.newXp,
        rank: calculation.computedRank,
        tacoCoins: newCoins,
        ...(delta.newTitle ? { title: delta.newTitle } : {}),
        ...(delta.newClan ? { clan: delta.newClan } : {}),
        updatedAt: nowIso,
      });

      tx.set(ledgerRef, ledgerEntry as unknown as Record<string, unknown>);
      tx.set(idempotencyRef, {
        id: idempotencyDocId,
        userId: authenticatedUid,
        idempotencyKey: delta.idempotencyKey,
        calculation,
        ledgerEntry,
        createdAt: nowIso,
      });

      return {
        idempotentReplay: false,
        calculation,
        ledgerEntry,
      };
    });
  }
}
