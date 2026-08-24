// Firestore Security Rules test suite — covers every allow/deny branch in firestore.rules
// for the Spark-plan (function-free) architecture, INCLUDING the team layer.
// Run via: firebase emulators:exec --only firestore "npm test"
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, getDoc, getDocs, addDoc, collection, deleteDoc, query, where } from 'firebase/firestore';

let env;

// No custom claims in the Spark architecture — roles come from the seeded
// teamMembers/{uid}.role docs, which beforeEach sets up for the standard actors.
// Actors are TEAM-SCOPED: mgr + a live in team-1, b lives in team-2, super in mgmt.
const superUser = () => env.authenticatedContext('uid-super', { email: 'super@test.dev' });
const manager = () => env.authenticatedContext('uid-mgr', { email: 'mgr@test.dev' });
const memberA = () => env.authenticatedContext('uid-a', { email: 'a@test.dev' });
const memberB = () => env.authenticatedContext('uid-b', { email: 'b@test.dev' });
const anon = () => env.unauthenticatedContext();

// seed a doc bypassing rules
const seed = async (path, data) => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(path).set(data);
  });
};

// give an actor their role + team by creating their teamMembers doc
const seedRole = (uid, role, teamId) =>
  seed(`teamMembers/${uid}`, { uid, name: uid, email: `${uid}@test.dev`, role, teamId, status: 'active' });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'monitoring-dashboard-c25fe',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080
    }
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await seedRole('uid-super', 'super_user', 'mgmt');
  await seedRole('uid-mgr', 'project_manager', 'team-1');
  await seedRole('uid-a', 'team_member', 'team-1');
  await seedRole('uid-b', 'team_member', 'team-2');
});

after(async () => {
  await env.cleanup();
});

