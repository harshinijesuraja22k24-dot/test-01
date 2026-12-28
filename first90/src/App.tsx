import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Target,
  CheckSquare,
  ListTodo,
  Calendar,
  BookOpen,
  Users,
  NotebookPen,
  Trophy,
  MessageSquareQuote,
  Bot,
  FileText,
  Map,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  Compass,
  Sparkles,
} from 'lucide-react';
import { api, setStoredToken } from './api';
import type { AppStatePayload, NavRoute, User } from './types';
import { AuthView } from './components/AuthView';
import { Toast } from './components/UI';
import { DashboardView } from './views/DashboardView';
import { PlanView } from './views/PlanView';
import { ChecklistsView } from './views/ChecklistsView';
import { TasksView } from './views/TasksView';
import { CalendarMeetingsView } from './views/CalendarMeetingsView';
import { LearningView } from './views/LearningView';
import { RelationshipsView } from './views/RelationshipsView';
import { JournalView } from './views/JournalView';
import { WinsView } from './views/WinsView';
import { FeedbackView } from './views/FeedbackView';
import { AiMentorView } from './views/AiMentorView';
import { SummaryView } from './views/SummaryView';
import { RoadmapView } from './views/RoadmapView';
import { SettingsView } from './views/SettingsView';
import { daysUntil, formatShortDate, initials, todayISO } from './utils';

interface NavGroup {
  label: string;
  items: Array<{ id: NavRoute; label: string; icon: React.FC<{ className?: string }>; badge?: (p: AppStatePayload) => string | number | null }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'plan', label: '30-60-90 Plan', icon: Target },
    ],
  },
  {
    label: 'Execution',
    items: [
      { id: 'checklists', label: 'Weekly Checklists', icon: CheckSquare, badge: (p) => `${p.metrics.checklistPct}%` },
      { id: 'tasks', label: 'Daily Tasks', icon: ListTodo, badge: (p) => (p.metrics.totalTasks - p.metrics.completedTasks) || null },
      { id: 'calendar', label: 'Calendar & 1:1s', icon: Calendar, badge: (p) => p.metrics.upcomingMeetingsCount || null },
    ],
  },
  {
    label: 'Growth & Impact',
    items: [
      { id: 'learning', label: 'Learning & Skills', icon: BookOpen },
      { id: 'relationships', label: 'Relationships', icon: Users },
      { id: 'journal', label: 'Weekly Journal', icon: NotebookPen },
      { id: 'wins', label: 'Early Wins', icon: Trophy },
    ],
  },
  {
    label: 'Coaching & Reports',
    items: [
      { id: 'feedback', label: 'Manager Feedback', icon: MessageSquareQuote, badge: (p) => p.metrics.openFeedbackActions || null },
      { id: 'mentor', label: 'AI Career Mentor', icon: Bot },
      { id: 'summary', label: '90-Day Summary', icon: FileText },
      { id: 'roadmap', label: 'Next-90 Roadmap', icon: Map },
    ],
  },
  {
    label: 'Account',
    items: [
      { id: 'settings', label: 'Profile & Settings', icon: Settings },
    ],
  },
];

