import { db } from './firebase';
import {
  collection, doc, onSnapshot, getDoc, setDoc, updateDoc, deleteDoc, addDoc,
  query, where, writeBatch, serverTimestamp, deleteField
} from 'firebase/firestore';
import { ROLE_TO_SNAKE, toUIMember, toUITeam, normalizeEmail } from '../utils/teamModel';

// Keep the public API of this module stable for existing callers:
export { ROLE_TO_SNAKE, REMOVED_TTL_DAYS, isRemovedExpired } from '../utils/teamModel';

// Team-scoped member subscription. The rules only let a user read members of
// their own team (super user sees everything), so the query MUST carry the same
// constraint or Firestore denies the whole listener.
// scope = { role: 'super_user'|'project_manager'|'team_member', teamId }
export const subscribeTeamMembers = ({ role, teamId }, callback) => {
  let q;
  if (role === 'super_user') {
    q = query(collection(db, 'teamMembers'));
  } else {
    q = query(collection(db, 'teamMembers'), where('teamId', '==', teamId || ''));
  }

  return onSnapshot(q, (snapshot) => {
    // Soft-deleted members (status 'deleted') drop out of every team-scoped
    // list — they keep their doc only so an admin undo can restore them.
    const members = snapshot.docs
      .map(d => toUIMember(d.id, d.data()))
      .filter(m => m.status !== 'deleted');
    callback(members);
  });
};

export const getMemberDoc = async (uid) => {
  const snap = await getDoc(doc(db, 'teamMembers', uid));
  return snap.exists() ? toUIMember(snap.id, snap.data()) : null;
};

// LIVE subscription to the signed-in user's OWN member doc. The App only
// fetched the doc once at login, so a super-admin edit while the member is
// logged in (team reassignment, role change, deactivation) left every
// team-scoped subscription frozen on the old team/role until re-login. This
// keeps currentMember fresh so those subscriptions re-scope automatically.
// Rules always allow a user to read their own doc (isSelf).
export const subscribeOwnMember = (uid, callback) => {
  if (!uid) return () => {};
  return onSnapshot(doc(db, 'teamMembers', uid), (snap) => {
    callback(snap.exists() ? toUIMember(snap.id, snap.data()) : null);
  });
};

// Returns the snake_case role ('super_user' | 'project_manager' | 'team_member')
// Never throws — the App's auth-listener retry loop relies on a null answer
// while a fresh signup's member doc is still landing.
export const getMemberRole = async (uid) => {
  try {
    const snap = await getDoc(doc(db, 'teamMembers', uid));
    return snap.exists() ? snap.data().role || null : null;
  } catch (e) {
    return null;
  }
};

// Super-user only — rules enforce that a non-super_user update is rejected.
export const updateMemberRole = async (uid, role) => {
  await updateDoc(doc(db, 'teamMembers', uid), { role, updatedAt: serverTimestamp() });
};

export const updateMemberStatus = async (uid, status) => {
  await updateDoc(doc(db, 'teamMembers', uid), { status, updatedAt: serverTimestamp() });
};

// Partial profile update: only writes the fields the caller provides, so a
// photo-only change (member updating their own avatar) never sends undefined
// name/team — Firestore rejects undefined field values.
export const updateMemberProfile = async (uid, { name, team, teamId, photo }) => {
  const patch = { updatedAt: serverTimestamp() };
  if (name !== undefined) patch.name = name;
  if (team !== undefined) patch.team = team || '';
  if (teamId !== undefined) patch.teamId = teamId;
  // Spark-safe avatar: base64 data URL (~15-40 KB at 256px JPEG). Rules allow
  // self-updates to touch 'photo', so members can change their own picture.
  if (photo !== undefined) patch.photo = photo;
  await updateDoc(doc(db, 'teamMembers', uid), patch);
};

