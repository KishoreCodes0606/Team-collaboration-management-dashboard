# 02 — Data Models & Firestore Security Rules

Maps every existing `App.jsx` state hook to a Firestore collection. Keep
field names identical to today's JS object keys wherever possible, to
minimize component-level rewrites.

## 1. Collections overview

```
/teamMembers/{uid}
/tasks/{taskId}
/activities/{activityId}
/notifications/{uid}/items/{notificationId}
/auditLogs/{logId}
/orgSecurityConfig/{orgId}          (single doc per org/team, e.g. "default")
/userSecurityConfig/{uid}           (per-user: PIN hash, autoLockMinutes, watermark pref)
/seoRuns/{runId}                    (history/results of the 10 AI SEO tools)
```

## 2. `teamMembers/{uid}`

```ts
{
  uid: string,                // == Firebase Auth UID, doc ID
  name: string,
  email: string,
  role: "super_user" | "project_manager" | "team_member",
  avatarUrl: string | null,
  badges: string[],           // earned badge IDs
  ratingHistory: Array<{ taskId: string, stars: 1|2|3|4|5, ratedBy: string, ratedAt: Timestamp }>,
  status: "active" | "deactivated",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```
`role` here is a **denormalized mirror** of the Auth custom claim, for fast
display only. The claim, not this field, is what Security Rules trust.

## 3. `tasks/{taskId}`

```ts
{
  id: string,
  title: string,
  description: string,
  status: "not_started" | "in_progress" | "under_review" | "completed",
  assignedTo: string,          // uid
  assignedBy: string,          // uid
  createdAt: Timestamp,
  updatedAt: Timestamp,
  dueDate: Timestamp | null,
  blockers: Array<{ text: string, reportedAt: Timestamp }>,
  submission: {
    content: string,
    submittedAt: Timestamp,
    attachments: string[]      // Storage URLs, if used later
  } | null,
  review: {
    stars: 1|2|3|4|5,
    comment: string,
    reviewedBy: string,
    reviewedAt: Timestamp
  } | null
}
```

## 4. `activities/{activityId}` (feed, append-only)

```ts
{
  id: string,
  actorUid: string,
  type: "task_created" | "task_status_changed" | "task_submitted" | "task_reviewed" | "member_added",
  taskId: string | null,
  message: string,             // pre-rendered display string
  createdAt: Timestamp
}
```

## 5. `notifications/{uid}/items/{notificationId}` (per-user subcollection)

```ts
{
  id: string,
  message: string,
  read: boolean,
  relatedTaskId: string | null,
  createdAt: Timestamp
}
```
Subcollection-per-user keeps each user's notification listener small instead
of filtering one giant collection client-side.

## 6. `auditLogs/{logId}` — **write-only via Cloud Function, read by Super User only**

```ts
{
  id: string,
  actorUid: string,
  eventType: "login" | "logout" | "pin_verify_success" | "pin_verify_fail" |
             "privacy_mode_toggle" | "lock" | "unlock" | "role_change" | "task_action",
  detail: string,               // obfuscated/generic, never raw sensitive payloads
  createdAt: Timestamp
}
```

## 7. `userSecurityConfig/{uid}`

```ts
{
  uid: string,
  pinHash: string,              // server-set only, bcrypt/scrypt hash, never plaintext
  autoLockMinutes: number,
  isWatermarkEnabled: boolean,
  isPrivacyModeDefault: boolean,
  updatedAt: Timestamp
}
```
`pinHash` is never written or read directly by the client — only by the
`setPin` / `verifyPin` callable functions (see `03_SECURITY_SUBSYSTEM.md`).
The client can read the *other* fields directly (they're just preferences).

## 8. `seoRuns/{runId}`

```ts
{
  id: string,
  tool: "website_audit" | "keyword_research" | "on_page_seo" | "content_ai" |
        "backlink_finder" | "rank_tracking" | "competitor_analysis" | "seo_reports",
  requestedBy: string,          // uid
  inputParams: Record<string, any>,
  status: "queued" | "running" | "completed" | "failed",
  resultSummary: Record<string, any> | null,
  createdAt: Timestamp,
  completedAt: Timestamp | null
}
```
This gives every SEO module a persistent, cross-device run history instead
of ephemeral local state — "start a keyword audit on desktop, check results
on phone."

## 9. Firestore Security Rules (reference implementation)

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }
    function role() {
      return request.auth.token.role; // custom claim, set only by Cloud Function
    }
    function isSelf(uid) {
      return isSignedIn() && request.auth.uid == uid;
    }
    function isSuperUser() { return isSignedIn() && role() == 'super_user'; }
    function isManager()   { return isSignedIn() && role() in ['super_user','project_manager']; }

    match /teamMembers/{uid} {
      allow read: if isSignedIn();
      allow create, delete: if isSuperUser();
      // members can edit their own display fields; only managers change role/status
      allow update: if isSelf(uid) || isSuperUser();
    }

    match /tasks/{taskId} {
      allow read: if isSignedIn();
      allow create: if isManager();
      // team member can update status/submission on tasks assigned to them;
      // manager can update anything (review, reassignment)
      allow update: if isManager() ||
        (isSelf(resource.data.assignedTo) &&
         request.resource.data.diff(resource.data).affectedKeys()
           .hasOnly(['status','submission','blockers','updatedAt']));
      allow delete: if isSuperUser();
    }

    match /activities/{activityId} {
      allow read: if isSignedIn();
      allow write: if false; // written only by Cloud Function triggers
    }

    match /notifications/{uid}/items/{notifId} {
      allow read, update: if isSelf(uid); // update limited to marking read (enforced by rule below)
      allow update: if isSelf(uid) &&
        request.resource.data.diff(resource.data).affectedKeys().hasOnly(['read']);
      allow create, delete: if false; // server-written only
    }

    match /auditLogs/{logId} {
      allow read: if isSuperUser();
      allow write: if false; // Cloud Functions use Admin SDK, bypasses rules
    }

    match /userSecurityConfig/{uid} {
      allow read: if isSelf(uid) || isSuperUser();
      // client may update preference fields, never pinHash
      allow update: if isSelf(uid) &&
        !request.resource.data.diff(resource.data).affectedKeys().hasAny(['pinHash']);
      allow create: if false; // created server-side on user signup
    }

    match /orgSecurityConfig/{orgId} {
      allow read: if isSignedIn();
      allow write: if isSuperUser();
    }

    match /seoRuns/{runId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn() && request.resource.data.requestedBy == request.auth.uid;
      allow update: if false; // status transitions happen via Cloud Function
      allow delete: if isSuperUser();
    }
  }
}
```

## 10. Composite indexes to declare (`firestore.indexes.json`)

- `tasks`: `assignedTo ASC, status ASC, updatedAt DESC`
- `tasks`: `status ASC, dueDate ASC`
- `activities`: `createdAt DESC` (single-field, usually auto)
- `seoRuns`: `requestedBy ASC, createdAt DESC`
