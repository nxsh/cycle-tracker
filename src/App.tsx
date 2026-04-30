import { useState, useEffect, useMemo } from 'react';
import type { Ride, Goals, Tab, SortField, SortDir } from './types';
import { loadRides, saveRides, loadGoals, saveGoals } from './storage';
import {
  totalDistance,
  totalTime,
  totalElevation,
  avgSpeed,
  avgDistancePerRide,
  formatDuration,
  weeklyDistances,
  currentStreak,
  distanceThisWeek,
  distanceThisMonth,
} from './stats';
import './App.css';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// --- Dashboard ---

function Dashboard({ rides }: { rides: Ride[] }) {
  const weeks = weeklyDistances(rides, 8);
  const maxDist = Math.max(...weeks.map((w) => w.distance), 1);
  const streak = currentStreak(rides);

  return (
    <div className="dashboard">
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{rides.length}</span>
          <span className="stat-label">Total Rides</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{totalDistance(rides).toFixed(1)}</span>
          <span className="stat-label">Total km</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{formatDuration(totalTime(rides))}</span>
          <span className="stat-label">Total Time</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{totalElevation(rides).toLocaleString()}</span>
          <span className="stat-label">Total Elevation (m)</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{avgSpeed(rides).toFixed(1)}</span>
          <span className="stat-label">Avg Speed (km/h)</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{avgDistancePerRide(rides).toFixed(1)}</span>
          <span className="stat-label">Avg km/Ride</span>
        </div>
        <div className="stat-card accent">
          <span className="stat-value">{streak}</span>
          <span className="stat-label">Day Streak</span>
        </div>
      </div>

      <h3 className="section-title">Weekly Distance (last 8 weeks)</h3>
      <div className="chart">
        {weeks.map((w, i) => (
          <div className="chart-bar-wrapper" key={i}>
            <span className="chart-value">{w.distance > 0 ? w.distance : ''}</span>
            <div
              className="chart-bar"
              style={{ height: `${(w.distance / maxDist) * 100}%` }}
            />
            <span className="chart-label">{w.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Log Ride ---

function LogRide({ onSave }: { onSave: (ride: Ride) => void }) {
  const [date, setDate] = useState(todayString());
  const [distance, setDistance] = useState('');
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [elevation, setElevation] = useState('');
  const [notes, setNotes] = useState('');
  const [routeName, setRouteName] = useState('');
  const [saved, setSaved] = useState(false);

  const durationMin = (parseFloat(hours) || 0) * 60 + (parseFloat(minutes) || 0);
  const dist = parseFloat(distance) || 0;
  const calcSpeed = durationMin > 0 ? dist / (durationMin / 60) : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (dist <= 0 || durationMin <= 0) return;

    const ride: Ride = {
      id: generateId(),
      date,
      distance: dist,
      durationMinutes: durationMin,
      elevation: elevation ? parseFloat(elevation) : null,
      avgSpeed: Math.round(calcSpeed * 10) / 10,
      notes,
      routeName,
    };
    onSave(ride);
    setDistance('');
    setHours('');
    setMinutes('');
    setElevation('');
    setNotes('');
    setRouteName('');
    setDate(todayString());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <form className="log-form" onSubmit={handleSubmit}>
      <h3 className="section-title">Log a Ride</h3>

      {saved && <div className="toast">Ride saved!</div>}

      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>

      <label>
        Distance (km)
        <input
          type="number"
          step="0.1"
          min="0"
          value={distance}
          onChange={(e) => setDistance(e.target.value)}
          placeholder="0.0"
          required
        />
      </label>

      <div className="row">
        <label>
          Hours
          <input
            type="number"
            min="0"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="0"
          />
        </label>
        <label>
          Minutes
          <input
            type="number"
            min="0"
            max="59"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            placeholder="0"
            required
          />
        </label>
      </div>

      <label>
        Elevation Gain (m, optional)
        <input
          type="number"
          min="0"
          value={elevation}
          onChange={(e) => setElevation(e.target.value)}
          placeholder="0"
        />
      </label>

      <label>
        Route Name (optional)
        <input
          type="text"
          value={routeName}
          onChange={(e) => setRouteName(e.target.value)}
          placeholder="e.g. Richmond Park Loop"
        />
      </label>

      <label>
        Notes (optional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How was the ride?"
          rows={3}
        />
      </label>

      <div className="speed-preview">
        Avg Speed: <strong>{calcSpeed > 0 ? calcSpeed.toFixed(1) : '--'} km/h</strong>
      </div>

      <button type="submit" className="btn-primary">
        Save Ride
      </button>
    </form>
  );
}

// --- History ---

function History({
  rides,
  onDelete,
}: {
  rides: Ride[];
  onDelete: (id: string) => void;
}) {
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  }

  const sorted = useMemo(() => {
    const copy = [...rides];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') cmp = a.date.localeCompare(b.date);
      else if (sortField === 'distance') cmp = a.distance - b.distance;
      else cmp = a.durationMinutes - b.durationMinutes;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [rides, sortField, sortDir]);

  const arrow = (field: SortField) =>
    sortField === field ? (sortDir === 'asc' ? ' ^' : ' v') : '';

  if (rides.length === 0) {
    return (
      <div className="empty-state">
        <p>No rides logged yet. Go log your first ride!</p>
      </div>
    );
  }

  return (
    <div className="history">
      <h3 className="section-title">Ride History ({rides.length})</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th onClick={() => toggleSort('date')} className="sortable">
                Date{arrow('date')}
              </th>
              <th onClick={() => toggleSort('distance')} className="sortable">
                Dist (km){arrow('distance')}
              </th>
              <th onClick={() => toggleSort('duration')} className="sortable">
                Duration{arrow('duration')}
              </th>
              <th>Speed</th>
              <th>Elev (m)</th>
              <th>Route</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })}</td>
                <td>{r.distance.toFixed(1)}</td>
                <td>{formatDuration(r.durationMinutes)}</td>
                <td>{r.avgSpeed.toFixed(1)}</td>
                <td>{r.elevation ?? '--'}</td>
                <td className="route-cell">{r.routeName || '--'}</td>
                <td>
                  <button className="btn-delete" onClick={() => onDelete(r.id)} title="Delete ride">
                    X
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Goals ---

function GoalsPanel({ rides, goals, onSave }: { rides: Ride[]; goals: Goals; onSave: (g: Goals) => void }) {
  const [weeklyGoal, setWeeklyGoal] = useState(String(goals.weeklyDistance || ''));
  const [monthlyGoal, setMonthlyGoal] = useState(String(goals.monthlyDistance || ''));

  const weekDist = distanceThisWeek(rides);
  const monthDist = distanceThisMonth(rides);
  const wg = goals.weeklyDistance;
  const mg = goals.monthlyDistance;
  const weekPct = wg > 0 ? Math.min((weekDist / wg) * 100, 100) : 0;
  const monthPct = mg > 0 ? Math.min((monthDist / mg) * 100, 100) : 0;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      weeklyDistance: parseFloat(weeklyGoal) || 0,
      monthlyDistance: parseFloat(monthlyGoal) || 0,
    });
  }

  return (
    <div className="goals">
      <h3 className="section-title">Goals</h3>

      {wg > 0 && (
        <div className="goal-progress">
          <div className="goal-header">
            <span>Weekly Distance</span>
            <span>{weekDist.toFixed(1)} / {wg} km</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${weekPct}%` }} />
          </div>
        </div>
      )}

      {mg > 0 && (
        <div className="goal-progress">
          <div className="goal-header">
            <span>Monthly Distance</span>
            <span>{monthDist.toFixed(1)} / {mg} km</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${monthPct}%` }} />
          </div>
        </div>
      )}

      {wg === 0 && mg === 0 && (
        <p className="empty-state">Set your targets below to start tracking progress.</p>
      )}

      <form className="goals-form" onSubmit={handleSave}>
        <label>
          Weekly Distance Target (km)
          <input
            type="number"
            min="0"
            step="1"
            value={weeklyGoal}
            onChange={(e) => setWeeklyGoal(e.target.value)}
            placeholder="e.g. 100"
          />
        </label>
        <label>
          Monthly Distance Target (km)
          <input
            type="number"
            min="0"
            step="1"
            value={monthlyGoal}
            onChange={(e) => setMonthlyGoal(e.target.value)}
            placeholder="e.g. 400"
          />
        </label>
        <button type="submit" className="btn-primary">Save Goals</button>
      </form>
    </div>
  );
}

// --- App ---

function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [rides, setRides] = useState<Ride[]>(loadRides);
  const [goals, setGoals] = useState<Goals>(loadGoals);

  useEffect(() => saveRides(rides), [rides]);
  useEffect(() => saveGoals(goals), [goals]);

  function addRide(ride: Ride) {
    setRides((prev) => [...prev, ride]);
  }

  function deleteRide(id: string) {
    setRides((prev) => prev.filter((r) => r.id !== id));
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'log', label: 'Log Ride' },
    { key: 'history', label: 'History' },
    { key: 'goals', label: 'Goals' },
  ];

  return (
    <div className="app">
      <header className="header">
        <h1 className="logo">CycleTracker</h1>
      </header>

      <nav className="nav">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={`nav-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="main">
        {tab === 'dashboard' && <Dashboard rides={rides} />}
        {tab === 'log' && <LogRide onSave={addRide} />}
        {tab === 'history' && <History rides={rides} onDelete={deleteRide} />}
        {tab === 'goals' && <GoalsPanel rides={rides} goals={goals} onSave={setGoals} />}
      </main>
    </div>
  );
}

export default App;
