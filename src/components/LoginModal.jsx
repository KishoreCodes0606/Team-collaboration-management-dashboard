import React, { useState } from 'react';
import { Cpu, Shield, User, Lock, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

export default function LoginModal({ allUsers, onSelectUser }) {
  const [selectedUser, setSelectedUser] = useState(allUsers[0]);
  const [password, setPassword] = useState('••••••••');

  const handleLogin = (e) => {
    e.preventDefault();
    onSelectUser(selectedUser.id);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow graphics */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-10 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md glass-panel border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
        {/* Header Logo */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 p-0.5 shadow-xl shadow-cyan-500/20 mb-2">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Cpu className="w-7 h-7 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">TN AI OS</h1>
          <p className="text-xs text-slate-400">
            Autonomous SEO Intelligence & Team Collaboration Platform
          </p>
        </div>

        {/* User Role Selector */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Select Login Persona / Credentials
            </label>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {allUsers.map(user => {
                const isSelected = selectedUser.id === user.id;
                return (
                  <div
                    key={user.id}
                    onClick={() => setSelectedUser(user)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected 
                        ? "bg-cyan-500/10 border-cyan-500/50 shadow-md shadow-cyan-500/10" 
                        : "bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <img src={user.photo} className="w-9 h-9 rounded-xl object-cover" alt="" />
                      <div className="text-left">
                        <div className="text-xs font-bold text-slate-200 flex items-center space-x-1">
                          <span>{user.name}</span>
                          {user.role === "Project Manager" && <Shield className="w-3 h-3 text-cyan-400" />}
                        </div>
                        <div className="text-[10px] text-slate-400">{user.role} • {user.email}</div>
                      </div>
                    </div>

                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      user.role === "Project Manager" ? "bg-cyan-500/20 text-cyan-300" : "bg-purple-500/20 text-purple-300"
                    }`}>
                      {user.role === "Project Manager" ? "Manager" : "Member"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Passcode / Key</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-extrabold text-xs shadow-xl shadow-cyan-500/25 transition-all flex items-center justify-center space-x-2"
          >
            <span>Enter {selectedUser.name}'s Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-slate-800/60">
          Powered by TN AI OS Multi-Agent Architecture • v2.4
        </div>
      </div>
    </div>
  );
}
