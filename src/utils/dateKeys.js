// Pure date-key helpers (no Firebase imports — unit-testable in plain Node).
// The working day rolls over at 04:00 LOCAL time: a session started at 2 AM
// belongs to the previous day.

// Local date bucketed at 4 AM: dates before 04:00 belong to the day before.
export const dayKeyAt = (ts) => {
  const d = new Date(ts);
  d.setHours(d.getHours() - 4);
  return d.toISOString().slice(0, 10);
};

export const todayKey = () => dayKeyAt(Date.now());

export const attendanceDocId = (uid, date) => `${date}_${uid}`;

// 'YYYY-MM' -> 'YYYY-MM-01' (lower bound of the month's date range).
export const monthStartKey = (monthKey) => `${monthKey}-01`;

// 'YYYY-MM' -> the NEXT month's 'YYYY-MM-01' (exclusive upper bound), so a
// month query returns exactly that calendar month's docs.
export const nextMonthStartKey = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

// The current calendar month as 'YYYY-MM'.
export const currentMonthKey = () => todayKey().slice(0, 7);
