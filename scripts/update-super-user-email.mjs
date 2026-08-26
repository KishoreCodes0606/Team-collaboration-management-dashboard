/**
 * Update super user email in production.
 * Run: GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json node scripts/update-super-user-email.mjs
 */

import admin from 'firebase-admin';
import { readFileSync } from 'fs';

const NEW_EMAIL = 'tarunnigam4696@gmail.com';
const OLD_EMAIL = 'boss@company.com';

async function main() {
  // Initialize with service account
  const serviceAccount = JSON.parse(readFileSync('serviceAccount.json', 'utf8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id
  });

  const auth = admin.auth();
  const db = admin.firestore();

  console.log(`Updating super user email: ${OLD_EMAIL} → ${NEW_EMAIL}`);

  // 1. Find the user by old email
  let user;
  try {
    user = await auth.getUserByEmail(OLD_EMAIL);
    console.log(`Found user: ${user.uid}`);
  } catch (e) {
    console.error(`User with email ${OLD_EMAIL} not found`);
    process.exit(1);
  }

  // 2. Update Firebase Auth email
  try {
    await auth.updateUser(user.uid, { email: NEW_EMAIL });
    console.log('✓ Firebase Auth email updated');
  } catch (e) {
    console.error('Failed to update Auth email:', e.message);
    process.exit(1);
  }

  // 3. Update orgSecurityConfig/admin bootstrap doc
  try {
    await db.collection('orgSecurityConfig').doc('admin').set({
      email: NEW_EMAIL,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    console.log('✓ orgSecurityConfig/admin updated');
  } catch (e) {
    console.error('Failed to update orgSecurityConfig:', e.message);
    process.exit(1);
  }

  // 4. Update teamMembers doc
  try {
    await db.collection('teamMembers').doc(user.uid).set({
      email: NEW_EMAIL,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    console.log('✓ teamMembers doc updated');
  } catch (e) {
    console.error('Failed to update teamMembers:', e.message);
    process.exit(1);
  }

  // 5. Verify
  const updatedUser = await auth.getUserByEmail(NEW_EMAIL);
  const adminDoc = await db.collection('orgSecurityConfig').doc('admin').get();
  const memberDoc = await db.collection('teamMembers').doc(user.uid).get();

  console.log('\n--- Verification ---');
  console.log(`Auth email: ${updatedUser.email}`);
  console.log(`admin doc email: ${adminDoc.data()?.email}`);
  console.log(`member doc email: ${memberDoc.data()?.email}`);
  console.log('\nDone. The super user can now sign in with the new email.');
}

main().catch(console.error);