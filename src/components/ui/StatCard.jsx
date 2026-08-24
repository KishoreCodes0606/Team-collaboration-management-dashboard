import React, { memo } from 'react';

// Shared key-metric card used across the role dashboards (super user, project
// manager, team member). One card = a label row (with optional icon on the
// right) + a big value (with optional muted suffix) + an optional footer note.
// Class props default to the common dashboard style; pass overrides to keep a
// dashboard's distinct look (e.g. the super user's uppercase telemetry labels).
// Memoized: these render in grids and re-render on every App state change.
const StatCard = memo(function StatCard({
  label,
  value,
  suffix,
  icon: Icon,
  iconClass = 'text-cyan-400',
  labelClass = 'text-xs text-slate-400 font-medium mb-2',
  valueClass = 'text-white',
  footer,
  footerClass = 'text-[10px] text-slate-400 mt-1',
  className = 'glass-card p-4 rounded-2xl border border-slate-800',
  onClick,
  title
}) {
  return (
    <div
      title={title}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e);
        }
      } : undefined}
      className={`${className} ${onClick ? 'cursor-pointer hover:border-cyan-500/50 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500/40' : ''}`}
    >
      <div className={`flex items-center justify-between ${labelClass}`}>
        <span>{label}</span>
        {Icon && <Icon className={`w-4 h-4 ${iconClass}`} />}
      </div>
      <div className={`text-2xl font-black ${valueClass}`}>
        {value}
        {suffix && <span className="text-sm text-slate-500 ml-1">{suffix}</span>}
      </div>
      {footer && <div className={footerClass}>{footer}</div>}
    </div>
  );
});

export default StatCard;
