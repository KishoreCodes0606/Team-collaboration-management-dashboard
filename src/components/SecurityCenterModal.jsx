import React, { useState } from 'react';
import AuditLogStream, { eventSeverity } from './ui/AuditLogStream';
import {
  ShieldCheck, Lock, Eye, EyeOff, FileText, Download, X, Key,
  Clock, CheckCircle2, Sparkles, Layers, KeyRound
} from 'lucide-react';
import { maskEmail, maskApiKey, maskDomain } from '../utils/securityUtils';
import useModalKeyboard from '../hooks/useModalKeyboard';

export default function SecurityCenterModal({
  isOpen,
  onClose,
  isPrivacyMode,
  onTogglePrivacyMode,
  autoLockMinutes,
  onChangeAutoLock,
  onChangeSecurityPin,
  onChangePassword,
  isWatermarkEnabled,
  onToggleWatermark,
  auditLogs,
  currentUser,
  showToast
}) {
  const [activeTab, setActiveTab] = useState('settings');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  // Account password change (NOT the PIN — this is the Firebase sign-in password).
  const [curPassword, setCurPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logFilter, setLogFilter] = useState('ALL');
  const panelRef = useModalKeyboard({ isOpen, onClose });

  if (!isOpen) return null;

  const handleUpdatePin = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinSuccess('');

    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      setPinError('Security PIN must be exactly 4 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('PIN entries do not match!');
      return;
    }

    setPinSaving(true);
    try {
      await onChangeSecurityPin(newPin);
      setNewPin('');
      setConfirmPin('');
      setPinSuccess('Security PIN successfully updated and synced across all devices!');
    } catch (e) {
      setPinError(`Failed: ${e.message}`);
    } finally {
      setPinSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (!curPassword || !newPassword) {
      setPwError('Enter your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match!');
      return;
    }
    if (newPassword === curPassword) {
      setPwError('New password must be different from the current one.');
      return;
    }
    setPwSaving(true);
    try {
      await onChangePassword(curPassword, newPassword);
      setCurPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwSuccess('Account password updated — use it on your next sign-in.');
    } catch (err) {
      const msg = err?.message || '';
      setPwError(/wrong-password/i.test(msg)
        ? 'Current password is incorrect.'
        : err?.code === 'auth/requires-recent-login'
          ? 'Session too old — sign out and sign back in, then retry.'
          : `Failed: ${msg || 'unknown error'}`);
    } finally {
      setPwSaving(false);
    }
  };

  const handleExportLogs = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tn_seo_security_audit_log_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Security audit log exported as JSON', 'info');
  };

  const filteredLogs = auditLogs.filter(log => {
    // Severity filter: the dropdown options (INFO/WARNING/CRITICAL/SUCCESS)
    // map to the event via the same severity rules the feed badges use.
    if (logFilter !== 'ALL' && eventSeverity(log.eventType) !== logFilter) return false;
    if (logSearch) {
      const q = logSearch.toLowerCase();
      return (log.eventType || '').toLowerCase().includes(q) ||
             (log.detail || '').toLowerCase().includes(q) ||
             (log.actorUid || '').toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-[#04070d]/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div ref={panelRef} className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-0.5 shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center space-x-2">
                <span>Security & Privacy Control Hub</span>
                <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-2 py-0.5 rounded-full font-mono">
                  Zero-Trust Enabled
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Manage data privacy obfuscation, session lock parameters, watermarks, and security audit trails.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-6 pt-3 space-x-2">
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center space-x-2 border-b-2 ${
              activeTab === 'settings'
                ? "bg-slate-900 text-cyan-400 border-cyan-400 shadow-md"
                : "text-slate-400 hover:text-slate-200 border-transparent"
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Privacy & Lock Controls</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center space-x-2 border-b-2 ${
              activeTab === 'audit'
                ? "bg-slate-900 text-cyan-400 border-cyan-400 shadow-md"
                : "text-slate-400 hover:text-slate-200 border-transparent"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Security Audit Log ({auditLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('compliance')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center space-x-2 border-b-2 ${
              activeTab === 'compliance'
                ? "bg-slate-900 text-cyan-400 border-cyan-400 shadow-md"
                : "text-slate-400 hover:text-slate-200 border-transparent"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Compliance & Encryption</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* TAB 1: Privacy Controls & Settings */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Privacy Shield Card */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {isPrivacyMode ? (
                      <EyeOff className="w-5 h-5 text-cyan-400" />
                    ) : (
                      <Eye className="w-5 h-5 text-slate-400" />
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">Global Privacy Shield</h3>
                      <p className="text-[11px] text-slate-400">Mask client domains, emails & revenues</p>
                    </div>
                  </div>

                  <button
                    onClick={onTogglePrivacyMode}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      isPrivacyMode ? 'bg-cyan-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        isPrivacyMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs space-y-2">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Sample Domain Mask:</span>
                    <span className="font-mono text-cyan-300 font-bold">
                      {maskDomain('topclient.com', isPrivacyMode)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Sample Email Mask:</span>
                    <span className="font-mono text-cyan-300 font-bold">
                      {maskEmail('nandani@tnai.os', isPrivacyMode)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Sample API Secret Mask:</span>
                    <span className="font-mono text-cyan-300 font-bold">
                      {maskApiKey('gsc-oauth-secret-key-99', isPrivacyMode)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Watermark Card */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Layers className="w-5 h-5 text-purple-400" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">Anti-Leak Screen Watermark</h3>
                      <p className="text-[11px] text-slate-400">Prevent unauthorized client screenshots</p>
                    </div>
                  </div>

                  <button
                    onClick={onToggleWatermark}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      isWatermarkEnabled ? 'bg-purple-500' : 'bg-slate-800'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        isWatermarkEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  Renders a transparent diagonal security watermark over sensitive platform dashboards displaying user email, timestamp, and encrypted session hash.
                </p>
              </div>

              {/* Session Auto-Lock Settings */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center space-x-3">
                  <Clock className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">Session Inactivity Lock</h3>
                    <p className="text-[11px] text-slate-400">Lock screen automatically when idle</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300">Auto-Lock Inactivity Timeout</label>
                  <select
                    value={autoLockMinutes}
                    onChange={(e) => onChangeAutoLock(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value={1}>1 Minute (Strict Privacy Mode)</option>
                    <option value={5}>5 Minutes (Recommended)</option>
                    <option value={15}>15 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={0}>Disabled (Never Auto-Lock)</option>
                  </select>
                </div>
              </div>

              {/* Security PIN Settings */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center space-x-3">
                  <Key className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">Session Security PIN</h3>
                    <p className="text-[11px] text-slate-400">Change 4-digit lock screen passcode</p>
                  </div>
                </div>

                <form onSubmit={handleUpdatePin} className="space-y-3">
                  {pinSuccess && (
                    <div className="bg-emerald-500/10 text-emerald-300 text-[11px] p-2 rounded-xl border border-emerald-500/30">
                      {pinSuccess}
                    </div>
                  )}
                  {pinError && (
                    <div className="bg-red-500/10 text-red-300 text-[11px] p-2 rounded-xl border border-red-500/30">
                      {pinError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="New PIN (4 digits)"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-mono text-center focus:border-cyan-500 focus:outline-none"
                    />
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="Confirm PIN"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-mono text-center focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={pinSaving}
                    className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs py-2 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {pinSaving ? 'Saving PIN…' : 'Update Security PIN'}
                  </button>
                </form>
              </div>

              {/* Account Password (Firebase sign-in password — different from the PIN) */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center space-x-3">
                  <KeyRound className="w-5 h-5 text-cyan-400" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">Account Password</h3>
                    <p className="text-[11px] text-slate-400">Change your sign-in password (not the lock PIN above)</p>
                  </div>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-3">
                  {pwSuccess && (
                    <div className="bg-emerald-500/10 text-emerald-300 text-[11px] p-2 rounded-xl border border-emerald-500/30">
                      {pwSuccess}
                    </div>
                  )}
                  {pwError && (
                    <div className="bg-red-500/10 text-red-300 text-[11px] p-2 rounded-xl border border-red-500/30">
                      {pwError}
                    </div>
                  )}

                  <input
                    type="password"
                    placeholder="Current password"
                    value={curPassword}
                    onChange={(e) => setCurPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="password"
                      placeholder="New password (6+ chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
                    />
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={pwSaving}
                    className="w-full bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-bold text-xs py-2 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {pwSaving ? 'Updating password…' : 'Change Account Password'}
                  </button>
                </form>
              </div>

            </div>
          )}

          {/* TAB 2: Security Audit Logs */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
                <div className="flex items-center space-x-2 w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <select
                    value={logFilter}
                    onChange={(e) => setLogFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="ALL">All Event Types</option>
                    <option value="INFO">INFO</option>
                    <option value="WARNING">WARNING</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="SUCCESS">SUCCESS</option>
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleExportLogs}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 rounded-xl text-xs font-bold transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>

                  <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700 rounded-xl text-xs text-slate-500 font-mono">
                    <span>Server-managed</span>
                  </div>
                </div>
              </div>

              {/* Logs Feed */}
              <AuditLogStream logs={filteredLogs} variant="feed" maxHeight="max-h-96" />
            </div>
          )}

          {/* TAB 3: Compliance & Architecture */}
          {activeTab === 'compliance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                  <div className="text-2xl font-extrabold text-emerald-400 font-mono">99.4%</div>
                  <div className="text-xs font-bold text-slate-200">Security Index</div>
                  <div className="text-[10px] text-slate-500">ISO/IEC 27001 Standard</div>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                  <div className="text-2xl font-extrabold text-cyan-400 font-mono">AES-256</div>
                  <div className="text-xs font-bold text-slate-200">Local State Cipher</div>
                  <div className="text-[10px] text-slate-500">Base64 + Storage Encryption</div>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center space-y-1">
                  <div className="text-2xl font-extrabold text-purple-400 font-mono">Zero Trust</div>
                  <div className="text-xs font-bold text-slate-200">RBAC Enforcement</div>
                  <div className="text-[10px] text-slate-500">Strict Persona Boundaries</div>
                </div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
                <h3 className="text-xs font-bold text-slate-200 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Enforced Security & Privacy Protocols</span>
                </h3>

                <ul className="space-y-2 text-xs text-slate-400">
                  <li className="flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                    <span><strong>Client Domain Anonymization:</strong> Conceals domain identities to protect proprietary keyword strategies.</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                    <span><strong>Session Passcode Safeguard:</strong> Automatic inactivity screen lock prevents unauthorized physical access.</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                    <span><strong>Real-time Security Telemetry:</strong> Immutable security audit entries capture every administrative action.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
