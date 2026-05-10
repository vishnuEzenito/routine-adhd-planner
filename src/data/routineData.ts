// ============ ROUTINE DATA ============
// All app data: subjects, curriculum, routine blocks, tasks, today's plan
import mathCurriculum from '../assets/math-curriculum.json';

export interface Subject {
  id: string;
  name: string;
  short: string;
  accent: string;
}

export interface Topic {
  id: string;
  label: string;
  status: 'todo' | 'inprogress' | 'done';
  progress: number;
  lastTouched?: string;
  notes?: string;
}

export interface RoutineBlock {
  id: string;
  start: string;
  end: string;
  title: string;
  kind: 'core' | 'activity' | 'break' | 'study';
  studySlot: boolean;
  notes?: string;
  sub?: string[];
}

export interface SubTask {
  id: string;
  label: string;
  done: boolean;
}

export interface Thought {
  id: string;
  text: string;
  ts: number;
}

export interface WeekTask {
  id: string;
  subject: string;
  label: string;
  est: number;
  due: string;
  priority: 'low' | 'med' | 'high';
  status: 'todo' | 'inprogress' | 'done';
  // Extended fields
  curriculumRef?: string;
  resumeNote?: string;
  progress?: number;
  subtasks?: SubTask[];
  thoughts?: Thought[];
}

export interface CurriculumResource {
  type: string;
  title: string;
  url: string;
}

export interface CurriculumTopic {
  id: string;
  label: string;
  grade?: number;
  subtopics: string[];
  prerequisites: string[];
  status: 'todo' | 'inprogress' | 'done';
  progress: number;
  lastTouched: string | null;
  notes: string;
  resources: CurriculumResource[];
}

export interface CurriculumPhase {
  id: string;
  name: string;
  focus: string;
  gradeRange: [number, number];
  phaseType: string;
  prerequisites: string[];
  topics: CurriculumTopic[];
}

export interface CurriculumData {
  schemaVersion: number;
  subject: { id: string; name: string; label: string; color: string };
  dependencyMap: { edges: { from: string; to: string; note: string }[] };
  phases: CurriculumPhase[];
}

export interface BlockAssignment {
  subject: string;
  topic: string;
  task: string | null;
}

export interface TodayPlan {
  topThree: string[];
  assignments: Record<string, BlockAssignment>;
}

export interface LogEntry {
  ts: number;
  type: 'checkin' | 'distraction' | 'meal' | 'meds' | 'sleep' | 'note' | 'block_complete';
  label: string;
}

export const SUBJECTS: Subject[] = [
  { id: 'math',        name: 'Mathematics',       short: 'M', accent: 'oklch(0.62 0.16 30)'  },
  { id: 'electronics', name: 'Electronics',        short: 'E', accent: 'oklch(0.58 0.18 250)' },
  { id: 'cs',          name: 'Computer Science',   short: 'C', accent: 'oklch(0.62 0.15 165)' },
  { id: 'biomed',      name: 'Biomedical Eng.',    short: 'B', accent: 'oklch(0.60 0.16 330)' },
  { id: 'handson',     name: 'Hands-on Projects',  short: 'H', accent: 'oklch(0.65 0.14 80)'  },
];

export const CURRICULUM: Record<string, Topic[]> = {
  math: [
    { id: 'm-frac', label: 'Fractions',             status: 'inprogress', progress: 0.65, lastTouched: 'yesterday' },
    { id: 'm-dec',  label: 'Decimals',              status: 'todo',       progress: 0 },
    { id: 'm-int',  label: 'Integers',              status: 'todo',       progress: 0 },
    { id: 'm-rat',  label: 'Rational numbers',      status: 'todo',       progress: 0 },
    { id: 'm-alg',  label: 'Algebraic expressions', status: 'todo',       progress: 0 },
  ],
  electronics: [
    { id: 'e-charge', label: 'Charge & current',     status: 'inprogress', progress: 0.40, lastTouched: '2 days ago' },
    { id: 'e-volt',   label: 'Voltage & resistance', status: 'todo',       progress: 0 },
    { id: 'e-ohm',    label: "Ohm's law",            status: 'todo',       progress: 0 },
    { id: 'e-cap',    label: 'Capacitance basics',   status: 'todo',       progress: 0 },
  ],
  cs: [
    { id: 'c-rec',   label: 'Recursion',            status: 'inprogress', progress: 0.55, lastTouched: 'today' },
    { id: 'c-dp',    label: 'Dynamic programming',  status: 'todo',       progress: 0 },
    { id: 'c-graph', label: 'Graph traversal',      status: 'todo',       progress: 0 },
  ],
  biomed: [
    { id: 'b-intro', label: 'Intro to biosignals',  status: 'inprogress', progress: 0.20, lastTouched: '4 days ago' },
    { id: 'b-ecg',   label: 'ECG fundamentals',     status: 'todo',       progress: 0 },
    { id: 'b-emg',   label: 'EMG fundamentals',     status: 'todo',       progress: 0 },
  ],
  handson: [
    { id: 'h-osc', label: 'Build pulse oscillator', status: 'inprogress', progress: 0.30, lastTouched: 'today' },
    { id: 'h-gp',  label: 'Solder GPIO breakout',  status: 'todo',       progress: 0 },
  ],
};

