import React, { useState } from 'react';
import {
  Users, User, Layers, Star, ArrowLeft, Plus, ExternalLink
} from 'lucide-react';
import TeamMemberDashboard from './TeamMemberDashboard';

export default function TeamWorkspaceView({ 
  teamMembers, 
  tasks, 
  selectedMemberId, 
  setSelectedMemberId,
  onStartTask,
  onSubmitTask,
  onNeedHelp,
  onViewTaskDetail,
  onOpenCreateTask,
  onReviewTask
}) {
  const normalMembers = teamMembers.filter(m => m.role !== "Project Manager" && m.role !== "Super User" && m.role !== "Team Leader");
  // Leadership = project_manager/Team Leader role (stored snake_case project_manager,
  // displayed via DISPLAY_ROLE as 'Team Leader' — matches the app's naming).
  const teamLeaders = teamMembers.filter(m => m.role === "Team Leader" || m.role === "Project Manager");
  const selectedMember = teamMembers.find(m => m.id === selectedMemberId);

  // If a specific team member workspace is currently selected:
  if (selectedMember && selectedMember.role !== "Project Manager") {
    const memberTasks = tasks.filter(t => t.assignedTo === selectedMember.id);

    return (
      <div className="space-y-6">
        {/* Navigation Bar back to Team Overview */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSelectedMemberId(null)}
              className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-slate-700 transition-all"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-400" />
              <span>Back to Team Directory</span>
            </button>
            <div className="text-xs text-slate-400">
              Inspecting Workspace: <strong className="text-cyan-300">{selectedMember.name}</strong> ({selectedMember.role})
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onOpenCreateTask}
              className="flex items-center space-x-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Assign Task to {selectedMember.name.split(' ')[0]}</span>
            </button>
          </div>
        </div>

        {/* Member Workspace View */}
        <TeamMemberDashboard 
          currentUser={selectedMember}
          userTasks={memberTasks}
          onStartTask={onStartTask}
          onSubmitTask={onSubmitTask}
          onNeedHelp={onNeedHelp}
          onViewTaskDetail={onViewTaskDetail}
        />
      </div>
    );
  }

  // Grid view of all Team Members
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Users className="w-5 h-5 text-cyan-400" />
            <span>Team Workspace Directory</span>
          </h1>
          <p className="text-xs text-slate-400">
            View every team specialist, track their individual completion rates, and inspect their personal dashboards.
          </p>
        </div>

        <button
          onClick={onOpenCreateTask}
          className="flex items-center space-x-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Assign Task</span>
        </button>
      </div>

      {/* Team Leaders Section */}
      {teamLeaders.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-100 mb-4 border-b border-slate-800 pb-2">Leadership Team</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {teamLeaders.map(member => {
              const memberTasks = tasks.filter(t => t.assignedTo === member.id);
              const completedCount = memberTasks.filter(t => t.status === "Completed").length;
              const pendingCount = memberTasks.filter(t => t.status !== "Completed").length;
              const progressPercentage = memberTasks.length > 0 
                ? Math.round((completedCount / memberTasks.length) * 100) 
                : 0;

              return (
                <div 
                  key={member.id}
                  onClick={() => setSelectedMemberId(member.id)}
                  className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-6 border border-cyan-500/30 hover:border-cyan-500 transition-all flex flex-col justify-between space-y-4 group relative overflow-hidden cursor-pointer shadow-lg shadow-cyan-500/10"
                >
                  <div className="space-y-4">
                    {/* Header Profile */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3.5">
                        <img 
                          src={member.photo} 
                          alt={member.name}
                          className={`w-14 h-14 rounded-2xl object-cover ring-2 ring-cyan-400 group-hover:scale-105 transition-transform ${member.name === "Utsav Kishore Ojha" ? "object-top scale-110" : ""}`}
                        />
                        <div>
                          <h3 className="font-extrabold text-base text-white group-hover:text-cyan-300 transition-colors">
                            {member.name}
                          </h3>
                          <div className="text-xs text-cyan-400 font-bold uppercase tracking-wider mt-0.5">{member.role}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1 bg-amber-500/10 text-amber-400 px-2 py-1 rounded-lg border border-amber-500/20 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{member.rating}</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-slate-400 font-medium">Task Throughput</span>
                      <span className="font-bold text-cyan-400">{progressPercentage}%</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-1.5 rounded-full" 
                        style={{ width: `${progressPercentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Member Cards */}
      <h2 className="text-lg font-bold text-slate-100 mb-4 border-b border-slate-800 pb-2">Network Personnel</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {normalMembers.map(member => {
          const memberTasks = tasks.filter(t => t.assignedTo === member.id);
          const completedCount = memberTasks.filter(t => t.status === "Completed").length;
          const underReviewCount = memberTasks.filter(t => t.status === "Under Review").length;
          const pendingCount = memberTasks.filter(t => t.status !== "Completed").length;
          const progressPercentage = memberTasks.length > 0 
            ? Math.round((completedCount / memberTasks.length) * 100) 
            : 0;

          return (
            <div 
              key={member.id}
              className="glass-card rounded-2xl p-6 border border-slate-800 hover:border-cyan-500/50 transition-all flex flex-col justify-between space-y-4 group relative overflow-hidden"
            >
              <div className="space-y-4">
                {/* Header Profile */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3.5">
                    <img 
                      src={member.photo} 
                      alt={member.name}
                      className="w-14 h-14 rounded-2xl object-cover ring-2 ring-cyan-500/30 group-hover:scale-105 transition-transform" 
                    />
                    <div>
                      <h3 className="font-extrabold text-base text-white group-hover:text-cyan-300 transition-colors">
                        {member.name}
                      </h3>
                      <div className="text-xs text-slate-400">{member.role}</div>
                      <div className="text-[10px] text-cyan-400 font-mono mt-0.5">{member.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 bg-amber-500/10 text-amber-400 px-2 py-1 rounded-lg border border-amber-500/20 text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>{member.rating}</span>
                  </div>
                </div>

                {/* Assigned Module */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Assigned Module
                  </div>
                  <div className="font-semibold text-xs text-slate-200 mt-0.5 flex items-center space-x-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{member.assignedModule}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Module Completion</span>
                    <span className="font-mono font-bold text-cyan-400">{progressPercentage}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                    <div 
                      className="bg-gradient-to-r from-cyan-500 to-purple-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPercentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Stats breakdown */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                    <div className="text-[10px] text-slate-500">Assigned</div>
                    <div className="font-bold text-slate-200">{memberTasks.length}</div>
                  </div>
                  <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                    <div className="text-[10px] text-amber-500 font-semibold">Review</div>
                    <div className="font-bold text-amber-400">{underReviewCount}</div>
                  </div>
                  <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                    <div className="text-[10px] text-emerald-500 font-semibold">Done</div>
                    <div className="font-bold text-emerald-400">{completedCount}</div>
                  </div>
                </div>

                {/* Badges preview */}
                {member.badges && member.badges.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {member.badges.map((b, i) => (
                      <span key={i} className="text-[10px] bg-slate-900 text-cyan-300 px-2 py-0.5 rounded border border-slate-800 font-medium">
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Inspect Button */}
              <div className="pt-3 border-t border-slate-800">
                <button
                  onClick={() => setSelectedMemberId(member.id)}
                  className="w-full bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-cyan-500/40 text-cyan-300 font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 group-hover:shadow-lg group-hover:shadow-cyan-500/10"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Inspect Complete Workspace</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
