import crypto from 'node:crypto';
import type { FirestoreDatabaseLike } from '../config/firebase.js';
import {
  FIRESTORE_COLLECTIONS,
  type EconomicLedgerEntry,
  type EconomyTransactionContract,
  type UserProfile,
} from '../types/domain.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  NotImplementedError,
} from '../utils/errors.js';

export interface EconomyServiceOptions {
  /**
   * MUST stay `false` during Phase 3.3 so no real account is credited or
   * debited before full audit and explicit production activation.
   */
  mutationsEnabled?: boolean;
}

export interface EconomyDryRunResult {
  valid: true;
  mode: 'dry_run_only';
  balanceBefore: number;
  coinsDelta: number;
  balanceAfter: number;
  ledgerPreview: EconomicLedgerEntry;
}

export interface EconomyTransactionOutcome {
  idempotentReplay: boolean;
  balanceBefore: number;
  balanceAfter: number;
  ledgerEntry: EconomicLedgerEntry;
}

export class EconomyService {
  private readonly mutationsEnabled: boolean;

  constructor(
    private readonly db: FirestoreDatabaseLike,
    options: EconomyServiceOptions = {}
  ) {
    this.mutationsEnabled = options.mutationsEnabled ?? false;
  }

  isMutationsEnabled(): boolean {
    return this.mutationsEnabled;
  }

  getBalanceSummary(profile: UserProfile) {
    return {
      userId: profile.userId,
      tacoCoins: profile.tacoCoins,
      currency: 'TC',
      clientDirectMutationAllowed: false,
      serverMutationsEnabled: this.mutationsEnabled,
    };
  }

  /**
   * Validates an economy transaction contract against the player's official
   * Firestore balance without performing any write.
   */
  validateTransactionContract(
    authenticatedUid: string,
    profile: UserProfile,
    contract: EconomyTransactionContract
  ): EconomyDryRunResult {
    if (contract.targetUserId !== authenticatedUid || profile.userId !== authenticatedUid) {
      throw new ForbiddenError(
        'Le contrat de transaction ne correspond pas à l’utilisateur authentifié.',
        'UID_MISMATCH'
      );
    }

    const coinsDelta = contract.kind === 'credit' ? contract.amount : -contract.amount;
    const balanceBefore = profile.tacoCoins;
    const balanceAfter = balanceBefore + coinsDelta;

    if (!Number.isSafeInteger(balanceAfter) || balanceAfter < 0) {
      throw new ConflictError(
        'Solde TacoCoins insuffisant pour ce débit.',
        'INSUFFICIENT_TACOCOINS',
        {
          currentBalance: balanceBefore,
          requestedDebit: contract.amount,
        }
      );
    }

    const ledgerPreview: EconomicLedgerEntry = {
      txId: `preview_${contract.idempotencyKey}`,
      userId: authenticatedUid,
      kind: contract.kind,
      coinsDelta,
      xpDelta: 0,
      balanceBefore,
      balanceAfter,
      rankBefore: profile.rank,
      rankAfter: profile.rank,
      reason: contract.reason,
      referenceId: contract.referenceId,
      idempotencyKey: contract.idempotencyKey,
      createdAt: new Date().toISOString(),
    };

    return {
      valid: true,
      mode: 'dry_run_only',
      balanceBefore,
      coinsDelta,
      balanceAfter,
      ledgerPreview,
    };
  }

  /**
   * Prepared atomic Firestore transaction for TacoCoins credits/debits with
   * idempotency and immutable `economic_ledger` recording.
   * Disabled by default in Phase 3.3 (`mutationsEnabled = false`).
   */
  async executeAtomicTransaction(
    authenticatedUid: string,
    contract: EconomyTransactionContract
  ): Promise<EconomyTransactionOutcome> {
    if (!this.mutationsEnabled) {
      throw new NotImplementedError(
        'Les transactions TacoCoins serveur sont préparées mais désactivées en Phase 3.3 (aucun compte réel n’est crédité ni débité).',
        'ECONOMY_MUTATIONS_DISABLED'
      );
    }

    if (contract.targetUserId !== authenticatedUid) {
      throw new ForbiddenError(
        'Impossible d’exécuter une transaction pour un autre UID.',
        'UID_MISMATCH'
      );
    }

    const profileRef = this.db
      .collection(FIRESTORE_COLLECTIONS.playerProfiles)
      .doc(authenticatedUid);
    const idempotencyDocId = `${authenticatedUid}__${contract.idempotencyKey}`;
    const idempotencyRef = this.db
      .collection(FIRESTORE_COLLECTIONS.idempotencyKeys)
      .doc(idempotencyDocId);

    return this.db.runTransaction(async (tx) => {
      const existingKey = await tx.get(idempotencyRef);
      if (existingKey.exists) {
        const cached = existingKey.data();
        if (cached && cached.ledgerEntry) {
          const entry = cached.ledgerEntry as EconomicLedgerEntry;
          return {
            idempotentReplay: true,
            balanceBefore: entry.balanceBefore,
            balanceAfter: entry.balanceAfter,
            ledgerEntry: entry,
          };
        }
      }

      const profileSnap = await tx.get(profileRef);
      if (!profileSnap.exists) {
        throw new NotFoundError('Profil joueur introuvable.', 'PROFILE_NOT_FOUND');
      }

      const profile = profileSnap.data() as unknown as UserProfile;
      const preview = this.validateTransactionContract(authenticatedUid, profile, contract);

      const nowIso = new Date().toISOString();
      const txId = `tx_${crypto.randomUUID()}`;
      const ledgerEntry: EconomicLedgerEntry = {
        ...preview.ledgerPreview,
        txId,
        createdAt: nowIso,
      };

      const ledgerRef = this.db.collection(FIRESTORE_COLLECTIONS.economicLedger).doc(txId);

      tx.update(profileRef, {
        tacoCoins: preview.balanceAfter,
        updatedAt: nowIso,
      });
      tx.set(ledgerRef, ledgerEntry as unknown as Record<string, unknown>);
      tx.set(idempotencyRef, {
        id: idempotencyDocId,
        userId: authenticatedUid,
        idempotencyKey: contract.idempotencyKey,
        ledgerEntry,
        createdAt: nowIso,
      });

      return {
        idempotentReplay: false,
        balanceBefore: preview.balanceBefore,
        balanceAfter: preview.balanceAfter,
        ledgerEntry,
      };
    });
  }
}
