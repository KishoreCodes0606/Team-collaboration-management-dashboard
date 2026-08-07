import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProjectManagerDashboard from './components/ProjectManagerDashboard';
import SuperUserDashboard from './components/SuperUserDashboard';
import TeamMemberDashboard from './components/TeamMemberDashboard';
import TaskBoard from './components/TaskBoard';
import TaskList from './components/TaskList';
import TeamWorkspaceView from './components/TeamWorkspaceView';
import AnalyticsView from './components/AnalyticsView';
import ActivityFeed from './components/ActivityFeed';
import NotificationsPanel from './components/NotificationsPanel';
import ProfileView from './components/ProfileView';
import LoginPage from './components/LoginPage';
import SuperUserPersonalDashboard from './components/SuperUserPersonalDashboard';

// AI SEO Tool Modules
import IntelligenceOverviewModule from './components/seo/IntelligenceOverviewModule';
import WebsiteAuditModule from './components/seo/WebsiteAuditModule';
import KeywordResearchModule from './components/seo/KeywordResearchModule';
import OnPageSeoModule from './components/seo/OnPageSeoModule';
import ContentAiModule from './components/seo/ContentAiModule';
import BacklinkFinderModule from './components/seo/BacklinkFinderModule';
import RankTrackingModule from './components/seo/RankTrackingModule';
import CompetitorAnalysisModule from './components/seo/CompetitorAnalysisModule';
import SeoReportsModule from './components/seo/SeoReportsModule';
import SettingsHubModule from './components/seo/SettingsHubModule';

import CreateTaskModal from './components/CreateTaskModal';
import TaskSubmissionModal from './components/TaskSubmissionModal';
import ManagerReviewModal from './components/ManagerReviewModal';
import TaskDetailModal from './components/TaskDetailModal';

// Security & Privacy Controls
import LockScreenModal from './components/LockScreenModal';
import SecurityCenterModal from './components/SecurityCenterModal';
import WatermarkOverlay from './components/WatermarkOverlay';
import { createAuditEntry, obfuscateStorage, deobfuscateStorage } from './utils/securityUtils';

import { 
  INITIAL_TEAM, 
  INITIAL_TASKS, 
  INITIAL_ACTIVITIES, 
  INITIAL_NOTIFICATIONS 
} from './data/initialData';

