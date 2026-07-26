import React, { useState } from 'react';
import { Link as LinkIcon, Filter, ExternalLink, CheckCircle2, Search } from 'lucide-react';

export default function BacklinkFinderModule() {
  const [minDa, setMinDa] = useState(40);

  const prospects = [
    { domain: "techcrunch.com", da: 92, relevance: 98, status: "Contacted", spamScore: "1%" },
    { domain: "smashingmagazine.com", da: 88, relevance: 94, status: "Opportunity", spamScore: "0%" },
    { domain: "hackernoon.com", da: 78, relevance: 91, status: "Acquired", spamScore: "2%" },
    { domain: "dev.to", da: 82, relevance: 86, status: "Acquired", spamScore: "1%" },
    { domain: "dzone.com", da: 74, relevance: 80, status: "Opportunity", spamScore: "1%" }
  ];

  const filtered = prospects.filter(p => p.da >= minDa);

  return (
    <div className="space-y-6">
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <LinkIcon className="w-5 h-5 text-emerald-400" />
            <span>Backlink Prospecting Agent</span>
          </h1>
          <p className="text-xs text-slate-400">Discover domain authority 40+ backlink targets and manage outreach status.</p>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-400">Min Domain Authority (DA):</span>
          <select 
            value={minDa}
            onChange={(e) => setMinDa(Number(e.target.value))}
            className="bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-1.5 focus:outline-none"
          >
            <option value={40}>DA 40+</option>
            <option value={60}>DA 60+</option>
            <option value={80}>DA 80+</option>
          </select>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-4 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
              <th className="py-3 px-3">Target Domain</th>
              <th className="py-3 px-3">Domain Authority (DA)</th>
              <th className="py-3 px-3">Relevance Match</th>
              <th className="py-3 px-3">Spam Score</th>
              <th className="py-3 px-3">Outreach Status</th>
              <th className="py-3 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filtered.map((item, idx) => (
              <tr key={idx} className="hover:bg-slate-800/30 transition-all">
                <td className="py-3 px-3 font-semibold text-slate-200 flex items-center space-x-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{item.domain}</span>
                </td>
                <td className="py-3 px-3 font-mono font-bold text-emerald-400">{item.da}</td>
                <td className="py-3 px-3 font-mono text-cyan-300">{item.relevance}%</td>
                <td className="py-3 px-3 text-slate-400">{item.spamScore}</td>
                <td className="py-3 px-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.status === 'Acquired' ? 'bg-emerald-500/20 text-emerald-400' :
                    item.status === 'Contacted' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-cyan-500/20 text-cyan-400'
                  }`}>
                    {item.status}
                  </span>
                </td>
                <td className="py-3 px-3 text-right">
                  <button className="bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium text-xs px-2.5 py-1 rounded-lg border border-slate-700">
                    Send AI Outreach Email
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
