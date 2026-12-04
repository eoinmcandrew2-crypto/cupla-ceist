const STAT_GAMES = {
  focal: { label: 'Focal', page: 'focal.html', scores: [1, 2, 3, 4, 5, 6], measure: 'Guesses to win' },
  contae: { label: 'Contae', page: 'contae.html', scores: [1, 2, 3, 4, 5, 6], measure: 'Guesses to win' },
  ceangail: { label: 'Ceangail', page: 'ceangail.html', scores: [0, 1, 2, 3], measure: 'Mistakes in a win' }
};

document.addEventListener('DOMContentLoaded', () => {
  renderStats();
  setUpReset();
});

function getTodayText(game, today) {
  if (!today) return 'Not played yet';
  if (!today.done) return 'In progress';
  if (!today.won) return 'Not solved';
  if (game === 'ceangail') return `Solved with ${today.mistakes} ${today.mistakes === 1 ? 'mistake' : 'mistakes'}`;
  return `Solved in ${today.guesses.length}`;
}

function getTodayScore(game, today) {
  if (!today || !today.done || !today.won) return null;
  return game === 'ceangail' ? today.mistakes : today.guesses.length;
}

function makeStat(value, label, hot) {
  const box = document.createElement('div');
  const number = document.createElement('div');
  number.className = 'stat-number' + (hot ? ' stat-number--hot' : '');
  number.textContent = value;
  const text = document.createElement('div');
  text.className = 'stat-label';
  text.textContent = label;
  box.append(number, text);
  return box;
}

function buildGameCard(game, puzzle) {
  const info = STAT_GAMES[game];
  const stats = getStats(game);
  const today = getDayState(game, puzzle);
  const todayScore = getTodayScore(game, today);

  const card = document.createElement('section');
  card.className = `card st-game st-game--${game}`;
  card.setAttribute('aria-labelledby', `st-title-${game}`);

  const head = document.createElement('div');
  head.className = 'st-game-head';
  const title = document.createElement('h2');
  title.id = `st-title-${game}`;
  title.textContent = info.label;
  const status = document.createElement('span');
  status.className = `badge badge--${game}`;
  status.textContent = getTodayText(game, today);
  head.append(title, status);

  const row = document.createElement('div');
  row.className = 'stat-row';
  row.append(
    makeStat(stats.played, 'Played'),
    makeStat(getWinPercent(stats), 'Win %'),
    makeStat(getCurrentStreak(game, puzzle), 'Streak', true),
    makeStat(stats.bestStreak, 'Best')
  );

  const distTitle = document.createElement('h3');
  distTitle.className = 'st-dist-title';
  distTitle.textContent = info.measure;

  const dist = document.createElement('div');
  dist.className = 'dist';
  dist.setAttribute('role', 'list');
  dist.setAttribute('aria-label', `${info.label}: ${info.measure.toLowerCase()}`);
  const counts = info.scores.map((score) => stats.distribution[score] || 0);
  const biggest = Math.max(1, ...counts);
  info.scores.forEach((score, index) => {
    const line = document.createElement('div');
    line.className = 'dist-row';
    line.setAttribute('role', 'listitem');
    const label = document.createElement('span');
    label.className = 'st-dist-label';
    label.textContent = score;
    const bar = document.createElement('span');
    bar.className = 'dist-bar' + (todayScore === score ? ' dist-bar--today' : '');
    bar.style.width = `${Math.max(8, (counts[index] / biggest) * 100)}%`;
    bar.textContent = counts[index];
    bar.setAttribute('aria-label', `${score}: ${counts[index]} ${counts[index] === 1 ? 'game' : 'games'}`);
    line.append(label, bar);
    dist.appendChild(line);
  });

  const link = document.createElement('a');
  link.className = `btn btn--${game}`;
  link.href = info.page;
  if (today && today.done) link.textContent = `See today's ${info.label}`;
  else if (today) link.textContent = `Keep playing ${info.label}`;
  else link.textContent = `Play ${info.label}`;

  card.append(head, row, distTitle, dist);
  if (stats.played === 0) {
    const empty = document.createElement('p');
    empty.className = 'st-empty';
    empty.textContent = `No ${info.label} games finished yet. Your results will appear here.`;
    card.append(empty);
  }
  card.append(link);
  return card;
}

function renderStats() {
  const puzzle = getPuzzleNumber();
  const all = GAMES.map((game) => getStats(game));
  const played = all.reduce((total, stats) => total + stats.played, 0);
  const wins = all.reduce((total, stats) => total + stats.wins, 0);
  const best = Math.max(...all.map((stats) => stats.bestStreak));
  const doneToday = GAMES.filter((game) => {
    const today = getDayState(game, puzzle);
    return today && today.done;
  }).length;

  document.getElementById('st-played').textContent = played;
  document.getElementById('st-wins').textContent = wins;
  document.getElementById('st-win').textContent = played === 0 ? 0 : Math.round((wins / played) * 100);
  document.getElementById('st-best').textContent = best;
  document.getElementById('st-today').textContent = `Today: ${doneToday} of 3 played`;

  document.getElementById('st-games').replaceChildren(...GAMES.map((game) => buildGameCard(game, puzzle)));
}

function setUpReset() {
  const resetBtn = document.getElementById('st-reset-btn');
  const confirmBox = document.getElementById('st-confirm');

  const closeConfirm = () => {
    confirmBox.hidden = true;
    resetBtn.hidden = false;
    resetBtn.setAttribute('aria-expanded', 'false');
  };

  resetBtn.addEventListener('click', () => {
    confirmBox.hidden = false;
    resetBtn.hidden = true;
    resetBtn.setAttribute('aria-expanded', 'true');
    document.getElementById('st-reset-no').focus();
  });

  document.getElementById('st-reset-no').addEventListener('click', () => {
    closeConfirm();
    resetBtn.focus();
  });

  document.getElementById('st-reset-yes').addEventListener('click', () => {
    try {
      GAMES.forEach((game) => localStorage.removeItem(`cf-stats-${game}`));
    } catch (error) {
      showToast('Could not reset your stats');
      return;
    }
    closeConfirm();
    renderStats();
    updateStreakBadge();
    showToast('Stats reset');
    resetBtn.focus();
  });
}
