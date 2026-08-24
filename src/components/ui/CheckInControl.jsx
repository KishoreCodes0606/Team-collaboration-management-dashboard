import React, { useState, useEffect } from 'react';
import { LogIn, LogOut, Coffee, Clock3 } from 'lucide-react';
import { todayKey } from '../../services/attendanceService';

const fmtMins = (mins) => {
  const m = Math.max(0, Math.round(mins || 0));
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

const fmtTime = (ts) =>
  ts && ts.toDate ? ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

// Check-in / check-out punch-clock control (TEAM MEMBERS ONLY — leaders and
// super users observe via analytics, they never punch the clock; the rules
// enforce this server-side too). Shared between the Team Member dashboard and
// the Reports & Analytics view so the two always stay in sync.
//
// A session is "active" when today's doc exists with no check-out yet.
// sessionLiveMins = elapsed since check-in minus break (locked) minutes, so a
// member on a real break sees the clock paused at their working total.
export default function CheckInControl({ session, onCheckIn, onCheckOut, onStartBreak }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(iv);
  }, []);

  const sessionActive = session && session.date === todayKey() && !session.checkOutAt;
  const sessionLiveMins = sessionActive && session.checkInAt && session.checkInAt.toMillis
    ? Math.max(0, Math.round((now - session.checkInAt.toMillis()) / 60000) - (session.lockedMinutes || 0))
    : (session?.activeMinutes || 0);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 transition-all ${
        sessionActive
          ? 'border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-slate-900/60 to-slate-900/70 shadow-lg shadow-emerald-500/5'
          : 'border-slate-700/80 bg-slate-900/70'
      }`}
    >
      {/* soft glow corner */}
      <div
        className={`pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl ${
          sessionActive ? 'bg-emerald-500/10' : 'bg-cyan-500/5'
        }`}
      />

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Status block */}
        <div className="flex items-center space-x-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
              sessionActive
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}
          >
            {sessionActive ? (
              <Clock3 className="w-6 h-6" />
            ) : (
              <LogIn className="w-6 h-6" />
            )}
          </div>

          <div>
            {sessionActive ? (
              <>
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow shadow-emerald-400/60" />
                  <span className="text-sm font-extrabold text-emerald-300 uppercase tracking-wider">
                    On the Clock
                  </span>
                </div>
                <div className="text-xs text-slate-400 font-mono mt-1">
                  Checked in <span className="text-emerald-300">{fmtTime(session.checkInAt)}</span>
                  <span className="text-slate-600 mx-1.5">•</span>
                  active <span className="text-amber-300 font-bold">{fmtMins(sessionLiveMins)}</span>
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-extrabold text-slate-200 uppercase tracking-wider">
                  Not Checked In
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Punch in to start your day — the working day rolls over at <span className="text-slate-300 font-mono">4:00 AM</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {sessionActive ? (
            <>
              <button
                onClick={onStartBreak}
                title="Real break — the clock pauses and this time is excluded from working hours. Auto-locks (idle security) are NOT breaks."
                className="flex items-center space-x-1.5 bg-amber-600/90 hover:bg-amber-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-amber-600/20 hover:shadow-amber-500/30 hover:-translate-y-0.5"
              >
                <Coffee className="w-4 h-4" />
                <span>I'm on a break</span>
              </button>
              <button
                onClick={onCheckOut}
                className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-rose-600/20 hover:shadow-rose-500/30 hover:-translate-y-0.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Check Out</span>
              </button>
            </>
          ) : (
            <button
              onClick={onCheckIn}
              className="flex items-center space-x-1.5 bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-slate-950 font-bold text-sm px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-emerald-600/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5"
            >
              <LogIn className="w-4 h-4" />
              <span>Check In</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
