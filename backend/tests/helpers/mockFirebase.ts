import type { DecodedIdToken } from 'firebase-admin/auth';
import type {
  FirebaseAdminClients,
  FirestoreCollectionRefLike,
  FirestoreDatabaseLike,
  FirestoreDocSnapshotLike,
  FirestoreDocumentRefLike,
  FirestoreQueryLike,
  FirestoreQuerySnapshotLike,
  FirestoreTransactionLike,
} from '../../src/config/firebase.js';
import { EXPECTED_FIRESTORE_DATABASE_ID, EXPECTED_PROJECT_ID } from '../../src/config/env.js';
import type { UserProfile } from '../../src/types/domain.js';

export function buildSampleProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    userId: 'player_uid_001',
    name: 'Kenji Neo',
    tag: '#TC-4021',
    rank: 'E',
    xp: 120,
    tacoCoins: 500,
    regionId: 'region_neo_taco_prime',
    currentDistrictId: 'district_admin',
    status: 'En exploration',
    title: 'Citoyen Éveillé',
    clan: 'Indépendant',
    bio: 'Citoyen fondateur de Neo Taco Prime.',
    avatar: {
      gender: 'shonen',
      skinTone: '#fed7aa',
      hairStyle: 'spiky',
      hairColor: '#0ea5e9',
      eyeStyle: 'sharp_hero',
      eyeColor: '#38bdf8',
      outfit: 'cyber_jacket',
      outfitColor: '#1e1b4b',
      accessory: 'cyber_visor',
      aura: 'cyber_cyan',
    },
    position: { x: 6, y: 7 },
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-14T08:00:00.000Z',
    ...overrides,
  };
}

export interface InMemoryStoreOptions {
  databaseId?: string;
  projectId?: string;
  failReads?: boolean;
  initialDocs?: Record<string, Record<string, unknown>>;
  tokenMap?: Record<string, Partial<DecodedIdToken> | Error>;
}

export function createMockFirebaseClients(options: InMemoryStoreOptions = {}): {
  clients: FirebaseAdminClients;
  store: Map<string, Record<string, unknown>>;
} {
  const store = new Map<string, Record<string, unknown>>();
  if (options.initialDocs) {
    for (const [path, data] of Object.entries(options.initialDocs)) {
      store.set(path, structuredClone(data));
    }
  }

  const databaseId = options.databaseId ?? EXPECTED_FIRESTORE_DATABASE_ID;
  const projectId = options.projectId ?? EXPECTED_PROJECT_ID;
  const failReads = options.failReads ?? false;

  const makeSnap = (path: string, id: string): FirestoreDocSnapshotLike => {
    const raw = store.get(path);
    return {
      exists: raw !== undefined,
      id,
      data: () => (raw ? structuredClone(raw) : undefined),
    };
  };

  const makeDocRef = (path: string, id: string): FirestoreDocumentRefLike => ({
    id,
    path,
    async get() {
      if (failReads) {
        const err = new Error('Simulated Firestore connectivity failure') as Error & {
          code?: string;
        };
        err.code = 'UNAVAILABLE';
        throw err;
      }
      return makeSnap(path, id);
    },
  });

  const listCollection = (collectionPath: string, max?: number): FirestoreQuerySnapshotLike => {
    const prefix = `${collectionPath}/`;
    const docs: FirestoreDocSnapshotLike[] = [];
    for (const [docPath, data] of store.entries()) {
      if (docPath.startsWith(prefix)) {
        const remainder = docPath.slice(prefix.length);
        if (!remainder.includes('/')) {
          docs.push({
            exists: true,
            id: remainder,
            data: () => structuredClone(data),
          });
        }
      }
    }
    return {
      docs: max !== undefined ? docs.slice(0, max) : docs,
    };
  };

  const db: FirestoreDatabaseLike = {
    databaseId,
    collection(collectionPath: string): FirestoreCollectionRefLike {
      return {
        doc(id: string) {
          return makeDocRef(`${collectionPath}/${id}`, id);
        },
        limit(max: number): FirestoreQueryLike {
          return {
            limit(innerMax: number) {
              return db.collection(collectionPath).limit(innerMax);
            },
            async get() {
              if (failReads) {
                throw new Error('Simulated Firestore query failure');
              }
              return listCollection(collectionPath, max);
            },
          };
        },
        async get() {
          if (failReads) {
            throw new Error('Simulated Firestore collection failure');
          }
          return listCollection(collectionPath);
        },
      };
    },
    doc(documentPath: string) {
      const segments = documentPath.split('/');
      const id = segments[segments.length - 1] ?? documentPath;
      return makeDocRef(documentPath, id);
    },
    async runTransaction<T>(
      updateFunction: (tx: FirestoreTransactionLike) => Promise<T>
    ): Promise<T> {
      const pendingWrites = new Map<string, Record<string, unknown>>();
      const tx: FirestoreTransactionLike = {
        async get(docRef) {
          if (pendingWrites.has(docRef.path)) {
            const staged = pendingWrites.get(docRef.path)!;
            return {
              exists: true,
              id: docRef.id,
              data: () => structuredClone(staged),
            };
          }
          return makeSnap(docRef.path, docRef.id);
        },
        set(docRef, data) {
          pendingWrites.set(docRef.path, structuredClone(data));
        },
        update(docRef, data) {
          const current = pendingWrites.get(docRef.path) ?? store.get(docRef.path);
          if (!current) {
            throw new Error(`Document not found for update: ${docRef.path}`);
          }
          pendingWrites.set(docRef.path, {
            ...structuredClone(current),
            ...structuredClone(data),
          });
        },
      };

      // Commit atomically only if updateFunction resolves without throwing
      const result = await updateFunction(tx);
      for (const [path, data] of pendingWrites.entries()) {
        store.set(path, data);
      }
      return result;
    },
  };

  const tokenMap = options.tokenMap ?? {
    'valid-token-player-1': {
      uid: 'player_uid_001',
      email_verified: true,
      auth_time: Math.floor(Date.now() / 1000) - 60,
    },
    'valid-token-player-2': {
      uid: 'player_uid_002',
      email_verified: true,
      auth_time: Math.floor(Date.now() / 1000) - 60,
    },
    'expired-token': Object.assign(new Error('Token expired'), {
      code: 'auth/id-token-expired',
    }),
    'revoked-token': Object.assign(new Error('Token revoked'), {
      code: 'auth/id-token-revoked',
    }),
  };

  const clients: FirebaseAdminClients = {
    projectId,
    databaseId,
    preferRestConfigured: true,
    auth: {
      async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
        const entry = tokenMap[idToken];
        if (!entry) {
          const err = new Error('Invalid Firebase ID token') as Error & { code?: string };
          err.code = 'auth/argument-error';
          throw err;
        }
        if (entry instanceof Error) {
          throw entry;
        }
        return entry as DecodedIdToken;
      },
    },
    db,
  };

  return { clients, store };
}
