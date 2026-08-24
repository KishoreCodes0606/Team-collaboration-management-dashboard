# 01 — Architecture

## 1. Goal

Replace `localStorage` as the source of truth for TN AI OS with a backend that:
- Lets the same user see the same dashboard state on phone, laptop, and a
  teammate's machine, in real time.
- Costs near-zero to run at small-team scale (Firebase free tier).
- Deploys as **one project** — frontend static build + backend functions —
  from a single `firebase deploy`.
- Requires the smallest possible diff against the existing React codebase.

## 2. Why Firebase (not Flask/Postgres/n8n as the README originally suggested)

The README's original stack (Flask + PostgreSQL + n8n) implies standing up
and operating a separate server, a managed database, and a workflow engine —
three extra systems for what is fundamentally: role-based CRUD, real-time
sync, and a handful of security-toggle writes. Firebase collapses all three
into managed primitives that map directly onto the app's existing state
shape (`teamMembers`, `tasks`, `activities`, `notifications`, security state,
`auditLogs` — see `02_DATA_MODELS.md`) with no server to patch or scale.

| Original plan | Replacement | Why |
|---|---|---|
| Flask API server | Firebase Cloud Functions (2nd gen, callable) | Only used for logic that must not run on the client (role checks, PIN verify, audit writes). No server to provision/patch. |
| PostgreSQL | Cloud Firestore | Document shape already matches the app's JS objects; native real-time listeners; generous free tier. |
| n8n workflows | Cloud Functions triggers (Firestore `onWrite`/`onCreate`) | Task-status-change → notification, task-completed → activity log, etc. are simple triggers, not a workflow engine. |
| localStorage | Firestore client SDK + offline persistence | Same call sites, swapped implementation; offline caching is automatic. |
| (none) | Firebase Authentication | Currently there's no real auth — role is just local state. Auth gives real per-user identity across devices, which cross-device sync requires. |

## 3. High-level topology

```
                         ┌─────────────────────────────┐
                         │        Firebase Hosting      │
                         │  (built React app, static)   │
                         └───────────────┬───────────────┘
                                          │ HTTPS
                     ┌────────────────────┴────────────────────┐
                     │                                          │
             Firestore SDK (client, direct)             Callable Cloud Functions
             (reads + most writes, real-time)           (privileged writes only)
                     │                                          │
        ┌────────────▼────────────┐              ┌──────────────▼──────────────┐
        │      Cloud Firestore     │◄────triggers─┤   Cloud Functions (2nd gen)  │
        │  teamMembers, tasks,     │              │  - verifyPin                │
        │  activities, notif.,     │              │  - setUserRole (admin only) │
        │  auditLogs, securityCfg  │              │  - onTaskStatusChange       │
        └────────────┬─────────────┘              │  - onTaskCreate/Submit      │
                     │                              │  - writeAuditLog (server)  │
                     │                              └──────────────────────────┘
             ┌────────▼────────┐
             │ Firebase Auth   │  (email/password or Google; custom claims = role)
             └─────────────────┘
```

## 4. Design principle: client-direct reads, function-gated writes

Most of today's `localStorage.setItem` calls (updating a task's status,
adding a comment, marking a notification read) are **safe to let the client
write directly to Firestore**, gated by Firestore Security Rules keyed on
Firebase Auth UID + custom-claim role. This keeps the app fast and simple —
no round trip through a function for every keystroke.

Only operations with real trust implications go through a **callable Cloud
Function**:
- PIN verification for the lock screen (never trust the client's own PIN
  comparison — see `03_SECURITY_SUBSYSTEM.md`).
- Role assignment / team member creation-deactivation (Super User only).
- Writing audit log entries for security-relevant events (so a compromised
  client can't forge or delete its own trail).
- Rating/badge awarding on task review (Project Manager only — prevents a
  Team Member client from self-rating).

Everything else — task CRUD within permission, activity feed reads,
notification reads/marks-as-read, SEO tool run history — is direct Firestore
client SDK usage protected by Security Rules.

## 5. Real-time sync strategy

Every collection that currently drives a "live" UI panel
(`tasks`, `notifications`, `activities`) is read via `onSnapshot` listeners
scoped to what that role/user needs (see `02_DATA_MODELS.md` for query
shapes), not one-time `getDocs`. This is what makes "cross-device" actually
feel live: a Project Manager approving a task on desktop updates the Team
Member's phone within ~1 second with no refresh.

## 6. Auth model

- Firebase Authentication (email/password to start; Google sign-in optional
  later) replaces the current fake "pick a role and log in" flow.
- Role (`super_user` | `project_manager` | `team_member`) is stored as a
  **custom claim** on the Firebase Auth user, set only by a Cloud Function
  callable by an existing Super User — never settable by the client directly.
  This is what Security Rules check to authorize writes.
- A parallel `teamMembers/{uid}` Firestore document holds the profile data
  the UI already renders (name, avatar, badges, rating history) — custom
  claims are for *authorization*, Firestore docs are for *display data*.

## 7. Offline & resilience

- Enable Firestore's IndexedDB offline persistence on app init
  (`enableIndexedDbPersistence` / `persistentLocalCache` depending on SDK
  version) — this alone replaces most of what `localStorage` was doing as a
  "just keep working" fallback, but now with automatic sync-on-reconnect
  instead of manual save/load.
- Client service layer (`04_BACKEND_API_SPEC.md`) wraps all Firestore access
  so that if a write is attempted while offline, the UI can optimistically
  update and show a small "syncing…" indicator rather than failing silently.

## 8. Deployment shape

One Firebase project, one `firebase.json`:
- `hosting` → serves the Vite build output (`dist/`)
- `functions` → the callable/trigger functions above, Node 20 runtime
- `firestore` → rules + indexes
- Single `firebase deploy` ships everything. See `06_DEPLOYMENT_AND_CONFIG.md`.

## 9. What explicitly stays client-only (do not move to backend)

- Privacy Shield blur/mask rendering — pure CSS/DOM, no data leaves the
  client either way.
- Watermark overlay rendering — cosmetic, reads already-loaded user identity.
- Auto-lock timer / inactivity detection — client-side `setTimeout`, resets
  UI to locked state; the thing it *unlocks* (PIN check) is server-verified,
  but the lock timer itself doesn't need to be.

Over-engineering these into the backend would add latency and cost for zero
real security benefit.
