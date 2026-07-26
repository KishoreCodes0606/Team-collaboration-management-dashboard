import React, { useState } from 'react';
import { 
  CheckSquare, 
  Search, 
  Filter, 
  Grid, 
  List as ListIcon, 
  Plus, 
  Star, 
  Calendar, 
  Clock, 
  User, 
  Layers, 
  Play, 
  Send, 
  HelpCircle, 
  Eye, 
  Trash2, 
  Edit3 
} from 'lucide-react';

export default function TaskList({ 
  tasks, 
  teamMembers, 
  currentUser, 
  onStartTask, 
  onSubmitTask, 
  onNeedHelp, 
  onViewTaskDetail,
  onOpenCreateTask,
  onDeleteTask
}) {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [search, setSearch] = useState('');

  const isManager = currentUser.role === "Project Manager";

  const filteredTasks = tasks.filter(t => {
    const matchStatus = filterStatus === 'All' || t.status === filterStatus;
    const matchPriority = filterPriority === 'All' || t.priority === filterPriority;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                        t.module.toLowerCase().includes(search.toLowerCase()) ||
                        t.id.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchPriority && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-5 rounded-3xl border border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <CheckSquare className="w-5 h-5 text-cyan-400" />
            <span>Task Management Hub</span>
          </h1>
          <p className="text-xs text-slate-400">
            Comprehensive directory of all assigned SEO module tasks. Filter, review, or submit updates.
          </p>
        </div>

        {/* View mode switcher & New Task */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'grid' ? "bg-cyan-500/20 text-cyan-400" : "text-slate-400 hover:text-slate-200"
              }`}
              title="Card Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-all ${
                viewMode === 'table' ? "bg-cyan-500/20 text-cyan-400" : "text-slate-400 hover:text-slate-200"
              }`}
              title="Table List View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>

          {isManager && (
            <button
              onClick={onOpenCreateTask}
              className="flex items-center space-x-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md shadow-cyan-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>Create Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search task title, module, or ID..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center space-x-3 text-xs">
          {/* Status Filter */}
          <div className="flex items-center space-x-1.5 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">Status:</span>
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none"
            >
              <option value="All" className="bg-slate-900">All Statuses</option>
              <option value="Not Started" className="bg-slate-900">Not Started</option>
              <option value="In Progress" className="bg-slate-900">In Progress</option>
              <option value="Under Review" className="bg-slate-900">Under Review</option>
              <option value="Completed" className="bg-slate-900">Completed</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center space-x-1.5 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">Priority:</span>
            <select 
              value={filterPriority} 
              onChange={(e) => setFilterPriority(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none"
            >
              <option value="All" className="bg-slate-900">All Priorities</option>
              <option value="Urgent" className="bg-slate-900">Urgent</option>
              <option value="High" className="bg-slate-900">High</option>
              <option value="Medium" className="bg-slate-900">Medium</option>
              <option value="Low" className="bg-slate-900">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid or Table Layout */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map(task => {
            const assignee = teamMembers.find(m => m.id === task.assignedTo);
            const isCompleted = task.status === "Completed";
            const isUnderReview = task.status === "Under Review";

            return (
              <div 
                key={task.id}
                className="glass-card rounded-2xl p-5 border border-slate-800 hover:border-cyan-500/40 flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] mb-2">
                    <span className="font-mono text-cyan-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {task.id}
                    </span>
                    <span className={`font-bold px-2 py-0.5 rounded-full ${
                      task.priority === "Urgent" ? "bg-rose-500/20 text-rose-400" :
                      task.priority === "High" ? "bg-amber-500/20 text-amber-400" :
                      "bg-slate-800 text-slate-400"
                    }`}>
                      {task.priority}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-100 group-hover:text-cyan-300 transition-colors mb-1">
                    {task.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                    {task.description}
                  </p>

                  <div className="text-[11px] bg-slate-900/80 border border-slate-800 p-2 rounded-xl text-slate-300 space-y-1 mb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Assignee:</span>
                      <div className="flex items-center space-x-1.5">
                        <img src={assignee?.photo} className="w-4 h-4 rounded-full" alt="" />
                        <span className="font-semibold text-slate-200">{assignee?.name}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Module:</span>
                      <span className="text-cyan-300 font-mono text-[10px] truncate max-w-[150px]">{task.module}</span>
                    </div>
                  </div>

                  {isCompleted && task.rating && (
                    <div className="flex items-center justify-between text-xs bg-amber-500/10 text-amber-300 p-2 rounded-lg border border-amber-500/20 mb-2">
                      <span className="flex items-center space-x-1 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>Rating: {task.rating} / 5</span>
                      </span>
                      {task.badgeAwarded && (
                        <span className="text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded">
                          {task.badgeAwarded}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isCompleted ? "bg-emerald-500/20 text-emerald-400" :
                    isUnderReview ? "bg-amber-500/20 text-amber-400" :
                    "bg-cyan-500/20 text-cyan-400"
                  }`}>
                    {task.status}
                  </span>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => onViewTaskDetail(task)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs px-2.5 py-1 rounded-lg border border-slate-700 transition-all"
                    >
                      Details
                    </button>
                    {isManager && (
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 rounded transition-all"
                        title="Delete Task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-4 border border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="py-3 px-3">ID & Title</th>
                <th className="py-3 px-3">Assignee</th>
                <th className="py-3 px-3">Module</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Deadline</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTasks.map(t => {
                const assignee = teamMembers.find(m => m.id === t.assignedTo);
                return (
                  <tr key={t.id} className="hover:bg-slate-800/30 transition-all">
                    <td className="py-3 px-3 font-semibold text-slate-200">
                      <div>{t.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{t.id}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-2">
                        <img src={assignee?.photo} className="w-5 h-5 rounded-full object-cover" alt="" />
                        <span className="text-slate-300 font-medium">{assignee?.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-400">{t.module}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.priority === "Urgent" ? "bg-rose-500/20 text-rose-400" :
                        t.priority === "High" ? "bg-amber-500/20 text-amber-400" :
                        "bg-slate-800 text-slate-400"
                      }`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300 font-mono">{t.deadline}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === "Completed" ? "bg-emerald-500/20 text-emerald-400" :
                        t.status === "Under Review" ? "bg-amber-500/20 text-amber-400" :
                        "bg-cyan-500/20 text-cyan-400"
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => onViewTaskDetail(t)}
                        className="bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium text-xs px-2.5 py-1 rounded-lg border border-slate-700 transition-all"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
