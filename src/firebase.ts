import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  UserCredential
} from 'firebase/auth';
import {
  doc,
  getDocFromServer
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  FirebaseStorage
} from 'firebase/storage';
import {
  getMessaging,
  isSupported as isMessagingSupported,
  Messaging
} from 'firebase/messaging';
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  Analytics
} from 'firebase/analytics';
import { getFunctions, Functions } from 'firebase/functions';
import { app, auth, firestore, firebaseConfig } from './lib/firebase';
import { API_BASE_URL, resolveApiUrl } from './lib/api';

interface NativeGoogleAuthPlugin {
  signIn(options: { webClientId: string }): Promise<{
    idToken: string;
    email?: string;
    displayName?: string;
    photoUrl?: string;
  }>;
  signOut(options: { webClientId: string }): Promise<void>;
  openCustomTabAuth(options: { url: string }): Promise<void>;
  getAppSha1(): Promise<{ sha1: string; packageName: string }>;
}

const NativeGoogleAuth = registerPlugin<NativeGoogleAuthPlugin>('NativeGoogleAuth');

export { app, auth, firestore, firebaseConfig };
export const db = firestore;
export const storage: FirebaseStorage = getStorage(app);
export const functions: Functions = getFunctions(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let messagingInstance: Messaging | null = null;
export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (messagingInstance) return messagingInstance;
  try {
    const supported = await isMessagingSupported();
    if (supported && firebaseConfig.messagingSenderId) {
      messagingInstance = getMessaging(app);
      return messagingInstance;
    }
  } catch {
    // Messaging unsupported in current iframe or browser context
  }
  return null;
}

let analyticsInstance: Analytics | null = null;
export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (analyticsInstance) return analyticsInstance;
  try {
    const supported = await isAnalyticsSupported();
    if (supported && firebaseConfig.measurementId) {
      analyticsInstance = getAnalytics(app);
      return analyticsInstance;
    }
  } catch {
    // Analytics unsupported or blocked
  }
  return null;
}

export async function uploadStorageFile(storagePath: string, file: Blob): Promise<string> {
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || 'image/jpeg'
  });
  return getDownloadURL(snapshot.ref);
}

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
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

export function isFirestoreOfflineError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    (typeof navigator !== 'undefined' && !navigator.onLine) ||
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('could not reach cloud firestore backend')
  );
}

export async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return;
      }
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (retryError) {
        if (
          retryError instanceof Error &&
          retryError.message.includes('the client is offline')
        ) {
          console.error('Please check your Firebase configuration.');
        }
      }
    }
  }
}

testConnection();
void getFirebaseMessaging();
void getFirebaseAnalytics();

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = (raw || '')
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

export function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const s = (val ?? fallback).toString().trim();
  if (s.length === 0 && fallback.length > 0) {
    return fallback.slice(0, maxLen);
  }
  return s.slice(0, maxLen);
}

export function formatGoogleAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Unable to sign in with Google.');
  if (raw.startsWith('DEVELOPER_ERROR|')) {
    const [, pkg, sha1] = raw.split('|');
    return `Android Google Sign-In needs SHA-1 registration in Firebase Console (Project: ${firebaseConfig.projectId}, Package: ${pkg || 'com.pakedrive.official'}${sha1 ? `, SHA-1: ${sha1}` : ''}).`;
  }
  if (raw.includes('SIGN_IN_CANCELLED') || raw.includes('popup-closed-by-user') || raw.includes('cancelled')) {
    return 'Google sign-in was cancelled before completing.';
  }
  if (raw.includes('popup-blocked')) {
    return 'Popup blocked by browser. Redirecting to Google Sign-In...';
  }
  if (raw.includes('unauthorized-domain')) {
    return `This domain (${typeof window !== 'undefined' ? window.location.hostname : 'current'}) is not authorized in Firebase Authentication settings.`;
  }
  if (raw.includes('network-request-failed') || raw.includes('NETWORK_ERROR')) {
    return 'Network connection error during Google Sign-In. Please check your internet and try again.';
  }
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed.error) return parsed.error;
    } catch {}
  }
  return raw;
}

export async function signInWithGooglePopup(): Promise<UserCredential | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeResult = await NativeGoogleAuth.signIn({
        webClientId: firebaseConfig.oAuthClientId,
      });
      if (nativeResult?.idToken) {
        const cred = GoogleAuthProvider.credential(nativeResult.idToken);
        return await signInWithCredential(auth, cred);
      }
      throw new Error('Google account sign-in did not return a valid token.');
    } catch (nativeErr) {
      const msg = nativeErr instanceof Error ? nativeErr.message : String(nativeErr || '');
      if (msg.startsWith('DEVELOPER_ERROR|') && API_BASE_URL) {
        await NativeGoogleAuth.openCustomTabAuth({ url: resolveApiUrl('/mobile-auth') });
        return null;
      }
      throw new Error(formatGoogleAuthError(nativeErr));
    }
  }

  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw new Error(formatGoogleAuthError(err));
  }
}

export async function completeGoogleRedirectLogin(): Promise<UserCredential | null> {
  try {
    return await getRedirectResult(auth);
  } catch {
    return null;
  }
}

export async function completeCustomTabTokenSignIn(callbackUrl: string): Promise<UserCredential | null> {
  if (!callbackUrl.startsWith('com.pakedrive.official://auth')) {
    return null;
  }
  const hashPart = callbackUrl.includes('#') ? callbackUrl.split('#')[1] : callbackUrl.split('?')[1] || '';
  const params = new URLSearchParams(hashPart);
  const idToken = params.get('idToken');
  if (!idToken) return null;
  const cred = GoogleAuthProvider.credential(idToken);
  return signInWithCredential(auth, cred);
}

export async function signOutFirebase() {
  if (Capacitor.isNativePlatform()) {
    NativeGoogleAuth.signOut({ webClientId: firebaseConfig.oAuthClientId }).catch(() => {});
  }
  return signOut(auth);
}
