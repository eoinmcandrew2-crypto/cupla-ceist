const LB_GAMES = {
  focal: { label: 'Focal', page: 'focal.html', unit: 'guess', units: 'guesses', measure: 'Ranked by fewest guesses' },
  contae: { label: 'Contae', page: 'contae.html', unit: 'guess', units: 'guesses', measure: 'Ranked by fewest guesses' },
  ceangail: { label: 'Ceangail', page: 'ceangail.html', unit: 'mistake', units: 'mistakes', measure: 'Ranked by fewest mistakes' }
};

const lbState = {
  game: 'focal',
  players: [],
  puzzle: 1,
  query: ''
};

document.addEventListener('DOMContentLoaded', async () => {
  lbState.puzzle = getPuzzleNumber();
  document.getElementById('lb-date').textContent = `Puzzle #${lbState.puzzle} · ${formatLongDate()}`;
  startCountdowns();
  setUpTabs();
  setUpSearch();

  const startGame = location.hash.slice(1);
  if (LB_GAMES[startGame]) lbState.game = startGame;

  try {
    lbState.players = await loadJSON('data/leaderboard.json');
  } catch (error) {
    showLoadError(document.getElementById('lb-panel'));
    lbState.players = [];
  }

  selectTab(lbState.game, false);

  window.addEventListener('hashchange', () => {
    const game = location.hash.slice(1);
    if (LB_GAMES[game] && game !== lbState.game) selectTab(game, false);
  });
});

function getMyScore(game) {
  const state = getDayState(game, lbState.puzzle);
  if (!state) return { status: 'unplayed' };
  if (!state.done) return { status: 'playing' };
  if (!state.won) return { status: 'lost' };
  const score = game === 'ceangail' ? state.mistakes : state.guesses.length;
  return { status: 'won', score };
}

function getMyName() {
  const user = readStore('cf-user', null);
  return user && user.username ? user.username : 'You';
}

function buildRanking(game) {
  const rows = lbState.players
    .filter((player) => typeof player[game] === 'number')
    .map((player) => ({ name: player.name, score: player[game], me: false }));

  const mine = getMyScore(game);
  if (mine.status === 'won') {
    rows.push({ name: getMyName(), score: mine.score, me: true });
  }

  rows.sort((a, b) => a.score - b.score || Number(b.me) - Number(a.me) || a.name.localeCompare(b.name));

  rows.forEach((row, index) => {
    const previous = rows[index - 1];
    row.rank = previous && previous.score === row.score ? previous.rank : index + 1;
  });

  return rows;
}

function formatScore(game, score) {
  const info = LB_GAMES[game];
  return `${score} ${score === 1 ? info.unit : info.units}`;
}

function renderBoard() {
  const game = lbState.game;
  const list = document.getElementById('lb-list');
  const empty = document.getElementById('lb-empty');
  const ranking = buildRanking(game);
  const query = lbState.query.trim().toLowerCase();
  const shown = query ? ranking.filter((row) => row.name.toLowerCase().includes(query)) : ranking;

  document.getElementById('lb-measure').textContent = LB_GAMES[game].measure;
  list.replaceChildren();

  shown.forEach((row) => {
    const item = document.createElement('li');
    item.className = 'lb-row' + (row.me ? ' lb-row--me' : '');

    const rank = document.createElement('span');
    rank.className = 'lb-rank' + (row.rank <= 3 ? ` lb-rank--${row.rank}` : '');
    rank.textContent = row.rank;
    rank.setAttribute('aria-label', `Place ${row.rank}`);

    const name = document.createElement('span');
    name.className = 'lb-name';
    name.textContent = row.name;
    if (row.me && row.name !== 'You') {
      const tag = document.createElement('span');
      tag.className = 'lb-tag';
      tag.textContent = 'You';
      name.append(' ', tag);
    }

    const score = document.createElement('span');
    score.className = 'lb-score';
    score.textContent = formatScore(game, row.score);

    item.append(rank, name, score);
    list.appendChild(item);
  });

  empty.hidden = shown.length > 0;
  empty.textContent = ranking.length === 0 ? 'No results yet today.' : 'No players match that name.';
  renderYou(ranking);
}

function renderYou(ranking) {
  const game = lbState.game;
  const info = LB_GAMES[game];
  const mine = getMyScore(game);
  const card = document.getElementById('lb-you');
  const title = document.getElementById('lb-you-title');
  const text = document.getElementById('lb-you-text');
  const link = document.getElementById('lb-you-link');

  card.className = `card lb-you lb-you--${game}`;
  link.className = `btn btn--${game}`;
  link.href = info.page;
  link.hidden = false;

  if (mine.status === 'won') {
    const me = ranking.find((row) => row.me);
    title.textContent = `You're ${ordinal(me.rank)} of ${ranking.length}`;
    text.textContent = `You solved today's ${info.label} with ${formatScore(game, mine.score)}. Nice one!`;
    link.hidden = true;
  } else if (mine.status === 'lost') {
    title.textContent = 'Not today';
    text.textContent = `You didn't solve today's ${info.label}, so you're not on the board. A new puzzle unlocks at midnight.`;
    link.hidden = true;
  } else if (mine.status === 'playing') {
    title.textContent = 'Nearly there';
    text.textContent = `You've started today's ${info.label}. Finish it to see where you rank.`;
    link.textContent = `Keep playing ${info.label}`;
  } else {
    title.textContent = 'Not played yet';
    text.textContent = `Play today's ${info.label} to get your name on the board.`;
    link.textContent = `Play ${info.label}`;
  }
}

function ordinal(number) {
  const lastTwo = number % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${number}th`;
  const endings = { 1: 'st', 2: 'nd', 3: 'rd' };
  return `${number}${endings[number % 10] || 'th'}`;
}

function setUpTabs() {
  const tabs = Array.from(document.querySelectorAll('.lb-tab'));

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab.dataset.game, true));

    tab.addEventListener('keydown', (event) => {
      let next = null;
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      selectTab(next.dataset.game, true);
      next.focus();
    });
  });
}

function selectTab(game, updateHash) {
  lbState.game = game;

  document.querySelectorAll('.lb-tab').forEach((tab) => {
    const active = tab.dataset.game === game;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });

  const panel = document.getElementById('lb-panel');
  panel.setAttribute('aria-labelledby', `tab-${game}`);
  panel.dataset.game = game;

  if (updateHash) history.replaceState(null, '', `#${game}`);
  renderBoard();
}

function setUpSearch() {
  const input = document.getElementById('lb-search');
  input.addEventListener('input', () => {
    lbState.query = input.value;
    renderBoard();
  });
}
