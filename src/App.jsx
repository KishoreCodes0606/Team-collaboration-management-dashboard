import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { onAuthChange, getCurrentRole, signOut as firebaseSignOut, changePassword as changeAccountPassword } from './services/authService';
import { subscribeTasks, createTask, updateTaskStatus, submitTask, reviewAndRate, deleteTask } from './services/taskService';
import { subscribeActivities } from './services/activityService';
import { subscribeNotifications, markNotificationRead } from './services/notificationService';
import { callSetPin, getSecurityConfig, updateSecurityPreference } from './services/securityService';
import { subscribeAuditLogs, writeAuditLog } from './services/auditService';
import {
  checkIn as attendanceCheckIn,
  checkOut as attendanceCheckOut,
  autoCheckOut,
  recordBreakMinutes,
  breakMinutesForLock,
  getTodaySession,
  excuseAbsence,
  removeExcuse,
  todayKey as attendanceTodayKey
} from './services/attendanceService';
import {
  subscribeTeamMembers,
  subscribeOwnMember,
  getMemberDoc,
  subscribePendingMembers,
  createMemberInvite,
  deleteMemberInvite,
  updateMemberRole,
  updateMemberStatus,
  updateMemberProfile,
  deleteMember,
  restoreMember,
  restoreMemberInvite,
  subscribeRemovedMembers,
  purgeMember,
  isRemovedExpired,
  REMOVED_TTL_DAYS,
  subscribeTeams,
  subscribeMyTeam,
  createTeam,
  updateTeam,
  deleteTeamWithMembers,
  restoreTeam,
  assignMemberTeam,
  ROLE_TO_SNAKE
} from './services/teamService';
import MembersDirectory from './components/admin/MembersDirectory';
import MemberInspector from './components/admin/MemberInspector';
import TeamsManager from './components/admin/TeamsManager';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProjectManagerDashboard from './components/ProjectManagerDashboard';
import SuperUserDashboard from './components/SuperUserDashboard';
import TeamMemberDashboard from './components/TeamMemberDashboard';
import TaskBoard from './components/TaskBoard';
import TaskList from './components/TaskList';
import TeamWorkspaceView from './components/TeamWorkspaceView';
// AnalyticsView pulls in recharts (~500 KB) — code-split it so the main bundle
// stays lean and the charts chunk only loads when Reports & Analytics opens.
const AnalyticsView = lazy(() => import('./components/AnalyticsView'));
import ActivityFeed from './components/ActivityFeed';
import NotificationsPanel from './components/NotificationsPanel';
import ProfileView from './components/ProfileView';
import LoginPage from './components/LoginPage';

import CreateTaskModal from './components/CreateTaskModal';
import TaskSubmissionModal from './components/TaskSubmissionModal';
import ManagerReviewModal from './components/ManagerReviewModal';
import TaskDetailModal from './components/TaskDetailModal';

// Security & Privacy Controls
import LockScreenModal from './components/LockScreenModal';
import SecurityCenterModal from './components/SecurityCenterModal';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
import WatermarkOverlay from './components/WatermarkOverlay';

import { INITIAL_TEAM } from './data/initialData';

