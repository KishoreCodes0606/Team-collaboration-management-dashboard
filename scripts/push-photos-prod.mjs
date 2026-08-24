/**
 * One-off: push the seeded base64 photos (256x256, strict 1:1) onto the
 * existing production member docs that were seeded before the base64 feature.
 *
 * Runs WITHOUT a service account — authenticates as the super user via the
 * Identity Toolkit REST API and patches each teamMembers doc through the
 * Firestore REST API (super users may write any member doc per the rules).
 * Never prints tokens or photo data.
 */
import fs from 'node:fs';
import { INITIAL_TEAM } from '../src/data/initialData.js';
import { loadAvatarDataUrls, resolvePhoto } from './profilePhotos.mjs';

const PROJECT = 'monitoring-dashboard-c25fe';
const key = fs.readFileSync('.env.production', 'utf8').match(/VITE_FIREBASE_API_KEY=(\S+)/)?.[1];
if (!key) { console.error('No API key in .env.production'); process.exit(1); }

const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

async function main() {
  const avatarMap = await loadAvatarDataUrls();
  const emails = new Map(INITIAL_TEAM.map((m) => [m.email.toLowerCase(), m]));

  // 1. Sign in as super user (boss@company.com from initialData).
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'boss@company.com', password: 'boss123', returnSecureToken: true }),
    },
  );
  const auth = await res.json();
  if (auth.error) { console.error('Sign-in failed:', auth.error.message); process.exit(1); }
  const headers = { Authorization: `Bearer ${auth.idToken}` };

  // 2. List all member docs.
  const list = await fetch(`${base}/teamMembers?pageSize=300`, { headers });
  const { documents = [] } = await list.json();
  console.log(`member docs: ${documents.length}`);

  let updated = 0, skipped = 0;
  for (const doc of documents) {
    const uid = doc.name.split('/').pop();
    const email = (doc.fields?.email?.stringValue || '').toLowerCase();
    const member = emails.get(email);
    if (!member) { console.log(`  skip ${uid.slice(0, 6)} (${email}) — not in initialData`); skipped++; continue; }
    const photo = resolvePhoto(member.photo, avatarMap) || '/profile-pic.png';
    const patch = await fetch(`${base}/teamMembers/${uid}?updateMask.fieldPaths=photo&updateMask.fieldPaths=avatarUrl`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          photo: { stringValue: photo },
          avatarUrl: { stringValue: photo },
        },
      }),
    });
    if (patch.ok) { updated++; console.log(`  ok ${uid.slice(0, 6)} ${member.name}`); }
    else { console.error(`  FAIL ${uid.slice(0, 6)} ${member.name}: ${patch.status} ${(await patch.text()).slice(0, 200)}`); }
  }
  console.log(`\nupdated ${updated}, skipped ${skipped}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
