import React, { useState } from 'react';
import SectionHeader from './ui/SectionHeader';
import {
  Kanban, Plus, Filter, Star, User, Trash2
} from 'lucide-react';

export default function TaskBoard({ 
  tasks, 
  teamMembers, 
  onUpdateStatus, 
  onViewTaskDetail,
  onOpenCreateTask,
  onDeleteTask,
  isManager
}) {
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterAssignee, setFilterAssignee] = useState('All');

  const columns = [
    { id: "Not Started", title: "To Do / Backlog", color: "border-slate-700 bg-slate-900/40 text-slate-400" },
    { id: "In Progress", title: "In Progress", color: "border-cyan-500/40 bg-cyan-950/10 text-cyan-400" },
    { id: "Under Review", title: "Under Review", color: "border-amber-500/40 bg-amber-950/10 text-amber-400" },
    { id: "Completed", title: "Completed & Rated", color: "border-emerald-500/40 bg-emerald-950/10 text-emerald-400" }
  ];

  const filteredTasks = tasks.filter(t => {
    const matchPriority = filterPriority === 'All' || t.priority === filterPriority;
    const matchAssignee = filterAssignee === 'All' || t.assignedTo === filterAssignee;
    return matchPriority && matchAssignee;
  });

  return (
    <div className="space-y-6">
      {/* Board Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-5 rounded-3xl border border-slate-800">
        <SectionHeader
          icon={Kanban}
          iconClass="text-cyan-400"
          title="Interactive Project Board"
          titleClass="text-xl font-extrabold text-white"
          subtitle="Kanban workflow across every team. Move cards between columns."
          className=""
        />

        {/* Filters & Create Task Button */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Priority */}
          <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Priority:</span>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none font-medium"
            >
              <option value="All" className="bg-slate-900">All</option>
              <option value="Urgent" className="bg-slate-900">Urgent</option>
              <option value="High" className="bg-slate-900">High</option>
              <option value="Medium" className="bg-slate-900">Medium</option>
              <option value="Low" className="bg-slate-900">Low</option>
            </select>
          </div>

          {/* Filter Assignee */}
          <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Assignee:</span>
            <select
              value={filterAssignee}
              onChange={(e) => setFilterAssignee(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none font-medium"
            >
              <option value="All" className="bg-slate-900">All Team</option>
              {teamMembers.map(m => (
                <option key={m.id} value={m.id} className="bg-slate-900">{m.name}</option>
              ))}
            </select>
          </div>

          {isManager && (
            <button
              onClick={onOpenCreateTask}
              className="flex items-center space-x-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md shadow-cyan-500/20"
            >
              <Plus className="w-4 h-4" />
              <span>New Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Kanban Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {columns.map(col => {
          const colTasks = filteredTasks.filter(t => t.status === col.id);
          return (
            <div 
              key={col.id}
              className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 min-h-[500px] flex flex-col"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                <div className="flex items-center space-x-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${
                    col.id === "Completed" ? "bg-emerald-400" :
                    col.id === "Under Review" ? "bg-amber-400" :
                    col.id === "In Progress" ? "bg-cyan-400" :
                    "bg-slate-500"
                  }`}></span>
                  <h3 className="font-bold text-sm text-slate-100">{col.title}</h3>
                </div>
                <span className="text-xs font-mono font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
                  {colTasks.length}
                </span>
              </div>

              {/* Cards Container */}
              <div className="space-y-3 flex-1 overflow-y-auto">
                {colTasks.length === 0 ? (
                  <div className="border border-dashed border-slate-800/80 rounded-xl p-6 text-center text-xs text-slate-500">
                    No tasks in {col.title}
                  </div>
                ) : (
                  colTasks.map(task => {
                    const assignee = teamMembers.find(m => m.id === task.assignedTo);
                    return (
                      <div
                        key={task.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onViewTaskDetail(task)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onViewTaskDetail(task);
                          }
                        }}
                        className="glass-card rounded-xl p-4 border border-slate-800 hover:border-cyan-500/40 cursor-pointer space-y-2.5 group transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                      >
                        {/* Module & Priority pill */}
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-cyan-400 font-mono font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                            {task.id}
                          </span>
                          <span className={`font-bold px-2 py-0.5 rounded-full ${
                            task.priority === "Urgent" ? "bg-rose-500/20 text-rose-400 border border-rose-500/30" :
                            task.priority === "High" ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" :
                            "bg-slate-800 text-slate-400"
                          }`}>
                            {task.priority}
                          </span>
                        </div>

                        {/* Title */}
                        <h4 className="font-bold text-xs text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-2">
                          {task.title}
                        </h4>

                        {/* Module snippet */}
                        <div className="text-[10px] text-slate-400 line-clamp-1">
                          {task.module}
                        </div>

                        {/* Completed Rating Stars */}
                        {task.status === "Completed" && task.rating && (
                          <div className="flex items-center space-x-1 text-xs text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                            <Star className="w-3 h-3 fill-amber-400" />
                            <span>{task.rating} / 5 Stars</span>
                          </div>
                        )}

                        {/* Assignee & Move Status Controls */}
                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2">
                            <img 
                              src={assignee?.photo} 
                              className="w-5 h-5 rounded-full object-cover" 
                              title={assignee?.name}
                              alt="" 
                            />
                            <span className="text-[10px] text-slate-400 truncate max-w-[80px]">
                              {assignee?.name?.split(' ')[0]}
                            </span>
                          </div>

                          {/* Quick Status Shift Select */}
                          <div className="flex items-center space-x-1.5">
                            <select
                              onClick={(e) => e.stopPropagation()}
                              value={task.status}
                              onChange={(e) => onUpdateStatus(task.id, e.target.value)}
                              className="bg-slate-950 text-slate-300 text-[10px] border border-slate-800 rounded px-1.5 py-0.5 focus:outline-none hover:border-cyan-500"
                            >
                              <option value="Not Started">To Do</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Completed">Completed</option>
                            </select>
                            {isManager && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteTask(task.id);
                                }}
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
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
