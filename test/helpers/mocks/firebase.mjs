// Mock for the app's src/services/firebase.js: exports the mocked auth and db
// singletons that every src/service imports. The real module initializes the
// web SDK from import.meta.env, which plain Node cannot provide.
import { getAuth } from './auth.mjs';
import { initializeFirestore } from './firestore.mjs';

export const auth = getAuth();
export const db = initializeFirestore();
