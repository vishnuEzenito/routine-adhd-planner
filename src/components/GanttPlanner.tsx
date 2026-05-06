import { useEffect, useState } from 'react';
import { googleApi, RoutineActivity } from '../lib/google-api';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Plus, Edit2, Save, X, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';



export default function GanttPlanner() {
  const [activities, setActivities] = useState<RoutineActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchSchedule();
  }, []);

  const parseTimeRange = (range: string): { start: string; end: string } => {
    // Handles formats like "06:00–07:00" or "06:00-07:00"
    const parts = range.split(/[–\-]/).map((s) => s.trim());
    return { start: parts[0] || '00:00', end: parts[1] || '00:00' };
  };

  const fetchSchedule = async () => {
    try {
      setIsLoading(true);
      const data = await googleApi.getRoutine();
      if (data.values) {
        const mapped = data.values.map((row: any[], index: number) => {
          const { start, end } = parseTimeRange(String(row[0] || ''));
          return {
            id: String(index),
            title: String(row[1] || ''),
            startTime: start,
            endTime: end,
            type: 'activity' as const,
            duration: calculateDuration(start, end),
            notes: String(row[2] || ''),
          };
        });
        setActivities(mapped);
      }
    } catch (error) {
      toast.error('Failed to load schedule from local file');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDuration = (start: string, end: string) => {
    if (!start || !end) return 0;
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    return (endH * 60 + endM) - (startH * 60 + startM);
  };

  const DAY_START = 6 * 60;  // 06:00
  const DAY_END   = 23 * 60; // 23:00
  const DAY_SPAN  = DAY_END - DAY_START;

  const getDayOffset = (time: string) => {
    if (!time) return 0;
    const [h, m] = time.split(':').map(Number);
    return Math.max(0, (h * 60 + m) - DAY_START);
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading your schedule...</div>;

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1E272E]">Timeline Framework</h2>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mt-1">Foundational Routines</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" size="sm" onClick={fetchSchedule} className="rounded-xl border-border">
             <RefreshCw size={14} className="mr-2" /> 
             Refresh
           </Button>
           <Button size="sm" className="rounded-xl bg-primary shadow-lg shadow-primary/20">
             <Edit2 size={12} className="mr-2" />
             Edit Core
           </Button>
        </div>
      </div>

      <Card className="flex-1 border-border shadow-sm bg-white rounded-2xl flex flex-col overflow-hidden">
        <CardContent className="p-0 overflow-x-auto h-full flex flex-col">
          <div className="min-w-[800px] flex-1 flex flex-col relative">
            {/* Timeline Header — 06:00 to 23:00 in 1-hour slots */}
            <div className="flex border-b border-border bg-gray-50/50">
              <div className="w-48 p-4 shrink-0 font-bold text-[10px] text-muted-foreground uppercase tracking-[0.2em] border-r border-border">Activity</div>
              <div className="flex-1 flex">
                {Array.from({ length: 17 }).map((_, i) => {
                  const hour = 6 + i;
                  return (
                    <div key={i} className="flex-1 p-3 text-[10px] text-muted-foreground border-r border-border/50 text-center font-mono">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Activities Rows */}
            <div className="flex-1 relative overflow-y-auto">
              <div className="absolute inset-0 pointer-events-none flex">
                <div className="w-48 shrink-0 border-r border-border" />
                {Array.from({ length: 17 }).map((_, i) => (
                  <div key={i} className="flex-1 border-r border-border/10" />
                ))}
              </div>

              <div className="relative z-10">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex border-b border-border/50 items-stretch hover:bg-gray-50/50 transition-colors">
                    <div className="w-48 p-4 shrink-0 border-r border-border bg-white/80">
                      <div className="text-sm font-bold text-[#2D3436] truncate">{activity.title}</div>
                      <div className="text-[10px] font-bold font-mono text-muted-foreground mt-1 uppercase tracking-wider">{activity.startTime} — {activity.endTime}</div>
                    </div>
                    <div className="flex-1 relative h-16">
                      <div 
                        className={`absolute top-2 bottom-2 rounded-md shadow-sm border-l-4 flex items-center px-4 text-xs font-bold transition-all
                          ${activity.type === 'core' ? 'bg-[#A29BFE]/20 border-[#6C5CE7] text-[#6C5CE7]' : 
                            activity.type === 'break' ? 'bg-[#81ECEC]/20 border-[#00CEC9] text-[#00CEC9]' : 
                            'bg-[#FFD700]/20 border-[#E1B12C] text-[#E1B12C]'}`}
                        style={{ 
                          left: `${(getDayOffset(activity.startTime) / DAY_SPAN) * 100}%`,
                          width: `${Math.max(0.5, (activity.duration / DAY_SPAN) * 100)}%`
                        }}
                      >
                        <span className="truncate">{activity.title}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
        <div className="p-4 bg-gray-50 border-t border-border flex justify-between items-center">
          <div className="flex gap-4">
            <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
               <div className="h-3 w-3 rounded bg-[#6C5CE7]" />
               Core
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
               <div className="h-3 w-3 rounded bg-[#E1B12C]" />
               Activity
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
               <div className="h-3 w-3 rounded bg-[#00CEC9]" />
               Break
            </div>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground">Framework v1.0 • GSheet Linked</div>
        </div>
      </Card>
    </div>
  );
}
