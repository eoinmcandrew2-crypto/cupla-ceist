const CF_START_DATE = new Date(2026, 10, 1);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getPuzzleNumber(date = new Date()) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((day - CF_START_DATE) / MS_PER_DAY);
  return Math.max(1, days + 1);
}

function pickForPuzzle(list, puzzleNumber) {
  return list[(puzzleNumber - 1) % list.length];
}

function formatShortDate(date = new Date()) {
  return date.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });
}

function msUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight - now;
}

function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function startCountdowns() {
  const tick = () => {
    const text = formatCountdown(msUntilMidnight());
    document.querySelectorAll('[data-countdown]').forEach((el) => { el.textContent = text; });
  };
  tick();
  setInterval(tick, 1000);
}
