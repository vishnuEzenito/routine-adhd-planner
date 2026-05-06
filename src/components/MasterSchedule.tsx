import React, { useState, useMemo } from 'react';
import {
  ROUTINE, SUBJECTS, CURRICULUM, WEEK_TASKS, TODAY_PLAN,
  subjectById, nextTopicsFor, taskById, toMin,
  type LogEntry
} from '../data/routineData';

interface Props {
  accent: string;
  completedIds: Set<string>;
  addLog: (entry: Omit<LogEntry, 'ts'>) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function MasterSchedule({ accent, completedIds, addLog }: Props) {
  const [tab, setTab] = useState<'week' | 'day' | 'dashboard'>('week');
  const tabs = [
    { id: 'week'      as const, label: 'Week board',       sub: 'Plan the week' },
    { id: 'day'       as const, label: 'Day timeline',     sub: 'Today, in detail' },
    { id: 'dashboard' as const, label: 'Subject progress', sub: 'How subjects are tracking' },
  ];
  return (
    <div className="ms-wrap">
      <div className="ms-tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`ms-tab${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
            style={tab === t.id ? { color: accent, borderBottomColor: accent } : {}}
          >
            <span className="ms-tab-label">{t.label}</span>
            <span className="ms-tab-sub">{t.sub}</span>
          </button>
        ))}
      </div>
      {tab === 'week'      && <WeekBoard      accent={accent} addLog={addLog} />}
      {tab === 'day'       && <DayTimeline    accent={accent} addLog={addLog} />}
      {tab === 'dashboard' && <Dashboard      accent={accent} completedIds={completedIds} />}
    </div>
  );
}

