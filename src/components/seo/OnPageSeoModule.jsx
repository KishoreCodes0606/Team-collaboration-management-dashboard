import React, { useState } from 'react';
import { Zap, Sparkles, CheckCircle2, RefreshCw, FileText, Code } from 'lucide-react';

export default function OnPageSeoModule() {
  const [titleTag, setTitleTag] = useState('TN AI OS — Autonomous SEO Platform for Teams');
  const [metaDesc, setMetaDesc] = useState('TN AI OS consolidates website audits, keyword clustering, content generation, and rank tracking into one dark-mode multi-agent AI dashboard.');
  const [isRewriting, setIsRewriting] = useState(false);

  const handleRewrite = () => {
    setIsRewriting(true);
    setTimeout(() => {
      setTitleTag('⚡ TN AI OS | Autonomous SEO Intelligence & Team Collaboration OS');
      setMetaDesc('Automate technical DOM audits, keyword intent clusters, GPT-4 blog generation, and rank tracking inside a unified dark-mode SaaS dashboard.');
      setIsRewriting(false);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <span>On-Page SEO Optimization Agent (`SEO_WRITER_04`)</span>
          </h1>
          <p className="text-xs text-slate-400">
            Live DOM tag checklist and 1-click AI prompt rewrites for Meta Titles and Descriptions.
          </p>
        </div>

        <button
          onClick={handleRewrite}
          disabled={isRewriting}
          className="bg-gradient-to-r from-amber-500 to-cyan-500 hover:from-amber-400 hover:to-cyan-400 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-lg flex items-center space-x-1.5"
        >
          <Sparkles className={`w-4 h-4 ${isRewriting ? 'animate-spin' : ''}`} />
          <span>{isRewriting ? 'Generating Rewrites...' : '1-Click AI Title & Meta Rewrite'}</span>
        </button>
      </div>

      {/* Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
            <label className="block text-xs font-bold text-slate-200">Page Title Tag (Recommended length: 50-60 chars)</label>
            <input 
              type="text"
              value={titleTag}
              onChange={(e) => setTitleTag(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
            />
            <div className="flex justify-end text-[10px] text-slate-400">
              Length: {titleTag.length} chars
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
            <label className="block text-xs font-bold text-slate-200">Meta Description (Recommended length: 140-160 chars)</label>
            <textarea
              rows={3}
              value={metaDesc}
              onChange={(e) => setMetaDesc(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none font-mono"
            />
            <div className="flex justify-end text-[10px] text-slate-400">
              Length: {metaDesc.length} chars
            </div>
          </div>
        </div>

        {/* Live SERP Snippet Preview */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider text-slate-400">Google SERP Preview</h3>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400 flex items-center space-x-1">
              <span>tn-ai-os-seo.com</span>
              <span>›</span>
              <span>on-page</span>
            </div>
            <div className="text-sm font-bold text-blue-400 hover:underline cursor-pointer">
              {titleTag}
            </div>
            <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
              {metaDesc}
            </p>
          </div>

          <div className="pt-2 text-center text-xs">
            <span className="text-emerald-400 font-bold">On-Page Score: 96 / 100 🏆</span>
          </div>
        </div>
      </div>
    </div>
  );
}
