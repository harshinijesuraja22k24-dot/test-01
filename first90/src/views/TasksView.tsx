import React, { useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Clock,
  Trash2,
  AlertTriangle,
  Flame,
  Calendar,
} from 'lucide-react';
import type { AppStatePayload, Metrics, TaskItem, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, EmptyState, InputField, Modal, PageHeader, ProgressBar, SelectField, TextAreaField } from '../components/UI';
import { formatShortDate, todayISO } from '../utils';

export function TasksView({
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
  const [tab, setTab] = useState<'all' | 'today' | 'upcoming' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [openModal, setOpenModal] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [category, setCategory] = useState('Execution');
  const [dueDate, setDueDate] = useState(todayISO());
  const [estMinutes, setEstMinutes] = useState('30');
  const [phase, setPhase] = useState(String(metrics.currentPhase || 1));

  const today = todayISO();

  const filtered = workspace.tasks.filter((t) => {
    if (tab === 'today' && t.dueDate !== today && !(t.status !== 'Done' && t.dueDate < today)) return false;
    if (tab === 'upcoming' && (t.status === 'Done' || t.dueDate <= today)) return false;
    if (tab === 'done' && t.status !== 'Done') return false;
    if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
    if (search.trim() && !`${t.title} ${t.description} ${t.category}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const cycleStatus = async (task: TaskItem) => {
    const next = task.status === 'Todo' ? 'In Progress' : task.status === 'In Progress' ? 'Done' : 'Todo';
    try {
      const payload = await api.updateTask(task.id, { status: next });
      onUpdate(payload);
      if (next === 'Done') notify('Task completed! Nice momentum.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const toggleDone = async (task: TaskItem) => {
    try {
      const next = task.status === 'Done' ? 'Todo' : 'Done';
      const payload = await api.updateTask(task.id, { status: next });
      onUpdate(payload);
      if (next === 'Done') notify('Task marked complete!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('Please enter a task title', 'error');
      return;
    }
    try {
      const payload = await api.addTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueDate,
        estMinutes: Number(estMinutes) || 30,
        phase: Number(phase) || 1,
      });
      onUpdate(payload);
      setTitle('');
      setDescription('');
      setOpenModal(false);
      notify('Daily task added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add task', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteTask(id);
      onUpdate(payload);
      notify('Task deleted');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Tasks & Progress"
        subtitle="Stay focused on high-impact daily execution throughout your first 90 days."
        actions={
          <Button onClick={() => setOpenModal(true)}>
            <Plus className="w-4 h-4" />
            New Daily Task
          </Button>
        }
      />

      {/* Stats Strip */}
      <div className="grid sm:grid-cols-4 gap-4">
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Completion</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{metrics.taskPct}%</p>
          <ProgressBar value={metrics.taskPct} className="mt-2" />
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active Open</p>
          <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">{metrics.totalTasks - metrics.completedTasks}</p>
          <p className="text-xs text-slate-500 mt-1">{metrics.completedTasks} done total</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Overdue</p>
          <p className={`text-2xl font-bold mt-1 tabular-nums ${metrics.overdueTasks > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {metrics.overdueTasks}
          </p>
          <p className="text-xs text-slate-500 mt-1">{metrics.overdueTasks ? 'Prioritize today' : 'All caught up'}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Daily Streak</p>
          <p className="text-2xl font-bold text-amber-600 mt-1 flex items-center gap-1.5 tabular-nums">
            <Flame className="w-5 h-5" />
            {metrics.streak}d
          </p>
          <p className="text-xs text-slate-500 mt-1">Consistent execution</p>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card padding="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', 'All Tasks'],
              ['today', 'Today & Overdue'],
              ['upcoming', 'Upcoming'],
              ['done', 'Completed'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${tab === key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 w-44 sm:w-56"
              />
            </div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl bg-white focus:outline-none"
            >
              <option value="All">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Task List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-6 h-6" />}
          title="No matching tasks"
          description="Try switching filters or add a new focused daily task to keep your onboarding moving forward."
          action={<Button size="sm" onClick={() => setOpenModal(true)}><Plus className="w-4 h-4" />Add Task</Button>}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => {
            const isOverdue = task.status !== 'Done' && task.dueDate && task.dueDate < today;
            return (
              <Card key={task.id} padding="p-4" className="group hover:border-blue-300 transition-colors">
                <div className="flex items-start gap-3.5">
                  <button type="button" onClick={() => toggleDone(task)} className="mt-0.5 shrink-0 cursor-pointer">
                    {task.status === 'Done' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 hover:text-blue-600" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className={`text-sm font-semibold ${task.status === 'Done' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {task.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => cycleStatus(task)}
                        className="cursor-pointer"
                        title="Click to cycle status"
                      >
                        <Badge tone={task.status === 'Done' ? 'emerald' : task.status === 'In Progress' ? 'blue' : 'slate'}>
                          {task.status}
                        </Badge>
                      </button>
                    </div>
                    {task.description && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{task.description}</p>}
                    <div className="flex flex-wrap items-center gap-2 mt-2.5">
                      <Badge tone={task.priority === 'High' ? 'rose' : task.priority === 'Medium' ? 'amber' : 'blue'}>{task.priority}</Badge>
                      <Badge tone="sky">{task.category}</Badge>
                      <span className="text-[11px] text-slate-500">Phase {task.phase}</span>
                      <span className="text-[11px] text-slate-500 inline-flex items-center gap-1"><Clock className="w-3 h-3" />{task.estMinutes} min</span>
                      <span className={`text-[11px] inline-flex items-center gap-1 font-medium ${isOverdue ? 'text-rose-600' : 'text-slate-500'}`}>
                        {isOverdue ? <AlertTriangle className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
                        {task.dueDate === today ? 'Today' : formatShortDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Add Daily Task" subtitle="Keep tasks focused and actionable (15–90 min ideal).">
        <form onSubmit={handleCreate} className="space-y-4">
          <InputField label="Task Title" placeholder="e.g., Share draft roadmap with PM lead" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <TextAreaField label="Description / Notes" rows={3} placeholder="Optional context or expected outcome..." value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Low')}>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </SelectField>
            <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="Execution">Execution</option>
              <option value="Learning">Learning</option>
              <option value="Networking">Networking</option>
              <option value="Meeting Prep">Meeting Prep</option>
              <option value="Admin">Admin</option>
            </SelectField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <InputField label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            <InputField label="Minutes" type="number" min={5} max={480} value={estMinutes} onChange={(e) => setEstMinutes(e.target.value)} />
            <SelectField label="Phase" value={phase} onChange={(e) => setPhase(e.target.value)}>
              <option value="1">Phase 1</option>
              <option value="2">Phase 2</option>
              <option value="3">Phase 3</option>
            </SelectField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit">Create Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