// Super-user only — moves a member into another team (keeps the display name
// in sync so existing UI that reads member.team still works).
export const assignMemberTeam = async (uid, teamId, teamName) => {
  await updateDoc(doc(db, 'teamMembers', uid), {
    teamId,
    team: teamName || '',
    updatedAt: serverTimestamp()
  });
};

// Super-user only — removes a member from the active directory. Implemented as
// a SOFT delete (status 'deleted' + team cleared): the rules forbid recreating
// a teamMembers doc for someone else's uid (create is self-registration only),
// so a hard delete would make the member unrestorable. The doc stays for the
// audit trail / undo; team-scoped subscriptions filter 'deleted' out, so the
// member vanishes from every list immediately. The pre-removal team is stashed
// (previousTeamId/previousTeam) so a later restore can bring it back.
export const deleteMember = async (uid, { previousTeamId = '', previousTeam = '' } = {}) => {
  await updateDoc(doc(db, 'teamMembers', uid), {
    status: 'deleted',
    teamId: '',
    team: '',
    previousTeamId,
    previousTeam,
    deletedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
};

// Undo for member removal: flips the soft-deleted doc back to ACTIVE with the
// pre-removal team/role/name. Status is always 'active' — the caller may pass
// either a pre-removal snapshot (undo toast) or the current soft-deleted doc
// (Removed Members section), and neither should re-delete the member.
// The removal clears team/teamId but stashes them as previousTeam(Id), so the
// team is restored from the snapshot's own fields first, then the stash.
// Super-user update only.
export const restoreMember = async (member) => {
  await updateDoc(doc(db, 'teamMembers', member.id), {
    status: 'active',
    teamId: member.teamId || member.previousTeamId || '',
    team: member.team || member.previousTeam || '',
    role: ROLE_TO_SNAKE[member.role] || member.role || 'team_member',
    previousTeamId: deleteField(),
    previousTeam: deleteField(),
    deletedAt: deleteField(),
    updatedAt: serverTimestamp()
  });
};

// =============================================================================
// Removed-member retention & permanent purge (Spark-friendly).
//
// Removing a member soft-deletes their teamMembers doc (status 'deleted') so an
// undo can restore them. This section is the other half of that lifecycle:
//   - subscribeRemovedMembers lets the super user see + restore OR purge them
//   - purgeMember permanently deletes the doc (rules: super-user delete only)
//   - REMOVED_TTL_DAYS + isRemovedExpired back a 30-day auto-sweep that runs
//     when a super user opens the app (no Cloud Functions on Spark, so there is
//     no true cron — the sweep runs on real usage, not on a timer)
// =============================================================================

// Super-user only — the rules deny collection reads to everyone else.
export const subscribeRemovedMembers = (callback) => {
  const q = query(collection(db, 'teamMembers'), where('status', '==', 'deleted'));
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(d => toUIMember(d.id, d.data())));
  });
};

// Super-user only — permanently deletes the member's teamMembers doc. Their
// Auth account and userSecurityConfig doc remain (config docs are undeletable
// by design, `allow delete: if false`), but with no member doc they lose all
// access — the rules gate every read on the member record.
export const purgeMember = async (uid) => {
  await deleteDoc(doc(db, 'teamMembers', uid));
};

// =============================================================================
// Teams collection (super-user administered; rules scope reads to own team).
// =============================================================================

// Full teams list — super user only (rules deny non-super collection reads).
export const subscribeTeams = (callback) => {
  return onSnapshot(collection(db, 'teams'), (snapshot) => {
    callback(snapshot.docs.map(d => toUITeam(d.id, d.data())));
  });
};

// Single-team subscription for managers/members (rules only allow their own).
export const subscribeMyTeam = (teamId, callback) => {
  if (!teamId) return () => {};
  return onSnapshot(doc(db, 'teams', teamId), (snap) => {
    callback(snap.exists() ? [toUITeam(snap.id, snap.data())] : []);
  });
};