describe('teamMembers (team privacy layer)', () => {
  it('same-team member can read a same-team member doc', async () => {
    await assertSucceeds(getDoc(doc(memberA().firestore(), 'teamMembers/uid-mgr')));
  });

  it('member CANNOT read another team member doc (cross-team privacy)', async () => {
    await assertFails(getDoc(doc(memberA().firestore(), 'teamMembers/uid-b')));
  });

  it('member CANNOT read a different team manager doc', async () => {
    // manager lives in team-1; a would be able to read mgr — flip it: b reads mgr
    await assertFails(getDoc(doc(memberB().firestore(), 'teamMembers/uid-mgr')));
  });

  it('super_user can read ANY member doc', async () => {
    await assertSucceeds(getDoc(doc(superUser().firestore(), 'teamMembers/uid-b')));
  });

  it('unauthenticated cannot read member docs', async () => {
    await assertFails(getDoc(doc(anon().firestore(), 'teamMembers/uid-a')));
  });

  it('fresh user can self-register as team_member with NO team (teamId empty)', async () => {
    const fresh = env.authenticatedContext('uid-new', { email: 'new@test.dev' });
    await assertSucceeds(setDoc(doc(fresh.firestore(), 'teamMembers/uid-new'), { uid: 'uid-new', role: 'team_member', teamId: '' }));
  });

  it('fresh signup CANNOT claim another team on registration', async () => {
    const fresh = env.authenticatedContext('uid-new', { email: 'new@test.dev' });
    await assertFails(setDoc(doc(fresh.firestore(), 'teamMembers/uid-new'), { uid: 'uid-new', role: 'team_member', teamId: 'team-1' }));
  });

  it('fresh user cannot self-register as super_user without the admin email', async () => {
    const fresh = env.authenticatedContext('uid-new', { email: 'new@test.dev' });
    await assertFails(setDoc(doc(fresh.firestore(), 'teamMembers/uid-new'), { uid: 'uid-new', role: 'super_user', teamId: '' }));
  });

  it('admin-email user bootstraps as super_user', async () => {
    await seed('orgSecurityConfig/admin', { email: 'admin@test.dev' });
    const adminCtx = env.authenticatedContext('uid-admin', { email: 'admin@test.dev' });
    await assertSucceeds(setDoc(doc(adminCtx.firestore(), 'teamMembers/uid-admin'), { uid: 'uid-admin', role: 'super_user', teamId: '' }));
  });

  it('non-admin user cannot claim super_user even when admin doc exists', async () => {
    await seed('orgSecurityConfig/admin', { email: 'admin@test.dev' });
    const fresh = env.authenticatedContext('uid-new', { email: 'new@test.dev' });
    await assertFails(setDoc(doc(fresh.firestore(), 'teamMembers/uid-new'), { uid: 'uid-new', role: 'super_user', teamId: '' }));
  });

  it('member cannot create another user member doc', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'teamMembers/uid-x'), { uid: 'uid-x', role: 'team_member', teamId: '' }));
  });

  it('member can update their own display fields', async () => {
    await assertSucceeds(updateDoc(doc(memberA().firestore(), 'teamMembers/uid-a'), { name: 'A2' }));
  });

  it('member cannot change their own role or teamId (self-promotion / self-reassignment blocked)', async () => {
    await assertFails(updateDoc(doc(memberA().firestore(), 'teamMembers/uid-a'), { role: 'super_user' }));
    await assertFails(updateDoc(doc(memberA().firestore(), 'teamMembers/uid-a'), { teamId: 'team-2' }));
  });

  it('team_member cannot update another member doc', async () => {
    await assertFails(updateDoc(doc(memberA().firestore(), 'teamMembers/uid-b'), { name: 'hacked' }));
  });

  it('manager can only append ratingHistory to OWN-TEAM members, not change roles', async () => {
    await assertSucceeds(updateDoc(doc(manager().firestore(), 'teamMembers/uid-a'), { ratingHistory: [{ stars: 5 }], updatedAt: new Date() }));
    await assertFails(updateDoc(doc(manager().firestore(), 'teamMembers/uid-a'), { role: 'project_manager' }));
  });

  it('manager CANNOT append ratingHistory to another team member', async () => {
    await assertFails(updateDoc(doc(manager().firestore(), 'teamMembers/uid-b'), { ratingHistory: [{ stars: 5 }] }));
  });

  it('super_user can update any member doc (role change + team move)', async () => {
    await assertSucceeds(updateDoc(doc(superUser().firestore(), 'teamMembers/uid-a'), { role: 'project_manager' }));
    await assertSucceeds(updateDoc(doc(superUser().firestore(), 'teamMembers/uid-b'), { teamId: 'team-1', team: 'Team One' }));
  });

  it('super_user CANNOT demote their OWN role (lone-super-user lockout guard)', async () => {
    // A super user changing their own role would leave no one able to promote
    // them back (role writes are super-user-only) — self-demotion is forbidden.
    await assertFails(updateDoc(doc(superUser().firestore(), 'teamMembers/uid-super'), { role: 'team_member' }));
    await assertFails(updateDoc(doc(superUser().firestore(), 'teamMembers/uid-super'), { role: 'project_manager' }));
    // Non-role self-updates (display fields) still work for a super user.
    await assertSucceeds(updateDoc(doc(superUser().firestore(), 'teamMembers/uid-super'), { name: 'Boss2' }));
  });

  it('super_user CANNOT delete their OWN member doc (self-purge guard)', async () => {
    // Same lockout principle as self-demotion: deleting your own member doc
    // removes the record that gates all access (rules read memberData() for
    // every authorization), so self-delete is forbidden even for super users.
    await assertFails(deleteDoc(doc(superUser().firestore(), 'teamMembers/uid-super')));
    // But a super user may still delete (purge) OTHER members' docs.
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), 'teamMembers/uid-a')));
  });

  // ---------------------------------------------------------------------
  // Purge lifecycle: hard-deleting a member doc is the IRREVERSIBLE step that
  // follows the soft-delete/undo/retention flow. Lock it down — only super
  // users may purge, from ANY team; every other role (including the member
  // themselves) is denied, so a removed member can never delete their own
  // record to dodge the audit trail.
  // ---------------------------------------------------------------------
  it('super_user can hard-delete ANY member doc (purge)', async () => {
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), 'teamMembers/uid-a')));   // another team
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), 'teamMembers/uid-b')));   // team-2
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), 'teamMembers/uid-mgr'))); // a manager
  });

  it('super_user can hard-delete another super user doc', async () => {
    await seedRole('uid-super2', 'super_user', 'mgmt');
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), 'teamMembers/uid-super2')));
  });

  it('manager CANNOT hard-delete a member of their own team', async () => {
    await assertFails(deleteDoc(doc(manager().firestore(), 'teamMembers/uid-a')));
  });

  it('manager CANNOT hard-delete a member of another team', async () => {
    await assertFails(deleteDoc(doc(manager().firestore(), 'teamMembers/uid-b')));
  });

  it('manager CANNOT hard-delete their own doc', async () => {
    await assertFails(deleteDoc(doc(manager().firestore(), 'teamMembers/uid-mgr')));
  });

  it('team_member CANNOT hard-delete another member (same team)', async () => {
    await assertFails(deleteDoc(doc(memberA().firestore(), 'teamMembers/uid-mgr')));
  });

  it('team_member CANNOT hard-delete a member of another team', async () => {
    await assertFails(deleteDoc(doc(memberA().firestore(), 'teamMembers/uid-b')));
  });

  it('team_member CANNOT hard-delete their OWN doc (no self-purge)', async () => {
    await assertFails(deleteDoc(doc(memberA().firestore(), 'teamMembers/uid-a')));
  });

  it('unauthenticated CANNOT hard-delete member docs', async () => {
    await assertFails(deleteDoc(doc(anon().firestore(), 'teamMembers/uid-a')));
  });
});

