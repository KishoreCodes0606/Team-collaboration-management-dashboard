import React, { useState } from 'react';
import { Globe, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Zap, Cpu, Code2, ShieldAlert } from 'lucide-react';

export default function WebsiteAuditModule() {
  const [url, setUrl] = useState('https://tn-ai-os-seo.com/blog');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditDone, setAuditDone] = useState(true);

  const handleRunAudit = () => {
    setIsAuditing(true);
    setAuditDone(false);
    setTimeout(() => {
      setIsAuditing(false);
      setAuditDone(true);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Globe className="w-5 h-5 text-cyan-400" />
            <span>Technical DOM & Website Audit Engine</span>
          </h1>
          <p className="text-xs text-slate-400">
            Playwright & BeautifulSoup DOM parsing, Core Web Vitals telemetry, and automated fix recommendations.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <input 
            type="text" 
            value={url} 
            onChange={(e) => setUrl(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 w-64"
          />
          <button
            onClick={handleRunAudit}
            disabled={isAuditing}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center space-x-1.5 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isAuditing ? 'animate-spin' : ''}`} />
            <span>{isAuditing ? 'Auditing...' : 'Run Audit'}</span>
          </button>
        </div>
      </div>

      {/* Core Web Vitals Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* LCP */}
        <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 bg-emerald-950/10">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>LCP (Largest Contentful Paint)</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">GOOD</span>
          </div>
          <div className="text-3xl font-black text-emerald-400 font-mono">1.4s</div>
          <div className="text-[10px] text-slate-400 mt-1">Target &lt; 2.5s (Playwright benchmark)</div>
        </div>

        {/* FID */}
        <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 bg-emerald-950/10">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>FID (First Input Delay)</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">GOOD</span>
          </div>
          <div className="text-3xl font-black text-emerald-400 font-mono">12ms</div>
          <div className="text-[10px] text-slate-400 mt-1">Target &lt; 100ms</div>
        </div>

        {/* CLS */}
        <div className="glass-card p-5 rounded-2xl border border-amber-500/30 bg-amber-950/10">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-1">
            <span>CLS (Cumulative Layout Shift)</span>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-bold">NEEDS IMPROVEMENT</span>
          </div>
          <div className="text-3xl font-black text-amber-400 font-mono">0.18</div>
          <div className="text-[10px] text-slate-400 mt-1">Target &lt; 0.10</div>
        </div>
      </div>

      {/* DOM Issues & Fix Checklist */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
        <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <span>Technical DOM Checklist & AI Auto-Fixes</span>
        </h2>

        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-rose-500/30 flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-100 text-sm">3 Images Missing ALT Attributes</h3>
                <p className="text-slate-400 mt-0.5">Images `/assets/hero.jpg`, `/assets/chart.png` missing descriptive alt tags.</p>
                <div className="mt-2 text-[11px] text-cyan-400 font-mono bg-slate-950 p-2 rounded-lg border border-slate-800">
                  AI Fix Suggestion: alt="TN AI OS Autonomous SEO Intelligence Dashboard Mockup"
                </div>
              </div>
            </div>
            <button className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl transition-all shrink-0">
              Apply 1-Click AI Fix
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-amber-500/30 flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-100 text-sm">Render Blocking CSS Stylesheets</h3>
                <p className="text-slate-400 mt-0.5">Font stylesheets causing 340ms delay on main paint thread.</p>
              </div>
            </div>
            <button className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-xl transition-all shrink-0">
              Optimize Link Rel
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-emerald-500/30 flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-100 text-sm">Title Tag & Meta Description Verified</h3>
                <p className="text-slate-400 mt-0.5">58 characters title tag length optimal. Meta description contains target keyword.</p>
              </div>
            </div>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/20 px-2.5 py-1 rounded-full font-bold">Passed</span>
          </div>
        </div>
      </div>
    </div>
  );
}
