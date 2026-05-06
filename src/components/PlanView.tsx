import { useState } from 'react';
import {
  ROUTINE, SUBJECTS, WEEK_TASKS, CURRICULUM,
  subjectById, nextTopicsFor,
  type WeekTask, type LogEntry
} from '../data/routineData';

interface Props {
  accent: string;
  addLog: (entry: Omit<LogEntry, 'ts'>) => void;
}

export default function PlanView({ accent, addLog }: Props) {
  const [mode, setMode] = useState<'morning' | 'weekly'>('morning');
  return (
    <div className="pl-wrap">
      <div className="pl-mode-tabs">
        <button
          className={mode === 'morning' ? 'active' : ''}
          onClick={() => setMode('morning')}
          style={mode === 'morning' ? { background: accent } : {}}
        >
          Morning ritual
        </button>
        <button
          className={mode === 'weekly' ? 'active' : ''}
          onClick={() => setMode('weekly')}
          style={mode === 'weekly' ? { background: accent } : {}}
        >
          Weekly tasks
        </button>
      </div>
      {mode === 'morning' && <PlanMorning accent={accent} addLog={addLog} />}
      {mode === 'weekly'  && <PlanWeekly  accent={accent} />}
    </div>
  );
}

function PlanMorning({ accent, addLog }: { accent: string; addLog: (e: Omit<LogEntry, 'ts'>) => void }) {
  const studyBlocks = ROUTINE.filter(b => b.studySlot);
  const [picks, setPicks] = useState<Record<string, string>>({
    r6: 'math', r8: 'electronics', r11: 'cs', r13: 'handson',
  });
  const [top3, setTop3] = useState([
    'Finish Fractions — exercise set 4',
    'Sedra ch.1 — charge & current',
    'Recursion problem set — 6 exercises',
  ]);

  return (
    <div className="pl-morning">
      <div className="pl-section-head">
        <h2>Morning planning ritual</h2>
        <span className="pl-section-sub">8:15 — 8:25 · This is the only planning you need to do today</span>
      </div>

      <div className="pl-morn-grid">
        <div className="pl-card">
          <div className="pl-card-head">
            <h3>Top 3 for today</h3>
            <span>What MUST move forward today.</span>
          </div>
          {[0, 1, 2].map(i => (
            <div key={i} className="pl-top3-row">
              <span className="pl-top3-num" style={{ background: accent }}>{i + 1}</span>
              <input
                type="text"
                value={top3[i] || ''}
                placeholder="Type task…"
                onChange={e => { const next = [...top3]; next[i] = e.target.value; setTop3(next); }}
              />
            </div>
          ))}
          <div className="pl-card-hint">Tip: pulled from your weekly task pool. You can also free-type.</div>
        </div>

        <div className="pl-card">
          <div className="pl-card-head">
            <h3>Today's deep-work blocks</h3>
            <span>Pick a subject for each. System resumes from your last topic.</span>
          </div>
          <div className="pl-blocks">
            {studyBlocks.map(b => {
              const subjId = picks[b.id];
              const subj   = subjId ? subjectById(subjId) : null;
              const next   = subj ? nextTopicsFor(subj.id, 2) : [];
              return (
                <div key={b.id} className="pl-block-row">
                  <div className="pl-block-time">
                    <span className="pl-block-range">{b.start}–{b.end}</span>
                    <span className="pl-block-title">{b.title}</span>
                  </div>
                  <div className="pl-block-subj">
                    {SUBJECTS.map(s => (
                      <button
                        key={s.id}
                        className="pl-subj-chip"
                        onClick={() => setPicks({ ...picks, [b.id]: s.id })}
                        style={subjId === s.id
                          ? { background: s.accent, color: 'white', borderColor: s.accent }
                          : { borderColor: s.accent + '60', color: s.accent }}
                      >
                        {s.short}
                      </button>
                    ))}
                  </div>
                  {subj && next.length > 0 && (
                    <div className="pl-block-resume">
                      <span className="pl-block-resume-tag" style={{ color: subj.accent }}>Resume:</span>
                      <span className="pl-block-resume-topic">{next[0].label}</span>
                      {next[1] && <span className="pl-block-resume-then">then {next[1].label.slice(0, 40)}…</span>}
                      <button className="pl-block-resume-change">change</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pl-card pl-card-energy">
          <div className="pl-card-head">
            <h3>Today's energy forecast</h3>
            <span>From your last 14 days of check-ins.</span>
          </div>
          <EnergyForecast accent={accent} />
          <div className="pl-card-hint">You're typically high-energy 09:00–11:30. Schedule the hardest subject there.</div>
        </div>

        <button
          className="pl-confirm"
          style={{ background: accent }}
          onClick={() => addLog({ type: 'note', label: 'Morning plan locked in' })}
        >
          Lock in today's plan
        </button>
      </div>
    </div>
  );
}

function EnergyForecast({ accent }: { accent: string }) {
  const data = [2, 2, 2, 3, 4, 4.2, 4.5, 4.4, 4, 3.5, 3, 2.5, 2.8, 3.5, 3.8, 3.5, 3];
  const max = 5;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 340},${80 - (v / max) * 75}`).join(' ');
  return (
    <svg viewBox="0 0 340 80" className="pl-forecast">
      <defs>
        <linearGradient id="enFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.25" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="url(#enFill)" stroke="none" points={`0,80 ${pts} 340,80`} />
      <polyline fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" points={pts} />
      {data.map((v, i) => (
        <circle key={i} cx={(i / (data.length - 1)) * 340} cy={80 - (v / max) * 75} r="2" fill={accent} />
      ))}
    </svg>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function PlanWeekly({ accent }: { accent: string }) {
  const [tasks, setTasks] = useState<WeekTask[]>(WEEK_TASKS);
  const [draft, setDraft] = useState({
    subject: 'math', label: '', est: 30, due: 'Tue', priority: 'med' as WeekTask['priority'],
  });

  const addTask = () => {
    if (!draft.label.trim()) return;
    setTasks([...tasks, { id: 'tn-' + Date.now(), ...draft, status: 'todo' as const }]);
    setDraft({ ...draft, label: '' });
  };

  const bySubject = SUBJECTS.map(s => ({ subj: s, items: tasks.filter(t => t.subject === s.id) }));

  return (
    <div className="pl-weekly">
      <div className="pl-section-head">
        <h2>Weekly tasks</h2>
        <span className="pl-section-sub">All to-dos this week, grouped by subject.</span>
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
                <div key={t.id} className={`pl-week-item ${t.status}`}>
                  <div className="pl-week-label">{t.label}</div>
                  <div className="pl-week-meta">
                    <span>{t.est}m</span> · <span>{t.due}</span>
                    <span className={`pl-prio prio-${t.priority}`}>{t.priority}</span>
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
