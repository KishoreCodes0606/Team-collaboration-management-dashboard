import React, { memo } from 'react';

// Shared hero banner at the top of the role dashboards: avatar on the left,
// eyebrow + title + subtitle next to it, and a right-side slot for action
// buttons or info panels. `children` render below the main row (e.g. the team
// member's workspace progress bar). `decor` is an optional absolutely-positioned
// decorative layer (e.g. the super user's globe). Class props default to the
// common gradient banner; pass overrides per dashboard.
// Memoized: re-renders only when its props actually change.
const DashboardHero = memo(function DashboardHero({
  avatar,
  eyebrow,
  eyebrowIcon: EyebrowIcon,
  eyebrowClass = 'text-xs text-cyan-400 font-semibold uppercase tracking-wider flex items-center space-x-2 mb-1',
  title,
  titleClass = 'text-2xl sm:text-3xl font-extrabold text-white tracking-tight',
  subtitle,
  right,
  className = 'relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/80 border border-slate-800 p-6 sm:p-8 shadow-2xl',
  glowClass = 'w-1/3 bg-gradient-to-l from-cyan-500/10 to-transparent',
  decor,
  children
}) {
  return (
    <div className={className}>
      {decor}
      <div className={`absolute right-0 top-0 bottom-0 ${glowClass} pointer-events-none`}></div>
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          {avatar}
          <div>
            <div className={eyebrowClass}>
              {EyebrowIcon && <EyebrowIcon className="w-4 h-4" />}
              <span>{eyebrow}</span>
            </div>
            <h1 className={titleClass}>{title}</h1>
            {subtitle}
          </div>
        </div>
        {right}
      </div>
      {children}
    </div>
  );
});

export default DashboardHero;