export const ROUTINE: RoutineBlock[] = [
  { id: 'r1',  start: '06:00', end: '06:30', title: 'Wake + light',      kind: 'core',     studySlot: false, notes: 'Get outside or open blinds immediately. 10–15 min of natural light sets your circadian rhythm.' },
  { id: 'r2',  start: '06:30', end: '07:00', title: 'Stretching',        kind: 'core',     studySlot: false, notes: 'Light stretching or walk. No screens.' },
  { id: 'r3',  start: '07:00', end: '08:00', title: 'Breakfast + walk',  kind: 'core',     studySlot: false, notes: 'Protein-dominant breakfast. Eggs / Greek yogurt / protein shake. Walk outside after.' },
  { id: 'r4',  start: '08:00', end: '08:15', title: 'Setup workspace',   kind: 'activity', studySlot: false, notes: 'Clear desk, open planner, prepare water and snacks. No distractions.' },
  { id: 'r5',  start: '08:15', end: '08:25', title: 'Morning ritual',    kind: 'activity', studySlot: false, notes: 'Open planner, pick today\'s top 3, assign subjects to blocks. This is the only planning for the day.' },
  { id: 'r6',  start: '08:30', end: '10:15', title: 'Deep work A',       kind: 'study',    studySlot: true  },
  { id: 'r7',  start: '10:15', end: '10:30', title: 'Movement break',    kind: 'break',    studySlot: false, notes: 'Walk, snack (nuts/fruit). No social media. Phone stays away.' },
  { id: 'r8',  start: '10:30', end: '12:15', title: 'Deep work B',       kind: 'study',    studySlot: true  },
  { id: 'r9',  start: '12:15', end: '13:15', title: 'Lunch + rest',      kind: 'core',     studySlot: false, notes: 'Protein + complex carbs. Avoid refined carbs at lunch — afternoon crash is real.' },
  { id: 'r10', start: '13:15', end: '13:30', title: 'Re-entry',          kind: 'activity', studySlot: false, notes: 'Light walk or close eyes. No screens. Transition back into focus.' },
  { id: 'r11', start: '13:30', end: '15:00', title: 'Deep work C',       kind: 'study',    studySlot: true  },
  { id: 'r12', start: '15:00', end: '15:15', title: 'Snack break',       kind: 'break',    studySlot: false, notes: 'Small snack. Move around — resets focus for the last block.' },
  { id: 'r13', start: '15:15', end: '16:45', title: 'Deep work D',       kind: 'study',    studySlot: true  },
  { id: 'r14', start: '16:45', end: '18:00', title: 'Errands / outdoor', kind: 'activity', studySlot: false, notes: 'Outdoor errands, exercise, or social time. Transition out of study mode.' },
  { id: 'r15', start: '18:00', end: '19:00', title: 'Dinner + family',   kind: 'core',     studySlot: false, notes: 'Slightly lighter than lunch. Vegetables + protein; moderate carbs.', sub: ['Omega-3 + Vit D if not taken at lunch'] },
  { id: 'r16', start: '19:00', end: '20:30', title: 'Light review',      kind: 'study',    studySlot: false, notes: 'Low cognitive load — re-read notes, flashcards, podcasts. No new heavy material.' },
  { id: 'r17', start: '20:30', end: '21:30', title: 'Wind-down',         kind: 'core',     studySlot: false, notes: 'Dim lights, no screens after 21:30. Reading, light music.' },
  { id: 'r18', start: '21:30', end: '22:30', title: 'Reading',           kind: 'core',     studySlot: false, notes: 'Physical book only. No screens. Wind down to sleep.' },
];

export const WEEK_TASKS: WeekTask[] = [
  { id: 't1', subject: 'math',        label: 'Finish Fractions exercise set 4',   est: 60, due: 'Tue', priority: 'high', status: 'inprogress' },
  { id: 't2', subject: 'math',        label: 'Decimals — read ch.2',              est: 45, due: 'Wed', priority: 'med',  status: 'todo' },
  { id: 't3', subject: 'electronics', label: 'Sedra ch.1 — charge & current',    est: 90, due: 'Tue', priority: 'high', status: 'inprogress' },
  { id: 't4', subject: 'electronics', label: 'Lab: breadboard a voltage divider', est: 60, due: 'Thu', priority: 'med',  status: 'todo' },
  { id: 't5', subject: 'cs',          label: 'Recursion — 6 practice problems',  est: 90, due: 'Wed', priority: 'high', status: 'inprogress' },
  { id: 't6', subject: 'cs',          label: 'Read DP intro chapter',             est: 45, due: 'Fri', priority: 'low',  status: 'todo' },
  { id: 't7', subject: 'biomed',      label: 'Watch biosignal lecture 1',         est: 60, due: 'Thu', priority: 'low',  status: 'todo' },
  { id: 't8', subject: 'handson',     label: 'Solder pulse oscillator board',     est: 90, due: 'Sat', priority: 'med',  status: 'inprogress' },
  { id: 't9', subject: 'handson',     label: 'Print enclosure mockup',            est: 60, due: 'Sun', priority: 'low',  status: 'todo' },
];

