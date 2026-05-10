import { useState } from 'react';
import { SUBJECTS, type WeekTask, type LogEntry, type TodayPlan } from '../data/routineData';

interface Props {
  accent: string;
  addLog: (entry: Omit<LogEntry, 'ts'>) => void;
  todayPlan: TodayPlan;
  setTodayPlan: (p: TodayPlan) => void;
  weekTasks: WeekTask[];
  setWeekTasks: (tasks: WeekTask[]) => void;
  onNavigate: (v: string) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function PlanView({ accent, weekTasks, setWeekTasks }: Props) {
  const [draft, setDraft] = useState({
    subject: 'math', label: '', est: 30, due: 'Tue', priority: 'med' as WeekTask['priority'],
  });

  const addTask = () => {
    if (!draft.label.trim()) return;
    setWeekTasks([...weekTasks, { id: 'tn-' + Date.now(), ...draft, status: 'todo' as const }]);
    setDraft({ ...draft, label: '' });
  };

  const toggleStatus = (id: string) => {
    setWeekTasks(weekTasks.map(t => {
      if (t.id !== id) return t;
      const next: WeekTask['status'] = t.status === 'todo' ? 'inprogress' : t.status === 'inprogress' ? 'done' : 'todo';
      return { ...t, status: next };
    }));
  };

  const deleteTask = (id: string) => {
    setWeekTasks(weekTasks.filter(t => t.id !== id));
  };

  const bySubject = SUBJECTS.map(s => ({ subj: s, items: weekTasks.filter(t => t.subject === s.id) }));

  return (
    <div className="pl-wrap">
      <div className="pl-section-head">
        <h2>Tasks this week</h2>
        <span className="pl-section-sub">All to-dos this week, grouped by subject. Click to cycle status.</span>
      </div>

      <div className="pl-add">
        <select value={draft.subject} onChange={e => setDraft({ ...draft, subject: e.target.value })}>
          {SUBJECTS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input
          type="text"
          placeholder="Add a task…"
          value={draft.label}
          onChange={e => setDraft({ ...draft, label: e.target.value })}
          onKeyDown={e => e.key === 'Enter' && addTask()}
        />
        <input
          type="number" min={5} max={240} step={5} value={draft.est}
          onChange={e => setDraft({ ...draft, est: +e.target.value })}
        />
        <select value={draft.due} onChange={e => setDraft({ ...draft, due: e.target.value })}>
          {DAYS.map(d => <option key={d}>{d}</option>)}
        </select>
        <select value={draft.priority} onChange={e => setDraft({ ...draft, priority: e.target.value as WeekTask['priority'] })}>
          <option value="low">low</option>
          <option value="med">med</option>
          <option value="high">high</option>
        </select>
        <button onClick={addTask} style={{ background: accent }}>+ Add</button>
      </div>

      <div className="pl-week-board">
        {bySubject.map(({ subj, items }) => (
          <div key={subj.id} className="pl-week-col">
            <div className="pl-week-col-head" style={{ borderColor: subj.accent }}>
              <span className="pl-week-letter" style={{ background: subj.accent }}>{subj.short}</span>
              <span className="pl-week-name">{subj.name}</span>
              <span className="pl-week-count">{items.length}</span>
            </div>
            <div className="pl-week-items">
              {items.length === 0 && <div className="pl-week-empty">no tasks</div>}
              {items.map(t => (
                <div key={t.id} className={`pl-week-item ${t.status}`} onClick={() => toggleStatus(t.id)} style={{ cursor: 'pointer' }}>
                  <div className="pl-week-label">{t.label}</div>
                  {t.resumeNote && <div className="pl-week-resume">{t.resumeNote}</div>}
                  <div className="pl-week-meta">
                    <span>{t.est}m</span> · <span>{t.due}</span>
                    <span className={`pl-prio prio-${t.priority}`}>{t.priority}</span>
                    <button
                      className="pl-week-del"
                      onClick={e => { e.stopPropagation(); deleteTask(t.id); }}
                      title="Remove task"
                    >×</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
