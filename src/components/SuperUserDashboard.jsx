import React from 'react';
import { 
  Globe, Server, ShieldAlert, Cpu, Lock, Eye, Zap, 
  TerminalSquare, Activity, ShieldCheck, Users, Search, AlertTriangle,
  CheckCircle2, Clock, TrendingUp, AlertCircle, Star, FileCheck
} from 'lucide-react';

export default function SuperUserDashboard({ 
  currentUser, 
  teamMembers, 
  tasks,
  auditLogs,
  isPrivacyMode,
  onTogglePrivacyMode,
  onOpenSecurityCenter,
  onInspectMember
}) {
  const activeMembers = teamMembers.filter(m => m.role !== 'Super User').length;
  
  // A fake split of teams for visual purposes
  const teams = [
    { name: 'TN TEAM AI SEO', members: activeMembers, health: '98%', tasks: tasks.length },
    { name: 'TN CRM TEAM', members: 4, health: '92%', tasks: 12 },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner - High Tech Command Center Style but Cyan/Purple */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/80 border border-slate-800 p-6 relative shadow-[0_0_40px_-10px_rgba(34,211,238,0.2)]">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Globe className="w-64 h-64 text-cyan-500" />
        </div>
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-cyan-500/10 to-transparent pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center space-x-5">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 rounded-xl blur-xl animate-pulse"></div>
              <img src={currentUser.photo} className="w-16 h-16 rounded-xl border border-cyan-500/50 relative z-10 object-cover object-top" alt="Tactical" />
            </div>
            <div>
              <div className="flex items-center space-x-2 text-cyan-400 font-mono text-[10px] uppercase tracking-[0.2em] mb-1">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                <span>Tactical Command Matrix</span>
              </div>
              <h1 className="text-3xl font-black text-white tracking-tight uppercase">Global Override</h1>
              <p className="text-xs text-slate-300 mt-1 font-mono">ID: {currentUser.id} • AUTH LEVEL: OMEGA</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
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
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: System Telemetry */}
        <div className="space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 backdrop-blur-xl">
            <div className="flex items-center space-x-2 mb-4">
              <Server className="w-5 h-5 text-cyan-400" />
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-widest">Platform Telemetry</h2>
            </div>
            
            <div className="space-y-4">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Core Server Load</div>
                <div className="flex items-center justify-between">
                  <div className="text-xl font-black text-white">24<span className="text-sm text-slate-400">%</span></div>
                  <Activity className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="w-full bg-slate-800 h-1 mt-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-400 h-full w-1/4"></div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Active Global Nodes</div>
                <div className="flex items-center justify-between">
                  <div className="text-xl font-black text-white">{activeMembers + 4}</div>
                  <Globe className="w-4 h-4 text-cyan-400" />
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Data Encryption Status</div>
                <div className="flex items-center justify-between">
                  <div className="text-xl font-black text-amber-400">AES-256</div>
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-500/10 to-rose-500/10 border border-rose-500/30 rounded-3xl p-5 shadow-xl">
            <div className="flex items-center space-x-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <h2 className="text-sm font-bold text-rose-300 uppercase tracking-widest">Global Directives</h2>
            </div>
            <p className="text-xs text-rose-200/70 mb-4">Execute system-wide commands across all functional teams instantly.</p>
            <button className="w-full py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-rose-500/20 transition-all flex items-center justify-center space-x-2">
              <Zap className="w-4 h-4" />
              <span>Initiate System Freeze</span>
            </button>
          </div>
        </div>

        {/* Center Column: Teams Overview */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 h-full backdrop-blur-xl">
             <div className="flex items-center space-x-2 mb-6">
                <ShieldCheck className="w-5 h-5 text-purple-400" />
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-widest">Division Command</h2>
            </div>
            
            <div className="space-y-3">
              {teams.map((t, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 hover:border-cyan-500/30 transition-all cursor-pointer group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-slate-200 group-hover:text-cyan-400 transition-colors">{t.name}</span>
                    <span className="text-[10px] font-mono bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded border border-purple-500/20">
                      {t.health} HEALTH
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mt-3">
                    <div className="flex items-center space-x-1">
                      <Users className="w-3 h-3 text-cyan-500" />
                      <span>{t.members} Nodes</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <TerminalSquare className="w-3 h-3 text-purple-400" />
                      <span>{t.tasks} Tasks</span>
                    </div>
                  </div>
                </div>
              ))}
             </div>

             <div className="mt-6 text-center">
               <button className="text-xs text-purple-400 hover:text-purple-300 font-medium border border-purple-500/30 bg-purple-500/10 px-4 py-2 rounded-xl transition-all hover:bg-purple-500/20">
                 + Provision New Division
               </button>
             </div>
           </div>
        </div>

        {/* Right Column: Live Audit Feed */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-gradient-to-b from-slate-900/80 to-slate-950 border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl"></div>
            
            <div className="flex items-center justify-between mb-5 relative z-10">
              <div className="flex items-center space-x-2">
                <TerminalSquare className="w-5 h-5 text-purple-400" />
                <h2 className="text-sm font-bold text-slate-100 uppercase tracking-widest">Live Audit Stream</h2>
              </div>
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
              </span>
            </div>

             <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[400px]">
               {auditLogs?.length > 0 ? auditLogs.map((log, i) => (
                 <div key={log.id || i} className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl border-l-2 border-l-slate-700">
                   <div className="flex items-start justify-between">
                     <span className="text-[10px] text-emerald-400 font-mono">{log.timestamp.split(' ')[1] || log.timestamp}</span>
                     <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                       log.type === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400' :
                       log.type === 'WARNING' ? 'bg-amber-500/20 text-amber-400' :
                       log.type === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400' :
                       'bg-slate-800 text-slate-300'
                     }`}>
                       {log.type}
                     </span>
                   </div>
                   <div className="text-[11px] font-bold text-slate-200 mt-1">{log.action}</div>
                   <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{log.details}</div>
                 </div>
               )) : (
                 <div className="text-xs text-slate-500 font-mono text-center mt-10">No recent audit logs detected.</div>
               )}
             </div>
           </div>
        </div>

      </div>
    </div>
  );
}
