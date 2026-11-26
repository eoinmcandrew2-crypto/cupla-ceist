// contae.js: Contae, guess the county from its outline.
// Each wrong guess shows the distance and direction to the right county,
// plus how close you are as a percentage.

(async function () {
  const GAME = 'contae';
  const MAX_GUESSES = 6;
  const MAX_DISTANCE = 460; // km: roughly the furthest apart two county centres are
  const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  const DIRECTIONS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

  const main = document.querySelector('.game-main');
  const outlineEl = document.getElementById('county-outline');
  const form = document.getElementById('guess-form');
  const input = document.getElementById('county-input');
  const suggestionsEl = document.getElementById('suggestions');
  const guessesLeftEl = document.getElementById('guesses-left');
  const listEl = document.getElementById('guess-list');
  const resultEl = document.getElementById('result');

  let counties;
  try {
    counties = await loadJSON('data/counties.json');
  } catch (error) {
    showLoadError(main);
    return;
  }

  const puzzle = getPuzzleNumber();
  // Step through the counties 13 at a time so the order isn't alphabetical.
  // 13 and 32 share no factors, so every county comes up once every 32 days.
  const answer = counties[((puzzle - 1) * 13) % counties.length];
  const byName = Object.fromEntries(counties.map((c) => [c.name.toLowerCase(), c]));

  document.getElementById('puzzle-info').textContent = `#${puzzle} · ${formatShortDate()}`;
  outlineEl.src = answer.outline;

  const state = getDayState(GAME, puzzle) || { puzzle, guesses: [], done: false, won: false };

  // ---------- Geography maths ----------
  const toRadians = (deg) => (deg * Math.PI) / 180;

  // Haversine formula: distance in km between two points on the Earth
  function distanceKm(a, b) {
    const dLat = toRadians(b.lat - a.lat);
    const dLon = toRadians(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
    return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)));
  }

  // Compass direction from a to b, as one of eight arrows
  function directionIndex(a, b) {
    const y = Math.sin(toRadians(b.lon - a.lon)) * Math.cos(toRadians(b.lat));
    const x = Math.cos(toRadians(a.lat)) * Math.sin(toRadians(b.lat)) -
      Math.sin(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.cos(toRadians(b.lon - a.lon));
    const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    return Math.round(bearing / 45) % 8;
  }

  // ---------- Guess list ----------
  // Six empty rows to start with
  const rows = [];
  for (let i = 0; i < MAX_GUESSES; i++) {
    const li = document.createElement('li');
    li.className = 'guess-row';
    listEl.appendChild(li);
    rows.push(li);
  }

  function renderGuess(index, name) {
    const county = byName[name.toLowerCase()];
    const row = rows[index];
    row.className = 'guess-row guess-row--filled';
    row.innerHTML = '';

    const nameEl = document.createElement('span');
    nameEl.className = 'guess-name';
    nameEl.textContent = county.name;

    const distEl = document.createElement('span');
    distEl.className = 'guess-dist';

    const arrowEl = document.createElement('span');
    arrowEl.className = 'guess-arrow';

    const pctEl = document.createElement('span');
    pctEl.className = 'guess-pct';

    if (county === answer) {
      row.classList.add('guess-row--correct');
      distEl.textContent = '0 km';
      arrowEl.textContent = '✓';
      arrowEl.setAttribute('aria-label', 'Correct');
      pctEl.textContent = '100%';
    } else {
      const km = distanceKm(county, answer);
      const dir = directionIndex(county, answer);
      const pct = Math.max(0, Math.round(100 - (km / MAX_DISTANCE) * 100));
      if (pct >= 75) row.classList.add('guess-row--hot');
      else if (pct >= 50) row.classList.add('guess-row--warm');
      distEl.textContent = `${km} km`;
      arrowEl.textContent = ARROWS[dir];
      arrowEl.setAttribute('aria-label', `Go ${DIRECTIONS[dir]}`);
      pctEl.textContent = `${pct}%`;
    }

    row.append(nameEl, distEl, arrowEl, pctEl);
  }

  // ---------- Search suggestions ----------
  let activeIndex = -1;

  function matches(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const unused = counties.filter((c) => !state.guesses.includes(c.name));
    const starts = unused.filter((c) => c.name.toLowerCase().startsWith(q));
    const contains = unused.filter((c) => !starts.includes(c) && c.name.toLowerCase().includes(q));
    return [...starts, ...contains].slice(0, 5);
  }

  function showSuggestions() {
    const list = matches(input.value);
    suggestionsEl.innerHTML = '';
    activeIndex = list.length ? 0 : -1;
    list.forEach((county, i) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = county.name;
      if (i === activeIndex) button.classList.add('is-active');
      button.addEventListener('click', () => makeGuess(county.name));
      li.appendChild(button);
      suggestionsEl.appendChild(li);
    });
    suggestionsEl.hidden = list.length === 0;
  }

  function highlight(index) {
    const buttons = suggestionsEl.querySelectorAll('button');
    if (!buttons.length) return;
    activeIndex = (index + buttons.length) % buttons.length;
    buttons.forEach((b, i) => b.classList.toggle('is-active', i === activeIndex));
  }

  input.addEventListener('input', showSuggestions);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); highlight(activeIndex + 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); highlight(activeIndex - 1); }
    if (event.key === 'Escape') suggestionsEl.hidden = true;
  });

  // Enter or the Guess button: use the highlighted suggestion, or an exact match
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const active = suggestionsEl.querySelectorAll('button')[activeIndex];
    if (!suggestionsEl.hidden && active) return makeGuess(active.textContent);
    makeGuess(input.value);
  });

  // ---------- Making a guess ----------
  function makeGuess(rawName) {
    if (state.done) return;
    const county = byName[rawName.trim().toLowerCase()];

    if (!county) {
      shake(form);
      return showToast('Pick a county from the list');
    }
    if (state.guesses.includes(county.name)) {
      shake(form);
      return showToast('Already guessed');
    }

    state.guesses.push(county.name);
    renderGuess(state.guesses.length - 1, county.name);
    input.value = '';
    suggestionsEl.hidden = true;

    const won = county === answer;
    if (won || state.guesses.length === MAX_GUESSES) {
      state.done = true;
      state.won = won;
      recordResult(GAME, puzzle, won, state.guesses.length);
      updateStreakBadge();
      showToast(won ? 'Maith thú!' : `It was ${answer.name}`, 2200);
      setTimeout(showResult, 700);
    }
    saveDayState(GAME, state);
    updateFormState();
  }

  function updateFormState() {
    guessesLeftEl.textContent = MAX_GUESSES - state.guesses.length;
    form.hidden = state.done;
  }

  function showResult() {
    resultEl.querySelector('h2').textContent = state.won
      ? `Maith thú! Got it in ${state.guesses.length}`
      : 'Ah, so close!';
    resultEl.querySelector('[data-answer]').textContent = `County ${answer.name}`;
    resultEl.querySelector('[data-irish]').textContent = answer.irish;
    resultEl.querySelector('[data-province]').textContent = answer.province;
    resultEl.hidden = false;
  }

  document.getElementById('share-btn').addEventListener('click', () => {
    const lines = state.guesses.map((name) => {
      const county = byName[name.toLowerCase()];
      if (county === answer) return '🟩 ✓';
      const pct = Math.max(0, Math.round(100 - (distanceKm(county, answer) / MAX_DISTANCE) * 100));
      return `${pct >= 75 ? '🟧' : pct >= 50 ? '🟨' : '⬜'} ${ARROWS[directionIndex(county, answer)]}`;
    });
    const score = state.won ? state.guesses.length : 'X';
    copyText(`Cúpla Ceist: Contae #${puzzle} ${score}/${MAX_GUESSES}\n${lines.join('\n')}`, 'Copied to clipboard');
  });

  // Close suggestions when clicking elsewhere
  document.addEventListener('click', (event) => {
    if (!form.contains(event.target)) suggestionsEl.hidden = true;
  });

  // ---------- Restore a game in progress ----------
  state.guesses.forEach((name, i) => renderGuess(i, name));
  updateFormState();
  if (state.done) showResult();
  startCountdowns();
})();
