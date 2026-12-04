const GAMES = ['focal', 'contae', 'ceangail'];

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
  }
}

function emptyStats() {
  return {
    played: 0,
    wins: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastPlayed: null,
    lastWon: null,
    distribution: {}
  };
}

function getStats(game) {
  return { ...emptyStats(), ...readStore(`cf-stats-${game}`, {}) };
}

function recordResult(game, puzzleNumber, won, score) {
  const stats = getStats(game);
  if (stats.lastPlayed === puzzleNumber) return stats;

  stats.played += 1;
  stats.lastPlayed = puzzleNumber;

  if (won) {
    stats.wins += 1;
    stats.currentStreak = stats.lastWon === puzzleNumber - 1 ? stats.currentStreak + 1 : 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak);
    stats.lastWon = puzzleNumber;
    stats.distribution[score] = (stats.distribution[score] || 0) + 1;
  } else {
    stats.currentStreak = 0;
  }

  writeStore(`cf-stats-${game}`, stats);
  return stats;
}

function getCurrentStreak(game, todayPuzzle = getPuzzleNumber()) {
  const stats = getStats(game);
  if (stats.lastWon === todayPuzzle || stats.lastWon === todayPuzzle - 1) return stats.currentStreak;
  return 0;
}

function getWinPercent(stats) {
  return stats.played === 0 ? 0 : Math.round((stats.wins / stats.played) * 100);
}

function getDayState(game, puzzleNumber) {
  const state = readStore(`cf-day-${game}`, null);
  return state && state.puzzle === puzzleNumber ? state : null;
}

function saveDayState(game, state) {
  writeStore(`cf-day-${game}`, state);
}
