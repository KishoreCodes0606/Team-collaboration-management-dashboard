# TN AI OS — Backend Engineering Spec Pack

This folder is a self-contained context package for an autonomous coding agent
(Antigravity) to design and implement a lightweight Firebase backend for the
existing TN AI OS React frontend, replacing `localStorage` with real,
cross-device, multi-user persistence — without turning this into a heavyweight
enterprise rebuild.

## Files in this pack, and reading order

| # | File | Purpose |
|---|------|---------|
| 1 | `01_ARCHITECTURE.md` | System architecture, service choices, data flow, why-Firebase reasoning |
| 2 | `02_DATA_MODELS.md` | Firestore collections, document schemas, Security Rules |
| 3 | `03_SECURITY_SUBSYSTEM.md` | How PIN lock, audit log, privacy shield, watermark map to server-backed logic |
| 4 | `04_BACKEND_API_SPEC.md` | Cloud Functions (callable) contracts + client service layer contracts |
| 5 | `05_AGENT_BUILD_PROMPTS.md` | The actual sequenced prompts to paste into Antigravity, one phase at a time |
| 6 | `06_DEPLOYMENT_AND_CONFIG.md` | Firebase project setup, hosting+functions co-deploy, env vars, CI |

## How to use this with Antigravity

1. Give the agent this whole folder as workspace context (or paste files 01–04
   into its context/memory first — they are the "constitution" it should not
   violate).
2. Then run the prompts in `05_AGENT_BUILD_PROMPTS.md` **in order, one phase
   per turn**. Each phase prompt is self-contained and references the spec
   files by name so the agent re-grounds itself instead of drifting.
3. After each phase, have the agent run `npm run build` and the emulator
   suite before moving to the next phase (each phase prompt says this
   explicitly).
4. Do not skip Phase 0 (project bootstrap) even if a Firebase project already
   exists — it establishes the folder layout everything else depends on.

## Non-negotiable constraints baked into every doc in this pack

- **Stay lightweight.** No custom Express server, no separate container, no
  Postgres/n8n (drop those README aspirations — Firebase-native only).
- **Firebase Hosting + Cloud Functions (2nd gen) + Firestore + Firebase Auth**
  is the entire backend. One `firebase deploy` ships frontend and backend
  together.
- **Client stays mostly the same.** Introduce a thin `services/` data-access
  layer that mirrors today's `localStorage` calls 1:1, so `App.jsx` and the
  dashboards need minimal rewiring — swap the storage engine, not the app.
- **Real-time first.** Task boards, notifications, and activity feeds must
  use Firestore `onSnapshot` listeners, not polling, to preserve the "live
  dashboard" feel across devices.
- **Security-sensitive logic moves server-side** only where it must (PIN
  verification, audit log writes, role enforcement). Everything else (privacy
  blur, watermark overlay, lock-screen UI) stays client-side — it's a UX
  feature, not a real security boundary, and should not be over-engineered
  into the backend.
- **Offline resilience.** Firestore's built-in offline persistence replaces
  the localStorage fallback, so the app keeps working on a flaky connection
  and syncs when back online.