export const TODAY_PLAN: TodayPlan = {
  topThree: ['t1', 't3', 't5'],
  assignments: {
    r6:  { subject: 'math',        topic: 'm-frac',   task: 't1' },
    r8:  { subject: 'electronics', topic: 'e-charge', task: 't3' },
    r11: { subject: 'cs',          topic: 'c-rec',    task: 't5' },
    r13: { subject: 'handson',     topic: 'h-osc',    task: 't8' },
    r16: { subject: 'math',        topic: 'm-frac',   task: null },
  },
};

export const GUIDANCE_BY_KIND: Record<string, { do: string[]; dont: string[]; supplements: string[] }> = {
  core: {
    do: ['Hydrate (250ml water)', 'Get sunlight on face for 2 min', 'Slow nasal breathing'],
    dont: ['Phone in hand', 'Skip the meal', 'Stack tasks here'],
    supplements: ['Multivitamin (with breakfast)', 'Omega-3 (with food)'],
  },
  activity: {
    do: ['Clear desk before starting', 'Set one micro-goal for the next block', 'Stand up to transition'],
    dont: ['Open social media', 'Start a new conversation thread'],
    supplements: [],
  },
  break: {
    do: ['Walk 3–5 min', 'Look at distance (20-20-20)', 'Stretch shoulders + neck'],
    dont: ['Doomscroll', 'Stay seated', 'Start a new task'],
    supplements: ['Water', 'Light snack if hungry'],
  },
  study: {
    do: ['Phone in another room', 'Single tab / single book', 'Mark a stop-point at the end'],
    dont: ['Multitask', 'Open email or chat', 'Reach for sugar'],
    supplements: ['L-theanine + caffeine (optional)', 'Water at desk'],
  },
};

export const CURRICULA: Record<string, CurriculumData> = {
  math: mathCurriculum as CurriculumData,
};

// ── Helpers ──
export const subjectById = (id: string) => SUBJECTS.find(s => s.id === id);
export const topicById = (subjId: string, topicId: string) => (CURRICULUM[subjId] || []).find(t => t.id === topicId);
export const taskById = (id: string) => WEEK_TASKS.find(t => t.id === id);
export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const nextTopicsFor = (subjId: string, n = 1): Topic[] => {
  const list = CURRICULUM[subjId] || [];
  const inprog = list.filter(t => t.status === 'inprogress');
  const todo = list.filter(t => t.status === 'todo');
  return [...inprog, ...todo].slice(0, n);
};

// ── Seed logs (last 14 days) ──
function generateSeedLogs(): LogEntry[] {
  const out: LogEntry[] = [];
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  for (let d = 13; d >= 0; d--) {
    const dayBase = now - d * DAY;
    const checks = [
      { hr: 8,  mood: 4, energy: 4 },
      { hr: 10, mood: 4, energy: 5 },
      { hr: 13, mood: 3, energy: 2 },
      { hr: 15, mood: 3, energy: 3 },
      { hr: 19, mood: 4, energy: 3 },
    ];
    checks.forEach((c, i) => {
      const jitterM = Math.floor((d * 7 + i * 11) % 5) - 2;
      const jitterE = Math.floor((d * 5 + i * 13) % 5) - 2;
      const mood   = Math.max(1, Math.min(5, c.mood + (c.mood + jitterM > 0 ? jitterM : 0)));
      const energy = Math.max(1, Math.min(5, c.energy + (c.energy + jitterE > 0 ? jitterE : 0)));
      const dt = new Date(dayBase);
      dt.setHours(c.hr, 5 + (i * 7) % 50, 0, 0);
      out.push({ ts: dt.getTime(), type: 'checkin', label: `Focus ${mood}, Energy ${energy}, Overwhelm ${(d + i) % 4 + 1}, Mood ${mood}` });
    });
    if (d % 2 === 0) {
      const dt = new Date(dayBase); dt.setHours(11, 22, 0, 0);
      out.push({ ts: dt.getTime(), type: 'distraction', label: 'Phone — instagram' });
    }
    if (d % 3 === 0) {
      const dt = new Date(dayBase); dt.setHours(14, 40, 0, 0);
      out.push({ ts: dt.getTime(), type: 'distraction', label: 'Slack pings' });
    }
    [10, 12, 15, 16].forEach((h, i) => {
      const dt = new Date(dayBase); dt.setHours(h, 15, 0, 0);
      out.push({ ts: dt.getTime(), type: 'block_complete', label: `Block ${i + 1} complete` });
    });
    [{ h: 8, l: 'breakfast' }, { h: 13, l: 'lunch' }, { h: 19, l: 'dinner' }].forEach(m => {
      const dt = new Date(dayBase); dt.setHours(m.h, 0, 0, 0);
      out.push({ ts: dt.getTime(), type: 'meal', label: m.l });
    });
  }
  out.sort((a, b) => a.ts - b.ts);
  return out;
}

export const SEED_LOGS: LogEntry[] = generateSeedLogs();
