import React from 'react';
import { Settings, Cpu, Shield, Key, CheckCircle2, Zap, ShieldCheck, Sliders } from 'lucide-react';
import { maskApiKey } from '../../utils/securityUtils';

export default function SettingsHubModule({ isPrivacyMode, onOpenSecurityCenter }) {
  return (
    <div className="space-y-6">
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Settings className="w-5 h-5 text-cyan-400" />
            <span>Resource & API Settings Hub</span>
          </h1>
          <p className="text-xs text-slate-400">Manage GSC, GA4 integrations, OpenAI token budgets, and privacy shield parameters.</p>
        </div>

        <div className="flex items-center space-x-3">
          {onOpenSecurityCenter && (
            <button
              onClick={onOpenSecurityCenter}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 rounded-xl text-xs font-bold transition-all shadow-lg shadow-cyan-500/5"
            >
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span>Open Security Center</span>
            </button>
          )}

          <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-mono">
            AES-256 Gateways Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
            <Key className="w-4 h-4 text-cyan-400" />
            <span>Connected Integrations & Service Keys</span>
          </h2>

          <div className="space-y-3">
            <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-200">Google Search Console API</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {maskApiKey('gsc-oauth-service-account@tnai.iam.gserviceaccount.com', isPrivacyMode)}
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full font-bold">Connected</span>
            </div>

            <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-200">Google Analytics 4 (GA4)</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Measurement ID: {maskApiKey('G-TN998877XX', isPrivacyMode)}
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full font-bold">Connected</span>
            </div>

            <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-200">n8n Workflow Engine</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Webhook Endpoint: {maskApiKey('https://n8n.tnai.os/webhook/seo-audit', isPrivacyMode)}
                </div>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2.5 py-0.5 rounded-full font-bold">Connected</span>
            </div>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>AI Token Credit Gauges & Security Limits</span>
          </h2>

          <div className="space-y-3">
            <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200">OpenAI GPT-4 Token Budget</span>
                <span className="font-mono text-cyan-400 font-bold">428,100 / 1,000,000</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="bg-gradient-to-r from-cyan-500 to-purple-500 h-full w-[42%] rounded-full"></div>
              </div>
            </div>

            <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200">Playwright Headless Crawl Pool</span>
                <span className="font-mono text-emerald-400 font-bold">8 / 10 Workers Idle</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="bg-emerald-400 h-full w-[80%] rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
