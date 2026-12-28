import React, { useState } from 'react';
import {
  MessageSquareQuote,
  Plus,
  Sparkles,
  CheckCircle2,
  Circle,
  ArrowUpRight,
  Trash2,
} from 'lucide-react';
import type { AppStatePayload, FeedbackEntry, Metrics, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, EmptyState, InputField, Modal, PageHeader, SelectField, TextAreaField } from '../components/UI';
import { SimpleMarkdown, formatDate, todayISO } from '../utils';

export function FeedbackView({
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
  const [openModal, setOpenModal] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{ summary: string; strengths: string[]; priorities: string[]; source: string } | null>(null);

  const [title, setTitle] = useState('');
  const [source, setSource] = useState(`${workspace.profile.managerName || 'Manager'} (Manager)`);
  const [category, setCategory] = useState<FeedbackEntry['category']>('Strength');
  const [sentiment, setSentiment] = useState<FeedbackEntry['sentiment']>('Positive');
  const [checkpoint, setCheckpoint] = useState('Day 30');
  const [notes, setNotes] = useState('');
  const [actionItem, setActionItem] = useState('');
  const [date, setDate] = useState(todayISO());

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const payload = await api.addFeedback({
        title: title.trim(),
        source: source.trim(),
        category,
        sentiment,
        checkpoint,
        notes: notes.trim(),
        actionItem: actionItem.trim(),
        date,
        resolved: sentiment === 'Positive' && !actionItem.trim(),
      });
      onUpdate(payload);
      setOpenModal(false);
      setTitle('');
      setNotes('');
      setActionItem('');
      notify('Feedback entry saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save feedback', 'error');
    }
  };

  const toggleResolved = async (fb: FeedbackEntry) => {
    try {
      const payload = await api.updateFeedback(fb.id, { resolved: !fb.resolved });
      onUpdate(payload);
      notify(fb.resolved ? 'Marked open' : 'Action closed out!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const convertToTask = async (fb: FeedbackEntry) => {
    try {
      const payload = await api.addTask({
        title: fb.actionItem || `Follow up on feedback: ${fb.title}`,
        description: `From ${fb.source} (${fb.checkpoint}): ${fb.notes}`,
        priority: fb.sentiment === 'Action Required' ? 'High' : 'Medium',
        category: 'Execution',
        phase: metrics.currentPhase,
        dueDate: todayISO(),
        estMinutes: 30,
      });
      onUpdate(payload);
      notify('Converted feedback action into a Daily Task!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create task', 'error');
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await api.analyzeFeedback();
      setAnalysis(res);
      notify('AI synthesized your feedback themes');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteFeedback(id);
      onUpdate(payload);
      notify('Feedback deleted');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manager & Peer Feedback"
        subtitle="Centralize recognition, coaching notes, and expectations—and close the loop visibly."
        actions={
          <>
            <Button variant="secondary" onClick={runAnalysis} disabled={analyzing}>
              <Sparkles className="w-4 h-4" />
              {analyzing ? 'Analyzing...' : 'AI Pattern Analysis'}
            </Button>
            <Button onClick={() => setOpenModal(true)}>
              <Plus className="w-4 h-4" />
              Log Feedback
            </Button>
          </>
        }
      />

      {/* Sentiment KPI strip */}
      <div className="grid grid-cols-3 gap-4">
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Notes</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{metrics.totalFeedback}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Positive</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">{metrics.positiveFeedback}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Open Actions</p>
          <p className={`text-2xl font-bold mt-1 tabular-nums ${metrics.openFeedbackActions > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {metrics.openFeedbackActions}
          </p>
        </Card>
      </div>

      {/* AI Analysis Panel */}
      {analysis && (
        <Card className="bg-gradient-to-br from-blue-50 via-white to-white border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-blue-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" />
              AI Feedback Pattern Synthesis
            </h3>
            <Badge tone="blue">{analysis.source === 'builtin' ? 'First90 AI' : analysis.source}</Badge>
          </div>
          <SimpleMarkdown content={analysis.summary} />
          {(analysis.strengths.length > 0 || analysis.priorities.length > 0) && (
            <div className="grid sm:grid-cols-2 gap-3 mt-4">
              {analysis.strengths.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <p className="text-xs font-bold text-emerald-800 mb-1.5">Recurring Strengths</p>
                  <ul className="text-xs text-slate-700 space-y-1 list-disc pl-4">
                    {analysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {analysis.priorities.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                  <p className="text-xs font-bold text-amber-800 mb-1.5">Top Action Priorities</p>
                  <ul className="text-xs text-slate-700 space-y-1 list-disc pl-4">
                    {analysis.priorities.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {workspace.feedback.length === 0 ? (
        <EmptyState
          icon={<MessageSquareQuote className="w-6 h-6" />}
          title="No feedback recorded yet"
          description="Log takeaways from your 1:1s, Day 30 check-in, and peer reviews so nothing gets lost."
          action={<Button size="sm" onClick={() => setOpenModal(true)}>Log First Feedback</Button>}
        />
      ) : (
        <div className="space-y-3">
          {workspace.feedback.map((fb) => (
            <Card key={fb.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <Badge tone={fb.sentiment === 'Positive' ? 'emerald' : fb.sentiment === 'Action Required' ? 'rose' : 'amber'}>{fb.sentiment}</Badge>
                    <Badge tone="blue">{fb.category}</Badge>
                    <Badge tone="slate">{fb.checkpoint}</Badge>
                    <span className="text-xs text-slate-500">{formatDate(fb.date)}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{fb.title}</h3>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">From: {fb.source}</p>
                </div>
                <button onClick={() => handleDelete(fb.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {fb.notes && <p className="text-sm text-slate-700 leading-relaxed">{fb.notes}</p>}

              {fb.actionItem && (
                <div className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${fb.resolved ? 'bg-emerald-50/50 border-emerald-200/70' : 'bg-blue-50/60 border-blue-200/70'}`}>
                  <div className="flex items-start gap-2">
                    <button onClick={() => toggleResolved(fb)} className="mt-0.5 shrink-0 cursor-pointer">
                      {fb.resolved ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Circle className="w-4 h-4 text-blue-500" />}
                    </button>
                    <span className={`text-xs font-medium ${fb.resolved ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                      <strong>Action Item:</strong> {fb.actionItem}
                    </span>
                  </div>
                  {!fb.resolved && (
                    <Button size="sm" variant="outline" onClick={() => convertToTask(fb)} className="shrink-0">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Add to Daily Tasks
                    </Button>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Log Manager or Peer Feedback" subtitle="Keep a reliable record of coaching, praise, and growth themes.">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <InputField label="Feedback Headline" placeholder="e.g., Clear prioritization during sprint review" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Source" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Name & relationship" />
            <InputField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value as FeedbackEntry['category'])}>
              <option value="Strength">Strength</option>
              <option value="Recognition">Recognition</option>
              <option value="Growth Area">Growth Area</option>
              <option value="Expectation">Expectation</option>
              <option value="Check-in">Check-in</option>
            </SelectField>
            <SelectField label="Sentiment" value={sentiment} onChange={(e) => setSentiment(e.target.value as FeedbackEntry['sentiment'])}>
              <option value="Positive">Positive</option>
              <option value="Constructive">Constructive</option>
              <option value="Action Required">Action Required</option>
            </SelectField>
            <SelectField label="Checkpoint" value={checkpoint} onChange={(e) => setCheckpoint(e.target.value)}>
              <option value="Ongoing">Ongoing</option>
              <option value="Day 30">Day 30</option>
              <option value="Day 60">Day 60</option>
              <option value="Day 90">Day 90</option>
            </SelectField>
          </div>
          <TextAreaField label="Detailed Notes" rows={3} placeholder="What specifically was said?" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <InputField label="Concrete Action Item (optional)" placeholder="e.g., Share WIP looms twice weekly" value={actionItem} onChange={(e) => setActionItem(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit">Save Feedback</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
