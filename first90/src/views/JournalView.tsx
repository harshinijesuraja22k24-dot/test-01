import React, { useState } from 'react';
import {
  NotebookPen,
  Sparkles,
  Trophy,
  Trash2,
  Save,
  Smile,
  Zap,
} from 'lucide-react';
import type { AppStatePayload, JournalEntry, Metrics, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, PageHeader, SelectField, TextAreaField } from '../components/UI';
import { SimpleMarkdown, formatDate, todayISO } from '../utils';

export function JournalView({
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
  const defaultWeek = metrics.currentWeek || 1;
  const existingForWeek = workspace.journal.find((j) => j.weekNumber === defaultWeek);

  const [weekNumber, setWeekNumber] = useState<number>(defaultWeek);
  const [wins, setWins] = useState(existingForWeek?.wins || '');
  const [learnings, setLearnings] = useState(existingForWeek?.learnings || '');
  const [challenges, setChallenges] = useState(existingForWeek?.challenges || '');
  const [nextFocus, setNextFocus] = useState(existingForWeek?.nextFocus || '');
  const [confidence, setConfidence] = useState(existingForWeek?.confidence || 4);
  const [energy, setEnergy] = useState(existingForWeek?.energy || 4);
  const [saving, setSaving] = useState(false);
  const [polishingId, setPolishingId] = useState<string | null>(null);

  const loadWeek = (wk: number) => {
    setWeekNumber(wk);
    const found = workspace.journal.find((j) => j.weekNumber === wk);
    setWins(found?.wins || '');
    setLearnings(found?.learnings || '');
    setChallenges(found?.challenges || '');
    setNextFocus(found?.nextFocus || '');
    setConfidence(found?.confidence || 4);
    setEnergy(found?.energy || 4);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wins.trim() && !learnings.trim()) {
      notify('Add at least a win or learning before saving.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = await api.saveJournal({
        weekNumber,
        date: todayISO(),
        wins,
        learnings,
        challenges,
        nextFocus,
        confidence,
        energy,
      });
      onUpdate(payload);
      notify(`Week ${weekNumber} journal saved!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePolish = async (entry: JournalEntry) => {
    setPolishingId(entry.id);
    try {
      const payload = await api.polishJournal(entry.id);
      onUpdate(payload);
      notify('AI polished your executive summary!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Polish failed', 'error');
    } finally {
      setPolishingId(null);
    }
  };

  const promoteToWin = async (entry: JournalEntry) => {
    try {
      const payload = await api.addMilestone({
        title: `Week ${entry.weekNumber} Win`,
        description: entry.wins || entry.learnings,
        type: 'Early Win',
        phase: entry.weekNumber <= 4 ? 1 : entry.weekNumber <= 8 ? 2 : 3,
        impactMetric: 'Promoted from Weekly Achievement Journal',
        visibility: 'Manager',
        date: entry.date,
        achieved: true,
      });
      onUpdate(payload);
      notify('Promoted to Early Wins tracker!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not promote win', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteJournal(id);
      onUpdate(payload);
      notify('Journal entry deleted');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Achievement Journal"
        subtitle="Capture wins, lessons, and confidence signals every Friday to fuel reviews and bragging rights."
        badge={<Badge tone="blue">{workspace.journal.length} / 12 Weeks Logged</Badge>}
      />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Entry Editor */}
        <Card className="lg:col-span-5 h-fit">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <NotebookPen className="w-4 h-4 text-blue-600" />
                Write Reflection
              </h2>
              <SelectField value={String(weekNumber)} onChange={(e) => loadWeek(Number(e.target.value))} className="w-32">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((wk) => (
                  <option key={wk} value={wk}>Week {wk}</option>
                ))}
              </SelectField>
            </div>

            <TextAreaField
              label="🏆 Top Wins & Highlights"
              rows={3}
              placeholder="What did you ship, solve, or move forward this week?"
              value={wins}
              onChange={(e) => setWins(e.target.value)}
            />
            <TextAreaField
              label="💡 Key Learnings & Insights"
              rows={2}
              placeholder="New context, tools, customer or org insights..."
              value={learnings}
              onChange={(e) => setLearnings(e.target.value)}
            />
            <TextAreaField
              label="🧱 Challenges & Blockers"
              rows={2}
              placeholder="Anything slowing you down or needing manager support?"
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
            />
            <TextAreaField
              label="🎯 Focus for Next Week"
              rows={2}
              placeholder="Top 1–2 outcomes you want to nail next week..."
              value={nextFocus}
              onChange={(e) => setNextFocus(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                  <Smile className="w-3.5 h-3.5 text-blue-600" />
                  Confidence: <span className="text-blue-700 tabular-nums">{confidence}/5</span>
                </label>
                <input type="range" min={1} max={5} value={confidence} onChange={(e) => setConfidence(Number(e.target.value))} className="w-full accent-blue-600" />
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                  <Zap className="w-3.5 h-3.5 text-sky-600" />
                  Energy: <span className="text-sky-700 tabular-nums">{energy}/5</span>
                </label>
                <input type="range" min={1} max={5} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-sky-500" />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : `Save Week ${weekNumber} Journal`}
            </Button>
          </form>
        </Card>

        {/* Timeline */}
        <div className="lg:col-span-7 space-y-4">
          {workspace.journal.length === 0 ? (
            <Card className="text-center py-12">
              <NotebookPen className="w-8 h-8 text-blue-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No journal reflections yet</p>
              <p className="text-xs text-slate-500 mt-1">Log your first week on the left — AI can polish it into executive bullets for your 1:1!</p>
            </Card>
          ) : (
            workspace.journal.map((entry) => (
              <Card key={entry.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold tabular-nums">Week {entry.weekNumber}</span>
                    <span className="text-xs text-slate-500">{formatDate(entry.date)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="blue">Confidence {entry.confidence}/5</Badge>
                    <Badge tone="sky">Energy {entry.energy}/5</Badge>
                    <button onClick={() => handleDelete(entry.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  {entry.wins && (
                    <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
                      <p className="font-bold text-emerald-800 mb-1">Top Wins</p>
                      <p className="text-slate-700 leading-relaxed">{entry.wins}</p>
                    </div>
                  )}
                  {entry.learnings && (
                    <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                      <p className="font-bold text-blue-800 mb-1">Key Learnings</p>
                      <p className="text-slate-700 leading-relaxed">{entry.learnings}</p>
                    </div>
                  )}
                  {entry.challenges && (
                    <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100">
                      <p className="font-bold text-amber-800 mb-1">Challenges</p>
                      <p className="text-slate-700 leading-relaxed">{entry.challenges}</p>
                    </div>
                  )}
                  {entry.nextFocus && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <p className="font-bold text-slate-700 mb-1">Next Focus</p>
                      <p className="text-slate-700 leading-relaxed">{entry.nextFocus}</p>
                    </div>
                  )}
                </div>

                {entry.aiPolished && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50/40 border border-blue-200/70">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Executive Summary (Ready for Manager 1:1)
                    </div>
                    <SimpleMarkdown content={entry.aiPolished} />
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm" variant="secondary" onClick={() => handlePolish(entry)} disabled={polishingId === entry.id}>
                    <Sparkles className="w-3.5 h-3.5" />
                    {polishingId === entry.id ? 'Polishing...' : entry.aiPolished ? 'Re-Polish with AI' : 'Polish & Extract Impact'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => promoteToWin(entry)}>
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    Promote to Early Win
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => loadWeek(entry.weekNumber)}>
                    Edit Week {entry.weekNumber}
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
