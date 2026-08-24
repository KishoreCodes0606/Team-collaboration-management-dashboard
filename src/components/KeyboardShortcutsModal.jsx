import React from 'react';
import { Keyboard, X, Search, Lock, Eye, Undo2, CornerDownLeft, ArrowLeftRight } from 'lucide-react';
import useModalKeyboard from '../hooks/useModalKeyboard';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], label: 'or', keys2: ['/'], desc: 'Focus global search' },
  { keys: ['Ctrl', 'Shift', 'L'], desc: 'Lock session / start manual lock' },
  { keys: ['Ctrl', 'Shift', 'P'], desc: 'Toggle Privacy Shield' },
  { keys: ['Ctrl', 'Z'], desc: 'Undo last destructive action (undo toasts)' },
  { keys: ['Esc'], desc: 'Close any modal / clear PIN entry' },
  { keys: ['Enter'], desc: 'Submit forms (login, create task, PIN)' },
  { keys: ['0–9'], desc: 'Type security PIN on the lock screen' },
  { keys: ['?'], desc: 'Show this shortcut help' }
];

export default function KeyboardShortcutsModal({ isOpen, onClose }) {
  const panelRef = useModalKeyboard({ isOpen, onClose });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div ref={panelRef} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 p-0.5">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Keyboard className="w-4.5 h-4.5 text-cyan-400" />
              </div>
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">Keyboard Shortcuts</h2>
              <p className="text-[11px] text-slate-400">Work faster — hands on the keyboard.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shortcut list */}
        <div className="p-4 space-y-1.5 max-h-[60vh] overflow-y-auto">
          {SHORTCUTS.map((s, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/50 border border-slate-800/60">
              <span className="text-xs text-slate-300 flex items-center space-x-1.5">
                {s.desc === 'Focus global search' && <Search className="w-3 h-3 text-cyan-400" />}
                {s.desc.startsWith('Lock') && <Lock className="w-3 h-3 text-amber-400" />}
                {s.desc.startsWith('Toggle Privacy') && <Eye className="w-3 h-3 text-purple-400" />}
                {s.desc.startsWith('Undo') && <Undo2 className="w-3 h-3 text-emerald-400" />}
                {s.desc.startsWith('Close') && <ArrowLeftRight className="w-3 h-3 text-rose-400" />}
                {s.desc.startsWith('Submit') && <CornerDownLeft className="w-3 h-3 text-slate-400" />}
                <span>{s.desc}</span>
              </span>
              <span className="flex items-center space-x-1">
                {s.keys.map((k, j) => (
                  <React.Fragment key={j}>
                    <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded-md text-[10px] font-mono text-cyan-300">{k}</kbd>
                    {j < s.keys.length - 1 && <span className="text-[10px] text-slate-500">+</span>}
                  </React.Fragment>
                ))}
                {s.label && (
                  <>
                    <span className="text-[10px] text-slate-500 mx-0.5">{s.label}</span>
                    {s.keys2.map((k, j) => (
                      <kbd key={j} className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded-md text-[10px] font-mono text-cyan-300">{k}</kbd>
                    ))}
                  </>
                )}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <span className="text-[10px] text-slate-500">Shortcuts are disabled while typing in a field.</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-all"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
