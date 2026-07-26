import React from 'react';
import { User, Mail, Layers, ShieldCheck, Star, Award, CheckCircle2, Flame, Sparkles } from 'lucide-react';

export default function ProfileView({ currentUser, userTasks }) {
  const completedTasks = userTasks.filter(t => t.status === "Completed");

  return (
    <div className="space-y-6">
      {/* Profile Header Banner */}
      <div className="glass-panel p-8 rounded-3xl border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gradient-to-l from-cyan-500/10 via-purple-500/5 to-transparent pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-6">
            <div className="w-24 h-24 rounded-2xl overflow-hidden ring-4 ring-cyan-500/40 shadow-2xl shrink-0 bg-slate-950">
              <img 
                src={currentUser.photo} 
                alt={currentUser.name} 
                className="w-full h-full object-cover object-top scale-[1.3] translate-y-0.5"
              />
            </div>

            <div className="space-y-1">
              <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>TN AI OS — {currentUser.role}</span>
              </div>
              <h1 className="text-3xl font-extrabold text-white">{currentUser.name}</h1>
              <div className="text-sm font-medium text-slate-300 flex items-center space-x-2">
                <span>{currentUser.role}</span>
                <span className="text-slate-600">•</span>
                <span className="text-cyan-400">{currentUser.team}</span>
              </div>
              <div className="text-xs text-slate-400 font-mono pt-1">{currentUser.email}</div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl min-w-[220px] text-center space-y-1">
            <div className="text-xs text-slate-400 font-medium">Performance Score</div>
            <div className="text-3xl font-black text-amber-400 flex items-center justify-center space-x-1">
              <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
              <span>{currentUser.rating}</span>
              <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
            </div>
            <div className="text-[10px] text-emerald-400 font-semibold">Top Tier Leadership</div>
          </div>
        </div>
      </div>

      {/* Badges & Module Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Badges Showcase */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <h2 className="text-base font-bold text-slate-100 mb-4 flex items-center space-x-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span>Achievement Badges & Recognition</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentUser.badges && currentUser.badges.map((badge, idx) => (
              <div key={idx} className="bg-slate-900/80 border border-amber-500/20 p-3.5 rounded-2xl flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 text-lg">
                  🏆
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-100">{badge}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">TN AI OS Leadership Badge</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assigned Module Details */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-800">
          <h2 className="text-base font-bold text-slate-100 mb-4 flex items-center space-x-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>Role & Scope Overview</span>
          </h2>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold">Scope</span>
              <div className="font-bold text-sm text-cyan-300 mt-0.5">{currentUser.assignedModule}</div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 text-[10px]">Access Level:</span>
                <div className="font-semibold text-slate-200 uppercase">{currentUser.workspaceAccess}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Total Completed:</span>
                <div className="font-semibold text-emerald-400 font-mono">{completedTasks.length} Tasks</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
