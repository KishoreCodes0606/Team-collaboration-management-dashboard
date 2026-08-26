import assert from 'node:assert/strict';
import {
  __reset, __seed, __get, __collection
} from '../helpers/mocks/firestore.mjs';
import { __setCurrentUser } from '../helpers/mocks/auth.mjs';
import {
  subscribeTasks, createTask, updateTaskStatus, submitTask, reviewAndRate, deleteTask
} from '../../src/services/taskService.js';

const taskId = 't1';
const memberId = 'uid-a';
const managerId = 'uid-mgr';
const teamId = 'team-1';

const seedTask = (extra = {}) => {
  __seed(`tasks/${taskId}`, {
    id: taskId, title: 'SEO Audit', status: 'not_started',
    assignedTo: memberId, assignedBy: managerId, teamId, ...extra
  });
};

describe('taskService — writes & side effects (mock DB)', () => {
  beforeEach(() => {
    __reset();
    __setCurrentUser({ uid: managerId });
    // Assignee member doc — reviewAndRate appends ratingHistory to it.
    __seed(`teamMembers/${memberId}`, { name: 'Member A', role: 'team_member', teamId, ratingHistory: [] });
  });

  it('createTask writes the task + a task_created activity in one batch', async () => {
    await createTask({ title: 'New Task', assignedTo: memberId, assignedBy: managerId, teamId });
    const tasks = __collection('tasks');
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].status, 'not_started');
    const activities = __collection('activities');
    assert.equal(activities.length, 1);
    assert.equal(activities[0].type, 'task_created');
    assert.equal(activities[0].teamId, teamId);
  });

  it('updateTaskStatus updates status + activity + audit log', async () => {
    seedTask();
    await updateTaskStatus(taskId, 'in_progress');
    const t = __get(`tasks/${taskId}`);
    assert.equal(t.status, 'in_progress');
    const acts = __collection('activities');
    assert.equal(acts.some(a => a.type === 'task_status_changed'), true);
    const audits = __collection('auditLogs');
    assert.equal(audits.length, 1);
    assert.equal(audits[0].eventType, 'task_action');
    assert.equal(audits[0].actorUid, managerId);
  });

  it('submitTask (regression: TDZ bug) writes status, activity, and notifies assigner', async () => {
    // This exact call used to throw "Cannot access 'taskData' before
    // initialization" — the activity write referenced taskData before the
    // getDoc declared it. It must now succeed end-to-end.
    seedTask();
    await submitTask(taskId, 'Done!', 'blocker here', ['f1.pdf']);
    const t = __get(`tasks/${taskId}`);
    assert.equal(t.status, 'under_review');
    assert.equal(t.submission.content, 'Done!');
    assert.deepEqual(t.submission.attachments, ['f1.pdf']);
    assert.equal(t.blockers[0].text, 'blocker here');

    const acts = __collection('activities');
    const sub = acts.find(a => a.type === 'task_submitted');
    assert.ok(sub, 'activity written');
    assert.equal(sub.teamId, teamId); // teamId resolved from the task doc

    const notifs = __collection(`notifications/${managerId}/items`);
    assert.equal(notifs.length, 1);
    assert.equal(notifs[0].relatedTaskId, taskId);
    assert.equal(notifs[0].read, false);
  });

  it('submitTask with no assigner skips the notification but still commits', async () => {
    seedTask({ assignedBy: '' });
    await submitTask(taskId, 'notes', null, []);
    const t = __get(`tasks/${taskId}`);
    assert.equal(t.status, 'under_review');
    assert.equal(__collection(`notifications/${managerId}/items`).length, 0);
  });

  it('reviewAndRate completes the task, appends rating, notifies assignee', async () => {
    seedTask();
    const res = await reviewAndRate(taskId, 5, 'Great work');
    assert.deepEqual(res, { success: true });
    const t = __get(`tasks/${taskId}`);
    assert.equal(t.status, 'completed');
    assert.equal(t.review.stars, 5);
    assert.equal(t.review.reviewedBy, managerId);
    const member = __get(`teamMembers/${memberId}`);
    assert.equal(member.ratingHistory.length, 1);
    assert.equal(member.ratingHistory[0].stars, 5);
    assert.equal(member.ratingHistory[0].taskId, taskId);
    const notifs = __collection(`notifications/${memberId}/items`);
    assert.equal(notifs.length, 1);
    assert.ok(/received 5 stars/.test(notifs[0].message));
  });

  it('reviewAndRate throws when not logged in', async () => {
    seedTask();
    __setCurrentUser(null);
    await assert.rejects(() => reviewAndRate(taskId, 5, ''), /Must be logged in/);
  });

  it('reviewAndRate throws when task is missing', async () => {
    await assert.rejects(() => reviewAndRate('nope', 5, ''), /Task not found/);
  });

  it('subscribeTasks maps statuses to UI labels', async () => {
    seedTask({ status: 'in_progress' });
    __seed('tasks/t2', { id: 't2', title: 'T2', status: 'completed', assignedTo: memberId, teamId, review: { stars: 4 } });
    let result = null;
    subscribeTasks({ role: 'team_member', uid: memberId, teamId }, (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(result.length, 2);
    const t1 = result.find(t => t.id === taskId);
    assert.equal(t1.status, 'In Progress');
    const t2 = result.find(t => t.id === 't2');
    assert.equal(t2.status, 'Completed');
    assert.equal(t2.rating, 4);
  });

  it('subscribeTasks query shape carries teamId for list validation', async () => {
    // Super user sees all teams; member query must be team-scoped.
    seedTask();
    __seed('tasks/t-other', { id: 't-other', title: 'Other', status: 'not_started', assignedTo: memberId, teamId: 'team-2' });
    let memberResult = null;
    subscribeTasks({ role: 'team_member', uid: memberId, teamId }, (d) => { memberResult = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(memberResult.length, 1); // only team-1 tasks
  });

  it('deleteTask removes task + writes activity + audit log', async () => {
    seedTask();
    await deleteTask(taskId);
    const t = __get(`tasks/${taskId}`);
    assert.equal(t, null); // doc deleted
    const acts = __collection('activities');
    const del = acts.find(a => a.type === 'task_deleted');
    assert.ok(del, 'activity written');
    assert.equal(del.teamId, teamId);
    const audits = __collection('auditLogs');
    assert.equal(audits.length, 1);
    assert.equal(audits[0].eventType, 'task_action');
    assert.ok(/deleted/.test(audits[0].detail));
  });

  it('deleteTask throws when not logged in', async () => {
    seedTask();
    __setCurrentUser(null);
    await assert.rejects(() => deleteTask(taskId), /Must be logged in/);
  });

  it('deleteTask throws when task is missing', async () => {
    await assert.rejects(() => deleteTask('nope'), /Task not found/);
  });
});
