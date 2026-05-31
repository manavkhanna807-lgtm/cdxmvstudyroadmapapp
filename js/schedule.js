import { diffMinutes, formatMinutes, parseTimeToMinutes } from './storage.js';

let data, save, showToast, onUpdate;

export function initSchedule(appData, saveFn, toastFn, updateFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;
  onUpdate = updateFn;

  document.getElementById('addBlockBtn').addEventListener('click', () => openBlockModal());
  document.getElementById('blockForm').addEventListener('submit', handleBlockSubmit);

  render();
}

function sortBlocks(blocks) {
  return [...blocks].sort((a, b) => parseTimeToMinutes(a.start) - parseTimeToMinutes(b.start));
}

export function renderSchedule() {
  const timeline = document.getElementById('scheduleTimeline');
  const blocks = sortBlocks(data.schedule);

  if (blocks.length === 0) {
    timeline.innerHTML = '<div class="empty-state"><p>No schedule blocks yet. Add your first study or break block.</p></div>';
  } else {
    timeline.innerHTML = blocks.map(block => `
      <div class="schedule-block ${block.type}" data-id="${block.id}">
        <div class="block-time">${block.start} – ${block.end}</div>
        <div class="block-info">
          <h4>${escapeHtml(block.title)}</h4>
          <p>${block.subject ? escapeHtml(block.subject) : (block.type === 'study' ? 'Study session' : 'Break time')}</p>
        </div>
        <div class="block-actions">
          <button class="btn-icon edit-block" title="Edit">✎</button>
          <button class="btn-icon delete-block" title="Delete">×</button>
        </div>
      </div>
    `).join('');

    timeline.querySelectorAll('.edit-block').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.schedule-block').dataset.id;
        openBlockModal(id);
      });
    });

    timeline.querySelectorAll('.delete-block').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('.schedule-block').dataset.id;
        data.schedule = data.schedule.filter(b => b.id !== id);
        save();
        render();
        onUpdate();
        showToast('Block removed', 'info');
      });
    });
  }

  let studyMin = 0;
  let breakMin = 0;
  blocks.forEach(b => {
    const mins = diffMinutes(b.start, b.end);
    if (b.type === 'study') studyMin += mins;
    else breakMin += mins;
  });

  document.getElementById('totalStudyHours').textContent = formatMinutes(studyMin);
  document.getElementById('totalBreakHours').textContent = formatMinutes(breakMin);
  document.getElementById('totalBlocks').textContent = blocks.length;
}

function openBlockModal(id) {
  const modal = document.getElementById('blockModal');
  const form = document.getElementById('blockForm');
  form.dataset.editId = id || '';

  if (id) {
    const block = data.schedule.find(b => b.id === id);
    document.getElementById('blockModalTitle').textContent = 'Edit Schedule Block';
    document.getElementById('blockTitle').value = block.title;
    document.getElementById('blockType').value = block.type;
    document.getElementById('blockStart').value = block.start;
    document.getElementById('blockEnd').value = block.end;
    document.getElementById('blockSubject').value = block.subject || '';
  } else {
    document.getElementById('blockModalTitle').textContent = 'Add Schedule Block';
    form.reset();
  }

  modal.showModal();
}

function handleBlockSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const editId = form.dataset.editId;
  const block = {
    id: editId || crypto.randomUUID(),
    title: document.getElementById('blockTitle').value.trim(),
    type: document.getElementById('blockType').value,
    start: document.getElementById('blockStart').value,
    end: document.getElementById('blockEnd').value,
    subject: document.getElementById('blockSubject').value.trim(),
  };

  if (editId) {
    const idx = data.schedule.findIndex(b => b.id === editId);
    data.schedule[idx] = block;
  } else {
    data.schedule.push(block);
  }

  save();
  form.closest('dialog').close();
  render();
  onUpdate();
  showToast(editId ? 'Block updated' : 'Block added', 'success');
}

function render() {
  renderSchedule();
}

export function getSchedulePreview(limit = 4) {
  return sortBlocks(data.schedule).slice(0, limit);
}

export function getScheduleQuickList() {
  return sortBlocks(data.schedule).filter(b => b.type === 'study');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
