import { useState, useMemo } from 'react';
import { SUBJECTS, ROUTINE } from '../data/routineData';
import type { LogEntry } from '../data/routineData';

interface Props {
  accent: string;
  logs: LogEntry[];
}

type HeatMap = Record<string, { sum: number; n: number }>;

function heatColor(v: number, accent: string): string {
  if (!v || v < 0.5) return 'rgba(180,180,180,0.05)';
  const alpha = Math.min(1, v / 5);
  return `color-mix(in oklab, ${accent} ${Math.round(alpha * 100)}%, white)`;
}

export default function Retrospect({ accent, logs }: Props) {
  const [range, setRange] = useState<'week' | 'month'>('week');

  const heat = useMemo<HeatMap>(() => {
    const m: HeatMap = {};
    logs.forEach(l => {
      if (l.type !== 'checkin') return;
      const d   = new Date(l.ts);
      const dow = (d.getDay() + 6) % 7;
      const hr  = d.getHours();
      const moodMatch   = l.label.match(/Mood (\d)/);
      const energyMatch = l.label.match(/Energy (\d)/);
      const mood   = parseInt(moodMatch?.[1]   || '3');
      const energy = parseInt(energyMatch?.[1] || '3');
      const score  = (mood + energy) / 2;
      const k = `${dow}-${hr}`;
      if (!m[k]) m[k] = { sum: 0, n: 0 };
      m[k].sum += score;
      m[k].n   += 1;
    });
    return m;
  }, [logs]);

  const subjectHours: Record<string, number> = { math: 7, electronics: 5, cs: 5, biomed: 1.75, handson: 4.5 };
  const totalHours = Object.values(subjectHours).reduce((a, b) => a + b, 0);

  const distractions = useMemo(() => logs.filter(l => l.type === 'distraction').slice(-10), [logs]);

  const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Real adherence: count block_complete entries per day over last 7 days
  const adherenceWeek = useMemo(() => {
    const days: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const dayStart = d.getTime();
      const dayEnd   = dayStart + 86400000;
      const completions = logs.filter(
        l => l.type === 'block_complete' && l.ts >= dayStart && l.ts < dayEnd
      ).length;
      days.push(Math.min(1, completions / Math.max(1, ROUTINE.length)));
    }
    return days;
  }, [logs]);

  const streak = useMemo(() => {
    let s = 0;
    for (let i = adherenceWeek.length - 1; i >= 0; i--) {
      if (adherenceWeek[i] > 0.5) s++; else break;
    }
    return s;
  }, [adherenceWeek]);

  return (
    <div className="rt-wrap">
      <div className="rt-section-head">
        <h2>Retrospect</h2>
        <span className="rt-section-sub">Patterns from your logs. The point is to see — not to judge.</span>
        <div className="rt-range">
          {(['week', 'month'] as const).map(r => (
            <button key={r} className={range === r ? 'active' : ''} onClick={() => setRange(r)}
              style={range === r ? { background: accent, color: 'white' } : {}}>
              This {r}
            </button>
          ))}
        </div>
      </div>

      <div className="rt-grid">
        {/* Heatmap */}
        <div className="rt-card rt-card-heat">
          <div className="rt-card-head">
            <h3>Mood × Energy heatmap</h3>
            <span>When you're typically high vs low. Use bright zones for hard work.</span>
          </div>
          <Heatmap heat={heat} accent={accent} />
          <div className="rt-heat-legend">
            <span>Drained</span>
            <div className="rt-heat-scale">
              {[1, 2, 3, 4, 5].map(v => (
                <span key={v} style={{ background: heatColor(v, accent) }} />
              ))}
            </div>
            <span>Locked-in</span>
          </div>
        </div>

        {/* Best hours */}
        <div className="rt-card">
          <div className="rt-card-head"><h3>Best hours for deep work</h3></div>
          <BestHours heat={heat} accent={accent} />
        </div>

        {/* Subject distribution */}
        <div className="rt-card">
          <div className="rt-card-head"><h3>Where your hours actually went</h3></div>
          <div className="rt-dist">
            {SUBJECTS.map(s => {
              const h   = subjectHours[s.id] || 0;
              const pct = (h / totalHours) * 100;
              return (
                <div key={s.id} className="rt-dist-row">
                  <span className="rt-dist-name">
                    <span className="rt-dist-letter" style={{ background: s.accent }}>{s.short}</span>
                    {s.name}
                  </span>
                  <span className="rt-dist-bar">
                    <span style={{ width: `${pct}%`, background: s.accent }} />
                  </span>
                  <span className="rt-dist-num">{h}h</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Adherence */}
        <div className="rt-card">
          <div className="rt-card-head">
            <h3>Routine adherence</h3>
            <span>% of blocks completed each day.</span>
          </div>
          <div className="rt-adher">
            {WEEK_DAYS.map((d, i) => (
              <div key={d} className="rt-adher-col">
                <div className="rt-adher-bar">
                  <div style={{ height: `${adherenceWeek[i] * 100}%`, background: accent }} />
                </div>
                <span className="rt-adher-pct">{Math.round(adherenceWeek[i] * 100)}</span>
                <span className="rt-adher-day">{d}</span>
              </div>
            ))}
          </div>
          <div className="rt-streak">Streak: <b>{streak} day{streak !== 1 ? 's' : ''}</b></div>
        </div>

        {/* Distractions */}
        <div className="rt-card rt-card-wide">
          <div className="rt-card-head">
            <h3>What derailed you</h3>
            <span>Recent distractions worth noticing.</span>
          </div>
          {distractions.length === 0 ? (
            <div className="rt-empty">No distractions logged this week. Either you were focused — or you forgot to log.</div>
          ) : (
            <ul className="rt-distract-list">
              {distractions.map((l, i) => {
                const t = new Date(l.ts);
                return (
                  <li key={i}>
                    <span className="rt-distract-time">
                      {t.toLocaleDateString(undefined, { weekday: 'short' })} {String(t.getHours()).padStart(2, '0')}:{String(t.getMinutes()).padStart(2, '0')}
                    </span>
                    <span className="rt-distract-label">{l.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──

function Heatmap({ heat, accent }: { heat: HeatMap; accent: string }) {
  const days  = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = Array.from({ length: 17 }).map((_, i) => 6 + i);
  return (
    <div className="rt-heat">
      <div className="rt-heat-row rt-heat-axis">
        <div />
        {hours.map(h => (
          <div key={h} className="rt-heat-h">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</div>
        ))}
      </div>
      {days.map((d, di) => (
        <div key={d} className="rt-heat-row">
          <div className="rt-heat-d">{d}</div>
          {hours.map(h => {
            const v     = heat[`${di}-${h}`];
            const score = v ? v.sum / v.n : 0;
            return (
              <div key={h} className="rt-heat-cell"
                style={{ background: heatColor(score, accent) }}
                title={v ? `${score.toFixed(1)}/5 (n=${v.n})` : 'no data'} />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function BestHours({ heat, accent }: { heat: HeatMap; accent: string }) {
  const hours  = Array.from({ length: 17 }).map((_, i) => 6 + i);
  const byHour = hours.map(h => {
    let sum = 0, n = 0;
    for (let d = 0; d < 7; d++) {
      const v = heat[`${d}-${h}`];
      if (v) { sum += v.sum; n += v.n; }
    }
    return { h, score: n ? sum / n : 0 };
  });
  const max  = Math.max(1, ...byHour.map(b => b.score));
  const top3 = [...byHour].sort((a, b) => b.score - a.score).slice(0, 3);

  return (
    <div className="rt-best">
      <div className="rt-best-bars">
        {byHour.map(b => (
          <div key={b.h} className="rt-best-col">
            <div className="rt-best-bar"
              style={{
                height: `${(b.score / max) * 100}%`,
                background: top3.find(t => t.h === b.h) ? accent : '#cdd2d6',
              }} />
            <span>{b.h}</span>
          </div>
        ))}
      </div>
      <div className="rt-best-list">
        <span>Top deep-work windows:</span>
        {top3.map(t => <b key={t.h}>{String(t.h).padStart(2, '0')}:00</b>)}
      </div>
    </div>
  );
}
