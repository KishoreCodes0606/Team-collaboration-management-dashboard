import React from 'react';
import { Shield, TrendingUp, AlertCircle, Zap, ExternalLink } from 'lucide-react';

export default function CompetitorAnalysisModule() {
  const competitors = [
    { domain: "semrush-competitor.com", organicKeywords: "45.2K", overlapScore: "68%", vulnerabilityScore: "Medium" },
    { domain: "ahrefs-alternative.io", organicKeywords: "32.1K", overlapScore: "54%", vulnerabilityScore: "High" },
    { domain: "moz-seosoft.com", organicKeywords: "18.9K", overlapScore: "42%", vulnerabilityScore: "Low" }
  ];

  return (
    <div className="space-y-6">
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Shield className="w-5 h-5 text-rose-400" />
            <span>Competitor Gap Intelligence Agent</span>
          </h1>
          <p className="text-xs text-slate-400">Benchmark targeted domain gaps, keyword overlap, and vulnerability scores.</p>
        </div>

        <span className="text-xs bg-rose-500/10 text-rose-300 border border-rose-500/20 px-3 py-1.5 rounded-xl font-mono">
          3 Market Competitors Tracked
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {competitors.map((c, i) => (
          <div key={i} className="glass-card p-5 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-100 flex items-center space-x-1">
                <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                <span>{c.domain}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                c.vulnerabilityScore === 'High' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
              }`}>
                {c.vulnerabilityScore} Vulnerability
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 text-[10px]">Keywords:</span>
                <div className="font-bold text-cyan-300">{c.organicKeywords}</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Overlap:</span>
                <div className="font-bold text-purple-300">{c.overlapScore}</div>
              </div>
            </div>

            <button className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium text-xs rounded-xl border border-slate-700">
              Run Content Gap Audit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
