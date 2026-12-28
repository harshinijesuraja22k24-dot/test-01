import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  RefreshCw,
  FileCheck2,
  Target,
} from 'lucide-react';
import type { AppStatePayload, Metrics, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, PageHeader, ProgressBar } from '../components/UI';

export function PlanView({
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
  const [regenerating, setRegenerating] = useState(false);
  const [addingPhase, setAddingPhase] = useState<number | null>(null);
  const [newText, setNewText] = useState('');
  const [newKpi, setNewKpi] = useState('');

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const payload = await api.regeneratePlan(false);
      onUpdate(payload);
      notify('30-60-90 Day Plan refreshed for your role & profile!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to regenerate plan', 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggle = async (objectiveId: string, completed: boolean) => {
    try {
      const payload = await api.toggleObjective(objectiveId, { completed: !completed });
      onUpdate(payload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update objective', 'error');
    }
  };

  const handleAdd = async (phaseNumber: number) => {
    if (!newText.trim()) return;
    try {
      const payload = await api.addObjective(phaseNumber, { text: newText.trim(), kpi: newKpi.trim() });
      onUpdate(payload);
      setNewText('');
      setNewKpi('');
      setAddingPhase(null);
      notify('Objective added to Phase ' + phaseNumber);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add objective', 'error');
    }
  };

  const handleDelete = async (objectiveId: string) => {
    try {
      const payload = await api.deleteObjective(objectiveId);
      onUpdate(payload);
      notify('Objective removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete objective', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="30-60-90 Day Onboarding Plan"
        subtitle={workspace.plan.summary}
        badge={<Badge tone="blue"><Sparkles className="w-3 h-3" />AI-Personalized</Badge>}
        actions={
          <Button variant="secondary" onClick={handleRegenerate} disabled={regenerating}>
            <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Regenerating...' : 'Regenerate with AI'}
          </Button>
        }
      />

      {/* Timeline Overview Strip */}
      <div className="grid md:grid-cols-3 gap-4">
        {metrics.phases.map((pm) => {
          const isActive = metrics.currentPhase === pm.number;
          return (
            <Card key={pm.number} className={isActive ? 'ring-2 ring-blue-500/30 border-blue-300' : ''}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700">{pm.range}</span>
                {isActive && <Badge tone="blue">Active Phase</Badge>}
              </div>
              <h3 className="text-base font-bold text-slate-900">{pm.title}</h3>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-3 mb-1.5 tabular-nums">
                <span>{pm.objectivesDone}/{pm.objectivesTotal} objectives · {pm.checklistDone}/{pm.checklistTotal} tasks</span>
                <span className="font-bold text-slate-800">{pm.percent}%</span>
              </div>
              <ProgressBar value={pm.percent} color={pm.color} />
            </Card>
          );
        })}
      </div>

      {/* Detailed Phase Cards */}
      <div className="space-y-5">
        {workspace.plan.phases.map((phase) => {
          const pm = metrics.phases.find((p) => p.number === phase.number);
          return (
            <Card key={phase.id} padding="p-0" className="overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ background: `linear-gradient(90deg, ${phase.color}0F 0%, #FFFFFF 100%)` }}>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: phase.color }}>
                      {phase.range}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{phase.title}</h2>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{phase.subtitle}</p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{pm?.percent ?? 0}%</p>
                  <p className="text-xs text-slate-500">Phase completion</p>
                </div>
              </div>

              <div className="p-6 grid lg:grid-cols-3 gap-6">
                {/* Objectives List */}
                <div className="lg:col-span-2 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-blue-600" />
                      Core Objectives
                    </h3>
                    <button
                      onClick={() => setAddingPhase(addingPhase === phase.number ? null : phase.number)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add objective
                    </button>
                  </div>

                  {addingPhase === phase.number && (
                    <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2.5">
                      <input
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        placeholder="Describe your objective..."
                        value={newText}
                        onChange={(e) => setNewText(e.target.value)}
                      />
                      <input
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        placeholder="Success KPI (e.g., Completed by Day 21)"
                        value={newKpi}
                        onChange={(e) => setNewKpi(e.target.value)}
                      />
                      <div className="flex gap-2 justify-end">
                        <Button size="sm" variant="ghost" onClick={() => setAddingPhase(null)}>Cancel</Button>
                        <Button size="sm" onClick={() => handleAdd(phase.number)}>Save Objective</Button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {phase.objectives.map((obj) => (
                      <div
                        key={obj.id}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all group ${obj.completed ? 'bg-emerald-50/40 border-emerald-200/70' : 'bg-white border-slate-200 hover:border-blue-300'}`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggle(obj.id, obj.completed)}
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          {obj.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 hover:text-blue-500" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${obj.completed ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                            {obj.text}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">KPI: {obj.kpi}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(obj.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer"
                          title="Delete objective"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Deliverables & Success Criteria */}
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2.5">
                      <FileCheck2 className="w-3.5 h-3.5 text-blue-600" />
                      Key Deliverables
                    </h4>
                    <ul className="space-y-2">
                      {phase.deliverables.map((d, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1.5">Success Criteria</h4>
                    <p className="text-xs text-slate-700 leading-relaxed">{phase.successCriteria}</p>
                    <p className="text-[11px] italic text-blue-700/80 mt-2">“{phase.theme}”</p>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
