# 🚀 Deployment — TN AI OS (Firebase Hosting + Firestore, **free Spark plan**)

This app deploys as **one Firebase project** with **no Cloud Functions** — it runs
entirely on the **free Spark (no-cost) plan**. The Vite React frontend is served by
Firebase Hosting; the backend is Firestore Security Rules + Firebase Auth + Firestore
itself. Everything ships with a single `firebase deploy`.

- Firebase project: **`monitoring-dashboard-c25fe`** (see `.firebaserc`) — ⚠️ see "Current state" below
- Frontend: React + Vite → static build in `dist/`
- Backend: `firestore.rules` + `firestore.indexes.json` only (no `functions/` directory)

---

## ✅ Current state (Aug 2026)

**This project is deployed and live.**

- **Site:** https://monitoring-dashboard-c25fe.web.app (Firebase Hosting, Spark plan)
- **Firestore:** `(default)` database, **standard edition**, region **asia-south1** —
  `firestore.rules` + all indexes deployed
- **Auth:** Email/Password enabled
- **Web app:** `tn-nexora` registered; real config in `.env.production`
- **Admin bootstrap:** `orgSecurityConfig/admin` doc → email = the owner account, so
  the first signup with that email becomes `super_user`
- **Workflow for future deploys:** `npm run build && firebase deploy` (the prebuild
  guard blocks emulator-mode/placeholder builds — see §2).
- **Spark plan is enough** — no Blaze upgrade, no billing account required. Firestore
  on Spark has free-tier quotas (reads/writes/storage) that comfortably cover this
  small-team app.

---

## 0. Prerequisites

- Node 20+ (this repo was built with Node 22)
- Firebase CLI (`firebase-tools` v15+)

```bash
# install Firebase CLI globally (one-time)
npm install -g firebase-tools

# check it works
firebase --version
```

---

## 1. One-time Firebase console setup (manual)

