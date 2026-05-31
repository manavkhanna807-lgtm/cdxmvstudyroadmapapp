import { loadData, saveData, todayKey, formatDate, formatMinutes } from './storage.js';
import { initSchedule, renderSchedule, getSchedulePreview, getScheduleQuickList } from './schedule.js';
import { initTimer, renderScheduleQuick, getTodaySessionStats, updateDashboardTimer, requestNotificationPermission } from './timer.js';
import { initPlans, renderPlans, getTodayPlanStats } from './plans.js';
import { initNotes, renderNotes, getRecentNotes } from './notes.js';
import { initQueries, renderQueries, getOpenQueriesCount, getPendingQueries } from './queries.js';
import { initSyllabus, renderSyllabus } from './syllabus.js';
import { initAlarms, renderAlarmList } from './alarm.js';
import { runIntro, updateUserDisplay } from './intro.js';
import { initHelp, renderHelp } from './help.js';

let data = loadData();

function save() {
  saveData(data);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function refreshDashboard() {
  const stats = getTodaySessionStats();
  document.getElementById('dashStudyTime').textContent = formatMinutes(stats.study);
  document.getElementById('dashBreakTime').textContent = formatMinutes(stats.break);

  const planStats = getTodayPlanStats();
  document.getElementById('dashPlansDone').textContent = `${planStats.done} / ${planStats.total}`;
  document.getElementById('dashOpenQueries').textContent = getOpenQueriesCount();

  updateDashboardTimer();

  const scheduleList = document.getElementById('dashSchedule');
  const blocks = getSchedulePreview();
  scheduleList.innerHTML = blocks.length
    ? blocks.map(b => `<li><span>${b.start} ${escapeHtml(b.title)}</span><span>${b.type}</span></li>`).join('')
    : '<li class="empty">No schedule set</li>';

  const notesList = document.getElementById('dashNotes');
  const notes = getRecentNotes();
  notesList.innerHTML = notes.length
    ? notes.map(n => `<li><span>${escapeHtml(n.title)}</span></li>`).join('')
    : '<li class="empty">No notes yet</li>';

  const queriesList = document.getElementById('dashQueries');
  const queries = getPendingQueries();
  queriesList.innerHTML = queries.length
    ? queries.map(q => `<li><span>${escapeHtml(q.question)}</span></li>`).join('')
    : '<li class="empty">No open queries</li>';

  renderScheduleQuick(getScheduleQuickList());
}

function onUpdate() {
  refreshDashboard();
}

function navigateTo(section) {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.section === section);
  });
  document.querySelectorAll('.section').forEach(sec => {
    sec.classList.toggle('active', sec.id === section);
  });

  if (section === 'schedule') renderSchedule();
  if (section === 'plans') renderPlans();
  if (section === 'notes') renderNotes();
  if (section === 'queries') renderQueries();
  if (section === 'syllabus') renderSyllabus();
  if (section === 'alarm') renderAlarmList();
  if (section === 'help') renderHelp(data.userName);
  if (section === 'dashboard') refreshDashboard();
}

function initNavigation() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.section));
  });

  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.goto));
  });
}

function initModals() {
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('dialog')?.close());
  });

  document.querySelectorAll('.modal').forEach(dialog => {
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dialog.close();
    });
  });
}

function initApp() {
  document.getElementById('todayDate').textContent = formatDate(todayKey());

  initNavigation();
  initModals();
  requestNotificationPermission();

  initSchedule(data, save, showToast, onUpdate);
  initTimer(data, save, showToast, onUpdate);
  initPlans(data, save, showToast, onUpdate);
  initNotes(data, save, showToast);
  initQueries(data, save, showToast, onUpdate);
  initSyllabus(data, save, showToast);
  initAlarms(data, save, showToast);
  initHelp();

  refreshDashboard();

  setInterval(updateDashboardTimer, 1000);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

runIntro(data, save, userName => {
  initApp();
  updateUserDisplay(userName);
});
