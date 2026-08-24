import { db, auth } from './firebase';
import {
  collection, doc, onSnapshot, getDoc, setDoc, updateDoc, deleteDoc,
  query, where, increment, serverTimestamp
} from 'firebase/firestore';
import {
  dayKeyAt, todayKey, attendanceDocId, monthStartKey, nextMonthStartKey, currentMonthKey
} from '../utils/dateKeys';

// =============================================================================
// Attendance / punch-clock (Spark-friendly, ~2-3 writes/user/day).
//
// One doc per member per day: attendance/{`date_uid`}. The working day rolls
// over at 04:00 LOCAL time — a session started at 2 AM belongs to the previous
// day. Breaks are accumulated as lockedMinutes: written incrementally on each
// unlock (durable against crashes), and subtracted at check-out to yield
// activeMinutes = (checkOutAt - checkInAt) - lockedMinutes. Wall-clock values
// are client-trusted (no functions on Spark — same tradeoff as audit logs);
// rules enforce identity, one-per-day and team integrity.
// =============================================================================

// Re-export the pure helpers so existing importers keep working:
export { dayKeyAt, todayKey, attendanceDocId, monthStartKey, nextMonthStartKey, currentMonthKey } from '../utils/dateKeys';

// --- Writes ----------------------------------------------------------------

// Opens the day's session. Three cases:
//  - No doc yet        → create today's doc (fresh check-in).
//  - Doc OPEN          → idempotent, return the existing session unchanged.
//  - Doc CLOSED        → the member logged out (auto-check-out) earlier today
//    and is back: RE-OPEN the same day's doc as a NEW segment. This is what
//    makes re-check-in work after a logout — without it the button silently
//    no-ops because the doc exists and checkIn used to return it as-is.
// Segment accounting: activeMinutes ACCUMULATES across segments (each check-out
// adds its own segment's active time), and lockedAtCheckIn anchors the locked
// baseline so a segment only subtracts ITS OWN break minutes.
export const checkIn = async (uid, teamId) => {
  const date = todayKey();
  const id = attendanceDocId(uid, date);
  const ref = doc(db, 'attendance', id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    if (!data.checkOutAt) {
      return { id, date, ...data };
    }
    // Re-open: keep accumulated activeMinutes, anchor locked baseline to the
    // current locked total so the new segment only subtracts its own breaks.
    await updateDoc(ref, {
      checkInAt: serverTimestamp(),
      checkOutAt: null,
      lockedAtCheckIn: data.lockedMinutes || 0,
      updatedAt: serverTimestamp()
    });
    return { id, date, ...data, checkInAt: null, checkOutAt: null, lockedAtCheckIn: data.lockedMinutes || 0 };
  }
  await setDoc(ref, {
    uid,
    date,
    teamId: teamId || '',
    checkInAt: serverTimestamp(),
    checkOutAt: null,
    lockedMinutes: 0,
    activeMinutes: 0,
    lockedAtCheckIn: 0,
    updatedAt: serverTimestamp()
  });
  return { id, uid, date, teamId: teamId || '', checkInAt: null, checkOutAt: null, lockedMinutes: 0, activeMinutes: 0, lockedAtCheckIn: 0 };
};

// A lock only counts as a BREAK when the member locked the session THEMSELVES
// (manual lock button / shortcut = a deliberate break). AUTO-lock is a security
// idle-timer — the member may be working in other apps or tabs while the page
// sits open, so those minutes are working time and must NOT be subtracted.
// 'manual' (Navbar/Sidebar lock) and 'break' (explicit "I'm on a break") are
// REAL breaks → elapsed minutes recorded. 'auto' (idle security timer) → 0.
// Pure — unit-testable.
export const breakMinutesForLock = (lockKind, lockStartMs) => {
  if (lockKind !== 'manual' && lockKind !== 'break') return 0;
  return Math.max(1, Math.round((Date.now() - lockStartMs) / 60000));
};

// Durable break accounting (decision 1b): each unlock writes the minutes that
// just elapsed so a crash/refresh never loses them.
export const recordBreakMinutes = async (uid, date, minutes) => {
  if (!minutes || minutes <= 0) return;
  await updateDoc(doc(db, 'attendance', attendanceDocId(uid, date)), {
    lockedMinutes: increment(minutes),
    updatedAt: serverTimestamp()
  });
};

