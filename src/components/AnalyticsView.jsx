import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid, Legend
} from 'recharts';
import {
  BarChart3, TrendingUp, Clock, Star, Zap,
  CalendarCheck, Coffee, UserCheck, Layers
} from 'lucide-react';
import SectionHeader from './ui/SectionHeader';
import CheckInControl from './ui/CheckInControl';
import { subscribeMyAttendance, subscribeTeamAttendance, todayKey, currentMonthKey } from '../services/attendanceService';

// --- helpers ----------------------------------------------------------------

const fmtMins = (mins) => {
  const m = Math.max(0, Math.round(mins || 0));
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

const fmtTime = (ts) =>
  ts && ts.toDate ? ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

const pad = (n) => String(n).padStart(2, '0');

// Number of Mon–Fri days in the given month ('YYYY-MM'), capped at today for
// the current month — the denominator for attendance % so weekends never
// count against anyone.
const monthWorkdays = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  const today = new Date();
  const lastDay = (y === today.getFullYear() && m === today.getMonth() + 1)
    ? today.getDate()
    : new Date(y, m, 0).getDate();
  let count = 0;
  for (let day = 1; day <= lastDay; day++) {
    const wd = new Date(y, m - 1, day).getDay();
    if (wd !== 0 && wd !== 6) count++;
  }
  return count || 1;
};

// Day cells for the given month ('YYYY-MM'): the full calendar days in it.
const monthDayCells = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  return Array.from({ length: days }, (_, i) => i + 1);
};

const monthDayKey = (monthKey, day) => `${monthKey}-${pad(day)}`;

const monthLabel = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
};

