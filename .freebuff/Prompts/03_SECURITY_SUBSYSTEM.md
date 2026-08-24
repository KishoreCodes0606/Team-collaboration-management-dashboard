# 03 — Security & Privacy Subsystem: Client vs Server Split

The existing `securityUtils.js` does everything client-side, which is fine
for a single-browser demo but breaks the moment state needs to sync across
devices (a PIN "verified" in `localStorage` on one device means nothing on
another). This doc specifies exactly what moves server-side and what stays
client-side, and why — keep this split; do not move more than specified,
it adds cost/latency without real benefit.

## 1. PIN Lock Screen

**Moves server-side:**
- PIN is never stored or compared in plaintext, and never compared on the
  client. `setPin(newPin)` and `verifyPin(pin)` are callable Cloud Functions.
- `setPin`: hashes with bcrypt (or scrypt), writes to
  `userSecurityConfig/{uid}.pinHash` via Admin SDK.
- `verifyPin`: reads the stored hash, compares, returns `{ success: boolean }`
  only — never the hash itself. Also writes an `auditLogs` entry
  (`pin_verify_success` / `pin_verify_fail`) server-side so a client can't
  suppress a failed-attempt record.
- Rate limit: function rejects with `resource-exhausted` after 5 failed
  attempts within 10 minutes for that uid (tracked via a small counter doc
  or Firestore field with TTL-style reset).

**Stays client-side:**
- The lock screen UI itself, the auto-lock inactivity timer
  (`Ctrl+Shift+L`, idle timeout), and transitioning the UI to/from locked
  state once `verifyPin` returns success. This is UX state, not a trust
  boundary — the actual data was never exposed to begin with (Firestore
  Security Rules already gate reads/writes by Auth session, independent of
  the lock screen).

## 2. Privacy Shield (data masking)

**Stays fully client-side.** It's a CSS/DOM-level blur/mask of on-screen
text (`Ctrl+Shift+P`). The underlying data was already fetched into the
client for legitimate display — the shield's job is to prevent *shoulder
surfing*, not to withhold data from an authorized session. No backend
change needed beyond persisting the user's toggle *preference*
(`userSecurityConfig/{uid}.isPrivacyModeDefault`) so it's remembered across
devices, which is a plain client-writable field (see rules in
`02_DATA_MODELS.md §9`).

## 3. Anti-Leak Watermarking

**Stays fully client-side**, same reasoning as Privacy Shield — it overlays
the already-authenticated user's identity/session info on-screen as a
deterrent. Persist the on/off preference the same way as Privacy Shield.
No function needed; watermark content is just `auth.currentUser` + local
timestamp rendered client-side.

## 4. Audit Log System

**Fully server-side, write-only from the client's perspective.**
- The client never calls `addDoc` on `auditLogs` directly (Security Rules
  block it — see `02_DATA_MODELS.md §9`).
- Every loggable event triggers either:
  - a **callable function** for events initiated by direct user action that
    need a synchronous result (login, PIN attempts, role change), or
  - a **Firestore trigger** (`onDocumentWritten`) for events that are a
    side-effect of another write (task status change, security-config
    change) — the trigger inspects the diff and writes the log entry via
    Admin SDK.
- Super User reads `auditLogs` directly via Firestore client SDK (rules
  allow read for `super_user` role) — no function needed for reads.

## 5. Role Enforcement

- Role lives as a **Firebase Auth custom claim**, settable only by
  `setUserRole` callable function, itself gated to require the caller
  already holds `super_user`.
- All Firestore Security Rules keying on role read `request.auth.token.role`
  (the claim), never the denormalized `teamMembers/{uid}.role` field —
  the denormalized field is for display only and must never be trusted for
  authorization. This prevents a compromised/modified client from
  self-promoting by writing to its own `teamMembers` doc.
- Custom claims refresh on the client via `getIdTokenResult(true)` after any
  role change; UI should force a token refresh after `setUserRole` succeeds.

## 6. Session/Impersonation (Super User "impersonate" feature)

- Real Firebase Auth impersonation isn't available client-side by design.
  Implement "impersonate" as a **read-only view mode**: Super User's own
  authenticated session queries another user's data (allowed, since
  `isSuperUser()` passes rules on `teamMembers`/`tasks` reads) and the UI
  simply renders it framed as "viewing as {name}." No writes are performed
  under the impersonated identity, and no auth token is ever swapped. Log
  the impersonation start/end as an audit event.

## 7. Summary table

| Feature | Server-side (Cloud Function) | Client-side only |
|---|---|---|
| PIN set/verify | ✅ hash, compare, rate-limit | lock-screen UI, timers |
| Privacy Shield | preference persisted as plain field | ✅ all rendering/masking |
| Watermark | preference persisted as plain field | ✅ all rendering |
| Audit log writes | ✅ always | — (read-only, Super User) |
| Role assignment | ✅ custom claim + Admin SDK | role *display* |
| Impersonation | — | ✅ read-only view mode, audited |
