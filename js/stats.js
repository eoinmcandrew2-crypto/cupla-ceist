// stats.js: saves and reads game results in localStorage.
// Each game has two keys:
//   cf-stats-<game>  -> lifetime stats (played, wins, streaks, distribution)
//   cf-day-<game>    -> today's progress, so a refresh doesn't lose your game

const GAMES = ['focal', 'contae', 'ceangail'];

// localStorage can be blocked (e.g. some private browsing modes), so wrap it safely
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
    // Storage unavailable: the game still works, it just won't remember
  }
}

function emptyStats() {
  return {
    played: 0,
    wins: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastPlayed: null,   // puzzle number last finished
    lastWon: null,      // puzzle number last won
    distribution: {}    // e.g. { "3": 5 } = won in 3 guesses five times
  };
}

function getStats(game) {
  return { ...emptyStats(), ...readStore(`cf-stats-${game}`, {}) };
}

// Call once when a game finishes. score = guesses used (Focal/Contae) or mistakes (Ceangail).
function recordResult(game, puzzleNumber, won, score) {
  const stats = getStats(game);
  if (stats.lastPlayed === puzzleNumber) return stats; // already recorded today

  stats.played += 1;
  stats.lastPlayed = puzzleNumber;

  if (won) {
    stats.wins += 1;
    // The streak continues only if yesterday's puzzle was also won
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

// A streak is broken if the player skipped a day, even before they lose
function getCurrentStreak(game, todayPuzzle = getPuzzleNumber()) {
  const stats = getStats(game);
  if (stats.lastWon === todayPuzzle || stats.lastWon === todayPuzzle - 1) return stats.currentStreak;
  return 0;
}

function getWinPercent(stats) {
  return stats.played === 0 ? 0 : Math.round((stats.wins / stats.played) * 100);
}

// Today's saved progress for a game, or null if it's from another day
function getDayState(game, puzzleNumber) {
  const state = readStore(`cf-day-${game}`, null);
  return state && state.puzzle === puzzleNumber ? state : null;
}

function saveDayState(game, state) {
  writeStore(`cf-day-${game}`, state);
}
