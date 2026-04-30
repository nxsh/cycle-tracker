export interface Ride {
  id: string;
  date: string;
  distance: number;
  durationMinutes: number;
  elevation: number | null;
  avgSpeed: number;
  notes: string;
  routeName: string;
}

export interface Goals {
  weeklyDistance: number;
  monthlyDistance: number;
}

export type Tab = 'dashboard' | 'log' | 'history' | 'goals';
export type SortField = 'date' | 'distance' | 'duration';
export type SortDir = 'asc' | 'desc';
