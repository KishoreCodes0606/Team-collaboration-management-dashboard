import React from 'react';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Star, 
  Sparkles, 
  Plus, 
  Eye, 
  FileCheck, 
  TrendingUp, 
  ShieldCheck,
  ChevronRight,
  Filter,
  BarChart2
} from 'lucide-react';

export default function ProjectManagerDashboard({ 
  currentUser, 
  teamMembers, 
  tasks, 
  onInspectMember, 
  onOpenCreateTask, 
  onReviewTask,
  onViewTaskDetail
}) {
  const normalMembers = teamMembers.filter(m => m.role !== "Project Manager" && m.role !== "Team Leader" && m.role !== "Super User");

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === "Completed").length;
  const underReviewTasks = tasks.filter(t => t.status === "Under Review");
  const pendingTasks = tasks.filter(t => t.status === "In Progress" || t.status === "Not Started").length;
  
  const today = new Date().toISOString().split('T')[0];
  const overdueTasks = tasks.filter(t => t.status !== "Completed" && t.deadline < today).length;

  const ratedTasks = tasks.filter(t => t.rating !== null && t.rating !== undefined);
  const avgRating = ratedTasks.length > 0 
    ? (ratedTasks.reduce((acc, t) => acc + t.rating, 0) / ratedTasks.length).toFixed(1)
    : "5.0";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/80 border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-cyan-500/10 to-transparent pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-5">
            <div className="w-16 h-16 rounded-2xl overflow-hidden ring-4 ring-cyan-500/40 shrink-0 bg-slate-950 shadow-xl">
              <img 
                src={currentUser.photo} 
                alt={currentUser.name} 
                className="w-full h-full object-cover object-top scale-[1.3] translate-y-0.5" 
              />
            </div>

            <div>
              <div className="flex items-center space-x-2 text-cyan-400 font-semibold text-xs uppercase tracking-wider mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Team Leader Workspace — TN AI OS</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Welcome back, {currentUser.name}! 👋
              </h1>
              <p className="text-xs text-slate-300 mt-1 max-w-xl">
                Monitor team progress across 6 AI SEO modules, review completed work, assign task priorities, and give performance star ratings.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={onOpenCreateTask}
              className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs px-4 py-3 rounded-2xl shadow-xl shadow-cyan-500/25 transition-all hover:scale-105 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Assign New Task</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Key Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Tasks */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Total Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white">{totalTasks}</div>
          <div className="text-[10px] text-slate-400 mt-1">Across all 6 modules</div>
        </div>

        {/* Pending Reviews */}
        <div className={`glass-card p-4 rounded-2xl border transition-all ${
          underReviewTasks.length > 0 ? "border-amber-500/40 bg-amber-950/20" : "border-slate-800"
        }`}>
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Under Review</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400">{underReviewTasks.length}</div>
          <div className="text-[10px] text-slate-400 mt-1">Awaiting your approval</div>
        </div>

        {/* Completed Tasks */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Completed</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">{completedTasks}</div>
          <div className="text-[10px] text-emerald-400/80 mt-1 font-medium">
            {totalTasks > 0 ? Math.round((completedTasks/totalTasks)*100) : 0}% completion rate
          </div>
        </div>

        {/* Overdue Tasks */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Overdue Tasks</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400">{overdueTasks}</div>
          <div className="text-[10px] text-slate-400 mt-1">Requires immediate review</div>
        </div>

        {/* Team Avg Rating */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2">
            <span>Avg Rating</span>
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          </div>
          <div className="text-2xl font-black text-white flex items-center space-x-1">
            <span>{avgRating}</span>
            <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Team performance score</div>
        </div>
      </div>

      {/* Under Review Action Alert Section */}
      {underReviewTasks.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-slate-900 to-amber-950/20 border border-amber-500/30 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <FileCheck className="w-5 h-5 text-amber-400 animate-bounce" />
              <h3 className="font-bold text-sm text-slate-100">
                {underReviewTasks.length} Task Submissions Waiting For Your Approval
              </h3>
            </div>
            <span className="text-xs text-amber-400 font-medium">Action Required</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {underReviewTasks.map(t => {
              const assignee = teamMembers.find(m => m.id === t.assignedTo);
              return (
                <div key={t.id} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <img src={assignee?.photo} className="w-9 h-9 rounded-full object-cover ring-2 ring-amber-500/30" alt="" />
                    <div>
                      <div className="text-xs font-bold text-slate-200">{t.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Submitted by <span className="text-cyan-300 font-semibold">{assignee?.name}</span> • {t.module}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onReviewTask(t)}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg transition-all shadow-md"
                  >
                    Review & Rate
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Overview Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
              <Users className="w-5 h-5 text-cyan-400" />
              <span>Team Members Overview</span>
            </h2>
            <p className="text-xs text-slate-400">
              Click any team member card to inspect their complete personalized workspace.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {normalMembers.map(member => {
            const memberTasks = tasks.filter(t => t.assignedTo === member.id);
            const completedCount = memberTasks.filter(t => t.status === "Completed").length;
            const pendingCount = memberTasks.filter(t => t.status !== "Completed").length;
            const memberProgress = memberTasks.length > 0 
              ? Math.round((completedCount / memberTasks.length) * 100)
              : 0;

            return (
              <div 
                key={member.id}
                onClick={() => onInspectMember(member.id)}
                className="glass-card rounded-2xl p-5 border border-slate-800 hover:border-cyan-500/50 cursor-pointer group transition-all relative overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <img 
                      src={member.photo} 
                      alt={member.name} 
                      className="w-12 h-12 rounded-xl object-cover ring-2 ring-cyan-500/30 group-hover:scale-105 transition-transform"
                    />
                    <div>
                      <h3 className="font-bold text-sm text-slate-100 group-hover:text-cyan-300 transition-colors">
                        {member.name}
                      </h3>
                      <div className="text-xs text-slate-400">{member.role}</div>
                      <div className="text-[10px] text-cyan-400 font-mono mt-0.5">{member.email}</div>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 flex items-center space-x-1">
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span>{member.rating}</span>
                  </span>
                </div>

                <div className="mt-3.5 bg-slate-900/80 border border-slate-800 rounded-lg p-2 text-xs">
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Assigned Module</div>
                  <div className="font-medium text-slate-200 text-xs truncate mt-0.5">{member.assignedModule}</div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Workspace Progress</span>
                    <span className="font-mono font-bold text-cyan-400">{memberProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-cyan-500 to-purple-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${memberProgress}%` }}
                    ></div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3 text-slate-400">
                    <span>Pending: <strong className="text-slate-200">{pendingCount}</strong></span>
                    <span>Done: <strong className="text-emerald-400">{completedCount}</strong></span>
                  </div>
                  <span className="text-cyan-400 text-xs font-semibold flex items-center group-hover:translate-x-1 transition-transform">
                    Inspect Workspace →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
