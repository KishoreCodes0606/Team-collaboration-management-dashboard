import React, { useState } from 'react';
import { Search, Sparkles, Filter, TrendingUp, Layers, CheckCircle2, ArrowUpRight } from 'lucide-react';

export default function KeywordResearchModule() {
  const [seedKeyword, setSeedKeyword] = useState('Autonomous AI SEO Agent');
  const [activeIntent, setActiveIntent] = useState('All');

  const keywordsList = [
    { keyword: "autonomous ai seo agent", volume: 18400, kd: 34, intent: "Commercial", cluster: "AI Automation Tools", cpc: "$4.50" },
    { keyword: "react tailwind dark mode seo dashboard", volume: 9200, kd: 22, intent: "Commercial", cluster: "Frontend Architectures", cpc: "$3.20" },
    { keyword: "flask python playwright dom crawler", volume: 14100, kd: 45, intent: "Informational", cluster: "Technical Web Scraping", cpc: "$2.80" },
    { keyword: "buy ai seo automation platform lifetime", volume: 6800, kd: 58, intent: "Transactional", cluster: "SaaS Enterprise", cpc: "$8.90" },
    { keyword: "how to integrate n8n with postgresql for seo", volume: 12500, kd: 18, intent: "Informational", cluster: "Workflow Automation", cpc: "$1.90" },
    { keyword: "tn ai os login documentation", volume: 4300, kd: 10, intent: "Navigational", cluster: "Brand Search", cpc: "$0.50" }
  ];

  const filtered = keywordsList.filter(k => activeIntent === 'All' || k.intent === activeIntent);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Search className="w-5 h-5 text-purple-400" />
            <span>AI Keyword Discovery & Intent Clustering</span>
          </h1>
          <p className="text-xs text-slate-400">
            Discover high-intent organic keywords and group vector embeddings into content clusters.
          </p>
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text"
            value={seedKeyword}
            onChange={(e) => setSeedKeyword(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Intent Filters */}
      <div className="flex items-center space-x-2 text-xs">
        <span className="text-slate-400 font-medium">Search Intent:</span>
        {['All', 'Commercial', 'Informational', 'Transactional', 'Navigational'].map(intent => (
          <button
            key={intent}
            onClick={() => setActiveIntent(intent)}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
              activeIntent === intent
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {intent}
          </button>
        ))}
      </div>

      {/* Keywords Table */}
      <div className="glass-panel rounded-3xl p-4 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
              <th className="py-3 px-3">Keyword</th>
              <th className="py-3 px-3">Search Volume</th>
              <th className="py-3 px-3">KD %</th>
              <th className="py-3 px-3">Intent</th>
              <th className="py-3 px-3">AI Cluster</th>
              <th className="py-3 px-3">Est. CPC</th>
              <th className="py-3 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filtered.map((item, idx) => (
              <tr key={idx} className="hover:bg-slate-800/30 transition-all">
                <td className="py-3 px-3 font-semibold text-slate-200">{item.keyword}</td>
                <td className="py-3 px-3 font-mono font-bold text-cyan-400">{item.volume.toLocaleString()}</td>
                <td className="py-3 px-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.kd > 50 ? 'bg-rose-500/20 text-rose-400' :
                    item.kd > 30 ? 'bg-amber-500/20 text-amber-400' :
                    'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {item.kd}%
                  </span>
                </td>
                <td className="py-3 px-3">
                  <span className="bg-slate-800 text-purple-300 px-2.5 py-0.5 rounded-full text-[10px] font-semibold">
                    {item.intent}
                  </span>
                </td>
                <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">{item.cluster}</td>
                <td className="py-3 px-3 text-slate-300 font-mono">{item.cpc}</td>
                <td className="py-3 px-3 text-right">
                  <button className="bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all">
                    + Add to Content Brief
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
