import React, { memo } from 'react';

// Shared severity badge: color-codes an audit event type the same way in every
// surface (CRITICAL=rose, WARNING=amber, SUCCESS=emerald, INFO=slate).
const SEVERITY_CLASSES = {
  CRITICAL: 'bg-rose-500/20 text-rose-400 border border-rose-500/30',
  WARNING: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  SUCCESS: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
  INFO: 'bg-slate-800 text-slate-300 border border-slate-700'
};

export function SeverityBadge({ severity, label, className }) {
  return (
    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${SEVERITY_CLASSES[severity] || SEVERITY_CLASSES.INFO} ${className || ''}`}>
      {label ?? severity ?? 'INFO'}
    </span>
  );
}

// Maps a raw Firestore auditLogs eventType to a severity (Security Center feed).
export const eventSeverity = (eventType) => {
  if (eventType === 'pin_verify_fail') return 'CRITICAL';
  if (eventType === 'lock') return 'WARNING';
  if (eventType === 'pin_verify_success' || eventType === 'unlock') return 'SUCCESS';
  return 'INFO';
};

const fmtFeedTime = (ts) => (ts?.toDate ? ts.toDate().toLocaleString() : '—');
const fmtStreamTime = (ts) => (typeof ts === 'string' ? ts.split(' ')[1] || ts : ts);

// One scrollable audit feed, two shapes:
//   variant "stream" — the live audit panel (mapped logs: {timestamp,type,action,details})
//   variant "feed"   — the Security Center tab (raw logs: {eventType,detail,actorUid,createdAt})
// Memoized: the audit panels re-render on every log write / state change.
const AuditLogStream = memo(function AuditLogStream({ logs, variant = 'stream', emptyText, maxHeight = 'max-h-[460px]' }) {
  const list = logs || [];

  if (variant === 'feed') {
    return (
      <div className={`${maxHeight} overflow-y-auto space-y-2 pr-1`}>
        {list.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">{emptyText || 'No security audit logs found matching criteria.'}</div>
        ) : (
          list.map((log) => (
            <div
              key={log.id}
              className="bg-slate-950/70 border border-slate-800/80 p-3 rounded-xl flex items-start justify-between text-xs hover:border-slate-700 transition-all"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <SeverityBadge severity={eventSeverity(log.eventType)} label={log.eventType || 'event'} />
                  <span className="font-bold text-slate-200 truncate max-w-[200px]">{log.detail || log.eventType}</span>
                </div>
                <p className="text-slate-500 text-[10px] font-mono truncate max-w-[220px]">uid: {log.actorUid}</p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <div className="text-[10px] text-slate-400 font-mono">{fmtFeedTime(log.createdAt)}</div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  // "stream" — compact live panel
  return (
    <div className={`flex-1 overflow-y-auto space-y-3 pr-1 ${maxHeight}`}>
      {list.length > 0 ? (
        list.map((log, i) => (
          <div key={log.id || i} className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl border-l-2 border-l-slate-700">
            <div className="flex items-start justify-between">
              <span className="text-[10px] text-emerald-400 font-mono">{fmtStreamTime(log.timestamp)}</span>
              <SeverityBadge severity={log.type} label={log.type} />
            </div>
            <div className="text-[11px] font-bold text-slate-200 mt-1">{log.action}</div>
            <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{log.details}</div>
          </div>
        ))
      ) : (
        <div className="text-xs text-slate-500 font-mono text-center mt-10">{emptyText || 'No recent audit logs detected.'}</div>
      )}
    </div>
  );
});

export default AuditLogStream;
