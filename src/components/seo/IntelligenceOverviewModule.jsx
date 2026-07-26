import React, { useState } from 'react';
import { 
  Cpu, 
  Sparkles, 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Globe, 
  Search, 
  FileText, 
  Link as LinkIcon, 
  RefreshCw,
  Zap,
  Layers,
  ArrowUpRight
} from 'lucide-react';

export default function IntelligenceOverviewModule({ onRunQuickAudit }) {
  const [isCrawling, setIsCrawling] = useState(false);
  const [domainUrl, setDomainUrl] = useState('https://tn-ai-os-seo.com');
  const [crawlComplete, setCrawlComplete] = useState(false);

  const handleRunAudit = () => {
    setIsCrawling(true);
    setCrawlComplete(false);
    setTimeout(() => {
      setIsCrawling(false);
      setCrawlComplete(true);
    }, 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-950 via-slate-900 to-purple-950 border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 px-3 py-1 rounded-full text-xs font-semibold">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>Central AI Intelligence Orchestrator</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              TN AI OS — Intelligence Overview
            </h1>
            <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
              Unified real-time telemetry from 6 autonomous AI agents checking DOM technical health, keyword clustering, content generation, and rank volatility.
            </p>
          </div>

          {/* Quick Domain Audit Runner */}
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl sm:w-80 space-y-3 shadow-xl">
            <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span>Quick Domain Audit</span>
              <span className="text-[10px] text-emerald-400 font-mono">Playwright v1.42</span>
            </div>
            <div className="flex items-center space-x-2">
              <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
              <input 
                type="text" 
                value={domainUrl}
                onChange={(e) => setDomainUrl(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <button
              onClick={handleRunAudit}
              disabled={isCrawling}
              className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCrawling ? 'animate-spin' : ''}`} />
              <span>{isCrawling ? 'Crawling Playwright DOM...' : 'Run Autonomous AI Audit'}</span>
            </button>

            {crawlComplete && (
              <div className="text-[11px] text-emerald-400 bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 text-center font-medium">
                ✓ Playwright Crawl Complete! 84% Health Score.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Primary SEO Telemetry Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Health Score */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Overall Site Health</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-emerald-400 font-mono">84%</span>
            <span className="text-xs text-emerald-400 font-semibold">↑ +3%</span>
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
            <div className="bg-emerald-400 h-full w-[84%] rounded-full"></div>
          </div>
          <div className="text-[10px] text-slate-400">12 Technical Issues Detected</div>
        </div>

        {/* Organic Keywords */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Tracked Keywords</span>
            <Search className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-white font-mono">1,482</span>
            <span className="text-xs text-cyan-400 font-semibold">Top 3: 42</span>
          </div>
          <div className="text-[10px] text-cyan-300 font-mono">Commercial Intent: 64%</div>
        </div>

        {/* Backlink Authority */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Domain Authority (DA)</span>
            <LinkIcon className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-purple-400 font-mono">68 / 100</span>
          </div>
          <div className="text-[10px] text-slate-400">342 High Quality Backlinks</div>
        </div>

        {/* Content SEO Score */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>AI Content Quality</span>
            <FileText className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-amber-400 font-mono">94 / 100</span>
          </div>
          <div className="text-[10px] text-amber-400 font-medium">Authority & Technical Tone</div>
        </div>
      </div>

      {/* Real-time AI Agent Recommendations */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span>Real-Time Autonomous AI Recommendations</span>
            </h2>
            <p className="text-xs text-slate-400">Generated by 6 specialized AI Agent modules operating across your codebase.</p>
          </div>
          <span className="text-xs bg-slate-900 border border-slate-800 text-cyan-300 font-mono px-3 py-1 rounded-xl">
            Live Strategy Matrix
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-cyan-300 flex items-center space-x-1.5">
                <Globe className="w-4 h-4 text-cyan-400" />
                <span>Technical DOM Optimization</span>
              </span>
              <span className="bg-rose-500/20 text-rose-300 text-[10px] px-2 py-0.5 rounded-full font-bold">High Priority</span>
            </div>
            <p className="text-xs text-slate-300">
              DOM Shift (CLS: 0.28) detected on homepage hero image. Compress banner webp assets and add explicit aspect-ratio attributes to pass Core Web Vitals.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-purple-300 flex items-center space-x-1.5">
                <Search className="w-4 h-4 text-purple-400" />
                <span>Keyword Cluster Opportunity</span>
              </span>
              <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Medium Priority</span>
            </div>
            <p className="text-xs text-slate-300">
              High commercial intent cluster identified: "Autonomous SEO Agent for React". Monthly volume: 18,400 searches. Create targeted landing page.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-emerald-300 flex items-center space-x-1.5">
                <LinkIcon className="w-4 h-4 text-emerald-400" />
                <span>Backlink Outreach Prospecting</span>
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Opportunity</span>
            </div>
            <p className="text-xs text-slate-300">
              Discovered 14 tech publication domains with DA &gt; 75 looking for AI SEO case studies. Automated outreach template generated.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-2 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-amber-300 flex items-center space-x-1.5">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>SERP Volatility Alert</span>
              </span>
              <span className="bg-cyan-500/20 text-cyan-300 text-[10px] px-2 py-0.5 rounded-full font-bold font-mono">+4 Shifts</span>
            </div>
            <p className="text-xs text-slate-300">
              Rankings for "Flask AI SEO REST API" jumped from position #8 to #2 following recent content refresh.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
