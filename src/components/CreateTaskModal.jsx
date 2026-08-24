import React, { useState, useEffect } from 'react';
import { X, Sparkles } from 'lucide-react';
import { MODULE_LIST } from '../data/initialData';
import useModalKeyboard from '../hooks/useModalKeyboard';

export default function CreateTaskModal({ isOpen, onClose, teamMembers, onCreateTask }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [module, setModule] = useState(MODULE_LIST[1]);
  const [priority, setPriority] = useState('High');
  const [deadline, setDeadline] = useState(new Date(Date.now() + 5*84000000).toISOString().split('T')[0]);

  // The assignee default must be picked from the LIVE team list — teamMembers
  // arrives asynchronously (scoped subscription), so a useState initializer would
  // capture the pre-login fallback ids. Sync whenever the modal opens / list changes.
  useEffect(() => {
    if (isOpen && teamMembers.length) {
      setAssignedTo(prev => {
        if (prev && teamMembers.some(m => m.id === prev && m.role !== 'Project Manager' && m.role !== 'Team Leader')) return prev;
        return teamMembers.find(m => m.role !== 'Project Manager' && m.role !== 'Team Leader')?.id || '';
      });
    }
  }, [isOpen, teamMembers]);
  const panelRef = useModalKeyboard({ isOpen, onClose });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    onCreateTask({
      title,
      description,
      assignedTo,
      module,
      priority,
      deadline
    });

    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div ref={panelRef} className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-base text-slate-100">Assign New Task</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Task Title *</label>
            <input 
              type="text"
              required
              placeholder="e.g., Optimize Playwright Technical Audit Crawler"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Assignee *</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                {teamMembers.filter(m => m.role !== "Project Manager" && m.role !== "Team Leader").map(m => (
                  <option key={m.id} value={m.id}>{m.name} ({m.assignedModule})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Module *</label>
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                {MODULE_LIST.map((mod, idx) => (
                  <option key={idx} value={mod}>{mod}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="Urgent">Urgent</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Target Deadline</label>
              <input 
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Task Specification & Description</label>
            <textarea
              rows={3}
              placeholder="Detail required API contracts, DOM parsing logic, prompt chain requirements, or expected benchmark outputs..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20"
            >
              Assign Task Now
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
