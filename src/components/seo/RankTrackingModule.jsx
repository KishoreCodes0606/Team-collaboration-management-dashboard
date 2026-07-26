import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function RankTrackingModule() {
  const trendData = [
    { day: "Day 1", rank: 14 },
    { day: "Day 5", rank: 12 },
    { day: "Day 10", rank: 8 },
    { day: "Day 15", rank: 5 },
    { day: "Day 20", rank: 3 },
    { day: "Day 25", rank: 2 },
    { day: "Day 30", rank: 1 }
  ];

  const rankings = [
    { keyword: "autonomous ai seo agent", position: 1, change: "+3", volume: "18,400", url: "/blog/autonomous-seo" },
    { keyword: "react tailwind seo dashboard", position: 2, change: "+6", volume: "9,200", url: "/dashboard" },
    { keyword: "flask python dom crawler playwright", position: 4, change: "-1", volume: "14,100", url: "/audit-engine" },
    { keyword: "n8n postgresql seo workflow", position: 3, change: "+2", volume: "12,500", url: "/n8n-automation" }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <span>SERP Volatility & Rank Tracking Agent</span>
          </h1>
          <p className="text-xs text-slate-400">30-day SERP position logs and automated rank movement telemetry.</p>
        </div>

        <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-mono font-bold">
          Top #1 Rankings: 12 Keywords
        </span>
      </div>

      {/* Chart */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-100">30-Day SERP Position Trend (Target: Position #1)</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
              <YAxis reversed domain={[1, 20]} stroke="#64748b" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
              <Area type="monotone" dataKey="rank" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.2} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Rankings Table */}
      <div className="glass-panel rounded-3xl p-4 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
              <th className="py-3 px-3">Tracked Keyword</th>
              <th className="py-3 px-3">Google Position</th>
              <th className="py-3 px-3">30-Day Shift</th>
              <th className="py-3 px-3">Monthly Volume</th>
              <th className="py-3 px-3">Target Landing Page</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {rankings.map((r, i) => (
              <tr key={i} className="hover:bg-slate-800/30 transition-all">
                <td className="py-3 px-3 font-semibold text-slate-200">{r.keyword}</td>
                <td className="py-3 px-3 font-mono font-black text-cyan-400">#{r.position}</td>
                <td className="py-3 px-3">
                  <span className={`flex items-center space-x-0.5 font-bold ${
                    r.change.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {r.change.startsWith('+') ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                    <span>{r.change}</span>
                  </span>
                </td>
                <td className="py-3 px-3 text-slate-300 font-mono">{r.volume}</td>
                <td className="py-3 px-3 text-cyan-400 font-mono text-[11px]">{r.url}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