// Shift a 'YYYY-MM' key by ±n months.
const shiftMonth = (monthKey, delta) => {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export default function AnalyticsView({ tasks, teamMembers, currentUser, teams, attendanceSession, onCheckIn, onCheckOut, onStartBreak, onExcuseAbsence, onRemoveExcuse }) {
  const isSuper = currentUser?.role === 'Super User';
  const isMember = currentUser?.role === 'Team Member';
  const isLeader = isSuper || currentUser?.role === 'Project Manager' || currentUser?.role === 'Team Leader';
  const myTeamId = currentUser?.teamId || '';

  const [selectedTeamId, setSelectedTeamId] = useState('');
  // Leader/super drill-down: '' = the whole team, otherwise one member's id.
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [myAttendance, setMyAttendance] = useState([]);
  const [teamAttendance, setTeamAttendance] = useState([]);
  const [now, setNow] = useState(Date.now());
  // Viewed month ('YYYY-MM') for the attendance grid + observation tables.
  // History browsing only reads existing docs (no writes/storage), so going
  // back is free; the future is clamped to the current month.
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const thisMonth = currentMonthKey();

  // Super user: default the team selector to the first team (or their own).
  useEffect(() => {
    if (isSuper && !selectedTeamId && (teams.length || myTeamId)) {
      setSelectedTeamId(teams[0]?.id || myTeamId);
    }
  }, [isSuper, selectedTeamId, teams, myTeamId]);

  // Live tick so open-session hours advance without a reload.
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(iv);
  }, []);

  // Everyone's own attendance for the viewed month (their "My Attendance" card).
  useEffect(() => {
    if (!currentUser?.id) return;
    const unsub = subscribeMyAttendance(currentUser.id, monthKey, setMyAttendance);
    return () => unsub();
  }, [currentUser?.id, monthKey]);

  // Leaders observe ONE team's attendance: managers their own (rules-scoped),
  // super the team picked in the selector.
  const resolvedTeamId = isSuper ? (selectedTeamId || myTeamId) : myTeamId;
  useEffect(() => {
    if (!isLeader || !resolvedTeamId) return;
    const unsub = subscribeTeamAttendance(resolvedTeamId, monthKey, setTeamAttendance);
    return () => unsub();
  }, [isLeader, resolvedTeamId, monthKey]);

  // Team-scoped members: super filters by the selected team; managers/members
  // already receive only their own team from the rules-scoped subscription.
  const scopedMembers = useMemo(
    () => (isSuper ? teamMembers.filter((m) => m.teamId === resolvedTeamId) : teamMembers),
    [isSuper, resolvedTeamId, teamMembers]
  );

  // Changing the observed team resets the drill-down back to the whole team.
  useEffect(() => {
    setSelectedMemberId('');
  }, [resolvedTeamId]);

  // Attendance is team-member level only — leaders/super observe MEMBERS, not
  // each other, so managers are excluded from the observation tables/dropdown.
  const attendanceMembers = scopedMembers.filter((m) => m.role === 'Team Member');
  const selectedMember = attendanceMembers.find((m) => m.id === selectedMemberId) || null;

  // --- existing task analytics ----------------------------------------------
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const underReview = tasks.filter((t) => t.status === 'Under Review').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const notStarted = tasks.filter((t) => t.status === 'Not Started').length;

  const statusData = [
    { name: 'Completed', value: completed, color: '#10B981' },
    { name: 'Under Review', value: underReview, color: '#F59E0B' },
    { name: 'In Progress', value: inProgress, color: '#06B6D4' },
    { name: 'Not Started', value: notStarted, color: '#64748B' }
  ];

  const memberPerformanceData = scopedMembers
    .filter((m) => m.role !== 'Project Manager' && m.role !== 'Team Leader')
    .map((m) => {
      const mTasks = tasks.filter((t) => t.assignedTo === m.id);
      const mDone = mTasks.filter((t) => t.status === 'Completed').length;
      return {
        name: m.name.split(' ')[0],
        fullName: m.name,
        completed: mDone,
        assigned: mTasks.length
      };
    });

  const priorityData = [
    { priority: 'Urgent', count: tasks.filter((t) => t.priority === 'Urgent').length, fill: '#EF4444' },
    { priority: 'High', count: tasks.filter((t) => t.priority === 'High').length, fill: '#F59E0B' },
    { priority: 'Medium', count: tasks.filter((t) => t.priority === 'Medium').length, fill: '#06B6D4' },
    { priority: 'Low', count: tasks.filter((t) => t.priority === 'Low').length, fill: '#64748B' }
  ];

  // --- attendance -----------------------------------------------------------

  // Open session (from App): today's doc with no check-out yet.
  const sessionActive = attendanceSession && attendanceSession.date === todayKey() && !attendanceSession.checkOutAt;
  const sessionLiveMins = sessionActive && attendanceSession.checkInAt && attendanceSession.checkInAt.toMillis
    ? Math.max(0, Math.round((now - attendanceSession.checkInAt.toMillis()) / 60000) - (attendanceSession.lockedMinutes || 0))
    : (attendanceSession?.activeMinutes || 0);

  const myDocsByDate = useMemo(() => {
    const map = {};
    for (const d of myAttendance) map[d.date] = d;
    return map;
  }, [myAttendance]);

  const myPresentDays = myAttendance.filter((d) => d.checkInAt).length;
  const myExcusedDays = myAttendance.filter((d) => d.excused && !d.checkInAt).length;
  const workdays = monthWorkdays(monthKey);
  // Excused days drop out of the denominator — a marked absence doesn't count
  // against the attendance rate.
  const myDenominator = Math.max(1, workdays - myExcusedDays);

  // Leader observation: group the team's docs by member uid.
  const byUid = useMemo(() => {
    const map = {};
    for (const d of teamAttendance) (map[d.uid] = map[d.uid] || []).push(d);
    return map;
  }, [teamAttendance]);

  const teamRows = attendanceMembers.map((m) => {
    const docs = byUid[m.id] || [];
    const present = docs.filter((d) => d.checkInAt);
    const excused = docs.filter((d) => d.excused && !d.checkInAt);
    const minutes = present.reduce((s, d) => s + (d.activeMinutes || 0), 0);
    const assigned = tasks.filter((t) => t.assignedTo === m.id).length;
    const done = tasks.filter((t) => t.assignedTo === m.id && t.status === 'Completed').length;
    const history = m.ratingHistory || [];
    const avg = history.length ? (history.reduce((s, r) => s + (r.stars || 0), 0) / history.length).toFixed(1) : '—';
    const todayDoc = docs.find((d) => d.date === todayKey());
    return {
      member: m,
      present,
      excused: excused.length,
      minutes,
      attendancePct: Math.round((present.length / Math.max(1, workdays - excused.length)) * 100),
      assigned,
      done,
      completionPct: assigned ? Math.round((done / assigned) * 100) : 0,
      avg,
      todayDoc
    };
  });

  const checkedInNow = teamRows.filter((r) => r.todayDoc && !r.todayDoc.checkOutAt);

  // --- individual member drill-down (leader/super) --------------------------
  const memberDocs = selectedMember ? byUid[selectedMember.id] || [] : [];
  const memberPresent = memberDocs.filter((d) => d.checkInAt);
  const memberExcused = memberDocs.filter((d) => d.excused && !d.checkInAt);
  const memberHours = memberPresent.reduce((s, d) => s + (d.activeMinutes || 0), 0);
  const memberAssigned = selectedMember ? tasks.filter((t) => t.assignedTo === selectedMember.id).length : 0;
  const memberDone = selectedMember ? tasks.filter((t) => t.assignedTo === selectedMember.id && t.status === 'Completed').length : 0;
  const memberHistory = selectedMember?.ratingHistory || [];
  const memberAvg = memberHistory.length ? (memberHistory.reduce((s, r) => s + (r.stars || 0), 0) / memberHistory.length).toFixed(1) : '—';
  const memberToday = memberDocs.find((d) => d.date === todayKey()) || null;

  const memberStats = selectedMember
    ? [
        { label: 'Attendance Rate', value: `${Math.round((memberPresent.length / Math.max(1, workdays - memberExcused.length)) * 100)}%`, color: 'text-cyan-400' },
        { label: 'Present Days', value: `${memberPresent.length}/${workdays}`, color: 'text-emerald-300' },
        { label: 'Excused Days', value: memberExcused.length, color: 'text-amber-300' },
        { label: 'Hours Worked', value: fmtMins(memberHours), color: 'text-slate-300' },
        { label: 'Tasks Done / Assigned', value: `${memberDone}/${memberAssigned}`, color: 'text-cyan-400' },
        { label: 'Completion %', value: memberAssigned ? `${Math.round((memberDone / memberAssigned) * 100)}%` : '—', color: 'text-emerald-400' },
        { label: 'Avg Rating', value: memberAvg, color: 'text-amber-300' }
      ]
    : [];

  const dayCells = monthDayCells(monthKey);

  const heat = (memberId, day) => {
    const docs = byUid[memberId] || [];
    // Return the day's doc whether it's a check-in OR an excused absence — the
    // callers distinguish (green = present, amber = excused, slate = missed).
    return docs.find((x) => x.date === monthDayKey(monthKey, day)) || null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <span>Analytics & Performance Hub</span>
          </h1>
          <p className="text-xs text-slate-400">
            Attendance, task completion rates, and rating performance — live.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
          <Zap className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="text-slate-300 font-semibold">
            Sprint Velocity: <strong>{total ? Math.round((completed / total) * 100) : 0}%</strong>
          </span>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ATTENDANCE — members punch the clock; leaders/super observe.         */}
      {/* =================================================================== */}
      <div className="glass-panel p-6 rounded-3xl border border-cyan-500/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <SectionHeader
            icon={CalendarCheck}
            iconSize="w-4 h-4"
            iconClass="text-cyan-400"
            title="Attendance & Working Hours"
            titleClass="text-sm font-bold text-slate-100"
            subtitle={
              isLeader
                ? isSuper
                  ? 'Attendance analytics for any team and any member across the system.'
                  : 'Observe your team’s attendance — as a whole and per member — plus task completion.'
                : 'Check in/out each day — "I\'m on a break" pauses the clock and excludes that time from working hours. Auto-locks (idle) are NOT breaks.'
            }
            subtitleClass="text-xs text-slate-400 mt-0.5"
            className=""
          />

          {/* Check-in / check-out control (TEAM MEMBERS ONLY — leaders and
              super users observe, they never punch the clock). Shared
              component — same control as the Team Member dashboard. */}
          {isMember && (
            <CheckInControl
              session={attendanceSession}
              onCheckIn={onCheckIn}
              onCheckOut={onCheckOut}
              onStartBreak={onStartBreak}
            />
          )}
        </div>

        {/* My Attendance — month grid + stats (TEAM MEMBER ONLY: leaders and
            super users observe via the drill-down below, they don't check in) */}
        {isMember && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
          <div className="lg:col-span-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">My Attendance — {monthLabel(monthKey)}</div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setMonthKey((m) => shiftMonth(m, -1))}
                  title="Previous month"
                  className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                >◀</button>
                <span className="text-[10px] font-mono text-slate-400 min-w-[44px] text-center">{monthKey}</span>
                <button
                  onClick={() => setMonthKey((m) => (m < thisMonth ? shiftMonth(m, 1) : m))}
                  title={monthKey < thisMonth ? 'Next month' : 'Current month'}
                  className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                >▶</button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {dayCells.map((day) => {
                const d = myDocsByDate[monthDayKey(monthKey, day)];
                const isToday = monthKey === thisMonth && day === new Date().getDate();
                return (
                  <div
                    key={day}
                    title={d && d.excused
                      ? `${monthDayKey(monthKey, day)}: excused`
                      : d
                        ? `${monthDayKey(monthKey, day)}: ${fmtMins(d.activeMinutes)} worked`
                        : monthDayKey(monthKey, day)}
                    className={`aspect-square rounded-md flex items-center justify-center text-[9px] font-mono border ${
                      d && d.checkInAt
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : d && d.excused
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : 'bg-slate-900 border-slate-800 text-slate-600'
                    } ${isToday ? 'ring-1 ring-cyan-400/60' : ''}`}
                  >
                    {d && d.checkInAt ? fmtMins(d.activeMinutes).replace('h ', ':').replace('m', '') : d && d.excused ? 'E' : day}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between mt-3 text-xs">
              <span className="text-slate-400">Present days</span>
              <span className="font-mono font-bold text-emerald-300">
                {myPresentDays}/{workdays}{myExcusedDays ? <span className="text-amber-300"> · {myExcusedDays} excused</span> : null}
              </span>
            </div>
          </div>

          <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3">              {[
              { label: 'Attendance Rate', value: `${Math.round((myPresentDays / myDenominator) * 100)}%`, color: 'text-cyan-400' },
              { label: 'Working Days (Mon–Fri)', value: workdays, color: 'text-slate-300' },
              { label: 'Tasks Completed', value: tasks.filter((t) => t.assignedTo === currentUser?.id && t.status === 'Completed').length, color: 'text-emerald-400' },
              { label: 'Today (live)', value: sessionActive ? fmtMins(sessionLiveMins) : '—', color: 'text-amber-400' }
            ].map((s, i) => (
              <div key={i} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider">{s.label}</div>
                <div className={`text-xl font-black font-mono mt-1 ${s.color}`}>{s.value}</div>
              </div>
            ))}
            <div className="col-span-2 md:col-span-4 bg-slate-900/40 border border-slate-800 rounded-2xl p-3 text-[11px] text-slate-400 flex items-center space-x-2">
              <Coffee className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Breaks count automatically: locking the session (PIN lock / manual lock) pauses the clock, and the locked time is subtracted at check-out — only active work hours are recorded.</span>
            </div>
          </div>
        </div>
        )}

        {/* Leader/super observation: the whole team OR one member (dropdown). */}
        {isLeader && (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <SectionHeader
                icon={UserCheck}
                iconSize="w-4 h-4"
                iconClass="text-cyan-400"
                title={selectedMember
                  ? `${selectedMember.name} — Individual Attendance · ${monthLabel(monthKey)}`
                  : `Team Observation — ${scopedMembers[0]?.team || resolvedTeamId} · ${monthLabel(monthKey)}`}
                titleClass="text-xs font-bold text-slate-200 uppercase tracking-widest"
                className=""
              />

              <div className="flex flex-wrap items-center gap-2">
                {isSuper && (
                  <label className="flex items-center space-x-2 text-xs text-slate-400">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    <span>Team:</span>
                    <select
                      value={selectedTeamId}
                      onChange={(e) => { setSelectedTeamId(e.target.value); setSelectedMemberId(''); }}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 font-mono"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </label>
                )}

                {/* Drill into an individual member's attendance */}
                <label className="flex items-center space-x-2 text-xs text-slate-400">
                  <UserCheck className="w-4 h-4 text-cyan-400" />
                  <span>Member:</span>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 font-mono"
                  >
                    <option value="">Whole team</option>
                    {attendanceMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </label>

                {/* Month navigation (shared by whole-team + drill-down views) */}
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setMonthKey((m) => shiftMonth(m, -1))}
                    title="Previous month"
                    className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                  >◀</button>
                  <span className="text-[10px] font-mono text-slate-400 min-w-[44px] text-center">{monthKey}</span>
                  <button
                    onClick={() => setMonthKey((m) => (m < thisMonth ? shiftMonth(m, 1) : m))}
                    title={monthKey < thisMonth ? 'Next month' : 'Current month'}
                    className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center"
                  >▶</button>
                </div>

                {monthKey === thisMonth && !selectedMember && (
                  <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/30 px-2 py-1 rounded-lg">
                    {checkedInNow.length}/{attendanceMembers.length} on the clock now
                  </span>
                )}
              </div>
            </div>

            {selectedMember ? (
              /* ---- Individual member drill-down: their month grid + stats ---- */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-3">
                    {selectedMember.name} · {selectedMember.role} · {selectedMember.team || resolvedTeamId}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {dayCells.map((day) => {
                      const d = heat(selectedMember.id, day);
                      const isToday = monthKey === thisMonth && day === new Date().getDate();
                      const dayKey = monthDayKey(monthKey, day);
                      // Missed (or excused) days are clickable — up to today.
                      const clickable = !(d && d.checkInAt) && dayKey <= todayKey();
                      return (
                        <div
                          key={day}
                          role={clickable ? 'button' : undefined}
                          tabIndex={clickable ? 0 : undefined}
                          onClick={clickable
                            ? () => (d && d.excused ? onRemoveExcuse(selectedMember, d.date) : onExcuseAbsence(selectedMember, dayKey))
                            : undefined}
                          onKeyDown={clickable ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              d && d.excused ? onRemoveExcuse(selectedMember, d.date) : onExcuseAbsence(selectedMember, dayKey);
                            }
                          } : undefined}
                          title={d && d.checkInAt
                            ? `${dayKey}: ${fmtMins(d.activeMinutes)} worked`
                            : d && d.excused
                              ? `${dayKey}: excused — click to remove`
                              : `${dayKey}${clickable ? ' — click to mark excused' : ''}`}
                          className={`aspect-square rounded-md flex items-center justify-center text-[9px] font-mono border ${
                            d && d.checkInAt
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              : d && d.excused
                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                : 'bg-slate-900 border-slate-800 text-slate-600'
                          } ${clickable ? 'cursor-pointer hover:border-cyan-500/60' : ''} ${isToday ? 'ring-1 ring-cyan-400/60' : ''}`}
                        >
                          {d && d.checkInAt ? fmtMins(d.activeMinutes).replace('h ', ':').replace('m', '') : d && d.excused ? 'E' : day}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between mt-3 text-xs">
                    <span className="text-slate-400">Present days</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {memberPresent.length}/{workdays}{memberExcused.length ? <span className="text-amber-300"> · {memberExcused.length} excused</span> : null}
                    </span>
                  </div>
                  {monthKey === thisMonth && memberToday && (
                    <div className="mt-2 text-[11px] text-slate-400">
                      Today:{' '}
                      {memberToday.checkInAt ? (
                        memberToday.checkOutAt ? (
                          <span className="text-slate-300 font-mono">out · {fmtMins(memberToday.activeMinutes)}</span>
                        ) : (
                          <span className="text-emerald-300 font-mono">on the clock · in {fmtTime(memberToday.checkInAt)}</span>
                        )
                      ) : memberToday.excused ? (
                        <span className="text-amber-300 font-mono">excused</span>
                      ) : (
                        <span className="text-slate-500 font-mono">absent</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3">
                  {memberStats.map((s, i) => (
                    <div key={i} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider">{s.label}</div>
                      <div className={`text-xl font-black font-mono mt-1 ${s.color}`}>{s.value}</div>
                    </div>
                  ))}
                  <div className="col-span-2 md:col-span-4 bg-slate-900/40 border border-slate-800 rounded-2xl p-3 text-[11px] text-slate-400 flex items-center space-x-2">
                    <Coffee className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Active working hours exclude break time — locked minutes are subtracted at check-out. Click a missed day to mark it excused; click an excused day (E) to remove it.</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
            {/* Heatmap: members × days this month */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th className="text-[10px] text-slate-500 uppercase font-bold pb-2 pr-3 sticky left-0 bg-slate-900/50">Member</th>
                    {dayCells.map((day) => (
                      <th key={day} className="text-[9px] text-slate-600 font-mono pb-2 px-0.5 text-center w-6">
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {teamRows.map((r) => (
                    <tr key={r.member.id}>
                      <td className="text-[11px] text-slate-300 font-semibold py-1.5 pr-3 sticky left-0 bg-slate-900/50 whitespace-nowrap">
                        {r.member.name.split(' ')[0]}
                      </td>
                      {dayCells.map((day) => {
                        const d = heat(r.member.id, day);
                        return (
                          <td key={day} className="px-0.5 py-1 text-center">                                <div
                                  title={d && d.excused
                                    ? `${monthDayKey(monthKey, day)}: excused`
                                    : d
                                      ? `${monthDayKey(monthKey, day)}: ${fmtMins(d.activeMinutes)} worked`
                                      : monthDayKey(monthKey, day)}
                                  className={`h-6 rounded-md flex items-center justify-center text-[8px] font-mono border ${
                                d && d.checkInAt
                                  ? d.activeMinutes >= 480
                                    ? 'bg-emerald-500/40 border-emerald-500/60 text-emerald-100'
                                    : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                  : d && d.excused
                                    ? 'bg-amber-500/25 border-amber-500/40 text-amber-300'
                                    : 'bg-slate-950 border-slate-800 text-slate-700'
                              }`}
                            >
                              {d && d.checkInAt ? (d.activeMinutes ? Math.round(d.activeMinutes / 60) : '✓') : d && d.excused ? 'E' : ''}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Per-member attendance + task completion table */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] text-slate-500 uppercase font-bold">
                    <th className="pb-2 pr-3">Member</th>
                    <th className="pb-2 pr-3">Present</th>
                    <th className="pb-2 pr-3">Excused</th>
                    <th className="pb-2 pr-3">Attendance %</th>
                    <th className="pb-2 pr-3">Hours Worked</th>
                    <th className="pb-2 pr-3">Tasks Done / Assigned</th>
                    <th className="pb-2 pr-3">Completion %</th>
                    <th className="pb-2 pr-3">Avg Rating</th>
                    {monthKey === thisMonth && <th className="pb-2">Today</th>}
                  </tr>
                </thead>
                <tbody>
                  {teamRows.map((r) => (
                    <tr key={r.member.id} className="border-t border-slate-800/60 text-xs text-slate-300">
                      <td className="py-2 pr-3 font-semibold whitespace-nowrap">{r.member.name}</td>
                      <td className="py-2 pr-3 font-mono">{r.present.length}</td>
                      <td className="py-2 pr-3 font-mono text-amber-300">{r.excused}</td>
                      <td className="py-2 pr-3 font-mono">
                        <span className={r.attendancePct >= 90 ? 'text-emerald-300' : r.attendancePct >= 60 ? 'text-amber-300' : 'text-rose-300'}>
                          {r.attendancePct}%
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono">{fmtMins(r.minutes)}</td>
                      <td className="py-2 pr-3 font-mono">{r.done} / {r.assigned}</td>
                      <td className="py-2 pr-3 font-mono">{r.completionPct}%</td>
                      <td className="py-2 pr-3 font-mono text-amber-300">{r.avg}</td>
                      {monthKey === thisMonth && (
                        <td className="py-2 font-mono">
                          {r.todayDoc && r.todayDoc.checkInAt && !r.todayDoc.checkOutAt ? (
                            <span className="text-emerald-300">in · {fmtTime(r.todayDoc.checkInAt)}</span>
                          ) : r.todayDoc && r.todayDoc.checkOutAt ? (
                            <span className="text-slate-400">out · {fmtMins(r.todayDoc.activeMinutes)}</span>
                          ) : r.todayDoc && r.todayDoc.excused ? (
                            <span className="text-amber-300">excused</span>
                          ) : (
                            <span className="text-slate-600">absent</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* Existing task analytics (status donut, member completion, priority)  */}
      {/* =================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Overall Completion Rate</div>
          <div className="text-3xl font-extrabold text-emerald-400 font-mono">{total ? Math.round((completed / total) * 100) : 0}%</div>
          <div className="text-[10px] text-slate-400 mt-1">{completed} of {total} tasks verified</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Open Tasks</div>
          <div className="text-3xl font-extrabold text-cyan-400 font-mono">{total - completed}</div>
          <div className="text-[10px] text-slate-400 mt-1">{inProgress} in progress · {underReview} under review</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Avg Star Rating</div>
          <div className="text-3xl font-extrabold text-amber-400 font-mono flex items-center space-x-1">
            <Star className="w-6 h-6 fill-amber-400 text-amber-400 inline" />
            <span>{teamRows.filter((r) => r.avg !== '—').length > 0 ? (teamRows.filter((r) => r.avg !== '—').reduce((s, r) => s + parseFloat(r.avg), 0) / teamRows.filter((r) => r.avg !== '—').length).toFixed(1) : '—'}</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Based on {teamRows.filter((r) => r.avg !== '—').length} rated members</div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800">
          <div className="text-xs text-slate-400 font-medium mb-1">Not Started</div>
          <div className="text-3xl font-extrabold text-slate-400 font-mono">{notStarted}</div>
          <div className="text-[10px] text-slate-400 mt-1">Backlog to prioritize</div>
        </div>
      </div>

      {/* Charts Row: Task Status Donut & Member Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <SectionHeader
            icon={Clock}
            iconSize="w-4 h-4"
            iconClass="text-cyan-400"
            title="Task Breakdown by Status"
            titleClass="text-sm font-bold text-slate-100"
            subtitle="Distribution across Not Started, In Progress, Under Review, & Completed."
            className="mb-4"
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={5} dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  itemStyle={{ color: '#e2e8f0' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center text-xs">
            {statusData.map((s, idx) => (
              <div key={idx} className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                <div className="flex items-center justify-center space-x-1.5 mb-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }}></span>
                  <span className="text-slate-400 text-[10px]">{s.name}</span>
                </div>
                <div className="font-mono font-bold text-slate-100">{s.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <SectionHeader
            icon={TrendingUp}
            iconSize="w-4 h-4"
            iconClass="text-cyan-400"
            title={isSuper ? `${scopedMembers[0]?.team || 'Selected'} Team — Task Completion` : 'Team Member Task Completion'}
            titleClass="text-sm font-bold text-slate-100"
            subtitle="Comparison of assigned vs completed tasks per specialist."
            className="mb-4"
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={memberPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  itemStyle={{ color: '#e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="assigned" name="Assigned Tasks" fill="#334155" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed Tasks" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Priority Distribution Chart */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800">
        <SectionHeader
          title="Tasks by Priority Level"
          titleClass="text-sm font-bold text-slate-100"
          subtitle="Volume of Urgent, High, Medium, and Low tasks across the project."
          className="mb-4"
        />
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priorityData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" stroke="#64748b" fontSize={11} />
              <YAxis dataKey="priority" type="category" stroke="#64748b" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {priorityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
