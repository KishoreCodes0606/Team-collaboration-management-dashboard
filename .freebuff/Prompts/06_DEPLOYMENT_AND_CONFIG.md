# 06 — Deployment & Configuration

## 1. Firebase project setup (one-time, manual, before agent runs)

1. Create a Firebase project in the console (or `firebase projects:create`).
2. Enable: Authentication (Email/Password provider at minimum), Cloud
   Firestore (production mode, pick a region close to your users), Cloud
   Functions, Hosting.
3. Upgrade to the **Blaze (pay-as-you-go) plan** — required for Cloud
   Functions to make outbound calls at all, but at this app's scale (small
   team, low request volume) real cost should stay within or just above the
   free tier allotments.

## 2. `firebase.json`

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  "functions": {
    "source": "functions",
    "runtime": "nodejs20"
  },
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "emulators": {
    "auth": { "port": 9099 },
    "firestore": { "port": 8080 },
    "functions": { "port": 5001 },
    "hosting": { "port": 5000 },
    "ui": { "enabled": true }
  }
}
```

## 3. Environment variables (client)

Vite reads `VITE_`-prefixed vars from `.env.local` (gitignored). Client-side
Firebase config is not secret (it's an app identifier, not a credential),
but keep it in env vars for easy per-environment (emulator vs prod)
switching:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_USE_EMULATORS=true   # set false for production build
```

`src/services/firebase.js` should check `VITE_USE_EMULATORS` and, if true,
call `connectAuthEmulator`, `connectFirestoreEmulator`,
`connectFunctionsEmulator` against localhost ports matching `firebase.json`.

## 4. Rules testing

Use `@firebase/rules-unit-testing` against the Firestore emulator to assert
every allow/deny branch in `02_DATA_MODELS.md §9` — e.g.:
- team_member cannot write another user's task
- team_member cannot write `review` on their own task
- non-super_user cannot read `auditLogs`
- client write attempt to `auditLogs` is always rejected
- client cannot modify `pinHash` via `userSecurityConfig` update

This test suite should live at `functions/test/firestore.rules.test.js` (or
project-root `test/`) and run via `firebase emulators:exec "npm test"`.

## 5. CI/CD (optional, recommended once stable)

GitHub Actions workflow, triggered on push to `main`:
```yaml
- npm ci
- npm run build
- firebase deploy --only hosting,functions,firestore --token "$FIREBASE_TOKEN"
```
`FIREBASE_TOKEN` (or a service-account JSON for `GOOGLE_APPLICATION_CREDENTIALS`)
stored as a repo secret — never commit it.

## 6. Cost/scale sanity check

At a "small internal team" scale (a handful of users, tens of tasks/day,
occasional SEO tool runs), expected usage sits comfortably within Firebase's
free Spark-tier-equivalent quotas even on Blaze billing:
- Firestore: reads/writes/deletes are the dominant cost; real-time
  listeners count as one read per changed document per active listener, not
  per poll — cheaper than a polling REST API would be at this scale.
- Cloud Functions: only the security-sensitive/trigger operations listed in
  `04_BACKEND_API_SPEC.md` invoke functions; everything else is direct
  client-Firestore traffic, which doesn't consume function invocations.
- Hosting: static asset serving, effectively free at this scale.

No further cost engineering (caching layers, CDN tuning, etc.) is warranted
until real usage data suggests otherwise — keep it simple.
