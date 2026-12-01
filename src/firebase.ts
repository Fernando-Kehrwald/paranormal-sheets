import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

/**
 * Somente a configuração PÚBLICA do SDK Web fica no frontend. Ela identifica o
 * projeto; a proteção dos dados é feita pelas Regras de Segurança do Firestore.
 */
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const usandoEmuladores = import.meta.env.VITE_USE_EMULATORS === 'true';
export const firebaseConfigurado = Boolean(config.apiKey && config.projectId);

let app: FirebaseApp | null = null;
let authInst: Auth | null = null;
let dbInst: Firestore | null = null;

if (firebaseConfigurado) {
  app = initializeApp(config);
  authInst = getAuth(app);
  authInst.languageCode = 'pt-BR';
  dbInst = initializeFirestore(app, {
    // Cache local apenas acelera a leitura e tolera quedas de conexão;
    // a fonte da verdade continua sendo o Cloud Firestore.
    localCache: usandoEmuladores ? undefined : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  });
  if (usandoEmuladores) {
    const host = (import.meta.env.VITE_EMULATOR_HOST as string | undefined) || '127.0.0.1';
    connectAuthEmulator(authInst, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(dbInst, host, 8080);
  }
}

export function auth(): Auth {
  if (!authInst) throw new Error('Firebase não configurado.');
  return authInst;
}

export function db(): Firestore {
  if (!dbInst) throw new Error('Firebase não configurado.');
  return dbInst;
}
