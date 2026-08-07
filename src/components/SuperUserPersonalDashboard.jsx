import React from 'react';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Star, 
  Plus, 
  FileCheck, 
  ShieldCheck,
  ChevronRight,
  Target,
  Zap,
  Activity
} from 'lucide-react';

export default function SuperUserPersonalDashboard({ 
  currentUser, 
  teamMembers, 
  tasks, 
  onInspectMember, 
  onOpenCreateTask, 
  onReviewTask,
  onViewTaskDetail
}) {
  const normalMembers = teamMembers.filter(m => m.role !== 'Super User');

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
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Revolutionary Header Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-[2rem] p-8 relative overflow-hidden flex flex-col justify-between shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-600/20 to-cyan-500/10 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="inline-flex items-center space-x-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-full mb-6">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Omega Level Clearance</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter mb-4 leading-tight">
              Personal <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">Command Center</span>
            </h1>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Welcome back, {currentUser.name}. You have full operational control over the TN AI OS platform. Direct tasks, review submissions, and orchestrate team dynamics.
            </p>
          </div>

          <div className="relative z-10 mt-8 flex items-center space-x-4">
            <button
              onClick={onOpenCreateTask}
              className="flex items-center space-x-2 bg-white hover:bg-slate-200 text-slate-950 font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95"
            >
              <Zap className="w-4 h-4 fill-slate-950" />
              <span>Assign Global Task</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-[2rem] p-6 flex-1 flex flex-col items-center justify-center text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-br from-cyan-400 to-purple-600 mb-4 shadow-[0_0_30px_rgba(34,211,238,0.3)]">
              <img 
                src={currentUser.photo} 
                alt={currentUser.name} 
                className="w-full h-full rounded-full object-cover border-4 border-slate-900" 
              />
            </div>
            <h2 className="text-xl font-bold text-white">{currentUser.name}</h2>
            <div className="text-xs text-cyan-400 font-mono mt-1">ID: {currentUser.id} • AUTH: OMEGA</div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 h-32">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col justify-center relative overflow-hidden">
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Avg Rating</div>
              <div className="text-3xl font-black text-white flex items-center space-x-1">
                <span>{avgRating}</span>
                <Star className="w-5 h-5 text-purple-400 fill-purple-400" />
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col justify-center relative overflow-hidden">
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Global Tasks</div>
              <div className="text-3xl font-black text-white">{totalTasks}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Review Queue (Minimalist List) */}
      {underReviewTasks.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <FileCheck className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="font-bold text-lg text-slate-100">Pending Approvals</h3>
            </div>
            <span className="bg-purple-500/20 text-purple-400 text-xs font-bold px-3 py-1 rounded-full border border-purple-500/30">
              {underReviewTasks.length} Awaiting
            </span>
          </div>

          <div className="space-y-3">
            {underReviewTasks.map(t => {
              const assignee = teamMembers.find(m => m.id === t.assignedTo);
              return (
                <div key={t.id} className="group bg-slate-950 border border-slate-800/80 hover:border-purple-500/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between transition-all">
                  <div className="flex items-center space-x-4 mb-4 sm:mb-0">
                    <img src={assignee?.photo} className="w-10 h-10 rounded-xl object-cover" alt="" />
                    <div>
                      <div className="text-sm font-bold text-slate-200 group-hover:text-purple-300 transition-colors">{t.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        <span className="text-cyan-400 font-medium">{assignee?.name}</span> • {t.module}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onReviewTask(t)}
                    className="w-full sm:w-auto bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-lg hover:shadow-purple-500/25"
                  >
                    Evaluate Submission
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Roster Grid - Radically Different from PM Dashboard */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <Users className="w-5 h-5 text-cyan-400" />
            <span>Network Personnel</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {normalMembers.map(member => {
            const memberTasks = tasks.filter(t => t.assignedTo === member.id);
            const pendingCount = memberTasks.filter(t => t.status === "In Progress" || t.status === "Not Started").length;
            const memberProgress = memberTasks.length > 0 
              ? Math.round((memberTasks.filter(t => t.status === "Completed").length / memberTasks.length) * 100) 
              : 0;

            return (
              <div 
                key={member.id}
                onClick={() => onInspectMember(member.id)}
                className="bg-slate-900 border border-slate-800 hover:border-cyan-500/40 rounded-3xl p-5 cursor-pointer group transition-all"
              >
                <div className="flex flex-col items-center text-center">
                  <img 
                    src={member.photo} 
                    alt={member.name} 
                    className={`w-16 h-16 rounded-full object-cover ring-2 ring-slate-800 group-hover:ring-cyan-500/50 mb-3 transition-all ${
                      member.name === "Utsav Kishore Ojha" ? "object-top scale-[1.15]" : ""
                    }`}
                  />
                  <h3 className="font-bold text-sm text-slate-100 group-hover:text-white">{member.name}</h3>
                  <div className="text-[10px] text-cyan-400 font-mono mt-1">{member.role}</div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-slate-400">Throughput</span>
                    <span className="font-bold text-slate-200">{memberProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${memberProgress}%` }}
                    ></div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                  <span>{pendingCount} Pending</span>
                  <span className="group-hover:text-cyan-400 transition-colors flex items-center">
                    Inspect <ChevronRight className="w-3 h-3 ml-0.5" />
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
