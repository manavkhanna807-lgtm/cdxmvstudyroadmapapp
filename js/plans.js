import { todayKey } from './storage.js';

let data, save, showToast, onUpdate;
let editingPlanId = null;

export function initPlans(appData, saveFn, toastFn, updateFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;
  onUpdate = updateFn;

  const dateInput = document.getElementById('planDate');
  dateInput.value = todayKey();
  dateInput.addEventListener('change', render);

  document.getElementById('addPlanBtn').addEventListener('click', () => openPlanModal());
  document.getElementById('planForm').addEventListener('submit', handlePlanSubmit);

  render();
}

function getPlansForDate(date) {
  if (!data.plans[date]) data.plans[date] = [];
  return data.plans[date];
}

export function renderPlans() {
  const date = document.getElementById('planDate').value;
  const plans = getPlansForDate(date);
  const list = document.getElementById('planList');

  if (plans.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No tasks for this day. Add your study goals.</p></div>';
  } else {
    list.innerHTML = plans.map(plan => `
      <li class="plan-item ${plan.done ? 'done' : ''}" data-id="${plan.id}">
        <input type="checkbox" class="plan-check" ${plan.done ? 'checked' : ''}>
        <div>
          <div class="plan-task">${escapeHtml(plan.task)}</div>
          <div class="plan-meta">
            ${plan.subject ? `<span>${escapeHtml(plan.subject)}</span>` : ''}
            <span>${plan.minutes} min</span>
            <span class="priority-badge priority-${plan.priority}">${plan.priority}</span>
          </div>
        </div>
        <button class="btn-icon edit-plan" title="Edit">✎</button>
        <button class="btn-icon delete-plan" title="Delete">×</button>
      </li>
    `).join('');

    list.querySelectorAll('.plan-check').forEach(cb => {
      cb.addEventListener('change', () => {
        const id = cb.closest('.plan-item').dataset.id;
        const plan = plans.find(p => p.id === id);
        plan.done = cb.checked;
        save();
        render();
        onUpdate();
      });
    });

    list.querySelectorAll('.edit-plan').forEach(btn => {
      btn.addEventListener('click', () => openPlanModal(btn.closest('.plan-item').dataset.id));
    });

    list.querySelectorAll('.delete-plan').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.plan-item').dataset.id;
        data.plans[date] = plans.filter(p => p.id !== id);
        save();
        render();
        onUpdate();
        showToast('Task removed', 'info');
      });
    });
  }

  const done = plans.filter(p => p.done).length;
  const total = plans.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('planProgressBar').style.width = `${pct}%`;
  document.getElementById('planProgressText').textContent = `${pct}% complete (${done}/${total})`;
}

function openPlanModal(id) {
  editingPlanId = id || null;
  const modal = document.getElementById('planModal');
  const form = document.getElementById('planForm');

  if (id) {
    const date = document.getElementById('planDate').value;
    const plan = getPlansForDate(date).find(p => p.id === id);
    form.querySelector('h3').textContent = 'Edit Task';
    document.getElementById('planTask').value = plan.task;
    document.getElementById('planSubject').value = plan.subject || '';
    document.getElementById('planPriority').value = plan.priority;
    document.getElementById('planMinutes').value = plan.minutes;
  } else {
    form.querySelector('h3').textContent = 'Add Daily Task';
    form.reset();
    document.getElementById('planPriority').value = 'medium';
    document.getElementById('planMinutes').value = 30;
  }

  modal.showModal();
}

function handlePlanSubmit(e) {
  e.preventDefault();
  const date = document.getElementById('planDate').value;
  const plans = getPlansForDate(date);

  const plan = {
    id: editingPlanId || crypto.randomUUID(),
    task: document.getElementById('planTask').value.trim(),
    subject: document.getElementById('planSubject').value.trim(),
    priority: document.getElementById('planPriority').value,
    minutes: parseInt(document.getElementById('planMinutes').value, 10) || 30,
    done: editingPlanId ? plans.find(p => p.id === editingPlanId)?.done || false : false,
  };

  if (editingPlanId) {
    const idx = plans.findIndex(p => p.id === editingPlanId);
    plans[idx] = plan;
  } else {
    plans.push(plan);
  }

  save();
  e.target.closest('dialog').close();
  editingPlanId = null;
  render();
  onUpdate();
  showToast('Task saved', 'success');
}

function render() {
  renderPlans();
}

export function getTodayPlanStats() {
  const plans = getPlansForDate(todayKey());
  const done = plans.filter(p => p.done).length;
  return { done, total: plans.length };
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
