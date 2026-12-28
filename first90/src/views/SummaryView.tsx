import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  FileText,
  Printer,
  Copy,
  Download,
  Trophy,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  ArrowRight,
} from 'lucide-react';
import type { ExecutiveSummary, NavRoute, Workspace } from '../types';
import { Badge, Button, Card, PageHeader, ProgressBar, ProgressRing } from '../components/UI';
import { downloadTextFile, formatDate } from '../utils';

export function SummaryView({
  workspace,
  summary,
  onNavigate,
  notify,
}: {
  workspace: Workspace;
  summary: ExecutiveSummary;
  onNavigate: (route: NavRoute) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const { profile } = workspace;

  const buildMarkdown = () => [
    `# First90 Executive Performance Summary`,
    `**Employee:** ${profile.fullName} — ${profile.experienceLevel} ${profile.jobTitle} (${profile.department})`,
    `**Company:** ${profile.company} | **Day ${summary.dayNumber} of 90** | **Readiness Score:** ${summary.overallScore}%`,
    `**Generated:** ${formatDate(summary.generatedAt)}`,
    ``,
    `## Executive Narrative`,
    summary.executiveNarrative,
    ``,
    `## Readiness Pillars`,
    ...summary.pillars.map((p) => `- **${p.name}:** ${p.score}% (Benchmark: ${p.benchmark}%)`),
    ``,
    `## Key Accomplishments & Early Wins`,
    ...(summary.topAccomplishments.length
      ? summary.topAccomplishments.map((w) => `- **${w.title}** — ${w.impactMetric} (Phase ${w.phase}, ${w.visibility})`)
      : ['- Building early wins — mark milestones achieved to showcase them here.']),
    ``,
    `## Talking Points for Your Review`,
    ...summary.talkingPoints.map((t, i) => `${i + 1}. ${t}`),
    ``,
    `## Risks & Focus Recommendations`,
    ...summary.risksAndRecommendations.map((r) => `- ${r}`),
  ].join('\n');

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      notify('Executive summary copied to clipboard!');
    } catch {
      notify('Could not access clipboard', 'error');
    }
  };

  const downloadReport = () => {
    downloadTextFile(`First90-Summary-Day${summary.dayNumber}.md`, buildMarkdown());
    notify('Markdown report downloaded!');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="90-Day Performance Summary"
        subtitle={`Auto-compiled executive readout aggregating live progress as of Day ${summary.dayNumber}.`}
        badge={<Badge tone="navy"><FileText className="w-3 h-3" />Review-Ready</Badge>}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={copySummary}>
              <Copy className="w-4 h-4" />
              Copy Text
            </Button>
            <Button variant="outline" size="sm" onClick={downloadReport}>
              <Download className="w-4 h-4" />
              Export .md
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              Print / PDF
            </Button>
          </>
        }
      />

      {/* Executive Header Card */}
      <div className="hero-gradient rounded-3xl p-6 sm:p-8 text-white print-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-200">
              {profile.company} · First90 Performance Report
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold">{profile.fullName}</h2>
            <p className="text-sm text-blue-100">
              {profile.experienceLevel} {profile.jobTitle} · {profile.department} · Manager: {profile.managerName || '—'}
            </p>
            <p className="text-sm text-sky-100/90 leading-relaxed pt-2">{summary.executiveNarrative}</p>
          </div>
          <div className="flex flex-col items-center bg-white/10 border border-white/20 rounded-2xl p-5 shrink-0">
            <ProgressRing value={summary.overallScore} size={96} stroke={9} />
            <p className="text-xs font-semibold text-sky-200 mt-2 uppercase tracking-wider">Overall Score</p>
            <p className="text-[11px] text-blue-100">Day {summary.dayNumber} of 90</p>
          </div>
        </div>
      </div>

      {/* Pillars Chart + Breakdown */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 print-card">
          <h3 className="text-base font-bold text-slate-900 mb-1">5-Pillar Readiness vs Benchmark</h3>
          <p className="text-xs text-slate-500 mb-4">Comparing your live performance against typical Day 90 excellence targets</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.pillars} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2EAF4" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2EAF4', fontSize: 12 }} />
                <Bar dataKey="score" name="Your Score" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={36} />
                <Bar dataKey="benchmark" name="Benchmark" fill="#BFDBFE" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 print-card space-y-3.5">
          <h3 className="text-base font-bold text-slate-900">Pillar Scorecard</h3>
          {summary.pillars.map((p) => (
            <div key={p.name}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">{p.name}</span>
                <span className="font-bold text-blue-700 tabular-nums">{p.score}% <span className="text-slate-400 font-normal">/ {p.benchmark}%</span></span>
              </div>
              <ProgressBar value={p.score} color={p.score >= p.benchmark ? '#059669' : '#2563EB'} />
            </div>
          ))}
        </Card>
      </div>

      {/* Accomplishments + Talking Points */}
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="print-card">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-amber-500" />
            Top Accomplishments & Early Wins
          </h3>
          {summary.topAccomplishments.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Complete milestones or log wins in Early Wins to showcase them in this report.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.topAccomplishments.map((w, i) => (
                <div key={i} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{w.title}</p>
                    <p className="text-xs text-emerald-800 mt-0.5">{w.impactMetric} · Phase {w.phase} · {w.visibility}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="print-card">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            Day 90 Review Talking Points
          </h3>
          <ol className="space-y-2.5">
            {summary.talkingPoints.map((pt, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">{i + 1}</span>
                <span className="leading-relaxed">{pt}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Recommendations + CTA to Next-90 Roadmap */}
      <Card className="print-card flex flex-col md:flex-row md:items-center justify-between gap-4 border-blue-200 bg-gradient-to-r from-blue-50/60 to-white">
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600" />
            Focus Areas & Recommendations
          </h3>
          <ul className="space-y-1 text-xs text-slate-700 list-disc pl-5">
            {summary.risksAndRecommendations.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </div>
        <Button onClick={() => onNavigate('roadmap')} className="shrink-0 no-print">
          Open Next-90 Roadmap
          <ArrowRight className="w-4 h-4" />
        </Button>
      </Card>
    </div>
  );
}
