const AR_PAGE_SIZE = 7;
const AR_FILTERS = ['all', 'focal', 'contae', 'ceangail'];

const arState = {
  today: 1,
  words: [],
  counties: [],
  connections: [],
  filter: 'all',
  order: 'newest',
  shown: AR_PAGE_SIZE,
  revealAll: false
};

document.addEventListener('DOMContentLoaded', async () => {
  arState.today = getPuzzleNumber();
  document.getElementById('ar-today-date').textContent = `Puzzle #${arState.today} · ${formatLongDate()}`;
  startCountdowns();

  const startFilter = location.hash.slice(1);
  if (AR_FILTERS.includes(startFilter)) arState.filter = startFilter;

  setUpFilters();
  setUpSort();
  setUpRevealAll();
  setUpMore();

  try {
    const [words, counties, connections] = await Promise.all([
      loadJSON('data/words.json'),
      loadJSON('data/counties.json'),
      loadJSON('data/connections.json')
    ]);
    arState.words = words.answers;
    arState.counties = counties;
    arState.connections = connections;
  } catch (error) {
    showLoadError(document.querySelector('.ar-wrap'));
    return;
  }

  const last = arState.today - 1;
  document.getElementById('ar-range').textContent = last > 0 ? `Puzzles #1 to #${last}` : 'Past puzzles';
  applyFilter(arState.filter, false);
  renderList();
});

function getPastPuzzles() {
  const numbers = [];
  for (let n = arState.today - 1; n >= 1; n -= 1) numbers.push(n);
  return arState.order === 'oldest' ? numbers.reverse() : numbers;
}

function getPuzzleDate(puzzle) {
  return new Date(CF_START_DATE.getFullYear(), CF_START_DATE.getMonth(), CF_START_DATE.getDate() + puzzle - 1);
}

function getAnswers(puzzle) {
  const counties = arState.counties;
  return {
    focal: pickForPuzzle(arState.words, puzzle),
    contae: counties[((puzzle - 1) * 13) % counties.length],
    ceangail: pickForPuzzle(arState.connections, puzzle).groups
  };
}

function renderList() {
  const list = document.getElementById('ar-list');
  const puzzles = getPastPuzzles();
  const visible = puzzles.slice(0, arState.shown);

  list.replaceChildren(...visible.map(buildDay));

  document.getElementById('ar-empty').hidden = puzzles.length > 0;
  updateCount(puzzles.length);
}

function updateCount(total) {
  const visible = Math.min(arState.shown, total);
  document.getElementById('ar-more').hidden = visible >= total;
  document.getElementById('ar-count').textContent = total > 0 ? `Showing ${visible} of ${total} past days` : '';
}

function buildDay(puzzle) {
  const answers = getAnswers(puzzle);

  const item = document.createElement('li');
  item.className = 'card ar-day';

  const head = document.createElement('div');
  head.className = 'ar-day-head';
  const title = document.createElement('h2');
  title.textContent = `#${puzzle}`;
  const date = document.createElement('p');
  date.className = 'ar-day-date';
  date.textContent = formatShortDate(getPuzzleDate(puzzle));
  head.append(title, date);

  const games = document.createElement('div');
  games.className = 'ar-games';
  games.append(
    buildGame('focal', 'Focal', buildFocalAnswer(answers.focal)),
    buildGame('contae', 'Contae', buildContaeAnswer(answers.contae)),
    buildGame('ceangail', 'Ceangail', buildCeangailAnswer(answers.ceangail))
  );

  item.append(head, games);
  return item;
}

function buildGame(game, label, answer) {
  const section = document.createElement('section');
  section.className = `ar-game ar-game--${game}`;

  const badge = document.createElement('h3');
  badge.className = `badge badge--${game}`;
  badge.textContent = label;

  const details = document.createElement('details');
  details.open = arState.revealAll;

  const summary = document.createElement('summary');
  const show = document.createElement('span');
  show.className = 'ar-show';
  show.textContent = 'Reveal answer';
  const hide = document.createElement('span');
  hide.className = 'ar-hide';
  hide.textContent = 'Hide answer';
  summary.append(show, hide);

  details.append(summary, answer);
  section.append(badge, details);
  return section;
}

function buildFocalAnswer(entry) {
  const box = document.createElement('div');
  box.className = 'ar-answer';

  const tiles = document.createElement('div');
  tiles.className = 'ar-tiles';
  tiles.setAttribute('aria-label', entry.word);
  entry.word.split('').forEach((letter) => {
    const tile = document.createElement('span');
    tile.className = 'mini-tile mini-tile--correct';
    tile.setAttribute('aria-hidden', 'true');
    tile.textContent = letter;
    tiles.appendChild(tile);
  });

  const meaning = document.createElement('p');
  meaning.className = 'ar-meaning';
  meaning.textContent = entry.meaning;

  box.append(tiles, meaning);
  return box;
}

function buildContaeAnswer(county) {
  const box = document.createElement('div');
  box.className = 'ar-answer ar-answer--county';

  const img = document.createElement('img');
  img.className = 'ar-county-img';
  img.src = county.outline;
  img.alt = `Outline of County ${county.name}`;
  img.loading = 'lazy';
  img.width = 72;
  img.height = 80;

  const text = document.createElement('div');
  const name = document.createElement('p');
  name.className = 'ar-county-name';
  name.textContent = county.name;
  const irish = document.createElement('p');
  irish.className = 'ar-county-irish';
  irish.textContent = `${county.irish} · ${county.province}`;
  text.append(name, irish);

  box.append(img, text);
  return box;
}

function buildCeangailAnswer(groups) {
  const box = document.createElement('ul');
  box.className = 'ar-answer ar-groups';

  groups.forEach((group, index) => {
    const row = document.createElement('li');
    row.className = `ar-group ar-group--${index}`;
    const title = document.createElement('strong');
    title.textContent = group.title;
    const words = document.createElement('span');
    words.textContent = group.words.join(', ');
    row.append(title, words);
    box.appendChild(row);
  });

  return box;
}

function setUpFilters() {
  document.querySelectorAll('.ar-filter').forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.filter, true));
  });

  window.addEventListener('hashchange', () => {
    const filter = location.hash.slice(1);
    if (AR_FILTERS.includes(filter) && filter !== arState.filter) applyFilter(filter, false);
  });
}

function applyFilter(filter, updateHash) {
  arState.filter = filter;
  document.querySelectorAll('.ar-filter').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  });
  document.getElementById('ar-list').dataset.filter = filter;
  if (updateHash) history.replaceState(null, '', filter === 'all' ? location.pathname : `#${filter}`);
}

function setUpSort() {
  const select = document.getElementById('ar-sort');
  select.addEventListener('change', () => {
    arState.order = select.value;
    arState.shown = AR_PAGE_SIZE;
    renderList();
  });
}

function setUpRevealAll() {
  const button = document.getElementById('ar-reveal-all');
  button.addEventListener('click', () => {
    arState.revealAll = !arState.revealAll;
    button.setAttribute('aria-pressed', String(arState.revealAll));
    button.textContent = arState.revealAll ? 'Hide all' : 'Reveal all';
    document.querySelectorAll('#ar-list details').forEach((details) => {
      details.open = arState.revealAll;
    });
  });
}

function setUpMore() {
  document.getElementById('ar-more').addEventListener('click', () => {
    const list = document.getElementById('ar-list');
    const puzzles = getPastPuzzles();
    const start = arState.shown;
    arState.shown += AR_PAGE_SIZE;
    list.append(...puzzles.slice(start, arState.shown).map(buildDay));
    updateCount(puzzles.length);
  });
}
