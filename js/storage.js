const STORAGE_KEY = 'studyRoadmapData';

const defaultData = () => ({
  schedule: [
    { id: crypto.randomUUID(), title: 'Morning Study', type: 'study', start: '06:00', end: '08:00', subject: 'Core subjects' },
    { id: crypto.randomUUID(), title: 'Breakfast Break', type: 'break', start: '08:00', end: '08:30', subject: '' },
    { id: crypto.randomUUID(), title: 'Focused Study', type: 'study', start: '08:30', end: '11:30', subject: 'Practice & revision' },
    { id: crypto.randomUUID(), title: 'Lunch Break', type: 'break', start: '11:30', end: '12:30', subject: '' },
    { id: crypto.randomUUID(), title: 'Afternoon Study', type: 'study', start: '12:30', end: '15:30', subject: 'Weak topics' },
    { id: crypto.randomUUID(), title: 'Short Break', type: 'break', start: '15:30', end: '16:00', subject: '' },
    { id: crypto.randomUUID(), title: 'Evening Study', type: 'study', start: '16:00', end: '18:00', subject: 'Mock tests & notes' },
    { id: crypto.randomUUID(), title: 'Dinner Break', type: 'break', start: '18:00', end: '19:00', subject: '' },
    { id: crypto.randomUUID(), title: 'Night Revision', type: 'study', start: '19:00', end: '21:00', subject: 'Quick recap' },
  ],
  plans: {},
  notes: [],
  queries: [],
  sessions: {},
  syllabus: [],
  alarms: [],
  settings: { alarmEnabled: true, alarmSound: 'classic' },
  userName: '',
});

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw);
    const defaults = defaultData();
    return {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      alarms: parsed.alarms || [],
    };
  } catch {
    return defaultData();
  }
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function formatMinutes(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function parseTimeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function diffMinutes(start, end) {
  let diff = parseTimeToMinutes(end) - parseTimeToMinutes(start);
  if (diff < 0) diff += 24 * 60;
  return diff;
}

export function formatTimeDisplay(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDate(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
