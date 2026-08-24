/**
 * Seed the Firebase emulators with the personas from src/data/initialData.js.
 *
 * The project runs on the free Firebase Spark plan — NO Cloud Functions — so
 * roles live in teamMembers/{uid}.role (not custom claims, which would require
 * functions). This script:
 *   - creates (or reuses) a Firebase Auth user per member (email + password)
 *   - writes a teamMembers/{uid} doc with the member's role + display fields
 *   - writes a userSecurityConfig/{uid} doc (PIN/lock preferences)
 *   - writes the orgSecurityConfig/admin bootstrap doc (admin email), which the
 *     signup rules use to decide who may claim super_user
 *
 * Run from the project root while the emulators are up:
 *   npm run seed          # idempotent — merge into whatever is there
 *   npm run seed:reset    # wipe Firestore first, then seed (used by `npm test`
 *                         # so the rules suite's clearFirestore() is followed by
 *                         # a pristine, personas-only state)
 *
 * Note: admin.* calls go to the LOCAL emulators because the FIREBASE_AUTH_EMULATOR_HOST /
 * FIRESTORE_EMULATOR_HOST env vars are set here — nothing touches production.
 */
import admin from 'firebase-admin';
import { INITIAL_TEAM, TEAMS } from '../src/data/initialData.js';
import { loadAvatarDataUrls, resolvePhoto } from './profilePhotos.mjs';

process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

admin.initializeApp({ projectId: 'monitoring-dashboard-c25fe' });

// Map display roles from initialData.js to the snake_case role stored in Firestore.
const roleFor = (role) => {
  if (role === 'Super User') return 'super_user';
  if (role === 'Team Leader' || role === 'Project Manager') return 'project_manager';
  return 'team_member';
};

const RESET = process.argv.includes('--reset');

async function main() {
  if (RESET) {
    // The rules test suite calls env.clearFirestore() between tests, which wipes
    // the seeded data and leaves test leftovers behind. Wipe everything the app
    // uses, then rebuild it from INITIAL_TEAM so the end state is exactly the
    // personas — no test docs, no stale members.
    console.log('--reset: wiping Firestore collections before seeding...');
    const firestore = admin.firestore();
    const collections = ['teamMembers', 'tasks', 'activities', 'notifications', 'auditLogs', 'userSecurityConfig', 'orgSecurityConfig', 'teams', 'pendingMembers'];
    for (const name of collections) {
      await firestore.recursiveDelete(firestore.collection(name));
    }
    console.log('--reset: wiped. Seeding fresh...\n');
  }

  // Base64 avatars (256x256, strict 1:1) — same pipeline the app writes.
  const avatarMap = await loadAvatarDataUrls();

  const results = [];
  for (const member of INITIAL_TEAM) {
    let user;
    try {
      user = await admin.auth().createUser({
        email: member.email,
        password: member.password,
        displayName: member.name
      });
      results.push({ email: member.email, action: 'created', uid: user.uid });
    } catch (e) {
      if (e.code === 'auth/email-already-exists') {
        user = await admin.auth().getUserByEmail(member.email);
        results.push({ email: member.email, action: 'reused-existing', uid: user.uid });
      } else {
        throw e;
      }
    }

    const role = roleFor(member.role);
    results[results.length - 1].role = role;

    const photoDataUrl = resolvePhoto(member.photo, avatarMap) || '/profile-pic.png';
    await admin.firestore().collection('teamMembers').doc(user.uid).set({
      uid: user.uid,
      name: member.name,
      email: member.email,
      role,
      team: member.team || '',
      teamId: member.teamId || '',
      photo: photoDataUrl,
      avatarUrl: photoDataUrl,
      badges: member.badges || [],
      ratingHistory: [],
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    }, { merge: true });

    await admin.firestore().collection('userSecurityConfig').doc(user.uid).set({
      uid: user.uid,
      pinHash: null,
      autoLockMinutes: 10,
      isWatermarkEnabled: true,
      isPrivacyModeDefault: false,
      updatedAt: new Date()
    }, { merge: true });
  }

  // Team layer: seed the teams collection (names, descriptions, managers).
  // Resolve manager uids from the member email -> auth uid map built above.
  const emailToUid = {};
  for (const r of results) emailToUid[r.email] = r.uid;
  for (const team of TEAMS) {
    const managerUid = emailToUid[team.managerEmail] || null;
    const managerName = INITIAL_TEAM.find(m => m.email === team.managerEmail)?.name || '';
    await admin.firestore().collection('teams').doc(team.id).set({
      id: team.id,
      name: team.name,
      description: team.description || '',
      managerUid,
      managerName,
      createdAt: new Date(),
      updatedAt: new Date()
    }, { merge: true });
  }
  console.log(`\nSeeded ${TEAMS.length} teams: ${TEAMS.map(t => t.name).join(', ')}.`);

  // Bootstrap doc for the signup rules: this email may claim super_user.
  const boss = INITIAL_TEAM.find(m => roleFor(m.role) === 'super_user');
  if (boss) {
    await admin.firestore().collection('orgSecurityConfig').doc('admin').set({
      email: boss.email,
      updatedAt: new Date()
    }, { merge: true });
    console.log(`Admin bootstrap: ${boss.email} signs up as super_user (orgSecurityConfig/admin).`);
  }

  console.log('\nSeeded users:');
  for (const r of results) {
    console.log(`  ${r.action.padEnd(18)} ${r.email.padEnd(32)} role=${r.role}  uid=${r.uid}`);
  }

  // --- Verify pass: read back the ACTUAL state (teamMembers roles + docs). ---
  console.log('\nVerification (actual emulator state):');
  const { users } = await admin.auth().listUsers(1000);
  let docs = { teamMembers: 0, userSecurityConfig: 0 };
  for (const u of users) {
    const tm = await admin.firestore().collection('teamMembers').doc(u.uid).get();
    const sc = await admin.firestore().collection('userSecurityConfig').doc(u.uid).get();
    if (tm.exists) docs.teamMembers++;
    if (sc.exists) docs.userSecurityConfig++;
    console.log(`  ${u.email.padEnd(32)} role=${String(tm.exists ? tm.data().role : 'NO DOC').padEnd(15)} teamMemberDoc=${tm.exists} securityDoc=${sc.exists}`);
  }
  const adminDoc = await admin.firestore().collection('orgSecurityConfig').doc('admin').get();
  console.log(`\nAuth users: ${users.length} | teamMembers docs: ${docs.teamMembers} | userSecurityConfig docs: ${docs.userSecurityConfig} | admin bootstrap: ${adminDoc.exists}`);
  console.log('Done.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
