import React from 'react';
import { X, Star, AlertTriangle, FileText } from 'lucide-react';
import useModalKeyboard from '../hooks/useModalKeyboard';

export default function TaskDetailModal({ isOpen, onClose, task, teamMembers, onStartTask, onSubmitTask, onReviewTask, isManager }) {
  const panelRef = useModalKeyboard({ isOpen, onClose });
  if (!isOpen || !task) return null;

  const assignee = teamMembers.find(m => m.id === task.assignedTo);
  const isCompleted = task.status === "Completed";
  const isUnderReview = task.status === "Under Review";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div ref={panelRef} className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono text-cyan-400 text-xs font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                {task.id}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                task.priority === "Urgent" ? "bg-rose-500/20 text-rose-400" :
                task.priority === "High" ? "bg-amber-500/20 text-amber-400" :
                "bg-slate-800 text-slate-400"
              }`}>
                {task.priority} Priority
              </span>
            </div>
            <h2 className="font-bold text-base text-slate-100 mt-1">{task.title}</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs">
          {/* Metadata Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-950 p-3 rounded-2xl border border-slate-800">
            <div>
              <span className="text-slate-500 text-[10px] block">Assignee</span>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <img src={assignee?.photo} className="w-5 h-5 rounded-full object-cover" alt="" />
                <span className="font-semibold text-slate-200">{assignee?.name}</span>
              </div>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] block">Module</span>
              <span className="font-medium text-cyan-300 truncate block mt-0.5">{task.module}</span>
            </div>
            <div>
              <span className="text-slate-500 text-[10px] block">Deadline</span>
              <span className="font-mono text-slate-200 font-bold block mt-0.5">{task.deadline}</span>
            </div>
          </div>

          {/* Task Specification */}
          <div className="space-y-1">
            <span className="font-semibold text-slate-300">Task Requirements & Description:</span>
            <p className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 text-slate-300 leading-relaxed">
              {task.description}
            </p>
          </div>

          {/* Submission Notes if available */}
          {task.submissionNotes && (
            <div className="space-y-1">
              <span className="font-semibold text-cyan-400">Submission Progress Notes:</span>
              <p className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-slate-200">
                "{task.submissionNotes}"
              </p>
            </div>
          )}

          {/* Files if available */}
          {task.files && task.files.length > 0 && (
            <div className="space-y-1">
              <span className="font-semibold text-slate-300">Attached Artifacts:</span>
              <div className="flex flex-wrap gap-2">
                {task.files.map((f, i) => (
                  <span key={i} className="bg-slate-950 border border-slate-800 text-cyan-300 px-3 py-1.5 rounded-xl font-mono text-[11px] flex items-center space-x-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{f.name} ({f.size})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Blockers Flag */}
          {task.blockers && (
            <div className="bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl text-rose-300 flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-rose-400">Blocker Issue Flagged:</strong>
                <span>{task.blockers}</span>
              </div>
            </div>
          )}

          {/* Manager Star Rating Banner */}
          {isCompleted && task.rating && (
            <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-2xl space-y-1">
              <div className="flex items-center justify-between text-amber-300 font-bold">
                <span className="flex items-center space-x-1.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>Performance Rating: {task.rating} / 5 Stars</span>
                </span>
                {task.badgeAwarded && (
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30">
                    {task.badgeAwarded}
                  </span>
                )}
              </div>
              {task.managerFeedback && (
                <p className="text-slate-300 italic pt-1">
                  Manager Feedback: "{task.managerFeedback}"
                </p>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <div className="text-[10px] text-slate-500">
              Assigned by <strong className="text-slate-400">{task.assignedBy}</strong>
            </div>

            <div className="flex items-center space-x-2">
              {isManager && isUnderReview && (
                <button
                  onClick={() => {
                    onClose();
                    onReviewTask(task);
                  }}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl transition-all"
                >
                  Review & Rate
                </button>
              )}

              <button
                onClick={onClose}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-4 py-1.5 rounded-xl border border-slate-700 font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
