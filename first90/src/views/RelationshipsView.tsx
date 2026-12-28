import React, { useState } from 'react';
import {
  Users,
  Plus,
  Coffee,
  MessageSquare,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import type { AppStatePayload, Metrics, Stakeholder, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, InputField, Modal, PageHeader, ProgressBar, SelectField, TextAreaField } from '../components/UI';
import { formatShortDate, initials, todayISO } from '../utils';

export function RelationshipsView({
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
  const [filterRel, setFilterRel] = useState('All');

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState(workspace.profile.department || 'Engineering');
  const [relationship, setRelationship] = useState<Stakeholder['relationship']>('Cross-Functional');
  const [cadence, setCadence] = useState<Stakeholder['cadence']>('Bi-weekly');
  const [goal, setGoal] = useState('');
  const [notes, setNotes] = useState('');

  const visible = workspace.stakeholders.filter((s) => filterRel === 'All' || s.relationship === filterRel);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const payload = await api.addStakeholder({ name: name.trim(), role: role.trim(), department, relationship, cadence, goal: goal.trim(), notes: notes.trim() });
      onUpdate(payload);
      setOpenModal(false);
      setName('');
      setRole('');
      setGoal('');
      setNotes('');
      notify('Stakeholder added to relationship map');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add stakeholder', 'error');
    }
  };

  const updateStatus = async (s: Stakeholder, status: Stakeholder['status']) => {
    try {
      const payload = await api.updateStakeholder(s.id, {
        status,
        lastMet: status === 'Building' || status === 'Strong Ally' ? todayISO() : s.lastMet,
      });
      onUpdate(payload);
      notify(`Updated rapport with ${s.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const logChat = async (s: Stakeholder) => {
    try {
      const nextStatus = s.status === 'Not Met' || s.status === 'Intro Scheduled' ? 'Building' : s.status;
      const payload = await api.updateStakeholder(s.id, { lastMet: todayISO(), status: nextStatus });
      onUpdate(payload);
      notify(`Logged interaction with ${s.name}!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to log interaction', 'error');
    }
  };

  const scheduleCoffeeChat = async (s: Stakeholder) => {
    try {
      const d = new Date();
      d.setDate(d.getDate() + 3);
      const dateStr = d.toISOString().slice(0, 10);
      await api.addMeeting({
        title: `Coffee Chat: ${s.name}`,
        type: 'Coffee Chat',
        attendee: s.name,
        date: dateStr,
        time: '11:00',
        durationMinutes: 30,
        location: 'Video Call / Café',
        reminder: '15 min before',
        agenda: [
          `Learn more about ${s.role} priorities`,
          s.goal || 'Explore how our teams collaborate smoothly',
          'Ask: Who else should I meet in my first 90 days?',
        ],
      });
      const payload = await api.updateStakeholder(s.id, {
        status: s.status === 'Not Met' ? 'Intro Scheduled' : s.status,
      });
      onUpdate(payload);
      notify(`Coffee chat with ${s.name} added to Calendar!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not schedule chat', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteStakeholder(id);
      onUpdate(payload);
      notify('Stakeholder removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const statusTone = (status: Stakeholder['status']) =>
    status === 'Strong Ally' ? 'emerald' : status === 'Building' ? 'blue' : status === 'Intro Scheduled' ? 'amber' : 'slate';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workplace Relationships & Networking"
        subtitle="Build authentic cross-functional trust across peers, mentors, and leadership."
        badge={<Badge tone="sky">{metrics.connectedStakeholders}/{metrics.totalStakeholders} Connected ({metrics.networkingPct}%)</Badge>}
        actions={
          <Button onClick={() => setOpenModal(true)}>
            <Plus className="w-4 h-4" />
            Add Stakeholder
          </Button>
        }
      />

      <Card padding="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-xs text-slate-600 mb-1.5">
              <span className="font-semibold">Network Coverage Progress</span>
              <span className="font-bold text-blue-700 tabular-nums">{metrics.networkingPct}%</span>
            </div>
            <ProgressBar value={metrics.networkingPct} color="#0EA5E9" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Manager', 'Cross-Functional', 'Peer', 'Mentor', 'Executive'].map((r) => (
              <button
                key={r}
                onClick={() => setFilterRel(r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${filterRel === r ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map((s) => (
          <Card key={s.id} className="flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {initials(s.name)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{s.name}</h3>
                    <p className="text-xs text-slate-500 truncate">{s.role}</p>
                  </div>
                </div>
                <button onClick={() => handleDelete(s.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mt-3">
                <Badge tone="navy">{s.relationship}</Badge>
                <Badge tone="slate">{s.cadence}</Badge>
                <Badge tone={statusTone(s.status)}>{s.status}</Badge>
              </div>

              {s.goal && (
                <p className="text-xs text-slate-700 mt-3 leading-relaxed bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                  <strong className="text-slate-900">Goal:</strong> {s.goal}
                </p>
              )}
              {s.notes && <p className="text-[11px] text-slate-500 mt-2 italic">“{s.notes}”</p>}

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                <span>Dept: {s.department}</span>
                <span>Last met: {s.lastMet ? formatShortDate(s.lastMet) : 'Not yet'}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <select
                value={s.status}
                onChange={(e) => updateStatus(s, e.target.value as Stakeholder['status'])}
                className="w-full px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="Not Met">Status: Not Met</option>
                <option value="Intro Scheduled">Status: Intro Scheduled</option>
                <option value="Building">Status: Building Rapport</option>
                <option value="Strong Ally">Status: Strong Ally</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="secondary" onClick={() => scheduleCoffeeChat(s)}>
                  <Coffee className="w-3.5 h-3.5" />
                  Book Chat
                </Button>
                <Button size="sm" variant="outline" onClick={() => logChat(s)}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Log Met
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {visible.length === 0 && (
        <Card className="text-center py-10">
          <Users className="w-8 h-8 text-blue-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">No stakeholders in this filter.</p>
          <p className="text-xs text-slate-500 mt-1">Add key peers, mentors, or cross-functional partners.</p>
        </Card>
      )}

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Add Stakeholder" subtitle="Track relationship cadence and key talking points.">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Full Name" placeholder="Alex Morgan" value={name} onChange={(e) => setName(e.target.value)} required />
            <InputField label="Title / Role" placeholder="Engineering Lead" value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <InputField label="Department" value={department} onChange={(e) => setDepartment(e.target.value)} />
            <SelectField label="Type" value={relationship} onChange={(e) => setRelationship(e.target.value as Stakeholder['relationship'])}>
              <option value="Manager">Manager</option>
              <option value="Peer">Peer</option>
              <option value="Cross-Functional">Cross-Functional</option>
              <option value="Mentor">Mentor</option>
              <option value="Executive">Executive</option>
              <option value="Direct Report">Direct Report</option>
            </SelectField>
            <SelectField label="Cadence" value={cadence} onChange={(e) => setCadence(e.target.value as Stakeholder['cadence'])}>
              <option value="Weekly">Weekly</option>
              <option value="Bi-weekly">Bi-weekly</option>
              <option value="Monthly">Monthly</option>
            </SelectField>
          </div>
          <InputField label="Relationship Goal" placeholder="e.g., Align on Q2 launch dependencies" value={goal} onChange={(e) => setGoal(e.target.value)} />
          <TextAreaField label="Notes / Interests" rows={2} placeholder="Helpful context for coffee chats..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit"><MessageSquare className="w-4 h-4" />Save Stakeholder</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
