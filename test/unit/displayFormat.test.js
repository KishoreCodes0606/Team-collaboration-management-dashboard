import assert from 'node:assert/strict';
import {
  ACTIVITY_LABELS, ACTIVITY_TYPES,
  AUDIT_TYPE_BY_EVENT, AUDIT_ACTION_BY_EVENT,
  formatTimestamp, formatClockTime, formatNotificationTime, inferNotificationTitle
} from '../../src/utils/displayFormat.js';

describe('displayFormat — activity labels', () => {
  it('maps every known event type to a label + style', () => {
    assert.equal(ACTIVITY_LABELS.task_created, 'Task Created');
    assert.equal(ACTIVITY_LABELS.task_reviewed, 'Task Reviewed');
    assert.equal(ACTIVITY_TYPES.task_created, 'task');
    assert.equal(ACTIVITY_TYPES.task_reviewed, 'success');
  });
});

describe('displayFormat — audit labels', () => {
  it('maps event types to severities', () => {
    assert.equal(AUDIT_TYPE_BY_EVENT.login, 'INFO');
    assert.equal(AUDIT_TYPE_BY_EVENT.role_change, 'CRITICAL');
    assert.equal(AUDIT_TYPE_BY_EVENT.lock, 'WARNING');
  });

  it('maps event types to actions', () => {
    assert.equal(AUDIT_ACTION_BY_EVENT.login, 'User Login');
    assert.equal(AUDIT_ACTION_BY_EVENT.role_change, 'Role Changed');
  });
});

describe('displayFormat — timestamps', () => {
  const ts = { toDate: () => new Date(2026, 7, 14, 9, 5) };

  it('formatTimestamp: date + time with three parts', () => {
    const s = formatTimestamp(ts);
    assert.match(s, /\d{4}/); // year present
    const timePart = s.split(' ').find(t => t.includes(':'));
    assert.ok(timePart, 'has a time token');
    assert.equal(timePart.split(':').length, 3); // HH:MM:SS (am/pm may trail)
  });

  it('formatTimestamp handles a plain Date input', () => {
    const s = formatTimestamp(new Date(2026, 7, 14, 9, 5));
    assert.match(s, /2026/);
  });

  it('formatTimestamp returns em-dash for missing', () => {
    assert.equal(formatTimestamp(null), '—');
  });

  it('formatClockTime returns HH:MM (with optional am/pm)', () => {
    const s = formatClockTime(ts);
    assert.match(s, /\d{1,2}:\d{2}/);
    assert.equal(formatClockTime(null), '');
  });

  it('formatNotificationTime: under a minute → "Just now"', () => {
    const recent = { toDate: () => new Date(Date.now() - 30 * 1000) };
    assert.equal(formatNotificationTime(recent), 'Just now');
  });

  it('formatNotificationTime: older → clock time', () => {
    const old = { toDate: () => new Date(Date.now() - 5 * 60 * 1000) };
    assert.match(formatNotificationTime(old), /\d{1,2}:\d{2}/);
  });
});

describe('displayFormat — notification titles', () => {
  it('rating/review message → success title', () => {
    const r = inferNotificationTitle('Task X was reviewed and received 4 stars.');
    assert.deepEqual(r, { title: 'Task Approved & Rated 🏆', type: 'success' });
  });

  it('submission message → review title', () => {
    const r = inferNotificationTitle('Task Y has been submitted for review.');
    assert.deepEqual(r, { title: 'Task Submission Received', type: 'review' });
  });

  it('other message → generic Task Update', () => {
    const r = inferNotificationTitle('You have a new assignment.');
    assert.deepEqual(r, { title: 'Task Update', type: 'info' });
  });

  it('missing message → Notification/info', () => {
    assert.deepEqual(inferNotificationTitle(''), { title: 'Notification', type: 'info' });
    assert.deepEqual(inferNotificationTitle(null), { title: 'Notification', type: 'info' });
  });
});
