// ceangail.js: Ceangail, find the four hidden groups of four.
// Select four words and submit. Four mistakes and the game is over.

(async function () {
  const GAME = 'ceangail';
  const MAX_MISTAKES = 4;
  const GROUP_EMOJI = ['🟧', '🟩', '🟦', '🟪']; // matches the group colours
  const PRAISE = ['Class!', 'Sound!', 'Nice one!', 'Deadly! All four!'];

  const main = document.querySelector('.game-main');
  const solvedEl = document.getElementById('solved-groups');
  const gridEl = document.getElementById('word-grid');
  const livesEl = document.getElementById('lives');
  const controlsEl = document.getElementById('controls');
  const submitBtn = document.getElementById('submit-btn');
  const resultEl = document.getElementById('result');

  let puzzles;
  try {
    puzzles = await loadJSON('data/connections.json');
  } catch (error) {
    showLoadError(main);
    return;
  }

  const puzzle = getPuzzleNumber();
  const groups = pickForPuzzle(puzzles, puzzle).groups;
  const allWords = groups.flatMap((g) => g.words);

  document.getElementById('puzzle-info').textContent = `#${puzzle} · ${formatShortDate()}`;

  // Fisher–Yates shuffle
  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const state = getDayState(GAME, puzzle) || {
    puzzle,
    order: shuffle(allWords),
    solved: [],     // indexes of solved groups, in the order found
    attempts: [],   // every submitted guess (used for sharing and "already guessed")
    mistakes: 0,
    done: false,
    won: false
  };
  let selected = [];

  // Which group (0–3) a word belongs to
  const groupOf = (word) => groups.findIndex((g) => g.words.includes(word));

  // ---------- Rendering ----------
  function renderSolved(indexes) {
    solvedEl.innerHTML = '';
    indexes.forEach((i) => {
      const box = document.createElement('div');
      box.className = `solved-group solved-group--${i}`;
      const title = document.createElement('h3');
      title.textContent = groups[i].title;
      const words = document.createElement('p');
      words.textContent = groups[i].words.join(', ');
      box.append(title, words);
      solvedEl.appendChild(box);
    });
  }

  function renderGrid() {
    gridEl.innerHTML = '';
    const solvedWords = state.solved.flatMap((i) => groups[i].words);
    state.order
      .filter((word) => !solvedWords.includes(word))
      .forEach((word) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'word-btn';
        button.textContent = word;
        button.setAttribute('aria-pressed', String(selected.includes(word)));
        button.addEventListener('click', () => toggleWord(word, button));
        gridEl.appendChild(button);
      });
    gridEl.hidden = state.done;
  }

  function renderLives() {
    livesEl.querySelectorAll('.life').forEach((dot, i) => {
      dot.classList.toggle('life--lost', i >= MAX_MISTAKES - state.mistakes);
    });
  }

  function updateSubmit() {
    submitBtn.disabled = selected.length !== 4;
  }

  function render() {
    // When the game is over, show every group (including ones not found)
    const shown = state.done
      ? [...state.solved, ...groups.map((_, i) => i).filter((i) => !state.solved.includes(i))]
      : state.solved;
    renderSolved(shown);
    renderGrid();
    renderLives();
    updateSubmit();
    controlsEl.hidden = state.done;
    livesEl.hidden = state.done;
  }

  // ---------- Selecting words ----------
  function toggleWord(word, button) {
    if (state.done) return;
    if (selected.includes(word)) {
      selected = selected.filter((w) => w !== word);
    } else if (selected.length < 4) {
      selected.push(word);
    } else {
      return showToast('Only four at a time');
    }
    button.setAttribute('aria-pressed', String(selected.includes(word)));
    updateSubmit();
  }

  document.getElementById('shuffle-btn').addEventListener('click', () => {
    state.order = shuffle(state.order);
    saveDayState(GAME, state);
    renderGrid();
  });

  document.getElementById('deselect-btn').addEventListener('click', () => {
    selected = [];
    renderGrid();
    updateSubmit();
  });

  // ---------- Submitting a guess ----------
  submitBtn.addEventListener('click', () => {
    if (selected.length !== 4 || state.done) return;

    const key = [...selected].sort().join('|');
    if (state.attempts.some((a) => [...a].sort().join('|') === key)) {
      return showToast('Already guessed');
    }
    state.attempts.push([...selected]);

    // Count how many of the selected words share each group
    const counts = [0, 0, 0, 0];
    selected.forEach((word) => { counts[groupOf(word)] += 1; });
    const hit = counts.indexOf(4);

    if (hit !== -1) {
      state.solved.push(hit);
      selected = [];
      showToast(PRAISE[state.solved.length - 1]);
      if (state.solved.length === groups.length) endGame(true);
    } else {
      state.mistakes += 1;
      shake(gridEl);
      showToast(counts.includes(3) ? 'One away…' : 'Not quite');
      if (state.mistakes === MAX_MISTAKES) endGame(false);
    }

    saveDayState(GAME, state);
    render();
  });

  // ---------- Game over ----------
  function endGame(won) {
    state.done = true;
    state.won = won;
    selected = [];
    recordResult(GAME, puzzle, won, state.mistakes);
    updateStreakBadge();
    if (!won) showToast('Better luck tomorrow', 2200);
    setTimeout(showResult, 700);
  }

  function showResult() {
    resultEl.querySelector('h2').textContent = state.won
      ? `Maith thú! Solved with ${state.mistakes} ${state.mistakes === 1 ? 'mistake' : 'mistakes'}`
      : 'Better luck tomorrow!';
    resultEl.hidden = false;
  }

  document.getElementById('share-btn').addEventListener('click', () => {
    const lines = state.attempts.map((attempt) => attempt.map((w) => GROUP_EMOJI[groupOf(w)]).join(''));
    copyText(`Cúpla Ceist: Ceangail #${puzzle}\n${lines.join('\n')}`, 'Copied to clipboard');
  });

  // ---------- Start ----------
  render();
  if (state.done) showResult();
  startCountdowns();
})();
