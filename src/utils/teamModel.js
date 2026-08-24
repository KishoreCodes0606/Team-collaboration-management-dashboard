// Pure team/member model helpers (no Firebase imports — unit-testable in Node).
// Roles live in the teamMembers/{uid}.role field (custom claims would require
// Cloud Functions, which need the paid Blaze plan). Firestore rules read this
// same field via get() to enforce access, so the client cannot drift.

// Internal display-name map (used by toUIMember below). Not exported — no
// other module needs it, and keeping it module-private prevents dead exports.
const DISPLAY_ROLE = {
  super_user: 'Super User',
  project_manager: 'Team Leader',
  team_member: 'Team Member'
};

// Display name -> stored snake_case role (used by the admin role controls).
// 'Project Manager' is kept as a legacy alias for 'Team Leader' — both map to
// the same stored role, so old data/admin controls never break.
export const ROLE_TO_SNAKE = {
  'Super User': 'super_user',
  'Project Manager': 'project_manager',
  'Team Leader': 'project_manager',
  'Team Member': 'team_member'
};

export const toUIMember = (id, data) => ({
  id,
  name: data.name || 'Unknown',
  email: data.email || '',
  role: DISPLAY_ROLE[data.role] || data.role || 'Team Member',
  // 'photo' is the modern field (self-served avatar via updateMemberProfile);
  // 'avatarUrl' is the legacy seed field — prefer the newer one.
  photo: data.photo || data.avatarUrl || '/profile-pic.png',
  badges: data.badges || [],
  ratingHistory: data.ratingHistory || [],
  status: data.status || 'active',
  team: data.team || '',
  teamId: data.teamId || '',
  deletedAt: data.deletedAt || null,
  // Stashed at soft-delete so a later restore (from the Removed Members
  // section, whose snapshot has team cleared) can bring the team back.
  previousTeam: data.previousTeam || '',
  previousTeamId: data.previousTeamId || ''
});

export const toUITeam = (id, data) => ({
  id,
  name: data.name || id,
  description: data.description || '',
  managerUid: data.managerUid || null,
  managerName: data.managerName || ''
});

// How long a soft-deleted member's record is kept before it is purged.
export const REMOVED_TTL_DAYS = 30;

// deletedAt is a Firestore Timestamp; returns true when it's older than ttlDays.
export const isRemovedExpired = (member, ttlDays = REMOVED_TTL_DAYS) => {
  const at = member?.deletedAt;
  if (!at || !at.toDate) return false;
  return at.toDate().getTime() < Date.now() - ttlDays * 24 * 60 * 60 * 1000;
};

export const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
