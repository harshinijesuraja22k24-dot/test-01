import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import {
  Sparkles,
  CheckSquare,
  Trophy,
  Users,
  BookOpen,
  Flame,
  Calendar,
  ArrowRight,
  AlertTriangle,
  Bot,
  Plus,
  Target,
} from 'lucide-react';
import type { Metrics, NavRoute, Workspace } from '../types';
import { Badge, Button, Card, ProgressBar, ProgressRing, StatCard } from '../components/UI';
import { daysUntil, formatShortDate, todayISO } from '../utils';

const PIE_COLORS = ['#2563EB', '#0EA5E9', '#1E3A8A', '#38BDF8', '#60A5FA', '#93C5FD'];

export function DashboardView({
  workspace,
  metrics,
  onNavigate,
  onQuickPrompt,
}: {
  workspace: Workspace;
  metrics: Metrics;
  onNavigate: (route: NavRoute) => void;
  onQuickPrompt: (prompt: string) => void;
}) {
  const { profile, tasks, meetings } = workspace;
  const firstName = profile.fullName?.split(' ')[0] || 'there';
  const today = todayISO();

  const upcomingMeetings = meetings
    .filter((m) => m.status === 'Upcoming' && m.date >= today)
    .slice(0, 3);
  const priorityTasks = tasks
    .filter((t) => t.status !== 'Done')
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
    .slice(0, 4);

  const phaseLabel =
    metrics.currentPhase === 1 ? 'Learn & Immerse' : metrics.currentPhase === 2 ? 'Contribute & Collaborate' : 'Lead & Own';

  const confidenceData = metrics.weeklyVelocity.filter((w) => w.confidence !== null);

  // Smart AI daily brief items derived from real workspace state
  const dailyBrief: string[] = [];
  if (metrics.overdueTasks > 0) {
    dailyBrief.push(`Clear ${metrics.overdueTasks} overdue daily task${metrics.overdueTasks > 1 ? 's' : ''} to keep execution momentum spotless.`);
  }
  if (upcomingMeetings[0] && daysUntil(upcomingMeetings[0].date) <= 2) {
    dailyBrief.push(`Prep talking points for "${upcomingMeetings[0].title}" (${formatShortDate(upcomingMeetings[0].date)} at ${upcomingMeetings[0].time}).`);
  }
  if (metrics.networkingPct < 70) {
    dailyBrief.push(`Book 1 stakeholder coffee chat — you’ve connected with ${metrics.connectedStakeholders}/${metrics.totalStakeholders} priority partners.`);
  }
  if (metrics.openFeedbackActions > 0) {
    dailyBrief.push(`Turn ${metrics.openFeedbackActions} open feedback action item${metrics.openFeedbackActions > 1 ? 's' : ''} into visible progress before your next 1:1.`);
  }
  if (!dailyBrief.length) {
    dailyBrief.push(`Keep your ${metrics.streak}-day streak alive by completing 1 Week ${metrics.currentWeek} checklist milestone and logging a quick win!`);
  }

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero */}
      <div className="hero-gradient rounded-3xl p-6 sm:p-7 text-white relative overflow-hidden soft-shadow">
        <div className="absolute -right-12 -top-16 w-64 h-64 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold text-sky-100">
                <Target className="w-3.5 h-3.5 text-sky-300" />
                Day {metrics.dayNumber} of 90 · Week {metrics.currentWeek}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/30 text-xs font-medium text-sky-100">
                Phase {metrics.currentPhase}: {phaseLabel}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Good to see you, {firstName}.
            </h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              {profile.experienceLevel} <strong className="text-white">{profile.jobTitle}</strong> · {profile.department} at <strong className="text-white">{profile.company}</strong>. You’re tracking at <strong className="text-sky-200">{metrics.overallScore}% overall onboarding readiness</strong>.
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                className="!bg-white !text-blue-700 hover:!bg-blue-50 !border-0"
                onClick={() => onNavigate('tasks')}
              >
                <Plus className="w-4 h-4" />
                Today’s Tasks
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="!bg-white/10 !text-white hover:!bg-white/20 !border !border-white/20"
                onClick={() => onQuickPrompt('Analyze my current onboarding progress and tell me the highest-leverage thing to do today.')}
              >
                <Bot className="w-4 h-4 text-sky-300" />
                Ask AI Mentor
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="!bg-transparent !text-sky-100 hover:!bg-white/10"
                onClick={() => onNavigate('summary')}
              >
                90-Day Summary
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-5 bg-white/10 border border-white/15 backdrop-blur-sm rounded-2xl p-4 sm:p-5 shrink-0 self-start lg:self-center">
            <ProgressRing value={metrics.overallScore} size={86} stroke={8} />
            <div>
              <p className="text-xs uppercase tracking-wider text-sky-200 font-semibold">Readiness</p>
              <p className="text-lg font-bold text-white mt-0.5 tabular-nums">{metrics.completedCheckItems}/{metrics.totalCheckItems}</p>
              <p className="text-xs text-blue-100/80">Weekly items done</p>
              <div className="mt-2 flex items-center gap-1 text-xs font-medium text-amber-200">
                <Flame className="w-3.5 h-3.5" />
                {metrics.streak}-day active streak
              </div>
            </div>
          </div>
        </div>

        {/* 90-day timeline bar */}
        <div className="relative z-10 mt-6 pt-4 border-t border-white/15">
          <div className="flex justify-between text-[11px] font-medium text-blue-100/85 mb-1.5 tabular-nums">
            <span>Day 1 · Start</span>
            <span>Day 30 · Learn</span>
            <span>Day 60 · Contribute</span>
            <span>Day 90 · Lead</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-300 via-sky-200 to-white transition-all duration-700"
              style={{ width: `${Math.round((metrics.dayNumber / 90) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Checklist Progress"
          value={`${metrics.checklistPct}%`}
          sublabel={`${metrics.completedCheckItems} of ${metrics.totalCheckItems} completed`}
          icon={<CheckSquare className="w-5 h-5" />}
          tone="blue"
          onClick={() => onNavigate('checklists')}
        />
        <StatCard
          label="Early Wins & Milestones"
          value={`${metrics.achievedMilestones}/${metrics.totalMilestones}`}
          sublabel={`${metrics.earlyWinsCount} early wins logged`}
          icon={<Trophy className="w-5 h-5" />}
          tone="emerald"
          onClick={() => onNavigate('wins')}
        />
        <StatCard
          label="Stakeholders"
          value={`${metrics.connectedStakeholders}/${metrics.totalStakeholders}`}
          sublabel={`${metrics.networkingPct}% network engaged`}
          icon={<Users className="w-5 h-5" />}
          tone="sky"
          onClick={() => onNavigate('relationships')}
        />
        <StatCard
          label="Learning Hours"
          value={`${metrics.totalLearningHours}h`}
          sublabel={`${metrics.learningProgressPct}% skill readiness`}
          icon={<BookOpen className="w-5 h-5" />}
          tone="indigo"
          onClick={() => onNavigate('learning')}
        />
      </div>

      {/* AI Daily Brief + Upcoming Meetings */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 bg-gradient-to-br from-blue-50/70 via-white to-white border-blue-200/70">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">AI Daily Brief</h2>
                <p className="text-xs text-slate-500">Personalized recommendations from your live Day {metrics.dayNumber} data</p>
              </div>
            </div>
            <Badge tone="blue">Live Insights</Badge>
          </div>
          <div className="space-y-2.5 mt-4">
            {dailyBrief.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-white border border-blue-100">
                <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <p className="text-sm text-slate-700 leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              Upcoming 1:1s
            </h2>
            <button onClick={() => onNavigate('calendar')} className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
              View all
            </button>
          </div>
          {upcomingMeetings.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No upcoming meetings scheduled yet.</p>
          ) : (
            <div className="space-y-2.5">
              {upcomingMeetings.map((mtg) => {
                const du = daysUntil(mtg.date);
                return (
                  <div
                    key={mtg.id}
                    onClick={() => onNavigate('calendar')}
                    className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-blue-700">{formatShortDate(mtg.date)} · {mtg.time}</span>
                      <Badge tone={du <= 1 ? 'amber' : 'slate'}>{du === 0 ? 'Today' : du === 1 ? 'Tomorrow' : `In ${du}d`}</Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1 truncate">{mtg.title}</p>
                    <p className="text-xs text-slate-500 truncate">{mtg.attendee} · {mtg.durationMinutes} min</p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Analytics Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Weekly Onboarding Velocity</h2>
              <p className="text-xs text-slate-500">Completion rate across Weeks 1–12</p>
            </div>
            <Badge tone="sky">W{metrics.currentWeek} Current</Badge>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.weeklyVelocity} margin={{ top: 6, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2EAF4" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2EAF4', fontSize: 12 }}
                  formatter={(val: number) => [`${val}%`, 'Completed']}
                />
                <Area type="monotone" dataKey="percent" stroke="#2563EB" strokeWidth={2.5} fill="url(#velGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">30-60-90 Phase Progress</h2>
              <p className="text-xs text-slate-500">Combined objectives + weekly checklists</p>
            </div>
            <button onClick={() => onNavigate('plan')} className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
              Open plan
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.phases} margin={{ top: 6, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2EAF4" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2EAF4', fontSize: 12 }}
                  formatter={(val: number) => [`${val}%`, 'Completion']}
                />
                <Bar dataKey="percent" radius={[10, 10, 0, 0]} maxBarSize={64}>
                  {metrics.phases.map((p) => (
                    <Cell key={p.number} fill={p.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Analytics Charts Row 2 + Priority Tasks */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-1">Task Focus Breakdown</h2>
          <p className="text-xs text-slate-500 mb-3">Distribution by work category</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.categoryBreakdown.length ? metrics.categoryBreakdown : [{ name: 'No tasks', value: 1 }]} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3}>
                  {(metrics.categoryBreakdown.length ? metrics.categoryBreakdown : [{ name: 'No tasks', value: 1 }]).map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2EAF4', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2 justify-center">
            {metrics.categoryBreakdown.map((c, idx) => (
              <span key={c.name} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                {c.name} ({c.value})
              </span>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-slate-900 mb-1">Confidence & Energy Trend</h2>
          <p className="text-xs text-slate-500 mb-3">From your weekly achievement journal</p>
          {confidenceData.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center px-4">
              <p className="text-xs text-slate-500 mb-3">Log your first weekly journal reflection to track confidence over time.</p>
              <Button size="sm" variant="secondary" onClick={() => onNavigate('journal')}>Write Journal Entry</Button>
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={confidenceData} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2EAF4" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2EAF4', fontSize: 12 }} />
                  <Line type="monotone" dataKey="confidence" name="Confidence" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="energy" name="Energy" stroke="#0EA5E9" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex items-center justify-between text-xs text-slate-500 mt-3 pt-2 border-t border-slate-100">
            <span>Average Confidence</span>
            <span className="font-bold text-blue-700 tabular-nums">{metrics.avgConfidence ? `${metrics.avgConfidence} / 5.0` : '—'}</span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900">Next Priority Tasks</h2>
            <button onClick={() => onNavigate('tasks')} className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
              Manage
            </button>
          </div>
          {priorityTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">All caught up! Add your next goal in Daily Tasks.</p>
          ) : (
            <div className="space-y-2.5">
              {priorityTasks.map((t) => {
                const isOverdue = t.dueDate && t.dueDate < today;
                return (
                  <div key={t.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge tone={t.priority === 'High' ? 'rose' : t.priority === 'Medium' ? 'amber' : 'slate'}>{t.priority}</Badge>
                      <span className={`text-[11px] font-medium flex items-center gap-1 ${isOverdue ? 'text-rose-600' : 'text-slate-500'}`}>
                        {isOverdue && <AlertTriangle className="w-3 h-3" />}
                        {t.dueDate === today ? 'Today' : formatShortDate(t.dueDate)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 line-clamp-2">{t.title}</p>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span>Daily Tasks Completed</span>
              <span className="font-semibold text-slate-800 tabular-nums">{metrics.completedTasks}/{metrics.totalTasks}</span>
            </div>
            <ProgressBar value={metrics.taskPct} color="#2563EB" />
          </div>
        </Card>
      </div>
    </div>
  );
}