export const createTeam = async ({ name, description, managerUid, managerName }) => {
  if (!name || !name.trim()) throw new Error('Team name is required');
  const ref = await addDoc(collection(db, 'teams'), {
    name: name.trim(),
    description: description || '',
    managerUid: managerUid || null,
    managerName: managerName || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
};

export const updateTeam = async (teamId, patch) => {
  await updateDoc(doc(db, 'teams', teamId), {
    ...patch,
    updatedAt: serverTimestamp()
  });
};

// Safe team deletion: moves every member to a destination team (or unassigns
// them) and deletes the team doc in ONE atomic batch — a failed move leaves the
// team and its members untouched, so members are never stranded with a dangling
// teamId. Super-user only (rules enforce).
export const deleteTeamWithMembers = async (teamId, memberIds, reassignTo) => {
  const batch = writeBatch(db);
  // reassignTo may be a UI team object ({ id, name }) or a raw { teamId, name }.
  const destId = (reassignTo && (reassignTo.id || reassignTo.teamId)) || '';
  const destName = reassignTo?.name || '';
  for (const uid of memberIds || []) {
    batch.update(doc(db, 'teamMembers', uid), {
      teamId: destId,
      team: destName,
      updatedAt: serverTimestamp()
    });
  }
  batch.delete(doc(db, 'teams', teamId));
  await batch.commit();
};

// Undo for safe deletion: recreates the team doc (same id) and moves the
// captured members back onto it in ONE atomic batch, restoring the exact
// pre-delete state. Super-user only (rules enforce).
export const restoreTeam = async (team, memberIds) => {
  const batch = writeBatch(db);
  const teamId = team.id || team.teamId;
  const teamName = team.name || teamId;
  batch.set(doc(db, 'teams', teamId), {
    name: teamName,
    description: team.description || '',
    managerUid: team.managerUid || null,
    managerName: team.managerName || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  for (const uid of memberIds || []) {
    batch.update(doc(db, 'teamMembers', uid), {
      teamId,
      team: teamName,
      updatedAt: serverTimestamp()
    });
  }
  await batch.commit();
};

// =============================================================================
// Member invites (Spark-plan replacement for admin-created auth accounts).
// Admin cannot mint another person's Auth user from the client, so adding a
// brand-new member writes a pendingMembers/{email} invite; the member activates
// it on their own first sign-in (see authService.signUp), which claims the
// invited name/team/role. The passcode the admin chose is NOT stored — the
// admin hands it to the member, who uses it at sign-up.
// =============================================================================

export const subscribePendingMembers = (callback) => {
  return onSnapshot(collection(db, 'pendingMembers'), (snapshot) => {
    callback(snapshot.docs.map(d => ({ id: d.id, email: d.id, ...d.data() })));
  });
};

export const createMemberInvite = async ({ name, email, role, team, teamId, photo }) => {
  const normalized = normalizeEmail(email);
  if (!normalized || !name) throw new Error('Name and email are required');
  const ref = doc(db, 'pendingMembers', normalized);
  await setDoc(ref, {
    name,
    email: normalized,
    role,
    team: team || '',
    teamId: teamId || '',
    // Optional Spark-safe avatar (base64 data URL) — carried to the member doc
    // when the invite is consumed at first sign-in.
    ...(photo ? { photo } : {}),
    status: 'invited',
    invitedAt: serverTimestamp()
  });
  return normalized;
};

export const deleteMemberInvite = async (email) => {
  await deleteDoc(doc(db, 'pendingMembers', normalizeEmail(email)));
};

// Undo for invite revocation: recreates the pendingMembers/{email} invite.
// pendingMembers create is super-user-allowed, so this is a plain setDoc.
export const restoreMemberInvite = async (invite) => {
  const email = normalizeEmail(invite.email || invite.id);
  await setDoc(doc(db, 'pendingMembers', email), {
    name: invite.name || '',
    email,
    role: invite.role || 'team_member',
    team: invite.team || '',
    teamId: invite.teamId || '',
    status: invite.status || 'invited',
    invitedAt: serverTimestamp()
  });
};
