import React, { useState, useMemo } from 'react';
import SectionHeader from '../ui/SectionHeader';
import {
  Layers, Users, Plus, Trash2, Crown, X, Search
} from 'lucide-react';

// Super-user team administration: create teams (with a manager), rename,
// reassign managers, see rosters, and delete teams. Moving individual members
// between teams happens in the Members Directory (per-row team select).
export default function TeamsManager({
  teams,
  teamMembers,
  onCreateTeam,
  onUpdateTeam,
  onDeleteTeam,
  onAssignMemberTeam,
  onInspectMember,
  showToast
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [q, setQ] = useState('');

  const memberCounts = useMemo(() => {
    const counts = {};
    for (const m of teamMembers) {
      counts[m.teamId] = (counts[m.teamId] || 0) + 1;
    }
    return counts;
  }, [teamMembers]);

  const roster = useMemo(() => {
    const map = {};
    for (const m of teamMembers) {
      if (!map[m.teamId]) map[m.teamId] = [];
      map[m.teamId].push(m);
    }
    return map;
  }, [teamMembers]);

  const filtered = teams.filter(t =>
    !q || t.name.toLowerCase().includes(q.toLowerCase()) ||
    (t.managerName || '').toLowerCase().includes(q.toLowerCase())
  );

  // "Unassigned" also catches members whose teamId points at a team that no
  // longer exists (legacy/edge state) — they're invisible until assigned.
  const liveTeamIds = new Set(teams.map(t => t.id));
  const unassigned = teamMembers.filter(m => !m.teamId || !liveTeamIds.has(m.teamId));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <span>Team Administration</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Organize every level below the super admin into teams. Members, tasks, and activity are
            scoped per team — a team can only ever see its own data.
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center space-x-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Create Team</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Teams', value: teams.length, icon: Layers, color: 'text-cyan-400' },
          { label: 'Members in Teams', value: teamMembers.length - unassigned.length, icon: Users, color: 'text-emerald-400' },
          { label: 'Unassigned', value: unassigned.length, icon: X, color: 'text-rose-400' },
          { label: 'Team Managers', value: teams.filter(t => t.managerUid).length, icon: Crown, color: 'text-amber-400' }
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

      {/* Unassigned members banner */}
      {unassigned.length > 0 && (
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-3xl p-5">
          <SectionHeader
            className="mb-3"
            icon={X}
            iconClass="text-amber-400"
            titleClass="text-sm font-bold text-amber-200 uppercase tracking-widest"
            title="Unassigned Members"
            right={<span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">{unassigned.length}</span>}
            subtitle="These members have no team yet — they can only see their own data. Assign them to a team so their manager can see and manage them."
            subtitleClass="text-xs text-amber-200/60 mb-3"
          />
          <div className="flex flex-wrap gap-2">
            {unassigned.map(m => (
              <div key={m.id} className="flex items-center space-x-2 bg-slate-950/70 border border-slate-800 rounded-xl pl-1.5 pr-2 py-1.5">
                <img src={m.photo} className="w-6 h-6 rounded-lg object-cover" alt="" />
                <span className="text-xs text-slate-200 font-medium">{m.name}</span>
                <select
                  value=""
                  onChange={(e) => { if (e.target.value) onAssignMemberTeam(m.id, e.target.value); e.target.value = ''; }}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-0.5 text-[10px] text-cyan-300 focus:outline-none"
                >
                  <option value="">Move to team…</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search teams by name or manager..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/80"
        />
      </div>

      {/* Team grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(team => {
          const members = roster[team.id] || [];
          return (
            <div key={team.id} className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl border border-slate-800 hover:border-cyan-500/40 transition-all p-5 flex flex-col space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 border border-cyan-500/40 flex items-center justify-center">
                    <Layers className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-white">{team.name}</h3>
                    <div className="text-[10px] text-slate-500 font-mono">{team.id}</div>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteTarget(team)}
                  title="Delete team"
                  className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed min-h-[2.5rem]">
                {team.description || 'No description.'}
              </p>

              {/* Manager */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center space-x-1">
                  <Crown className="w-3 h-3 text-amber-400" />
                  <span>Team Manager</span>
                </div>
                <select
                  value={team.managerUid || ''}
                  onChange={(e) => onUpdateTeam(team.id, { managerUid: e.target.value || null })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="">— No manager —</option>
                  {teamMembers.filter(m => m.role === 'Team Leader' || m.role === 'Project Manager' || m.role === 'Super User')
                    .map(m => <option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
                </select>
              </div>

              {/* Roster */}
              <div className="pt-3 border-t border-slate-800/80">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Roster</span>
                  <span className="text-[10px] font-bold text-cyan-400">{members.length} member{members.length === 1 ? '' : 's'}</span>
                </div>
                {members.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {members.map(m => (
                      <button
                        key={m.id}
                        onClick={() => onInspectMember(m.id)}
                        title={`Inspect ${m.name}`}
                        className="flex items-center space-x-1.5 bg-slate-950 border border-slate-800 hover:border-cyan-500/50 rounded-xl pl-1 pr-2 py-1 transition-all"
                      >
                        <img src={m.photo} className="w-5 h-5 rounded-lg object-cover" alt="" />
                        <span className="text-[10px] text-slate-300 font-medium">{m.name}</span>
                        <span className="text-[9px] text-slate-500">{m.role}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-600">No members assigned. Move members here from the Members Directory.</p>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12 text-xs text-slate-500">
            {teams.length === 0 ? 'No teams yet — create your first team.' : 'No teams match your search.'}
          </div>
        )}
      </div>

      {isCreateOpen && (
        <CreateTeamModal
          teamMembers={teamMembers}
          onClose={() => setIsCreateOpen(false)}
          onCreate={async (data) => {
            await onCreateTeam(data);
            setIsCreateOpen(false);
          }}
        />
      )}

      {deleteTarget && (
        <DeleteTeamModal
          team={deleteTarget}
          memberCount={(roster[deleteTarget.id] || []).length}
          teams={teams}
          onClose={() => setDeleteTarget(null)}
          onConfirm={async (reassignTo) => {
            await onDeleteTeam(deleteTarget.id, reassignTo || null);
            setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Safe-delete modal: a team with members can only be deleted by choosing where
// those members go first (another team, or unassigned). Empty teams delete
// straight away. The move + delete happen in one atomic batch in teamService.
// ---------------------------------------------------------------------------
function DeleteTeamModal({ team, memberCount, teams, onClose, onConfirm }) {
  const [reassignTo, setReassignTo] = useState('');
  const [saving, setSaving] = useState(false);

  const others = teams.filter(t => t.id !== team.id);

  const handleConfirm = async () => {
    if (memberCount > 0 && !reassignTo) return; // destination required
    setSaving(true);
    try {
      await onConfirm(reassignTo ? teams.find(t => t.id === reassignTo) : null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <Trash2 className="w-5 h-5 text-rose-400" />
            <h2 className="font-bold text-base text-slate-100">Delete Team</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs p-3 rounded-xl">
            <strong className="text-rose-100">{team.name}</strong>{' '}
            {memberCount > 0
              ? `has ${memberCount} member${memberCount === 1 ? '' : 's'} assigned. Choose where they go before deleting — the move and delete happen together, so no one is ever left without a team.`
              : 'has no members — it can be deleted safely.'}
          </div>

          {memberCount > 0 && (
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Move members to</label>
              <select
                value={reassignTo}
                onChange={(e) => setReassignTo(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="">Select a destination team…</option>
                {others.map(t => <option key={t.id} value={t.id}>{t.name} ({t.id})</option>)}
                <option value="__none__">— No team (leave unassigned) —</option>
              </select>
              <p className="text-[10px] text-slate-500 mt-1.5">
                Members moved here inherit that team's scope and manager immediately.
              </p>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 text-xs">Cancel</button>
            <button
              type="button"
              disabled={saving || (memberCount > 0 && !reassignTo)}
              onClick={handleConfirm}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 text-white font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Deleting…' : memberCount > 0 ? 'Move Members & Delete' : 'Delete Team'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateTeamModal({ teamMembers, onClose, onCreate }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [managerUid, setManagerUid] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Team name is required.');
      return;
    }
    setSaving(true);
    try {
      await onCreate({ name: name.trim(), description: description.trim(), managerUid });
    } catch (err) {
      setError(err?.message || 'Could not create team.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-base text-slate-100">Create Team</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Team Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Core Platform"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500" />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this team own?"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none" />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">Team Manager</label>
            <select value={managerUid} onChange={(e) => setManagerUid(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500">
              <option value="">— No manager —</option>
              {teamMembers.filter(m => m.role === 'Team Leader' || m.role === 'Project Manager' || m.role === 'Super User')
                .map(m => <option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
            </select>
            <p className="text-[10px] text-slate-500 mt-1.5">
              The manager sees and manages only this team's members and tasks.
            </p>
          </div>

          {error && <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl">{error}</div>}

          <div className="pt-2 flex items-center justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 text-xs">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs disabled:opacity-60">
              {saving ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
