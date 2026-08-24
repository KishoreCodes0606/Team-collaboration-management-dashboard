import React from 'react';
import {
  Globe, Server, ShieldAlert, Lock, Eye, Zap, TerminalSquare, Activity,
  ShieldCheck, Users, AlertTriangle, CheckCircle2, TrendingUp, FileCheck,
  UserPlus, Crown, Briefcase, HardHat, Mail, Star
} from 'lucide-react';
import StatCard from './ui/StatCard';
import DashboardHero from './ui/DashboardHero';
import SectionHeader from './ui/SectionHeader';
import AuditLogStream from './ui/AuditLogStream';

export default function SuperUserDashboard({
  currentUser,
  teamMembers,
  tasks,
  pendingMembers,
  auditLogs,
  isPrivacyMode,
  onTogglePrivacyMode,
  onOpenSecurityCenter,
  onManageMembers,
  onAddMember,
  onInspectMember,
  onOpenSubmissions
}) {
  const counts = (role) => teamMembers.filter(m => m.role === role).length;
  const superUsers = counts('Super User');
  const managers = counts('Project Manager') + counts('Team Leader');
  const members = teamMembers.length - superUsers - managers;

  const taskCounts = {
    total: tasks.length,
    notStarted: tasks.filter(t => t.status === 'Not Started').length,
    inProgress: tasks.filter(t => t.status === 'In Progress').length,
    underReview: tasks.filter(t => t.status === 'Under Review').length,
    completed: tasks.filter(t => t.status === 'Completed').length
  };

  const activeMembers = teamMembers.filter(m => m.status !== 'inactive').length;
  const completionPct = taskCounts.total > 0 ? Math.round((taskCounts.completed / taskCounts.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner — Admin Command Center */}
      <DashboardHero
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/80 border border-slate-800 p-6 shadow-[0_0_40px_-10px_rgba(34,211,238,0.2)]"
        decor={
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Globe className="w-64 h-64 text-cyan-500" />
          </div>
        }
        avatar={
          <div className="relative">
            <div className="absolute inset-0 bg-cyan-500/20 rounded-xl blur-xl animate-pulse"></div>
            <img src={currentUser.photo} className="w-16 h-16 rounded-xl border border-cyan-500/50 relative z-10 object-cover object-top" alt={currentUser.name} />
          </div>
        }
        eyebrowClass="text-cyan-400 font-mono text-[10px] uppercase tracking-[0.2em] mb-1 flex items-center space-x-2"
        eyebrow={
          <>
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
            <span>Admin Command Center</span>
          </>
        }
        titleClass="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase leading-tight"
        title="Global Override"
        subtitle={<p className="text-xs text-slate-300 mt-1 font-mono">ID: {currentUser.id.slice(0, 14)}… • AUTH LEVEL: OMEGA</p>}
        right={
          <div className="flex items-center space-x-3">
            <button
              onClick={onOpenSubmissions}
              className="px-4 py-2 bg-purple-500/20 border border-purple-500/40 text-purple-300 rounded-xl text-xs font-bold flex items-center space-x-2 hover:bg-purple-500/30 transition-all shadow-lg"
            >
              <FileCheck className="w-4 h-4" />
              <span>Review Submissions</span>
              {taskCounts.underReview > 0 && (
                <span className="bg-purple-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{taskCounts.underReview}</span>
              )}
            </button>
            <button
              onClick={onOpenSecurityCenter}
              className="px-4 py-2 bg-slate-900 border border-cyan-500/40 text-cyan-400 rounded-xl text-xs font-bold flex items-center space-x-2 hover:bg-cyan-500/10 transition-all shadow-lg"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Security Hub</span>
            </button>
            <button
              onClick={onTogglePrivacyMode}
              className={`px-4 py-2 border rounded-xl text-xs font-bold flex items-center space-x-2 transition-all shadow-lg ${
                isPrivacyMode
                  ? "bg-cyan-500 text-slate-950 border-cyan-500 shadow-[0_0_15px_rgba(34,211,238,0.4)]"
                  : "bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200"
              }`}
            >
              {isPrivacyMode ? <Lock className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{isPrivacyMode ? 'Privacy: ACTIVE' : 'Privacy: INACTIVE'}</span>
            </button>
          </div>
        }
      />

      {/* Org stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Workforce"
          icon={Users}
          iconClass="text-cyan-400"
          labelClass="text-[10px] text-slate-500 uppercase tracking-wider"
          valueClass="text-white mt-1"
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4"
          value={activeMembers}
          suffix={`/${teamMembers.length} active`}
        />
        <StatCard
          label="Open Tasks"
          icon={TrendingUp}
          iconClass="text-emerald-400"
          labelClass="text-[10px] text-slate-500 uppercase tracking-wider"
          valueClass="text-white mt-1"
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4"
          value={taskCounts.inProgress + taskCounts.notStarted}
          suffix="in flight"
        />
        <StatCard
          label="Pending Reviews"
          icon={FileCheck}
          iconClass="text-amber-400"
          labelClass="text-[10px] text-slate-500 uppercase tracking-wider"
          valueClass="text-amber-400 mt-1"
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4"
          value={taskCounts.underReview}
        />
        <StatCard
          label="Pending Invites"
          icon={Mail}
          iconClass="text-rose-400"
          labelClass="text-[10px] text-slate-500 uppercase tracking-wider"
          valueClass="text-rose-400 mt-1"
          className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4"
          value={pendingMembers.length}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Telemetry + Directives */}
        <div className="space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 backdrop-blur-xl">
            <SectionHeader icon={Server} title="Platform Telemetry" />
            <div className="space-y-4">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Task Pipeline Completion</div>
                <div className="flex items-center justify-between">
                  <div className="text-xl font-black text-white">{completionPct}<span className="text-sm text-slate-400">%</span></div>
                  <Activity className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="w-full bg-slate-800 h-1 mt-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-400 h-full transition-all" style={{ width: `${completionPct}%` }}></div>
                </div>
              </div>
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Active Accounts</div>
                <div className="flex items-center justify-between">
                  <div className="text-xl font-black text-white">{activeMembers}</div>
                  <Users className="w-4 h-4 text-cyan-400" />
                </div>
              </div>
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Role Distribution</div>
                <div className="space-y-1.5 mt-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center space-x-1.5 text-amber-300"><Crown className="w-3 h-3" /> Super Users</span>
                    <span className="font-bold text-slate-200">{superUsers}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center space-x-1.5 text-purple-300"><Briefcase className="w-3 h-3" /> Managers</span>
                    <span className="font-bold text-slate-200">{managers}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center space-x-1.5 text-emerald-300"><HardHat className="w-3 h-3" /> Team Members</span>
                    <span className="font-bold text-slate-200">{members}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick admin actions */}
          <div className="bg-gradient-to-br from-amber-500/10 to-rose-500/10 border border-rose-500/30 rounded-3xl p-5 shadow-xl">
            <SectionHeader icon={Zap} iconClass="text-rose-400" titleClass="text-sm font-bold text-rose-300 uppercase tracking-widest" title="Admin Quick Actions" className="mb-3" />
            <div className="space-y-2">
              <button
                onClick={onManageMembers}
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs font-bold text-cyan-300 hover:border-cyan-500/40 transition-all"
              >
                <span className="flex items-center space-x-2"><Users className="w-4 h-4" /> Manage Members & Roles</span>
                <span className="text-[9px] text-slate-500">DIRECTORY</span>
              </button>
              <button
                onClick={onAddMember}
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs font-bold text-emerald-300 hover:border-emerald-500/40 transition-all"
              >
                <span className="flex items-center space-x-2"><UserPlus className="w-4 h-4" /> Invite New Member</span>
                <span className="text-[9px] text-slate-500">+ NEW</span>
              </button>
              {taskCounts.underReview > 0 && (
                <button
                  onClick={onOpenSubmissions}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-950/70 border border-amber-500/30 rounded-xl text-xs font-bold text-amber-300 hover:border-amber-500/50 transition-all"
                >
                  <span className="flex items-center space-x-2"><FileCheck className="w-4 h-4" /> Approve Pending Reviews</span>
                  <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full">{taskCounts.underReview}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center: Workforce / Task pipeline */}
        <div className="space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5">
            <SectionHeader
              icon={ShieldCheck}
              iconClass="text-purple-400"
              title="Task Pipeline"
              right={<button onClick={onManageMembers} className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold">MANAGE →</button>}
            />
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Not Started', value: taskCounts.notStarted, color: 'text-slate-300', bar: 'bg-slate-500' },
                { label: 'In Progress', value: taskCounts.inProgress, color: 'text-cyan-300', bar: 'bg-cyan-400' },
                { label: 'Under Review', value: taskCounts.underReview, color: 'text-amber-300', bar: 'bg-amber-400' },
                { label: 'Completed', value: taskCounts.completed, color: 'text-emerald-300', bar: 'bg-emerald-400' }
              ].map(s => (
                <div key={s.label} className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                  <div className="text-[10px] text-slate-500 uppercase">{s.label}</div>
                  <div className={`text-xl font-black ${s.color}`}>{s.value}</div>
                  <div className="w-full bg-slate-800 h-1 mt-2 rounded-full overflow-hidden">
                    <div className={`${s.bar} h-full`} style={{ width: taskCounts.total ? `${(s.value / taskCounts.total) * 100}%` : '0%' }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5">
            <SectionHeader icon={Users} title="Member Spotlight" />
            <div className="space-y-2">
              {teamMembers.slice(0, 5).map(m => {
                const mTasks = tasks.filter(t => t.assignedTo === m.id);
                const done = mTasks.filter(t => t.status === 'Completed').length;
                const rating = (m.ratingHistory || []).length
                  ? ((m.ratingHistory.reduce((s, r) => s + (r.stars || 0), 0)) / m.ratingHistory.length).toFixed(1)
                  : null;
                return (
                  <button
                    key={m.id}
                    onClick={() => onInspectMember(m.id)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-cyan-500/40 transition-all text-left"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <img src={m.photo} className="w-7 h-7 rounded-lg object-cover ring-1 ring-cyan-500/30 shrink-0" alt="" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-slate-200 truncate">{m.name}</div>
                        <div className="text-[9px] text-slate-500">{m.role}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                      <span className="font-mono">{done}/{mTasks.length} done</span>
                      {rating && <span className="flex items-center space-x-0.5 text-amber-300 font-bold"><Star className="w-3 h-3 fill-amber-400" />{rating}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Audit Stream */}
        <div className="space-y-6">
          <div className="bg-gradient-to-b from-slate-900/80 to-slate-950 border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl"></div>
            <SectionHeader
              className="mb-5 relative z-10"
              icon={TerminalSquare}
              iconClass="text-purple-400"
              title="Live Audit Stream"
              right={
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
                </span>
              }
            />

            <AuditLogStream logs={auditLogs} variant="stream" />
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5">
            <SectionHeader
              className="mb-3"
              icon={AlertTriangle}
              iconClass="text-amber-400"
              title="System Directives"
              subtitle="Central command for platform-wide management decisions."
              subtitleClass="text-xs text-slate-400 mb-3"
            />
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-slate-300">All systems operational</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
