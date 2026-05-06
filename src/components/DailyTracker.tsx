import { useEffect, useState, useRef } from 'react';
import { googleApi, RoutineActivity } from '../lib/google-api';
import { Button } from './ui/button';
import { ChevronRight, ChevronLeft, Pill, AlarmClock, SmilePlus } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

interface CheckIn {
  focus: number;
  energy: number;
  overwhelm: number;
  mood: number;
}

const SLIDER_PARAMS: { key: keyof CheckIn; label: string; low: string; high: string; color: string }[] = [
  { key: 'focus',     label: 'Focus / Clarity',  low: 'Scattered',  high: 'Locked in',  color: '#25384A' },
  { key: 'energy',    label: 'Energy Level',      low: 'Drained',    high: 'Energised',  color: '#7A8594' },
  { key: 'overwhelm', label: 'Overwhelm',         low: 'Calm',       high: 'Overloaded', color: '#7A8594' },
  { key: 'mood',      label: 'Mood',              low: 'Low',        high: 'Great',      color: '#25384A' },
];

const PLACEHOLDER_TASKS = [
  'Sub-task placeholder A',
  'Sub-task placeholder B',
  'Sub-task placeholder C',
];

export default function DailyTracker() {
  const [activities, setActivities] = useState<RoutineActivity[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [subDone, setSubDone] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [remainingTime, setRemainingTime] = useState<string | null>(null);
  const [checkIn, setCheckIn] = useState<CheckIn>({ focus: 3, energy: 3, overwhelm: 2, mood: 3 });
  const [showCheckIn, setShowCheckIn] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const checkInRef = useRef<HTMLDivElement>(null);

  useEffect(() => { fetchDailyPlan(); }, []);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    updateRemainingTime();
    timerRef.current = setInterval(updateRemainingTime, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, activities]);

  useEffect(() => { setSubDone(new Set()); }, [currentIndex]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (checkInRef.current && !checkInRef.current.contains(e.target as Node)) {
        setShowCheckIn(false);
      }
    };
    if (showCheckIn) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showCheckIn]);

  const updateRemainingTime = () => {
    const act = activities[currentIndex];
    if (!act) return;
    const now = new Date();
    const [endH, endM] = act.endTime.split(':').map(Number);
    const endTime = new Date();
    endTime.setHours(endH, endM, 0, 0);
    const diffSec = Math.floor((endTime.getTime() - now.getTime()) / 1000);
    if (diffSec > 0) {
      const mins = Math.floor(diffSec / 60);
      const secs = diffSec % 60;
      setRemainingTime(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    } else {
      setRemainingTime('00:00');
    }
  };

  // Robust parse: handles en-dash (U+2013), em-dash (U+2014), hyphen-minus
  const parseTimeRange = (range: string): { start: string; end: string } => {
    const normalised = String(range)
      .replace(/\u2013|\u2014/g, '-')   // en/em dash to hyphen
      .replace(/\s*-\s*/g, '-');          // strip spaces around hyphen
    const idx = normalised.indexOf('-');
    if (idx === -1) return { start: normalised.trim() || '00:00', end: '00:00' };
    return {
      start: normalised.slice(0, idx).trim() || '00:00',
      end:   normalised.slice(idx + 1).trim() || '00:00',
    };
  };

  const fetchDailyPlan = async () => {
    try {
      setIsLoading(true);
      const data = await googleApi.getRoutine();
      if (data.values) {
        const mapped = data.values.map((row: any[], index: number) => {
          const { start, end } = parseTimeRange(row[0]);
          return {
            id: `daily-${index}`,
            title: String(row[1] || ''),
            startTime: start,
            endTime: end,
            type: 'activity' as const,
            duration: 0,
            notes: String(row[2] || ''),
            supplements: String(row[3] || ''),
          };
        });
        setActivities(mapped);
        const now = new Date();
        const cur = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const found = mapped.findIndex((a: RoutineActivity) => cur >= a.startTime && cur <= a.endTime);
        if (found !== -1) setCurrentIndex(found);
      }
    } catch {
      toast.error('Failed to load daily plan');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleComplete = (id: string) => {
    const next = new Set(completedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setCompletedIds(next);
    if (!completedIds.has(id)) toast.success('Block completed! Keep the momentum.');
  };

  const snooze = () => {
    toast('Snoozed 10 minutes', { description: "You'll be reminded when this block restarts." });
  };

  if (isLoading) return <div className="p-8 text-center text-[#7A8594] text-sm tracking-wide">Focusing your day...</div>;
  if (activities.length === 0) return <div className="p-8 text-center text-[#7A8594] text-sm tracking-wide">No activities found.</div>;

  const current = activities[currentIndex];
  const progress = (completedIds.size / activities.length) * 100;
  const hasSupplements =
    !!current.supplements &&
    current.supplements.trim() !== '' &&
    current.supplements !== 'undefined' &&
    current.supplements !== '\u2014' &&
    current.supplements !== '—';

  return (
    <div className="mx-auto max-w-lg pb-10">

      {/* ── Main card ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          <div className="rounded-2xl overflow-hidden shadow-sm border border-[#E2E5EA]">

            {/* ── Cloud Grey zone ── */}
            <div className="bg-[#F2F4F6] px-6 pt-6 pb-6">

              {/* Top row: time range + check-in */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25384A] animate-pulse" />
                  <span className="text-[11px] font-semibold text-[#7A8594] tracking-wide">
                    {current.startTime} – {current.endTime}
                  </span>
                </div>

                {/* Check-in */}
                <div className="relative" ref={checkInRef}>
                  <button
                    onClick={() => setShowCheckIn(!showCheckIn)}
                    title="How are you feeling?"
                    className="w-8 h-8 rounded-xl bg-white hover:bg-[#25384A] border border-[#E2E5EA] hover:border-[#25384A] flex items-center justify-center transition-all group"
                  >
                    <SmilePlus size={15} className="text-[#7A8594] group-hover:text-white" />
                  </button>
                  <AnimatePresence>
                    {showCheckIn && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-10 z-50 w-72 bg-white rounded-xl shadow-2xl shadow-[#25384A]/15 border border-[#E2E5EA] p-5"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7A8594] mb-4">How are you right now?</p>
                        <div className="space-y-4">
                          {SLIDER_PARAMS.map(({ key, label, low, high, color }) => (
                            <div key={key}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-semibold text-[#25384A]">{label}</span>
                                <span className="text-xs font-mono font-bold" style={{ color }}>{checkIn[key]}/5</span>
                              </div>
                              <input
                                type="range" min={0} max={5} step={1}
                                value={checkIn[key]}
                                onChange={(e) => setCheckIn(prev => ({ ...prev, [key]: Number(e.target.value) }))}
                                style={{ accentColor: color }}
                                className="w-full h-1.5 cursor-pointer"
                              />
                              <div className="flex justify-between text-[10px] text-[#7A8594]/60 mt-0.5">
                                <span>{low}</span><span>{high}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-4 rounded-xl bg-[#25384A] hover:bg-[#1a2a38] text-white font-bold text-xs h-8 shadow-none border-0"
                          onClick={() => { toast.success('Check-in logged!'); setShowCheckIn(false); }}
                        >
                          Log Check-in
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Timer — hero */}
              <div className="font-mono font-black text-[4.5rem] lg:text-[5.5rem] text-[#25384A] tracking-tighter leading-none mb-1 tabular-nums">
                {remainingTime || '--:--'}
              </div>
              <p className="text-[10px] font-semibold text-[#7A8594] uppercase tracking-widest mb-5">remaining</p>

              {/* Title */}
              <h3 className="text-xl font-bold text-[#25384A] leading-snug">
                {current.title}
              </h3>
            </div>

            {/* ── White zone ── */}
            <div className="bg-white px-6 pt-6 pb-8 space-y-6">

              {/* Notes */}
              {(current.notes || hasSupplements) && (
                <div className="space-y-3">
                  {current.notes && (
                    <p className="text-sm text-[#7A8594] leading-relaxed">
                      {current.notes}
                    </p>
                  )}
                  {hasSupplements && (
                    <p className="text-sm text-[#7A8594]/70 leading-relaxed">
                      <Pill size={11} className="inline mr-1.5 mb-0.5 text-[#7A8594]/50" />
                      {current.supplements}
                    </p>
                  )}
                </div>
              )}

              {/* Sub-tasks */}
              <div className="space-y-4 py-2">
                {PLACEHOLDER_TASKS.map((sub, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      const next = new Set(subDone);
                      if (next.has(i)) next.delete(i); else next.add(i);
                      setSubDone(next);
                    }}
                    className="w-full flex items-center gap-3 group text-left"
                  >
                    <span className={`w-4 h-4 rounded-md border-2 flex-shrink-0 transition-all flex items-center justify-center
                      ${subDone.has(i) ? 'bg-[#25384A] border-[#25384A]' : 'border-[#D0D5DD] group-hover:border-[#25384A]/40'}`}>
                      {subDone.has(i) && (
                        <svg viewBox="0 0 10 10" className="w-3 h-3 fill-none stroke-white stroke-[2.5]">
                          <polyline points="2,5 4,8 8,2" />
                        </svg>
                      )}
                    </span>
                    <span className={`text-sm transition-colors ${subDone.has(i) ? 'line-through text-[#7A8594]/30' : 'text-[#25384A]'}`}>
                      {sub}
                    </span>
                  </button>
                ))}
              </div>

              {/* Complete button */}
              <button
                onClick={() => toggleComplete(current.id)}
                className={`w-full py-4 rounded-xl font-bold text-sm transition-all tracking-wide mt-2
                  ${completedIds.has(current.id)
                    ? 'bg-[#F2F4F6] text-[#7A8594] hover:bg-[#e6e9ed]'
                    : 'bg-[#25384A] text-white hover:bg-[#1a2a38]'}`}
              >
                {completedIds.has(current.id) ? '✓ Block Completed' : 'Complete Block'}
              </button>

              {/* Secondary actions */}
              <div className="flex gap-3 mt-4">
                <button className="flex-1 py-3 px-4 rounded-xl border border-[#E2E5EA] text-[12px] font-semibold text-[#7A8594] hover:border-[#25384A] hover:text-[#25384A] transition-all tracking-wide">
                  Reschedule
                </button>
                <button
                  onClick={snooze}
                  className="flex-1 py-3 px-4 rounded-xl border border-[#E2E5EA] text-[12px] font-semibold text-[#7A8594] hover:border-[#25384A] hover:text-[#25384A] transition-all tracking-wide flex items-center justify-center gap-1.5"
                >
                  <AlarmClock size={12} />
                  Snooze
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* ── Progress + Next Up ── */}
      <div className="mt-4 space-y-3">
        {/* Thin progress bar */}
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-[#F2F4F6] h-[2px] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="bg-[#5F7F99] h-full"
            />
          </div>
          <span className="text-[10px] font-semibold text-[#7A8594] shrink-0 tabular-nums">
            {completedIds.size}/{activities.length}
          </span>
        </div>

        {/* Next Up */}
        <div className="flex items-center justify-between px-1">
          <div>
            <span className="text-[10px] font-semibold text-[#7A8594]/50 uppercase tracking-widest">
              Next{activities[currentIndex + 1] ? ` · ${activities[currentIndex + 1].startTime}` : ''}
            </span>
            <div className="text-sm font-semibold text-[#25384A]">
              {activities[currentIndex + 1]?.title || 'End of Schedule'}
            </div>
          </div>
          <div className="flex gap-1">
            <button
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex(i => i - 1)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7A8594] hover:bg-[#F2F4F6] disabled:opacity-25 transition-all"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              disabled={currentIndex === activities.length - 1}
              onClick={() => setCurrentIndex(i => i + 1)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7A8594] hover:bg-[#F2F4F6] disabled:opacity-25 transition-all"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
