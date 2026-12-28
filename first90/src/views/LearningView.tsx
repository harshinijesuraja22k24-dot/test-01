import React, { useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  Trash2,
} from 'lucide-react';
import type { AppStatePayload, LearningGoal, Metrics, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, InputField, Modal, PageHeader, ProgressBar, SelectField, TextAreaField } from '../components/UI';

export function LearningView({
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
  const [recommending, setRecommending] = useState(false);
  const [skill, setSkill] = useState('');
  const [category, setCategory] = useState('Technical');
  const [targetHours, setTargetHours] = useState('10');
  const [resourcesText, setResourcesText] = useState('');
  const [notes, setNotes] = useState('');

  const handleRecommend = async () => {
    setRecommending(true);
    try {
      const payload = await api.aiRecommendLearning();
      onUpdate(payload);
      notify('AI added a recommended skill goal for your role!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Recommendation failed', 'error');
    } finally {
      setRecommending(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skill.trim()) return;
    try {
      const payload = await api.addLearning({
        skill: skill.trim(),
        category,
        targetHours: Number(targetHours) || 10,
        resources: resourcesText.split('\n').map((l) => l.trim()).filter(Boolean),
        notes: notes.trim(),
      });
      onUpdate(payload);
      setOpenModal(false);
      setSkill('');
      setResourcesText('');
      setNotes('');
      notify('Learning goal added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add learning goal', 'error');
    }
  };

  const updateGoal = async (g: LearningGoal, patch: Record<string, unknown>) => {
    try {
      const payload = await api.updateLearning(g.id, patch);
      onUpdate(payload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const toggleResource = async (g: LearningGoal, resId: string) => {
    const updated = g.resources.map((r) => (r.id === resId ? { ...r, completed: !r.completed } : r));
    await updateGoal(g, { resources: updated });
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteLearning(id);
      onUpdate(payload);
      notify('Learning goal removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Goals & Skills"
        subtitle={`AI-curated competencies tailored for a ${workspace.profile.experienceLevel} ${workspace.profile.jobTitle}.`}
        badge={<Badge tone="navy">{metrics.totalLearningHours}h Logged · {metrics.learningProgressPct}% Ready</Badge>}
        actions={
          <>
            <Button variant="secondary" onClick={handleRecommend} disabled={recommending}>
              <Sparkles className="w-4 h-4" />
              {recommending ? 'Recommending...' : 'Recommend Next Skill'}
            </Button>
            <Button onClick={() => setOpenModal(true)}>
              <Plus className="w-4 h-4" />
              Add Skill Goal
            </Button>
          </>
        }
      />

      <div className="grid md:grid-cols-2 gap-5">
        {workspace.learningGoals.map((goal) => {
          const pct = Math.min(100, Math.round((goal.currentLevel / Math.max(1, goal.targetLevel)) * 100));
          return (
            <Card key={goal.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="blue">{goal.category}</Badge>
                    {goal.aiRecommended && <Badge tone="sky"><Sparkles className="w-3 h-3" />AI Pick</Badge>}
                    {goal.status === 'Completed' && <Badge tone="emerald">Mastered</Badge>}
                  </div>
                  <button onClick={() => handleDelete(goal.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-2.5 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                  {goal.skill}
                </h3>
                {goal.notes && <p className="text-xs text-slate-500 mt-1">{goal.notes}</p>}

                {/* Proficiency Slider */}
                <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-slate-700">Proficiency Level</span>
                    <span className="font-bold text-blue-700 tabular-nums">Level {goal.currentLevel} / {goal.targetLevel} ({pct}%)</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={goal.currentLevel}
                    onChange={(e) => updateGoal(goal, { currentLevel: Number(e.target.value), status: Number(e.target.value) >= goal.targetLevel ? 'Completed' : 'In Progress' })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-200/70">
                    <span className="text-xs text-slate-600 inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      {goal.hoursLogged}h / {goal.targetHours}h logged
                    </span>
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => updateGoal(goal, { hoursLogged: Number((goal.hoursLogged + 0.5).toFixed(1)), status: 'In Progress' })}>
                        +0.5h
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => updateGoal(goal, { hoursLogged: Number((goal.hoursLogged + 1).toFixed(1)), status: 'In Progress' })}>
                        +1h
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Curated Resources */}
                {goal.resources.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Recommended Resources</p>
                    <div className="space-y-1.5">
                      {goal.resources.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleResource(goal, r.id)}
                          className="w-full text-left flex items-start gap-2 p-2 rounded-lg hover:bg-blue-50/50 transition-colors cursor-pointer"
                        >
                          {r.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />}
                          <span className={`text-xs ${r.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>{r.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <ProgressBar value={pct} color={pct === 100 ? '#059669' : '#2563EB'} height="h-1.5" />
            </Card>
          );
        })}
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Add Learning Goal" subtitle="Track deliberate skill growth across your first 90 days.">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <InputField label="Skill / Topic" placeholder="e.g., Executive Communication" value={skill} onChange={(e) => setSkill(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="Technical">Technical</option>
              <option value="Strategy">Strategy</option>
              <option value="Communication">Communication</option>
              <option value="Leadership">Leadership</option>
              <option value="Analytics">Analytics</option>
              <option value="Core">Core</option>
            </SelectField>
            <InputField label="Target Hours" type="number" min={1} max={100} value={targetHours} onChange={(e) => setTargetHours(e.target.value)} />
          </div>
          <TextAreaField label="Resources (one per line)" rows={3} placeholder="Internal docs, course, book chapter..." value={resourcesText} onChange={(e) => setResourcesText(e.target.value)} />
          <InputField label="Notes" placeholder="Why this skill matters for your role" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit">Add Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
