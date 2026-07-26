import React from 'react';

export default function WatermarkOverlay({ isEnabled, currentUser }) {
  if (!isEnabled) return null;

  const watermarkText = `CONFIDENTIAL • TN AI SEO OS • ${currentUser?.name || 'Authorized User'} • ${new Date().toLocaleDateString()}`;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden select-none opacity-[0.035] flex flex-wrap justify-between items-start">
      {Array.from({ length: 24 }).map((_, i) => (
        <div 
          key={i} 
          className="p-8 text-xs font-mono font-bold tracking-widest text-slate-100 uppercase transform -rotate-45 whitespace-nowrap"
        >
          {watermarkText}
        </div>
      ))}
    </div>
  );
}
