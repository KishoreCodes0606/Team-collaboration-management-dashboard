import assert from 'node:assert/strict';
import {
  ROLE_TO_SNAKE, toUIMember, toUITeam,
  REMOVED_TTL_DAYS, isRemovedExpired, normalizeEmail
} from '../../src/utils/teamModel.js';

describe('teamModel — role maps', () => {
  it('ROLE_TO_SNAKE covers all display roles incl. legacy Team Leader', () => {
    assert.equal(ROLE_TO_SNAKE['Super User'], 'super_user');
    assert.equal(ROLE_TO_SNAKE['Project Manager'], 'project_manager');
    assert.equal(ROLE_TO_SNAKE['Team Leader'], 'project_manager');
    assert.equal(ROLE_TO_SNAKE['Team Member'], 'team_member');
  });
});

describe('teamModel — toUIMember', () => {
  it('maps a full member doc to UI shape', () => {
    const m = toUIMember('u1', {
      name: 'Daksh Singh', email: 'd@x.com', role: 'team_member',
      avatarUrl: '/a.png', badges: ['b1'], ratingHistory: [{ stars: 5 }],
      status: 'active', team: 'Lead SEO Core', teamId: 'lead-seo-core',
      deletedAt: { t: 1 }, previousTeam: 'Old', previousTeamId: 'old'
    });
    assert.equal(m.id, 'u1');
    assert.equal(m.name, 'Daksh Singh');
    assert.equal(m.role, 'Team Member');
    assert.equal(m.photo, '/a.png');
    assert.equal(m.teamId, 'lead-seo-core');
    assert.equal(m.previousTeamId, 'old');
    assert.deepEqual(m.ratingHistory, [{ stars: 5 }]);
  });

  it('fills safe defaults for a sparse doc', () => {
    const m = toUIMember('u2', {});
    assert.equal(m.name, 'Unknown');
    assert.equal(m.email, '');
    assert.equal(m.role, 'Team Member');
    assert.equal(m.photo, '/profile-pic.png');
    assert.deepEqual(m.badges, []);
    assert.equal(m.status, 'active');
    assert.equal(m.deletedAt, null);
  });

  it('falls back to raw role when unknown', () => {
    const m = toUIMember('u3', { role: 'executive' });
    assert.equal(m.role, 'executive');
  });
});

describe('teamModel — toUITeam', () => {
  it('maps a team doc', () => {
    const t = toUITeam('team-1', { name: 'Lead SEO Core', description: 'd', managerUid: 'm1', managerName: 'Boss' });
    assert.equal(t.id, 'team-1');
    assert.equal(t.name, 'Lead SEO Core');
    assert.equal(t.managerUid, 'm1');
    assert.equal(t.managerName, 'Boss');
  });

  it('defaults name to the id and description to empty', () => {
    const t = toUITeam('team-x', {});
    assert.equal(t.name, 'team-x');
    assert.equal(t.description, '');
    assert.equal(t.managerUid, null);
  });
});

describe('teamModel — removed-member TTL', () => {
  const daysAgo = (n) => ({ deletedAt: { toDate: () => new Date(Date.now() - n * 24 * 60 * 60 * 1000) } });

  it('REMOVED_TTL_DAYS is 30', () => {
    assert.equal(REMOVED_TTL_DAYS, 30);
  });

  it('expired when older than TTL', () => {
    assert.equal(isRemovedExpired(daysAgo(31)), true);
    assert.equal(isRemovedExpired(daysAgo(40)), true);
  });

  it('not expired within TTL', () => {
    assert.equal(isRemovedExpired(daysAgo(1)), false);
    assert.equal(isRemovedExpired(daysAgo(29)), false);
  });

  it('respects a custom ttl', () => {
    assert.equal(isRemovedExpired(daysAgo(5), 3), true);
    assert.equal(isRemovedExpired(daysAgo(5), 10), false);
  });

  it('never expires a member without deletedAt or toDate', () => {
    assert.equal(isRemovedExpired({}), false);
    assert.equal(isRemovedExpired({ deletedAt: null }), false);
    assert.equal(isRemovedExpired(null), false);
    assert.equal(isRemovedExpired({ deletedAt: { t: 1 } }), false);
  });
});

describe('teamModel — normalizeEmail', () => {
  it('trims, lowercases, and stringifies', () => {
    assert.equal(normalizeEmail('  DAKSH@X.COM  '), 'daksh@x.com');
    assert.equal(normalizeEmail('a@b.com'), 'a@b.com');
    assert.equal(normalizeEmail(null), '');
    assert.equal(normalizeEmail(undefined), '');
    assert.equal(normalizeEmail(123), '123');
  });
});
