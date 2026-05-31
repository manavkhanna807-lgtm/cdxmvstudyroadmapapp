let data, save, showToast;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function initSyllabus(appData, saveFn, toastFn) {
  data = appData;
  save = saveFn;
  showToast = toastFn;

  const zone = document.getElementById('uploadZone');
  const input = document.getElementById('syllabusUpload');

  zone.addEventListener('click', () => input.click());
  input.addEventListener('change', () => handleFiles(input.files));

  zone.addEventListener('dragover', e => {
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));

  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
  });

  render();
}

async function handleFiles(fileList) {
  const files = Array.from(fileList);

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      showToast(`${file.name} is too large (max 5MB)`, 'info');
      continue;
    }

    try {
      const content = await readFile(file);
      data.syllabus.unshift({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type || guessType(file.name),
        size: file.size,
        content,
        uploaded: new Date().toISOString(),
      });
    } catch {
      showToast(`Failed to upload ${file.name}`, 'info');
    }
  }

  save();
  render();
  showToast(`${files.length} file(s) uploaded`, 'success');
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;

    if (file.type.startsWith('text/') || file.name.endsWith('.txt')) {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file);
    }
  });
}

function guessType(name) {
  const ext = name.split('.').pop().toLowerCase();
  const map = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
  };
  return map[ext] || 'application/octet-stream';
}

function getFileIcon(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'PDF';
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) return 'IMG';
  if (['doc', 'docx'].includes(ext)) return 'DOC';
  return 'FILE';
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function renderSyllabus() {
  const grid = document.getElementById('syllabusGrid');

  if (data.syllabus.length === 0) {
    grid.innerHTML = '';
    return;
  }

  grid.innerHTML = data.syllabus.map(item => `
    <div class="syllabus-card" data-id="${item.id}">
      <div class="syllabus-icon">${getFileIcon(item.name)}</div>
      <div class="syllabus-name">${escapeHtml(item.name)}</div>
      <div class="syllabus-meta">${formatSize(item.size)} · ${formatDate(item.uploaded)}</div>
      <div class="syllabus-actions">
        <button class="btn btn-primary view-syllabus" style="padding:0.35rem 0.75rem;font-size:0.8rem">View</button>
        <button class="btn btn-ghost download-syllabus" style="padding:0.35rem 0.75rem;font-size:0.8rem">Download</button>
        <button class="btn btn-danger delete-syllabus">Delete</button>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.view-syllabus').forEach(btn => {
    btn.addEventListener('click', () => viewSyllabus(btn.closest('.syllabus-card').dataset.id));
  });

  grid.querySelectorAll('.download-syllabus').forEach(btn => {
    btn.addEventListener('click', () => downloadSyllabus(btn.closest('.syllabus-card').dataset.id));
  });

  grid.querySelectorAll('.delete-syllabus').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.syllabus-card').dataset.id;
      data.syllabus = data.syllabus.filter(s => s.id !== id);
      save();
      render();
      showToast('Syllabus removed', 'info');
    });
  });
}

function viewSyllabus(id) {
  const item = data.syllabus.find(s => s.id === id);
  if (!item) return;

  const modal = document.getElementById('syllabusViewModal');
  document.getElementById('syllabusViewTitle').textContent = item.name;
  const container = document.getElementById('syllabusViewContent');

  if (item.type === 'application/pdf') {
    container.innerHTML = `<iframe src="${item.content}" title="${escapeHtml(item.name)}"></iframe>`;
  } else if (item.type.startsWith('image/')) {
    container.innerHTML = `<img src="${item.content}" alt="${escapeHtml(item.name)}">`;
  } else if (item.type.startsWith('text/') || typeof item.content === 'string' && !item.content.startsWith('data:')) {
    container.innerHTML = `<pre>${escapeHtml(item.content)}</pre>`;
  } else {
    container.innerHTML = `<p class="empty-state">Preview not available for this file type. Use Download to open it.</p>`;
  }

  modal.showModal();
}

function downloadSyllabus(id) {
  const item = data.syllabus.find(s => s.id === id);
  if (!item) return;

  const a = document.createElement('a');
  a.href = item.content.startsWith('data:') ? item.content : `data:text/plain;charset=utf-8,${encodeURIComponent(item.content)}`;
  a.download = item.name;
  a.click();
}

function render() {
  renderSyllabus();
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
