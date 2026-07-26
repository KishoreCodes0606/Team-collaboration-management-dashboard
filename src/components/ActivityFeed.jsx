import React from 'react';
import { Activity, CheckCircle2, AlertTriangle, Sparkles, Clock, Star, MessageSquare } from 'lucide-react';

export default function ActivityFeed({ activities }) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
            <span>Activity Timeline</span>
          </h1>
          <p className="text-xs text-slate-400">
            Real-time chronological log of task assignments, submissions, manager reviews, and blocker alerts.
          </p>
        </div>

        <span className="text-xs bg-slate-900 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl font-mono">
          {activities.length} Recent Events
        </span>
      </div>

      {/* Timeline Stream */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 relative">
        <div className="absolute left-9 top-10 bottom-10 w-0.5 bg-slate-800"></div>

        <div className="space-y-6 relative z-10">
          {activities.map(act => {
            const isSuccess = act.type === "success";
            const isWarning = act.type === "warning";
            const isBadge = act.type === "badge";

            return (
              <div key={act.id} className="flex items-start space-x-4 group">
                {/* User Avatar & Badge icon */}
                <div className="relative">
                  <img 
                    src={act.avatar} 
                    alt={act.user} 
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-800 group-hover:ring-cyan-500/50 transition-all" 
                  />
                  <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                    isSuccess ? "bg-emerald-500 text-slate-950" :
                    isWarning ? "bg-amber-500 text-slate-950" :
                    isBadge ? "bg-purple-500 text-white" :
                    "bg-cyan-500 text-slate-950"
                  }`}>
                    {isSuccess ? <CheckCircle2 className="w-3 h-3" /> :
                     isWarning ? <AlertTriangle className="w-3 h-3" /> :
                     isBadge ? <Star className="w-3 h-3 fill-white" /> :
                     <Sparkles className="w-3 h-3" />}
                  </span>
                </div>

                {/* Event Content */}
                <div className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 hover:border-slate-700 transition-all">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-slate-100">{act.user}</span>
                      <span className="text-[10px] font-semibold bg-slate-800 text-cyan-300 px-2 py-0.5 rounded-full border border-slate-700">
                        {act.action}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">{act.timestamp}</span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {act.details}
                  </p>

                  {act.taskId && (
                    <div className="mt-2 text-[10px] text-cyan-400 font-mono">
                      Task Reference: {act.taskId}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
