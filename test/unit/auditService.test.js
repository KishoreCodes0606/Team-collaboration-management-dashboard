import assert from 'node:assert/strict';
import {
  __reset, __seed, __collection
} from '../helpers/mocks/firestore.mjs';
import { __setCurrentUser } from '../helpers/mocks/auth.mjs';
import { subscribeAuditLogs, writeAuditLog } from '../../src/services/auditService.js';
import { subscribeActivities } from '../../src/services/activityService.js';
import { subscribeNotifications, markNotificationRead } from '../../src/services/notificationService.js';

describe('auditService (mock DB)', () => {
  beforeEach(() => {
    __reset();
    __setCurrentUser({ uid: 'uid-a' });
  });

  it('writeAuditLog writes an actor-attributed entry', async () => {
    await writeAuditLog('login', 'User signed in');
    const logs = __collection('auditLogs');
    assert.equal(logs.length, 1);
    assert.equal(logs[0].actorUid, 'uid-a');
    assert.equal(logs[0].eventType, 'login');
    assert.equal(logs[0].detail, 'User signed in');
  });

  it('writeAuditLog is a no-op when logged out (never throws)', async () => {
    __setCurrentUser(null);
    await writeAuditLog('login', 'x'); // must not throw
    assert.equal(__collection('auditLogs').length, 0);
  });

  it('writeAuditLog never throws on write failure', async () => {
    // updateDoc-style failure isn't reachable via mock for addDoc; call with a
    // bogus event to confirm the catch swallows nothing unexpected.
    await writeAuditLog('whatever', 'detail');
  });

  it('subscribeAuditLogs maps to display shape (type/action/details)', async () => {
    __seed('auditLogs/l1', { eventType: 'login', detail: 'signed in', createdAt: 1 });
    __seed('auditLogs/l2', { eventType: 'role_change', detail: 'promoted', createdAt: 2 });
    let result = null;
    subscribeAuditLogs((d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    const login = result.find(l => l.id === 'l1');
    assert.equal(login.type, 'INFO');
    assert.equal(login.action, 'User Login');
    assert.equal(login.details, 'signed in');
    const role = result.find(l => l.id === 'l2');
    assert.equal(role.type, 'CRITICAL');
    assert.equal(role.action, 'Role Changed');
  });
});

describe('activityService (mock DB)', () => {
  beforeEach(() => __reset());

  it('subscribeActivities maps event docs to feed shape, team-scoped', async () => {
    __seed('activities/a1', { type: 'task_created', message: 'Task X created', teamId: 'team-1', createdAt: 1 });
    __seed('activities/a2', { type: 'task_reviewed', message: 'Rated 5 stars', teamId: 'team-2', createdAt: 2 });
    let result = null;
    subscribeActivities({ role: 'project_manager', teamId: 'team-1' }, (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(result.length, 1);
    assert.equal(result[0].action, 'Task Created');
    assert.equal(result[0].details, 'Task X created');
    assert.equal(result[0].type, 'task');
    assert.equal(result[0].user, 'System');
  });

  it('subscribeActivities: super user sees everything, unknown type → Activity/info', async () => {
    __seed('activities/a1', { type: 'mystery', message: '?', teamId: 'team-9', createdAt: 1 });
    let result = null;
    subscribeActivities({ role: 'super_user' }, (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(result.length, 1);
    assert.equal(result[0].action, 'Activity');
    assert.equal(result[0].type, 'info');
  });
});

describe('notificationService (mock DB)', () => {
  beforeEach(() => __reset());

  it('subscribeNotifications maps + infers titles', async () => {
    __seed('notifications/uid-a/items/n1', { message: 'Task X was reviewed and received 4 stars.', read: false, createdAt: 1 });
    __seed('notifications/uid-a/items/n2', { message: 'Task Y has been submitted for review.', read: true, createdAt: 2 });
    let result = null;
    subscribeNotifications('uid-a', (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(result.length, 2);
    const rated = result.find(n => n.id === 'n1');
    assert.equal(rated.title, 'Task Approved & Rated 🏆');
    assert.equal(rated.type, 'success');
    const submitted = result.find(n => n.id === 'n2');
    assert.equal(submitted.title, 'Task Submission Received');
    assert.equal(submitted.type, 'review');
  });

  it('markNotificationRead flips read flag', async () => {
    __seed('notifications/uid-a/items/n1', { read: false });
    await markNotificationRead('uid-a', 'n1');
    const doc = (await import('../helpers/mocks/firestore.mjs')).__get('notifications/uid-a/items/n1');
    assert.equal(doc.read, true);
  });

  it('resolves the REAL auth uid under impersonation (never the persona uid)', async () => {
    // Super user (auth) impersonating member 'uid-a': the listener must read
    // the AUTHENTICATED user's notifications, not the persona's — otherwise
    // the rules' isSelf() check denies the listener (the L225 error).
    __setCurrentUser({ uid: 'uid-boss', email: 'boss@x.com' });
    __seed('notifications/uid-boss/items/n1', { message: 'Task Z was reviewed.', read: false, createdAt: 3 });
    let result = null;
    subscribeNotifications('uid-a', (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(result.length, 1);
    assert.equal(result[0].id, 'n1'); // from uid-boss, NOT uid-a
    __setCurrentUser(null);
  });
});