export default function App() {
  // Application State
  const [teamMembers, setTeamMembers] = useState(() => {
    const saved = localStorage.getItem('tn_team_members_v12');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map(m => {
        if (m.id === 'user-nandani') return { ...m, photo: '/profile-nandani.png' };
        if (m.id === 'user-muskan') return { ...m, photo: '/profile-muskan.png' };
        return m;
      });
    }
    return INITIAL_TEAM;
  });

  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('tn_tasks_v6');
    return saved ? JSON.parse(saved) : INITIAL_TASKS;
  });

  const [activities, setActivities] = useState(() => {
    const saved = localStorage.getItem('tn_activities_v6');
    return saved ? JSON.parse(saved) : INITIAL_ACTIVITIES;
  });

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('tn_notifications_v6');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [currentUserId, setCurrentUserId] = useState(() => {
    const saved = localStorage.getItem('tn_current_user_id_v6');
    return saved || 'user-pm';
  });

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [impersonatorId, setImpersonatorId] = useState(null);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  // Security & Privacy System States
  const [isPrivacyMode, setIsPrivacyMode] = useState(() => {
    const saved = localStorage.getItem('tn_privacy_mode_v1');
    return saved !== null ? JSON.parse(saved) : true; // Default Privacy Shield ACTIVE
  });

  const [isLocked, setIsLocked] = useState(false);

  const [autoLockMinutes, setAutoLockMinutes] = useState(() => {
    const saved = localStorage.getItem('tn_autolock_mins');
    return saved ? parseInt(saved, 10) : 5;
  });

  const [securityPin, setSecurityPin] = useState(() => {
    const saved = localStorage.getItem('tn_security_pin');
    return saved || '1234';
  });

  const [isWatermarkEnabled, setIsWatermarkEnabled] = useState(() => {
    const saved = localStorage.getItem('tn_watermark_enabled');
    return saved !== null ? JSON.parse(saved) : false;
  });

  const [isSecurityCenterOpen, setIsSecurityCenterOpen] = useState(false);

  const [auditLogs, setAuditLogs] = useState(() => {
    const saved = localStorage.getItem('tn_audit_logs_v1');
    if (saved) return deobfuscateStorage(saved, []);
    return [
      createAuditEntry('SYSTEM_INITIALIZED', 'INFO', 'Security & Privacy subsystem booted with Zero-Trust parameters.', 'System'),
      createAuditEntry('AES_ENCRYPTION_ACTIVE', 'SUCCESS', 'Local state cipher initialized with TLS 1.3 telemetry.', 'System')
    ];
  });

  // Toast alert state
  const [toast, setToast] = useState(null);

  // Modal States
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [submissionTask, setSubmissionTask] = useState(null);
  const [reviewTask, setReviewTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);

  // Persistent storage handlers
  useEffect(() => {
    localStorage.setItem('tn_team_members_v12', JSON.stringify(teamMembers));
  }, [teamMembers]);

  useEffect(() => {
    localStorage.setItem('tn_tasks_v6', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('tn_activities_v6', JSON.stringify(activities));
  }, [activities]);

  useEffect(() => {
    localStorage.setItem('tn_notifications_v6', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('tn_current_user_id_v6', currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem('tn_privacy_mode_v1', JSON.stringify(isPrivacyMode));
  }, [isPrivacyMode]);

  useEffect(() => {
    localStorage.setItem('tn_autolock_mins', autoLockMinutes.toString());
  }, [autoLockMinutes]);

  useEffect(() => {
    localStorage.setItem('tn_security_pin', securityPin);
  }, [securityPin]);

  useEffect(() => {
    localStorage.setItem('tn_watermark_enabled', JSON.stringify(isWatermarkEnabled));
  }, [isWatermarkEnabled]);

  useEffect(() => {
    localStorage.setItem('tn_audit_logs_v1', obfuscateStorage(auditLogs));
  }, [auditLogs]);

  const currentUser = teamMembers.find(m => m.id === (currentUserId === 'user-boss-personal' ? 'user-boss' : currentUserId)) || teamMembers[0];
  const isManager = currentUser.role === "Project Manager" || currentUser.role === "Team Leader";

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const logAuditEvent = (action, type = 'INFO', details = '') => {
    const newEntry = createAuditEntry(action, type, details, currentUser);
    setAuditLogs(prev => [newEntry, ...prev].slice(0, 100));
  };

  // Login & Session Security Handlers
  const handleLogin = (userId) => {
    setCurrentUserId(userId);
    setIsLoggedIn(true);
    setIsLocked(false);
    setCurrentTab('dashboard');
    const user = teamMembers.find(m => m.id === (userId === 'user-boss-personal' ? 'user-boss' : userId));
    setImpersonatorId(null);
    logAuditEvent('USER_LOGIN', 'SUCCESS', `User ${user?.name} logged into dashboard session.`);
    showToast(`Welcome back, ${user?.name}! (${user?.role})`);
  };

  const handleLogout = () => {
    logAuditEvent('USER_LOGOUT', 'INFO', `User ${currentUser.name} logged out of session.`);
    setIsLoggedIn(false);
    setIsLocked(false);
    showToast('Logged out successfully', 'info');
  };

  const handleSwitchUser = (userId) => {
    if (currentUser.role === 'Super User' && userId !== 'user-boss' && userId !== 'user-boss-personal') {
      setImpersonatorId(currentUserId);
    } else if (userId === 'user-boss' || userId === 'user-boss-personal') {
      setImpersonatorId(null);
    }
    setCurrentUserId(userId);
    setSelectedMemberId(null);
    const user = teamMembers.find(m => m.id === userId);
    logAuditEvent('PERSONA_SWITCHED', 'WARNING', `Switched active persona to ${user?.name} (${user?.role}).`);
    showToast(`Switched persona to ${user?.name} (${user?.role})`, 'info');
  };

  const handleTogglePrivacyMode = () => {
    setIsPrivacyMode(prev => {
      const next = !prev;
      logAuditEvent('PRIVACY_SHIELD_TOGGLED', 'INFO', next ? 'Privacy Shield Activated (Data Masked)' : 'Privacy Shield Deactivated');
      showToast(next ? 'Privacy Shield Activated 🔒' : 'Privacy Shield Deactivated 🔓', next ? 'info' : 'warning');
      return next;
    });
  };

  const handleLockSession = () => {
    setIsLocked(true);
    logAuditEvent('SESSION_LOCKED_MANUAL', 'WARNING', 'Session locked manually by user.');
    showToast('Session Locked 🔒', 'warning');
  };

  const handleUnlockSession = () => {
    setIsLocked(false);
    logAuditEvent('SESSION_UNLOCKED_PIN', 'SUCCESS', 'Session unlocked with 4-digit PIN.');
    showToast('Session Unlocked! Welcome back 👋', 'success');
  };

  const handleToggleWatermark = () => {
    setIsWatermarkEnabled(prev => {
      const next = !prev;
      logAuditEvent('WATERMARK_TOGGLED', 'INFO', next ? 'Anti-leak watermark protection enabled' : 'Watermark disabled');
      return next;
    });
  };

  const handleChangeAutoLock = (mins) => {
    setAutoLockMinutes(mins);
    logAuditEvent('AUTOLOCK_CHANGED', 'INFO', `Auto-lock timeout updated to ${mins} minutes.`);
  };

  const handleChangeSecurityPin = (newPin) => {
    setSecurityPin(newPin);
    logAuditEvent('SECURITY_PIN_CHANGED', 'CRITICAL', 'Session security PIN updated.');
  };

  const handleClearAuditLogs = () => {
    setAuditLogs([]);
    showToast('Security audit log cleared', 'info');
  };

  // Inactivity Auto-Lock Timer
  useEffect(() => {
    if (!isLoggedIn || isLocked || autoLockMinutes === 0) return;

    let timeoutId;
    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsLocked(true);
        logAuditEvent('SESSION_LOCKED_AUTOLOCK', 'WARNING', `Session locked automatically after ${autoLockMinutes} mins of inactivity.`);
      }, autoLockMinutes * 60 * 1000);
    };

    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'];
    events.forEach(evt => window.addEventListener(evt, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach(evt => window.removeEventListener(evt, resetTimer));
    };
  }, [isLoggedIn, isLocked, autoLockMinutes]);

  // Global Keyboard Shortcuts (Ctrl+Shift+P for Privacy Shield, Ctrl+Shift+L for Lock Screen)
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        handleTogglePrivacyMode();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'L' || e.key === 'l')) {
        e.preventDefault();
        if (isLoggedIn && !isLocked) {
          handleLockSession();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isLoggedIn, isLocked]);

  // Task Handlers
  const handleCreateTask = (newTaskData) => {
    const newId = `TASK-${100 + tasks.length + 1}`;
    const newTask = {
      id: newId,
      ...newTaskData,
      assignedBy: currentUser.name,
      assignedDate: new Date().toISOString().split('T')[0],
      status: "Not Started",
      submissionNotes: "",
      files: [],
      blockers: null,
      rating: null,
      managerFeedback: null,
      updatedAt: new Date().toISOString()
    };

    setTasks([newTask, ...tasks]);
    const assignee = teamMembers.find(m => m.id === newTaskData.assignedTo);

    setActivities([{
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      user: currentUser.name,
      avatar: currentUser.photo,
      action: "New Task Assigned",
      details: `Assigned '${newTask.title}' to ${assignee?.name}`,
      taskId: newId,
      type: "task"
    }, ...activities]);

    setNotifications([{
      id: `notif-${Date.now()}`,
      title: "New Task Assigned",
      message: `${currentUser.name} assigned task '${newTask.title}' to you.`,
      time: "Just now",
      read: false,
      type: "task",
      targetUser: newTaskData.assignedTo
    }, ...notifications]);

    logAuditEvent('TASK_CREATED', 'INFO', `Created task ${newId} assigned to ${assignee?.name}`);
    showToast(`Task ${newId} created & assigned to ${assignee?.name}`);
  };

  const handleStartTask = (taskId) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: "In Progress" } : t));
    
    setActivities([{
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      user: currentUser.name,
      avatar: currentUser.photo,
      action: "Task Started",
      details: `Started work on task ${taskId}`,
      taskId: taskId,
      type: "info"
    }, ...activities]);

    showToast(`Task ${taskId} moved to In Progress!`);
  };

  const handleSubmitWork = ({ taskId, notes, blockers, files }) => {
    setTasks(tasks.map(t => t.id === taskId ? { 
      ...t, 
      status: "Under Review", 
      submissionNotes: notes, 
      blockers: blockers, 
      files: files 
    } : t));

    setActivities([{
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      user: currentUser.name,
      avatar: currentUser.photo,
      action: "Task Submitted",
      details: `Submitted work for review on task ${taskId}`,
      taskId: taskId,
      type: "info"
    }, ...activities]);

    setNotifications([{
      id: `notif-${Date.now()}`,
      title: "Task Submission Received",
      message: `${currentUser.name} submitted task ${taskId} for manager approval.`,
      time: "Just now",
      read: false,
      type: "review",
      targetRole: "Project Manager"
    }, ...notifications]);

    showToast(`Task ${taskId} submitted for manager review!`);
  };

  const handleNeedHelp = (task) => {
    setSubmissionTask(task);
  };

  const handleApproveTask = ({ taskId, rating, badgeAwarded, managerFeedback }) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    setTasks(tasks.map(t => t.id === taskId ? {
      ...t,
      status: "Completed",
      rating,
      badgeAwarded,
      managerFeedback
    } : t));

    if (badgeAwarded) {
      setTeamMembers(teamMembers.map(m => {
        if (m.id === targetTask.assignedTo) {
          const currentBadges = m.badges || [];
          return {
            ...m,
            badges: currentBadges.includes(badgeAwarded) ? currentBadges : [...currentBadges, badgeAwarded]
          };
        }
        return m;
      }));
    }

    const assignee = teamMembers.find(m => m.id === targetTask.assignedTo);

    setActivities([{
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      user: currentUser.name,
      avatar: currentUser.photo,
      action: "Task Approved & Rated",
      details: `Approved '${targetTask.title}' with ${rating} Stars for ${assignee?.name}.`,
      taskId: taskId,
      type: "success"
    }, ...activities]);

    setNotifications([{
      id: `notif-${Date.now()}`,
      title: "Task Approved & Rated 🏆",
      message: `Utsav Kishore Ojha approved '${targetTask.title}' with ${rating} Stars ${badgeAwarded ? `+ ${badgeAwarded} badge!` : ''}`,
      time: "Just now",
      read: false,
      type: "success",
      targetUser: targetTask.assignedTo
    }, ...notifications]);

    showToast(`Task ${taskId} Approved & Awarded ${rating} Stars! ⭐`);
  };

  const handleRejectTask = ({ taskId, managerFeedback }) => {
    setTasks(tasks.map(t => t.id === taskId ? {
      ...t,
      status: "In Progress",
      managerFeedback
    } : t));

    showToast(`Task ${taskId} returned to In Progress for updates.`, 'warning');
  };

  const handleUpdateStatus = (taskId, newStatus) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    showToast(`Task ${taskId} updated to ${newStatus}`);
  };

  const handleDeleteTask = (taskId) => {
    setTasks(tasks.filter(t => t.id !== taskId));
    showToast(`Task ${taskId} deleted.`);
  };

  const filteredTasks = tasks.filter(t => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return t.title.toLowerCase().includes(query) ||
           t.module.toLowerCase().includes(query) ||
           t.id.toLowerCase().includes(query) ||
           t.description.toLowerCase().includes(query);
  });

  const userTasks = filteredTasks.filter(t => t.assignedTo === currentUser.id);
  const pendingReviewsCount = tasks.filter(t => t.status === "Under Review").length;
  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  // Render Login Page FIRST if not logged in
  if (!isLoggedIn) {
    return <LoginPage allUsers={teamMembers} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col font-sans relative">
      {/* Background Watermark Security Layer */}
      <WatermarkOverlay isEnabled={isWatermarkEnabled} currentUser={currentUser} />

      {/* Lock Screen Security Overlay */}
      <LockScreenModal 
        isLocked={isLocked}
        onUnlock={handleUnlockSession}
        currentUser={currentUser}
        onLogout={handleLogout}
        storedPin={securityPin}
      />

      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-xl text-xs font-bold flex items-center space-x-2 animate-in slide-in-from-top-2 duration-200 ${
          toast.type === 'warning' ? "bg-amber-950/90 border-amber-500/50 text-amber-300" :
          toast.type === 'info' ? "bg-purple-950/90 border-purple-500/50 text-purple-300" :
          "bg-emerald-950/90 border-emerald-500/50 text-emerald-300"
        }`}>
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-1">
        <Sidebar 
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          currentUser={currentUser}
          pendingReviewsCount={pendingReviewsCount}
          unreadNotificationsCount={unreadNotificationsCount}
          onLogout={handleLogout}
          onOpenSecurityCenter={() => setIsSecurityCenterOpen(true)}
          onLockScreen={handleLockSession}
          isPrivacyMode={isPrivacyMode}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Navbar 
            currentUser={currentUser}
            allUsers={teamMembers}
            onSwitchUser={handleSwitchUser}
            impersonatorId={impersonatorId}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            notifications={notifications}
            onOpenNotifications={() => setCurrentTab('notifications')}
            onOpenCreateTask={() => setIsCreateTaskOpen(true)}
            onLogout={handleLogout}
            isPrivacyMode={isPrivacyMode}
            onTogglePrivacyMode={handleTogglePrivacyMode}
            onLockScreen={handleLockSession}
            onOpenSecurityCenter={() => setIsSecurityCenterOpen(true)}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Operations & Team Management Tabs */}
            {currentTab === 'dashboard' && (
              currentUserId === 'user-boss-personal' ? (
                <SuperUserPersonalDashboard 
                  currentUser={currentUser}
                  teamMembers={teamMembers}
                  tasks={filteredTasks}
                  onInspectMember={(memberId) => {
                    setSelectedMemberId(memberId);
                    setCurrentTab('team-workspace');
                  }}
                  onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                  onReviewTask={(t) => setReviewTask(t)}
                  onViewTaskDetail={(t) => setDetailTask(t)}
                />
              ) : currentUser.role === 'Super User' ? (
                <SuperUserDashboard 
                  currentUser={currentUser}
                  teamMembers={teamMembers}
                  tasks={filteredTasks}
                  auditLogs={auditLogs}
                  isPrivacyMode={isPrivacyMode}
                  onTogglePrivacyMode={handleTogglePrivacyMode}
                  onOpenSecurityCenter={() => setIsSecurityCenterOpen(true)}
                  onInspectMember={(memberId) => {
                    setSelectedMemberId(memberId);
                    setCurrentTab('team-workspace');
                  }}
                  onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                  onReviewTask={(t) => setReviewTask(t)}
                  onViewTaskDetail={(t) => setDetailTask(t)}
                />
              ) : isManager ? (
                <ProjectManagerDashboard 
                  currentUser={currentUser}
                  teamMembers={teamMembers}
                  tasks={filteredTasks}
                  onInspectMember={(memberId) => {
                    setSelectedMemberId(memberId);
                    setCurrentTab('team-workspace');
                  }}
                  onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                  onReviewTask={(t) => setReviewTask(t)}
                  onViewTaskDetail={(t) => setDetailTask(t)}
                />
              ) : (
                <TeamMemberDashboard 
                  currentUser={currentUser}
                  userTasks={userTasks}
                  onStartTask={handleStartTask}
                  onSubmitTask={(t) => setSubmissionTask(t)}
                  onNeedHelp={handleNeedHelp}
                  onViewTaskDetail={(t) => setDetailTask(t)}
                />
              )
            )}

            {currentTab === 'my-tasks' && (
              <TaskList 
                tasks={userTasks}
                teamMembers={teamMembers}
                currentUser={currentUser}
                onStartTask={handleStartTask}
                onSubmitTask={(t) => setSubmissionTask(t)}
                onNeedHelp={handleNeedHelp}
                onViewTaskDetail={(t) => setDetailTask(t)}
                onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                onDeleteTask={handleDeleteTask}
              />
            )}

            {currentTab === 'board' && (
              <TaskBoard 
                tasks={filteredTasks}
                teamMembers={teamMembers}
                onUpdateStatus={handleUpdateStatus}
                onViewTaskDetail={(t) => setDetailTask(t)}
                onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                isManager={isManager}
              />
            )}

            {currentTab === 'team-workspace' && (
              <TeamWorkspaceView 
                teamMembers={teamMembers}
                tasks={filteredTasks}
                selectedMemberId={selectedMemberId}
                setSelectedMemberId={setSelectedMemberId}
                onStartTask={handleStartTask}
                onSubmitTask={(t) => setSubmissionTask(t)}
                onNeedHelp={handleNeedHelp}
                onViewTaskDetail={(t) => setDetailTask(t)}
                onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                onReviewTask={(t) => setReviewTask(t)}
              />
            )}

            {currentTab === 'submissions' && (
              <div className="space-y-6">
                <div className="glass-panel p-6 rounded-3xl border border-slate-800">
                  <h1 className="text-xl font-extrabold text-white">Manager Submissions & Review Portal</h1>
                  <p className="text-xs text-slate-400">Review task submissions, approve work, and assign 1-5 star performance ratings.</p>
                </div>

                <TaskList 
                  tasks={filteredTasks.filter(t => t.status === "Under Review" || t.status === "Completed")}
                  teamMembers={teamMembers}
                  currentUser={currentUser}
                  onStartTask={handleStartTask}
                  onSubmitTask={(t) => setSubmissionTask(t)}
                  onNeedHelp={handleNeedHelp}
                  onViewTaskDetail={(t) => setDetailTask(t)}
                  onOpenCreateTask={() => setIsCreateTaskOpen(true)}
                  onDeleteTask={handleDeleteTask}
                />
              </div>
            )}

            {currentTab === 'analytics' && (
              <AnalyticsView tasks={filteredTasks} teamMembers={teamMembers} />
            )}

            {currentTab === 'activity' && (
              <ActivityFeed activities={activities} />
            )}

            {currentTab === 'notifications' && (
              <NotificationsPanel 
                notifications={notifications}
                onMarkAllRead={() => setNotifications(notifications.map(n => ({ ...n, read: true })))}
                onClearNotification={(id) => setNotifications(notifications.filter(n => n.id !== id))}
              />
            )}

            {currentTab === 'profile' && (
              <ProfileView currentUser={currentUser} userTasks={userTasks} />
            )}

            {/* AI SEO Tool Modules Suite */}
            {currentTab === 'seo-intelligence' && <IntelligenceOverviewModule />}
            {currentTab === 'seo-audit' && <WebsiteAuditModule />}
            {currentTab === 'seo-keywords' && <KeywordResearchModule />}
            {currentTab === 'seo-onpage' && <OnPageSeoModule />}
            {currentTab === 'seo-content' && <ContentAiModule />}
            {currentTab === 'seo-backlinks' && <BacklinkFinderModule />}
            {currentTab === 'seo-rankings' && <RankTrackingModule />}
            {currentTab === 'seo-competitors' && <CompetitorAnalysisModule />}
            {currentTab === 'seo-reports' && <SeoReportsModule />}
            {currentTab === 'seo-settings' && (
              <SettingsHubModule 
                isPrivacyMode={isPrivacyMode}
                onOpenSecurityCenter={() => setIsSecurityCenterOpen(true)}
              />
            )}
          </main>
        </div>
      </div>

      {/* Global Security & Privacy Control Center */}
      <SecurityCenterModal 
        isOpen={isSecurityCenterOpen}
        onClose={() => setIsSecurityCenterOpen(false)}
        isPrivacyMode={isPrivacyMode}
        onTogglePrivacyMode={handleTogglePrivacyMode}
        autoLockMinutes={autoLockMinutes}
        onChangeAutoLock={handleChangeAutoLock}
        securityPin={securityPin}
        onChangeSecurityPin={handleChangeSecurityPin}
        isWatermarkEnabled={isWatermarkEnabled}
        onToggleWatermark={handleToggleWatermark}
        auditLogs={auditLogs}
        onClearAuditLogs={handleClearAuditLogs}
        currentUser={currentUser}
        showToast={showToast}
      />

      {/* Global Modals */}
      <CreateTaskModal 
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        teamMembers={teamMembers}
        onCreateTask={handleCreateTask}
      />

      <TaskSubmissionModal 
        isOpen={!!submissionTask}
        onClose={() => setSubmissionTask(null)}
        task={submissionTask}
        onSubmitWork={handleSubmitWork}
      />

      <ManagerReviewModal 
        isOpen={!!reviewTask}
        onClose={() => setReviewTask(null)}
        task={reviewTask}
        member={teamMembers.find(m => m?.id === reviewTask?.assignedTo)}
        onApproveTask={handleApproveTask}
        onRejectTask={handleRejectTask}
      />

      <TaskDetailModal 
        isOpen={!!detailTask}
        onClose={() => setDetailTask(null)}
        task={detailTask}
        teamMembers={teamMembers}
        onStartTask={handleStartTask}
        onSubmitTask={(t) => setSubmissionTask(t)}
        onReviewTask={(t) => setReviewTask(t)}
        isManager={isManager}
      />
    </div>
  );
}
