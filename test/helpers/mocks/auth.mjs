// In-memory auth mock for service unit tests. The services read
// auth.currentUser (taskService, securityService, auditService, authService).

let currentUser = null;
const listeners = new Set();
// email -> password, so reauthenticateWithCredential / updatePassword can be
// tested (the real Firebase SDK enforces current-password checks server-side).
const passwordByEmail = new Map();

export function __setCurrentUser(user) {
  currentUser = user;
  for (const cb of listeners) cb(currentUser);
}

export function __getCurrentUser() {
  return currentUser;
}

export function getAuth() {
  return {
    get currentUser() {
      return currentUser;
    }
  };
}

export function onAuthStateChanged(auth, cb) {
  listeners.add(cb);
  if (currentUser) cb(currentUser);
  return () => listeners.delete(cb);
}

export async function signInWithEmailAndPassword(auth, email, password) {
  // Once a password is recorded for an email (signup/change), enforce it — this
  // is what lets changePassword tests prove the new password actually landed.
  if (passwordByEmail.has(email) && passwordByEmail.get(email) !== password) {
    throw Object.assign(new Error('The password is invalid'), { code: 'auth/wrong-password' });
  }
  const uid = `uid-${email.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;
  currentUser = { uid, email };
  passwordByEmail.set(email, password);
  return { user: currentUser };
}

export async function createUserWithEmailAndPassword(auth, email, password) {
  const uid = `uid-${email.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;
  currentUser = { uid, email };
  passwordByEmail.set(email, password);
  return { user: currentUser };
}

export const EmailAuthProvider = {
  credential: (email, password) => ({ providerId: 'password', email, password })
};

export async function reauthenticateWithCredential(user, credential) {
  if (!user?.email) throw Object.assign(new Error('No user'), { code: 'auth/user-not-found' });
  if (passwordByEmail.get(user.email) !== credential.password) {
    throw Object.assign(new Error('The password is invalid'), { code: 'auth/wrong-password' });
  }
}

export async function updatePassword(user, newPassword) {
  passwordByEmail.set(user.email, newPassword);
}

export async function signOut() {
  currentUser = null;
}

export async function sendPasswordResetEmail() {}

export async function setPersistence() {}

export function browserLocalPersistence() {}
export function browserSessionPersistence() {}
export function connectAuthEmulator() {}
