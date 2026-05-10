import React, { useState, useMemo, CSSProperties } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  useDroppable,
  useDraggable,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  ROUTINE, SUBJECTS, CURRICULUM, CURRICULA,
  subjectById, nextTopicsFor,
  type LogEntry, type TodayPlan, type WeekTask, type BlockAssignment, type CurriculumTopic,
} from '../data/routineData';

interface Props {
  accent: string;
  completedIds: Set<string>;
  addLog: (entry: Omit<LogEntry, 'ts'>) => void;
  todayPlan: TodayPlan;
  setTodayPlan: (p: TodayPlan) => void;
  weekTasks: WeekTask[];
  setWeekTasks: (tasks: WeekTask[]) => void;
  onNavigate: (v: string) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const KIND_COLORS: Record<string, string> = {
  core:     '#B5A3F0',
  activity: '#F0CB6F',
  break:    '#87DDD9',
  study:    '#0097E6',
};

export default function MasterSchedule({ accent, completedIds, addLog, todayPlan, setTodayPlan, weekTasks, setWeekTasks, onNavigate }: Props) {
  const [tab, setTab] = useState<'curriculum' | 'day' | 'dashboard'>('day');
  const tabs = [
    { id: 'curriculum' as const, label: 'Curriculum',       sub: 'Browse & add topics' },
    { id: 'day'        as const, label: 'Day timeline',     sub: 'Assign & track today' },
    { id: 'dashboard'  as const, label: 'Subject progress', sub: 'How subjects are tracking' },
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
      {tab === 'curriculum' && (
        <CurriculumBrowser
          accent={accent}
          weekTasks={weekTasks}
          setWeekTasks={setWeekTasks}
          onNavigate={onNavigate}
        />
      )}
      {tab === 'day' && (
        <DayTimeline
          accent={accent}
          todayPlan={todayPlan}
          setTodayPlan={setTodayPlan}
          weekTasks={weekTasks}
          onNavigate={onNavigate}
        />
      )}
      {tab === 'dashboard' && (
        <Dashboard
          accent={accent}
          completedIds={completedIds}
          weekTasks={weekTasks}
        />
      )}
    </div>
  );
}

// ── Curriculum Browser ──
function CurriculumBrowser({ accent, weekTasks, setWeekTasks, onNavigate }: {
  accent: string;
  weekTasks: WeekTask[];
  setWeekTasks: (tasks: WeekTask[]) => void;
  onNavigate: (v: string) => void;
}) {
  const [activeSubj, setActiveSubj] = useState('math');
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(new Set(['phase-1']));

  const curriculum = CURRICULA[activeSubj];

  const togglePhase = (phaseId: string) => {
    setExpandedPhases(prev => {
      const next = new Set(prev);
      if (next.has(phaseId)) next.delete(phaseId); else next.add(phaseId);
      return next;
    });
  };

  const addTopicAsTask = (topic: CurriculumTopic) => {
    const already = weekTasks.find(t => t.curriculumRef === topic.id);
    if (already) return;
    const newTask: WeekTask = {
      id: 'ct-' + Date.now(),
      subject: activeSubj,
      label: topic.label,
      est: 60,
      due: 'Fri',
      priority: 'med',
      status: topic.status === 'done' ? 'done' : topic.status === 'inprogress' ? 'inprogress' : 'todo',
      curriculumRef: topic.id,
      progress: topic.progress,
    };
    setWeekTasks([...weekTasks, newTask]);
  };

  const topicCount = (subjId: string) => {
    const cur = CURRICULA[subjId];
    if (!cur) return 0;
    return cur.phases.reduce((n, p) => n + p.topics.length, 0);
  };

  return (
    <div className="ms-cb">
      {/* Subject sidebar */}
      <div className="ms-cb-sidebar">
        {SUBJECTS.map(s => (
          <button
            key={s.id}
            className={`ms-cb-nav-btn${activeSubj === s.id ? ' active' : ''}`}
            style={activeSubj === s.id ? { borderColor: s.accent, color: s.accent, background: s.accent + '10' } : {}}
            onClick={() => setActiveSubj(s.id)}
          >
            <span className="ms-cb-nav-letter" style={{ background: s.accent }}>{s.short}</span>
            <span className="ms-cb-nav-name">{s.name}</span>
            {CURRICULA[s.id] && (
              <span className="ms-cb-nav-count">{topicCount(s.id)}</span>
            )}
          </button>
        ))}
      </div>

      {/* Content area */}
      <div className="ms-cb-content">
        {!curriculum ? (
          <div className="ms-cb-empty">
            <div className="ms-cb-empty-icon">📋</div>
            <div>No curriculum loaded for {SUBJECTS.find(s => s.id === activeSubj)?.name}</div>
            <div className="ms-cb-empty-sub">Curriculum JSON will be added in a future update</div>
          </div>
        ) : (
          <>
            <div className="ms-cb-header">
              <h2>{curriculum.subject.name}</h2>
              <span className="ms-cb-header-sub">{curriculum.phases.length} phases · {topicCount(activeSubj)} topics</span>
              <button className="ms-btn-ghost" onClick={() => onNavigate('plan')}>View tasks →</button>
            </div>
            {curriculum.phases.map(phase => {
              const isExpanded = expandedPhases.has(phase.id);
              const doneCount = phase.topics.filter(t => {
                const wt = weekTasks.find(wk => wk.curriculumRef === t.id);
                return wt ? wt.status === 'done' : t.status === 'done';
              }).length;
              return (
                <div key={phase.id} className="ms-cb-phase">
                  <div className="ms-cb-phase-head" onClick={() => togglePhase(phase.id)}>
                    <div className="ms-cb-phase-left">
                      <span className="ms-cb-phase-toggle">{isExpanded ? '▾' : '▸'}</span>
                      <div>
                        <div className="ms-cb-phase-name">{phase.name}</div>
                        <div className="ms-cb-phase-focus">{phase.focus}</div>
                      </div>
                    </div>
                    <div className="ms-cb-phase-right">
                      <span className="ms-cb-phase-grade">Gr {phase.gradeRange[0]}–{phase.gradeRange[1]}</span>
                      <span className="ms-cb-phase-type">{phase.phaseType}</span>
                      <span className="ms-cb-phase-prog">{doneCount}/{phase.topics.length}</span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="ms-cb-topics">
                      {phase.topics.map(topic => {
                        const existingTask = weekTasks.find(wk => wk.curriculumRef === topic.id);
                        const status = existingTask ? existingTask.status : topic.status;
                        const progress = existingTask?.progress ?? topic.progress;
                        const subj = SUBJECTS.find(s => s.id === activeSubj);
                        return (
                          <div key={topic.id} className={`ms-cb-topic status-${status}`}>
                            <div
                              className="ms-cb-topic-dot"
                              style={status === 'done' ? { background: '#22c55e' }
                                : status === 'inprogress' ? { background: subj?.accent || accent }
                                : {}}
                            />
                            <div className="ms-cb-topic-info">
                              <div className="ms-cb-topic-label">
                                {topic.label}
                                {topic.grade && <span className="ms-cb-topic-grade">Gr {topic.grade}</span>}
                              </div>
                              {topic.subtopics.length > 0 && (
                                <div className="ms-cb-topic-subs">{topic.subtopics.slice(0, 3).join(' · ')}{topic.subtopics.length > 3 ? ` +${topic.subtopics.length - 3}` : ''}</div>
                              )}
                              {topic.notes && <div className="ms-cb-topic-note">{topic.notes}</div>}
                              {progress > 0 && (
                                <div className="ms-cb-topic-prog">
                                  <div className="ms-cb-topic-prog-fill" style={{ width: `${progress * 100}%`, background: subj?.accent || accent }} />
                                </div>
                              )}
                            </div>
                            <button
                              className={`ms-cb-topic-add${existingTask ? ' added' : ''}`}
                              style={existingTask ? {} : { borderColor: subj?.accent, color: subj?.accent }}
                              onClick={() => existingTask ? onNavigate('plan') : addTopicAsTask(topic)}
                              title={existingTask ? 'View in tasks' : 'Add to this week\'s tasks'}
                            >
                              {existingTask ? '✓ In tasks' : '+ Add'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

// ── Day Timeline (with DnD) ──
function DayTimeline({ accent, todayPlan, setTodayPlan, weekTasks, onNavigate }: {
  accent: string;
  todayPlan: TodayPlan;
  setTodayPlan: (p: TodayPlan) => void;
  weekTasks: WeekTask[];
  onNavigate: (v: string) => void;
}) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState('Tue');

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTaskId(null);
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    const blockId = String(over.id);
    const task = weekTasks.find(t => t.id === taskId);
    const block = ROUTINE.find(b => b.id === blockId);
    if (!task || !block || !block.studySlot) return;
    const topics = nextTopicsFor(task.subject, 1);
    const topicId = topics[0]?.id || '';
    setTodayPlan({
      ...todayPlan,
      assignments: {
        ...todayPlan.assignments,
        [blockId]: { subject: task.subject, topic: topicId, task: taskId },
      },
    });
  };

  const activeTask = activeTaskId ? weekTasks.find(t => t.id === activeTaskId) : null;


  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="ms-day">
        <div className="ms-section-head">
          <h2>Day timeline</h2>
          <span className="ms-section-sub">Drag tasks onto study blocks · or click Assign</span>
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

        <div className="ms-vtl-wrap">
          {/* Block list */}
          <div className="ms-vtl-list">
            {ROUTINE.map(b => {
              const startMin = parseInt(b.start.split(':')[0]) * 60 + parseInt(b.start.split(':')[1]);
              const endMin   = parseInt(b.end.split(':')[0])   * 60 + parseInt(b.end.split(':')[1]);
              const durMin   = endMin - startMin;
              const assignment = todayPlan.assignments[b.id];
              const subj = assignment ? subjectById(assignment.subject) : null;
              const task = assignment?.task ? weekTasks.find(t => t.id === assignment.task) : null;
              const barColor = b.studySlot ? (subj?.accent || '#ccc') : (KIND_COLORS[b.kind] || '#ccc');

              if (b.studySlot) {
                return (
                  <DroppableBlock
                    key={b.id}
                    block={b}
                    durMin={durMin}
                    subj={subj}
                    task={task}
                    barColor={barColor}
                    accent={accent}
                    isDragging={activeTaskId !== null}
                    onAssign={() => onNavigate('plan')}
                    onClear={() => {
                      const next = { ...todayPlan.assignments };
                      delete next[b.id];
                      setTodayPlan({ ...todayPlan, assignments: next });
                    }}
                  />
                );
              }

              return (
                <div key={b.id} className={`ms-vtl-row kind-${b.kind}`}>
                  <div className="ms-vtl-time">
                    <span className="ms-vtl-start">{b.start}</span>
                    <span className="ms-vtl-dur">{durMin}m</span>
                  </div>
                  <div className="ms-vtl-bar" style={{ background: barColor }} />
                  <div className="ms-vtl-content">
                    <div className="ms-vtl-title">{b.title}</div>
                    {b.notes && <p className="ms-vtl-note">{b.notes.slice(0, 80)}{b.notes.length > 80 ? '…' : ''}</p>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sidebar */}
          <div className="ms-side">
            {/* Energy Forecast */}
            <div className="ms-card ms-card-energy">
              <div className="ms-card-head">
                <h3>Energy forecast</h3>
                <span>Avg from last 14 days of check-ins</span>
              </div>
              <EnergyForecast accent={accent} />
            </div>

            {/* Task Pool */}
            <div className="ms-card">
              <div className="ms-card-head">
                <h3>Task pool</h3>
                <button className="ms-mini-add" onClick={() => onNavigate('plan')}>+ Add</button>
              </div>
              <div className="ms-pool">
                {SUBJECTS.map(s => {
                  const tasks = weekTasks.filter(t => t.subject === s.id && t.status !== 'done');
                  if (tasks.length === 0) return null;
                  return (
                    <div key={s.id} className="ms-pool-group">
                      <div className="ms-pool-group-head">
                        <span style={{ background: s.accent }} className="ms-pool-group-dot" />
                        {s.name}
                      </div>
                      {tasks.map(t => (
                        <DraggableTask key={t.id} task={t} subj={s} />
                      ))}
                    </div>
                  );
                })}
                {weekTasks.filter(t => t.status !== 'done').length === 0 && (
                  <div className="ms-pool-empty">All tasks done! Add more via Plan →</div>
                )}
              </div>
            </div>

            {/* Subject status — combined where-left-off + pipeline */}
            <SubjectStatus weekTasks={weekTasks} accent={accent} />
          </div>
        </div>
      </div>

      {/* Drag overlay */}
      <DragOverlay>
        {activeTask && (() => {
          const s = subjectById(activeTask.subject);
          if (!s) return null;
          return (
            <div className="ms-pool-item is-dragging" style={{ opacity: 0.9 }}>
              <div className="ms-pool-left">
                <span className="ms-pool-letter" style={{ background: s.accent }}>{s.short}</span>
                <div className="ms-pool-content">
                  <div className="ms-pool-label">{activeTask.label}</div>
                  <div className="ms-pool-meta">{activeTask.est}m · {activeTask.due}</div>
                </div>
              </div>
            </div>
          );
        })()}
      </DragOverlay>
    </DndContext>
  );
}

// Droppable study block row
function DroppableBlock({ block, durMin, subj, task, barColor, accent, isDragging, onAssign, onClear }: {
  key?: React.Key;
  block: typeof ROUTINE[0];
  durMin: number;
  subj: ReturnType<typeof subjectById>;
  task: WeekTask | undefined | null;
  barColor: string;
  accent: string;
  isDragging: boolean;
  onAssign: () => void;
  onClear: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: block.id });
  return (
    <div
      ref={setNodeRef}
      className={`ms-vtl-row is-study kind-study${isOver ? ' is-drop-target' : ''}`}
      style={isOver ? { '--c': accent } as CSSProperties : {}}
    >
      <div className="ms-vtl-time">
        <span className="ms-vtl-start">{block.start}</span>
        <span className="ms-vtl-dur">{durMin}m</span>
      </div>
      <div className="ms-vtl-bar" style={{ background: barColor }} />
      <div className="ms-vtl-content">
        <div className="ms-vtl-title">{block.title}</div>
        {subj ? (
          <div
            className="ms-vtl-chip"
            style={{ background: subj.accent + '15', color: subj.accent, borderColor: subj.accent + '40' }}
          >
            <span className="ms-vtl-letter" style={{ background: subj.accent }}>{subj.short}</span>
            {task ? task.label : subj.name}
          </div>
        ) : isDragging ? (
          <div className="ms-vtl-drop-hint">Drop here to assign</div>
        ) : null}
      </div>
      {subj ? (
        <button className="ms-vtl-clear" onClick={onClear} title="Clear assignment">×</button>
      ) : !isDragging ? (
        <button className="ms-vtl-assign" onClick={onAssign}>Assign →</button>
      ) : null}
    </div>
  );
}

// Draggable task card
function DraggableTask({ task, subj }: { key?: React.Key; task: WeekTask; subj: typeof SUBJECTS[0] }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });
  return (
    <div
      ref={setNodeRef}
      className={`ms-pool-item ${task.status}${isDragging ? ' is-dragging' : ''}`}
      style={isDragging ? { opacity: 0.3 } : {}}
    >
      <div className="ms-pool-left">
        <div className="ms-pool-drag" {...listeners} {...attributes} title="Drag to assign">⠿</div>
        <span className="ms-pool-letter" style={{ background: subj.accent }}>{subj.short}</span>
        <div className="ms-pool-content">
          <div className="ms-pool-label">{task.label}</div>
          {task.resumeNote && <div className="ms-pool-resume">{task.resumeNote}</div>}
          <div className="ms-pool-meta">
            <span>{task.est}m</span> · <span>due {task.due}</span> · <span className={`prio prio-${task.priority}`}>{task.priority}</span>
          </div>
          {task.progress !== undefined && task.progress > 0 && (
            <div className="ms-pool-prog-bar">
              <div style={{ width: `${task.progress * 100}%`, background: subj.accent }} />
            </div>
          )}
        </div>
      </div>
      <span className={`ms-pool-status ${task.status}`}>{task.status === 'inprogress' ? '●' : '○'}</span>
    </div>
  );
}

// Energy Forecast SVG — rich time-axis version
const ENERGY_DATA = [
  { h: 6,  v: 1.8 }, // 06:00 Wake
  { h: 7,  v: 2.2 }, // 07:00
  { h: 8,  v: 3.0 }, // 08:00 Ramping
  { h: 9,  v: 4.0 }, // 09:00 Rising
  { h: 10, v: 4.5 }, // 10:00 Peak
  { h: 11, v: 4.4 }, // 11:00 Peak
  { h: 12, v: 3.8 }, // 12:00 Tapering
  { h: 13, v: 2.5 }, // 13:00 Post-lunch dip
  { h: 14, v: 2.2 }, // 14:00 Dip
  { h: 15, v: 3.2 }, // 15:00 Second wind
  { h: 16, v: 3.5 }, // 16:00
  { h: 17, v: 3.2 }, // 17:00
  { h: 18, v: 2.8 }, // 18:00
  { h: 19, v: 3.0 }, // 19:00 Light evening
  { h: 20, v: 2.5 }, // 20:00
  { h: 21, v: 1.8 }, // 21:00 Wind-down
  { h: 22, v: 1.2 }, // 22:00
];

function EnergyForecast({ accent }: { accent: string }) {
  const now = new Date();
  const nowH = now.getHours() + now.getMinutes() / 60;

  const W = 300; const H = 90;
  const padL = 22; const padR = 8; const padT = 8; const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const hMin = 6; const hMax = 22;
  const vMin = 1; const vMax = 5;

  const xOf = (h: number) => padL + ((h - hMin) / (hMax - hMin)) * plotW;
  const yOf = (v: number) => padT + plotH - ((v - vMin) / (vMax - vMin)) * plotH;

  const pts = ENERGY_DATA.map(d => `${xOf(d.h)},${yOf(d.v)}`).join(' ');
  const fillPts = `${xOf(hMin)},${padT + plotH} ${pts} ${xOf(hMax)},${padT + plotH}`;

  const nowX = xOf(Math.min(Math.max(nowH, hMin), hMax));
  const showNow = nowH >= hMin && nowH <= hMax;

  // Peak zone: hours where energy >= 4.0
  const peakStart = xOf(9); const peakEnd = xOf(12);

  // Y-axis gridlines at 2, 3, 4
  const gridLevels = [2, 3, 4];
  const yLabels = [{ v: 1, label: 'Low' }, { v: 3, label: 'Mid' }, { v: 5, label: 'High' }];

  return (
    <div className="ms-forecast-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="ms-forecast" preserveAspectRatio="none">
        <defs>
          <linearGradient id="enFillMs" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="peakFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.10" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Peak zone band */}
        <rect
          x={peakStart} y={padT}
          width={peakEnd - peakStart} height={plotH}
          fill={`url(#peakFill)`}
          rx="2"
        />

        {/* Horizontal gridlines */}
        {gridLevels.map(v => (
          <line key={v}
            x1={padL} y1={yOf(v)} x2={padL + plotW} y2={yOf(v)}
            stroke="var(--line)" strokeWidth="0.8" strokeDasharray="3 3"
          />
        ))}

        {/* Area fill */}
        <polygon fill="url(#enFillMs)" points={fillPts} />

        {/* Curve */}
        <polyline
          fill="none" stroke={accent} strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round"
          points={pts}
        />

        {/* Data dots at peak hours */}
        {ENERGY_DATA.filter(d => d.v >= 4.0).map(d => (
          <circle key={d.h} cx={xOf(d.h)} cy={yOf(d.v)} r="2.5" fill={accent} />
        ))}

        {/* Now marker */}
        {showNow && (
          <g>
            <line x1={nowX} y1={padT} x2={nowX} y2={padT + plotH}
              stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" opacity="0.7" />
            <circle cx={nowX} cy={padT + plotH + 3} r="3" fill={accent} />
          </g>
        )}

        {/* X-axis time labels */}
        {[6, 8, 10, 12, 14, 16, 18, 20, 22].map(h => (
          <text key={h}
            x={xOf(h)} y={H - 6}
            fontSize="7.5" fill="var(--muted)"
            textAnchor="middle"
          >
            {String(h).padStart(2, '0')}
          </text>
        ))}

        {/* Y-axis labels */}
        {yLabels.map(({ v, label }) => (
          <text key={v}
            x={padL - 3} y={yOf(v)}
            fontSize="6.5" fill="var(--muted)"
            textAnchor="end" dominantBaseline="middle"
          >
            {label}
          </text>
        ))}

        {/* X axis baseline */}
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH}
          stroke="var(--line)" strokeWidth="1" />
        {/* Y axis */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH}
          stroke="var(--line)" strokeWidth="1" />
      </svg>

      <div className="ms-forecast-legend">
        <span className="ms-forecast-peak-dot" style={{ background: accent }} />
        <span>Peak 09:00–12:00</span>
        {showNow && <><span className="ms-forecast-now-dot" style={{ background: accent }} /><span>Now</span></>}
        <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--muted)' }}>Harder work → peak windows</span>
      </div>
    </div>
  );
}

// Subject Status — combined pipeline + where-left-off with subject tabs
function SubjectStatus({ weekTasks, accent }: { weekTasks: WeekTask[]; accent: string }) {
  const [activeTab, setActiveTab] = useState(SUBJECTS[0].id);

  const subj = SUBJECTS.find(s => s.id === activeTab)!;
  const flat = CURRICULUM[activeTab] || [];
  const done   = flat.filter(t => t.status === 'done').length;
  const inprog = flat.filter(t => t.status === 'inprogress').length;
  const total  = flat.length;
  const pct    = total ? ((done + inprog * 0.5) / total) * 100 : 0;

  // Tasks for this subject
  const subjTasks = weekTasks.filter(t => t.subject === activeTab);
  const activeTasks = subjTasks.filter(t => t.status === 'inprogress');
  const todoTasks   = subjTasks.filter(t => t.status === 'todo');
  const doneTasks   = subjTasks.filter(t => t.status === 'done');

  // Current topic from CURRICULUM
  const currentTopic = flat.find(t => t.status === 'inprogress');
  const nextTopic    = flat.find(t => t.status === 'todo');

  return (
    <div className="ms-card ms-substat">
      <div className="ms-card-head"><h3>Subject status</h3></div>

      {/* Subject tabs */}
      <div className="ms-substat-tabs">
        {SUBJECTS.map(s => (
          <button
            key={s.id}
            className={`ms-substat-tab${activeTab === s.id ? ' active' : ''}`}
            style={activeTab === s.id ? { background: s.accent, borderColor: s.accent } : { borderColor: s.accent + '50' }}
            onClick={() => setActiveTab(s.id)}
            title={s.name}
          >
            <span style={activeTab === s.id ? { color: 'white' } : { color: s.accent }}>
              {s.short}
            </span>
          </button>
        ))}
      </div>

      {/* Subject header + progress */}
      <div className="ms-substat-header">
        <span className="ms-substat-name" style={{ color: subj.accent }}>{subj.name}</span>
        <span className="ms-substat-tally">{done}/{total} topics</span>
      </div>
      <div className="ms-substat-bar">
        <div className="ms-substat-bar-fill" style={{ width: `${pct}%`, background: subj.accent }} />
      </div>

      {/* Active tasks — where you left off */}
      {activeTasks.length > 0 ? (
        <div className="ms-substat-section">
          <div className="ms-substat-sec-label">In progress</div>
          {activeTasks.map(t => (
            <div key={t.id} className="ms-substat-task">
              <div className="ms-substat-task-label">{t.label}</div>
              {t.resumeNote && (
                <div className="ms-substat-resume">
                  <span className="ms-substat-resume-icon">↩</span>
                  {t.resumeNote}
                </div>
              )}
              {t.progress !== undefined && t.progress > 0 && (
                <div className="ms-substat-task-prog">
                  <div style={{ width: `${t.progress * 100}%`, background: subj.accent }} />
                </div>
              )}
              {(t.thoughts || []).length > 0 && (
                <div className="ms-substat-thoughts">
                  {(t.thoughts || []).map(th => (
                    <div key={th.id} className="ms-substat-thought">
                      <span className="ms-substat-thought-icon">💡</span>
                      {th.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : currentTopic ? (
        <div className="ms-substat-section">
          <div className="ms-substat-sec-label">Current topic</div>
          <div className="ms-substat-task">
            <div className="ms-substat-task-label">{currentTopic.label}</div>
            {currentTopic.notes && <div className="ms-substat-resume">{currentTopic.notes}</div>}
            {currentTopic.lastTouched && <div className="ms-substat-meta">last: {currentTopic.lastTouched}</div>}
          </div>
        </div>
      ) : null}

      {/* Up next */}
      {(activeTasks.length === 0 || todoTasks.length > 0) && nextTopic && !currentTopic && (
        <div className="ms-substat-section">
          <div className="ms-substat-sec-label">Up next</div>
          <div className="ms-substat-next">{nextTopic.label}</div>
        </div>
      )}

      {/* Todo tasks */}
      {todoTasks.length > 0 && (
        <div className="ms-substat-section">
          <div className="ms-substat-sec-label">Queued tasks ({todoTasks.length})</div>
          {todoTasks.slice(0, 3).map(t => (
            <div key={t.id} className="ms-substat-queued">{t.label}</div>
          ))}
          {todoTasks.length > 3 && <div className="ms-substat-more">+{todoTasks.length - 3} more</div>}
        </div>
      )}

      {/* Done tasks count */}
      {doneTasks.length > 0 && (
        <div className="ms-substat-done-row">
          <span style={{ color: '#22c55e' }}>✓</span> {doneTasks.length} task{doneTasks.length !== 1 ? 's' : ''} completed this week
        </div>
      )}

      {/* Empty state */}
      {subjTasks.length === 0 && !currentTopic && (
        <div className="ms-substat-empty">No tasks or activity yet for {subj.name}</div>
      )}
    </div>
  );
}

// ── Dashboard ──
function Dashboard({ accent, completedIds, weekTasks }: {
  accent: string;
  completedIds: Set<string>;
  weekTasks: WeekTask[];
}) {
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
          <div className="ms-card-head"><h3>This week ({weekTasks.length} tasks)</h3></div>
          <div className="ms-pool">
            {weekTasks.slice(0, 6).map(t => {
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
