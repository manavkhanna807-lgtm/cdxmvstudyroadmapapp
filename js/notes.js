let data, save, showToast;
let editingNoteId = null;

export function initNotes(appData, saveFn, toastFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;

  document.getElementById('addNoteBtn').addEventListener('click', () => openNoteModal());
  document.getElementById('noteForm').addEventListener('submit', handleNoteSubmit);
  document.getElementById('noteSearch').addEventListener('input', render);
  document.getElementById('noteFilter').addEventListener('change', render);

  render();
}

function updateSubjectFilter() {
  const select = document.getElementById('noteFilter');
  const subjects = [...new Set(data.notes.map(n => n.subject).filter(Boolean))];
  const current = select.value;
  select.innerHTML = '<option value="all">All subjects</option>' +
    subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  select.value = subjects.includes(current) ? current : 'all';
}

export function renderNotes() {
  updateSubjectFilter();

  const search = document.getElementById('noteSearch').value.toLowerCase();
  const filter = document.getElementById('noteFilter').value;
  let notes = [...data.notes].sort((a, b) => new Date(b.updated) - new Date(a.updated));

  if (filter !== 'all') notes = notes.filter(n => n.subject === filter);
  if (search) {
    notes = notes.filter(n =>
      n.title.toLowerCase().includes(search) ||
      n.content.toLowerCase().includes(search) ||
      (n.subject || '').toLowerCase().includes(search)
    );
  }

  const grid = document.getElementById('notesGrid');

  if (notes.length === 0) {
    grid.innerHTML = '<div class="empty-state"><p>No notes yet. Create your first note.</p></div>';
    return;
  }

  grid.innerHTML = notes.map(note => `
    <article class="note-card" data-id="${note.id}">
      ${note.subject ? `<span class="note-subject">${escapeHtml(note.subject)}</span>` : ''}
      <h4>${escapeHtml(note.title)}</h4>
      <p class="note-preview">${escapeHtml(note.content)}</p>
      <span class="note-date">${formatDate(note.updated)}</span>
      <div class="note-actions">
        <button class="btn btn-ghost edit-note" style="padding:0.3rem 0.6rem;font-size:0.75rem">Edit</button>
        <button class="btn btn-danger delete-note">Delete</button>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.note-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      openNoteModal(card.dataset.id);
    });
  });

  grid.querySelectorAll('.edit-note').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      openNoteModal(btn.closest('.note-card').dataset.id);
    });
  });

  grid.querySelectorAll('.delete-note').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const id = btn.closest('.note-card').dataset.id;
      data.notes = data.notes.filter(n => n.id !== id);
      save();
      render();
      showToast('Note deleted', 'info');
    });
  });
}

function openNoteModal(id) {
  editingNoteId = id || null;
  const modal = document.getElementById('noteModal');

  if (id) {
    const note = data.notes.find(n => n.id === id);
    document.getElementById('noteModalTitle').textContent = 'Edit Note';
    document.getElementById('noteTitle').value = note.title;
    document.getElementById('noteSubject').value = note.subject || '';
    document.getElementById('noteContent').value = note.content;
  } else {
    document.getElementById('noteModalTitle').textContent = 'New Note';
    document.getElementById('noteForm').reset();
  }

  modal.showModal();
}

function handleNoteSubmit(e) {
  e.preventDefault();
  const now = new Date().toISOString();

  const note = {
    id: editingNoteId || crypto.randomUUID(),
    title: document.getElementById('noteTitle').value.trim(),
    subject: document.getElementById('noteSubject').value.trim(),
    content: document.getElementById('noteContent').value.trim(),
    updated: now,
    created: editingNoteId ? data.notes.find(n => n.id === editingNoteId)?.created || now : now,
  };

  if (editingNoteId) {
    const idx = data.notes.findIndex(n => n.id === editingNoteId);
    data.notes[idx] = note;
  } else {
    data.notes.unshift(note);
  }

  save();
  e.target.closest('dialog').close();
  editingNoteId = null;
  render();
  showToast('Note saved', 'success');
}

function render() {
  renderNotes();
}

export function getRecentNotes(limit = 3) {
  return [...data.notes]
    .sort((a, b) => new Date(b.updated) - new Date(a.updated))
    .slice(0, limit);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
