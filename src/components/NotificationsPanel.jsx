import React from 'react';
import { Bell, Check, Trash2, CheckCircle2, AlertCircle, FileCheck, Star } from 'lucide-react';

export default function NotificationsPanel({ notifications, onMarkAllRead, onClearNotification }) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Bell className="w-5 h-5 text-cyan-400" />
            <span>Notifications Center</span>
          </h1>
          <p className="text-xs text-slate-400">
            System notifications for task assignments, submission reviews, rating approvals, and blockers.
          </p>
        </div>

        <button
          onClick={onMarkAllRead}
          className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium text-xs px-3.5 py-2 rounded-xl border border-slate-700 transition-all"
        >
          <Check className="w-4 h-4" />
          <span>Mark All as Read</span>
        </button>
      </div>

      {/* Notifications List */}
      <div className="glass-panel rounded-3xl border border-slate-800 p-4 space-y-3">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            No notifications available.
          </div>
        ) : (
          notifications.map(n => (
            <div 
              key={n.id}
              className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                !n.read 
                  ? "bg-slate-900/90 border-cyan-500/30 shadow-md shadow-cyan-500/5" 
                  : "bg-slate-900/40 border-slate-800/80 opacity-80"
              }`}
            >
              <div className="flex items-start space-x-3.5">
                <div className={`p-2.5 rounded-xl text-slate-950 mt-0.5 ${
                  n.type === 'review' ? 'bg-amber-400' :
                  n.type === 'warning' ? 'bg-rose-400' :
                  n.type === 'success' ? 'bg-emerald-400' :
                  'bg-cyan-400'
                }`}>
                  {n.type === 'review' ? <FileCheck className="w-4 h-4" /> :
                   n.type === 'warning' ? <AlertCircle className="w-4 h-4" /> :
                   n.type === 'success' ? <Star className="w-4 h-4 fill-slate-950" /> :
                   <Bell className="w-4 h-4" />}
                </div>

                <div>
                  <div className="flex items-center space-x-2 mb-0.5">
                    <h3 className="font-bold text-xs text-slate-100">{n.title}</h3>
                    {!n.read && (
                      <span className="bg-cyan-500 text-slate-950 font-bold text-[9px] px-1.5 py-0.2 rounded-full uppercase">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{n.message}</p>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">{n.time}</div>
                </div>
              </div>

              <button
                onClick={() => onClearNotification(n.id)}
                className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                title="Dismiss"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
