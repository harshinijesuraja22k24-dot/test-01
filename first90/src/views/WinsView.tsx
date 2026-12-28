import React, { useState } from 'react';
import {
  Trophy,
  Flag,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Eye,
  Sparkles,
} from 'lucide-react';
import type { AppStatePayload, Metrics, Milestone, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, InputField, Modal, PageHeader, ProgressBar, SelectField, TextAreaField } from '../components/UI';
import { formatDate, todayISO } from '../utils';

export function WinsView({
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
  const [filterPhase, setFilterPhase] = useState<'all' | 1 | 2 | 3>('all');
  const [filterType, setFilterType] = useState<'all' | 'Early Win' | 'Milestone'>('all');
  const [openModal, setOpenModal] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'Early Win' | 'Milestone'>('Early Win');
  const [phase, setPhase] = useState(String(metrics.currentPhase || 1));
  const [impactMetric, setImpactMetric] = useState('');
  const [visibility, setVisibility] = useState('Team');
  const [date, setDate] = useState(todayISO());

  const filtered = workspace.milestones.filter((m) => {
    if (filterPhase !== 'all' && m.phase !== filterPhase) return false;
    if (filterType !== 'all' && m.type !== filterType) return false;
    return true;
  });

  const toggleAchieved = async (m: Milestone) => {
    try {
      const payload = await api.updateMilestone(m.id, { achieved: !m.achieved });
      onUpdate(payload);
      if (!m.achieved) notify(`🎉 Celebrated: "${m.title}"!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const payload = await api.addMilestone({
        title: title.trim(),
        description: description.trim(),
        type,
        phase: Number(phase) || 1,
        impactMetric: impactMetric.trim() || 'Measurable contribution',
        visibility,
        date,
        achieved: true,
      });
      onUpdate(payload);
      setOpenModal(false);
      setTitle('');
      setDescription('');
      setImpactMetric('');
      notify('Early win logged! Added to your 90-day summary.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add win', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteMilestone(id);
      onUpdate(payload);
      notify('Removed item');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Early Wins & Milestones"
        subtitle="Document tangible impact and key checkpoints to build undeniable Day 90 credibility."
        badge={<Badge tone="emerald"><Trophy className="w-3 h-3" />{metrics.achievedMilestones}/{metrics.totalMilestones} Achieved</Badge>}
        actions={
          <Button onClick={() => setOpenModal(true)}>
            <Plus className="w-4 h-4" />
            Log Early Win
          </Button>
        }
      />

      <Card padding="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-xs text-slate-600 mb-1.5">
              <span className="font-semibold">Milestone Completion</span>
              <span className="font-bold text-emerald-700 tabular-nums">{metrics.milestonePct}%</span>
            </div>
            <ProgressBar value={metrics.milestonePct} color="#059669" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl">
              {(['all', 'Early Win', 'Milestone'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer ${filterType === t ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}
                >
                  {t === 'all' ? 'All' : t === 'Early Win' ? 'Early Wins' : 'Milestones'}
                </button>
              ))}
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              {(['all', 1, 2, 3] as const).map((p) => (
                <button
                  key={String(p)}
                  onClick={() => setFilterPhase(p)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer ${filterPhase === p ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}
                >
                  {p === 'all' ? 'All Phases' : `P${p}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((m) => (
          <Card
            key={m.id}
            className={`flex flex-col justify-between gap-4 transition-all ${m.achieved ? 'bg-gradient-to-br from-emerald-50/50 via-white to-white border-emerald-200/80' : 'hover:border-blue-300'}`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${m.achieved ? 'bg-emerald-100 text-emerald-700' : m.type === 'Early Win' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                    {m.type === 'Early Win' ? <Trophy className="w-4 h-4" /> : <Flag className="w-4 h-4" />}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={m.type === 'Early Win' ? 'amber' : 'navy'}>{m.type}</Badge>
                    <Badge tone="slate">Phase {m.phase}</Badge>
                  </div>
                </div>
                <button onClick={() => handleDelete(m.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-base font-bold text-slate-900 mt-3">{m.title}</h3>
              {m.description && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{m.description}</p>}

              <div className="mt-3 p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold text-blue-900 truncate">{m.impactMetric}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <div className="text-[11px] text-slate-500 flex items-center gap-2">
                <span className="inline-flex items-center gap-1"><Eye className="w-3 h-3" />{m.visibility}</span>
                <span>· {formatDate(m.date)}</span>
              </div>
              <Button
                size="sm"
                variant={m.achieved ? 'outline' : 'primary'}
                onClick={() => toggleAchieved(m)}
                className={m.achieved ? '!text-emerald-700 !border-emerald-200 !bg-emerald-50/60' : ''}
              >
                {m.achieved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                {m.achieved ? 'Achieved' : 'Mark Done'}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Log Early Win or Milestone" subtitle="Quantify the result so it shines in your 90-day performance summary.">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <InputField label="Title" placeholder="e.g., Automated weekly metrics digest" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <TextAreaField label="Description" rows={3} placeholder="What changed because of your work?" value={description} onChange={(e) => setDescription(e.target.value)} />
          <InputField label="Impact Metric" placeholder="e.g., Saved 4 hrs/week · Adopted by 12 teammates" value={impactMetric} onChange={(e) => setImpactMetric(e.target.value)} />
          <div className="grid grid-cols-3 gap-3">
            <SelectField label="Type" value={type} onChange={(e) => setType(e.target.value as 'Early Win' | 'Milestone')}>
              <option value="Early Win">Early Win</option>
              <option value="Milestone">Milestone</option>
            </SelectField>
            <SelectField label="Phase" value={phase} onChange={(e) => setPhase(e.target.value)}>
              <option value="1">Phase 1</option>
              <option value="2">Phase 2</option>
              <option value="3">Phase 3</option>
            </SelectField>
            <SelectField label="Visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="Team">Team</option>
              <option value="Manager">Manager</option>
              <option value="Cross-Functional">Cross-Functional</option>
              <option value="Leadership">Leadership</option>
            </SelectField>
          </div>
          <InputField label="Date Achieved" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit">Save Win</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
