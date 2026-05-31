import { formatTimeDisplay, todayKey, formatMinutes } from './storage.js';
import { triggerTimerAlarm } from './alarm-audio.js';

let data, save, showToast, onUpdate;
let totalSeconds = 25 * 60;
let remaining = totalSeconds;
let intervalId = null;
let isRunning = false;
let currentMode = 'study';
let sessionStart = null;

const RING_CIRCUMFERENCE = 565.48;

export function initTimer(appData, saveFn, toastFn, updateFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;
  onUpdate = updateFn;

  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
  });

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (isRunning) return;
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mins = parseInt(btn.dataset.minutes, 10);
      const isBreak = btn.textContent.includes('break');
      if (isBreak) setMode('break');
      else if (currentMode === 'custom') setMode('study');
      setDuration(mins * 60);
    });
  });

  document.getElementById('timerStart').addEventListener('click', start);
  document.getElementById('timerPause').addEventListener('click', pause);
  document.getElementById('timerReset').addEventListener('click', reset);
  document.getElementById('applyCustom').addEventListener('click', () => {
    const mins = parseInt(document.getElementById('customMinutes').value, 10) || 30;
    setDuration(mins * 60);
  });

  setMode('study');
  renderSessionLog();
}

function setMode(mode) {
  if (isRunning) return;
  currentMode = mode;
  document.querySelectorAll('.mode-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.mode === mode);
  });
  document.getElementById('customDuration').hidden = mode !== 'custom';

  const ringWrap = document.querySelector('.timer-ring-wrap');
  ringWrap.classList.remove('study', 'break');
  if (mode === 'study') {
    ringWrap.classList.add('study');
    setDuration(25 * 60);
    document.getElementById('timerLabel').textContent = 'Study Session';
  } else if (mode === 'break') {
    ringWrap.classList.add('break');
    setDuration(5 * 60);
    document.getElementById('timerLabel').textContent = 'Break Time';
  } else {
    document.getElementById('timerLabel').textContent = 'Custom Timer';
  }
}

function setDuration(seconds) {
  totalSeconds = seconds;
  remaining = seconds;
  updateDisplay();
}

function updateDisplay() {
  document.getElementById('timerDisplay').textContent = formatTimeDisplay(remaining);
  const ring = document.getElementById('timerRing');
  const offset = RING_CIRCUMFERENCE * (1 - remaining / totalSeconds);
  ring.style.strokeDashoffset = offset;
}

function start() {
  if (isRunning) return;
  isRunning = true;
  sessionStart = Date.now();
  document.getElementById('timerStart').disabled = true;
  document.getElementById('timerPause').disabled = false;

  intervalId = setInterval(() => {
    remaining--;
    updateDisplay();
    updateDashboardTimer();

    if (remaining <= 0) {
      completeSession();
    }
  }, 1000);

  updateDashboardTimer();
}

function pause() {
  if (!isRunning) return;
  isRunning = false;
  clearInterval(intervalId);
  document.getElementById('timerStart').disabled = false;
  document.getElementById('timerStart').textContent = 'Resume';
  document.getElementById('timerPause').disabled = true;
}

function reset() {
  isRunning = false;
  clearInterval(intervalId);
  sessionStart = null;
  remaining = totalSeconds;
  document.getElementById('timerStart').disabled = false;
  document.getElementById('timerStart').textContent = 'Start';
  document.getElementById('timerPause').disabled = true;
  updateDisplay();
  updateDashboardTimer();
}

function completeSession() {
  isRunning = false;
  clearInterval(intervalId);

  const elapsed = totalSeconds;
  const key = todayKey();
  if (!data.sessions[key]) data.sessions[key] = { study: 0, break: 0, log: [] };

  const mode = currentMode === 'break' ? 'break' : 'study';
  data.sessions[key][mode] += Math.round(elapsed / 60);
  data.sessions[key].log.unshift({
    id: crypto.randomUUID(),
    mode,
    duration: elapsed,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  save();
  showToast(
    mode === 'study' ? 'Study session complete! Take a break.' : 'Break over! Ready to study?',
    'success'
  );

  document.getElementById('timerStart').disabled = false;
  document.getElementById('timerStart').textContent = 'Start';
  document.getElementById('timerPause').disabled = true;

  if (mode === 'study') {
    setMode('break');
    setDuration(5 * 60);
  } else {
    setMode('study');
    setDuration(25 * 60);
  }

  renderSessionLog();
  onUpdate();

  triggerTimerAlarm(mode, data.settings || { alarmEnabled: true, alarmSound: 'classic' });
}

export function startFromSchedule(block) {
  if (isRunning) pause();
  setMode('study');
  const mins = Math.max(1, Math.round((parseInt(block.end.split(':')[0]) * 60 + parseInt(block.end.split(':')[1])) -
    (parseInt(block.start.split(':')[0]) * 60 + parseInt(block.start.split(':')[1]))));
  setDuration(mins * 60);
  document.getElementById('timerLabel').textContent = block.title;
  showToast(`Timer set for ${block.title}`, 'info');
}

function renderSessionLog() {
  const log = document.getElementById('sessionLog');
  const key = todayKey();
  const entries = data.sessions[key]?.log || [];

  if (entries.length === 0) {
    log.innerHTML = '<li class="empty">No sessions yet today</li>';
    return;
  }

  log.innerHTML = entries.slice(0, 10).map(e => `
    <li>
      <span>${e.mode === 'study' ? 'Study' : 'Break'} · ${formatMinutes(Math.round(e.duration / 60))}</span>
      <span>${e.time}</span>
    </li>
  `).join('');
}

export function renderScheduleQuick(blocks) {
  const list = document.getElementById('scheduleQuick');
  if (blocks.length === 0) {
    list.innerHTML = '<li class="empty">Add study blocks in Day Schedule</li>';
    return;
  }

  list.innerHTML = blocks.map(b => `
    <li><button type="button" data-id="${b.id}">${b.start} ${escapeHtml(b.title)}</button></li>
  `).join('');

  list.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const block = blocks.find(b => b.id === btn.dataset.id);
      if (block) startFromSchedule(block);
    });
  });
}

export function getTimerState() {
  return {
    running: isRunning,
    remaining,
    mode: currentMode,
    label: document.getElementById('timerLabel')?.textContent || '',
  };
}

export function updateDashboardTimer() {
  const el = document.getElementById('dashTimer');
  if (!el) return;
  const state = getTimerState();
  const display = el.querySelector('.mini-timer-display');
  const mode = el.querySelector('.mini-timer-mode');

  if (state.running || state.remaining < totalSeconds) {
    display.textContent = formatTimeDisplay(state.remaining);
    mode.textContent = state.label;
  } else {
    display.textContent = '--:--';
    mode.textContent = 'No active session';
  }
}

export function getTodaySessionStats() {
  const key = todayKey();
  const session = data.sessions[key] || { study: 0, break: 0 };
  return { study: session.study || 0, break: session.break || 0 };
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}
