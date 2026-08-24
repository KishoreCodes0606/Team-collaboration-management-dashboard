// Pure display/format helpers (no Firebase imports — unit-testable in Node).
// Shared by the activity / audit / notification services which map server docs
// to the display shape their components expect.

// Activity feed: server event type -> display label + UI badge style.
export const ACTIVITY_LABELS = {
  task_created: 'Task Created',
  task_status_changed: 'Status Changed',
  task_submitted: 'Task Submitted',
  task_reviewed: 'Task Reviewed',
  member_added: 'Member Added'
};

export const ACTIVITY_TYPES = {
  task_created: 'task',
  task_status_changed: 'info',
  task_submitted: 'info',
  task_reviewed: 'success',
  member_added: 'badge'
};

// Audit log: event type -> severity badge + action label.
export const AUDIT_TYPE_BY_EVENT = {
  login: 'INFO',
  logout: 'INFO',
  lock: 'WARNING',
  unlock: 'SUCCESS',
  pin_verify_success: 'SUCCESS',
  pin_verify_fail: 'WARNING',
  role_change: 'CRITICAL',
  privacy_mode_toggle: 'INFO',
  watermark_toggle: 'INFO',
  task_action: 'INFO'
};

export const AUDIT_ACTION_BY_EVENT = {
  login: 'User Login',
  logout: 'User Logout',
  lock: 'Session Locked',
  unlock: 'Session Unlocked',
  pin_verify_success: 'PIN Verified',
  pin_verify_fail: 'PIN Verification Failed',
  role_change: 'Role Changed',
  privacy_mode_toggle: 'Privacy Shield Toggled',
  watermark_toggle: 'Watermark Toggled',
  task_action: 'Task Action'
};

// "MM/DD/YYYY HH:MM:SS" so `.split(' ')[1]` yields the time part (legacy UI).
export const formatTimestamp = (t) => {
  if (!t) return '—';
  const d = typeof t.toDate === 'function' ? t.toDate() : new Date(t);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
};

// HH:MM wall-clock (activity feed + notifications).
export const formatClockTime = (t) => {
  if (!t) return '';
  const d = typeof t.toDate === 'function' ? t.toDate() : new Date(t);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Relative "Just now" under a minute, else HH:MM (notifications).
export const formatNotificationTime = (t) => {
  if (!t) return '';
  const d = typeof t.toDate === 'function' ? t.toDate() : new Date(t);
  const diffMs = Date.now() - d.getTime();
  if (diffMs >= 0 && diffMs < 60 * 1000) return 'Just now';
  return formatClockTime(d);
};

// Notification message -> display title + badge type.
export const inferNotificationTitle = (message) => {
  if (!message) return { title: 'Notification', type: 'info' };
  if (/reviewed|stars/i.test(message)) return { title: 'Task Approved & Rated 🏆', type: 'success' };
  if (/submitted for review/i.test(message)) return { title: 'Task Submission Received', type: 'review' };
  return { title: 'Task Update', type: 'info' };
};
