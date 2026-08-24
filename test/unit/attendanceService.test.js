import assert from 'node:assert/strict';
import {
  __reset, __seed, __get, __collection
} from '../helpers/mocks/firestore.mjs';
import {
  checkIn, checkOut, recordBreakMinutes, breakMinutesForLock, getTodaySession, excuseAbsence, removeExcuse,
  todayKey, attendanceDocId, subscribeMyAttendance, subscribeTeamAttendance
} from '../../src/services/attendanceService.js';

const uid = 'uid-member';
const teamId = 'team-1';

describe('attendanceService — punch clock (mock DB)', () => {
  beforeEach(() => __reset());

  it('checkIn creates the daily doc with zeroed counters', async () => {
    await checkIn(uid, teamId);
    const doc = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.ok(doc);
    assert.equal(doc.uid, uid);
    assert.equal(doc.teamId, teamId);
    assert.equal(doc.lockedMinutes, 0);
    assert.equal(doc.activeMinutes, 0);
    assert.equal(doc.checkOutAt, null);
  });

  it('checkIn is idempotent — second call returns existing, does not overwrite', async () => {
    await checkIn(uid, teamId);
    await recordBreakMinutes(uid, todayKey(), 15);
    const again = await checkIn(uid, teamId);
    assert.equal(again.lockedMinutes, 15); // preserved from the first session
    const doc = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(doc.lockedMinutes, 15);
  });

  it('recordBreakMinutes accumulates locked time', async () => {
    await checkIn(uid, teamId);
    await recordBreakMinutes(uid, todayKey(), 20);
    await recordBreakMinutes(uid, todayKey(), 10);
    const doc = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(doc.lockedMinutes, 30);
  });

  it('recordBreakMinutes ignores non-positive values', async () => {
    await checkIn(uid, teamId);
    await recordBreakMinutes(uid, todayKey(), 0);
    await recordBreakMinutes(uid, todayKey(), -5);
    const doc = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(doc.lockedMinutes, 0);
  });

  it('breakMinutesForLock: MANUAL lock counts as a break (>= 1 minute)', () => {
    const start = Date.now() - 10 * 60 * 1000; // 10 min ago
    const mins = breakMinutesForLock('manual', start);
    assert.ok(mins >= 10);
  });

  it('breakMinutesForLock: "I\'m on a break" button counts as a real break too', () => {
    const start = Date.now() - 15 * 60 * 1000; // 15 min break
    const mins = breakMinutesForLock('break', start);
    assert.ok(mins >= 15);
  });

  it('breakMinutesForLock: AUTO lock is security, NOT a break (0 minutes)', () => {
    const start = Date.now() - 30 * 60 * 1000; // even 30 min idle
    assert.equal(breakMinutesForLock('auto', start), 0);
    // And with no reason at all (fresh login) nothing is recorded either.
    assert.equal(breakMinutesForLock(null, start), 0);
  });

  it('breakMinutesForLock: sub-minute manual lock still records at least 1 min', () => {
    const start = Date.now() - 10 * 1000; // 10 seconds
    assert.equal(breakMinutesForLock('manual', start), 1);
  });

  it('checkOut closes the session with active = elapsed - locked', async () => {
    await checkIn(uid, teamId);
    await recordBreakMinutes(uid, todayKey(), 30);
    // The mock's checkInAt is a plain number; checkOut falls back to Date.now()
    // for elapsed when there is no toMillis, so active >= 0 and locked subtracted.
    const result = await checkOut(uid, todayKey());
    const doc = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(result.activeMinutes, doc.activeMinutes);
    assert.ok(doc.checkOutAt !== null);
    assert.equal(doc.activeMinutes, Math.max(0, doc.activeMinutes)); // never negative
  });

  it('checkOut is idempotent — second call returns the stored doc', async () => {
    await checkIn(uid, teamId);
    await checkOut(uid, todayKey());
    const first = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    await checkOut(uid, todayKey());
    const second = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(first.activeMinutes, second.activeMinutes);
  });

  it('checkIn RE-OPENS a closed same-day doc — re-check-in works after logout', async () => {
    // Simulate: check in → logout (auto-check-out closes the doc) → log back
    // in the same day → click Check In again. Previously checkIn returned the
    // closed doc as-is, so the button silently no-oped (getTodaySession → null).
    await checkIn(uid, teamId);
    await checkOut(uid, todayKey());
    const closed = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.ok(closed.checkOutAt !== null);

    const reopened = await checkIn(uid, teamId);
    assert.equal(reopened.checkOutAt, null);
    const doc = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(doc.checkOutAt, null); // doc is open again
    assert.equal(doc.lockedAtCheckIn, closed.lockedMinutes || 0); // locked baseline anchored
    // getTodaySession now sees an open session again → UI shows Check Out.
    const session = await getTodaySession(uid);
    assert.ok(session);
    assert.equal(session.date, todayKey());
  });

  it('checkOut accumulates active minutes across re-opened segments', async () => {
    // Segment 1: seeded as already checked in 5h ago with 30 locked minutes.
    const past = Date.now() - 5 * 60 * 60 * 1000;
    __seed(`attendance/${attendanceDocId(uid, todayKey())}`, {
      uid, date: todayKey(), teamId,
      checkInAt: past, checkOutAt: null,
      lockedMinutes: 30, activeMinutes: 0, lockedAtCheckIn: 0
    });
    await checkOut(uid, todayKey());
    const afterSeg1 = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(afterSeg1.activeMinutes, 270); // 300 elapsed - 30 locked
    assert.equal(afterSeg1.lockedAtCheckIn, 30);

    // Segment 2: re-check-in, then 2h later with 15 more locked minutes.
    await checkIn(uid, teamId);
    __seed(`attendance/${attendanceDocId(uid, todayKey())}`, {
      ...__get(`attendance/${attendanceDocId(uid, todayKey())}`),
      checkInAt: Date.now() - 2 * 60 * 60 * 1000,
      lockedMinutes: 45 // 30 prior + 15 this segment
    });
    await checkOut(uid, todayKey());
    const afterSeg2 = __get(`attendance/${attendanceDocId(uid, todayKey())}`);
    assert.equal(afterSeg2.activeMinutes, 270 + (120 - 15)); // accumulated
  });

  it('checkOut on a missing doc returns null without writing', async () => {
    const r = await checkOut(uid, todayKey());
    assert.equal(r, null);
  });

  it('getTodaySession returns the open session, null when checked out/missing', async () => {
    assert.equal(await getTodaySession(uid), null);
    await checkIn(uid, teamId);
    const s = await getTodaySession(uid);
    assert.ok(s);
    assert.equal(s.date, todayKey());
    await checkOut(uid, todayKey());
    assert.equal(await getTodaySession(uid), null);
  });

  it('excuseAbsence writes an excused doc with no check-in fields', async () => {
    await excuseAbsence(uid, teamId, '2026-08-10');
    const doc = __get('attendance/2026-08-10_uid-member');
    assert.equal(doc.excused, true);
    assert.equal(doc.checkInAt, null);
    assert.equal(doc.checkOutAt, null);
    assert.equal(doc.lockedMinutes, 0);
    assert.equal(doc.activeMinutes, 0);
  });

  it('removeExcuse deletes the doc', async () => {
    await excuseAbsence(uid, teamId, '2026-08-10');
    await removeExcuse(uid, '2026-08-10');
    assert.equal(__get('attendance/2026-08-10_uid-member'), null);
  });

  it('subscribeMyAttendance filters to the month window', async () => {
    __seed('attendance/2026-08-05_uid-member', { uid, date: '2026-08-05', checkInAt: 1 });
    __seed('attendance/2026-07-31_uid-member', { uid, date: '2026-07-31', checkInAt: 1 });
    __seed('attendance/2026-09-01_uid-member', { uid, date: '2026-09-01', checkInAt: 1 });
    const got = await new Promise((resolve) => {
      subscribeMyAttendance(uid, '2026-08', resolve);
      setTimeout(() => {}, 0);
    });
    // microtask emission is async — poll briefly
    await new Promise(r => setTimeout(r, 10));
    const again = await new Promise((resolve) => {
      subscribeMyAttendance(uid, '2026-08', resolve);
    });
    await new Promise(r => setTimeout(r, 10));
    const dates = again.map(d => d.date).sort();
    assert.deepEqual(dates, ['2026-08-05']);
    void got;
  });

  it('subscribeTeamAttendance filters by team + month', async () => {
    __seed('attendance/2026-08-05_uid-a', { uid: 'uid-a', teamId, date: '2026-08-05', checkInAt: 1 });
    __seed('attendance/2026-08-05_uid-b', { uid: 'uid-b', teamId: 'team-2', date: '2026-08-05', checkInAt: 1 });
    let result = null;
    subscribeTeamAttendance(teamId, '2026-08', (d) => { result = d; });
    await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(result.map(d => d.uid), ['uid-a']);
  });
});