describe('teams collection', () => {
  it('super_user can read any team doc', async () => {
    await seed('teams/team-1', { name: 'Team One', managerUid: 'uid-mgr' });
    await assertSucceeds(getDoc(doc(superUser().firestore(), 'teams/team-1')));
  });

  it('manager can read their OWN team doc', async () => {
    await seed('teams/team-1', { name: 'Team One', managerUid: 'uid-mgr' });
    await assertSucceeds(getDoc(doc(manager().firestore(), 'teams/team-1')));
  });

  it('manager CANNOT read another team doc', async () => {
    await seed('teams/team-2', { name: 'Team Two' });
    await assertFails(getDoc(doc(manager().firestore(), 'teams/team-2')));
  });

  it('team member CANNOT read another team doc', async () => {
    await seed('teams/team-2', { name: 'Team Two' });
    await assertFails(getDoc(doc(memberA().firestore(), 'teams/team-2')));
  });

  it('only super_user can create / update / delete teams', async () => {
    await assertSucceeds(setDoc(doc(superUser().firestore(), 'teams/new-team'), { name: 'New Team' }));
    await seed('teams/team-1', { name: 'Team One' });
    await assertFails(setDoc(doc(memberA().firestore(), 'teams/team-3'), { name: 'Sneaky' }));
    await assertFails(updateDoc(doc(manager().firestore(), 'teams/team-1'), { name: 'Renamed' }));
    await assertSucceeds(updateDoc(doc(superUser().firestore(), 'teams/team-1'), { name: 'Renamed' }));
    await assertFails(deleteDoc(doc(memberA().firestore(), 'teams/team-1')));
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), 'teams/team-1')));
  });
});

