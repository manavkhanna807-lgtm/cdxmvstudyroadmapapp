let data, save, showToast, onUpdate;
let editingQueryId = null;
let currentFilter = 'all';

export function initQueries(appData, saveFn, toastFn, updateFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;
  onUpdate = updateFn;

  document.getElementById('addQueryBtn').addEventListener('click', () => openQueryModal());
  document.getElementById('queryForm').addEventListener('submit', handleQuerySubmit);

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  render();
}

export function renderQueries() {
  let queries = [...data.queries].sort((a, b) => new Date(b.created) - new Date(a.created));

  if (currentFilter === 'open') queries = queries.filter(q => q.status === 'open');
  if (currentFilter === 'solved') queries = queries.filter(q => q.status === 'solved');

  const list = document.getElementById('queryList');

  if (queries.length === 0) {
    list.innerHTML = '<div class="empty-state"><p>No queries yet. Add questions you need to solve.</p></div>';
    return;
  }

  list.innerHTML = queries.map(q => `
    <li class="query-item ${q.status}" data-id="${q.id}">
      <div class="query-header">
        <div>
          <div class="query-question">${escapeHtml(q.question)}</div>
          ${q.details ? `<p class="query-details">${escapeHtml(q.details)}</p>` : ''}
        </div>
        <div class="query-actions">
          <span class="status-badge status-${q.status}">${q.status}</span>
          ${q.status === 'open'
            ? `<button class="btn btn-primary solve-query" style="padding:0.35rem 0.75rem;font-size:0.8rem">Mark Solved</button>`
            : `<button class="btn btn-ghost reopen-query" style="padding:0.35rem 0.75rem;font-size:0.8rem">Reopen</button>`
          }
          <button class="btn-icon edit-query" title="Edit">✎</button>
          <button class="btn-icon delete-query" title="Delete">×</button>
        </div>
      </div>
      <div class="query-meta">
        ${q.subject ? `<span>${escapeHtml(q.subject)}</span>` : ''}
        <span>${formatDate(q.created)}</span>
      </div>
      ${q.solution ? `
        <div class="solution-box">
          <strong>Solution</strong>
          ${escapeHtml(q.solution)}
        </div>
      ` : ''}
    </li>
  `).join('');

  list.querySelectorAll('.solve-query').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.query-item').dataset.id;
      const solution = prompt('Enter the solution or answer:');
      if (solution === null) return;
      const query = data.queries.find(q => q.id === id);
      query.status = 'solved';
      query.solution = solution.trim();
      query.solvedAt = new Date().toISOString();
      save();
      render();
      onUpdate();
      showToast('Query marked as solved!', 'success');
    });
  });

  list.querySelectorAll('.reopen-query').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.query-item').dataset.id;
      const query = data.queries.find(q => q.id === id);
      query.status = 'open';
      query.solution = '';
      save();
      render();
      onUpdate();
    });
  });

  list.querySelectorAll('.edit-query').forEach(btn => {
    btn.addEventListener('click', () => openQueryModal(btn.closest('.query-item').dataset.id));
  });

  list.querySelectorAll('.delete-query').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.query-item').dataset.id;
      data.queries = data.queries.filter(q => q.id !== id);
      save();
      render();
      onUpdate();
      showToast('Query deleted', 'info');
    });
  });
}

function openQueryModal(id) {
  editingQueryId = id || null;
  const modal = document.getElementById('queryModal');

  if (id) {
    const q = data.queries.find(x => x.id === id);
    document.getElementById('queryModalTitle').textContent = 'Edit Query';
    document.getElementById('queryQuestion').value = q.question;
    document.getElementById('querySubject').value = q.subject || '';
    document.getElementById('queryDetails').value = q.details || '';
  } else {
    document.getElementById('queryModalTitle').textContent = 'Add Query';
    document.getElementById('queryForm').reset();
  }

  modal.showModal();
}

function handleQuerySubmit(e) {
  e.preventDefault();

  const query = {
    id: editingQueryId || crypto.randomUUID(),
    question: document.getElementById('queryQuestion').value.trim(),
    subject: document.getElementById('querySubject').value.trim(),
    details: document.getElementById('queryDetails').value.trim(),
    status: editingQueryId ? data.queries.find(q => q.id === editingQueryId)?.status || 'open' : 'open',
    solution: editingQueryId ? data.queries.find(q => q.id === editingQueryId)?.solution || '' : '',
    created: editingQueryId ? data.queries.find(q => q.id === editingQueryId)?.created : new Date().toISOString(),
  };

  if (editingQueryId) {
    const idx = data.queries.findIndex(q => q.id === editingQueryId);
    data.queries[idx] = { ...data.queries[idx], ...query };
  } else {
    data.queries.unshift(query);
  }

  save();
  e.target.closest('dialog').close();
  editingQueryId = null;
  render();
  onUpdate();
  showToast('Query saved', 'success');
}

function render() {
  renderQueries();
}

export function getOpenQueriesCount() {
  return data.queries.filter(q => q.status === 'open').length;
}

export function getPendingQueries(limit = 3) {
  return data.queries.filter(q => q.status === 'open').slice(0, limit);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