1. **Project** — create one in the [Firebase console](https://console.firebase.google.com/)
   or reuse an existing one. If you use a different project than the default, update
   `.firebaserc`:
   ```json
   { "projects": { "default": "your-project-id" } }
   ```
2. **Authentication** — enable the **Email/Password** provider
   (Build → Authentication → Sign-in method). `LoginPage.jsx` signs users up/in with
   email + password.
3. **Firestore** — create a database in **production mode** and pick a region close
   to your users (Build → Firestore Database → Create database).
4. **Web app** — register a web app (Project settings → Your apps → Add app → Web).
   Copy the `firebaseConfig` snippet — you need its values for step 2 below.
5. **Admin bootstrap doc** — create ONE document so the first signup becomes the
   super user (see step 5 for why): Firestore → `orgSecurityConfig` collection →
   document id **`admin`** with a single field `email` = **your admin email**.
   (The emulator seed script does this for you locally; in production it's a
   one-time console click.)

---

## 2. Client configuration: `.env.production` (deploy) vs `.env.local` (dev)

The client reads Firebase config from `VITE_`-prefixed env vars
(`src/services/firebase.js`). **Vite inlines these at build time**, so the right file
must exist *before* `npm run build`. Without it the deployed app crashes at startup.

There are TWO env files — this split is load-bearing:

- **`.env.local` (gitignored, dev)** — `VITE_USE_EMULATORS=true` + placeholder keys.
  `vite dev` uses it against the local emulators; placeholder keys are fine there.
- **`.env.production` (committed, deploy)** — `VITE_USE_EMULATORS=false` + the REAL
  Firebase web config. Vite gives `.env.production` priority over `.env.local` in
  production builds, so `npm run build` can never accidentally ship emulator mode.

A committed `.env.production` already exists in the repo with the real project
identifiers (`monitoring-dashboard-c25fe`) and three placeholders to fill:

```bash
# .env.production — from Firebase console → Project settings → Your apps → your web app
VITE_FIREBASE_API_KEY=AIza...        # ← paste real value
VITE_FIREBASE_AUTH_DOMAIN=monitoring-dashboard-c25fe.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=monitoring-dashboard-c25fe
VITE_FIREBASE_STORAGE_BUCKET=monitoring-dashboard-c25fe.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890   # ← paste real value
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef... # ← paste real value
VITE_USE_EMULATORS=false
```

> ⛔ **The build is guarded**: `npm run build` runs `scripts/check-prod-env.mjs`
> first and **fails** if `VITE_USE_EMULATORS` isn't `false` or any key is still a
> placeholder. A deploy build with emulator config (which would dial
> `127.0.0.1:9099/8080` in production) or fake keys is therefore impossible to ship
> by accident. If you'd rather keep the real values out of git, copy `.env.production`
> to `.env.production.local` (gitignored via `*.local`) and fill it — the guard
> checks that file first.
>
> These Firebase web config values are app identifiers, not secrets (they ship in
> the client bundle regardless); keeping them out of git is hygiene, not security.

---

## 3. Local verification (before deploying)

```bash
# 1) frontend deps (root)
npm install

# 2) build the frontend → dist/
npm run build

# 3) run the local emulator suite (Auth + Firestore + Hosting — no Functions)
firebase emulators:start
# with VITE_USE_EMULATORS=true in .env.local, open http://localhost:5000

# 4) pre-seed the emulator with the team personas (idempotent)
npm run seed

# 4b) unit tests — pure helpers + service layer against an in-memory Firestore
# mock (date keys, display formatting, team model, security masks, attendance
# punch clock, task submit/review, team reassign/restore, invites, PIN, auth).
# No emulators needed — runs anywhere, in seconds.
npm run test:unit

# 5) full test cycle — unit suite first, then the security-rules suite (every
# allow/deny branch in firestore.rules). One-shot clean-room run: spins up its
# own auth+firestore emulators, runs the suite, auto re-seeds (`npm run
# seed:reset`), then tears down. No pre-started suite needed — CI-safe.
npm run test:ci
```

> If the emulator suite is already running (step 3), just run `npm test` directly —
> it runs the suite against the live emulators and re-seeds them afterwards.
> Either way the tests wipe Firestore between cases, so the auto-reseed (`npm run
> seed:reset`) is what leaves the emulator with the pristine personas, never test
> leftovers. (The exec includes auth so the re-seed can reach the auth emulator.)

---

## 4. Deploy to production

Log in once per machine:

```bash
firebase login
firebase projects:list   # confirm monitoring-dashboard-c25fe is available
```

### Full deploy (frontend + rules + indexes)

```bash
npm run build                      # always rebuild first — Hosting serves dist/
firebase deploy
```

### Staged deploy (if you want to ship parts separately)

```bash
# frontend only (must run after npm run build)
firebase deploy --only hosting

# firestore security rules + indexes
firebase deploy --only firestore:rules,firestore:indexes
```

On success Firebase prints the live URL, e.g.
`https://monitoring-dashboard-c25fe.web.app`.

---

## 5. First user & roles (no Cloud Functions — roles live in Firestore)

There are **no Cloud Functions** on the Spark plan, so roles are **not custom claims**:
each user's role is the `role` field on their `teamMembers/{uid}` document, and
Firestore Security Rules read it via `get()` on every access check.

1. **Before the first signup**, create the `orgSecurityConfig/admin` doc from step 1.5.
2. Open the hosted URL and **sign up** with the admin email + a password. The client
   writes your `teamMembers` doc with `role: "super_user"` because your email matches
   the admin doc (the rules enforce this — a normal signup is forced to `team_member`
   and can never self-promote).
3. Everyone else who signs up becomes `team_member`.
4. **If you skipped the admin doc:** the first signup still works but lands as
   `team_member`. Create `orgSecurityConfig/admin` with your email, then have a
   super user (or the console) set your member doc's role to `super_user`.

### Seeding the team into production (members + teams)

The personas in `src/data/initialData.js` (11 members, 3 teams, real Auth
credentials) can be pushed to the LIVE project with the admin SDK:

```bash
# 1) download a service account key: Project settings → Service accounts → Generate new private key
#    save it as serviceAccount.json in the project root (gitignored)
GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json npm run seed:prod
# 2) DELETE serviceAccount.json — privileged credential, regenerate anytime
```

The script is idempotent (existing Auth users are reused, docs merge), refuses
to run with emulator env vars set, never prints passwords, and does NOT touch an
existing `orgSecurityConfig/admin` doc (your console-configured bootstrap wins).
It seeds members + teams only — tasks/activities start empty.

### Super User Admin Console

Super users get a dedicated **ADMIN CONSOLE** (sidebar section, distinct from regular
management views):

- **Command Center** — org-wide telemetry: workforce count, role distribution,
  task pipeline, pending invites, member spotlight, and the live audit stream.
- **Members Directory** — table of every account with search + role filters;
  change any member's role, **move members between teams** (inline team select),
  deactivate/reactivate accounts, or remove them, all enforced by Firestore
  rules (super-user only).
- **Member removal lifecycle** — removing a member is a **soft delete**
  (`status: 'deleted'`, team cleared, original team stashed on the doc): the
  member vanishes from every list but stays restorable. A 10-second **Undo**
  toast (also `Ctrl/Cmd+Z`) restores them instantly. Past that, the **Removed
  Members** section of the directory lets a super user **Restore** (brings the
  team back) or **Purge permanently** (confirmation required) any removed
  member. Retention is **30 days**: whenever a super user session opens the
  console, any removed member past the TTL is purged automatically (there are
  no Cloud Functions on Spark, so this runs on real usage rather than a cron).
  Purging deletes the `teamMembers` doc; the person's Auth account and
  `userSecurityConfig` doc remain (config docs are undeletable by design), but
  with no member record they lose all access.
- **Teams** — create teams (name + manager), reassign managers, view rosters,
  and delete teams. Deleting a team with members opens a destination picker:
  members are moved to another team (or unassigned) and the team is deleted in
  ONE atomic batch, so nobody is ever stranded with a dangling `teamId`. The
  `teams` collection is the source of truth for team names; member docs
  reference it via `teamId`.

### Team Layer (privacy between teams)

Every level below the super admin is grouped into teams, and **all access is
scoped to the user's own team** — enforced in `firestore.rules`, not just the UI:

- `teams/{teamId}` — super user administers; everyone else can read only their
  own team's doc.
- `teamMembers`, `tasks`, and `activities` all carry `teamId`. Reads allow
  `super_user` (everything) or `teamId == my teamId` (everyone else). A manager
  sees and manages only their own team's members/tasks; a member sees only their
  own team's data (and can only update tasks assigned to them).
- Task creation is integrity-checked: a manager's task must belong to their own
  team AND the assignee must belong to that team (no cross-team assignment).
- Registration is team-safe: an uninvited signup lands with `teamId: ''` (sees
  nothing until a super user assigns them), and an invite activation can only
  claim the invite's team — never another team's.
- Seed teams: **Management** (boss), **Lead SEO Core** (Utsav + Daksh/Suman/
  Muskan/Nandani), **Team CRM** (Koustav + Prem/Akash/Mansi/Sana).
- **Add Member (invites)** — since the Spark plan has no server-side way to mint
  an Auth account for someone else, the admin creates an **invite** with the
  member's name, email, role, team, and a one-time passcode (stored in the
  `pendingMembers` collection). The member then **activates** on the login page
  ("New member? Activate your account…") with that email + passcode — the app
  consumes the invite and applies the invited role/name/team. Invites are
  super-user-writable only; a normal signup is always forced to `team_member`
  and can never self-promote.
