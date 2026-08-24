import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Star, ShieldCheck, Lock, Eye, EyeOff, Clock, Trash2,
  CheckSquare, Activity as ActivityIcon, FileText, KeyRound, UserX,
  UserCheck, Crown, Briefcase, HardHat, Camera, Loader2
} from 'lucide-react';
import ImageCropModal from '../ImageCropModal';
import { fileToPreviewDataUrl } from '../../utils/imageUtils';

const TAB_ITEMS = [
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'ratings', label: 'Ratings', icon: Star },
  { id: 'activity', label: 'Activity', icon: ActivityIcon },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'audit', label: 'Audit Trail', icon: FileText }
];

const ROLE_OPTIONS = [
  { value: 'Super User', label: 'Super User', icon: Crown },
  { value: 'Project Manager', label: 'Project Manager', icon: Briefcase },
  { value: 'Team Leader', label: 'Team Leader', icon: Briefcase },
  { value: 'Team Member', label: 'Team Member', icon: HardHat }
];

const fmtTime = (t) => {
  if (!t) return '—';
  const d = typeof t.toDate === 'function' ? t.toDate() : new Date(t);
  return d.toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
};

export default function MemberInspector({
  member,
  currentUserId,
  tasks,
  activities,
  auditLogs,
  getSecurityConfig,
  onBack,
  onUpdateRole,
  onToggleStatus,
  onDeleteMember,
  onUpdatePhoto
}) {
  const [tab, setTab] = useState('tasks');
  const [security, setSecurity] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [cropImage, setCropImage] = useState(null);

  // Super user can swap any member's avatar — pick → crop (1:1) → base64 on doc.
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !member) return;
    try {
      const preview = await fileToPreviewDataUrl(file);
      setCropImage(preview);
    } catch (err) {
      // swallow — App shows the toast on failure
    }
  };

  const handleCropConfirm = async (croppedDataUrl) => {
    setCropImage(null);
    if (!member) return;
    setSavingPhoto(true);
    try {
      await onUpdatePhoto(croppedDataUrl);
    } catch (err) {
      // swallow — App shows the toast on failure
    } finally {
      setSavingPhoto(false);
    }
  };

  const memberTasks = useMemo(() => tasks.filter(t => t.assignedTo === member?.id), [tasks, member]);
  const memberActivity = useMemo(() => activities.filter(a => a.actorUid === member?.id), [activities, member]);
  const memberAudit = useMemo(() => auditLogs.filter(l => l.actorUid === member?.id), [auditLogs, member]);
  const ratings = member?.ratingHistory || [];

  useEffect(() => {
    if (!member) return;
    setTab('tasks');
    setSecurity(null);
    setConfirmDelete(false);
    getSecurityConfig(member.id).then(setSecurity).catch(() => setSecurity(null));
  }, [member?.id]);

  // Square-crop modal — super-user avatar swaps go through a 1:1 crop first.
  if (cropImage) {
    return (
      <ImageCropModal
        isOpen
        imageDataUrl={cropImage}
        onClose={() => setCropImage(null)}
        onConfirm={handleCropConfirm}
      />
    );
  }

  if (!member) {
    return (
      <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-10 text-center space-y-3">
        <div className="text-3xl">🗑️</div>
        <p className="text-sm text-slate-400">This member was removed and no longer exists in the directory.</p>
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Members Directory</span>
        </button>
      </div>
    );
  }

  const completed = memberTasks.filter(t => t.status === 'Completed').length;
  const underReview = memberTasks.filter(t => t.status === 'Under Review').length;
  const avgRating = ratings.length ? (ratings.reduce((s, r) => s + (r.stars || 0), 0) / ratings.length).toFixed(1) : null;

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-xl border border-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-400" />
            <span>Members Directory</span>
          </button>
          <div className="text-xs text-slate-400">
            Observing: <strong className="text-cyan-300">{member.name}</strong>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => onToggleStatus(member.id)}
            disabled={member.id === currentUserId}
            title={member.id === currentUserId ? 'You cannot deactivate your own account' : undefined}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
              member.id === currentUserId
                ? 'bg-slate-800/40 border-slate-700 text-slate-600 cursor-not-allowed'
                : member.status === 'active'
                  ? 'bg-rose-500/10 border-rose-500/40 text-rose-300 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            {member.status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
            <span>{member.status === 'active' ? 'Deactivate' : 'Activate'}</span>
          </button>
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              disabled={member.id === currentUserId}
              title={member.id === currentUserId ? 'You cannot remove your own account' : undefined}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                member.id === currentUserId
                  ? 'border-slate-700 bg-slate-800/40 text-slate-600 cursor-not-allowed'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          ) : (
            <div className="flex items-center space-x-2 animate-in fade-in">
              <span className="text-[10px] text-rose-300">Remove {member.name.split(' ')[0]}?</span>
              <button
                onClick={() => onDeleteMember(member.id)}
                className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-bold hover:bg-rose-400"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Member header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900/80 to-cyan-950/60 border border-slate-800 p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
          <div className="relative shrink-0">
            <img src={member.photo} className="w-20 h-20 rounded-2xl object-cover ring-2 ring-cyan-500/40 shadow-xl" alt="" />
            <label
              title="Change this member's profile photo"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center cursor-pointer shadow border-2 border-slate-900 transition-all hover:scale-110"
            >
              {savingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} disabled={savingPhoto} />
            </label>
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-black text-white">{member.name}</h1>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                member.role === 'Super User' ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' :
                member.role === 'Project Manager' || member.role === 'Team Leader' ? 'bg-purple-500/15 text-purple-300 border-purple-500/40' :
                'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              }`}>
                {member.role}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                member.status === 'active' ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              }`}>
                {member.status === 'active' ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
            <div className="text-xs text-slate-400 font-mono mt-1">{member.email}</div>
            <div className="flex items-center space-x-4 mt-2 text-[11px] text-slate-500">
              <span>Team: <strong className="text-slate-300">{member.team || '—'}</strong></span>
              <span className="font-mono">UID: {member.id.slice(0, 12)}…</span>
            </div>

            {/* Role control */}
            <div className="mt-3 flex items-center space-x-2">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Role</span>
              <select
                value={member.role}
                onChange={(e) => onUpdateRole(member.id, e.target.value)}
                disabled={member.id === currentUserId}
                title={member.id === currentUserId ? 'You cannot change your own role' : undefined}
                className={`bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-200 focus:outline-none focus:border-cyan-500 ${member.id === currentUserId ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {ROLE_OPTIONS.map(o => <option key={o.value}>{o.value}</option>)}
              </select>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-xl font-black text-white">{memberTasks.length}</div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider mt-0.5">Assigned</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-xl font-black text-amber-400">{underReview}</div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider mt-0.5">Review</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-xl font-black text-emerald-400">{completed}</div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider mt-0.5">Completed</div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-xl font-black text-amber-300 flex items-center justify-center">
                {avgRating ? <><Star className="w-4 h-4 fill-amber-400" />{avgRating}</> : '—'}
              </div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider mt-0.5">Avg Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-950/40 px-4 space-x-1 overflow-x-auto">
        {TAB_ITEMS.map(t => {
          const Icon = t.icon;
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center space-x-2 border-b-2 ${
                isActive ? 'bg-slate-900 text-cyan-400 border-cyan-400' : 'text-slate-400 hover:text-slate-200 border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {t.id === 'tasks' && <span className="text-[10px] text-slate-500">({memberTasks.length})</span>}
              {t.id === 'audit' && <span className="text-[10px] text-slate-500">({memberAudit.length})</span>}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="space-y-4">
        {tab === 'tasks' && (
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl divide-y divide-slate-800/60">
            {memberTasks.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">No tasks assigned to this member.</div>
            ) : memberTasks.map(t => (
              <div key={t.id} className="p-4 flex items-center justify-between flex-wrap gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">{t.title}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{t.module} · {t.id}</div>
                  {t.managerFeedback && <div className="text-[11px] text-slate-400 mt-1 italic">"{t.managerFeedback}"</div>}
                </div>
                <div className="flex items-center space-x-2">
                  {t.rating && (
                    <span className="flex items-center space-x-1 text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-1 rounded-lg">
                      <Star className="w-3 h-3 fill-amber-400" /> {t.rating}/5
                    </span>
                  )}
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    t.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' :
                    t.status === 'Under Review' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' :
                    t.status === 'In Progress' ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' :
                    'bg-slate-800 text-slate-400 border-slate-700'
                  }`}>
                    {t.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'ratings' && (
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl divide-y divide-slate-800/60">
            {ratings.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">No ratings history yet.</div>
            ) : ratings.map((r, i) => (
              <div key={i} className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-100">Task {r.taskId?.slice(0, 10)}…</div>
                  <div className="text-[10px] text-slate-500 font-mono">{fmtTime(r.ratedAt)} · rated by {String(r.ratedBy || '').slice(0, 10)}…</div>
                </div>
                <div className="flex items-center space-x-0.5">
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} className={`w-4 h-4 ${n <= (r.stars || 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-700'}`} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'activity' && (
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl divide-y divide-slate-800/60">
            {memberActivity.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">No activity from this member.</div>
            ) : memberActivity.map(a => (
              <div key={a.id} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">{a.type}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{fmtTime(a.createdAt)}</span>
                </div>
                <div className="text-xs text-slate-300 mt-1">{a.message}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'security' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center space-x-2 mb-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">Session PIN</span>
              </div>
              <div className={`text-lg font-black ${security?.pinHash ? 'text-emerald-400' : 'text-slate-600'}`}>
                {security?.pinHash ? 'SET' : 'NOT SET'}
              </div>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-slate-200">Auto-Lock</span>
              </div>
              <div className="text-lg font-black text-white">
                {security?.autoLockMinutes ? `${security.autoLockMinutes} min` : 'Off'}
              </div>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center space-x-2 mb-2">
                {security?.isWatermarkEnabled ? <EyeOff className="w-4 h-4 text-purple-400" /> : <Eye className="w-4 h-4 text-slate-500" />}
                <span className="text-xs font-bold text-slate-200">Watermark</span>
              </div>
              <div className={`text-lg font-black ${security?.isWatermarkEnabled ? 'text-purple-400' : 'text-slate-600'}`}>
                {security?.isWatermarkEnabled ? 'ENABLED' : 'OFF'}
              </div>
            </div>
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center space-x-2 mb-2">
                <Lock className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200">Privacy Shield</span>
              </div>
              <div className={`text-lg font-black ${security?.isPrivacyModeDefault ? 'text-cyan-400' : 'text-slate-600'}`}>
                {security?.isPrivacyModeDefault ? 'DEFAULT ON' : 'DEFAULT OFF'}
              </div>
            </div>
            {security === null && (
              <div className="col-span-full text-xs text-slate-500 font-mono">Security config: {security === null ? 'loading…' : 'unavailable'}</div>
            )}
          </div>
        )}

        {tab === 'audit' && (
          <div className="bg-slate-900/40 border border-slate-800 rounded-3xl divide-y divide-slate-800/60">
            {memberAudit.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">No audit entries attributed to this member.</div>
            ) : memberAudit.map(l => (
              <div key={l.id} className="p-4 flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border mr-2
                    bg-cyan-500/10 text-cyan-300 border-cyan-500/30">{l.eventType}</span>
                  <span className="text-xs text-slate-200">{l.detail || l.eventType}</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono shrink-0 ml-3">{fmtTime(l.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
