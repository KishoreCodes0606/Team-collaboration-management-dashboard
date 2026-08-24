# 05 — Sequenced Build Prompts for Antigravity Agent

Paste these one at a time, in order. Each is self-contained: it names the
spec files to treat as ground truth and states an explicit done-condition.
Do not let the agent proceed to the next phase until the done-condition of
the current one is met.

---

## PHASE 0 — Bootstrap & Project Wiring

```
You are building the backend for the existing TN AI OS React app (see
project_report.md / the existing src/ tree). Ground truth for all decisions
in this and every later phase is the spec pack: 01_ARCHITECTURE.md,
02_DATA_MODELS.md, 03_SECURITY_SUBSYSTEM.md, 04_BACKEND_API_SPEC.md. Do not
deviate from the architecture described there (Firebase Hosting + Cloud
Functions 2nd gen + Firestore + Firebase Auth, single-project deploy) unless
you hit a concrete blocker — if so, stop and explain the blocker instead of
silently choosing a different stack.

Tasks for this phase only:
1. Run `firebase init` in the project root, selecting: Hosting, Functions
   (TypeScript or JavaScript — match the app's existing JS conventions),
   Firestore, Emulators (Auth, Firestore, Functions, Hosting).
2. Set Hosting's public directory to the Vite build output (`dist`), with
   SPA rewrite (`"rewrites": [{"source": "**", "destination": "/index.html"}]`).
3. Create `src/services/firebase.js` initializing the Firebase client SDK
   (auth, firestore, functions instances) reading config from environment
   variables (see 06_DEPLOYMENT_AND_CONFIG.md for the exact variable names —
   read that file now if you haven't).
4. Scaffold empty `functions/` source files matching the function names in
   04_BACKEND_API_SPEC.md §1 (no logic yet, just exported stubs that throw
   "not implemented").
5. Add `firestore.rules` with the exact ruleset from 02_DATA_MODELS.md §9,
   and `firestore.indexes.json` with the indexes from §10.

Done when: `firebase emulators:start` runs clean with all four emulators up,
and the app still builds (`npm run build`) without errors (backend isn't
wired into components yet — that's later phases).
```

---

## PHASE 1 — Auth & Role System

```
Ground truth: 01_ARCHITECTURE.md §6, 03_SECURITY_SUBSYSTEM.md §5,
04_BACKEND_API_SPEC.md (auth-setUserRole).

Implement:
1. `authService.js`: email/password sign-in/sign-up/sign-out wrapping
   Firebase Auth, plus `onAuthChange(callback)` and `getCurrentRole()`
   (reads the custom claim via `getIdTokenResult`).
2. Cloud Function `auth-setUserRole` per the exact contract in
   04_BACKEND_API_SPEC.md — verify caller already has role super_user
   before allowing the call, set the custom claim, mirror role onto
   teamMembers/{targetUid}.role, write an auditLogs entry.
3. Cloud Firestore trigger `onTeamMemberCreate` per
   04_BACKEND_API_SPEC.md §2 — seeds a default userSecurityConfig doc.
4. Bootstrap logic: the FIRST user ever created in a fresh project should
   be auto-granted super_user (so there's a way in) — implement this as a
   check inside a Cloud Function triggered on Auth user creation
   (`onUserCreated`): if `teamMembers` collection is empty, grant
   super_user, else grant team_member by default pending manual promotion.
5. Replace the app's current fake "pick a role, log in" screen with a real
   sign-in form calling authService. Do NOT redesign the UI beyond what's
   necessary to swap the auth mechanism — preserve existing look and feel.

Done when: a fresh emulator project lets you sign up as the first user and
land as super_user; a second signup lands as team_member; a super_user can
call setUserRole on the second user and see their role change reflected in
teamMembers docs and in a fresh ID token on next reload.
```

---

## PHASE 2 — Task Engine (Firestore-backed)

```
Ground truth: 02_DATA_MODELS.md §3, §4, §5; 04_BACKEND_API_SPEC.md
(taskService.js example, tasks-reviewAndRate, onTaskWrite trigger).

Implement:
1. `taskService.js` with subscribeTasks, createTask, updateTaskStatus,
   submitTask, reportBlocker — direct Firestore client SDK calls per the
   rules (team members can only touch status/submission/blockers on their
   own assigned tasks; managers can do more — rules already enforce this,
   just call the SDK correctly).
2. Cloud Function `tasks-reviewAndRate` exactly per spec.
3. Firestore trigger `onTaskWrite` exactly per spec — writes activities +
   notifications + auditLogs on status change and on new submission.
4. `activityService.js` and `notificationService.js` with subscribe-style
   real-time reads (see 04_BACKEND_API_SPEC.md §3).
5. Rewire TaskBoard, TaskList, CreateTaskModal, TaskSubmissionModal,
   ManagerReviewModal, TaskDetailModal, and the notification/activity
   panels to use these services instead of the current localStorage-backed
   state in App.jsx. Keep component props/shapes the same wherever
   possible — swap the data source, not the component API.

Done when: creating a task on one browser session and opening the app in a
second (different-user) session shows it appear live without refresh; a
team member moving a task to "Under Review" produces a notification for
the manager in real time; a manager's rating via reviewAndRate updates the
member's ratingHistory and produces a notification for the member.
```