// Closes the current segment: this segment's active = elapsed - (this
// segment's locked minutes). The segment's locked = total locked minus the
// lockedAtCheckIn baseline, so a re-opened session never double-counts the
// previous segment's breaks. activeMinutes accumulates across segments.
export const checkOut = async (uid, date) => {
  const ref = doc(db, 'attendance', attendanceDocId(uid, date));
  const snap = await getDoc(ref);
  if (!snap.exists() || snap.data().checkOutAt) {
    return snap.exists() ? snap.data() : null;
  }
  const data = snap.data();
  // Real Firestore stores a Timestamp (has toMillis); the unit-test mock stores
  // a plain epoch number — accept both so elapsed is computed from the stored
  // check-in time instead of degenerating to zero.
  const startedMs = data.checkInAt
    ? (typeof data.checkInAt.toMillis === 'function' ? data.checkInAt.toMillis() : data.checkInAt)
    : Date.now();
  const elapsedMin = Math.max(0, Math.round((Date.now() - startedMs) / 60000));
  const segLocked = Math.max(0, (data.lockedMinutes || 0) - (data.lockedAtCheckIn || 0));
  const segActive = Math.max(0, elapsedMin - segLocked);
  const totalActive = (data.activeMinutes || 0) + segActive;
  await updateDoc(ref, {
    checkOutAt: serverTimestamp(),
    activeMinutes: totalActive,
    lockedAtCheckIn: data.lockedMinutes || 0,
    updatedAt: serverTimestamp()
  });
  return { ...data, checkOutAt: null, activeMinutes: totalActive, lockedAtCheckIn: data.lockedMinutes || 0 };
};

// Leader (own team) or super user (any team) marks a member's missed day as
// EXCUSED so it doesn't count against their attendance %. One doc per day,
// same `date_uid` convention, excused=true and NO check-in fields — rules
// enforce the leader/super-only create and that the target is another member.
export const excuseAbsence = async (uid, teamId, date) => {
  await setDoc(doc(db, 'attendance', attendanceDocId(uid, date)), {
    uid,
    date,
    teamId: teamId || '',
    excused: true,
    excusedBy: auth.currentUser?.uid || null,
    checkInAt: null,
    checkOutAt: null,
    lockedMinutes: 0,
    activeMinutes: 0,
    updatedAt: serverTimestamp()
  });
};

// Removes an excuse (deletes the excused-absence doc — manager may only do
// this for their own team's excused docs; super user anything).
export const removeExcuse = async (uid, date) => {
  await deleteDoc(doc(db, 'attendance', attendanceDocId(uid, date)));
};

// Best-effort auto check-out (tab close / visibilitychange) — fire and forget.
export const autoCheckOut = (uid, date) => {
  if (!uid || !date) return;
  checkOut(uid, date).catch(() => {});
};

// The member's OPEN session for today (exists + no check-out), if any.
export const getTodaySession = async (uid) => {
  const date = todayKey();
  const ref = doc(db, 'attendance', attendanceDocId(uid, date));
  const snap = await getDoc(ref);
  if (!snap.exists() || snap.data().checkOutAt) return null;
  return { id: snap.id, date, ...snap.data() };
};

// --- Reads -----------------------------------------------------------------

// The signed-in member's own attendance for a given month ('YYYY-MM', defaults
// to the current month). Browsing history only READS existing docs — no extra
// writes or storage — so past months are free to visit.
export const subscribeMyAttendance = (uid, monthKey, callback) => {
  const mk = monthKey || currentMonthKey();
  const q = query(
    collection(db, 'attendance'),
    where('uid', '==', uid),
    where('date', '>=', monthStartKey(mk)),
    where('date', '<', nextMonthStartKey(mk))
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
};

// One team's attendance for a given month — manager (own team, rules-scoped)
// or super user (any team via the analytics team selector).
export const subscribeTeamAttendance = (teamId, monthKey, callback) => {
  if (!teamId) return () => {};
  const mk = monthKey || currentMonthKey();
  const q = query(
    collection(db, 'attendance'),
    where('teamId', '==', teamId),
    where('date', '>=', monthStartKey(mk)),
    where('date', '<', nextMonthStartKey(mk))
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
};
