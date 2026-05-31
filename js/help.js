const FEATURES = [
  {
    icon: '◉',
    title: 'Dashboard',
    desc: 'See your daily study stats, active timer, schedule preview, recent notes, and open queries at a glance.',
    how: 'Open the app and land on Dashboard. Check study/break time, plans done, and pending queries.',
  },
  {
    icon: '▤',
    title: 'Day Schedule',
    desc: 'Plan your full day with study blocks and break times from morning to night.',
    how: 'Go to Day Schedule → + Add Block → set title, type (Study/Break), start/end time, and subject.',
  },
  {
    icon: '◷',
    title: 'Study Timer',
    desc: 'Pomodoro-style focus timer with study, break, and custom modes. Logs sessions automatically.',
    how: 'Pick a mode, choose a preset (25/45/50 min), click Start. Alarm rings when time is up.',
  },
  {
    icon: '⏰',
    title: 'Alarm',
    desc: 'Set daily study reminders and get sound alerts when timers finish.',
    how: 'Alarm section → + Add Alarm → set time and label. Enable sound in Study Timer settings.',
  },
  {
    icon: '☑',
    title: 'Daily Plans',
    desc: 'Create daily task lists with priorities and track completion progress.',
    how: 'Daily Plans → pick a date → + Add Task → check off when done. Progress bar updates automatically.',
  },
  {
    icon: '✎',
    title: 'Notes',
    desc: 'Write and organize study notes by subject. Search and filter anytime.',
    how: 'Notes → + New Note → add title, subject, and content. Use search bar to find notes quickly.',
  },
  {
    icon: '?',
    title: 'Queries & Doubts',
    desc: 'Track questions you need to solve and mark them solved with your answers.',
    how: 'Queries → + Add Query → describe your doubt. Click Mark Solved when you have the answer.',
  },
  {
    icon: '▣',
    title: 'Syllabus Portal',
    desc: 'Upload PDF, Word, images, or text files. View and download your course syllabi.',
    how: 'Syllabus → drag files onto upload zone or click to browse. View or download anytime.',
  },
];

const FAQ = [
  { q: 'Where is my data saved?', a: 'Everything is saved in your browser (localStorage). It stays on your device. Export regularly if you clear browser data.' },
  { q: 'How do I use the timer with my schedule?', a: 'In Study Timer, use "Quick Start from Schedule" to start a session matching any study block from your day plan.' },
  { q: 'How do I solve a query?', a: 'Add your doubt in Queries, work on it, then click Mark Solved and enter your answer.' },
  { q: 'Timer alarm not working?', a: 'Click "Test Alarm" in Study Timer. Allow browser notifications. Make sure "Sound alarm when timer ends" is checked.' },
];

export function renderHelp(userName) {
  const featuresEl = document.getElementById('helpFeatures');
  const faqEl = document.getElementById('helpFaq');
  const bioEl = document.getElementById('helpBio');

  if (bioEl) {
    const name = userName || 'Student';
    bioEl.innerHTML = `
      <div class="bio-hero card">
        <img src="assets/logo.png" alt="Logo" class="bio-logo">
        <div>
          <h3>Cdxmv Study RM</h3>
          <p class="bio-tagline">Plan · Focus · Achieve</p>
          <p>Welcome, <strong>${escapeHtml(name)}</strong>! Cdxmv Study RM is your all-in-one study preparation portal. Plan your day, focus with timers, take notes, track doubts, and upload syllabi — everything in one place.</p>
        </div>
      </div>
    `;
  }

  if (featuresEl) {
    featuresEl.innerHTML = FEATURES.map(f => `
      <article class="help-feature-card card">
        <div class="help-feature-icon">${f.icon}</div>
        <h4>${escapeHtml(f.title)}</h4>
        <p class="help-desc">${escapeHtml(f.desc)}</p>
        <div class="help-how">
          <strong>How to use</strong>
          <p>${escapeHtml(f.how)}</p>
        </div>
      </article>
    `).join('');
  }

  if (faqEl) {
    faqEl.innerHTML = FAQ.map(item => `
      <details class="faq-item card">
        <summary>${escapeHtml(item.q)}</summary>
        <p>${escapeHtml(item.a)}</p>
      </details>
    `).join('');
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export function initHelp() {
  document.querySelectorAll('.help-quick-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const section = btn.dataset.goto;
      document.querySelector(`[data-section="${section}"]`)?.click();
    });
  });
}
