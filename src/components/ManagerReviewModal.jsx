import React, { useState } from 'react';
import { X, Star, Award, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { RATING_DESCRIPTIONS } from '../data/initialData';
import useModalKeyboard from '../hooks/useModalKeyboard';

export default function ManagerReviewModal({ isOpen, onClose, task, member, onApproveTask, onRejectTask }) {
  const [rating, setRating] = useState(task?.rating || 5);
  const [badgeAwarded, setBadgeAwarded] = useState(task?.badgeAwarded || '🏆 Top Performer');
  const [feedback, setFeedback] = useState(task?.managerFeedback || '');
  const panelRef = useModalKeyboard({ isOpen, onClose });

  if (!isOpen || !task) return null;

  const handleApprove = () => {
    // Trigger confetti celebration!
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });

    onApproveTask({
      taskId: task.id,
      rating: Number(rating),
      badgeAwarded: badgeAwarded === 'None' ? null : badgeAwarded,
      managerFeedback: feedback
    });
    onClose();
  };

  const handleReject = () => {
    onRejectTask({
      taskId: task.id,
      managerFeedback: feedback || "Task returned for requested changes."
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div ref={panelRef} className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-bold text-base text-slate-100">Review & Rate Submission</h2>
              <span className="text-[10px] text-cyan-400 font-mono">{task.id} • {task.title}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {/* Assignee & Submission Info */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center space-x-3">
            <img src={member?.photo} className="w-10 h-10 rounded-full object-cover ring-2 ring-amber-500/40" alt="" />
            <div className="flex-1">
              <div className="font-bold text-xs text-slate-100">{member?.name}</div>
              <div className="text-[10px] text-slate-400">{member?.role} • {task.module}</div>
            </div>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
              Under Review
            </span>
          </div>

          {/* Submission Notes */}
          <div className="space-y-1">
            <span className="font-semibold text-slate-300">Member Submission Notes:</span>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-slate-300 italic">
              "{task.submissionNotes || "No notes attached."}"
            </div>
          </div>

          {/* Attached Files */}
          {task.files && task.files.length > 0 && (
            <div>
              <span className="font-semibold text-slate-300">Submitted Artifacts:</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {task.files.map((f, i) => (
                  <span key={i} className="bg-slate-950 border border-slate-800 text-cyan-300 px-2.5 py-1 rounded-lg font-mono text-[11px]">
                    📎 {f.name} ({f.size})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Star Rating System */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="block text-slate-200 font-bold">Assign Performance Rating (1 - 5 Stars):</label>
            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className={`p-2 rounded-xl border transition-all ${
                    rating >= star 
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-400" 
                      : "bg-slate-950 border-slate-800 text-slate-600"
                  }`}
                >
                  <Star className={`w-6 h-6 ${rating >= star ? "fill-amber-400 text-amber-400" : ""}`} />
                </button>
              ))}
            </div>
            <div className="text-[11px] text-amber-400/90 font-medium">
              {RATING_DESCRIPTIONS[rating]}
            </div>
          </div>

          {/* Achievement Badges Selector */}
          <div className="space-y-2">
            <label className="block text-slate-200 font-bold">Award Achievement Badge:</label>
            <select
              value={badgeAwarded}
              onChange={(e) => setBadgeAwarded(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500 font-medium"
            >
              <option value="🏆 Top Performer">🏆 Top Performer</option>
              <option value="⭐ Rising Star">⭐ Rising Star</option>
              <option value="🔥 Fast Finisher">🔥 Fast Finisher</option>
              <option value="💡 Problem Solver">💡 Problem Solver</option>
              <option value="None">None</option>
            </select>
          </div>

          {/* Manager Comments */}
          <div>
            <label className="block text-slate-200 font-bold mb-1">Manager Review Comments & Feedback:</label>
            <textarea
              rows={2}
              placeholder="Great work! Approved for deployment to production..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={handleReject}
              className="px-4 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold flex items-center space-x-1.5"
            >
              <XCircle className="w-4 h-4" />
              <span>Return for Changes</span>
            </button>

            <button
              type="button"
              onClick={handleApprove}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 hover:from-emerald-400 hover:to-amber-400 text-slate-950 font-black shadow-lg shadow-emerald-500/20 flex items-center space-x-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approve & Award Rating</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
