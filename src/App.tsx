import React, { useEffect, useState, useCallback } from 'react';
import { googleApi } from './lib/google-api';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import DailyTracker from './components/DailyTracker';
import MasterSchedule from './components/MasterSchedule';
import PlanView from './components/PlanView';
import Retrospect from './components/Retrospect';
import LogPanel from './components/LogPanel';
import { SEED_LOGS, TODAY_PLAN, WEEK_TASKS, type LogEntry, type TodayPlan, type WeekTask } from './data/routineData';

const ACCENT = '#0097E6';

type View = 'daily' | 'master' | 'plan' | 'retro';

const NAV: { id: View; label: string; icon: React.ReactNode }[] = [
  {
    id: 'daily',
    label: 'Today',
    icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6"/><path d="M8 4v4l2.5 1.5"/></svg>,
  },
  {
    id: 'master',
    label: 'Master',
    icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/></svg>,
  },
  {
    id: 'plan',
    label: 'Plan',
    icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 4h9M5 8h9M5 12h9M2 4h.01M2 8h.01M2 12h.01"/></svg>,
  },
  {
    id: 'retro',
    label: 'Retrospect',
    icon: <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 13V3M2 13h12M5 11V8M8 11V5M11 11V7"/></svg>,
  },
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [view, setView] = useState<View>('daily');
  const [logs, setLogs] = useState<LogEntry[]>(SEED_LOGS);
  const [now, setNow] = useState(new Date());
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [logsOpen, setLogsOpen] = useState(false);
  // Lifted shared state so Plan, Today, and Master all read the same data
  const [todayPlan, setTodayPlan] = useState<TodayPlan>(TODAY_PLAN);
  const [weekTasks, setWeekTasks] = useState<WeekTask[]>(WEEK_TASKS);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    checkAuth();
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setIsAuthenticated(true);
        toast.success('Successfully connected to Google!');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const checkAuth = async () => {
    try {
      const { isAuthenticated } = await googleApi.getStatus();
      setIsAuthenticated(isAuthenticated);
    } catch {
      setIsAuthenticated(false);
    }
  };

  const handleLogin = async () => {
    try {
      const { url } = await googleApi.getAuthUrl();
      window.open(url, 'oauth_popup', 'width=600,height=700');
    } catch {
      toast.error('Failed to start login flow');
    }
  };

  const handleLogout = async () => {
    await googleApi.logout();
    setIsAuthenticated(false);
    toast.info('Logged out');
  };

  const addLog = useCallback((entry: Omit<LogEntry, 'ts'>) => {
    setLogs(prev => [...prev, { ts: Date.now(), ...entry }]);
  }, []);

  const completeBlock = useCallback((id: string, done: boolean) => {
    setCompletedIds(prev => {
      const next = new Set(prev);
      if (done) next.add(id); else next.delete(id);
      return next;
    });
    addLog({ type: 'block_complete', label: done ? `Block completed: ${id}` : `Block reopened: ${id}` });
  }, [addLog]);

  const navigate = useCallback((v: string) => setView(v as View), []);

  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)', color: 'var(--ink)', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      <header className="app-header">
        <div className="app-brand">
          <div className="app-logo">R</div>
          <div className="app-title">Routine</div>
          <div className="app-synced">{isAuthenticated ? 'Synced' : 'Local'}</div>
        </div>

        <nav className="app-nav">
          {NAV.map(n => (
            <button
              key={n.id}
              className={`app-nav-btn${view === n.id ? ' active' : ''}`}
              onClick={() => setView(n.id)}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
        </nav>

        <div className="app-right">
          <div className="app-time">{timeStr}</div>
          <button className="app-iconbtn" title="Log timeline" onClick={() => setLogsOpen(o => !o)}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 2h7a3 3 0 013 3v9H6a3 3 0 01-3-3V2z"/><path d="M3 2v9a3 3 0 003 3"/>
            </svg>
            <span className="badge" />
          </button>
          <button
            onClick={isAuthenticated ? handleLogout : handleLogin}
            style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', padding: '6px 12px', borderRadius: 8, background: 'none', border: '1px solid var(--line)', cursor: 'pointer' }}
          >
            {isAuthenticated ? 'Sign out' : 'Connect Google Calendar'}
          </button>
        </div>
      </header>

      <main className={`app-main is-${view}`}>
        {view === 'daily'  && (
          <DailyTracker
            now={now}
            logs={logs}
            addLog={addLog}
            completeBlock={completeBlock}
            completedIds={completedIds}
            accent={ACCENT}
            todayPlan={todayPlan}
            weekTasks={weekTasks}
            setWeekTasks={setWeekTasks}
          />
        )}
        {view === 'master' && (
          <MasterSchedule
            accent={ACCENT}
            completedIds={completedIds}
            addLog={addLog}
            todayPlan={todayPlan}
            setTodayPlan={setTodayPlan}
            weekTasks={weekTasks}
            setWeekTasks={setWeekTasks}
            onNavigate={navigate}
          />
        )}
        {view === 'plan'   && (
          <PlanView
            accent={ACCENT}
            addLog={addLog}
            todayPlan={todayPlan}
            setTodayPlan={setTodayPlan}
            weekTasks={weekTasks}
            setWeekTasks={setWeekTasks}
            onNavigate={navigate}
          />
        )}
        {view === 'retro'  && (
          <Retrospect accent={ACCENT} logs={logs} />
        )}
      </main>

      {logsOpen && (
        <LogPanel logs={logs} addLog={addLog} accent={ACCENT} onClose={() => setLogsOpen(false)} />
      )}

      <Toaster position="bottom-center" />
    </div>
  );
}
