# 04 — Backend API Spec (Cloud Functions + Client Service Layer)

## 1. Cloud Functions (callable, Node 20, 2nd gen)

All callables use `onCall` (Firebase Functions v2), auto-verify the caller's
ID token, and throw `HttpsError` with codes (`unauthenticated`,
`permission-denied`, `invalid-argument`, `resource-exhausted`) rather than
generic errors, so the client can branch on `error.code`.

### `auth-setUserRole`
```
Input:  { targetUid: string, role: "super_user"|"project_manager"|"team_member" }
Caller: must have role === "super_user"
Action: sets custom claim on targetUid, mirrors role onto teamMembers/{targetUid}.role,
        writes auditLogs entry (eventType: "role_change")
Output: { success: true }
```

### `security-setPin`
```
Input:  { pin: string /* 4 digits */ }
Caller: any authenticated user, sets own PIN
Action: bcrypt-hash, write userSecurityConfig/{uid}.pinHash
Output: { success: true }
```

### `security-verifyPin`
```
Input:  { pin: string }
Caller: any authenticated user, checks own PIN
Action: compare against stored hash; rate-limit 5 attempts / 10 min;
        write auditLogs entry (pin_verify_success | pin_verify_fail)
Output: { success: boolean, attemptsRemaining?: number }
```

### `tasks-reviewAndRate`
```
Input:  { taskId: string, stars: 1-5, comment: string }
Caller: must have role in [super_user, project_manager]
Action: writes tasks/{taskId}.review, appends teamMembers/{assignee}.ratingHistory,
        creates a notification for the assignee, creates an activity entry
Output: { success: true }
```
(Kept as a function rather than a direct client write specifically so a Team
Member client cannot self-rate — enforced in code, redundant with rules.)

### `members-deactivate`
```
Input:  { targetUid: string }
Caller: must have role === "super_user"
Action: sets teamMembers/{targetUid}.status = "deactivated", revokes refresh
        tokens (Admin SDK `revokeRefreshTokens`) so an active session is cut
        immediately rather than waiting for token expiry
Output: { success: true }
```

### `seo-startToolRun`
```
Input:  { tool: <one of 8 SEO tool ids>, inputParams: Record<string, any> }
Caller: any authenticated user
Action: creates seoRuns/{runId} with status "queued"; enqueues actual work
        (see note below); returns runId immediately so UI can subscribe
Output: { runId: string }
```
Note: actual SEO analysis logic (crawling, keyword scoring, etc.) is
whatever the existing SEO modules already simulate/compute. If it's
currently client-side simulated data, keep it that way for v1 and just wrap
the *result* in a `seoRuns` doc via a second callable
(`seo-completeToolRun`) called from the client after the simulated work
finishes, so history persists. Do not build real web-crawling infra unless
explicitly asked — out of scope for "lightweight."

## 2. Firestore Triggers (background, no client call needed)

### `onTaskWrite` (Firestore `onDocumentWritten` on `tasks/{taskId}`)
- On status change → create `activities` entry + `notifications` entry for
  the relevant counterpart (assignee if manager changed it, manager if
  assignee changed it) + `auditLogs` entry (`task_action`).
- On new submission (`submission` field newly non-null) → notify the task's
  manager.

### `onTeamMemberCreate` (`onDocumentCreated` on `teamMembers/{uid}`)
- Initializes a default `userSecurityConfig/{uid}` doc (`autoLockMinutes:
  10, isWatermarkEnabled: true, isPrivacyModeDefault: false, pinHash: null`).

## 3. Client service layer (`src/services/`)

Replace direct `localStorage.getItem/setItem` calls with a thin module set
that mirrors the same function names/shapes the components already call, so
component code changes are minimal:

```
src/services/
├── firebase.js          # initializeApp, exports auth/db/functions instances
├── authService.js        # signIn, signOut, onAuthChange, getCurrentRole
├── teamService.js        # subscribeTeamMembers, updateOwnProfile, callSetUserRole
├── taskService.js        # subscribeTasks(filter), createTask, updateTaskStatus,
│                          #   submitTask, callReviewAndRate
├── notificationService.js # subscribeNotifications(uid), markRead
├── activityService.js    # subscribeActivities(limit)
├── securityService.js    # callSetPin, callVerifyPin, getSecurityConfig,
│                          #   updateSecurityPreference (privacy/watermark toggles)
├── auditService.js       # subscribeAuditLogs (Super User only)
└── seoService.js         # startToolRun, completeToolRun, subscribeToolRuns
```

Each `subscribeX` function returns an `unsubscribe` callback (wraps
`onSnapshot`) so components call it inside a `useEffect` cleanup exactly
like they'd clean up any other subscription — this is the main shape change
from the old synchronous `localStorage.getItem`.

### Example contract (`taskService.js`)

```js
// Real-time subscription — replaces reading tasks from localStorage on mount
export function subscribeTasks({ role, uid }, onChange) {
  const q = role === "team_member"
    ? query(collection(db, "tasks"), where("assignedTo", "==", uid))
    : collection(db, "tasks");
  return onSnapshot(q, (snap) => onChange(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
}

// Direct client write — allowed by rules for a team member updating own task status
export async function updateTaskStatus(taskId, status) {
  await updateDoc(doc(db, "tasks", taskId), { status, updatedAt: serverTimestamp() });
}

// Goes through Cloud Function — trust boundary
export async function reviewAndRate(taskId, stars, comment) {
  const fn = httpsCallable(functions, "tasks-reviewAndRate");
  return (await fn({ taskId, stars, comment })).data;
}
```

## 4. Error/latency handling contract

- Every service function that writes should optimistically update local
  React state before the Firestore write resolves (standard
  optimistic-UI pattern), then reconcile via the `onSnapshot` callback
  which will re-fire with server-confirmed data — this preserves the
  "instant" feel the localStorage version had.
- Callable function failures surface a small toast with a human message
  keyed off `error.code` (e.g. `resource-exhausted` → "Too many PIN
  attempts, try again in a few minutes").
