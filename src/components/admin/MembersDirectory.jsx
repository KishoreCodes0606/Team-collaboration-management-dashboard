import React, { useState, useMemo, useEffect } from 'react';
import {
  Users, UserPlus, Search, Star, Trash2, ExternalLink, X, Mail,
  KeyRound, UserX, Crown, Briefcase, HardHat, Filter, Undo2,
  AlertTriangle, CalendarX, Camera, Loader2, CheckCircle, AlertCircle
} from 'lucide-react';
import ImageCropModal from '../ImageCropModal';
import { fileToPreviewDataUrl } from '../../utils/imageUtils';
import { isRemovedExpired } from '../../services/teamService';
import SectionHeader from '../ui/SectionHeader';
import emailjs from '@emailjs/browser';

const ROLE_OPTIONS = [
  { value: 'super_user', label: 'Super User', icon: Crown },
  { value: 'project_manager', label: 'Team Leader', icon: Briefcase },
  { value: 'team_member', label: 'Team Member', icon: HardHat }
];

const ROLE_LABEL = { super_user: 'Super User', project_manager: 'Team Leader', team_member: 'Team Member' };

const statusStyle = (status) =>
  status === 'active'
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
    : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

export default function MembersDirectory({
  teamMembers,
  tasks,
  pendingMembers,
  removedMembers,
  teams,
  currentUserId,
  onInspectMember,
  onAddMember,
  onUpdateRole,
  onToggleStatus,
  onDeleteMember,
  onRestoreMember,
  onDeleteInvite,
  onPurgeMember,
  onPurgeExpiredRemoved,
  onAssignTeam,
  showToast
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  // Purge confirmation: a removed member object, or { purgeAllExpired: true }.
  const [purgeTarget, setPurgeTarget] = useState(null);

  const fmtRemovedDate = (ts) =>
    ts && ts.toDate
      ? ts.toDate().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
      : '—';

  const expiredCount = removedMembers.filter(m => isRemovedExpired(m)).length;

  const stats = useMemo(() => {
    const count = (role) => teamMembers.filter(m => m.role === role).length;
    return {
      total: teamMembers.length,
      superUsers: count('Super User'),
      managers: count('Team Leader') + count('Project Manager'),
      members: teamMembers.length - count('Super User') - count('Team Leader') - count('Project Manager'),
      pending: pendingMembers.length
    };
  }, [teamMembers, pendingMembers]);

  const filtered = teamMembers.filter(m => {
    const q = search.toLowerCase();
    const matchQ = !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || (m.team || '').toLowerCase().includes(q);
    const matchRole = roleFilter === 'all' || m.role === roleFilter;
    return matchQ && matchRole;
  });

  const memberTaskStats = (id) => {
    const list = tasks.filter(t => t.assignedTo === id);
    const completed = list.filter(t => t.status === 'Completed').length;
    return { assigned: list.length, completed };
  };

  const memberRating = (m) => {
    const history = m.ratingHistory || [];
    if (!history.length) return null;
    const avg = history.reduce((s, r) => s + (r.stars || 0), 0) / history.length;
    return avg.toFixed(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Users className="w-5 h-5 text-cyan-400" />
            <span>Members Directory</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage every account, role, and team on the platform. Add members, promote managers, deactivate accounts, and inspect anyone's full workspace.
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center space-x-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Member</span>
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Members', value: stats.total, icon: Users, color: 'text-cyan-400' },
          { label: 'Super Users', value: stats.superUsers, icon: Crown, color: 'text-amber-400' },
          { label: 'Managers', value: stats.managers, icon: Briefcase, color: 'text-purple-400' },
          { label: 'Team Members', value: stats.members, icon: HardHat, color: 'text-emerald-400' },
          { label: 'Pending Invites', value: stats.pending, icon: Mail, color: 'text-rose-400' }
        ].map((s, i) => (
          <div key={i} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">{s.label}</div>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <div className="text-2xl font-black text-white mt-1">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, or team..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/80"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Roles</option>
            <option value="Super User">Super Users</option>
            <option value="Team Leader">Team Leaders</option>
            <option value="Team Member">Team Members</option>
          </select>
        </div>
      </div>

      {/* Members table */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 font-bold">Member</th>
                <th className="px-4 py-3 font-bold">Role</th>
                <th className="px-4 py-3 font-bold">Team</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Tasks</th>
                <th className="px-4 py-3 font-bold">Rating</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map(member => {
                const t = memberTaskStats(member.id);
                const rating = memberRating(member);
                const isSelf = member.id === currentUserId;
                return (
                  <tr key={member.id} className={`hover:bg-slate-800/30 transition-colors ${isSelf ? 'bg-cyan-500/5' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-3">
                        <img src={member.photo} className="w-9 h-9 rounded-xl object-cover ring-1 ring-cyan-500/30" alt="" />
                        <div>
                          <div className="text-xs font-bold text-slate-100">
                            {member.name}
                            {isSelf && <span className="ml-1.5 text-[9px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-full px-1.5 py-0.5 align-middle">YOU</span>}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={member.role}
                        onChange={(e) => onUpdateRole(member.id, e.target.value)}
                        disabled={isSelf}
                        title={isSelf ? 'You cannot change your own role' : undefined}
                        className={`text-[11px] font-bold bg-slate-950 border rounded-lg px-2 py-1 focus:outline-none ${
                          isSelf ? 'opacity-50 cursor-not-allowed' : ''
                        } ${
                          member.role === 'Super User'
                            ? 'text-amber-300 border-amber-500/40'
                            : member.role === 'Project Manager' || member.role === 'Team Leader'
                            ? 'text-purple-300 border-purple-500/40'
                            : 'text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        <option>Super User</option>
                        <option>Team Leader</option>
                        <option>Team Member</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={member.teamId || ''}
                        onChange={(e) => onAssignTeam(member.id, e.target.value)}
                        title="Move member to another team"
                        className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-cyan-500 max-w-[9rem]"
                      >
                        <option value="">— No team —</option>
                        {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onToggleStatus(member.id)}
                        disabled={isSelf}
                        title={isSelf ? 'You cannot deactivate your own account' : member.status === 'active' ? 'Deactivate member' : 'Activate member'}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusStyle(member.status)} ${isSelf ? 'opacity-50 cursor-not-allowed' : 'hover:brightness-110'}`}
                      >
                        {member.status === 'active' ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      <span className="font-bold text-slate-200">{t.completed}</span>
                      <span className="text-slate-500">/{t.assigned} done</span>
                    </td>
                    <td className="px-4 py-3">
                      {rating ? (
                        <span className="flex items-center space-x-1 text-xs font-bold text-amber-300">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{rating}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => onInspectMember(member.id)}
                          title="Inspect member"
                          className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 transition-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteMember(member.id)}
                          disabled={isSelf}
                          title={isSelf ? 'You cannot remove your own account' : 'Remove member'}
                          className={`p-1.5 rounded-lg border transition-all ${
                            isSelf
                              ? 'bg-slate-800/40 border-slate-700 text-slate-600 cursor-not-allowed'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-slate-500">
                    No members match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending invites */}
      {pendingMembers.length > 0 && (
        <div className="bg-rose-950/20 border border-rose-500/30 rounded-3xl p-5">
          <SectionHeader
            icon={Mail}
            iconClass="text-rose-400"
            titleClass="text-sm font-bold text-rose-200 uppercase tracking-widest"
            title="Pending Invites"
            right={<span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30">{pendingMembers.length}</span>}
            subtitle="These members were added but haven't activated their account yet. They sign in with their email and the passcode you gave them — the invited role is applied automatically on activation."
            subtitleClass="text-xs text-rose-200/60 mb-4"
          />
          <div className="space-y-2">
            {pendingMembers.map(inv => (
              <div key={inv.id} className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
                    <UserPlus className="w-4 h-4 text-rose-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-100">{inv.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{inv.email} · {ROLE_LABEL[inv.role] || inv.role}{inv.team ? ` · ${inv.team}` : ''}</div>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteInvite(inv.email)}
                  className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 transition-all"
                  title="Revoke invite"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Removed members — soft-deleted records that can be restored (undo
          window long past) or permanently purged. Retention TTL auto-purges. */}
      {removedMembers.length > 0 && (
        <div className="bg-slate-900/40 border border-slate-700 rounded-3xl p-5">
          <SectionHeader
            className="mb-1"
            icon={UserX}
            iconClass="text-slate-400"
            titleClass="text-sm font-bold text-slate-200 uppercase tracking-widest"
            title="Removed Members"
            right={
              <div className="flex items-center space-x-2">
                <span className="text-[10px] bg-slate-500/20 text-slate-300 px-2 py-0.5 rounded-full border border-slate-600">{removedMembers.length}</span>
                {expiredCount > 0 && (
                  <button
                    onClick={() => setPurgeTarget({ purgeAllExpired: true, count: expiredCount })}
                    className="flex items-center space-x-1.5 text-[10px] font-bold px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 transition-all"
                    title={`Permanently delete the ${expiredCount} removed member(s) older than the retention period`}
                  >
                    <CalendarX className="w-3.5 h-3.5" />
                    <span>Purge {expiredCount} older than 30 days</span>
                  </button>
                )}
              </div>
            }
            subtitle="These members were removed and the undo window has passed. Restore brings them back; purge permanently deletes their record (retention: 30 days, auto-purged whenever a super user opens the console)."
            subtitleClass="text-xs text-slate-500 mb-4"
          />
          <div className="space-y-2">
            {removedMembers.map(m => (
              <div key={m.id} className="flex items-center justify-between bg-slate-950/70 border border-slate-700 rounded-xl px-4 py-3">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-700/40 border border-slate-600 flex items-center justify-center">
                    <UserX className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 truncate">{m.name || m.email}</div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">
                      {m.email}{m.team ? ` · was in ${m.team}` : ''} · removed {fmtRemovedDate(m.deletedAt)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => onRestoreMember(m)}
                    className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 transition-all"
                    title="Restore member"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setPurgeTarget(m)}
                    className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 transition-all"
                    title="Purge permanently"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Purge confirmation modal — the irreversible step */}
      {purgeTarget && (
        <div className="fixed inset-0 z-50 bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-rose-500/40 rounded-3xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <h2 className="font-bold text-base text-rose-200">
                {purgeTarget.purgeAllExpired ? 'Purge Expired Removed Members' : 'Purge Member Permanently'}
              </h2>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                {purgeTarget.purgeAllExpired
                  ? <>This permanently deletes the <b className="text-rose-300">{purgeTarget.count}</b> removed member record(s) older than the 30-day retention period. Their login (Auth) and security config docs remain, but with no member record they lose all access. <b className="text-rose-300">This cannot be undone.</b></>
                  : <>This permanently deletes the member record for <b className="text-rose-300">{purgeTarget.name || purgeTarget.email}</b>. Their login (Auth) and security config docs remain, but with no member record they lose all access. <b className="text-rose-300">This cannot be undone.</b></>}
              </p>
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => setPurgeTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    const t = purgeTarget;
                    setPurgeTarget(null);
                    if (t.purgeAllExpired) await onPurgeExpiredRemoved();
                    else await onPurgeMember(t);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/20"
                >
                  Purge Permanently
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddOpen && (
        <AddMemberModal
          existingEmails={teamMembers.map(m => m.email.toLowerCase())}
          teams={teams}
          onClose={() => setIsAddOpen(false)}
          onAdd={onAddMember}
          showToast={showToast}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add Member Modal — invite flow for new emails; direct provisioning for
// existing accounts. The passcode is the INITIAL passcode the member uses at
// activation (never stored — Spark has no server-side way to mint accounts).
// ---------------------------------------------------------------------------
function AddMemberModal({ existingEmails, teams, onClose, onAdd, showToast }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('team_member');
  const [teamId, setTeamId] = useState('');
  const [photo, setPhoto] = useState('');
  const [cropImage, setCropImage] = useState(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (import.meta.env.VITE_EMAILJS_PUBLIC_KEY) {
      emailjs.init(import.meta.env.VITE_EMAILJS_PUBLIC_KEY);
    }
  }, []);

  const selectedTeam = teams.find(t => t.id === teamId);

  const emailLower = email.trim().toLowerCase();
  const exists = emailLower && existingEmails.includes(emailLower);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const preview = await fileToPreviewDataUrl(file);
      setCropImage(preview);
    } catch (err) {
      setError(err?.message || 'Could not read the image.');
    }
  };

  const handleCropConfirm = (croppedDataUrl) => {
    setCropImage(null);
    setPhoto(croppedDataUrl);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim()) {
      setError('Name and email are required.');
      return;
    }
    if (!exists && password.length < 6) {
      setError('New members need an initial passcode of at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      await onAdd({ name: name.trim(), email: emailLower, password, role, team: selectedTeam?.name || '', teamId, photo });
      
      if (!exists && import.meta.env.VITE_EMAILJS_SERVICE_ID && import.meta.env.VITE_EMAILJS_TEMPLATE_ID) {
        try {
          const roleLabel = role === 'super_user' ? 'Super User' : role === 'project_manager' ? 'Team Leader' : 'Team Member';
          await emailjs.send(
            import.meta.env.VITE_EMAILJS_SERVICE_ID,
            import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
            {
              to_name: name.trim(),
              to_email: emailLower,
              from_name: 'TN AI OS Admin',
              login_email: emailLower,
              initial_passcode: password,
              role: roleLabel,
              team_name: selectedTeam?.name || 'No team assigned',
              portal_url: window.location.origin
            }
          );
          setEmailSent(true);
          showToast('Invite email sent successfully!', 'success');
        } catch (emailErr) {
          console.error('EmailJS send failed:', emailErr);
          showToast('Member added but email failed to send. Check EmailJS config.', 'warning');
        }
      } else if (!exists) {
        // Fallback: copy to clipboard if EmailJS not configured
        const body = `Hello ${name.trim()},\n\nYour profile has been added to the TN AI OS Portal.\n\nLogin Email: ${emailLower}\nInitial Passcode: ${password}\nRole: ${role === 'super_user' ? 'Super User' : role === 'project_manager' ? 'Team Leader' : 'Team Member'}\nTeam: ${selectedTeam?.name || 'No team assigned'}\n\nPlease login at ${window.location.origin} and activate your account.\n\nBest regards,\nAdmin`;
        await navigator.clipboard.writeText(body);
        showToast('Invite details copied to clipboard (EmailJS not configured)', 'info');
      }
      
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not add member.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4">
      {/* Square-crop modal — photo is only stored after a 1:1 crop is applied */}
      <ImageCropModal
        isOpen={!!cropImage}
        imageDataUrl={cropImage}
        onClose={() => setCropImage(null)}
        onConfirm={handleCropConfirm}
      />
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-base text-slate-100">{exists ? 'Provision Member' : 'Invite New Member'}</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {exists && (
            <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] p-3 rounded-xl">
              This email already has an account — the member's profile and role will be updated. Passcodes can't be changed here (only the member can reset their own).
            </div>
          )}

          <div className="flex items-center space-x-4">
            <div className="relative shrink-0">
              <img
                src={photo || '/profile-pic.png'}
                alt=""
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-cyan-500/40 bg-slate-950"
              />
              <label
                title="Pick a profile photo (optional)"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center cursor-pointer shadow border-2 border-slate-900 transition-all hover:scale-110"
              >
                {savingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} disabled={savingPhoto} />
              </label>
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Sharma"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500" />
              {photo && (
                <button type="button" onClick={() => setPhoto('')} className="text-[10px] text-slate-500 hover:text-rose-400 mt-1">
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Team</label>
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500">
                <option value="">— No team —</option>
                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Role</label>
            <div className="grid grid-cols-3 gap-2">
              {ROLE_OPTIONS.map(opt => {
                const Icon = opt.icon;
                return (
                  <button key={opt.value} type="button" onClick={() => setRole(opt.value)}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center space-y-1.5 transition-all ${
                      role === opt.value
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}>
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px]">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {!exists && (
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Initial Passcode <span className="normal-case font-medium text-slate-500">(for the member's first sign-in)</span>
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Give this passcode to the member"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono" />
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5 leading-relaxed">
                An invite is created for this email. The member activates their account at the login page with this email + passcode, and the {role === 'super_user' ? 'Super User' : role === 'project_manager' ? 'Team Leader' : 'Team Member'} role is applied automatically.
              </p>
            </div>
          )}

          {error && <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl">{error}</div>}

          <div className="pt-2 flex items-center justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 text-xs">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs disabled:opacity-60">
              {saving ? 'Saving...' : exists ? 'Update Member' : 'Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
