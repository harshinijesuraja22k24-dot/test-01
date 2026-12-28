import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Sparkles,
  Trash2,
  Clock,
  Lightbulb,
} from 'lucide-react';
import type { AppStatePayload, Metrics, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, InputField, PageHeader, ProgressBar, SelectField } from '../components/UI';
import { formatShortDate } from '../utils';

export function ChecklistsView({
  workspace,
  metrics,
  onUpdate,
  notify,
}: {
  workspace: Workspace;
  metrics: Metrics;
  onUpdate: (payload: AppStatePayload) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [selectedWeek, setSelectedWeek] = useState<number>(metrics.currentWeek || 1);
  const [phaseFilter, setPhaseFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Execution');
  const [newPriority, setNewPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [newMins, setNewMins] = useState('30');
  const [suggesting, setSuggesting] = useState(false);

  const visibleWeeks = workspace.weeklyChecklists.filter((w) => phaseFilter === 'all' || w.phase === phaseFilter);
  const activeWeek = workspace.weeklyChecklists.find((w) => w.weekNumber === selectedWeek) || workspace.weeklyChecklists[0];
  const weekDone = activeWeek.items.filter((i) => i.completed).length;
  const weekPct = activeWeek.items.length ? Math.round((weekDone / activeWeek.items.length) * 100) : 0;

  const toggleItem = async (itemId: string, current: boolean) => {
    try {
      const payload = await api.updateChecklistItem(activeWeek.weekNumber, itemId, { completed: !current });
      onUpdate(payload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const payload = await api.addChecklistItem(activeWeek.weekNumber, {
        title: newTitle.trim(),
        category: newCat,
        priority: newPriority,
        estMinutes: Number(newMins) || 30,
      });
      onUpdate(payload);
      setNewTitle('');
      notify(`Added item to Week ${activeWeek.weekNumber}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add item', 'error');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const payload = await api.deleteChecklistItem(activeWeek.weekNumber, itemId);
      onUpdate(payload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove item', 'error');
    }
  };

  const aiSuggest = async () => {
    setSuggesting(true);
    try {
      const payload = await api.aiSuggestChecklistItem(activeWeek.weekNumber);
      onUpdate(payload);
      notify(`AI added a tailored activity to Week ${activeWeek.weekNumber}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not suggest activity', 'error');
    } finally {
      setSuggesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Week-by-Week Checklists"
        subtitle="Structured 12-week execution roadmap synced with your Day 1 start date."
        badge={<Badge tone="blue">{metrics.completedCheckItems}/{metrics.totalCheckItems} Complete ({metrics.checklistPct}%)</Badge>}
        actions={
          <div className="flex bg-white border border-slate-200 rounded-xl p-1">
            {(['all', 1, 2, 3] as const).map((p) => (
              <button
                key={String(p)}
                onClick={() => setPhaseFilter(p)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${phaseFilter === p ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {p === 'all' ? 'All 12W' : `Phase ${p}`}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left Week Selector Rail */}
        <div className="lg:col-span-4 space-y-2">
          {visibleWeeks.map((w) => {
            const done = w.items.filter((i) => i.completed).length;
            const pct = w.items.length ? Math.round((done / w.items.length) * 100) : 0;
            const isSelected = w.weekNumber === activeWeek.weekNumber;
            const isCurrent = w.weekNumber === metrics.currentWeek;
            return (
              <button
                key={w.weekNumber}
                type="button"
                onClick={() => setSelectedWeek(w.weekNumber)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${isSelected ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20' : 'bg-white border-[#E2EAF4] hover:border-blue-300'}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${isSelected ? 'text-sky-200' : 'text-blue-600'}`}>
                      Week {w.weekNumber}
                    </span>
                    {isCurrent && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'}`}>
                        NOW
                      </span>
                    )}
                  </div>
                  <span className={`text-xs font-semibold tabular-nums ${isSelected ? 'text-white' : 'text-slate-600'}`}>
                    {done}/{w.items.length}
                  </span>
                </div>
                <p className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>{w.title}</p>
                <div className="mt-2">
                  <ProgressBar
                    value={pct}
                    height="h-1.5"
                    color={isSelected ? '#7DD3FC' : pct === 100 ? '#059669' : '#2563EB'}
                    className={isSelected ? '!bg-white/20' : ''}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Week Checklist Panel */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone="navy">Phase {activeWeek.phase}</Badge>
                  {activeWeek.weekNumber === metrics.currentWeek && <Badge tone="sky">Current Week</Badge>}
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-2">
                  Week {activeWeek.weekNumber}: {activeWeek.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={aiSuggest} disabled={suggesting}>
                  <Sparkles className="w-3.5 h-3.5" />
                  {suggesting ? 'Adding...' : 'AI Suggest Activity'}
                </Button>
              </div>
            </div>

            <div className="my-4 p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 flex items-start gap-2.5">
              <Lightbulb className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-xs text-blue-900 leading-relaxed">
                <strong>AI Coaching Tip:</strong> {activeWeek.aiTip}
              </p>
            </div>

            <div className="mb-4">
              <div className="flex justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
                <span>Week {activeWeek.weekNumber} completion</span>
                <span className="font-bold text-slate-800">{weekPct}% ({weekDone}/{activeWeek.items.length})</span>
              </div>
              <ProgressBar value={weekPct} color={weekPct === 100 ? '#059669' : '#2563EB'} />
            </div>

            <div className="space-y-2.5">
              {activeWeek.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all group ${item.completed ? 'bg-slate-50 border-slate-200/70' : 'bg-white border-slate-200 hover:border-blue-300'}`}
                >
                  <button type="button" onClick={() => toggleItem(item.id, item.completed)} className="mt-0.5 shrink-0 cursor-pointer">
                    {item.completed ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Circle className="w-5 h-5 text-slate-300 hover:text-blue-500" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${item.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>{item.title}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <Badge tone="slate">{item.category}</Badge>
                      <Badge tone={item.priority === 'High' ? 'rose' : item.priority === 'Medium' ? 'amber' : 'blue'}>{item.priority}</Badge>
                      <span className="text-[11px] text-slate-500 inline-flex items-center gap-1"><Clock className="w-3 h-3" />{item.estMinutes} min</span>
                      <span className="text-[11px] text-slate-400">Due {formatShortDate(item.dueDate)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add Custom Checklist Item */}
            <form onSubmit={addItem} className="mt-5 pt-4 border-t border-slate-100 grid sm:grid-cols-12 gap-2.5 items-end">
              <InputField
                label="Add checklist item"
                placeholder={`New Week ${activeWeek.weekNumber} action...`}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="sm:col-span-5"
              />
              <SelectField label="Category" value={newCat} onChange={(e) => setNewCat(e.target.value)} className="sm:col-span-3">
                <option value="Execution">Execution</option>
                <option value="Learning">Learning</option>
                <option value="Networking">Networking</option>
                <option value="Admin">Admin</option>
                <option value="Reflection">Reflection</option>
              </SelectField>
              <SelectField label="Priority" value={newPriority} onChange={(e) => setNewPriority(e.target.value as 'High' | 'Medium' | 'Low')} className="sm:col-span-2">
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </SelectField>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full">
                  <Plus className="w-4 h-4" />
                  Add
                </Button>
              </div>
              <input type="hidden" value={newMins} onChange={(e) => setNewMins(e.target.value)} />
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