- **Member Inspector** — per-user observation page: role control, task/rating
  stats, and tabs for Tasks, Ratings, Activity, Security, and Audit Trail.

### Attendance & Working Hours (punch clock, Spark-friendly)

Members check in/out each day; breaks are tracked automatically and subtracted
at check-out, so only **active** work hours are recorded:

- **Data model** — one doc per member per day: `attendance/{date_uid}` with
  `uid`, `date`, `teamId`, `checkInAt`, `checkOutAt`, `lockedMinutes`,
  `activeMinutes`. The docId being exactly `date_uid` makes a second check-in
  for the same day structurally impossible (it's an update, not a create), and
  `addDoc` auto-IDs can't mint a duplicate.
- **Day rollover** — the working day resets at **4:00 AM local time**; a session
  started at 2 AM belongs to the previous day. A reload resumes the open session
  from its existing doc rather than creating a second one.
- **Breaks = locked time** — locking the session (PIN lock / manual lock) pauses
  the clock. On unlock, the elapsed locked minutes are written incrementally to
  the doc (`lockedMinutes`), so a crash/refresh never loses them. At check-out,
  `activeMinutes = (checkOutAt − checkInAt) − lockedMinutes`.
- **Auto check-out (best-effort)** — tab hidden / closing with an open session
  fires a fire-and-forget check-out. (Not reliable on mobile — documented
  limitation, free on Spark.)
- **Rules** — create is self-only + **member-role-only** (leaders and super
  users observe but never punch the clock — `isMember()`), today-only + exact
  docId (structural one-per-day); reads are self, super user, or
  `inMyTeam(teamId)` (which is what makes manager/super team observation
  possible); update is self or super user; delete is super user only. The read
  rule short-circuits `resource == null` so the pre-check-in `getDoc` on a
  missing doc succeeds.
- **History browsing** — the Analytics calendar has ◀ ▶ month navigation
  (clamped to the current month going forward). Visiting past months only
  READS existing docs — no writes, no storage growth — so it's free against the
  Spark read budget (~110 docs per team-month view vs 50,000 reads/day).
- **Role-scoped dashboards** — attendance is **team-member level only**: the
  check-in/check-out control and the member's own month grid appear only on
  team member dashboards. Team leaders and the super user never check in; they
  observe.
- **Excused absences** — leaders (own team) and the super user (any team) can
  mark a member's missed day as excused by clicking it in the individual
  drill-down grid: it creates `attendance/{date_uid}` with `excused: true` and
  NO check-in fields (so leaders still can't punch the clock and no fake hours
  can ride along). Excused days render amber (E) in the grids/heatmap and drop
  out of the attendance-% denominator — a marked absence doesn't count against
  the member. Clicking an excused day again removes it (manager may only
  delete excused docs; real punch records stay super-user-only).
- **Observation (leaders/super)** — the Analytics page shows a member × day
  heatmap and a per-member attendance % / hours / task-completion table, plus a
  **member dropdown** to drill into any individual member's month grid and
  stats. Managers are rules-scoped to their own team; super users get a team
  dropdown (all teams) that re-scopes the member dropdown to that team — so
  they can reach any member in the system. The "Today" column and "on the
  clock" badge only render for the current month.

---

## 6. Updating an existing deployment

```bash
git pull
npm install                       # if deps changed
npm run build                     # pick up frontend changes
firebase deploy
```

---

## 7. CI/CD (optional, recommended once stable)

`.github/workflows/deploy.yml` — deploy on push to `main`:

```yaml
name: Deploy to Firebase
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: w9jds/firebase-action@v13
        with:
          args: deploy --only hosting,firestore
        env:
          FIREBASE_TOKEN: ${{ secrets.FIREBASE_TOKEN }}
```

Generate the token (never commit it, store as a repo secret):

```bash
firebase login:ci   # prints a token → add as FIREBASE_TOKEN secret
```

> The build guard also reads `process.env`, so in CI you can instead pass the six
> `VITE_FIREBASE_*` values (plus `VITE_USE_EMULATORS=false`) as GitHub secrets in
> the `build` step's `env:` block — no committed env file needed.

---

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| App crashes/blank on load after deploy | `.env.local` missing or `VITE_FIREBASE_*` wrong — it's inlined at build time, so fix and `npm run build` again |
| Sign-up fails with permission-denied | `orgSecurityConfig/admin` doc missing or your email mismatch — create it in the console (step 1.5) |
| Emulator data looks wrong after tests | Normal — the rules suite wipes Firestore between cases; `npm test` re-seeds automatically, or run `npm run seed` / `npm run seed:reset` manually |
| New signup shows "Team Member" instead of Super User | The admin doc wasn't set before signup; create it, then set your `teamMembers` doc's `role` to `super_user` (console or an existing super user) |
| Role changes don't take effect | Roles come from `teamMembers/{uid}.role`, not the token — no sign-out needed, but a reload re-reads it |
| Firestore read errors in console | Rules rely on `get()` of `teamMembers/{uid}` — every signed-in user must have a member doc (created at signup) |
| Old hosting content | Hosting serves `dist/` — always `npm run build` before `firebase deploy` |
| Bundle size warning (~1.5 MB) | Cosmetic; the bcryptjs PIN module adds ~100 KB — code-split later if you care |

---

## 9. Cost sanity check — 100% free (Spark)

No Cloud Functions means **no Blaze billing requirement at all**. Spark free-tier
quotas (per day, no credit card needed):

- **Firestore**: 50k reads / 20k writes / 20k deletes, 1 GiB storage — real-time
  listeners cost one read per changed doc, which this app easily stays under.
- **Auth (Email/Password)**: unlimited for the first 50k monthly active users.
- **Hosting**: 10 GB storage, 360 MB/day transfer — static assets only.

The two things you give up vs. the paid plan: (a) server-side secrets/validation
(PIN hashing and audit logging are client-side now — fine for this app's threat
model, see `firestore.rules` comments), and (b) the ability to exceed free-tier
quotas. If you ever outgrow it, adding Cloud Functions later only requires upgrading
to Blaze — the Firestore data and rules keep working unchanged.
