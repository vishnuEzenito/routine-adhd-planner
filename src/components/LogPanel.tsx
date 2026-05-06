import type { LogEntry } from '../data/routineData';

interface Props {
  logs: LogEntry[];
  addLog: (entry: Omit<LogEntry, 'ts'>) => void;
  accent: string;
  onClose: () => void;
}

export default function LogPanel({ logs, onClose }: Props) {
  const today = new Date().toDateString();
  const grouped: Record<string, LogEntry[]> = {};
  [...logs].reverse().forEach(l => {
    const d = new Date(l.ts).toDateString();
    if (!grouped[d]) grouped[d] = [];
    grouped[d].push(l);
  });
  const dayKeys = Object.keys(grouped);

  return (
    <div className="lg-panel">
      <div className="lg-head">
        <h3>Log timeline</h3>
        <span className="lg-count">{logs.length} entries</span>
        <button className="lg-close" onClick={onClose}>×</button>
      </div>

      <div className="lg-body">
        {dayKeys.map(dk => (
          <div key={dk} className="lg-day">
            <div className="lg-day-head">{dk === today ? 'Today' : dk}</div>
            <ul className="lg-list">
              {grouped[dk].map((l, i) => {
                const t = new Date(l.ts);
                const tt = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
                return (
                  <li key={i} className={`lg-item lg-${l.type}`}>
                    <span className="lg-time">{tt}</span>
                    <span className="lg-type">{l.type}</span>
                    <span className="lg-label">{l.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
