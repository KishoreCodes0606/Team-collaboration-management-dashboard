import React from 'react';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Kanban, 
  Users, 
  FileCheck, 
  BarChart3, 
  Bell, 
  Activity, 
  User, 
  LogOut,
  Cpu,
  ChevronRight,
  ShieldCheck,
  Lock,
  Shield,
  UserCog,
  Layers
} from 'lucide-react';

export default function Sidebar({ 
  currentTab, 
  setCurrentTab, 
  currentUser, 
  pendingReviewsCount, 
  unreadNotificationsCount,
  onLogout,
  onOpenSecurityCenter,
  onLockScreen,
  isPrivacyMode
}) {
  const isManager = currentUser.role === "Project Manager" || currentUser.role === "Team Leader";
  const isSuperUser = currentUser.role === "Super User";

  // Super users get a completely separate ADMIN CONSOLE section — the rest of
  // the platform is their domain to manage, not their personal workspace.
  const adminItems = [
    { id: "dashboard", label: "Command Center", icon: LayoutDashboard },
    { id: "admin-members", label: "Members Directory", icon: UserCog },
    { id: "admin-teams", label: "Teams", icon: Layers }
  ];

  const managementItems = isSuperUser ? [
    { id: "board", label: "Project Board", icon: Kanban },
    { id: "team-workspace", label: "Core Workspace", icon: Users },
    { id: "submissions", label: "Submissions & Reviews", icon: FileCheck, badge: pendingReviewsCount },
    { id: "analytics", label: "Reports & Analytics", icon: BarChart3 },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotificationsCount },
    { id: "activity", label: "Activity Timeline", icon: Activity },
    { id: "profile", label: "My Profile & Badges", icon: User }
  ] : [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "my-tasks", label: "My Tasks", icon: CheckSquare },
    { id: "board", label: "Project Board", icon: Kanban },
    ...(isManager ? [
      { id: "team-workspace", label: "Team Workspace", icon: Users },
      { id: "submissions", label: "Submissions & Reviews", icon: FileCheck, badge: pendingReviewsCount }
    ] : []),
    { id: "analytics", label: "Reports & Analytics", icon: BarChart3 },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotificationsCount },
    { id: "activity", label: "Activity Timeline", icon: Activity },
    { id: "profile", label: "My Profile & Badges", icon: User }
  ];

  const renderItems = (items) => (
    <div className="space-y-1">
      {items.map(item => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setCurrentTab(item.id)}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
              isActive 
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/10 text-cyan-300 border border-cyan-500/30 shadow-md shadow-cyan-500/5 font-semibold" 
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center space-x-3">
              <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                isActive ? "text-cyan-400" : "text-slate-400 group-hover:text-slate-200"
              }`} />
              <span>{item.label}</span>
            </div>
            
            <div className="flex items-center space-x-1.5">
              {item.badge !== undefined && item.badge > 0 && (
                <span className="bg-red-500/90 text-white font-bold text-[10px] px-1.5 py-0.2 rounded-full">
                  {item.badge}
                </span>
              )}
              {isActive && <ChevronRight className="w-3.5 h-3.5 text-cyan-400" />}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <aside className="w-64 bg-[#0a0f1b]/95 border-r border-slate-800/80 flex flex-col h-screen sticky top-0 z-40 select-none shadow-2xl backdrop-blur-xl">
      {/* Platform Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 p-0.5 shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Cpu className="w-5 h-5 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="font-extrabold text-base bg-gradient-to-r from-white via-slate-200 to-cyan-300 bg-clip-text text-transparent tracking-tight">
              TN NEXORA
            </div>
            <div className="text-[10px] text-slate-400 font-mono tracking-wide flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping"></span>
              <span>Task Monitoring OS</span>
            </div>
          </div>
        </div>
      </div>

      {/* User Card & Privacy Indicator */}
      <div className="px-3.5 py-3 bg-slate-900/50 border-b border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center space-x-3 truncate">
          <div className="w-9 h-9 rounded-xl overflow-hidden ring-1 ring-cyan-500/40 shrink-0 bg-slate-950">
            <img src={currentUser.photo} className="w-full h-full object-cover object-top scale-110" alt="" />
          </div>
          <div className="truncate">
            <div className="text-xs font-bold text-slate-100 truncate">{currentUser.name}</div>
            <div className="text-[10px] text-cyan-400 font-medium truncate">{currentUser.role}</div>
          </div>
        </div>

        {isPrivacyMode && (
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" title="Privacy Shield Active" />
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {isSuperUser && (
          <>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500/80 px-3 mb-2 flex items-center space-x-1.5">
              <Shield className="w-3 h-3" />
              <span>Admin Console</span>
            </div>
            {renderItems(adminItems)}
            <div className="pt-3 mt-3 border-t border-slate-800/60" />
          </>
        )}

        <div className={`text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2 ${isSuperUser ? 'mt-2' : ''}`}>
          {isSuperUser ? 'Management' : 'Workspace Navigation'}
        </div>
        {renderItems(managementItems)}

        {/* Security Section */}
        <div className="pt-4 border-t border-slate-800/60 mt-4 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">
            Security & Privacy
          </div>

          <button
            onClick={onOpenSecurityCenter}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-cyan-300 hover:bg-slate-800/50 transition-all"
          >
            <div className="flex items-center space-x-3">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Security Center</span>
            </div>
            <span className="text-[9px] bg-cyan-500/20 text-cyan-300 font-mono px-1.5 py-0.5 rounded">AAA+</span>
          </button>

          <button
            onClick={onLockScreen}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-amber-300 hover:bg-slate-800/50 transition-all"
          >
            <div className="flex items-center space-x-3">
              <Lock className="w-4 h-4 text-amber-400" />
              <span>Lock Session</span>
            </div>
            <span className="text-[9px] text-slate-500 font-mono">PIN</span>
          </button>
        </div>
      </nav>

      {/* Exit Session Button */}
      <div className="p-3 border-t border-slate-800/80">
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all border border-transparent hover:border-red-500/20"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit Session</span>
        </button>
      </div>
    </aside>
  );
}
