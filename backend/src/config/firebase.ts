import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { BackendConfig } from './env.js';

export interface FirebaseAuthVerifier {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<DecodedIdToken>;
}

export interface FirestoreDocSnapshotLike {
  readonly exists: boolean;
  readonly id: string;
  data(): Record<string, unknown> | undefined;
}

export interface FirestoreQuerySnapshotLike {
  readonly docs: FirestoreDocSnapshotLike[];
}

export interface FirestoreDocumentRefLike {
  readonly id: string;
  readonly path: string;
  get(): Promise<FirestoreDocSnapshotLike>;
}

export interface FirestoreQueryLike {
  limit(limit: number): FirestoreQueryLike;
  get(): Promise<FirestoreQuerySnapshotLike>;
}

export interface FirestoreCollectionRefLike {
  doc(id: string): FirestoreDocumentRefLike;
  limit(limit: number): FirestoreQueryLike;
  get(): Promise<FirestoreQuerySnapshotLike>;
}

export interface FirestoreTransactionLike {
  get(docRef: FirestoreDocumentRefLike): Promise<FirestoreDocSnapshotLike>;
  set(docRef: FirestoreDocumentRefLike, data: Record<string, unknown>): void;
  update(docRef: FirestoreDocumentRefLike, data: Record<string, unknown>): void;
}

export interface FirestoreDatabaseLike {
  readonly databaseId: string;
  collection(collectionPath: string): FirestoreCollectionRefLike;
  doc(documentPath: string): FirestoreDocumentRefLike;
  runTransaction<T>(updateFunction: (tx: FirestoreTransactionLike) => Promise<T>): Promise<T>;
}

export interface FirebaseAdminClients {
  projectId: string;
  databaseId: string;
  preferRestConfigured: boolean;
  auth: FirebaseAuthVerifier;
  db: FirestoreDatabaseLike;
}

const configuredFirestoreDatabases = new Set<string>();

function wrapFirestore(firestore: Firestore, databaseId: string): FirestoreDatabaseLike {
  return {
    databaseId,
    collection(collectionPath: string): FirestoreCollectionRefLike {
      const colRef = firestore.collection(collectionPath);
      return {
        doc(id: string): FirestoreDocumentRefLike {
          const docRef = colRef.doc(id);
          return {
            id: docRef.id,
            path: docRef.path,
            async get() {
              const snap = await docRef.get();
              return {
                exists: snap.exists,
                id: snap.id,
                data: () => snap.data() as Record<string, unknown> | undefined,
              };
            },
          };
        },
        limit(max: number): FirestoreQueryLike {
          const q = colRef.limit(max);
          return {
            limit(innerMax: number) {
              return colRef.limit(innerMax) as unknown as FirestoreQueryLike;
            },
            async get() {
              const snap = await q.get();
              return {
                docs: snap.docs.map((d) => ({
                  exists: d.exists,
                  id: d.id,
                  data: () => d.data() as Record<string, unknown> | undefined,
                })),
              };
            },
          };
        },
        async get() {
          const snap = await colRef.get();
          return {
            docs: snap.docs.map((d) => ({
              exists: d.exists,
              id: d.id,
              data: () => d.data() as Record<string, unknown> | undefined,
            })),
          };
        },
      };
    },
    doc(documentPath: string): FirestoreDocumentRefLike {
      const docRef = firestore.doc(documentPath);
      return {
        id: docRef.id,
        path: docRef.path,
        async get() {
          const snap = await docRef.get();
          return {
            exists: snap.exists,
            id: snap.id,
            data: () => snap.data() as Record<string, unknown> | undefined,
          };
        },
      };
    },
    async runTransaction<T>(
      updateFunction: (tx: FirestoreTransactionLike) => Promise<T>
    ): Promise<T> {
      return firestore.runTransaction(async (nativeTx) => {
        const adaptedTx: FirestoreTransactionLike = {
          async get(docRef) {
            const snap = await nativeTx.get(firestore.doc(docRef.path));
            return {
              exists: snap.exists,
              id: snap.id,
              data: () => snap.data() as Record<string, unknown> | undefined,
            };
          },
          set(docRef, data) {
            nativeTx.set(firestore.doc(docRef.path), data);
          },
          update(docRef, data) {
            nativeTx.update(firestore.doc(docRef.path), data);
          },
        };
        return updateFunction(adaptedTx);
      });
    },
  };
}

export interface FirebaseInitOptions {
  appName?: string;
}

/**
 * Initializes the Firebase Admin SDK against the explicit named Cloud Firestore
 * database (never `(default)`).
 *
 * Transport note:
 * `preferRest: true` requests HTTP/1.1 REST transport where supported by
 * `@google-cloud/firestore`, reducing persistent gRPC idle overhead on PaaS
 * free tiers. It does not guarantee every SDK sub-call uses REST, so Phase 3.3
 * deliberately avoids real-time streaming / gRPC-only APIs (`onSnapshot`).
 */
export function initializeFirebaseAdmin(
  config: Pick<
    BackendConfig,
    'firebaseProjectId' | 'firestoreDatabaseId' | 'firebaseClientEmail' | 'firebasePrivateKey'
  >,
  options: FirebaseInitOptions = {}
): FirebaseAdminClients {
  const databaseId = config.firestoreDatabaseId.trim();
  if (!databaseId || databaseId === '(default)') {
    throw new Error(
      'Initialisation refusée : FIRESTORE_DATABASE_ID doit cibler explicitement la base nommée (jamais "(default)").'
    );
  }

  const appName = options.appName ?? 'world-taco-backend';
  const existingApp = getApps().find((candidate) => candidate.name === appName);

  const app: App =
    existingApp ??
    initializeApp(
      {
        credential: cert({
          projectId: config.firebaseProjectId,
          clientEmail: config.firebaseClientEmail,
          privateKey: config.firebasePrivateKey,
        }),
        projectId: config.firebaseProjectId,
      },
      appName
    );

  const auth: Auth = getAuth(app);
  const firestore: Firestore = getFirestore(app, databaseId);

  const settingsKey = `${appName}::${databaseId}`;
  if (!configuredFirestoreDatabases.has(settingsKey)) {
    firestore.settings({
      preferRest: true,
      ignoreUndefinedProperties: true,
    });
    configuredFirestoreDatabases.add(settingsKey);
  }

  return {
    projectId: config.firebaseProjectId,
    databaseId,
    preferRestConfigured: true,
    auth: {
      verifyIdToken: (idToken: string, checkRevoked = false) =>
        auth.verifyIdToken(idToken, checkRevoked),
    },
    db: wrapFirestore(firestore, databaseId),
  };
}

export function getAppByNameForTest(appName: string): App | undefined {
  try {
    return getApp(appName);
  } catch {
    return undefined;
  }
}
