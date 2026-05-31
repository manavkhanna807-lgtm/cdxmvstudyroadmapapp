let audioCtx = null;
let alarmIntervalId = null;
let alarmOscillators = [];

const SOUNDS = {
  classic: { freq: 880, pattern: [200, 200, 200, 600] },
  bell: { freq: 660, pattern: [300, 100, 300, 100, 300, 800] },
  chime: { freq: 523, pattern: [150, 150, 150, 150, 400, 600] },
};

function getAudioContext() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function beep(freq, duration, volume = 0.3) {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = freq;
  osc.type = 'sine';
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration / 1000);
  alarmOscillators.push(osc);
  osc.onended = () => {
    alarmOscillators = alarmOscillators.filter(o => o !== osc);
  };
}

function playPattern(soundKey) {
  const sound = SOUNDS[soundKey] || SOUNDS.classic;
  let delay = 0;
  sound.pattern.forEach((dur, i) => {
    if (i % 2 === 0) {
      setTimeout(() => beep(sound.freq + (i * 40), dur), delay);
    }
    delay += dur;
  });
}

export function startAlarmSound(soundKey = 'classic') {
  stopAlarmSound();
  playPattern(soundKey);
  alarmIntervalId = setInterval(() => playPattern(soundKey), 2800);
}

export function stopAlarmSound() {
  if (alarmIntervalId) {
    clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }
  alarmOscillators.forEach(osc => {
    try { osc.stop(); } catch { /* already stopped */ }
  });
  alarmOscillators = [];
}

export function showAlarmOverlay(title, message, onDismiss) {
  let overlay = document.getElementById('alarmOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'alarmOverlay';
    overlay.className = 'alarm-overlay';
    overlay.innerHTML = `
      <div class="alarm-popup">
        <div class="alarm-pulse"></div>
        <h2 id="alarmOverlayTitle">Alarm</h2>
        <p id="alarmOverlayMessage"></p>
        <button class="btn btn-lg btn-primary" id="alarmDismissBtn">Dismiss Alarm</button>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  document.getElementById('alarmOverlayTitle').textContent = title;
  document.getElementById('alarmOverlayMessage').textContent = message;
  overlay.classList.add('active');

  const dismiss = () => {
    stopAlarmSound();
    overlay.classList.remove('active');
    document.getElementById('alarmDismissBtn').removeEventListener('click', dismiss);
    onDismiss?.();
  };

  document.getElementById('alarmDismissBtn').addEventListener('click', dismiss);
}

export function triggerTimerAlarm(mode, settings) {
  if (!settings.alarmEnabled) return;

  const isStudy = mode === 'study';
  const title = isStudy ? 'Study Session Complete!' : 'Break Time Over!';
  const message = isStudy
    ? 'Great work! Time to take a break.'
    : 'Break finished. Ready to get back to studying?';

  startAlarmSound(settings.alarmSound);
  showAlarmOverlay(title, message);

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Cdxmv Study RM — Alarm', { body: message });
  }
}

export function testAlarm(settings) {
  startAlarmSound(settings.alarmSound);
  showAlarmOverlay('Test Alarm', 'If you can hear this, your alarm is working!');
}
