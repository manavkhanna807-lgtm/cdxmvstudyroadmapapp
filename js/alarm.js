import { startAlarmSound, stopAlarmSound, showAlarmOverlay, testAlarm, triggerTimerAlarm } from './alarm-audio.js';

let data, save, showToast;
let checkIntervalId = null;
let firedToday = new Set();

export { triggerTimerAlarm, testAlarm, stopAlarmSound };

export function initAlarms(appData, saveFn, toastFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;

  ensureSettings();
  ensureAlarmsArray();

  document.getElementById('addAlarmBtn')?.addEventListener('click', () => openAlarmModal());
  document.getElementById('alarmForm')?.addEventListener('submit', handleAlarmSubmit);
  document.getElementById('testAlarmBtn')?.addEventListener('click', () => testAlarm(data.settings));
  document.getElementById('alarmEnabledToggle')?.addEventListener('change', e => {
    data.settings.alarmEnabled = e.target.checked;
    save();
  });
  document.getElementById('alarmSoundSelect')?.addEventListener('change', e => {
    data.settings.alarmSound = e.target.value;
    save();
  });

  syncSettingsUI();
  renderAlarmList();
  startAlarmChecker();
}

function ensureSettings() {
  if (!data.settings) {
    data.settings = { alarmEnabled: true, alarmSound: 'classic' };
  }
}

function ensureAlarmsArray() {
  if (!data.alarms) data.alarms = [];
}

function syncSettingsUI() {
  const toggle = document.getElementById('alarmEnabledToggle');
  const select = document.getElementById('alarmSoundSelect');
  if (toggle) toggle.checked = data.settings.alarmEnabled !== false;
  if (select) select.value = data.settings.alarmSound || 'classic';
}

function startAlarmChecker() {
  if (checkIntervalId) clearInterval(checkIntervalId);
  checkAlarmTimes();
  checkIntervalId = setInterval(checkAlarmTimes, 15000);
}

function checkAlarmTimes() {
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dayKey = now.toISOString().slice(0, 10);

  data.alarms.filter(a => a.enabled).forEach(alarm => {
    const fireKey = `${dayKey}-${alarm.id}-${timeStr}`;
    if (alarm.time === timeStr && !firedToday.has(fireKey)) {
      firedToday.add(fireKey);
      fireScheduledAlarm(alarm);
    }
  });

  if (firedToday.size > 200) {
    const todayPrefix = dayKey;
    firedToday = new Set([...firedToday].filter(k => k.startsWith(todayPrefix)));
  }
}

function fireScheduledAlarm(alarm) {
  if (data.settings.alarmEnabled === false) return;

  startAlarmSound(data.settings.alarmSound);
  showAlarmOverlay(alarm.label || 'Study Alarm', `It's ${alarm.time} — time for your scheduled reminder.`);

  showToast(`Alarm: ${alarm.label}`, 'info');

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Cdxmv Study RM — Alarm', {
      body: alarm.label || `Scheduled alarm at ${alarm.time}`,
    });
  }
}

export function renderAlarmList() {
  const list = document.getElementById('alarmList');
  if (!list) return;

  const alarms = [...(data.alarms || [])].sort((a, b) => a.time.localeCompare(b.time));

  if (alarms.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No alarms set. Add one to get reminded on time.</p></div>';
    return;
  }

  list.innerHTML = alarms.map(alarm => `
    <li class="alarm-item ${alarm.enabled ? '' : 'disabled'}" data-id="${alarm.id}">
      <div class="alarm-time-display">${alarm.time}</div>
      <div class="alarm-info">
        <strong>${escapeHtml(alarm.label)}</strong>
        <span>${alarm.repeatDaily ? 'Repeats daily' : 'One time'}</span>
      </div>
      <label class="alarm-toggle" title="Enable/disable">
        <input type="checkbox" class="alarm-enable-check" ${alarm.enabled ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
      <button class="btn-icon edit-alarm" title="Edit">✎</button>
      <button class="btn-icon delete-alarm" title="Delete">×</button>
    </li>
  `).join('');

  list.querySelectorAll('.alarm-enable-check').forEach(cb => {
    cb.addEventListener('change', () => {
      const id = cb.closest('.alarm-item').dataset.id;
      const alarm = data.alarms.find(a => a.id === id);
      alarm.enabled = cb.checked;
      save();
      renderAlarmList();
    });
  });

  list.querySelectorAll('.edit-alarm').forEach(btn => {
    btn.addEventListener('click', () => openAlarmModal(btn.closest('.alarm-item').dataset.id));
  });

  list.querySelectorAll('.delete-alarm').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.alarm-item').dataset.id;
      data.alarms = data.alarms.filter(a => a.id !== id);
      save();
      renderAlarmList();
      showToast('Alarm deleted', 'info');
    });
  });
}

let editingAlarmId = null;

function openAlarmModal(id) {
  editingAlarmId = id || null;
  const modal = document.getElementById('alarmModal');
  const form = document.getElementById('alarmForm');

  if (id) {
    const alarm = data.alarms.find(a => a.id === id);
    document.getElementById('alarmModalTitle').textContent = 'Edit Alarm';
    document.getElementById('alarmTime').value = alarm.time;
    document.getElementById('alarmLabel').value = alarm.label;
    document.getElementById('alarmRepeat').checked = alarm.repeatDaily;
  } else {
    document.getElementById('alarmModalTitle').textContent = 'Add Alarm';
    form.reset();
    document.getElementById('alarmRepeat').checked = true;
    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    document.getElementById('alarmTime').value =
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  modal.showModal();
}

function handleAlarmSubmit(e) {
  e.preventDefault();

  const alarm = {
    id: editingAlarmId || crypto.randomUUID(),
    time: document.getElementById('alarmTime').value,
    label: document.getElementById('alarmLabel').value.trim() || 'Study reminder',
    enabled: editingAlarmId ? data.alarms.find(a => a.id === editingAlarmId)?.enabled ?? true : true,
    repeatDaily: document.getElementById('alarmRepeat').checked,
  };

  if (editingAlarmId) {
    const idx = data.alarms.findIndex(a => a.id === editingAlarmId);
    data.alarms[idx] = alarm;
  } else {
    data.alarms.push(alarm);
  }

  save();
  e.target.closest('dialog').close();
  editingAlarmId = null;
  renderAlarmList();
  showToast('Alarm saved', 'success');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