describe('tasks (team-scoped)', () => {
  const taskPath = 'tasks/t1';
  const seedTask = (assignedTo = 'uid-a', teamId = 'team-1', extra = {}) =>
    seed(taskPath, { id: 't1', title: 'T', status: 'not_started', assignedTo, assignedBy: 'uid-mgr', teamId, ...extra });

  it('same-team member can read a task in their team', async () => {
    await seedTask('uid-a', 'team-1');
    await assertSucceeds(getDoc(doc(memberA().firestore(), taskPath)));
  });

  it('member CANNOT read another team task', async () => {
    await seedTask('uid-b', 'team-2');
    await assertFails(getDoc(doc(memberA().firestore(), taskPath)));
  });

  it('manager can read their team tasks; super user reads everything', async () => {
    await seedTask('uid-a', 'team-1');
    await assertSucceeds(getDoc(doc(manager().firestore(), taskPath)));
    await seed('tasks/t2', { id: 't2', title: 'T2', status: 'not_started', assignedTo: 'uid-b', assignedBy: 'uid-super', teamId: 'team-2' });
    await assertSucceeds(getDoc(doc(superUser().firestore(), 'tasks/t2')));
  });

  it('unauthenticated cannot read tasks', async () => {
    await seedTask();
    await assertFails(getDoc(doc(anon().firestore(), taskPath)));
  });

  it('member can LIST their own tasks (list validation must not throw on missing teamId deref)', async () => {
    // Regression: the app subscribes with where('teamId','==',teamId) AND
    // where('assignedTo','==',uid). The rules engine validates list reads
    // against a synthetic doc built from the query filters — the rule
    // dereferences resource.data.teamId, so a query that doesn't constrain
    // teamId throws "Property teamId is undefined" instead of allowing it.
    await seedTask('uid-a', 'team-1');
    await assertSucceeds(getDocs(query(collection(memberA().firestore(), 'tasks'), where('teamId', '==', 'team-1'), where('assignedTo', '==', 'uid-a'))));
  });

  it('member CANNOT LIST another team member\'s tasks', async () => {
    await seedTask('uid-b', 'team-2');
    await assertSucceeds(getDocs(query(collection(memberB().firestore(), 'tasks'), where('teamId', '==', 'team-2'), where('assignedTo', '==', 'uid-b'))));
    // Member A scoping a list to team-2 (another team): the list validation
    // rejects it because inMyTeam('team-2') is false for A.
    await assertFails(getDocs(query(collection(memberA().firestore(), 'tasks'), where('teamId', '==', 'team-2'), where('assignedTo', '==', 'uid-b'))));
  });

  it('manager can LIST their team tasks; cross-team list denied', async () => {
    await seedTask('uid-a', 'team-1');
    await seed('tasks/t2', { id: 't2', title: 'T2', status: 'not_started', assignedTo: 'uid-b', assignedBy: 'uid-mgr', teamId: 'team-2' });
    await assertSucceeds(getDocs(query(collection(manager().firestore(), 'tasks'), where('teamId', '==', 'team-1'))));
    await assertFails(getDocs(query(collection(manager().firestore(), 'tasks'), where('teamId', '==', 'team-2'))));
  });

  it('manager can create a task for their own team', async () => {
    await assertSucceeds(addDoc(collection(manager().firestore(), 'tasks'), { title: 'T', assignedTo: 'uid-a', assignedBy: 'uid-mgr', status: 'not_started', teamId: 'team-1' }));
  });

  it('manager CANNOT create a task for another team', async () => {
    await assertFails(addDoc(collection(manager().firestore(), 'tasks'), { title: 'T', assignedTo: 'uid-b', assignedBy: 'uid-mgr', status: 'not_started', teamId: 'team-2' }));
  });

  it('manager CANNOT assign a task to a member of another team', async () => {
    // teamId matches the manager's team but the assignee belongs to team-2
    await assertFails(addDoc(collection(manager().firestore(), 'tasks'), { title: 'T', assignedTo: 'uid-b', assignedBy: 'uid-mgr', status: 'not_started', teamId: 'team-1' }));
  });

  it('super_user can create a task for any team', async () => {
    await assertSucceeds(addDoc(collection(superUser().firestore(), 'tasks'), { title: 'T', assignedTo: 'uid-b', assignedBy: 'uid-super', status: 'not_started', teamId: 'team-2' }));
  });

  it('team_member cannot create a task', async () => {
    await assertFails(addDoc(collection(memberA().firestore(), 'tasks'), { title: 'T', assignedTo: 'uid-a', status: 'not_started', teamId: 'team-1' }));
  });

  it('assignee team_member can update status/submission/blockers on own team task', async () => {
    await seedTask('uid-a', 'team-1');
    await assertSucceeds(updateDoc(doc(memberA().firestore(), taskPath), { status: 'in_progress', updatedAt: new Date() }));
  });

  it('team_member cannot update a task assigned to someone else', async () => {
    await seedTask('uid-b', 'team-1');
    await assertFails(updateDoc(doc(memberA().firestore(), taskPath), { status: 'in_progress', updatedAt: new Date() }));
  });

  it('team_member cannot write review on their own task (self-rating blocked)', async () => {
    await seedTask('uid-a', 'team-1');
    await assertFails(updateDoc(doc(memberA().firestore(), taskPath), { review: { stars: 5 } }));
  });

  it('manager can update any task in their team including review', async () => {
    await seedTask('uid-a', 'team-1');
    await assertSucceeds(updateDoc(doc(manager().firestore(), taskPath), { review: { stars: 5, comment: 'ok' }, status: 'completed', updatedAt: new Date() }));
  });

  it('manager CANNOT update another team task', async () => {
    await seedTask('uid-b', 'team-2');
    await assertFails(updateDoc(doc(manager().firestore(), taskPath), { status: 'completed', updatedAt: new Date() }));
  });

  it('only super_user can delete tasks', async () => {
    await seedTask();
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), taskPath)));
    await seedTask();
    await assertFails(deleteDoc(doc(memberA().firestore(), taskPath)));
  });
});

