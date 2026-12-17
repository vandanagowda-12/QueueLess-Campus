import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getDatabase, Database } from 'firebase/database';
import { getAuth, Auth } from 'firebase/auth';
import { getMessaging, Messaging, isSupported } from 'firebase/messaging';

export interface FirebaseRuntimeStatus {
  configured: boolean;
  app: FirebaseApp | null;
  database: Database | null;
  auth: Auth | null;
  messagingSupported: boolean;
}

const env = (import.meta.env ?? {}) as Record<string, string | undefined>;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  databaseURL: env.VITE_FIREBASE_DATABASE_URL || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.databaseURL && firebaseConfig.projectId
);

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseClient(): {
  configured: boolean;
  app: FirebaseApp | null;
  database: Database | null;
  auth: Auth | null;
} {
  if (!isFirebaseConfigured) {
    return { configured: false, app: null, database: null, auth: null };
  }

  try {
    if (!cachedApp) {
      cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    }
    if (!cachedDb) {
      cachedDb = getDatabase(cachedApp);
    }
    if (!cachedAuth) {
      cachedAuth = getAuth(cachedApp);
    }
    return { configured: true, app: cachedApp, database: cachedDb, auth: cachedAuth };
  } catch {
    return { configured: false, app: null, database: null, auth: null };
  }
}

export async function getFirebaseMessagingClient(): Promise<Messaging | null> {
  if (!isFirebaseConfigured || !cachedApp) return null;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    return getMessaging(cachedApp);
  } catch {
    return null;
  }
}
