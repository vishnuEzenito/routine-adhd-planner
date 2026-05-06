import React, { useState, useEffect, useMemo } from 'react';
import {
  ROUTINE, TODAY_PLAN, subjectById, topicById, taskById, toMin,
  type LogEntry, type RoutineBlock
} from '../data/routineData';

interface Props {
  now: Date;
  logs: LogEntry[];
  addLog: (entry: Omit<LogEntry, 'ts'>) => void;
  completeBlock: (id: string, done: boolean) => void;
  completedIds: Set<string>;
  accent: string;
  focusMode?: boolean;
}

export default function DailyTracker({ now, addLog, completeBlock, completedIds, accent, focusMode }: Props) {
  const computedIdx = useMemo(() => {
    const cur = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    let i = ROUTINE.findIndex(b => cur >= b.start && cur <= b.end);
    if (i === -1) i = ROUTINE.findIndex(b => cur < b.start);
    if (i === -1) i = ROUTINE.length - 1;
    return i;
  }, [now]);

  const [idx, setIdx] = useState(computedIdx);
  useEffect(() => { setIdx(computedIdx); }, [computedIdx]);

  const [subDone, setSubDone] = useState<Record<string, boolean>>({});
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showQuickLog, setShowQuickLog] = useState(false);

  useEffect(() => { setSubDone({}); }, [idx]);

  const block = ROUTINE[idx];
  const next = ROUTINE[idx + 1];
  const assignment = TODAY_PLAN.assignments[block.id];

  const subtasks = useMemo(() => {
    if (block.studySlot && assignment) {
      const subj = subjectById(assignment.subject);
      const topic = topicById(assignment.subject, assignment.topic);
      const task = assignment.task ? taskById(assignment.task) : null;
      const items: { label: string; kind: string; subj?: typeof subj }[] = [];
      if (topic) items.push({ label: `Resume: ${topic.label}`, kind: 'topic', subj });
      if (task)  items.push({ label: task.label, kind: 'task' });
      items.push({ label: 'Phone in another room', kind: 'rule' });
      items.push({ label: 'Mark stop-point when done', kind: 'rule' });
      return items;
    }
    return (block.sub || []).map(s => ({ label: s, kind: 'check' }));
  }, [block, assignment]);

  const remaining = useMemo(() => {
    const [eh, em] = block.end.split(':').map(Number);
    const end = new Date(now); end.setHours(eh, em, 0, 0);
    let diff = Math.floor((end.getTime() - now.getTime()) / 1000);
    diff = Math.max(0, diff);
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return { h, m, s, total: diff };
  }, [now, block]);

  const blockLen = (toMin(block.end) - toMin(block.start)) * 60;
  const elapsed = blockLen - remaining.total;
  const progress = Math.max(0, Math.min(1, elapsed / Math.max(1, blockLen)));
  const isStudy = block.studySlot;
  const isComplete = completedIds.has(block.id);

  const dotColor = isStudy && assignment
    ? (subjectById(assignment.subject)?.accent || accent)
    : accent;

  return (
    <div className="dv-wrap" data-focus={focusMode ? 'true' : 'false'}>
      {!focusMode && (
        <div className="dv-strip">
          {ROUTINE.map((b, i) => {
            const done = completedIds.has(b.id);
            const cur = i === idx;
            return (
              <button
                key={b.id}
                className={`dv-strip-cell${done ? ' done' : ''}${cur ? ' current' : ''}`}
                onClick={() => setIdx(i)}
                title={`${b.start} ${b.title}`}
                style={cur ? { '--c': accent } as React.CSSProperties : {}}
              >
                <span className="dv-strip-time">{b.start}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="dv-card">
        <div className="dv-timer-zone">
          <div className="dv-meta">
            <div className="dv-time-range">
              <span className="dv-dot" style={{ background: dotColor }} />
              <span>{block.start} – {block.end}</span>
              <span className="dv-kind">{block.kind}</span>
            </div>
            <div className="dv-meta-actions">
              <button className="dv-mini-btn" onClick={() => setShowCheckIn(true)} title="How are you?">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><path d="M9 9h.01M15 9h.01M8 14s1.5 2 4 2 4-2 4-2"/>
                </svg>
              </button>
              <button className="dv-mini-btn" onClick={() => setShowQuickLog(true)} title="Quick log">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
              </button>
            </div>
          </div>

          <div className="dv-timer">
            <span className="dv-timer-num">{String(remaining.m + remaining.h * 60).padStart(2, '0')}</span>
            <span className="dv-timer-colon">:</span>
            <span className="dv-timer-num">{String(remaining.s).padStart(2, '0')}</span>
          </div>
          <div className="dv-timer-label">REMAINING</div>

          <div className="dv-progress">
            <div className="dv-progress-fill" style={{ width: `${progress * 100}%`, background: accent }} />
          </div>

          <h2 className="dv-title">{block.title}</h2>

          {isStudy && assignment && (
            <div className="dv-pill-row">
              {(() => {
                const subj = subjectById(assignment.subject);
                const task = assignment.task ? taskById(assignment.task) : null;
                if (!subj) return null;
                return (
                  <>
                    <span className="dv-pill" style={{ background: subj.accent + '15', color: subj.accent, borderColor: subj.accent + '40' }}>
                      {subj.name}
                    </span>
                    {task && (
                      <span className="dv-pill dv-pill-task">
                        {task.label.length > 32 ? task.label.slice(0, 32) + '…' : task.label}
                      </span>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>

        <div className="dv-content">
          {block.notes && <p className="dv-notes">{block.notes}</p>}

          {subtasks.length > 0 && (
            <ul className="dv-sublist">
              {subtasks.map((sub, i) => {
                const k = `${block.id}-${i}`;
                const done = !!subDone[k];
                return (
                  <li key={i} className={`dv-sub${done ? ' done' : ''}${sub.kind === 'topic' ? ' is-topic' : ''}`}>
                    <button
                      className="dv-sub-check"
                      onClick={() => setSubDone(s => ({ ...s, [k]: !done }))}
                      style={done && sub.kind === 'topic' && sub.subj ? { background: sub.subj.accent, borderColor: sub.subj.accent } : {}}
                    >
                      {done && (
                        <svg viewBox="0 0 10 10" width="11" height="11">
                          <polyline points="2,5 4,8 8,2" fill="none" stroke="white" strokeWidth="2"/>
                        </svg>
                      )}
                    </button>
                    <span className="dv-sub-label">{sub.label}</span>
                    {sub.kind === 'topic' && !done && (
                      <button className="dv-sub-other">change</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <button
            className={`dv-complete${isComplete ? ' done' : ''}`}
            onClick={() => completeBlock(block.id, !isComplete)}
          >
            {isComplete ? '✓ Block completed' : 'Complete block'}
          </button>

          <div className="dv-foot">
            <button className="dv-foot-btn">Reschedule</button>
            <button className="dv-foot-btn">Snooze 10m</button>
            {isStudy && (
              <button
                className="dv-foot-btn dv-foot-stop"
                onClick={() => addLog({ type: 'note', label: `Stopped: ${block.title} — mark resume point` })}
              >
                Mark stop-point
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="dv-nav">
        <button onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>‹ Prev</button>
        <span className="dv-nav-next">
          <span className="dv-nav-label">NEXT · {next?.start || '—'}</span>
          <span className="dv-nav-title">{next?.title || 'End of day'}</span>
        </span>
        <button onClick={() => setIdx(Math.min(ROUTINE.length - 1, idx + 1))} disabled={idx === ROUTINE.length - 1}>Next ›</button>
      </div>

      {showCheckIn && (
        <CheckInPopup
          onClose={() => setShowCheckIn(false)}
          onLog={(payload) => { addLog(payload); setShowCheckIn(false); }}
          accent={accent}
        />
      )}
      {showQuickLog && (
        <QuickLogPopup
          onClose={() => setShowQuickLog(false)}
          onLog={(payload) => { addLog(payload); setShowQuickLog(false); }}
          accent={accent}
        />
      )}
    </div>
  );
}

// ── Check-in popup ──
function CheckInPopup({ onClose, onLog, accent }: { onClose: () => void; onLog: (e: Omit<LogEntry, 'ts'>) => void; accent: string }) {
  const [v, setV] = useState({ focus: 3, energy: 3, overwhelm: 2, mood: 3 });
  const [note, setNote] = useState('');
  const params = [
    { k: 'focus' as const,     label: 'Focus / Clarity', low: 'Scattered',  high: 'Locked-in' },
    { k: 'energy' as const,    label: 'Energy',          low: 'Drained',    high: 'Energised' },
    { k: 'overwhelm' as const, label: 'Overwhelm',       low: 'Calm',       high: 'Overloaded' },
    { k: 'mood' as const,      label: 'Mood',            low: 'Low',        high: 'Great' },
  ];
  return (
    <div className="dv-popup-bg" onClick={onClose}>
      <div className="dv-popup" onClick={e => e.stopPropagation()}>
        <div className="dv-popup-head">
          <span>How are you right now?</span>
          <button onClick={onClose}>×</button>
        </div>
        {params.map(p => (
          <div className="dv-slider" key={p.k}>
            <div className="dv-slider-row">
              <span>{p.label}</span><b>{v[p.k]}/5</b>
            </div>
            <input type="range" min={1} max={5} step={1} value={v[p.k]}
              style={{ accentColor: accent }}
              onChange={e => setV({ ...v, [p.k]: +e.target.value })} />
            <div className="dv-slider-foot"><span>{p.low}</span><span>{p.high}</span></div>
          </div>
        ))}
        <textarea
          placeholder="Optional — how are you feeling? (free-text)"
          value={note}
          onChange={e => setNote(e.target.value)}
        />
        <button
          className="dv-popup-cta"
          style={{ background: accent }}
          onClick={() => onLog({
            type: 'checkin',
            label: `Focus ${v.focus}, Energy ${v.energy}, Overwhelm ${v.overwhelm}, Mood ${v.mood}${note ? ` — ${note}` : ''}`,
          })}
        >
          Log Check-in
        </button>
      </div>
    </div>
  );
}

// ── Quick log popup ──
type LogType = LogEntry['type'];

function QuickLogPopup({ onClose, onLog, accent }: { onClose: () => void; onLog: (e: Omit<LogEntry, 'ts'>) => void; accent: string }) {
  const [type, setType] = useState<LogType>('note');
  const [label, setLabel] = useState('');
  const types: { id: LogType; label: string }[] = [
    { id: 'note',        label: 'Feeling / note' },
    { id: 'distraction', label: 'Distraction' },
    { id: 'meal',        label: 'Meal' },
    { id: 'meds',        label: 'Meds' },
    { id: 'sleep',       label: 'Sleep' },
  ];
  return (
    <div className="dv-popup-bg" onClick={onClose}>
      <div className="dv-popup" onClick={e => e.stopPropagation()}>
        <div className="dv-popup-head">
          <span>Quick log</span>
          <button onClick={onClose}>×</button>
        </div>
        <div className="dv-quicklog-types">
          {types.map(t => (
            <button
              key={t.id}
              className={`dv-qchip${type === t.id ? ' active' : ''}`}
              style={type === t.id ? { borderColor: accent, color: accent } : {}}
              onClick={() => setType(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <textarea
          placeholder="What happened?"
          value={label}
          onChange={e => setLabel(e.target.value)}
          autoFocus
        />
        <button
          className="dv-popup-cta"
          style={{ background: accent }}
          disabled={!label.trim()}
          onClick={() => onLog({ type, label: label.trim() })}
        >
          Log
        </button>
      </div>
    </div>
  );
}
