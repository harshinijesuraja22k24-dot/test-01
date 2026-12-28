import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Bell,
  Clock,
  MapPin,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  ListChecks,
} from 'lucide-react';
import type { AppStatePayload, Meeting, Workspace } from '../types';
import { api, downloadMeetingIcs } from '../api';
import { Badge, Button, Card, InputField, Modal, PageHeader, SelectField, TextAreaField } from '../components/UI';
import { formatDate, todayISO } from '../utils';

export function CalendarMeetingsView({
  workspace,
  onUpdate,
  notify,
}: {
  workspace: Workspace;
  onUpdate: (payload: AppStatePayload) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [openModal, setOpenModal] = useState(false);
  const [activeMeeting, setActiveMeeting] = useState<Meeting | null>(null);

  // Create form
  const [title, setTitle] = useState('');
  const [type, setType] = useState<Meeting['type']>('Manager 1:1');
  const [attendee, setAttendee] = useState(workspace.profile.managerName || '');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('10:00');
  const [duration, setDuration] = useState('30');
  const [location, setLocation] = useState('Zoom / Video Call');
  const [reminder, setReminder] = useState('15 min before');
  const [agendaText, setAgendaText] = useState('Share progress & wins since last sync\nAlign on top priority for next week\nDiscuss open questions or blockers');

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const today = todayISO();

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const meetingsByDate: Record<string, Meeting[]> = {};
  workspace.meetings.forEach((m) => {
    meetingsByDate[m.date] = meetingsByDate[m.date] || [];
    meetingsByDate[m.date].push(m);
  });

  const filteredList = selectedDate
    ? workspace.meetings.filter((m) => m.date === selectedDate)
    : workspace.meetings;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    try {
      const payload = await api.addMeeting({
        title: title.trim(),
        type,
        attendee: attendee.trim() || 'Manager',
        date,
        time,
        durationMinutes: Number(duration) || 30,
        location: location.trim(),
        reminder,
        agenda: agendaText.split('\n').map((l) => l.trim()).filter(Boolean),
      });
      onUpdate(payload);
      setOpenModal(false);
      setTitle('');
      notify('Meeting scheduled with reminder');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not schedule meeting', 'error');
    }
  };

  const toggleComplete = async (m: Meeting) => {
    try {
      const status = m.status === 'Completed' ? 'Upcoming' : 'Completed';
      const payload = await api.updateMeeting(m.id, { status });
      onUpdate(payload);
      if (activeMeeting?.id === m.id) {
        setActiveMeeting(payload.workspace.meetings.find((x) => x.id === m.id) || null);
      }
      notify(status === 'Completed' ? 'Meeting marked complete' : 'Meeting reopened');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update meeting', 'error');
    }
  };

  const saveMeetingNotes = async () => {
    if (!activeMeeting) return;
    try {
      const payload = await api.updateMeeting(activeMeeting.id, { notes: activeMeeting.notes, agenda: activeMeeting.agenda });
      onUpdate(payload);
      notify('Meeting notes saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save notes', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const payload = await api.deleteMeeting(id);
      onUpdate(payload);
      if (activeMeeting?.id === id) setActiveMeeting(null);
      notify('Meeting deleted');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar & Manager 1:1s"
        subtitle="Schedule check-ins, Day 30/60/90 milestone reviews, reminders, and talking points."
        actions={
          <Button onClick={() => setOpenModal(true)}>
            <Plus className="w-4 h-4" />
            Schedule Meeting
          </Button>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Monthly Calendar */}
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {monthNames[viewMonth]} {viewYear}
            </h2>
            <div className="flex items-center gap-1.5">
              {selectedDate && (
                <button onClick={() => setSelectedDate('')} className="text-xs font-medium text-blue-600 px-2 py-1 hover:bg-blue-50 rounded-lg cursor-pointer">
                  Show All
                </button>
              )}
              <button onClick={() => shiftMonth(-1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => shiftMonth(1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 uppercase mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDay }).map((_, idx) => <div key={`blank-${idx}`} className="h-16 sm:h-20" />)}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayMeetings = meetingsByDate[iso] || [];
              const isToday = iso === today;
              const isSelected = iso === selectedDate;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(isSelected ? '' : iso)}
                  className={`h-16 sm:h-20 rounded-xl p-1.5 border text-left flex flex-col transition-all cursor-pointer ${isSelected ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/20' : isToday ? 'border-blue-300 bg-blue-50/40' : 'border-slate-100 hover:border-blue-200 bg-white'}`}
                >
                  <span className={`text-xs font-bold tabular-nums ${isToday ? 'w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center' : 'text-slate-700'}`}>
                    {day}
                  </span>
                  <div className="mt-auto space-y-0.5 w-full overflow-hidden">
                    {dayMeetings.slice(0, 2).map((m) => (
                      <div
                        key={m.id}
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded truncate ${m.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : m.type === 'Milestone Review' ? 'bg-indigo-100 text-indigo-800' : 'bg-blue-100 text-blue-800'}`}
                      >
                        {m.time} {m.title}
                      </div>
                    ))}
                    {dayMeetings.length > 2 && <p className="text-[9px] text-slate-400 px-1">+{dayMeetings.length - 2} more</p>}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Agenda & Meeting List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-blue-600" />
              {selectedDate ? `Meetings on ${formatDate(selectedDate)}` : 'All Scheduled Meetings'}
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">{filteredList.length} total</span>
          </div>

          {filteredList.length === 0 ? (
            <Card className="text-center py-8">
              <p className="text-sm text-slate-500">No meetings on this date.</p>
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => { if (selectedDate) setDate(selectedDate); setOpenModal(true); }}>
                Schedule one
              </Button>
            </Card>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {filteredList.map((m) => (
                <Card key={m.id} padding="p-4" className="hover:border-blue-300 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <Badge tone={m.type === 'Milestone Review' ? 'navy' : m.status === 'Completed' ? 'emerald' : 'blue'}>{m.type}</Badge>
                        {m.status === 'Completed' && <Badge tone="emerald">Done</Badge>}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{m.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{m.attendee}</p>
                    </div>
                    <button onClick={() => handleDelete(m.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-2.5">
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(m.date)} · {m.time} ({m.durationMinutes}m)</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{m.location}</span>
                    <span className="inline-flex items-center gap-1 text-blue-600"><Bell className="w-3 h-3" />{m.reminder}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100">
                    <Button size="sm" variant="secondary" onClick={() => setActiveMeeting({ ...m })}>
                      <ListChecks className="w-3.5 h-3.5" />
                      Agenda & Notes
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => toggleComplete(m)}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {m.status === 'Completed' ? 'Reopen' : 'Mark Done'}
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await downloadMeetingIcs(m.id, `first90-${m.date.replace(/-/g, '')}.ics`);
                          notify('Calendar invite (.ics) downloaded');
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Could not export calendar invite', 'error');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      title="Export to calendar (.ics)"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .ics
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Meeting Modal */}
      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Schedule 1:1 or Review" subtitle="Add agenda items and set your reminder preference.">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <InputField label="Meeting Title" placeholder="e.g., Weekly 1:1 with Manager" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Meeting Type" value={type} onChange={(e) => setType(e.target.value as Meeting['type'])}>
              <option value="Manager 1:1">Manager 1:1</option>
              <option value="Milestone Review">Milestone Review</option>
              <option value="Coffee Chat">Coffee Chat</option>
              <option value="Cross-Functional">Cross-Functional</option>
              <option value="Skip-Level">Skip-Level</option>
            </SelectField>
            <InputField label="Attendee" value={attendee} onChange={(e) => setAttendee(e.target.value)} placeholder="Name" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <InputField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            <InputField label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            <InputField label="Minutes" type="number" min={15} max={180} value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Location / Link" value={location} onChange={(e) => setLocation(e.target.value)} />
            <SelectField label="Reminder" value={reminder} onChange={(e) => setReminder(e.target.value)}>
              <option value="15 min before">15 min before</option>
              <option value="1 hour before">1 hour before</option>
              <option value="1 day before">1 day before</option>
              <option value="No reminder">No reminder</option>
            </SelectField>
          </div>
          <TextAreaField label="Agenda (one item per line)" rows={3} value={agendaText} onChange={(e) => setAgendaText(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancel</Button>
            <Button type="submit">Schedule Meeting</Button>
          </div>
        </form>
      </Modal>

      {/* Active Meeting Agenda & Notes Modal */}
      <Modal
        open={Boolean(activeMeeting)}
        onClose={() => setActiveMeeting(null)}
        title={activeMeeting?.title || ''}
        subtitle={activeMeeting ? `${formatDate(activeMeeting.date)} at ${activeMeeting.time} · ${activeMeeting.attendee}` : ''}
      >
        {activeMeeting && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Talking Points Agenda</p>
              <ul className="space-y-1.5">
                {activeMeeting.agenda.map((item, idx) => (
                  <li key={idx} className="text-sm text-slate-700 bg-blue-50/60 border border-blue-100 rounded-xl px-3 py-2 flex items-start gap-2">
                    <span className="text-blue-600 font-bold tabular-nums">{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <TextAreaField
              label="Meeting Notes & Action Items"
              rows={5}
              placeholder="Capture decisions, feedback, and next steps..."
              value={activeMeeting.notes}
              onChange={(e) => setActiveMeeting({ ...activeMeeting, notes: e.target.value })}
            />
            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => toggleComplete(activeMeeting)}>
                <CheckCircle2 className="w-4 h-4" />
                {activeMeeting.status === 'Completed' ? 'Mark Upcoming' : 'Mark Completed'}
              </Button>
              <Button onClick={saveMeetingNotes}>Save Notes</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