export default function App() {
  // Application State — Firestore is the source of truth (Phase 5: no localStorage reads)
  const [teamMembers, setTeamMembers] = useState(INITIAL_TEAM);

  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [currentUserId, setCurrentUserId] = useState('user-pm');

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [impersonatorId, setImpersonatorId] = useState(null);
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [inspectorMemberId, setInspectorMemberId] = useState(null);

  // Admin console: pending member invites (super users only)
  const [pendingMembers, setPendingMembers] = useState([]);

  // Admin console: soft-deleted (removed) members awaiting restore or purge
  const [removedMembers, setRemovedMembers] = useState([]);

  // Attendance / punch-clock: the member's OPEN session for today, plus refs
  // for break timing (lock start) and the unload handler (needs fresh state).
  const [attendanceSession, setAttendanceSession] = useState(null);
  const lockStartRef = useRef(null);
  // WHY the session locked: 'manual' (member pressed Lock = deliberate break)
  // vs 'auto' (idle security timer — member may be working in other apps, so
  // that time is WORKING time, not a break).
  const lockKindRef = useRef(null);
  const attendanceSessionRef = useRef(null);
  useEffect(() => { attendanceSessionRef.current = attendanceSession; }, [attendanceSession]);

  // Team layer: the signed-in user's real member doc (role + teamId) and the
  // teams collection (names/managers). currentMember is kept LIVE via
  // subscribeOwnMember below, so a super-admin edit (reassign/promote/demote/
  // deactivate) while the user is signed in re-scopes every subscription.
  const [currentMember, setCurrentMember] = useState(null);
  // True once the live own-doc subscription has answered — lets the removed-
  // account guard distinguish "doc gone (purged)" from "own doc still loading".
  const [ownDocConfirmed, setOwnDocConfirmed] = useState(false);
  // The REAL signed-in auth uid (unlike currentUserId, which follows persona
  // switches during super-user impersonation).
  const [authUid, setAuthUid] = useState(null);
  const [teams, setTeams] = useState([]);

  const [isPrivacyMode, setIsPrivacyMode] = useState(true); // Default ACTIVE, overridden from Firestore

  const [isLocked, setIsLocked] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const [autoLockMinutes, setAutoLockMinutes] = useState(5); // overridden from Firestore

  const [isWatermarkEnabled, setIsWatermarkEnabled] = useState(false); // overridden from Firestore

  const [isSecurityCenterOpen, setIsSecurityCenterOpen] = useState(false);

  const [auditLogs, setAuditLogs] = useState([]);

  // Connection & sync indicators (Phase 5 hardening)
  const [syncState, setSyncState] = useState({ tasks: false, activities: false, notifications: false });
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  // Toast alert state (action = { label, onClick } for inline undo etc.)
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // Modal States
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [submissionTask, setSubmissionTask] = useState(null);
  const [reviewTask, setReviewTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);

  // Removed localStorage sync for tasks, activities, notifications, security prefs, audit logs

  // Live persona: the displayed user (the signed-in member, or the impersonated
  // member for super users). Falls back to the LAST KNOWN persona rather than
  // teamMembers[0], so a member removed/reassigned mid-session never has their
  // identity silently swap to another user's data.
  const personaRef = useRef(null);
  const persona = teamMembers.find(m => m.id === currentUserId);
  if (persona) personaRef.current = persona;
  const currentUser = persona || personaRef.current || teamMembers[0];
  // Subscriptions scope to the persona's team/role when impersonating, otherwise
  // to the LIVE own doc (currentMember) — so super-admin edits while signed in
  // re-scope immediately instead of freezing on the old team/role.
  const scopeUser = impersonatorId ? currentUser : currentMember;
  const isManager = currentUser.role === "Project Manager" || currentUser.role === "Team Leader";

  const showToast = (message, type = 'success', action = null, duration = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    // Actionable toasts (Undo etc.) get a much longer window so the user has
    // time to react — plain info/success toasts keep the snappy 4s default.
    const ms = duration ?? (action ? 10000 : 4000);
    setToast(action ? { message, type, action, duration: ms } : { message, type, duration: ms });
    toastTimerRef.current = setTimeout(() => setToast(null), ms);
  };

  // Ctrl/Cmd+Z triggers the toast's action (e.g. Undo) — but only when the
  // user isn't typing in a field, where the browser owns that shortcut.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey) || !e.key || e.key.toLowerCase() !== 'z') return;
      if (e.shiftKey || e.altKey) return; // leave Ctrl+Shift+Z (redo) alone
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (toast?.action) {
        e.preventDefault();
        toast.action.onClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toast]);

  // The role now lives in the teamMembers/{uid}.role doc, written by signUp at
  // registration time. A fresh signup can race the auth listener, so retry reading
  // the Firestore doc so the first signup isn't stuck labelled "Team Member".
  const getRoleWithRetry = async (maxAttempts = 15) => {
    for (let i = 0; i < maxAttempts; i++) {
      const role = await getCurrentRole();
      if (role) return role;
      await new Promise(r => setTimeout(r, 700));
    }
    return null;
  };

  // Client-side audit write (no Cloud Functions on the free Spark plan);
  // writeAuditLog is best-effort and never blocks UX.
  const logServerAuditEvent = (eventType, detail) => {
    writeAuditLog(eventType, detail);
  };

  useEffect(() => {
    const unsubscribe = onAuthChange(async (user) => {
      if (user) {
        const role = await getRoleWithRetry();
        // Fetch the user's REAL member doc — the team layer needs their teamId
        // (and role) before any scoped subscription can start.
        const memberDoc = await getMemberDoc(user.uid).catch(() => null);
        setCurrentMember(memberDoc);
        setCurrentUserId(user.uid);
        setAuthUid(user.uid);
        // Register the member BEFORE flipping isLoggedIn so currentUser resolves to the
        // signed-in user on the very first render (avoids subscribing with a stale fallback
        // uid and a transient permission-denied listener). No await between these — they batch.
        setTeamMembers(prev => {
          if (!prev.find(m => m.id === user.uid)) {
            return [...prev, {
              id: user.uid,
              name: memberDoc?.name || user.displayName || (user.email ? user.email.split('@')[0] : 'user'),
              email: user.email || '',
              role: role === 'super_user' ? 'Super User' : role === 'project_manager' ? 'Team Leader' : 'Team Member',
              photo: memberDoc?.photo || '/profile-pic.png',
              badges: [],
              status: 'active',
              team: memberDoc?.team || '',
              teamId: memberDoc?.teamId || ''
            }];
          }
          return prev;
        });
        setIsLoggedIn(true);
        setIsLocked(false);
        setCurrentTab('dashboard');

        // Load security preferences from Firestore
        try {
          const config = await getSecurityConfig(user.uid);
          if (config) {
            if (config.isPrivacyModeDefault !== undefined) setIsPrivacyMode(config.isPrivacyModeDefault);
            if (config.isWatermarkEnabled !== undefined) setIsWatermarkEnabled(config.isWatermarkEnabled);
            if (config.autoLockMinutes !== undefined) setAutoLockMinutes(config.autoLockMinutes);
          }
        } catch (e) {
          console.warn('Could not load security config:', e.message);
        }

        setImpersonatorId(null);
        showToast(`Welcome back!`);

        // Server-side audit: login event
        logServerAuditEvent('login', `User signed in`);
      } else {
        setIsLoggedIn(false);
        setCurrentUserId(null);
        setCurrentMember(null);
        setAuthUid(null);
        personaRef.current = null;
      }
    });
    return () => unsubscribe();
  }, []);

  // LIVE own-doc subscription: keeps currentMember (role/teamId/status/name) in
  // sync with Firestore while signed in. Without it, a super-admin edit landed
  // only on re-login, leaving every team-scoped subscription frozen on the old
  // team/role (and demoted/reassigned users got permission-denied + stale pages).
  useEffect(() => {
    if (!isLoggedIn || !authUid) {
      setOwnDocConfirmed(false);
      return;
    }
    const unsub = subscribeOwnMember(authUid, (m) => {
      setOwnDocConfirmed(true);
      setCurrentMember(m);
    });
    return () => unsub();
  }, [isLoggedIn, authUid]);

  // Auto-exit impersonation when the impersonated member is removed or purged:
  // their doc leaves the team-scoped list, so the stale persona would otherwise
  // freeze every subscription on a ghost member's team.
  useEffect(() => {
    if (!impersonatorId || !currentUserId) return;
    const stillExists = teamMembers.some(m => m.id === currentUserId);
    if (!stillExists) {
      setImpersonatorId(null);
      setCurrentUserId(impersonatorId);
      showToast('Impersonation ended — that member was removed', 'info');
    }
  }, [impersonatorId, currentUserId, teamMembers]);

  // Live member list from Firestore, TEAM-SCOPED: super user sees everyone,
  // managers/members only their own team (rules enforce the same constraint, so
  // the query must match or the listener is denied). Scoped to the LIVE persona
  // (impersonation) or the live own doc, so changes reflect immediately.
  useEffect(() => {
    if (!isLoggedIn || !scopeUser) return;
    const unsub = subscribeTeamMembers(
      { role: ROLE_TO_SNAKE[scopeUser.role] || 'team_member', teamId: scopeUser.teamId },
      setTeamMembers
    );
    return () => unsub();
  }, [isLoggedIn, scopeUser?.id, scopeUser?.role, scopeUser?.teamId]);

  // Team layer: super user gets the full teams collection; everyone else gets
  // their own team's doc (rules deny reading other teams).
  useEffect(() => {
    if (!isLoggedIn || !scopeUser) return;
    const isSuper = scopeUser.role === 'Super User';
    const unsub = isSuper
      ? subscribeTeams(setTeams)
      : subscribeMyTeam(scopeUser.teamId, (list) => setTeams(list));
    return () => unsub();
  }, [isLoggedIn, scopeUser?.role, scopeUser?.teamId]);

  // Admin console: live pending-invites feed (super users only)
  useEffect(() => {
    if (!isLoggedIn || currentUser?.role !== 'Super User') return;
    const unsub = subscribePendingMembers(setPendingMembers);
    return () => unsub();
  }, [isLoggedIn, currentUser?.role]);

  // Admin console: soft-deleted (removed) members, so they can be restored or
  // permanently purged (super users only — rules deny the collection otherwise).
  useEffect(() => {
    if (!isLoggedIn || currentUser?.role !== 'Super User') return;
    const unsub = subscribeRemovedMembers(setRemovedMembers);
    return () => unsub();
  }, [isLoggedIn, currentUser?.role]);

  // 30-day retention sweep: with no Cloud Functions on Spark there is no cron,
  // so whenever a super user session first sees the removed list we purge
  // anything already past the TTL (once per session — anything expiring later
  // is handled by the manual "Purge older than 30 days" button). Runs on real
  // usage instead of a timer (documented tradeoff).
  const retentionSweptRef = useRef(false);
  useEffect(() => {
    retentionSweptRef.current = false;
    return () => { retentionSweptRef.current = false; };
  }, [isLoggedIn, currentUser?.role]);
  useEffect(() => {
    if (!isLoggedIn || currentUser?.role !== 'Super User' || !removedMembers.length || retentionSweptRef.current) return;
    const expired = removedMembers.filter(m => isRemovedExpired(m));
    if (!expired.length) return;
    retentionSweptRef.current = true;
    handlePurgeExpiredRemoved(expired, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, currentUser?.role, removedMembers.length]);

  useEffect(() => {
    if (!isLoggedIn || !currentUser) return;

    const roleSnake = ROLE_TO_SNAKE[scopeUser.role] || 'team_member';
    // Scope to the persona's team (impersonation) or the live own team; the
    // currentUser.teamId fallback covers the brief reassignment flash before the
    // team-scoped member list re-lands with the new team.
    const teamId = scopeUser?.teamId || currentUser.teamId || '';

    const unsubTasks = subscribeTasks({ role: roleSnake, uid: currentUser.id, teamId }, (data) => {
      setTasks(data);
      setSyncState(s => ({ ...s, tasks: true }));
    });
    const unsubActivities = subscribeActivities({ role: roleSnake, teamId }, (data) => {
      setActivities(data);
      setSyncState(s => ({ ...s, activities: true }));
    });
    const unsubNotifications = subscribeNotifications(currentUser.id, (data) => {
      setNotifications(data);
      setSyncState(s => ({ ...s, notifications: true }));
    });

    // Super Users get a live audit log subscription
    let unsubAudit = null;
    if (currentUser.role === 'Super User') {
      unsubAudit = subscribeAuditLogs(setAuditLogs);
    }

    return () => {
      unsubTasks();
      unsubActivities();
      unsubNotifications();
      if (unsubAudit) unsubAudit();
    };
  }, [isLoggedIn, currentUser?.id, scopeUser?.role, scopeUser?.teamId]);

  const handleLogout = async () => {
    // Close an open attendance session before signing out (reliable path —
    // we're still authenticated here, unlike the tab-close fallback). Always
    // attempt with today's key: attendanceCheckOut is idempotent (no-ops when
    // there's no open doc), so a missing/stale in-memory session ref can never
    // leave the day's session open and "appear active" on the next login.
    if (currentUser?.id) {
      await attendanceCheckOut(currentUser.id, attendanceTodayKey()).catch(() => {});
    }
    await logServerAuditEvent('logout', `User signed out`);
    await firebaseSignOut();
    setIsLoggedIn(false);
    setIsLocked(false);
    setAttendanceSession(null);
    showToast('Logged out successfully', 'info');
  };

  const handleSwitchUser = (userId) => {
    if (currentUser.role === 'Super User' && userId !== currentUser.id) {
      setImpersonatorId(currentUserId);
    } else if (userId === currentUser.id) {
      setImpersonatorId(null);
    }
    setCurrentUserId(userId);
    setSelectedMemberId(null);
    const user = teamMembers.find(m => m.id === userId);
    showToast(`Switched persona to ${user?.name} (${user?.role})`, 'info');
  };

  // =========================================================================
  // Admin console handlers (super users only — rules enforce at the DB level)
  // =========================================================================
  const handleAddMember = async ({ name, email, password, role, team, teamId, photo }) => {
    // The modal passes snake_case roles already; accept display names too.
    const snake = ['super_user', 'project_manager', 'team_member'].includes(role)
      ? role
      : ROLE_TO_SNAKE[role] || 'team_member';
    const display = { super_user: 'Super User', project_manager: 'Team Leader', team_member: 'Team Member' }[snake];
    const existing = teamMembers.find(m => m.email.toLowerCase() === email);
    // Re-hiring a previously REMOVED member: their Auth account still exists, so
    // a fresh invite could never be activated (signUp would hit
    // email-already-exists). Restore the soft-deleted doc with the admin's new
    // choices instead of writing a dead pendingMembers record.
    const removed = removedMembers.find(m => m.email.toLowerCase() === String(email).toLowerCase());
    if (removed) {
      await restoreMember({ ...removed, team, teamId, role: display });
      await updateMemberProfile(removed.id, { name, team, teamId, photo });
      writeAuditLog('role_change', `Restored ${name} (${email}) as ${display}`);
      showToast(`Member ${name} restored with updated details`);
    } else if (existing) {
      // Account already exists → update the member record directly.
      await updateMemberProfile(existing.id, { name, team, teamId, photo });
      if (existing.role !== display) {
        // Lone-super-user guard: re-adding your own email with a lower role is
        // self-demotion — the rules deny it too, but fail cleanly here.
        if (existing.id === authUid) {
          showToast('You cannot change your own role', 'warning');
        } else {
          await updateMemberRole(existing.id, snake);
          writeAuditLog('role_change', `Changed role of ${name} to ${display}`);
        }
      }
      showToast(`Member ${name} updated`);
    } else {
      // Brand-new email → invite flow (Spark has no server-side account minting).
      await createMemberInvite({ name, email, role: snake, team, teamId, photo });
      writeAuditLog('role_change', `Invited ${name} (${email}) as ${display}`);
      showToast(`Invite sent to ${email} — they activate with the passcode you set`);
    }
  };

  // Update a member's profile photo (base64 data URL, Spark-safe). Members
  // update their own; the super user can change anyone's.
  const handleUpdatePhoto = async (memberId, photo) => {
    const member = teamMembers.find(m => m.id === memberId);
    try {
      await updateMemberProfile(memberId, { photo });
      writeAuditLog('role_change', `${member?.name || memberId} updated their profile photo`);
      showToast(`${member?.name || 'Profile'} photo updated`);
    } catch (e) {
      showToast(`Could not update photo: ${e?.message || 'unknown error'}`, 'warning');
    }
  };

  const handleUpdateMemberRole = async (memberId, displayRole) => {
    // A super user can never demote THEMSELVES: with only one super user, nobody
    // would remain to promote the account back (role writes are super-user-only,
    // enforced in the rules too). The UI disables the control, this is the belt.
    if (memberId === authUid) {
      showToast('You cannot change your own role', 'warning');
      return;
    }
    const member = teamMembers.find(m => m.id === memberId);
    const snake = ROLE_TO_SNAKE[displayRole] || 'team_member';
    await updateMemberRole(memberId, snake);
    writeAuditLog('role_change', `Changed role of ${member?.name || memberId} to ${displayRole}`);
    showToast(`Role updated to ${displayRole}`);
  };

  const handleToggleMemberStatus = async (memberId) => {
    if (memberId === authUid) {
      showToast('You cannot deactivate your own account', 'warning');
      return;
    }
    const member = teamMembers.find(m => m.id === memberId);
    const next = member?.status === 'inactive' ? 'active' : 'inactive';
    await updateMemberStatus(memberId, next);
    writeAuditLog('role_change', `${member?.name || memberId} ${next === 'inactive' ? 'deactivated' : 'activated'}`);
    showToast(`${member?.name || 'Member'} ${next === 'inactive' ? 'deactivated' : 'activated'}`, 'info');
  };

  const handleDeleteMember = async (memberId) => {
    const member = teamMembers.find(m => m.id === memberId);
    // A super user must never remove their OWN account — the doc leaving the
    // directory would orphan the active session (the old fallback would then
    // display another member's data as if it were theirs).
    if (memberId === authUid) {
      showToast('You cannot remove your own account', 'warning');
      return;
    }
    // Snapshot for the Undo toast — restoreMember flips the soft-deleted doc
    // back to this exact pre-removal state.
    const snapshot = member;
    // Stash the pre-removal team on the doc so a restore from the Removed
    // Members section (whose snapshot has team cleared) can bring it back.
    await deleteMember(memberId, { previousTeamId: member?.teamId, previousTeam: member?.team });
    writeAuditLog('role_change', `Removed member ${member?.name || memberId}`);
    showToast(`Member ${member?.name || ''} removed`, 'warning', {
      label: 'Undo',
      onClick: () => handleRestoreMember(snapshot)
    });
    if (inspectorMemberId === memberId) setInspectorMemberId(null);
  };

  const handleRestoreMember = async (snapshot) => {
    if (!snapshot?.id) {
      showToast('Cannot restore — member snapshot is missing', 'warning');
      return;
    }
    await restoreMember(snapshot);
    writeAuditLog('role_change', `Restored member ${snapshot.name || snapshot.id}`);
    showToast(`Member ${snapshot.name || ''} restored`, 'success');
  };

  const handleDeleteInvite = async (email) => {
    const invite = pendingMembers.find(p => p.email.toLowerCase() === String(email).toLowerCase())
      || { email };
    await deleteMemberInvite(email);
    writeAuditLog('role_change', `Revoked invite for ${email}`);
    showToast(`Invite to ${email} revoked`, 'warning', {
      label: 'Undo',
      onClick: () => handleRestoreInvite(invite)
    });
  };

  const handleRestoreInvite = async (snapshot) => {
    if (!snapshot?.email && !snapshot?.id) {
      showToast('Cannot restore — invite snapshot is missing', 'warning');
      return;
    }
    await restoreMemberInvite(snapshot);
    writeAuditLog('role_change', `Restored invite for ${snapshot.email || snapshot.id}`);
    showToast(`Invite to ${snapshot.email || snapshot.id} restored`, 'success');
  };

  // Permanent purge (on demand, from the Removed Members section). The
  // confirmation happens in the UI — this is the irreversible step.
  const handlePurgeMember = async (member) => {
    if (member?.id === authUid) {
      showToast('You cannot purge your own account', 'warning');
      return;
    }
    await purgeMember(member.id);
    writeAuditLog('role_change', `Permanently purged member ${member?.name || member?.id}`);
    showToast(`Member ${member?.name || ''} permanently removed`, 'warning');
    if (inspectorMemberId === member?.id) setInspectorMemberId(null);
  };

  // Bulk purge of removed members past the retention TTL. `silent` is used by
  // the automatic sweep (a summary toast instead of per-member toasts).
  const handlePurgeExpiredRemoved = async (list = removedMembers, { silent = false } = {}) => {
    const expired = list.filter(m => isRemovedExpired(m));
    if (!expired.length) return;
    await Promise.all(expired.map(m => purgeMember(m.id)));
    writeAuditLog('role_change', `Purged ${expired.length} removed member(s) older than ${REMOVED_TTL_DAYS} days (retention sweep)`);
    showToast(`Purged ${expired.length} removed member(s) older than ${REMOVED_TTL_DAYS} days`, silent ? 'info' : 'warning');
  };

  // ---------------------------------------------------------------------------
  // Team layer handlers (super users only — rules enforce at the DB level)
  // ---------------------------------------------------------------------------
  const handleCreateTeam = async ({ name, description, managerUid }) => {
    const manager = teamMembers.find(m => m.id === managerUid);
    await createTeam({
      name,
      description,
      managerUid: managerUid || null,
      managerName: manager?.name || ''
    });
    writeAuditLog('role_change', `Created team ${name}`);
    showToast(`Team ${name} created`);
  };

  const handleUpdateTeam = async (teamId, patch) => {
    if (patch.managerUid !== undefined) {
      const manager = teamMembers.find(m => m.id === patch.managerUid);
      patch = { ...patch, managerName: manager?.name || '' };
    }
    await updateTeam(teamId, patch);
    showToast('Team updated');
  };

  const handleDeleteTeam = async (teamId, reassignTo) => {
    const team = teams.find(t => t.id === teamId);
    const members = teamMembers.filter(m => m.teamId === teamId);
    // Snapshot for the Undo toast — restores the team doc + moves the members
    // back in one atomic batch (see handleUndoDeleteTeam).
    const snapshot = { team, memberIds: members.map(m => m.id) };
    // Atomic: move every member (or unassign) + delete the team in one batch,
    // so members are never left pointing at a deleted team.
    await deleteTeamWithMembers(teamId, snapshot.memberIds, reassignTo || null);
    const dest = reassignTo ? `moved ${members.length} member(s) to ${reassignTo.name}` : `unassigned ${members.length} member(s)`;
    writeAuditLog('role_change', `Deleted team ${team?.name || teamId} — ${dest}`);
    showToast(`Team ${team?.name || ''} deleted (${dest})`, 'warning', {
      label: 'Undo',
      onClick: () => handleUndoDeleteTeam(snapshot)
    });
  };

  const handleUndoDeleteTeam = async (snapshot) => {
    const { team, memberIds } = snapshot;
    await restoreTeam(team, memberIds);
    writeAuditLog('role_change', `Undid deletion of team ${team?.name || team?.id} — ${memberIds.length} member(s) moved back`);
    showToast(`Team ${team?.name || ''} restored`, 'success');
  };

  const handleAssignMemberTeam = async (memberId, teamId) => {
    const member = teamMembers.find(m => m.id === memberId);
    const team = teams.find(t => t.id === teamId);
    await assignMemberTeam(memberId, teamId, team?.name || '');
    writeAuditLog('role_change', `Moved ${member?.name || memberId} to team ${team?.name || teamId}`);
    showToast(`${member?.name || 'Member'} moved to ${team?.name || teamId}`, 'info');
  };

  const handleTogglePrivacyMode = async () => {
    const next = !isPrivacyMode;
    setIsPrivacyMode(next);
    showToast(next ? 'Privacy Shield Activated 🔒' : 'Privacy Shield Deactivated 🔓', next ? 'info' : 'warning');
    // Persist preference server-side (no await — fire and forget for UX speed)
    if (currentUser?.id) {
      updateSecurityPreference(currentUser.id, { isPrivacyModeDefault: next }).catch(console.warn);
    }
    logServerAuditEvent('privacy_mode_toggle', next ? 'Privacy Shield activated' : 'Privacy Shield deactivated');
  };

  const handleLockSession = () => {
    lockKindRef.current = 'manual'; // deliberate break
    setIsLocked(true);
    logServerAuditEvent('lock', 'Session locked manually by user.');
    showToast('Session Locked 🔒', 'warning');
  };

  // Explicit "I'm on a break" — a REAL break lock (as opposed to the idle
  // auto-lock, which is security only). Same accounting as a manual lock: the
  // elapsed minutes are recorded as break time and excluded from active hours.
  const handleStartBreak = () => {
    if (isLocked) return;
    if (currentUser?.role !== 'Team Member') return;
    const s = attendanceSessionRef.current;
    if (!s || s.checkOutAt || s.date !== attendanceTodayKey()) {
      showToast('Check in first to start a break', 'info');
      return;
    }
    lockKindRef.current = 'break'; // real break — recorded as lockedMinutes
    setIsLocked(true);
    logServerAuditEvent('break_start', 'Member started an explicit break (clock paused).');
    showToast('On a break — clock paused ☕', 'warning');
  };

  const handleUnlockSession = () => {
    setIsLocked(false);
    // lockKindRef is consumed by the break effect on the NEXT render (it reads
    // it to decide whether the just-ended lock was a manual break) — the effect
    // clears it itself. Do NOT clear it here or manual breaks never record.
    logServerAuditEvent('unlock', 'Session unlocked via PIN.');
    showToast('Session Unlocked! Welcome back 👋', 'success');
  };

  // --- Attendance / punch clock -------------------------------------------
  // Restore an open session on login/reload.
  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) return;
    let cancelled = false;
    getTodaySession(currentUser.id)
      .then((s) => { if (!cancelled) setAttendanceSession(s); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isLoggedIn, currentUser?.id]);

  const handleCheckIn = async () => {
    if (!currentUser?.id) return;
    // Attendance is team-member level only — leaders and super users observe,
    // they never punch the clock (rules enforce this too; this keeps the UI
    // honest even if the button were ever rendered for another role).
    if (currentUser.role !== 'Team Member') return;
    try {
      await attendanceCheckIn(currentUser.id, currentUser?.teamId || currentMember?.teamId || '');
      const s = await getTodaySession(currentUser.id);
      setAttendanceSession(s);
      writeAuditLog('task_action', `Checked in at ${new Date().toLocaleTimeString()}`);
      showToast('Checked in — day started', 'success');
    } catch (e) {
      showToast(`Check-in failed: ${e?.message || 'unknown error'}`, 'warning');
    }
  };

  const handleCheckOut = async () => {
    if (!currentUser?.id || !attendanceSession) return;
    try {
      const done = await attendanceCheckOut(currentUser.id, attendanceSession.date);
      setAttendanceSession(null);
      writeAuditLog('task_action', `Checked out — ${done?.activeMinutes ?? 0} active minutes`);
      showToast(`Checked out — ${Math.round((done?.activeMinutes || 0) / 60)}h active today`, 'info');
    } catch (e) {
      showToast(`Check-out failed: ${e?.message || 'unknown error'}`, 'warning');
    }
  };

  // Leader/super: mark a member's missed day as excused (rules limit this to
  // the actor's own team for managers, any team for the super user).
  const handleExcuseAbsence = async (member, date) => {
    if (!member?.id) return;
    try {
      await excuseAbsence(member.id, member.teamId || '', date);
      writeAuditLog('task_action', `Marked ${member.name}'s ${date} absence as excused`);
      showToast(`${member.name.split(' ')[0]} — ${date} marked excused`, 'success');
    } catch (e) {
      showToast(`Couldn't mark excused: ${e?.message || 'unknown error'}`, 'warning');
    }
  };

  const handleRemoveExcuse = async (member, date) => {
    if (!member?.id) return;
    try {
      await removeExcuse(member.id, date);
      writeAuditLog('task_action', `Removed excused absence for ${member.name} on ${date}`);
      showToast(`Excuse removed for ${member.name.split(' ')[0]} (${date})`, 'info');
    } catch (e) {
      showToast(`Couldn't remove excuse: ${e?.message || 'unknown error'}`, 'warning');
    }
  };

  // Breaks = MANUALLY locked time only (decision 1b + auto-lock fix): record
  // the elapsed locked minutes to Firestore when the session is unlocked again,
  // so a crash never loses them. AUTO-locks (idle security timer) are NOT
  // breaks — the member may be working in other apps/tabs while the page sits
  // idle, so those minutes count as working time instead of being subtracted.
  useEffect(() => {
    if (!isLocked) {
      const session = attendanceSessionRef.current;
      if (lockStartRef.current && session && session.date === attendanceTodayKey() && !session.checkOutAt) {
        const mins = breakMinutesForLock(lockKindRef.current, lockStartRef.current);
        if (mins > 0) {
          recordBreakMinutes(currentUser?.id, session.date, mins).catch(() => {});
          setAttendanceSession((prev) => (prev ? { ...prev, lockedMinutes: (prev.lockedMinutes || 0) + mins } : prev));
        }
      }
      lockStartRef.current = null;
      lockKindRef.current = null;
      return;
    }
    lockStartRef.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLocked]);

  // Auto check-out (decision 2c, best-effort): tab hidden or closing with an
  // open session → fire-and-forget check-out. Not reliable on mobile, but the
  // safety net is free.
  useEffect(() => {
    if (!currentUser?.id) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        const s = attendanceSessionRef.current;
        if (s && !s.checkOutAt) autoCheckOut(currentUser.id, s.date);
      }
    };
    const onUnload = () => {
      const s = attendanceSessionRef.current;
      if (s && !s.checkOutAt) autoCheckOut(currentUser.id, s.date);
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [currentUser?.id]);

  const handleToggleWatermark = async () => {
    const next = !isWatermarkEnabled;
    setIsWatermarkEnabled(next);
    if (currentUser?.id) {
      updateSecurityPreference(currentUser.id, { isWatermarkEnabled: next }).catch(console.warn);
    }
    logServerAuditEvent('watermark_toggle', next ? 'Watermark enabled' : 'Watermark disabled');
  };

  const handleChangeAutoLock = (mins) => {
    setAutoLockMinutes(mins);
    if (currentUser?.id) {
      updateSecurityPreference(currentUser.id, { autoLockMinutes: mins }).catch(console.warn);
    }
  };

  const handleChangeSecurityPin = async (newPin) => {
    try {
      await callSetPin(newPin);
      showToast('Security PIN updated successfully', 'success');
    } catch (e) {
      showToast(`Failed to set PIN: ${e.message}`, 'warning');
    }
  };

  const handleClearAuditLogs = () => {
    // Audit logs are append-only; rules block client deletes
    showToast('Audit logs are append-only and cannot be cleared from the client.', 'info');
  };

  // Online/offline detection for the sync indicator (Firestore queues writes offline automatically)
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Inactivity Auto-Lock Timer (SECURITY ONLY — never counts as a break; see
  // the break effect: breakMinutesForLock returns 0 for 'auto').
  useEffect(() => {
    if (!isLoggedIn || isLocked || autoLockMinutes === 0) return;

    let timeoutId;
    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        lockKindRef.current = 'auto'; // security lock, NOT a break
        setIsLocked(true);
        logServerAuditEvent('lock', `Session locked automatically after ${autoLockMinutes} mins of inactivity.`);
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
      // '?' opens the keyboard shortcuts help — but not while typing in a field.
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = document.activeElement;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
        e.preventDefault();
        setShowShortcuts((v) => !v);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isLoggedIn, isLocked]);

  // Task Handlers
  const handleCreateTask = async (newTaskData) => {
    try {
      // The task belongs to the assignee's team (managers can only assign their
      // own team — the assignee list is already team-scoped for them).
      const assignee = teamMembers.find(m => m.id === newTaskData.assignedTo);
      await createTask({
        ...newTaskData,
        assignedBy: currentUser.id,
        teamId: assignee?.teamId || currentUser?.teamId || currentMember?.teamId || ''
      });
      showToast(`Task created successfully`);
    } catch (e) {
      showToast(`Failed to create task: ${e.message}`, 'warning');
    }
  };

  const handleStartTask = async (taskId) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: "In Progress" } : t));
    try {
      await updateTaskStatus(taskId, "in_progress");
      showToast(`Task ${taskId} moved to In Progress!`);
    } catch (e) {
      showToast(`Error: ${e.message}`, 'warning');
    }
  };

  const handleSubmitWork = async ({ taskId, notes, blockers, files }) => {
    setTasks(tasks.map(t => t.id === taskId ? { 
      ...t, 
      status: "Under Review", 
      submission: { content: notes, attachments: files }
    } : t));
    try {
      await submitTask(taskId, notes, blockers, files);
      showToast(`Task ${taskId} submitted for manager review!`);
    } catch (e) {
      showToast(`Error: ${e.message}`, 'warning');
    }
  };

  const handleNeedHelp = (task) => {
    setSubmissionTask(task);
  };

  const handleApproveTask = async ({ taskId, rating, badgeAwarded, managerFeedback }) => {
    setTasks(tasks.map(t => t.id === taskId ? {
      ...t,
      status: "Completed",
      review: { stars: rating, comment: managerFeedback }
    } : t));
    try {
      await reviewAndRate(taskId, rating, managerFeedback);
      showToast(`Task ${taskId} Approved & Awarded ${rating} Stars! ⭐`);
    } catch (e) {
      showToast(`Error: ${e.message}`, 'warning');
    }
  };

  const handleRejectTask = async ({ taskId, managerFeedback }) => {
    setTasks(tasks.map(t => t.id === taskId ? {
      ...t,
      status: "In Progress"
    } : t));
    try {
      await updateTaskStatus(taskId, "in_progress"); // simplified for now
      showToast(`Task ${taskId} returned to In Progress.`, 'warning');
    } catch (e) {
      showToast(`Error: ${e.message}`, 'warning');
    }
  };

  const handleUpdateStatus = async (taskId, newStatus) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    try {
      let backendStatus = newStatus;
      if (newStatus === "In Progress") backendStatus = "in_progress";
      if (newStatus === "Under Review") backendStatus = "under_review";
      if (newStatus === "Completed") backendStatus = "completed";
      if (newStatus === "Not Started") backendStatus = "not_started";
      
      await updateTaskStatus(taskId, backendStatus);
      showToast(`Task ${taskId} updated to ${newStatus}`);
    } catch (e) {
      showToast(`Error: ${e.message}`, 'warning');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await deleteTask(taskId);
      showToast(`Task ${taskId} deleted`);
    } catch (e) {
      showToast(`Failed to delete task: ${e.message}`, 'warning');
    }
  };

  // Memoized derivations: recomputed only when their inputs change, so a toast,
  // audit tick or attendance update doesn't rebuild these arrays (and re-render
  // every dashboard child) on every App state change.
  const filteredTasks = useMemo(() => tasks.filter(t => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return t.title.toLowerCase().includes(query) ||
           t.module.toLowerCase().includes(query) ||
           t.id.toLowerCase().includes(query) ||
           t.description.toLowerCase().includes(query);
  }), [tasks, searchQuery]);

  const userTasks = useMemo(() => filteredTasks.filter(t => t.assignedTo === currentUser.id), [filteredTasks, currentUser.id]);
  const pendingReviewsCount = useMemo(() => tasks.filter(t => t.status === "Under Review").length, [tasks]);
  const unreadNotificationsCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  // Render Login Page FIRST if not logged in (restored role-selector UI, real auth).
  // The persona picker uses the STATIC INITIAL_TEAM — pre-login the rules deny
  // Firestore reads, and teamMembers holds the previous session's team-scoped
  // list, which must never leak across sessions.
  if (!isLoggedIn) {
    return (
      <>
        <LoginPage allUsers={INITIAL_TEAM} />
        {/* Keyboard shortcuts help (press ?) — also available pre-login */}
        <KeyboardShortcutsModal
          isOpen={showShortcuts}
          onClose={() => setShowShortcuts(false)}
        />
      </>
    );
  }

  // Removed/deactivated-account guard: an admin may soft-delete (status
  // 'deleted'), deactivate (status 'inactive'), or purge (doc gone) the
  // signed-in account mid-session. The live own-doc subscription surfaces all
  // three — show a clean notice instead of silently falling back to another
  // member's data. ownDocConfirmed distinguishes "doc truly gone" from "own doc
  // still loading" so a normal login never flashes this screen.
  const accountBlocked = currentMember &&
    (currentMember.status === 'deleted' || currentMember.status === 'inactive');
  if (accountBlocked || (ownDocConfirmed && !currentMember)) {
    const isDeactivated = currentMember?.status === 'inactive';
    return (
      <div className="min-h-screen bg-[#080c14] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900/80 border border-rose-500/30 rounded-3xl p-8 text-center space-y-4">
          <div className="text-4xl">🚫</div>
          <h1 className="text-xl font-extrabold text-white">{isDeactivated ? 'Account deactivated' : 'Account removed'}</h1>
          <p className="text-sm text-slate-400">
            {isDeactivated
              ? 'An administrator deactivated your account, so you no longer have access to the workspace.'
              : 'An administrator removed your account, so you no longer have access to the workspace.'}
          </p>
          <button
            onClick={handleLogout}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all"
          >
            Sign out
          </button>
        </div>
      </div>
    );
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
        lockReason={lockKindRef.current}
      />

      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-xl text-xs font-bold flex items-center space-x-2 animate-in slide-in-from-top-2 duration-200 ${
          toast.type === 'warning' ? "bg-amber-950/90 border-amber-500/50 text-amber-300" :
          toast.type === 'info' ? "bg-purple-950/90 border-purple-500/50 text-purple-300" :
          "bg-emerald-950/90 border-emerald-500/50 text-emerald-300"
        }`}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              onClick={toast.action.onClick}
              className="ml-3 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-current font-bold"
            >
              {toast.action.label}
              <span className="opacity-60 font-normal ml-1.5">Ctrl+Z</span>
            </button>
          )}
        </div>
      )}

      {/* Connection / sync status indicators (Phase 5 hardening) */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded-xl bg-amber-950/90 border border-amber-500/50 text-amber-300 text-[10px] font-bold font-mono shadow-2xl flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          <span>Offline — changes will sync automatically when reconnected</span>
        </div>
      )}
      {isOnline && !(syncState.tasks && syncState.activities && syncState.notifications) && (
        <div className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold font-mono shadow-2xl flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>Syncing data…</span>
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
              currentUser.role === 'Super User' ? (
                <SuperUserDashboard 
                  currentUser={currentUser}
                  teamMembers={teamMembers}
                  tasks={filteredTasks}
                  pendingMembers={pendingMembers}
                  auditLogs={auditLogs}
                  isPrivacyMode={isPrivacyMode}
                  onTogglePrivacyMode={handleTogglePrivacyMode}
                  onOpenSecurityCenter={() => setIsSecurityCenterOpen(true)}
                  onManageMembers={() => setCurrentTab('admin-members')}
                  onAddMember={() => setCurrentTab('admin-members')}
                  onOpenSubmissions={() => setCurrentTab('submissions')}
                  onInspectMember={(memberId) => {
                    setInspectorMemberId(memberId);
                    setCurrentTab('admin-inspector');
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
                  attendanceSession={attendanceSession}
                  onCheckIn={handleCheckIn}
                  onCheckOut={handleCheckOut}
                  onStartBreak={handleStartBreak}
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
                onDeleteTask={handleDeleteTask}
                isManager={isManager}
              />
            )}

            {currentTab === 'admin-members' && (
              <MembersDirectory
                teamMembers={teamMembers}
                tasks={filteredTasks}
                pendingMembers={pendingMembers}
                removedMembers={removedMembers}
                teams={teams}
                currentUserId={authUid}
                onInspectMember={(memberId) => {
                  setInspectorMemberId(memberId);
                  setCurrentTab('admin-inspector');
                }}
                onAddMember={handleAddMember}
                onUpdateRole={handleUpdateMemberRole}
                onToggleStatus={handleToggleMemberStatus}
                onDeleteMember={handleDeleteMember}
                onRestoreMember={handleRestoreMember}
                onDeleteInvite={handleDeleteInvite}
                onPurgeMember={handlePurgeMember}
                onPurgeExpiredRemoved={handlePurgeExpiredRemoved}
                onAssignTeam={handleAssignMemberTeam}
                showToast={showToast}
              />
            )}

            {currentTab === 'admin-teams' && (
              <TeamsManager
                teams={teams}
                teamMembers={teamMembers}
                onCreateTeam={handleCreateTeam}
                onUpdateTeam={handleUpdateTeam}
                onDeleteTeam={handleDeleteTeam}
                onAssignMemberTeam={handleAssignMemberTeam}
                onInspectMember={(memberId) => {
                  setInspectorMemberId(memberId);
                  setCurrentTab('admin-inspector');
                }}
                showToast={showToast}
              />
            )}

            {currentTab === 'admin-inspector' && (
              <MemberInspector
                member={teamMembers.find(m => m.id === inspectorMemberId)}
                currentUserId={authUid}
                tasks={tasks}
                activities={activities}
                auditLogs={auditLogs}
                getSecurityConfig={getSecurityConfig}
                onBack={() => setCurrentTab('admin-members')}
                onUpdateRole={handleUpdateMemberRole}
                onToggleStatus={handleToggleMemberStatus}
                onDeleteMember={handleDeleteMember}
                onUpdatePhoto={(photo) => handleUpdatePhoto(inspectorMemberId, photo)}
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
              <Suspense fallback={
                <div className="flex items-center justify-center py-24">
                  <div className="flex items-center space-x-3 text-slate-400">
                    <span className="w-4 h-4 rounded-full border-2 border-cyan-500/30 border-t-cyan-400 animate-spin" />
                    <span className="text-xs font-medium">Loading analytics…</span>
                  </div>
                </div>
              }>
                <AnalyticsView
                  tasks={filteredTasks}
                  teamMembers={teamMembers}
                  currentUser={currentUser}
                  teams={teams}
                  attendanceSession={attendanceSession}
                  onCheckIn={handleCheckIn}
                  onCheckOut={handleCheckOut}
                  onStartBreak={handleStartBreak}
                  onExcuseAbsence={handleExcuseAbsence}
                  onRemoveExcuse={handleRemoveExcuse}
                />
              </Suspense>
            )}

            {currentTab === 'activity' && (
              <ActivityFeed activities={activities} />
            )}

            {currentTab === 'notifications' && (
              <NotificationsPanel 
                notifications={notifications}
                onMarkAllRead={() => {
                  notifications.forEach(n => {
                    if (!n.read) markNotificationRead(currentUser.id, n.id);
                  });
                  setNotifications(notifications.map(n => ({ ...n, read: true })));
                }}
                onClearNotification={async (id) => {
                  await markNotificationRead(currentUser.id, id); // Not a true delete for now, just mark read
                  setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
                }}
              />
            )}

            {currentTab === 'profile' && (
              <ProfileView
                currentUser={currentUser}
                userTasks={userTasks}
                onUpdatePhoto={(photo) => handleUpdatePhoto(currentUser.id, photo)}
              />
            )}

          </main>
        </div>
      </div>

      <SecurityCenterModal 
        isOpen={isSecurityCenterOpen}
        onClose={() => setIsSecurityCenterOpen(false)}
        isPrivacyMode={isPrivacyMode}
        onTogglePrivacyMode={handleTogglePrivacyMode}
        autoLockMinutes={autoLockMinutes}
        onChangeAutoLock={handleChangeAutoLock}
        onChangeSecurityPin={handleChangeSecurityPin}
        onChangePassword={changeAccountPassword}
        isWatermarkEnabled={isWatermarkEnabled}
        onToggleWatermark={handleToggleWatermark}
        auditLogs={auditLogs}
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

      {/* Keyboard shortcuts help (press ?) */}
      <KeyboardShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  );
}