describe('activities (team-scoped)', () => {
  it('same-team member can read their team activity', async () => {
    await seed('activities/a1', { id: 'a1', type: 'task_created', message: 'x', teamId: 'team-1', createdAt: new Date() });
    await assertSucceeds(getDoc(doc(memberA().firestore(), 'activities/a1')));
  });

  it('member CANNOT read another team activity', async () => {
    await seed('activities/a1', { id: 'a1', type: 'task_created', message: 'x', teamId: 'team-2', createdAt: new Date() });
    await assertFails(getDoc(doc(memberA().firestore(), 'activities/a1')));
  });

  it('member can create an activity in their OWN team (client-side trigger replacement)', async () => {
    await assertSucceeds(setDoc(doc(memberA().firestore(), 'activities/a1'), { type: 'task_created', message: 'x', teamId: 'team-1', createdAt: new Date() }));
  });

  it('member CANNOT post an activity into another team feed', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'activities/a1'), { type: 'task_created', message: 'x', teamId: 'team-2', createdAt: new Date() }));
  });

  it('activity entries are immutable once written', async () => {
    await seed('activities/a1', { id: 'a1', type: 'task_created', message: 'x', teamId: 'team-1', createdAt: new Date() });
    await assertFails(updateDoc(doc(memberA().firestore(), 'activities/a1'), { message: 'forged' }));
    await assertFails(deleteDoc(doc(memberA().firestore(), 'activities/a1')));
  });

  it('unauthenticated cannot write activities', async () => {
    await assertFails(setDoc(doc(anon().firestore(), 'activities/a1'), { type: 'task_created', message: 'forged' }));
  });
});

describe('notifications/{uid}/items', () => {
  const notifPath = 'notifications/uid-a/items/n1';

  it('owner can read their own notifications', async () => {
    await seed(notifPath, { id: 'n1', message: 'hi', read: false });
    await assertSucceeds(getDoc(doc(memberA().firestore(), notifPath)));
  });

  it('another user cannot read someone else notifications', async () => {
    await seed(notifPath, { id: 'n1', message: 'hi', read: false });
    await assertFails(getDoc(doc(memberB().firestore(), notifPath)));
  });

  it('owner can mark their notification read', async () => {
    await seed(notifPath, { id: 'n1', message: 'hi', read: false });
    await assertSucceeds(updateDoc(doc(memberA().firestore(), notifPath), { read: true }));
  });

  it('owner cannot modify anything but read', async () => {
    await seed(notifPath, { id: 'n1', message: 'hi', read: false });
    await assertFails(updateDoc(doc(memberA().firestore(), notifPath), { message: 'forged' }));
  });

  it('owner can notify themselves (non-task notification)', async () => {
    await assertSucceeds(setDoc(doc(memberA().firestore(), notifPath), { message: 'note', read: false }));
  });

  it('task participants can create task notifications', async () => {
    await seed('tasks/t1', { id: 't1', title: 'T', status: 'not_started', assignedTo: 'uid-a', assignedBy: 'uid-mgr', teamId: 'team-1' });
    // assignee → manager (submission notification)
    await assertSucceeds(setDoc(doc(memberA().firestore(), 'notifications/uid-mgr/items/n1'), { message: 'submitted', read: false, relatedTaskId: 't1' }));
    // manager → assignee (review notification)
    await assertSucceeds(setDoc(doc(manager().firestore(), 'notifications/uid-a/items/n2'), { message: 'reviewed', read: false, relatedTaskId: 't1' }));
  });

  it('non-participant cannot spam task notifications', async () => {
    await seed('tasks/t1', { id: 't1', title: 'T', status: 'not_started', assignedTo: 'uid-a', assignedBy: 'uid-mgr', teamId: 'team-1' });
    await assertFails(setDoc(doc(memberB().firestore(), 'notifications/uid-a/items/n1'), { message: 'spam', read: false, relatedTaskId: 't1' }));
  });

  it('unauthenticated cannot create notifications', async () => {
    await assertFails(setDoc(doc(anon().firestore(), notifPath), { message: 'forged', read: false }));
  });
});

describe('auditLogs', () => {
  it('only super_user can read audit logs', async () => {
    await seed('auditLogs/l1', { id: 'l1', eventType: 'login', detail: 'x', createdAt: new Date() });
    await assertSucceeds(getDoc(doc(superUser().firestore(), 'auditLogs/l1')));
    await assertFails(getDoc(doc(memberA().firestore(), 'auditLogs/l1')));
  });

  it('user can log their own whitelisted event (client-side audit write)', async () => {
    await assertSucceeds(setDoc(doc(memberA().firestore(), 'auditLogs/l1'), { actorUid: 'uid-a', eventType: 'login', detail: 'User signed in', createdAt: new Date() }));
  });

  it('cannot forge an audit entry for another actor', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'auditLogs/l1'), { actorUid: 'uid-b', eventType: 'login', detail: 'forged', createdAt: new Date() }));
  });

  it('cannot log a non-whitelisted event type', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'auditLogs/l1'), { actorUid: 'uid-a', eventType: 'hacked', detail: 'forged', createdAt: new Date() }));
  });

  it('audit log entries are immutable', async () => {
    await seed('auditLogs/l1', { id: 'l1', actorUid: 'uid-a', eventType: 'login', detail: 'x', createdAt: new Date() });
    await assertFails(updateDoc(doc(superUser().firestore(), 'auditLogs/l1'), { detail: 'forged' }));
    await assertFails(deleteDoc(doc(superUser().firestore(), 'auditLogs/l1')));
  });
});

