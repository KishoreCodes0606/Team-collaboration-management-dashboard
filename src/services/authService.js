import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword
} from "firebase/auth";
import { auth, db } from "./firebase";
import { doc, getDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { getMemberRole } from './teamService';
import { normalizeEmail } from '../utils/teamModel';

export const signUp = async (email, password) => {
  const normalized = normalizeEmail(email);
  const cred = await createUserWithEmailAndPassword(auth, normalized, password);
  const uid = cred.user.uid;

  // Role source of truth (replaces the onUserCreated Cloud Function trigger).
  // Priority: admin-email bootstrap (super_user) > pendingMembers invite
  // (admin-chosen role/name/team) > default team_member. Firestore rules
  // re-enforce exactly this, so a client can never self-promote.
  let role = 'team_member';
  let name = normalized.split('@')[0];
  let team = '';
  let teamId = '';
  let photo = '';
  let consumedInvite = null;

  try {
    const adminSnap = await getDoc(doc(db, 'orgSecurityConfig', 'admin'));
    if (adminSnap.exists() && adminSnap.data().email === normalized) {
      role = 'super_user';
    } else {
      // No admin-email match → check for an admin-authored invite.
      const inviteSnap = await getDoc(doc(db, 'pendingMembers', normalized));
      if (inviteSnap.exists()) {
        consumedInvite = inviteSnap.data();
        role = consumedInvite.role === 'project_manager' ? 'project_manager' : 'team_member';
        if (consumedInvite.name) name = consumedInvite.name;
        if (consumedInvite.team) team = consumedInvite.team;
        if (consumedInvite.teamId) teamId = consumedInvite.teamId;
        // Avatar chosen by the admin rides along on the invite.
        if (consumedInvite.photo) photo = consumedInvite.photo;
      }
    }
  } catch (e) {
    // admin/invite doc missing → default team_member (rules agree)
  }

  // Self-register the member + security config docs in one atomic batch
  // (replaces the onUserCreated + onTeamMemberCreate triggers).
  const batch = writeBatch(db);
  batch.set(doc(db, 'teamMembers', uid), {
    uid,
    name,
    email: normalized,
    role,
    team,
    teamId,
    avatarUrl: photo || '/profile-pic.png',
    badges: [],
    ratingHistory: [],
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  batch.set(doc(db, 'userSecurityConfig', uid), {
    uid,
    pinHash: null,
    autoLockMinutes: 10,
    isWatermarkEnabled: true,
    isPrivacyModeDefault: false,
    updatedAt: serverTimestamp()
  });
  await batch.commit();

  // Consume the invite AFTER the member doc lands, so a failed registration
  // leaves the invite intact for a retry.
  if (consumedInvite) {
    await deleteDoc(doc(db, 'pendingMembers', normalized)).catch(() => {});
  }

  return cred;
};

export const sendResetEmail = async (email) => {
  return await firebaseSendPasswordResetEmail(auth, email);
};

// In-app password change (Security Center): re-authenticate with the CURRENT
// password first (Firebase requires a recent sign-in to change credentials),
// then set the new one. Works with Email/Password accounts on the Spark plan.
export const changePassword = async (currentPassword, newPassword) => {
  const user = auth.currentUser;
  if (!user?.email) throw new Error('No signed-in user.');
  const cred = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, cred);
  await updatePassword(user, newPassword);
};

// "Remember me" — local persistence survives browser restarts; session
// persistence clears when the tab/browser closes. Must be set before sign-in.
export const setRememberMe = async (remember) => {
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
};

export const signIn = async (email, password) => {
  return await signInWithEmailAndPassword(auth, email, password);
};

export const signOut = async () => {
  return await firebaseSignOut(auth);
};

export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Role is read from the Firestore member doc now (no custom claims on Spark).
// Returns snake_case role: 'super_user' | 'project_manager' | 'team_member' | null
export const getCurrentRole = async () => {
  if (!auth.currentUser) return null;
  return await getMemberRole(auth.currentUser.uid);
};
