const TITLE = 'Cdxmv Study RM';

function createParticles(container, count = 18) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'float-particle';
    const size = 4 + Math.random() * 12;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.left = `${Math.random() * 100}%`;
    p.style.animationDuration = `${8 + Math.random() * 12}s`;
    p.style.animationDelay = `${Math.random() * 8}s`;
    container.appendChild(p);
  }
}

function buildTitle(container) {
  container.innerHTML = '';
  [...TITLE].forEach((char, i) => {
    const span = document.createElement('span');
    span.className = char === ' ' ? 'intro-letter space' : 'intro-letter';
    span.textContent = char === ' ' ? '\u00A0' : char;
    span.style.animationDelay = `${0.6 + i * 0.06}s`;
    container.appendChild(span);
  });
}

export function runIntro(data, save, onComplete) {
  const screen = document.getElementById('introScreen');
  const app = document.getElementById('mainApp');
  const titleEl = document.getElementById('introTitle');
  const form = document.getElementById('introForm');
  const greeting = document.getElementById('introGreeting');
  const nameInput = document.getElementById('introNameInput');
  const startBtn = document.getElementById('introStartBtn');
  const particles = document.getElementById('introParticles');

  createParticles(particles);
  buildTitle(titleEl);

  if (data.userName) {
    greeting.textContent = `Welcome back, ${data.userName.split(' ')[0]}!`;
    nameInput.value = data.userName;
    nameInput.placeholder = 'Update your name (optional)';
  }

  setTimeout(() => form.classList.add('visible'), 2200);

  function finish(name) {
    data.userName = name.trim();
    save();

    screen.classList.add('leaving');
    app.classList.remove('app-hidden');
    app.classList.add('app-entering');

    setTimeout(() => {
      screen.remove();
      onComplete(data.userName);
    }, 850);
  }

  startBtn.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.focus();
      nameInput.style.borderColor = 'var(--danger)';
      setTimeout(() => { nameInput.style.borderColor = ''; }, 1500);
      return;
    }
    finish(name);
  });

  nameInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') startBtn.click();
  });
}

export function getUserName(data) {
  return data.userName || '';
}

export function updateUserDisplay(name) {
  const dashGreeting = document.getElementById('dashGreeting');
  const sidebarUser = document.getElementById('sidebarUserName');
  const first = name.split(' ')[0];

  if (dashGreeting) dashGreeting.textContent = `Hello, ${first}! Ready to study today?`;
  if (sidebarUser) sidebarUser.innerHTML = `<span>Studying as</span><strong>${escapeHtml(name)}</strong>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
