import React, { memo } from 'react';

// Shared section header: icon + title on the left (with an optional `right`
// slot for badges/buttons at the far end) and an optional subtitle line below.
// Defaults match the dashboard panel style (small uppercase title, mb-4 row);
// override titleClass/className/subtitleClass per dashboard or admin view.
// Memoized: used inside panels that re-render with every state change.
const SectionHeader = memo(function SectionHeader({
  icon: Icon,
  iconClass = 'text-cyan-400',
  iconSize = 'w-5 h-5',
  title,
  titleClass = 'text-sm font-bold text-slate-100 uppercase tracking-widest',
  right,
  subtitle,
  subtitleClass = 'text-xs text-slate-400',
  // undefined -> mb-4; pass "" for a bare row (parent spacing handles it)
  className
}) {
  return (
    <div className={className === undefined ? 'mb-4' : className}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {Icon && <Icon className={`${iconSize} ${iconClass}`} />}
          <h2 className={titleClass}>{title}</h2>
        </div>
        {right}
      </div>
      {subtitle && <p className={subtitleClass}>{subtitle}</p>}
    </div>
  );
});

export default SectionHeader;