describe('userSecurityConfig', () => {
  it('owner can read their own config', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertSucceeds(getDoc(doc(memberA().firestore(), 'userSecurityConfig/uid-a')));
  });

  it('super_user can read any config', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertSucceeds(getDoc(doc(superUser().firestore(), 'userSecurityConfig/uid-a')));
  });

  it('another user cannot read config', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertFails(getDoc(doc(memberB().firestore(), 'userSecurityConfig/uid-a')));
  });

  it('owner can update preference fields', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertSucceeds(updateDoc(doc(memberA().firestore(), 'userSecurityConfig/uid-a'), { autoLockMinutes: 15 }));
  });

  it('owner can write pinHash (client-side bcrypt on Spark)', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertSucceeds(updateDoc(doc(memberA().firestore(), 'userSecurityConfig/uid-a'), { pinHash: '$2a$10$hash' }));
  });

  it('another user cannot modify config', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertFails(updateDoc(doc(memberB().firestore(), 'userSecurityConfig/uid-a'), { pinHash: 'forged' }));
  });

  it('owner can create their own config on signup', async () => {
    await assertSucceeds(setDoc(doc(memberA().firestore(), 'userSecurityConfig/uid-a'), { uid: 'uid-a', pinHash: null }));
  });

  it('config docs cannot be deleted', async () => {
    await seed('userSecurityConfig/uid-a', { uid: 'uid-a', pinHash: null, autoLockMinutes: 10 });
    await assertFails(deleteDoc(doc(memberA().firestore(), 'userSecurityConfig/uid-a')));
  });
});

describe('pendingMembers (admin invites, team-aware)', () => {
  const invitePath = 'pendingMembers/invite@test.dev';
  const inviteData = { name: 'Invitee', email: 'invite@test.dev', role: 'project_manager', team: 'Team One', teamId: 'team-1', status: 'invited' };

  it('super_user can create an invite', async () => {
    await assertSucceeds(setDoc(doc(superUser().firestore(), invitePath), inviteData));
  });

  it('team_member cannot create an invite', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), invitePath), inviteData));
  });

  it('super_user can update an invite', async () => {
    await seed(invitePath, inviteData);
    await assertSucceeds(updateDoc(doc(superUser().firestore(), invitePath), { role: 'team_member' }));
  });

  it('team_member cannot modify an invite', async () => {
    await seed(invitePath, inviteData);
    await assertFails(updateDoc(doc(memberA().firestore(), invitePath), { role: 'super_user' }));
  });

  it('invite owner can read their own invite', async () => {
    await seed(invitePath, inviteData);
    const invitee = env.authenticatedContext('uid-invitee', { email: 'invite@test.dev' });
    await assertSucceeds(getDoc(doc(invitee.firestore(), invitePath)));
  });

  it('another user cannot read an invite', async () => {
    await seed(invitePath, inviteData);
    await assertFails(getDoc(doc(memberA().firestore(), invitePath)));
  });

  it('invite owner can consume (delete) their own invite on activation', async () => {
    await seed(invitePath, inviteData);
    const invitee = env.authenticatedContext('uid-invitee', { email: 'invite@test.dev' });
    await assertSucceeds(deleteDoc(doc(invitee.firestore(), invitePath)));
  });

  it('another user cannot delete an invite', async () => {
    await seed(invitePath, inviteData);
    await assertFails(deleteDoc(doc(memberA().firestore(), invitePath)));
  });

  it('super_user can revoke an invite', async () => {
    await seed(invitePath, inviteData);
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), invitePath)));
  });

  it('invited user can self-register with their invited role AND team', async () => {
    await seed(invitePath, inviteData);
    const invitee = env.authenticatedContext('uid-invitee', { email: 'invite@test.dev' });
    await assertSucceeds(setDoc(doc(invitee.firestore(), 'teamMembers/uid-invitee'), { uid: 'uid-invitee', role: 'project_manager', teamId: 'team-1' }));
  });

  it('invited user CANNOT claim a different team than the invite', async () => {
    await seed(invitePath, inviteData); // invite teamId team-1
    const invitee = env.authenticatedContext('uid-invitee', { email: 'invite@test.dev' });
    await assertFails(setDoc(doc(invitee.firestore(), 'teamMembers/uid-invitee'), { uid: 'uid-invitee', role: 'project_manager', teamId: 'team-2' }));
  });

  it('invited user cannot escalate beyond their invited role', async () => {
    await seed(invitePath, inviteData); // role project_manager
    const invitee = env.authenticatedContext('uid-invitee', { email: 'invite@test.dev' });
    await assertFails(setDoc(doc(invitee.firestore(), 'teamMembers/uid-invitee'), { uid: 'uid-invitee', role: 'super_user', teamId: 'team-1' }));
  });

  it('un-invited user cannot self-register as manager', async () => {
    const fresh = env.authenticatedContext('uid-new', { email: 'new@test.dev' });
    await assertFails(setDoc(doc(fresh.firestore(), 'teamMembers/uid-new'), { uid: 'uid-new', role: 'project_manager', teamId: '' }));
  });
});

