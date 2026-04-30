import type { Ride } from './types';

export function totalDistance(rides: Ride[]): number {
  return rides.reduce((sum, r) => sum + r.distance, 0);
}

export function totalTime(rides: Ride[]): number {
  return rides.reduce((sum, r) => sum + r.durationMinutes, 0);
}

export function totalElevation(rides: Ride[]): number {
  return rides.reduce((sum, r) => sum + (r.elevation ?? 0), 0);
}

export function avgSpeed(rides: Ride[]): number {
  if (rides.length === 0) return 0;
  const dist = totalDistance(rides);
  const hours = totalTime(rides) / 60;
  return hours > 0 ? dist / hours : 0;
}

export function avgDistancePerRide(rides: Ride[]): number {
  if (rides.length === 0) return 0;
  return totalDistance(rides) / rides.length;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1; // Monday start
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function weeklyDistances(rides: Ride[], weeks: number = 8): { label: string; distance: number }[] {
  const now = new Date();
  const result: { label: string; distance: number }[] = [];

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = startOfWeek(new Date(now));
    weekStart.setDate(weekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const dist = rides
      .filter((r) => {
        const rd = new Date(r.date);
        return rd >= weekStart && rd < weekEnd;
      })
      .reduce((sum, r) => sum + r.distance, 0);

    const month = weekStart.toLocaleDateString('en-GB', { month: 'short' });
    const day = weekStart.getDate();
    result.push({ label: `${day} ${month}`, distance: Math.round(dist * 10) / 10 });
  }

  return result;
}

export function currentStreak(rides: Ride[]): number {
  if (rides.length === 0) return 0;

  const rideDates = new Set(
    rides.map((r) => {
      const d = new Date(r.date);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })
  );

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const check = new Date(today);
  // If no ride today, start checking from yesterday
  const todayStr = `${check.getFullYear()}-${String(check.getMonth() + 1).padStart(2, '0')}-${String(check.getDate()).padStart(2, '0')}`;
  if (!rideDates.has(todayStr)) {
    check.setDate(check.getDate() - 1);
  }

  while (true) {
    const key = `${check.getFullYear()}-${String(check.getMonth() + 1).padStart(2, '0')}-${String(check.getDate()).padStart(2, '0')}`;
    if (rideDates.has(key)) {
      streak++;
      check.setDate(check.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

export function distanceThisWeek(rides: Ride[]): number {
  const ws = startOfWeek(new Date());
  return rides
    .filter((r) => new Date(r.date) >= ws)
    .reduce((sum, r) => sum + r.distance, 0);
}

export function distanceThisMonth(rides: Ride[]): number {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return rides
    .filter((r) => new Date(r.date) >= monthStart)
    .reduce((sum, r) => sum + r.distance, 0);
}
