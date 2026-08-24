#!/usr/bin/env node
/**
 * Prebuild guard — blocks `npm run build` from shipping a broken production
 * bundle. Vite inlines VITE_* env vars at build time, and `.env.local` (the
 * emulator dev file, VITE_USE_EMULATORS=true + placeholder keys) is loaded for
 * builds too. A bare `firebase deploy` after a local `npm run build` would
 * therefore ship an app that dials http://127.0.0.1:9099 / :8080.
 *
 * The fix: fill `.env.production` (committed) with the REAL Firebase web-app
 * config and VITE_USE_EMULATORS=false. Vite gives `.env.production` priority
 * over `.env.local` in production builds, and this script hard-fails if the
 * result would still be emulator-mode or contain placeholder values.
 *
 * Run automatically via the `prebuild` npm script. Exit 1 = do not deploy.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Vite env-file priority for mode=production (highest last in this list, so the
// later entries win the merge): .env.production  <  .env.production.local
const files = ['.env.production', '.env.production.local'];

const parse = (file) => {
  const abs = path.join(root, file);
  if (!fs.existsSync(abs)) return {};
  const env = {};
  for (const raw of fs.readFileSync(abs, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    env[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return env;
};

// Merge so .env.production.local overrides .env.production (mimics Vite),
// and process.env (e.g. CI secrets) wins over everything — Vite never
// overwrites an already-set environment variable.
let env = {};
for (const f of files) env = { ...env, ...parse(f) };
for (const k of Object.keys(process.env)) {
  if (k.startsWith('VITE_')) env[k] = process.env[k];
}
// For error messages, remember the source that actually supplied a value.
const sourceOf = (k) => {
  if (process.env[k] !== undefined) return 'process.env'; // (CI secrets)
  for (const f of [...files].reverse()) { if (parse(f)[k] !== undefined) return f; }
  return null;
};

const missing = (k) => env[k] === undefined || env[k] === '';
const PASTE = /paste_|xxxx|your-project|placeholder|emulator|\.\.\./i;
const isPlaceholder = (k, v) => {
  if (k === 'VITE_FIREBASE_API_KEY') return v.length < 20 || PASTE.test(v);
  if (k === 'VITE_FIREBASE_AUTH_DOMAIN') return PASTE.test(v) || /example/i.test(v);
  if (k === 'VITE_FIREBASE_PROJECT_ID') return PASTE.test(v) || /example/i.test(v);
  if (k === 'VITE_FIREBASE_STORAGE_BUCKET') return PASTE.test(v) || /example/i.test(v);
  if (k === 'VITE_FIREBASE_MESSAGING_SENDER_ID') return /^0+$/.test(v) || /1234567890/.test(v) || PASTE.test(v);
  if (k === 'VITE_FIREBASE_APP_ID') return /^1:0+:web:/i.test(v) || PASTE.test(v) || /1234567890/.test(v);
  return false;
};

const problems = [];

if (missing('VITE_USE_EMULATORS') || env.VITE_USE_EMULATORS !== 'false') {
  problems.push(
    `VITE_USE_EMULATORS must be 'false' in ${files.join(' or ')} — ` +
    `it is '${env.VITE_USE_EMULATORS ?? '(missing)'}' (from ${sourceOf('VITE_USE_EMULATORS')}). ` +
    `With emulator mode on, the deployed app would dial http://127.0.0.1:9099 / :8080 and break.`
  );
}

for (const k of [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID'
]) {
  if (missing(k)) {
    problems.push(`${k} is missing from ${files.join(' / ')}.`);
  } else if (isPlaceholder(k, env[k])) {
    problems.push(`${k} looks like a placeholder ('${env[k]}', from ${sourceOf(k)}). ` +
      `Paste the real value from Firebase console → Project settings → Your apps → your web app.`);
  }
}

if (problems.length) {
  console.error('\n❌ DEPLOYMENT BLOCKED — production env is not ready:\n');
  for (const p of problems) console.error(`  • ${p}`);
  console.error(`
Fix: create ${files[1]} at the project root with the REAL Firebase web config:

  VITE_FIREBASE_API_KEY=AIza...
  VITE_FIREBASE_AUTH_DOMAIN=<project>.firebaseapp.com
  VITE_FIREBASE_PROJECT_ID=<project>
  VITE_FIREBASE_STORAGE_BUCKET=<project>.appspot.com
  VITE_FIREBASE_MESSAGING_SENDER_ID=<sender id>
  VITE_FIREBASE_APP_ID=1:<id>:web:<hash>
  VITE_USE_EMULATORS=false

(Optionally use ${files[0]} — gitignored — to keep the values out of git.)
Then run npm run build again. See DEPLOYMENT.md §2.\n`);
  process.exit(1);
}

console.log('✓ Production env OK: emulators off, real Firebase config present.');
