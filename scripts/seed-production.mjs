/**
 * Seed the PRODUCTION Firebase project with the personas from
 * src/data/initialData.js (members + teams).
 *
 * DIFFERS FROM seed-emulators.mjs ON PURPOSE:
 *   - NO emulator env vars are set — this talks to the REAL project. It refuses
 *     to run if FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST are set
 *     (belt + braces against a wipe of the wrong database).
 *   - Idempotent: existing auth users are reused (their docs are merged), so
 *     re-running never duplicates or breaks anything.
 *   - Does NOT overwrite `orgSecurityConfig/admin` if it already exists — the
 *     bootstrap email you configured in the console stays authoritative. It is
 *     only created when missing (defaulting to the seed's super user email).
 *   - Never prints passwords.
 *
 * Run it with a service account key (admin SDK credentials):
 *   GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json npm run seed:prod
 *
 * Then DELETE serviceAccount.json — it is a privileged credential.
 * (It is already gitignored via `serviceAccount*.json`.)
 */
import admin from 'firebase-admin';
import { INITIAL_TEAM, TEAMS } from '../src/data/initialData.js';
import { loadAvatarDataUrls, resolvePhoto } from './profilePhotos.mjs';

// Hard refuse emulator-mode — this script must never hit the emulators.
for (const v of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST']) {
  if (process.env[v]) {
    console.error(`Refusing to run: ${v} is set (${process.env[v]}) — this script targets PRODUCTION.`);
    process.exit(1);
  }
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error('Missing credentials: set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON path.');
  process.exit(1);
}

const app = admin.initializeApp({ credential: admin.credential.applicationDefault() });
// Resolve the project id from the credentials file when the SDK didn't populate
// app.options.projectId (ADC): the log line is the safety signal for which
// project is about to be written to.
let projectId = app.options.projectId || null;
if (!projectId && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  try {
    const fs = await import('node:fs');
    projectId = JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8')).project_id || null;
  } catch { /* non-fatal */ }
}
console.log(`Seeding PRODUCTION project: ${projectId || 'UNKNOWN — check credentials'}\n`);

// Map display roles from initialData.js to the snake_case role stored in Firestore.
const roleFor = (role) => {
  if (role === 'Super User') return 'super_user';
  if (role === 'Team Leader' || role === 'Project Manager') return 'project_manager';
  return 'team_member';
};

async function main() {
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

  // Teams collection (names, descriptions, managers) with manager uid resolution.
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
  console.log(`Seeded ${TEAMS.length} teams: ${TEAMS.map(t => t.name).join(', ')}.`);

  // Bootstrap doc: only create if missing — the console-configured admin email wins.
  const adminDoc = await admin.firestore().collection('orgSecurityConfig').doc('admin').get();
  if (!adminDoc.exists) {
    const boss = INITIAL_TEAM.find(m => roleFor(m.role) === 'super_user');
    if (boss) {
      await admin.firestore().collection('orgSecurityConfig').doc('admin').set({
        email: boss.email,
        updatedAt: new Date()
      });
      console.log(`Admin bootstrap created: ${boss.email} may claim super_user.`);
    }
  } else {
    console.log(`Admin bootstrap already exists (${adminDoc.data().email}) — left untouched.`);
  }

  console.log('\nSeeded users (passwords never printed):');
  for (const r of results) {
    console.log(`  ${r.action.padEnd(18)} ${r.email.padEnd(32)} role=${r.role}`);
  }

  // Verification pass: read back actual production state.
  console.log('\nVerification (actual production state):');
  const { users } = await admin.auth().listUsers(1000);
  let docs = { teamMembers: 0, userSecurityConfig: 0 };
  for (const u of users) {
    const tm = await admin.firestore().collection('teamMembers').doc(u.uid).get();
    const sc = await admin.firestore().collection('userSecurityConfig').doc(u.uid).get();
    if (tm.exists) docs.teamMembers++;
    if (sc.exists) docs.userSecurityConfig++;
  }
  const teamsSnap = await admin.firestore().collection('teams').get();
  console.log(`Auth users: ${users.length} | teamMembers docs: ${docs.teamMembers} | userSecurityConfig docs: ${docs.userSecurityConfig} | teams: ${teamsSnap.size} | admin bootstrap: ${adminDoc.exists}`);
  console.log('Done.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
