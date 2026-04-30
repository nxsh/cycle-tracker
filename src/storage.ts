import type { Ride, Goals } from './types';

const RIDES_KEY = 'cycle-tracker-rides';
const GOALS_KEY = 'cycle-tracker-goals';

export function loadRides(): Ride[] {
  try {
    const raw = localStorage.getItem(RIDES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRides(rides: Ride[]): void {
  localStorage.setItem(RIDES_KEY, JSON.stringify(rides));
}

export function loadGoals(): Goals {
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    return raw ? JSON.parse(raw) : { weeklyDistance: 0, monthlyDistance: 0 };
  } catch {
    return { weeklyDistance: 0, monthlyDistance: 0 };
  }
}

export function saveGoals(goals: Goals): void {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}
