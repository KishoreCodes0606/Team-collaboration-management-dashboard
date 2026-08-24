import React, { useState } from 'react';
import { X, Send, Upload, AlertTriangle, FileText } from 'lucide-react';
import useModalKeyboard from '../hooks/useModalKeyboard';

export default function TaskSubmissionModal({ isOpen, onClose, task, onSubmitWork }) {
  const [notes, setNotes] = useState(task?.submissionNotes || '');
  const [blockers, setBlockers] = useState(task?.blockers || '');
  const [attachedFiles, setAttachedFiles] = useState(task?.files || []);
  const panelRef = useModalKeyboard({ isOpen, onClose });

  if (!isOpen || !task) return null;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map(file => ({
        name: file.name,
        url: URL.createObjectURL(file),
        size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        rawFile: file
      }));
      setAttachedFiles([...attachedFiles, ...newFiles]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitWork({
      taskId: task.id,
      notes,
      blockers: blockers.trim() || null,
      files: attachedFiles
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div ref={panelRef} className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <Send className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-bold text-base text-slate-100">Submit Work / Progress Update</h2>
              <span className="text-[10px] text-cyan-400 font-mono">{task.id} • {task.title}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Progress Notes & Solution Summary *</label>
            <textarea
              required
              rows={3}
              placeholder="Describe your implementation, tests passed, performance gains, or code changes made..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          {/* Upload / File Attachment */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Attach Screenshots or Benchmark Files</label>
            <div className="flex items-center space-x-2 mb-2">
              <input
                type="file"
                multiple
                id="file-upload"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="file-upload"
                className="bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium px-4 py-2 rounded-xl border border-slate-700 text-xs flex items-center space-x-2 cursor-pointer w-full justify-center transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>Browse Files from Device</span>
              </label>
            </div>

            {attachedFiles.length > 0 && (
              <div className="space-y-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                {attachedFiles.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px] text-slate-300">
                    <span className="font-mono flex items-center space-x-1">
                      <FileText className="w-3 h-3 text-cyan-400" />
                      <span>{f.name} ({f.size})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedFiles(attachedFiles.filter((_, idx) => idx !== i))}
                      className="text-rose-400 hover:text-rose-300 text-[10px]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Blockers Section */}
          <div>
            <label className="block text-amber-400 font-semibold mb-1 flex items-center space-x-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Mention Blockers / Issues (Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Ahrefs API rate limit error 429, need manager access token..."
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 flex items-center space-x-1.5"
            >
              <Send className="w-4 h-4" />
              <span>Submit to Manager</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
