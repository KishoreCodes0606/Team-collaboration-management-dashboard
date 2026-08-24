import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, Lock, KeyRound, LogOut, AlertCircle } from 'lucide-react';
import { callVerifyPin } from '../services/securityService';

export default function LockScreenModal({ 
  isLocked, 
  onUnlock, 
  currentUser, 
  onLogout,
  lockReason
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const overlayRef = useRef(null);

  useEffect(() => {
    if (isLocked) {
      setPin('');
      setError('');
      // Focus the overlay so typing digits works IMMEDIATELY — without focus,
      // the keypad's onKeyDown never fires and keyboard PIN entry silently does
      // nothing until the user clicks the screen first.
      setTimeout(() => overlayRef.current?.focus(), 50);
    }
  }, [isLocked]);

  if (!isLocked) return null;

  const handleKeyPress = (digit) => {
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      setError('');
      if (newPin.length === 4) {
        verifyPin(newPin);
      }
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  const verifyPin = async (enteredPin) => {
    setIsVerifying(true);
    try {
      const result = await callVerifyPin(enteredPin);
      if (result.success) {
        onUnlock();
      } else {
        const remaining = result.attemptsRemaining;
        setError(`Invalid PIN. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`);
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setPin('');
      }
    } catch (e) {
      if (e.code === 'security/too-many-attempts') {
        setError('Too many failed attempts. Try again in 10 minutes.');
      } else if (e.code === 'security/no-pin') {
        setError('No PIN set. Please set a PIN in Security Center first.');
      } else {
        setError('Verification failed. Please try again.');
      }
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setPin('');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key >= '0' && e.key <= '9') {
      handleKeyPress(e.key);
    } else if (e.key === 'Backspace') {
      handleBackspace();
    } else if (e.key === 'Escape') {
      handleClear();
    }
  };

  return (
    <div 
      ref={overlayRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 bg-[#04070d]/95 backdrop-blur-3xl flex flex-col items-center justify-center p-4 select-none outline-none animate-in fade-in duration-300"
    >
      {/* Ambient Cyberpunk Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className={`w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative z-10 text-center backdrop-blur-2xl transition-transform ${shake ? 'animate-shake border-red-500/80 shadow-red-500/20' : ''}`}>
        
        {/* Lock Icon Banner */}
        <div className="relative inline-block">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 p-0.5 shadow-2xl shadow-cyan-500/30 mx-auto">
            <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center">
              <Lock className="w-10 h-10 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <span className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 p-1 rounded-full text-xs shadow-md">
            <ShieldAlert className="w-4 h-4" />
          </span>
        </div>

        {/* User Card & Lock Status */}
        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center justify-center space-x-2">
            <span>{lockReason === 'break' ? 'On a Break ☕' : 'Session Locked'}</span>
          </h2>
          <p className="text-xs text-slate-400">
            {lockReason === 'break'
              ? 'You\'re on a real break — the attendance clock is paused and this time is recorded as break, excluded from working hours. Unlock when you\'re back.'
              : lockReason === 'auto'
                ? 'Auto-locked after inactivity (security only). This time is NOT counted as a break — you may have been working in other apps.'
                : 'Privacy & Security Lock Active. Enter PIN to resume dashboard access.'}
          </p>

          <div className="pt-2 flex items-center justify-center space-x-3 bg-slate-950/80 border border-slate-800 p-3 rounded-2xl max-w-xs mx-auto">
            <img 
              src={currentUser?.photo} 
              alt={currentUser?.name} 
              className="w-10 h-10 rounded-xl object-cover object-top ring-2 ring-cyan-500/40"
            />
            <div className="text-left">
              <div className="text-xs font-bold text-slate-100">{currentUser?.name}</div>
              <div className="text-[10px] text-cyan-400 font-mono">{currentUser?.role}</div>
            </div>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* PIN Indicators */}
        <div className="flex items-center justify-center space-x-4 py-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                pin.length > idx
                  ? "bg-cyan-400 border-cyan-300 shadow-lg shadow-cyan-400/50 scale-110"
                  : "bg-slate-950 border-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Verifying indicator */}
        {isVerifying && (
          <div className="text-center text-xs text-cyan-400 font-mono animate-pulse">Verifying PIN…</div>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              disabled={isVerifying}
              onClick={() => handleKeyPress(num)}
              className="py-3 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-100 font-extrabold text-lg rounded-2xl transition-all shadow-md active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {num}
            </button>
          ))}
          <button
            disabled={isVerifying}
            onClick={handleClear}
            className="py-3 bg-slate-950/40 hover:bg-slate-800 border border-slate-800 text-slate-400 font-bold text-xs rounded-2xl transition-all disabled:opacity-40"
          >
            Clear
          </button>
          <button
            disabled={isVerifying}
            onClick={() => handleKeyPress('0')}
            className="py-3 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-100 font-extrabold text-lg rounded-2xl transition-all shadow-md active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            0
          </button>
          <button
            disabled={isVerifying}
            onClick={handleBackspace}
            className="py-3 bg-slate-950/40 hover:bg-slate-800 border border-slate-800 text-slate-400 font-bold text-xs rounded-2xl transition-all disabled:opacity-40"
          >
            ⌫
          </button>
        </div>

        {/* Bottom Actions */}
        <div className="pt-2 flex flex-col space-y-3">
          <div className="flex items-center justify-between text-xs px-2">
            <button
              onClick={() => setShowHint(!showHint)}
              className="text-slate-400 hover:text-cyan-400 flex items-center space-x-1 transition-all"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{showHint ? "Set a new PIN in Security Center after logging in." : "Forgot PIN?"}</span>
            </button>

            <span className="text-[10px] text-slate-500 font-mono">
              AES-256 Protected
            </span>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-950/90 border border-red-500/30 hover:bg-red-500/10 text-red-400 rounded-2xl text-xs font-bold transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>End Session & Return to Login</span>
          </button>
        </div>

      </div>
    </div>
  );
}
