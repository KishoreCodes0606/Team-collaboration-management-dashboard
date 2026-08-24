import assert from 'node:assert/strict';
import {
  dayKeyAt, todayKey, attendanceDocId, monthStartKey, nextMonthStartKey, currentMonthKey
} from '../../src/utils/dateKeys.js';

describe('dateKeys — 4 AM day rollover', () => {
  it('dayKeyAt: times after 4 AM belong to the same day', () => {
    const d = new Date(2026, 7, 14, 10, 30); // Aug 14 10:30 local
    assert.equal(dayKeyAt(d.getTime()), '2026-08-14');
  });

  it('dayKeyAt: times before 4 AM roll back to the previous day', () => {
    const d = new Date(2026, 7, 14, 2, 30); // Aug 14 02:30 local → Aug 13
    assert.equal(dayKeyAt(d.getTime()), '2026-08-13');
  });

  it('dayKeyAt: exactly 04:00 starts the new day', () => {
    const d = new Date(2026, 7, 14, 4, 0);
    assert.equal(dayKeyAt(d.getTime()), '2026-08-14');
  });

  it('dayKeyAt: midnight (00:00) still belongs to the previous day', () => {
    const d = new Date(2026, 7, 14, 0, 5);
    assert.equal(dayKeyAt(d.getTime()), '2026-08-13');
  });

  it('dayKeyAt: year boundary rollover (Jan 1 02:00 → Dec 31)', () => {
    const d = new Date(2027, 0, 1, 2, 0);
    assert.equal(dayKeyAt(d.getTime()), '2026-12-31');
  });

  it('todayKey returns a YYYY-MM-DD string', () => {
    assert.match(todayKey(), /^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('dateKeys — doc ids & month bounds', () => {
  it('attendanceDocId composes date_uid', () => {
    assert.equal(attendanceDocId('uid-1', '2026-08-14'), '2026-08-14_uid-1');
  });

  it('monthStartKey lower-bounds a month', () => {
    assert.equal(monthStartKey('2026-08'), '2026-08-01');
  });

  it('nextMonthStartKey: mid-year month', () => {
    assert.equal(nextMonthStartKey('2026-08'), '2026-09-01');
  });

  it('nextMonthStartKey: December wraps to January next year', () => {
    assert.equal(nextMonthStartKey('2026-12'), '2027-01-01');
  });

  it('nextMonthStartKey: January is February of same year', () => {
    assert.equal(nextMonthStartKey('2026-01'), '2026-02-01');
  });

  it('currentMonthKey returns YYYY-MM', () => {
    assert.match(currentMonthKey(), /^\d{4}-\d{2}$/);
  });

  it('month query window is exactly one calendar month', () => {
    const mk = '2026-08';
    const lo = monthStartKey(mk);
    const hi = nextMonthStartKey(mk);
    // Every day of August is in range; Sept 1 and July 31 are not.
    assert.ok('2026-08-01' >= lo && '2026-08-01' < hi);
    assert.ok('2026-08-31' >= lo && '2026-08-31' < hi);
    assert.ok(!('2026-07-31' >= lo && '2026-07-31' < hi));
    assert.ok(!('2026-09-01' >= lo && '2026-09-01' < hi));
  });
});
