import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationTypeValue,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore offline check: Please verify Firebase configuration.');
      return false;
    }
    // Permission denied means server responded and client is online
    return true;
  }
}

export function formatFirebaseAuthError(error: unknown): { code?: string; message: string } {
  const anyErr = error as { code?: string; message?: string };
  const code = typeof anyErr?.code === 'string' ? anyErr.code : undefined;

  if (code === 'auth/operation-not-allowed') {
    return {
      code,
      message:
        'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use Google Sign-In or enable Email/Password in Firebase.',
    };
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return { code, message: 'Incorrect email address or password. Please check your credentials and try again.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { code, message: 'An account with this email already exists. Switch to Sign In or reset your password.' };
  }
  if (code === 'auth/weak-password') {
    return { code, message: 'Password must be at least 6 characters long.' };
  }
  if (code === 'auth/invalid-email') {
    return { code, message: 'Please enter a valid email address.' };
  }
  if (code === 'auth/too-many-requests') {
    return { code, message: 'Too many authentication attempts. Please wait a few minutes and try again.' };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      code,
      message: `Domain "${host}" is not authorized for Google Sign-In yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`,
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      code,
      message: 'Sign-In popup was blocked by your browser. Please allow popups for this site and try again.',
    };
  }
  if (code === 'auth/popup-closed-by-user') {
    return { code, message: 'Google Sign-In popup was closed before completing login.' };
  }

  return {
    code,
    message: error instanceof Error ? error.message : 'Authentication failed. Please try again.',
  };
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(displayName: string, email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim();
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName.slice(0, 80) });
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error('No signed-in user session.');
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentUser(): Promise<boolean> {
  if (!auth.currentUser) return false;
  await reload(auth.currentUser);
  await getIdToken(auth.currentUser, true);
  return Boolean(auth.currentUser.emailVerified);
}

export async function sendPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser() {
  return signOut(auth);
}
