// daily.js: works out today's puzzle number from the date.
// Everyone who plays on the same day gets the same puzzle, with no server needed.

// Puzzle #1 was on 1 November 2026. (Months start at 0 in JavaScript, so 10 = November.)
const CF_START_DATE = new Date(2026, 10, 1);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Returns the puzzle number for a date (today by default).
function getPuzzleNumber(date = new Date()) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // Math.round copes with clocks going forward/back an hour
  const days = Math.round((day - CF_START_DATE) / MS_PER_DAY);
  return Math.max(1, days + 1);
}

// Picks today's item from a list, looping back to the start when the list runs out.
function pickForPuzzle(list, puzzleNumber) {
  return list[(puzzleNumber - 1) % list.length];
}

// "Wed 25 Nov"
function formatShortDate(date = new Date()) {
  return date.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short' });
}

// "Wednesday 25 November"
function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Milliseconds until midnight, when the next puzzles unlock
function msUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight - now;
}

// 3725000 ms -> "01:02:05"
function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

// Keeps every element with the data-countdown attribute ticking
function startCountdowns() {
  const tick = () => {
    const text = formatCountdown(msUntilMidnight());
    document.querySelectorAll('[data-countdown]').forEach((el) => { el.textContent = text; });
  };
  tick();
  setInterval(tick, 1000);
}
