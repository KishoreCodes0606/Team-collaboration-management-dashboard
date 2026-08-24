# ⚡ TN AI OS — Team Collaboration & Task Monitoring Platform

A dark-themed, role-based team operations platform: task management, attendance
punch clock with working-hours analytics, member directory, and security
controls — built for the **Firebase Spark (free) plan** with **no Cloud
Functions**.

**Stack:** React 19 + Vite + Tailwind CSS · Firebase Auth + Firestore + Hosting ·
Firestore Security Rules as the backend.

---

## Architecture (Spark-plan constraints)

The entire backend is **client + Firestore rules** — no Cloud Functions, because
Functions require the paid Blaze plan. Consequences:

- **Roles live in `teamMembers/{uid}.role`** (not custom claims) and are read by
  the rules via `get()` on every evaluation.
- **Audit logs, activities, notifications** are written directly by the client
  under rules-enforced constraints (client-side integrity only).
- **PIN hashing** for the lock screen runs client-side (`bcryptjs`).

### Team privacy layer

- `teams/{teamId}` is the source of truth for team names and managers.
- Every member, task, and activity carries a `teamId`. Reads are scoped:
  **super_user** sees everything; everyone else sees **only their own team**.
  Managers manage their own team; members see their own team's data.

### Roles

| Role | Dashboard | Can |
|---|---|---|
| **Super User** | `SuperUserDashboard` + admin console | Manage members/teams/invites, observe any team, correct anything |
| **Project Manager (Team Leader)** | `ProjectManagerDashboard` | Create/review tasks for their team, observe team attendance & analytics |
| **Team Member** | `TeamMemberDashboard` | Check in/out, update assigned tasks, view their own analytics |

## Features

- **Task engine** — create/assign, status flow (Not Started → In Progress →
  Under Review → Completed), submission + manager review with star ratings,
  priority breakdown, kanban board and list views.
- **Attendance & working hours** — member-level punch clock (check-in/check-out,
  lock = break, 4 AM day rollover, auto check-out on tab close). Only team
  members check in; leaders and super users **observe**: whole-team heatmap +
  per-member drill-down (member dropdown), super users get a team selector that
  re-scopes it to any member in the system. Excused absences can be marked so a
  missed day doesn't count against the attendance %. Month navigation browses
  history freely (reads only — no storage cost).
- **Analytics** (`AnalyticsView`) — attendance, task completion, ratings,
  priority — role-scoped as above.
- **Admin console (super user)** — members directory (add/remove/restore/purge
  with undo toasts), team management, member inspector, invite flow.
- **Security & privacy** — PIN lock screen (auto-lock on inactivity), Privacy
  Shield (masks sensitive data, `Ctrl+Shift+P`), watermark overlay, Firestore
  audit-log trail, persona switching for demos.

## Getting started

```bash
# 1. Install
npm install

# 2. Configure Firebase
cp .env.local.example .env.local      # fill in your Firebase web-app config

# 3. Start the emulators (auth + firestore)
npx firebase emulators:start --only auth,firestore

# 4. Seed the personas (boss / leaders / members with known passwords)
npm run seed

# 5. Run the dev server
npm run dev                            # http://localhost:3000
```

`VITE_USE_EMULATORS=true` in `.env.local` points the app at the emulators.
For production hosting, set it to `false` and deploy (see below).

## Testing

```bash
npm run test:unit # 122 unit tests — pure logic + services against an in-memory Firestore mock (no emulators, runs anywhere)
npm test          # Firestore rules suite (needs running emulators), then auto-reseed
npm run test:ci   # clean-room: unit suite → emulators:exec → rules suite → auto-reseed (CI-safe)
```

The unit suite covers every pure helper (date keys, display formatting, team
model, security masks) and the service layer end-to-end against an in-memory
Firestore mock (check-in/out, excused absences, task submit/review, team
reassign/restore, invites, PIN lifecycle, auth signup roles). The rules suite
(116 tests) locks in the role/team/attendance security model.

## Deployment

Full checklist with exact commands lives in **[DEPLOYMENT.md](./DEPLOYMENT.md)** —
Firebase Hosting for the frontend, Firestore rules + indexes, and the
Spark-plan constraints (no Functions).

## Data model (Firestore collections)

| Collection | Purpose |
|---|---|
| `teamMembers/{uid}` | Member profile + **role** + `teamId` (the access-control source) |
| `teams/{teamId}` | Team name/description/manager (super-user managed) |
| `tasks/{taskId}` | Team-scoped tasks with assignee/status/priority/ratings |
| `attendance/{date_uid}` | One punch doc per member per day (check-in/out, break minutes, excused flag) |
| `activities`, `notifications` | Team-scoped feed + per-user notifications |
| `auditLogs` | Firestore audit trail (login/lock/role changes/task actions) |
| `pendingMembers` | Admin invite records (role/team applied on activation) |
| `orgSecurityConfig`, `userSecurityConfig` | Admin email bootstrap + per-user PIN/lock prefs |