describe('attendance (punch clock — member-level only, team-scoped reads)', () => {
  // attendance/{`date_uid`} — one doc per member per day. ONLY team_member
  // role users create docs (check in) — leaders and super users OBSERVE but
  // never punch the clock. Members write their own check-in/break/check-out;
  // managers read their own team's attendance; the super user sees and
  // corrects everything. This locks in the purge-safe, audit-safe lifecycle
  // for the attendance feature.
  const attendancePath = 'attendance/2026-08-14_uid-a';
  const attendanceData = { uid: 'uid-a', date: '2026-08-14', teamId: 'team-1', checkInAt: new Date(), checkOutAt: null, lockedMinutes: 0, activeMinutes: 0 };

  it('member can check in for themselves (own uid, own team, once per day)', async () => {
    await assertSucceeds(setDoc(doc(memberA().firestore(), attendancePath), attendanceData));
  });

  it('project manager CANNOT check in (leaders observe, never punch the clock)', async () => {
    await assertFails(setDoc(doc(manager().firestore(), attendancePath), attendanceData));
  });

  it('super_user CANNOT check in (attendance creation is member-level only)', async () => {
    await assertFails(setDoc(doc(superUser().firestore(), attendancePath), attendanceData));
  });

  it('member can READ their own not-yet-existing attendance doc (the pre-check-in getDoc that powers checkIn)', async () => {
    // checkIn() does getDoc on today's doc BEFORE creating it; the read rule
    // must short-circuit `resource == null` instead of dereferencing .data on
    // a missing doc (that threw a Null value error in the live app).
    await assertSucceeds(getDoc(doc(memberA().firestore(), attendancePath)));
  });

  it('member CANNOT mint a second doc for the same day (addDoc/auto-ID denied)', async () => {
    await assertFails(addDoc(collection(memberA().firestore(), 'attendance'), attendanceData));
  });

  it('member CANNOT create an attendance doc with a mismatched docId (must be date_uid)', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'attendance/not-the-convention'), attendanceData));
  });

  it('member CANNOT check in on behalf of another user', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'attendance/2026-08-14_uid-b'), { ...attendanceData, uid: 'uid-b' }));
  });

  it('member CANNOT check in under a team that is not their own', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'attendance/2026-08-14_uid-a'), { ...attendanceData, teamId: 'team-2' }));
  });

  it('member can update their OWN attendance (check-out, break minutes)', async () => {
    await seed(attendancePath, attendanceData);
    await assertSucceeds(updateDoc(doc(memberA().firestore(), attendancePath), { checkOutAt: new Date(), activeMinutes: 300 }));
  });

  it('member CANNOT update another member attendance doc', async () => {
    await seed(attendancePath, attendanceData);
    await assertFails(updateDoc(doc(memberB().firestore(), attendancePath), { checkOutAt: new Date() }));
  });

  it('manager can read their OWN team attendance', async () => {
    await seed(attendancePath, attendanceData);
    await assertSucceeds(getDoc(doc(manager().firestore(), attendancePath)));
  });

  it('manager CANNOT read another team attendance', async () => {
    await seed('attendance/2026-08-14_uid-b', { ...attendanceData, uid: 'uid-b', teamId: 'team-2' });
    await assertFails(getDoc(doc(manager().firestore(), 'attendance/2026-08-14_uid-b')));
  });

  it('team_member CANNOT read another team attendance', async () => {
    await seed('attendance/2026-08-14_uid-b', { ...attendanceData, uid: 'uid-b', teamId: 'team-2' });
    await assertFails(getDoc(doc(memberA().firestore(), 'attendance/2026-08-14_uid-b')));
  });

  it('member can read their OWN attendance', async () => {
    await seed(attendancePath, attendanceData);
    await assertSucceeds(getDoc(doc(memberA().firestore(), attendancePath)));
  });

  it('super_user can read ANY attendance doc', async () => {
    await seed('attendance/2026-08-14_uid-b', { ...attendanceData, uid: 'uid-b', teamId: 'team-2' });
    await assertSucceeds(getDoc(doc(superUser().firestore(), 'attendance/2026-08-14_uid-b')));
  });

  it('super_user can correct (update) any attendance doc', async () => {
    await seed(attendancePath, attendanceData);
    await assertSucceeds(updateDoc(doc(superUser().firestore(), attendancePath), { activeMinutes: 420 }));
  });

  it('super_user can delete attendance docs (cleanup)', async () => {
    await seed(attendancePath, attendanceData);
    await assertSucceeds(deleteDoc(doc(superUser().firestore(), attendancePath)));
  });

  it('member CANNOT delete their own attendance (no self-purge of the trail)', async () => {
    await seed(attendancePath, attendanceData);
    await assertFails(deleteDoc(doc(memberA().firestore(), attendancePath)));
  });

  it('unauthenticated cannot read attendance', async () => {
    await seed(attendancePath, attendanceData);
    await assertFails(getDoc(doc(anon().firestore(), attendancePath)));
  });

  // --- excused absence: leader/super records a member's missed day ----------
  // attendance/{date_uid} with excused=true and NO check-in fields — the
  // member-role-only punch clock is preserved while leaders/super can excuse.
  const excusedPath = 'attendance/2026-08-14_uid-b';
  const excusedData = { uid: 'uid-b', date: '2026-08-14', teamId: 'team-2', excused: true, checkInAt: null, checkOutAt: null, lockedMinutes: 0, activeMinutes: 0 };

  it('manager can mark an own-team member\'s day excused', async () => {
    await assertSucceeds(setDoc(doc(manager().firestore(), 'attendance/2026-08-14_uid-a'), { ...excusedData, uid: 'uid-a', teamId: 'team-1' }));
  });

  it('super_user can mark ANY member\'s day excused', async () => {
    await assertSucceeds(setDoc(doc(superUser().firestore(), excusedPath), excusedData));
  });

  it('manager CANNOT excuse a member of another team', async () => {
    await assertFails(setDoc(doc(manager().firestore(), excusedPath), excusedData));
  });

  it('manager CANNOT excuse themselves', async () => {
    await assertFails(setDoc(doc(manager().firestore(), 'attendance/2026-08-14_uid-mgr'), { ...excusedData, uid: 'uid-mgr', teamId: 'team-1' }));
  });

  it('member CANNOT mark an absence excused (their own or anyone else\'s)', async () => {
    await assertFails(setDoc(doc(memberA().firestore(), 'attendance/2026-08-14_uid-a'), { ...excusedData, uid: 'uid-a', teamId: 'team-1' }));
    await assertFails(setDoc(doc(memberA().firestore(), excusedPath), excusedData));
  });

  it('leader CANNOT smuggle a check-in through the excused create (checkInAt must be null, no fake hours)', async () => {
    await assertFails(setDoc(doc(manager().firestore(), 'attendance/2026-08-14_uid-a'), { ...excusedData, uid: 'uid-a', teamId: 'team-1', checkInAt: new Date(), activeMinutes: 480 }));
  });

  it('manager can delete an excused-absence doc for their team (removes the excuse)', async () => {
    await seed('attendance/2026-08-14_uid-a', { ...excusedData, uid: 'uid-a', teamId: 'team-1' });
    await assertSucceeds(deleteDoc(doc(manager().firestore(), 'attendance/2026-08-14_uid-a')));
  });

  it('manager CANNOT delete a real (checked-in) attendance doc — no tampering with the punch record', async () => {
    await seed(attendancePath, attendanceData);
    await assertFails(deleteDoc(doc(manager().firestore(), attendancePath)));
  });
});
