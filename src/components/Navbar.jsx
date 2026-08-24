import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Bell, ShieldCheck, LogOut, ChevronDown, ShieldAlert,
  Eye, EyeOff, Lock, Sliders
} from 'lucide-react';

export default function Navbar({ 
  currentUser, 
  allUsers, 
  onSwitchUser, 
  searchQuery, 
  setSearchQuery, 
  notifications, 
  onOpenNotifications,
  onLogout,
  isPrivacyMode,
  onTogglePrivacyMode,
  onLockScreen,
  onOpenSecurityCenter,
  impersonatorId
}) {
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [selectedImpersonateTeam, setSelectedImpersonateTeam] = useState(null);
  const searchInputRef = useRef(null);

  // Ctrl/Cmd+K or '/' jumps straight to the global search box.
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = document.activeElement;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;
  const isManager = currentUser.role === "Project Manager" || currentUser.role === "Team Leader";

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0c121e]/85 backdrop-blur-xl border-b border-slate-800/80 px-4 lg:px-6 flex items-center justify-between shadow-xl">
      {/* Left: Search Bar */}
      <div className="flex items-center space-x-4 flex-1 max-w-xl">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search tasks, modules, team members, or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500/80 focus:ring-2 focus:ring-cyan-500/20 transition-all"
          />
          {searchQuery ? (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs bg-slate-800 text-slate-400 hover:text-white px-1.5 py-0.5 rounded"
            >
              Clear
            </button>
          ) : (
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700 rounded-md text-[10px] font-mono text-slate-400 pointer-events-none"
              title="Press / or Ctrl+K to focus search">/</kbd>
          )}
        </div>
      </div>

      {/* Right Actions & User Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        
        {/* Privacy Shield Toggle Button */}
        <button
          onClick={onTogglePrivacyMode}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-md ${
            isPrivacyMode 
              ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-cyan-500/10 animate-pulse" 
              : "bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200"
          }`}
          title={isPrivacyMode ? "Privacy Shield is ACTIVE (Client data masked). Click to unmask." : "Click to enable Privacy Shield (Mask sensitive client data)"}
        >
          {isPrivacyMode ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Privacy Shield: ON</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Privacy Shield: OFF</span>
            </>
          )}
        </button>

        {/* Quick Lock Session Button */}
        <button
          onClick={onLockScreen}
          className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-500/40 transition-all"
          title="Lock Screen Session (PIN Required)"
        >
          <Lock className="w-4 h-4" />
        </button>

        {/* Security Center Modal Launcher */}
        <button
          onClick={onOpenSecurityCenter}
          className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-cyan-400 hover:border-cyan-500/40 transition-all"
          title="Security & Privacy Operations Center"
        >
          <ShieldAlert className="w-4 h-4" />
        </button>

        {/* Notifications Icon & Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="relative p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-2xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-cyan-400" />
                  <span className="font-semibold text-sm text-slate-100">Notifications</span>
                </div>
                <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                {notifications.slice(0, 4).map(n => (
                  <div key={n.id} className="p-3.5 hover:bg-slate-800/40 transition-all">
                    <div className="flex items-start justify-between mb-1">
                      <span className="font-medium text-xs text-cyan-300">{n.title}</span>
                      <span className="text-[10px] text-slate-500">{n.time}</span>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
              <div className="p-2 border-t border-slate-800 text-center bg-slate-950/60">
                <button
                  onClick={() => {
                    setShowNotifDropdown(false);
                    onOpenNotifications();
                  }}
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-medium py-1"
                >
                  View All Notifications →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all"
          >
            <div className="w-7 h-7 rounded-lg overflow-hidden ring-2 ring-cyan-500/40 shrink-0 bg-slate-950">
              <img 
                src={currentUser.photo} 
                alt={currentUser.name} 
                className="w-full h-full object-cover object-top scale-110"
              />
            </div>
            <div className="hidden md:block text-left leading-tight">
              <div className="text-xs font-semibold text-slate-200 flex items-center space-x-1">
                <span>{currentUser.name}</span>
                {isManager && <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 inline" />}
              </div>
              <div className="text-[10px] text-slate-400">{currentUser.role}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 p-2 divide-y divide-slate-800/80">
              <div className="p-3">
                <div className="text-xs font-bold text-slate-100">{currentUser.name}</div>
                <div className="text-xs text-cyan-400 font-mono mt-0.5">{currentUser.email}</div>
              </div>

              {impersonatorId && (
                <div className="py-2 border-b border-slate-800/80 px-2">
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      onSwitchUser(impersonatorId);
                    }}
                    className="w-full flex items-center justify-center space-x-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 transition-all shadow-lg"
                  >
                    <span>Return to Super User</span>
                  </button>
                </div>
              )}

              {currentUser.role === 'Super User' && (
                <div className="py-2 border-b border-slate-800/80 px-2 space-y-2">
                  <div className="text-[10px] font-bold text-amber-500 uppercase tracking-wider px-1">Impersonate Profile</div>
                  
                  {!selectedImpersonateTeam ? (
                    <div className="space-y-1">
                      <button
                        onClick={() => setSelectedImpersonateTeam('Team CRM')}
                        className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-slate-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all font-medium border border-slate-800 hover:border-amber-500/30"
                      >
                        Team CRM
                      </button>
                      <button
                        onClick={() => setSelectedImpersonateTeam('Lead SEO Core')}
                        className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-slate-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all font-medium border border-slate-800 hover:border-amber-500/30"
                      >
                        Lead SEO Core
                      </button>
                      <button
                        onClick={() => setSelectedImpersonateTeam('Management')}
                        className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-slate-300 hover:bg-amber-500/10 hover:text-amber-300 transition-all font-medium border border-slate-800 hover:border-amber-500/30"
                      >
                        Management
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                      <button
                        onClick={() => setSelectedImpersonateTeam(null)}
                        className="text-[10px] text-slate-400 hover:text-slate-200 mb-2 px-1 flex items-center"
                      >
                        ← Back to Teams
                      </button>
                      {allUsers
                        .filter(u => u.role !== 'Super User')
                        .filter(u => u.team === selectedImpersonateTeam)
                        .map(u => (
                        <button
                          key={u.id}
                          onClick={() => {
                            setShowUserDropdown(false);
                            setSelectedImpersonateTeam(null);
                            onSwitchUser(u.id);
                          }}
                          className="w-full flex items-center space-x-2 px-2 py-1.5 rounded-lg hover:bg-amber-500/10 transition-all border border-transparent hover:border-amber-500/20"
                        >
                          <img src={u.photo} className="w-5 h-5 rounded-md object-cover" alt="" />
                          <div className="text-left flex-1 min-w-0">
                            <div className="text-[11px] font-bold text-slate-200 truncate">{u.name}</div>
                            <div className="text-[9px] text-slate-400 truncate">{u.role}</div>
                          </div>
                        </button>
                      ))}
                      {allUsers.filter(u => u.role !== 'Super User').filter(u => u.team === selectedImpersonateTeam).length === 0 && (
                        <div className="text-xs text-slate-500 text-center py-2">No users found.</div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="py-2">
                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onOpenSecurityCenter();
                  }}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs text-cyan-300 hover:bg-cyan-500/10 transition-all font-medium mb-1"
                >
                  <Sliders className="w-4 h-4 text-cyan-400" />
                  <span>Security & Privacy Controls</span>
                </button>

                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onLockScreen();
                  }}
                  className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-amber-500/10 transition-all font-medium mb-1"
                >
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Lock Session Now</span>
                </button>

              </div>

              <div className="pt-2">
                <button
                  onClick={onLogout}
                  className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-lg text-xs text-red-400 hover:bg-red-500/10 transition-all font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
