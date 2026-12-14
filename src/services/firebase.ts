import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection notice: Client is offline or establishing connection.');
    }
    return false;
  }
}

// Fire startup check non-blockingly
testConnection().catch(() => {
  // Graceful initial handshake
});

export interface GoogleSignInResult {
  user: User | null;
  errorCode?: string;
  errorMessage?: string;
}

export function getAuthErrorMessage(error: unknown): { code: string; message: string } {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : 'auth/unknown';

  switch (code) {
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'La fenêtre de connexion Google a été bloquée par votre navigateur. Autorisez les pop-ups pour ce site (icône dans la barre d’adresse) puis cliquez à nouveau sur Connexion.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'La fenêtre de connexion Google a été fermée avant la fin de l’authentification.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'Une demande de connexion est déjà en cours. Veuillez réessayer.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: 'Ce domaine n’est pas encore autorisé dans Firebase Authentication.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Connexion réseau interrompue pendant l’authentification Google. Vérifiez votre accès Internet.',
      };
    default:
      return {
        code,
        message: 'Impossible de finaliser la connexion Google pour le moment. Veuillez réessayer.',
      };
  }
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user };
  } catch (error) {
    const { code, message } = getAuthErrorMessage(error);
    if (
      code !== 'auth/popup-blocked' &&
      code !== 'auth/popup-closed-by-user' &&
      code !== 'auth/cancelled-popup-request'
    ) {
      console.warn('Google sign-in notice:', code);
    }
    return {
      user: null,
      errorCode: code,
      errorMessage: message,
    };
  }
}

export async function logoutUser() {
  try {
    await fbSignOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}