export default function App() {
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    api.me()
      .then((payload) => setState(payload))
      .catch(() => setState(null))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken('');
    setState(null);
    setRoute('dashboard');
  };

  const handleQuickPrompt = (prompt: string) => {
    setPendingPrompt(prompt);
    setRoute('mentor');
  };

  const handleUserUpdate = (user: User) => {
    setState((prev) => (prev ? { ...prev, user } : prev));
  };

  const navigate = (next: NavRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
    setRemindersOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FB] gap-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/25 animate-pulse">
          <Compass className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-600">Loading your First90 workspace...</p>
      </div>
    );
  }

  if (!state) {
    return <AuthView onAuthenticated={(payload) => { setState(payload); setRoute('dashboard'); notify(`Welcome to First90, ${payload.workspace.profile.fullName.split(' ')[0]}!`); }} />;
  }

  const { user, workspace, metrics, summary } = state;
  const upcomingReminders = workspace.meetings.filter((m) => m.status === 'Upcoming' && m.date >= todayISO()).slice(0, 4);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-5 flex items-center justify-between border-b border-slate-100">
        <button onClick={() => navigate('dashboard')} className="flex items-center gap-2.5 cursor-pointer">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-700 to-sky-500 text-white flex items-center justify-center shadow-sm shadow-blue-600/25">
            <Compass className="w-5 h-5" />
          </div>
          <div className="text-left">
            <span className="font-display font-extrabold text-lg text-slate-900 tracking-tight leading-none block">First90</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">Day {metrics.dayNumber} of 90</span>
          </div>
        </button>
        <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                const b = item.badge?.(state);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                        : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-200' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {b !== null && b !== undefined && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${active ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'}`}>
                        {b}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile Footer */}
      <div className="p-3.5 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
            {initials(workspace.profile.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 truncate">{workspace.profile.fullName}</p>
            <p className="text-[11px] text-slate-500 truncate">{workspace.profile.jobTitle}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-[#E2EAF4] fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-[#E2EAF4] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="font-semibold text-slate-800 truncate">{workspace.profile.company}</span>
              <span>·</span>
              <span className="truncate">{workspace.profile.department}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/70 text-xs font-semibold text-blue-700 shrink-0">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              Day {metrics.dayNumber}/90
              <span className="hidden md:inline text-blue-400">·</span>
              <span className="hidden md:inline tabular-nums">{metrics.overallScore}% Ready</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Reminders Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRemindersOpen(!remindersOpen)}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer"
                title="Upcoming 1:1 Reminders"
              >
                <Bell className="w-5 h-5" />
                {upcomingReminders.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
                )}
              </button>
              {remindersOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setRemindersOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E2EAF4] rounded-2xl shadow-2xl p-3 z-20">
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 mb-2">
                      <span className="text-xs font-bold text-slate-800">Upcoming Reminders</span>
                      <button onClick={() => navigate('calendar')} className="text-[11px] font-semibold text-blue-600 cursor-pointer">Open calendar</button>
                    </div>
                    {upcomingReminders.length === 0 ? (
                      <p className="text-xs text-slate-500 p-3 text-center">No upcoming meetings right now.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {upcomingReminders.map((m) => {
                          const du = daysUntil(m.date);
                          return (
                            <button
                              key={m.id}
                              onClick={() => navigate('calendar')}
                              className="w-full text-left p-2.5 rounded-xl hover:bg-blue-50/60 transition-colors cursor-pointer"
                            >
                              <div className="flex justify-between text-[11px]">
                                <span className="font-semibold text-blue-700">{formatShortDate(m.date)} · {m.time}</span>
                                <span className="text-slate-400">{du === 0 ? 'Today' : du === 1 ? 'Tomorrow' : `In ${du}d`}</span>
                              </div>
                              <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">{m.title}</p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('mentor')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/70 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Mentor
            </button>

            <button
              type="button"
              onClick={() => navigate('settings')}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white font-bold text-xs flex items-center justify-center shadow-sm cursor-pointer"
              title="Profile & Settings"
            >
              {initials(workspace.profile.fullName)}
            </button>
          </div>
        </header>

        {/* View Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {route === 'dashboard' && <DashboardView workspace={workspace} metrics={metrics} onNavigate={navigate} onQuickPrompt={handleQuickPrompt} />}
          {route === 'plan' && <PlanView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'checklists' && <ChecklistsView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'tasks' && <TasksView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'calendar' && <CalendarMeetingsView workspace={workspace} onUpdate={setState} notify={notify} />}
          {route === 'learning' && <LearningView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'relationships' && <RelationshipsView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'journal' && <JournalView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'wins' && <WinsView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'feedback' && <FeedbackView workspace={workspace} metrics={metrics} onUpdate={setState} notify={notify} />}
          {route === 'mentor' && (
            <AiMentorView
              user={user}
              workspace={workspace}
              metrics={metrics}
              pendingPrompt={pendingPrompt}
              onClearPendingPrompt={() => setPendingPrompt('')}
              onUpdate={setState}
              onNavigate={navigate}
              notify={notify}
            />
          )}
          {route === 'summary' && <SummaryView workspace={workspace} summary={summary} onNavigate={navigate} notify={notify} />}
          {route === 'roadmap' && <RoadmapView workspace={workspace} onUpdate={setState} notify={notify} />}
          {route === 'settings' && <SettingsView user={user} workspace={workspace} onUpdate={setState} onUserUpdate={handleUserUpdate} notify={notify} />}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2EAF4] px-2 py-1.5 grid grid-cols-5 gap-1">
        {([
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'plan', label: 'Plan', icon: Target },
          { id: 'tasks', label: 'Tasks', icon: ListTodo },
          { id: 'mentor', label: 'AI Mentor', icon: Bot },
        ] as const).map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold cursor-pointer ${active ? 'text-blue-600 bg-blue-50' : 'text-slate-500'}`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              {item.label}
            </button>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold text-slate-500 cursor-pointer"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          More
        </button>
      </nav>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