---

## PHASE 3 — Security Subsystem (PIN, Audit Log, Preferences)

```
Ground truth: 03_SECURITY_SUBSYSTEM.md (all sections), 02_DATA_MODELS.md
§6-7, 04_BACKEND_API_SPEC.md (security-setPin, security-verifyPin).

Implement:
1. Cloud Functions `security-setPin` and `security-verifyPin` exactly per
   spec, including bcrypt hashing and the 5-attempts/10-minutes rate limit.
2. `securityService.js`: callSetPin, callVerifyPin, getSecurityConfig
   (direct read of the non-pinHash fields), updateSecurityPreference (direct
   write, rules already block touching pinHash from the client).
3. Rewire the existing lock-screen component to call verifyPin instead of
   comparing a locally-stored PIN. Preserve the Ctrl+Shift+L manual lock and
   auto-lock-on-inactivity behavior exactly as-is — only the unlock check
   changes.
4. Rewire Privacy Shield (Ctrl+Shift+P) and Watermark toggles to persist
   their on/off state via updateSecurityPreference instead of localStorage,
   but keep all rendering logic (blur/mask, overlay) unchanged and fully
   client-side per 03_SECURITY_SUBSYSTEM.md §2-3 — do not add any function
   calls to the rendering path itself.
5. Build the Security Center Modal's audit log view to read directly from
   `auditLogs` via Firestore client SDK, gated by the existing rules
   (super_user only) — no new function needed for reads.

Done when: setting a PIN on one device and unlocking with it on another
(same account) works; 6 rapid wrong PIN attempts get rate-limited with a
clear error surfaced in the UI; the audit log view shows login, lock/unlock,
and PIN attempt events populated by server-side writes only (confirm by
trying, and failing, to write to auditLogs directly from the browser
console via the Firestore SDK — it must be rejected by rules).
```

---

## PHASE 4 — SEO Tool Run History

```
Ground truth: 02_DATA_MODELS.md §8, 04_BACKEND_API_SPEC.md (seo-startToolRun
note).

Implement:
1. `seoService.js`: startToolRun, completeToolRun, subscribeToolRuns(uid or
   all, depending on role).
2. Cloud Functions `seo-startToolRun` and `seo-completeToolRun` per spec —
   these just persist run metadata/results; do NOT implement real crawling,
   external API calls, or scoring algorithms unless the existing SEO
   modules already contain that logic and you're just relocating it. If the
   10 SEO modules currently generate mock/simulated results client-side,
   keep that simulation exactly as-is and only add the persistence wrapper.
3. Wire each of the 10 SEO module components to write a seoRuns doc when a
   "run" starts and update it with results when the simulated work
   finishes, so run history is visible cross-device.

Done when: running any one SEO tool from device A produces a visible run
history entry (with status transitioning queued → running → completed) when
device B (same account) opens that tool's history view.
```

---

## PHASE 5 — Hardening & Deploy

```
Ground truth: 06_DEPLOYMENT_AND_CONFIG.md (all sections).

Tasks:
1. Add loading/error/offline-indicator states to every subscribe-based
   component per 01_ARCHITECTURE.md §7 (Firestore offline persistence) —
   confirm the app stays usable (reads from cache, queues writes) when the
   emulator's network is throttled/disconnected, per the manual test in
   06_DEPLOYMENT_AND_CONFIG.md.
2. Run through the full rules test suite (see 06_DEPLOYMENT_AND_CONFIG.md
   §4) with the Firestore emulator + `@firebase/rules-unit-testing` —
   every allow/deny case from 02_DATA_MODELS.md §9 must have a
   corresponding test and pass.
3. Configure environment variables/secrets for the real (non-emulator)
   Firebase project per 06_DEPLOYMENT_AND_CONFIG.md §2-3.
4. Run `firebase deploy` (hosting + functions + firestore rules/indexes)
   against a real Firebase project and smoke-test sign-up → task
   creation → cross-device sync → PIN lock/unlock → audit log view, live.

Done when: the deployed Hosting URL serves a fully working app end-to-end
against the real (non-emulator) backend, with no console errors and no
localStorage reads/writes remaining anywhere in the codebase for the
migrated features (grep for `localStorage` should only turn up incidental,
non-data uses, if any).
```
