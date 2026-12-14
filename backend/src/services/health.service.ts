import type { FirebaseAdminClients } from '../config/firebase.js';
import { FIRESTORE_COLLECTIONS } from '../types/domain.js';
import { extractBearerToken } from '../middleware/auth.js';

export interface RuntimeHealthStatus {
  status: 'ok';
  service: string;
  version: string;
  transport: 'http-only';
  uptimeSeconds: number;
}

export interface FirebaseHealthStatus {
  status: 'ok' | 'degraded';
  projectId: string;
  databaseId: string;
  usesNamedDatabase: boolean;
  preferRestConfigured: boolean;
  firestore: {
    reachable: boolean;
    probeDocument: string;
    probeExists: boolean | null;
    latencyMs: number;
    errorCode?: string;
  };
  auth: {
    verifierReady: boolean;
    tokenChecked: boolean;
    tokenValid: boolean | null;
    errorCode?: string;
  };
}

export class HealthService {
  private readonly startedAtMs: number;

  constructor(private readonly firebase: FirebaseAdminClients, startedAtMs = Date.now()) {
    this.startedAtMs = startedAtMs;
  }

  getRuntimeHealth(): RuntimeHealthStatus {
    return {
      status: 'ok',
      service: 'world-taco-backend',
      version: '0.1.0',
      transport: 'http-only',
      uptimeSeconds: Math.max(0, Math.floor((Date.now() - this.startedAtMs) / 1000)),
    };
  }

  async checkFirebaseHealth(authorizationHeader?: string): Promise<FirebaseHealthStatus> {
    const usesNamedDatabase =
      Boolean(this.firebase.databaseId) && this.firebase.databaseId !== '(default)';
    const probePath = `${FIRESTORE_COLLECTIONS.testCollection}/connection`;

    let firestoreReachable = false;
    let probeExists: boolean | null = null;
    let firestoreErrorCode: string | undefined;
    const probeStartedAt = Date.now();

    try {
      const snap = await this.firebase.db
        .collection(FIRESTORE_COLLECTIONS.testCollection)
        .doc('connection')
        .get();
      firestoreReachable = true;
      probeExists = snap.exists;
    } catch (error) {
      firestoreReachable = false;
      firestoreErrorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : 'FIRESTORE_UNREACHABLE';
    }
    const latencyMs = Date.now() - probeStartedAt;

    const verifierReady = typeof this.firebase.auth.verifyIdToken === 'function';
    let tokenChecked = false;
    let tokenValid: boolean | null = null;
    let authErrorCode: string | undefined;

    const bearerToken = extractBearerToken(authorizationHeader);
    if (bearerToken && verifierReady) {
      tokenChecked = true;
      try {
        await this.firebase.auth.verifyIdToken(bearerToken, false);
        tokenValid = true;
      } catch (error) {
        tokenValid = false;
        authErrorCode =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : 'INVALID_AUTH_TOKEN';
      }
    }

    const healthy =
      usesNamedDatabase &&
      firestoreReachable &&
      verifierReady &&
      (!tokenChecked || tokenValid === true);

    return {
      status: healthy ? 'ok' : 'degraded',
      projectId: this.firebase.projectId,
      databaseId: this.firebase.databaseId,
      usesNamedDatabase,
      preferRestConfigured: this.firebase.preferRestConfigured,
      firestore: {
        reachable: firestoreReachable,
        probeDocument: probePath,
        probeExists,
        latencyMs,
        ...(firestoreErrorCode ? { errorCode: firestoreErrorCode } : {}),
      },
      auth: {
        verifierReady,
        tokenChecked,
        tokenValid,
        ...(authErrorCode ? { errorCode: authErrorCode } : {}),
      },
    };
  }
}
