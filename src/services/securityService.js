import { auth, db } from './firebase';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import bcrypt from 'bcryptjs';
import { writeAuditLog } from './auditService';

// PIN hashing moved client-side (bcryptjs) because Cloud Functions — the only
// server-side place to hash — require the paid Blaze plan. The PIN protects the
// on-device lock screen, not remote auth: anyone who reads their own
// userSecurityConfig doc already holds the account. Rules still limit config
// writes to the owner.
const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;

export const callSetPin = async (pin) => {
  if (!auth.currentUser) throw new Error('Must be logged in');
  if (!pin || typeof pin !== 'string' || pin.length !== 4) {
    const err = new Error('PIN must be a 4-digit string');
    err.code = 'security/invalid-pin';
    throw err;
  }

  const salt = bcrypt.genSaltSync(10);
  const pinHash = bcrypt.hashSync(pin, salt);

  const configRef = doc(db, 'userSecurityConfig', auth.currentUser.uid);
  await updateDoc(configRef, {
    pinHash,
    failedPinAttempts: [],
    autoLockMinutes: 10,
    isWatermarkEnabled: true,
    isPrivacyModeDefault: false,
    updatedAt: serverTimestamp()
  });

  return { success: true };
};

export const callVerifyPin = async (pin) => {
  if (!auth.currentUser) throw new Error('Must be logged in');
  const uid = auth.currentUser.uid;

  const configRef = doc(db, 'userSecurityConfig', uid);
  const configSnap = await getDoc(configRef);

  if (!configSnap.exists() || !configSnap.data().pinHash) {
    const err = new Error('No PIN is set for this user');
    err.code = 'security/no-pin';
    throw err;
  }

  const nowMs = Date.now();
  const data = configSnap.data();
  let attempts = (data.failedPinAttempts || []).filter(ts => nowMs - ts < ATTEMPT_WINDOW_MS);

  if (attempts.length >= MAX_FAILED_ATTEMPTS) {
    const err = new Error('Too many failed attempts. Try again later.');
    err.code = 'security/too-many-attempts';
    throw err;
  }

  const isValid = bcrypt.compareSync(pin, data.pinHash);

  if (!isValid) {
    attempts.push(nowMs);
    await updateDoc(configRef, {
      failedPinAttempts: attempts,
      updatedAt: serverTimestamp()
    });
    await writeAuditLog('pin_verify_fail', 'Failed PIN verification attempt');
    return { success: false, attemptsRemaining: MAX_FAILED_ATTEMPTS - attempts.length };
  }

  if (attempts.length > 0) {
    await updateDoc(configRef, {
      failedPinAttempts: [],
      updatedAt: serverTimestamp()
    });
  }

  await writeAuditLog('pin_verify_success', 'Successful PIN verification');
  return { success: true };
};

export const getSecurityConfig = async (uid) => {
  const configRef = doc(db, 'userSecurityConfig', uid);
  const snap = await getDoc(configRef);
  if (snap.exists()) {
    return snap.data();
  }
  return null;
};

export const updateSecurityPreference = async (uid, preferences) => {
  const configRef = doc(db, 'userSecurityConfig', uid);
  await updateDoc(configRef, {
    ...preferences,
    updatedAt: serverTimestamp()
  });
};