// ── Week Board ──
function WeekBoard({ accent, addLog }: { accent: string; addLog: (e: Omit<LogEntry, 'ts'>) => void }) {
  const [selected, setSelected] = useState<{ day: string; blockId: string } | null>(null);

  const weekAssignments = useMemo(() => {
    const out: Record<string, Record<string, string | null>> = {};
    DAYS.forEach((d, di) => {
      out[d] = {};
      ROUTINE.forEach(b => {
        if (!b.studySlot) return;
        if (di < 5) {
          const map: Record<string, string> = { r6: 'math', r8: 'electronics', r11: 'cs', r13: di === 4 ? 'biomed' : 'handson' };
          out[d][b.id] = map[b.id] || null;
        } else if (di === 5) {
          out[d][b.id] = 'handson';
        } else {
          out[d][b.id] = null;
        }
      });
    });
    return out;
  }, []);

  const todayDi = (new Date().getDay() + 6) % 7;

  return (
    <div className="ms-week">
      <div className="ms-section-head">
        <h2>This Week</h2>
        <span className="ms-section-sub">Master plan · Click a block to assign</span>
        <div className="ms-head-tools">
          <button className="ms-btn-ghost">+ Add task</button>
          <button className="ms-btn" style={{ background: accent }} onClick={() => addLog({ type: 'note', label: 'Week plan saved' })}>Save plan</button>
        </div>
      </div>

      <div className="ms-week-grid">
        <div className="ms-col ms-col-time">
          <div className="ms-cell-head">&nbsp;</div>
          {ROUTINE.map(b => (
            <div key={b.id} className={`ms-time-cell ${b.kind}`}>
              <div className="ms-time-range">{b.start}–{b.end}</div>
              <div className="ms-time-title">{b.title}</div>
            </div>
          ))}
        </div>
        {DAYS.map((day, di) => (
          <div key={day} className={`ms-col${di === todayDi ? ' ms-col-today' : ''}`}>
            <div className="ms-cell-head">
              <span className="ms-day-name">{day}</span>
              <span className="ms-day-date">{String(4 + di).padStart(2, '0')}</span>
            </div>
            {ROUTINE.map(b => {
              const subjId = weekAssignments[day]?.[b.id];
              const subj = subjId ? subjectById(subjId) : null;
              return (
                <div
                  key={b.id}
                  className={`ms-grid-cell ${b.kind}${b.studySlot ? ' is-study' : ''}${subj ? ' has-subj' : ''}`}
                  onClick={() => b.studySlot && setSelected({ day, blockId: b.id })}
                  style={subj ? { '--subj': subj.accent } as React.CSSProperties : {}}
                >
                  {subj ? (
                    <div className="ms-grid-tag">
                      <span className="ms-grid-letter" style={{ background: subj.accent }}>{subj.short}</span>
                      <span className="ms-grid-name">{subj.name.split(' ')[0]}</span>
                    </div>
                  ) : b.studySlot ? (
                    <span className="ms-grid-empty">+</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="ms-legend">
        {SUBJECTS.map(s => (
          <span key={s.id} className="ms-legend-item">
            <span className="ms-legend-dot" style={{ background: s.accent }} /> {s.name}
          </span>
        ))}
      </div>

      {selected && (
        <div className="ms-popup-bg" onClick={() => setSelected(null)}>
          <div className="ms-popup" onClick={e => e.stopPropagation()}>
            <div className="ms-popup-head">
              <span>{selected.day} — {ROUTINE.find(b => b.id === selected.blockId)?.title}</span>
              <button onClick={() => setSelected(null)}>×</button>
            </div>
            <p className="ms-popup-sub">Assign subject for this block</p>
            <div className="ms-subj-grid">
              {SUBJECTS.map(s => (
                <button key={s.id} className="ms-subj-btn" style={{ borderColor: s.accent, color: s.accent }}
                  onClick={() => setSelected(null)}>
                  <span className="ms-subj-letter" style={{ background: s.accent }}>{s.short}</span>
                  {s.name}
                </button>
              ))}
              <button className="ms-subj-btn ms-subj-clear" onClick={() => setSelected(null)}>Clear</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Day Timeline ──
function DayTimeline({ accent }: { accent: string; addLog: (e: Omit<LogEntry, 'ts'>) => void }) {
  const [selectedDay, setSelectedDay] = useState('Tue');
  const DAY_START = 6 * 60;
  const DAY_END   = 23 * 60;
  const SPAN      = DAY_END - DAY_START;
  const HOUR_W    = 60;

  return (
    <div className="ms-day">
      <div className="ms-section-head">
        <h2>Day timeline</h2>
        <span className="ms-section-sub">Blocks with subject assignments + task pool</span>
        <div className="ms-head-tools">
          <div className="ms-day-tabs">
            {DAYS.map(d => (
              <button key={d} className={selectedDay === d ? 'active' : ''} onClick={() => setSelectedDay(d)}
                style={selectedDay === d ? { background: accent, color: 'white' } : {}}>
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ms-day-grid">
        <div className="ms-tl">
          <div className="ms-tl-ruler" style={{ width: (SPAN / 60) * HOUR_W }}>
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="ms-tl-hour" style={{ left: i * HOUR_W }}>
                <span>{String(6 + i).padStart(2, '0')}:00</span>
              </div>
            ))}
          </div>
          <div className="ms-tl-track" style={{ width: (SPAN / 60) * HOUR_W }}>
            {ROUTINE.map(b => {
              const left = ((toMin(b.start) - DAY_START) / 60) * HOUR_W;
              const w    = ((toMin(b.end) - toMin(b.start)) / 60) * HOUR_W;
              const assignment = TODAY_PLAN.assignments[b.id];
              const subj = assignment ? subjectById(assignment.subject) : null;
              return (
                <div
                  key={b.id}
                  className={`ms-tl-block ${b.kind}${b.studySlot ? ' is-study' : ''}`}
                  style={{ left, width: w, '--subj': subj?.accent || 'transparent' } as React.CSSProperties}
                >
                  <div className="ms-tl-time">{b.start}–{b.end}</div>
                  <div className="ms-tl-title">{b.title}</div>
                  {subj && assignment && (
                    <div className="ms-tl-tag" style={{ background: subj.accent + '15', color: subj.accent, borderColor: subj.accent + '40' }}>
                      <span className="ms-tl-letter" style={{ background: subj.accent }}>{subj.short}</span>
                      {assignment.task
                        ? (taskById(assignment.task)?.label.slice(0, 24) + '…')
                        : subj.name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="ms-side">
          <div className="ms-card">
            <div className="ms-card-head">
              <h3>Task pool — this week</h3>
              <button className="ms-mini-add">+ Add</button>
            </div>
            <div className="ms-pool">
              {WEEK_TASKS.map(t => {
                const subj = subjectById(t.subject);
                if (!subj) return null;
                return (
                  <div key={t.id} className={`ms-pool-item ${t.status}`}>
                    <div className="ms-pool-left">
                      <span className="ms-pool-letter" style={{ background: subj.accent }}>{subj.short}</span>
                      <div className="ms-pool-content">
                        <div className="ms-pool-label">{t.label}</div>
                        <div className="ms-pool-meta">
                          <span>{t.est}m</span> · <span>due {t.due}</span> · <span className={`prio prio-${t.priority}`}>{t.priority}</span>
                        </div>
                      </div>
                    </div>
                    <span className={`ms-pool-status ${t.status}`}>{t.status === 'inprogress' ? '●' : '○'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ms-card">
            <div className="ms-card-head"><h3>Subject pipeline</h3></div>
            <div className="ms-pipe">
              {SUBJECTS.map(s => {
                const flat = CURRICULUM[s.id] || [];
                const done   = flat.filter(t => t.status === 'done').length;
                const inprog = flat.filter(t => t.status === 'inprogress').length;
                const total  = flat.length;
                const pct    = total ? ((done + inprog * 0.5) / total) * 100 : 0;
                const next   = nextTopicsFor(s.id, 1)[0];
                return (
                  <div key={s.id} className="ms-pipe-row">
                    <span className="ms-pipe-letter" style={{ background: s.accent }}>{s.short}</span>
                    <div className="ms-pipe-content">
                      <div className="ms-pipe-top">
                        <span className="ms-pipe-name">{s.name}</span>
                        <span className="ms-pipe-pct">{done}/{total}</span>
                      </div>
                      <div className="ms-pipe-bar">
                        <div className="ms-pipe-fill" style={{ width: `${pct}%`, background: s.accent }} />
                      </div>
                      {inprog > 0 && next && <div className="ms-pipe-inprog">In progress: {next.label}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard ──
function Dashboard({ accent, completedIds }: { accent: string; completedIds: Set<string> }) {
  const totalToday = ROUTINE.length;
  const completedCount = completedIds.size;
  const adherence = Math.round((completedCount / totalToday) * 100);

  return (
    <div className="ms-dash">
      <div className="ms-section-head">
        <h2>Master dashboard</h2>
        <span className="ms-section-sub">All systems at a glance</span>
      </div>

      <div className="ms-dash-grid">
        <div className="ms-card ms-card-hero">
          <div className="ms-card-head"><h3>Today</h3></div>
          <div className="ms-hero-num" style={{ color: accent }}>{adherence}%</div>
          <div className="ms-hero-sub">{completedCount} of {totalToday} blocks completed</div>
          <div className="ms-bar"><div className="ms-bar-fill" style={{ width: `${adherence}%`, background: accent }} /></div>
        </div>

        <div className="ms-card">
          <div className="ms-card-head"><h3>Top 3 today</h3></div>
          <ul className="ms-top3">
            {TODAY_PLAN.topThree.map(tid => {
              const t = taskById(tid);
              const subj = t ? subjectById(t.subject) : null;
              if (!t || !subj) return null;
              return (
                <li key={tid}>
                  <span className="ms-pool-letter" style={{ background: subj.accent, width: 22, height: 22, borderRadius: 5 }}>{subj.short}</span>
                  <span>{t.label}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="ms-card ms-card-pipeline">
          <div className="ms-card-head"><h3>Subject progress</h3></div>
          <div className="ms-pipe">
            {SUBJECTS.map(s => {
              const flat   = CURRICULUM[s.id] || [];
              const done   = flat.filter(t => t.status === 'done').length;
              const inprog = flat.filter(t => t.status === 'inprogress').length;
              const total  = flat.length;
              const pct    = total ? ((done + inprog * 0.5) / total) * 100 : 0;
              return (
                <div key={s.id} className="ms-pipe-row">
                  <span className="ms-pipe-letter" style={{ background: s.accent }}>{s.short}</span>
                  <div className="ms-pipe-content">
                    <div className="ms-pipe-top">
                      <span className="ms-pipe-name">{s.name}</span>
                      <span className="ms-pipe-pct">{done}/{total}</span>
                    </div>
                    <div className="ms-pipe-bar">
                      <div className="ms-pipe-fill" style={{ width: `${pct}%`, background: s.accent }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ms-card ms-card-tasks">
          <div className="ms-card-head"><h3>This week ({WEEK_TASKS.length} tasks)</h3></div>
          <div className="ms-pool">
            {WEEK_TASKS.slice(0, 6).map(t => {
              const subj = subjectById(t.subject);
              if (!subj) return null;
              return (
                <div key={t.id} className={`ms-pool-item ${t.status}`}>
                  <div className="ms-pool-left">
                    <span className="ms-pool-letter" style={{ background: subj.accent }}>{subj.short}</span>
                    <div className="ms-pool-content">
                      <div className="ms-pool-label">{t.label}</div>
                      <div className="ms-pool-meta"><span>{t.est}m · due {t.due}</span></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="ms-card">
          <div className="ms-card-head"><h3>Hands-on log</h3></div>
          <ul className="ms-handson">
            <li><b>Sat 09:00</b> Workshop session — sensor calibration</li>
            <li><b>Last Tue</b> Soldered op-amp board — 2h</li>
            <li><b>Last Sat</b> Lab visit — measured ECG signals</li>
            <li className="ms-handson-add">+ Add hands-on entry</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
