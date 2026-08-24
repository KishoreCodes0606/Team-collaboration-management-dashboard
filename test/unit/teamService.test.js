import assert from 'node:assert/strict';
import {
  __reset, __seed, __get, __collection
} from '../helpers/mocks/firestore.mjs';
import {
  getMemberDoc, getMemberRole, updateMemberRole, updateMemberStatus, updateMemberProfile,
  assignMemberTeam, deleteMember, restoreMember, purgeMember, isRemovedExpired,
  createTeam, updateTeam, deleteTeamWithMembers, restoreTeam,
  createMemberInvite, deleteMemberInvite, restoreMemberInvite, subscribeTeamMembers,
  subscribeRemovedMembers, subscribeTeams, subscribeMyTeam, subscribePendingMembers
} from '../../src/services/teamService.js';

describe('teamService — members (mock DB)', () => {
  beforeEach(() => __reset());

  it('getMemberDoc maps doc to UI shape', async () => {
    __seed('teamMembers/uid-a', { name: 'Daksh', email: 'd@x.com', role: 'team_member', teamId: 'team-1' });
    const m = await getMemberDoc('uid-a');
    assert.equal(m.id, 'uid-a');
    assert.equal(m.role, 'Team Member');
  });

  it('getMemberDoc returns null for missing', async () => {
    assert.equal(await getMemberDoc('nope'), null);
  });

  it('getMemberRole returns snake_case role or null', async () => {
    __seed('teamMembers/uid-a', { role: 'project_manager' });
    assert.equal(await getMemberRole('uid-a'), 'project_manager');
    assert.equal(await getMemberRole('missing'), null);
  });

  it('updateMemberRole / updateMemberStatus / updateMemberProfile / assignMemberTeam write fields', async () => {
    __seed('teamMembers/uid-a', { name: 'Daksh', role: 'team_member', team: '', teamId: '' });
    await updateMemberRole('uid-a', 'project_manager');
    await updateMemberStatus('uid-a', 'deleted');
    await updateMemberProfile('uid-a', { name: 'Daksh S', team: 'Lead SEO Core', teamId: 'lead-seo-core' });
    await assignMemberTeam('uid-a', 'team-2', 'Team CRM');
    const m = __get('teamMembers/uid-a');
    assert.equal(m.role, 'project_manager');
    assert.equal(m.status, 'deleted');
    assert.equal(m.name, 'Daksh S');
    assert.equal(m.teamId, 'team-2');
    assert.equal(m.team, 'Team CRM');
  });

  it('updateMemberProfile persists a base64 photo (Spark avatar)', async () => {
    __seed('teamMembers/uid-a', { name: 'Daksh', role: 'team_member', team: '', teamId: '' });
    const dataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='; // tiny stand-in
    await updateMemberProfile('uid-a', { photo: dataUrl });
    assert.equal(__get('teamMembers/uid-a').photo, dataUrl);
    // photo is optional — a name-only update must not wipe an existing one
    await updateMemberProfile('uid-a', { name: 'Daksh S' });
    assert.equal(__get('teamMembers/uid-a').photo, dataUrl);
  });

  it('deleteMember soft-deletes and stashes previous team; restore brings it back', async () => {
    __seed('teamMembers/uid-a', { name: 'Daksh', role: 'team_member', team: 'Lead SEO Core', teamId: 'lead-seo-core', status: 'active' });
    await deleteMember('uid-a', { previousTeamId: 'lead-seo-core', previousTeam: 'Lead SEO Core' });
    let m = __get('teamMembers/uid-a');
    assert.equal(m.status, 'deleted');
    assert.equal(m.teamId, '');
    assert.equal(m.previousTeamId, 'lead-seo-core');

    await restoreMember({ id: 'uid-a', role: 'Team Member', previousTeamId: 'lead-seo-core', previousTeam: 'Lead SEO Core' });
    m = __get('teamMembers/uid-a');
    assert.equal(m.status, 'active');
    assert.equal(m.teamId, 'lead-seo-core');
    assert.equal(m.previousTeamId, undefined); // stash cleared
  });

  it('restoreMember with no stash falls back to team_member role + empty team', async () => {
    __seed('teamMembers/uid-a', { name: 'Daksh', role: 'team_member', teamId: '', team: '', status: 'deleted' });
    await restoreMember({ id: 'uid-a' });
    const m = __get('teamMembers/uid-a');
    assert.equal(m.status, 'active');
    assert.equal(m.role, 'team_member');
    assert.equal(m.teamId, '');
  });

  it('purgeMember deletes the doc', async () => {
    __seed('teamMembers/uid-a', {});
    await purgeMember('uid-a');
    assert.equal(__get('teamMembers/uid-a'), null);
  });

  it('subscribeTeamMembers excludes soft-deleted members', async () => {
    __seed('teamMembers/uid-a', { name: 'A', role: 'team_member', teamId: 'team-1', status: 'active' });
    __seed('teamMembers/uid-b', { name: 'B', role: 'team_member', teamId: 'team-1', status: 'deleted' });
    let result = null;
    subscribeTeamMembers({ role: 'project_manager', teamId: 'team-1' }, (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(result.map(m => m.id), ['uid-a']);
  });

  it('subscribeRemovedMembers returns only deleted members', async () => {
    __seed('teamMembers/uid-a', { name: 'A', role: 'team_member', teamId: '', status: 'deleted' });
    __seed('teamMembers/uid-b', { name: 'B', role: 'team_member', teamId: 'team-1', status: 'active' });
    let result = null;
    subscribeRemovedMembers((d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(result.map(m => m.id), ['uid-a']);
  });
});

describe('teamService — teams (mock DB)', () => {
  beforeEach(() => __reset());

  it('createTeam validates name and writes the doc', async () => {
    const id = await createTeam({ name: '  Team CRM  ', description: 'd', managerUid: 'm1', managerName: 'Boss' });
    assert.ok(id);
    const teams = __collection('teams');
    assert.equal(teams.length, 1);
    assert.equal(teams[0].name, 'Team CRM'); // trimmed
    assert.equal(teams[0].managerUid, 'm1');
  });

  it('createTeam rejects empty name', async () => {
    await assert.rejects(() => createTeam({ name: '   ' }), /Team name is required/);
    await assert.rejects(() => createTeam({}), /Team name is required/);
  });

  it('updateTeam merges patch + updatedAt', async () => {
    __seed('teams/team-1', { name: 'Old', description: 'x' });
    await updateTeam('team-1', { description: 'new desc' });
    const t = __get('teams/team-1');
    assert.equal(t.name, 'Old');
    assert.equal(t.description, 'new desc');
  });

  it('deleteTeamWithMembers atomically moves members + deletes team', async () => {
    __seed('teams/team-1', { name: 'Old Team' });
    __seed('teamMembers/uid-a', { name: 'A', teamId: 'team-1' });
    __seed('teamMembers/uid-b', { name: 'B', teamId: 'team-1' });
    await deleteTeamWithMembers('team-1', ['uid-a', 'uid-b'], { id: 'team-2', name: 'Team CRM' });
    assert.equal(__get('teams/team-1'), null);
    assert.equal(__get('teamMembers/uid-a').teamId, 'team-2');
    assert.equal(__get('teamMembers/uid-a').team, 'Team CRM');
    assert.equal(__get('teamMembers/uid-b').teamId, 'team-2');
  });

  it('deleteTeamWithMembers with no destination unassigns members', async () => {
    __seed('teams/team-1', { name: 'Old Team' });
    __seed('teamMembers/uid-a', { name: 'A', teamId: 'team-1' });
    await deleteTeamWithMembers('team-1', ['uid-a'], null);
    assert.equal(__get('teamMembers/uid-a').teamId, '');
    assert.equal(__get('teamMembers/uid-a').team, '');
  });

  it('restoreTeam recreates the team doc and moves members back atomically', async () => {
    __seed('teamMembers/uid-a', { name: 'A', teamId: 'team-2' });
    await restoreTeam({ id: 'team-1', name: 'Old Team', description: 'd', managerUid: 'm1', managerName: 'Boss' }, ['uid-a']);
    assert.ok(__get('teams/team-1'));
    assert.equal(__get('teams/team-1').name, 'Old Team');
    assert.equal(__get('teamMembers/uid-a').teamId, 'team-1');
    assert.equal(__get('teamMembers/uid-a').team, 'Old Team');
  });

  it('subscribeTeams maps all teams; subscribeMyTeam maps one', async () => {
    __seed('teams/team-1', { name: 'One' });
    __seed('teams/team-2', { name: 'Two' });
    let all = null;
    subscribeTeams((d) => { all = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(all.length, 2);

    let one = null;
    subscribeMyTeam('team-1', (d) => { one = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(one.length, 1);
    assert.equal(one[0].name, 'One');
  });
});

describe('teamService — invites (mock DB)', () => {
  beforeEach(() => __reset());

  it('createMemberInvite normalizes email + validates', async () => {
    const key = await createMemberInvite({ name: 'New Hire', email: '  NEW@X.COM ', role: 'team_member', team: 'T', teamId: 't1' });
    assert.equal(key, 'new@x.com');
    const doc = __get('pendingMembers/new@x.com');
    assert.equal(doc.email, 'new@x.com');
    assert.equal(doc.status, 'invited');
  });

  it('createMemberInvite carries an optional photo to the member on signup', async () => {
    const dataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='; // tiny stand-in
    const key = await createMemberInvite({ name: 'New Hire', email: 'new@x.com', role: 'team_member', team: 'T', teamId: 't1', photo: dataUrl });
    assert.equal(key, 'new@x.com');
    const doc = __get('pendingMembers/new@x.com');
    assert.equal(doc.photo, dataUrl);
  });

  it('createMemberInvite rejects missing name/email', async () => {
    await assert.rejects(() => createMemberInvite({ name: '', email: 'a@b.com' }), /Name and email are required/);
    await assert.rejects(() => createMemberInvite({ name: 'X', email: '  ' }), /Name and email are required/);
  });

  it('deleteMemberInvite + restoreMemberInvite round-trip', async () => {
    __seed('pendingMembers/a@x.com', { name: 'A', email: 'a@x.com', role: 'team_member', status: 'invited' });
    await deleteMemberInvite('a@x.com');
    assert.equal(__get('pendingMembers/a@x.com'), null);
    await restoreMemberInvite({ email: 'A@X.com', name: 'A', role: 'team_member', team: '', teamId: '' });
    const doc = __get('pendingMembers/a@x.com');
    assert.ok(doc);
    assert.equal(doc.name, 'A');
  });

  it('subscribePendingMembers maps docs', async () => {
    __seed('pendingMembers/a@x.com', { name: 'A', email: 'a@x.com', role: 'team_member' });
    let result = null;
    subscribePendingMembers((d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(result.length, 1);
    assert.equal(result[0].email, 'a@x.com');
    assert.equal(result[0].id, 'a@x.com');
  });
});

describe('teamService — isRemovedExpired sanity via service export', () => {
  it('isRemovedExpired is exported and works', () => {
    const old = { deletedAt: { toDate: () => new Date(Date.now() - 31 * 24 * 3600 * 1000) } };
    assert.equal(isRemovedExpired(old), true);
  });
});
