import React from 'react';
import { 
  User, 
  Mail, 
  Shield, 
  Layers, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Star, 
  Award, 
  Play, 
  Send, 
  HelpCircle, 
  Eye, 
  Flame, 
  Sparkles, 
  FileText,
  Calendar,
  Check
} from 'lucide-react';

export default function TeamMemberDashboard({ 
  currentUser, 
  userTasks, 
  onStartTask, 
  onSubmitTask, 
  onNeedHelp, 
  onViewTaskDetail 
}) {
  const totalAssigned = userTasks.length;
  const completedTasks = userTasks.filter(t => t.status === "Completed").length;
  const pendingTasks = userTasks.filter(t => t.status === "In Progress" || t.status === "Not Started").length;
  const underReviewTasks = userTasks.filter(t => t.status === "Under Review").length;
  
  const today = new Date().toISOString().split('T')[0];
  const overdueTasks = userTasks.filter(t => t.status !== "Completed" && t.deadline < today).length;

  const progressPercentage = totalAssigned > 0 
    ? Math.round((completedTasks / totalAssigned) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Personalized Welcome & Profile Banner */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-purple-500/10 via-cyan-500/5 to-transparent pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* User Profile Info */}
          <div className="flex items-start sm:items-center space-x-5">
            <div className="relative">
              <img 
                src={currentUser.photo} 
                alt={currentUser.name} 
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover ring-4 ring-cyan-500/30 shadow-2xl"
              />
              <span className="absolute -bottom-1 -right-1 bg-emerald-500 w-5 h-5 rounded-full border-2 border-slate-900 flex items-center justify-center text-[10px] text-white">
                ✓
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Personal Workspace</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {currentUser.name}
              </h1>
              <div className="text-sm font-medium text-slate-300 flex items-center space-x-2">
                <span>{currentUser.role}</span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">{currentUser.team}</span>
              </div>

              {/* Module Pill */}
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <span className="bg-slate-900 border border-slate-700/80 text-cyan-300 text-xs px-2.5 py-1 rounded-lg font-medium flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Module: {currentUser.assignedModule}</span>
                </span>
                <span className="bg-slate-900 border border-slate-700/80 text-slate-300 text-xs px-2.5 py-1 rounded-lg font-mono">
                  <Mail className="w-3 h-3 text-slate-400 inline mr-1" />
                  {currentUser.email}
                </span>
              </div>
            </div>
          </div>

          {/* User Ratings & Badges Showcase */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:min-w-[260px] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Performance Rating</span>
              <div className="flex items-center space-x-1 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span className="text-xs font-bold text-amber-400">{currentUser.rating} / 5.0</span>
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1.5">
                Achievement Badges
              </div>
              <div className="flex flex-wrap gap-1.5">
                {currentUser.badges && currentUser.badges.map((b, idx) => (
                  <span 
                    key={idx} 
                    className="bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 text-cyan-200 text-[11px] font-semibold px-2 py-0.5 rounded-md flex items-center space-x-1"
                  >
                    <span>{b}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Workspace Progress Bar */}
        <div className="mt-6 pt-6 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-slate-300 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              <span>Overall Workspace Module Progress</span>
            </span>
            <span className="text-cyan-400 font-mono text-sm">{progressPercentage}% Completed</span>
          </div>
          <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
            <div 
              className="bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 h-full rounded-full transition-all duration-700 shadow-lg shadow-cyan-500/50"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Assigned */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>Assigned Tasks</span>
            <FileText className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold text-white">{totalAssigned}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Assigned to your module</div>
        </div>

        {/* Completed */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>Completed Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">{completedTasks}</div>
          <div className="text-[10px] text-emerald-400/80 mt-0.5 font-medium">Approved by Manager</div>
        </div>

        {/* Pending */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>Pending Tasks</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-400">{pendingTasks}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">{underReviewTasks} under review</div>
        </div>

        {/* Overdue */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>Overdue Tasks</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-extrabold text-rose-400">{overdueTasks}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Past target deadline</div>
        </div>
      </div>

      {/* Task Management Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>My Assigned Tasks ({userTasks.length})</span>
          </h2>
          <span className="text-xs text-slate-400">
            Submit progress, flag blockers, or request manager review
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userTasks.map(task => {
            const isCompleted = task.status === "Completed";
            const isUnderReview = task.status === "Under Review";
            const isInProgress = task.status === "In Progress";
            const isNotStarted = task.status === "Not Started";

            return (
              <div 
                key={task.id}
                className={`glass-card rounded-2xl p-5 border transition-all relative flex flex-col justify-between ${
                  isCompleted ? "border-emerald-500/30 bg-emerald-950/10" :
                  isUnderReview ? "border-amber-500/30 bg-amber-950/10" :
                  isInProgress ? "border-cyan-500/40 bg-slate-900/80" :
                  "border-slate-800"
                }`}
              >
                <div>
                  {/* Card Header: Module Tag & Priority */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-semibold bg-slate-900 text-cyan-400 px-2 py-0.5 rounded border border-slate-800">
                      {task.id} • {task.module}
                    </span>

                    <div className="flex items-center space-x-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        task.priority === "Urgent" ? "bg-rose-500/20 text-rose-400 border border-rose-500/30" :
                        task.priority === "High" ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" :
                        "bg-slate-800 text-slate-400"
                      }`}>
                        {task.priority} Priority
                      </span>

                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isCompleted ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" :
                        isUnderReview ? "bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse" :
                        isInProgress ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30" :
                        "bg-slate-800 text-slate-400"
                      }`}>
                        {task.status}
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="font-bold text-base text-white mb-1.5 leading-snug">
                    {task.title}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed mb-4">
                    {task.description}
                  </p>

                  {/* Task Meta Details */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80 mb-4">
                    <div className="flex items-center space-x-1.5 text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Deadline: <strong className="text-slate-200 font-mono">{task.deadline}</strong></span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-slate-400">
                      <User className="w-3.5 h-3.5 text-purple-400" />
                      <span>By: <strong className="text-slate-200">{task.assignedBy}</strong></span>
                    </div>
                  </div>

                  {/* Completed Task Rating Banner */}
                  {isCompleted && task.rating && (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 mb-4">
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                        <span className="flex items-center space-x-1">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span>Rating: {task.rating} / 5 Stars</span>
                        </span>
                        {task.badgeAwarded && (
                          <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30">
                            {task.badgeAwarded}
                          </span>
                        )}
                      </div>
                      {task.managerFeedback && (
                        <p className="text-xs text-slate-300 mt-1 italic">
                          "{task.managerFeedback}"
                        </p>
                      )}
                    </div>
                  )}

                  {/* Blocker alert if flagged */}
                  {task.blockers && (
                    <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5 mb-4 text-xs text-rose-300 flex items-start space-x-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block text-rose-400 font-semibold">Blocker Flagged:</strong>
                        <span>{task.blockers}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Action Buttons */}
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2">
                  {isNotStarted && (
                    <button
                      onClick={() => onStartTask(task.id)}
                      className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center space-x-1"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Start Task</span>
                    </button>
                  )}

                  {isInProgress && (
                    <button
                      onClick={() => onSubmitTask(task)}
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-slate-950 font-bold text-xs py-2 px-3 rounded-xl transition-all shadow-md flex items-center justify-center space-x-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Work</span>
                    </button>
                  )}

                  {!isCompleted && (
                    <button
                      onClick={() => onNeedHelp(task)}
                      className="bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 border border-slate-700 text-xs py-2 px-2.5 rounded-xl transition-all flex items-center space-x-1"
                      title="Flag Blocker to Manager"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Need Help</span>
                    </button>
                  )}

                  <button
                    onClick={() => onViewTaskDetail(task)}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs py-2 px-2.5 rounded-xl transition-all flex items-center space-x-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Details</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
