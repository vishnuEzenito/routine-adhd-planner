export interface RoutineActivity {
  id: string;
  title: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  duration: number;  // minutes
  type: 'core' | 'activity' | 'break';
  color?: string;
  notes?: string;
  supplements?: string;
}

export interface DayRoutine {
  date: string; // YYYY-MM-DD
  activities: RoutineActivity[];
}

export const googleApi = {
  getAuthUrl: async () => {
    const res = await fetch('/api/auth/url');
    return res.json();
  },
  getStatus: async () => {
    const res = await fetch('/api/auth/status');
    return res.json();
  },
  logout: async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    return res.json();
  },
  getSheetValues: async (spreadsheetId: string, range: string) => {
    const res = await fetch(`/api/sheets/${spreadsheetId}/values/${range}`);
    if (!res.ok) throw new Error('Failed to fetch sheet values');
    return res.json();
  },
  updateSheetValues: async (spreadsheetId: string, range: string, values: any[][]) => {
    const res = await fetch(`/api/sheets/${spreadsheetId}/values/${range}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!res.ok) throw new Error('Failed to update sheet values');
    return res.json();
  },
  getRoutine: async () => {
    const res = await fetch('/api/routine');
    if (!res.ok) throw new Error('Failed to fetch routine');
    return res.json() as Promise<{ values: any[][] }>;
  },
  saveRoutine: async (values: any[][]) => {
    const res = await fetch('/api/routine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!res.ok) throw new Error('Failed to save routine');
    return res.json();
  },
  createCalendarEvent: async (event: any) => {
    const res = await fetch('/api/calendar/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
    if (!res.ok) throw new Error('Failed to create calendar event');
    return res.json();
  }
};
