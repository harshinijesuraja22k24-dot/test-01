import React, { useState } from 'react';
import {
  Map,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Circle,
  Plus,
  TrendingUp,
} from 'lucide-react';
import type { AppStatePayload, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, PageHeader, ProgressBar } from '../components/UI';

export function RoadmapView({
  workspace,
  onUpdate,
  notify,
}: {
  workspace: Workspace;
  onUpdate: (payload: AppStatePayload) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [regenerating, setRegenerating] = useState(false);
  const [addingHorizon, setAddingHorizon] = useState<string | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');
  const roadmap = workspace.roadmap;

  const allItems = (roadmap?.horizons || []).flatMap((h) => h.items);
  const doneItems = allItems.filter((i) => i.completed).length;
  const pct = allItems.length ? Math.round((doneItems / allItems.length) * 100) : 0;

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const payload = await api.regenerateRoadmap();
      onUpdate(payload);
      notify('Days 91–180 roadmap personalized from your live 90-day data!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Regeneration failed', 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const toggleItem = async (itemId: string, completed: boolean) => {
    try {
      const payload = await api.toggleRoadmapItem(itemId, { completed: !completed });
      onUpdate(payload);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const addItem = async (horizonId: string) => {
    if (!newItemTitle.trim()) return;
    try {
      const payload = await api.addRoadmapItem(horizonId, { title: newItemTitle.trim(), category: 'Growth' });
      onUpdate(payload);
      setNewItemTitle('');
      setAddingHorizon(null);
      notify('Added career roadmap milestone');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add item', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Next-90-Day Career Roadmap"
        subtitle={roadmap?.vision || 'Personalized Days 91–180 career progression plan.'}
        badge={<Badge tone="blue"><Sparkles className="w-3 h-3" />Days 91–180</Badge>}
        actions={
          <Button variant="secondary" onClick={handleRegenerate} disabled={regenerating}>
            <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Refreshing...' : 'Regenerate from My 90-Day Data'}
          </Button>
        }
      />

      {/* Roadmap Header Strip */}
      <Card className="bg-gradient-to-br from-blue-50/80 via-white to-white border-blue-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Map className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{roadmap?.headline}</h2>
              <p className="text-xs text-slate-600 mt-1">Adaptive roadmap built from your skill gaps, feedback themes, and role level.</p>
            </div>
          </div>
          <div className="min-w-[180px]">
            <div className="flex justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
              <span>Progress</span>
              <span className="font-bold text-blue-700">{doneItems}/{allItems.length} ({pct}%)</span>
            </div>
            <ProgressBar value={pct} color="#2563EB" />
          </div>
        </div>
      </Card>

      {/* Target Competencies */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-blue-600" />
          Priority Level-Up Competencies
        </h3>
        <div className="grid md:grid-cols-3 gap-4">
          {(roadmap?.targetCompetencies || []).map((c, idx) => (
            <Card key={idx} padding="p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge tone="slate">{c.currentStage}</Badge>
                <span className="text-xs text-blue-600 font-bold">→</span>
                <Badge tone="emerald">{c.targetStage}</Badge>
              </div>
              <h4 className="text-sm font-bold text-slate-900">{c.name}</h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{c.rationale}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* 3 Horizon Columns */}
      <div className="grid lg:grid-cols-3 gap-5">
        {(roadmap?.horizons || []).map((h) => {
          const hDone = h.items.filter((i) => i.completed).length;
          const hPct = h.items.length ? Math.round((hDone / h.items.length) * 100) : 0;
          return (
            <Card key={h.id} padding="p-0" className="overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100" style={{ borderTop: `4px solid ${h.color}` }}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: h.color }}>{h.range}</span>
                  <span className="text-xs font-bold text-slate-700 tabular-nums">{hPct}%</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{h.title}</h3>
                <ProgressBar value={hPct} color={h.color} height="h-1.5" className="mt-3" />
              </div>

              <div className="p-4 space-y-2.5 flex-1">
                {h.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id, item.completed)}
                    className={`w-full text-left flex items-start gap-2.5 p-3 rounded-xl border transition-all cursor-pointer ${item.completed ? 'bg-emerald-50/50 border-emerald-200/70' : 'bg-white border-slate-200 hover:border-blue-300'}`}
                  >
                    {item.completed ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />}
                    <div className="min-w-0">
                      <p className={`text-xs font-medium leading-relaxed ${item.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>{item.title}</p>
                      <Badge tone="slate" className="mt-1.5 !text-[10px]">{item.category}</Badge>
                    </div>
                  </button>
                ))}

                {addingHorizon === h.id ? (
                  <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                    <input
                      placeholder="Add stretch goal..."
                      value={newItemTitle}
                      onChange={(e) => setNewItemTitle(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setAddingHorizon(null)}>Cancel</Button>
                      <Button size="sm" onClick={() => addItem(h.id)}>Save</Button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setAddingHorizon(h.id)}
                    className="w-full py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-xl border border-dashed border-blue-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add goal
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
