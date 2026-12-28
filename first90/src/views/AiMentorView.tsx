import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
  Settings,
} from 'lucide-react';
import type { AppStatePayload, Metrics, NavRoute, User, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, PageHeader } from '../components/UI';
import { SimpleMarkdown } from '../utils';

const PROMPTS = [
  'Prep me for my next manager 1:1',
  'Analyze my progress & flag any risks',
  'Recommend my highest-leverage activities this week',
  'Suggest early win ideas for my role',
  'Draft my Day 30/60/90 check-in summary',
  'How do I build confidence and beat imposter syndrome?',
];

export function AiMentorView({
  user,
  workspace,
  metrics,
  pendingPrompt,
  onClearPendingPrompt,
  onUpdate,
  onNavigate,
  notify,
}: {
  user: User;
  workspace: Workspace;
  metrics: Metrics;
  pendingPrompt: string;
  onClearPendingPrompt: () => void;
  onUpdate: (payload: AppStatePayload) => void;
  onNavigate: (route: NavRoute) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [workspace.chatHistory.length, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    try {
      const payload = await api.sendChat(trimmed);
      onUpdate(payload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'AI Mentor could not reply', 'error');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt) {
      sendMessage(pendingPrompt);
      onClearPendingPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const handleClear = async () => {
    try {
      const payload = await api.clearChat();
      onUpdate(payload);
      notify('Started a fresh coaching session');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not reset chat', 'error');
    }
  };

  const providerLabel =
    user.aiSettings.provider === 'gemini'
      ? `Gemini (${user.aiSettings.model})`
      : user.aiSettings.provider === 'openai'
        ? `OpenAI (${user.aiSettings.model})`
        : 'First90 Built-In AI';

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Career Mentor"
        subtitle="Context-aware workplace coaching powered by your real onboarding data."
        badge={<Badge tone={user.aiSettings.provider === 'builtin' ? 'blue' : 'emerald'}><Sparkles className="w-3 h-3" />{providerLabel}</Badge>}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => onNavigate('settings')}>
              <Settings className="w-4 h-4" />
              AI Provider
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClear}>
              <Trash2 className="w-4 h-4" />
              Reset Chat
            </Button>
          </>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Chat Stream */}
        <Card padding="p-0" className="lg:col-span-8 flex flex-col h-[calc(100vh-240px)] min-h-[500px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {workspace.chatHistory.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-slate-900 text-white' : 'bg-blue-600 text-white'}`}>
                  {msg.role === 'user' ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={`max-w-[82%] rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-50 border border-slate-200/80'}`}>
                  {msg.role === 'user' ? (
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  ) : (
                    <>
                      <SimpleMarkdown content={msg.content} />
                      {msg.source && (
                        <p className="text-[10px] text-slate-400 mt-2 uppercase tracking-wider font-semibold">
                          via {msg.source === 'builtin' ? 'First90 AI Engine' : msg.source}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-500 animate-spin" />
                  Analyzing your Day {metrics.dayNumber} context...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
            className="p-3.5 border-t border-slate-100 bg-white flex items-center gap-2.5"
          >
            <input
              placeholder="Ask about your 1:1, early wins, feedback, workplace politics, or next steps..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:bg-white"
            />
            <Button type="submit" disabled={!input.trim() || sending}>
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </Card>

        {/* Live Context & Prompt Chips */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Suggested Coaching Prompts
            </h3>
            <div className="space-y-2">
              {PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendMessage(p)}
                  disabled={sending}
                  className="w-full text-left text-xs font-medium text-slate-700 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200/80 hover:border-blue-200 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {p}
                </button>
              ))}
            </div>
          </Card>

          <Card className="bg-blue-50/50 border-blue-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2.5">Live Context Shared with AI</h3>
            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex justify-between"><span>Role</span><strong className="text-slate-900 text-right">{workspace.profile.jobTitle}</strong></div>
              <div className="flex justify-between"><span>Timeline</span><strong className="text-blue-700 tabular-nums">Day {metrics.dayNumber}/90 (W{metrics.currentWeek})</strong></div>
              <div className="flex justify-between"><span>Readiness</span><strong className="text-slate-900 tabular-nums">{metrics.overallScore}%</strong></div>
              <div className="flex justify-between"><span>Checklists Done</span><strong className="text-slate-900 tabular-nums">{metrics.completedCheckItems}/{metrics.totalCheckItems}</strong></div>
              <div className="flex justify-between"><span>Stakeholders</span><strong className="text-slate-900 tabular-nums">{metrics.connectedStakeholders}/{metrics.totalStakeholders}</strong></div>
              <div className="flex justify-between"><span>Early Wins</span><strong className="text-emerald-700 tabular-nums">{metrics.earlyWinsCount}</strong></div>
              <div className="flex justify-between"><span>Overdue Tasks</span><strong className={metrics.overdueTasks ? 'text-rose-600' : 'text-emerald-700'}>{metrics.overdueTasks}</strong></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
