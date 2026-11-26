// home.js: fills in the live parts of the home page.
// Today's puzzle number, each game's status, your Focal stats and the leaderboard.

(async function () {
  const puzzle = getPuzzleNumber();

  document.getElementById('today-info').textContent = `Puzzle #${puzzle} · ${formatLongDate()}`;
  startCountdowns();

  // ---------- Game status badges and buttons ----------
  const LABELS = { focal: 'Focal', contae: 'Contae', ceangail: 'Ceangail' };
  GAMES.forEach((game) => {
    const badge = document.querySelector(`[data-status="${game}"]`);
    const button = document.querySelector(`[data-play="${game}"]`);
    const today = getDayState(game, puzzle);
    if (!badge || !button) return;

    if (today && today.done) {
      if (game === 'ceangail') {
        badge.textContent = today.won ? 'SOLVED' : 'OUT OF TRIES';
      } else {
        badge.textContent = today.won ? `SOLVED IN ${today.guesses.length}` : 'NOT TODAY';
      }
      button.textContent = 'See results';
    } else if (today && (today.guesses || today.attempts || []).length) {
      badge.textContent = 'IN PROGRESS';
      button.textContent = `Keep playing ${LABELS[game]}`;
    }
  });

  // ---------- Focal stats ----------
  const stats = getStats('focal');
  document.getElementById('stat-played').textContent = stats.played;
  document.getElementById('stat-win').textContent = getWinPercent(stats);
  document.getElementById('stat-streak').textContent = getCurrentStreak('focal', puzzle);
  document.getElementById('stat-best').textContent = stats.bestStreak;

  // Guess distribution bars (1 to 6 guesses)
  const distEl = document.getElementById('distribution');
  const counts = [1, 2, 3, 4, 5, 6].map((n) => stats.distribution[n] || 0);
  const biggest = Math.max(1, ...counts);
  const todayFocal = getDayState('focal', puzzle);
  const todayScore = todayFocal && todayFocal.won ? todayFocal.guesses.length : null;

  counts.forEach((count, i) => {
    const row = document.createElement('div');
    row.className = 'dist-row';
    const label = document.createElement('span');
    label.textContent = i + 1;
    const bar = document.createElement('span');
    bar.className = 'dist-bar' + (todayScore === i + 1 ? ' dist-bar--today' : '');
    bar.style.width = `${Math.max(8, (count / biggest) * 100)}%`;
    bar.textContent = count;
    row.append(label, bar);
    distEl.appendChild(row);
  });

  // ---------- Leaderboard ----------
  const listEl = document.getElementById('leaderboard');
  let players = [];
  try {
    players = await loadJSON('data/leaderboard.json');
  } catch (error) {
    listEl.textContent = 'Leaderboard unavailable.';
    return;
  }

  // Add the real player if they've solved today's Focal
  if (todayScore) {
    const user = readStore('cf-user', null);
    players.push({ name: user ? `You (${user.username})` : 'You', focal: todayScore, me: true });
  }

  players
    .sort((a, b) => a.focal - b.focal || (b.me ? 1 : 0) - (a.me ? 1 : 0))
    .slice(0, 5)
    .forEach((player, i) => {
      const li = document.createElement('li');
      li.className = 'board-row' + (player.me ? ' board-row--me' : '');
      const rank = document.createElement('span');
      rank.className = 'board-rank';
      rank.textContent = i + 1;
      const name = document.createElement('span');
      name.className = 'board-name';
      name.textContent = player.name;
      const score = document.createElement('span');
      score.className = 'board-score';
      score.textContent = `${player.focal} ${player.focal === 1 ? 'guess' : 'guesses'}`;
      li.append(rank, name, score);
      listEl.appendChild(li);
    });
})();
