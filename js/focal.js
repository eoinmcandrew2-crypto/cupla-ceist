// focal.js: Focal, the daily five-letter word game.
// Guess the word in six tries. Green = right letter, right place.
// Orange = right letter, wrong place. Grey = not in the word.

(async function () {
  const GAME = 'focal';
  const WORD_LENGTH = 5;
  const MAX_GUESSES = 6;
  const FLIP_DELAY = 250; // ms between each tile flipping
  const WIN_MESSAGES = ['Genius!', 'Deadly!', 'Class!', 'Sound!', 'Grand!', 'Phew!'];
  const EMOJI = { correct: '🟩', present: '🟧', absent: '⬜' };

  const main = document.querySelector('.game-main');
  const boardEl = document.getElementById('board');
  const keyboardEl = document.getElementById('keyboard');
  const resultEl = document.getElementById('result');

  // ---------- Load today's word ----------
  let data;
  try {
    data = await loadJSON('data/words.json');
  } catch (error) {
    showLoadError(main);
    return;
  }

  const puzzle = getPuzzleNumber();
  const entry = pickForPuzzle(data.answers, puzzle);
  const answer = entry.word;
  const validWords = new Set(data.valid);

  document.getElementById('puzzle-info').textContent = `#${puzzle} · ${formatShortDate()}`;

  // Restore today's progress, or start fresh
  const state = getDayState(GAME, puzzle) || { puzzle, guesses: [], done: false, won: false };
  let current = '';
  let busy = false; // true while tiles are flipping

  // ---------- Scoring ----------
  // Two passes so repeated letters are handled properly:
  // 1) mark exact matches green, 2) mark orange only from letters still unused.
  function scoreGuess(guess) {
    const result = Array(WORD_LENGTH).fill('absent');
    const leftover = {};

    for (let i = 0; i < WORD_LENGTH; i++) {
      if (guess[i] === answer[i]) {
        result[i] = 'correct';
      } else {
        leftover[answer[i]] = (leftover[answer[i]] || 0) + 1;
      }
    }

    for (let i = 0; i < WORD_LENGTH; i++) {
      if (result[i] !== 'correct' && leftover[guess[i]] > 0) {
        result[i] = 'present';
        leftover[guess[i]] -= 1;
      }
    }
    return result;
  }

  // ---------- Build the board and keyboard ----------
  const tiles = [];
  for (let row = 0; row < MAX_GUESSES; row++) {
    const rowEl = document.createElement('div');
    rowEl.className = 'board-row-tiles';
    rowEl.setAttribute('role', 'row');
    tiles.push([]);
    for (let col = 0; col < WORD_LENGTH; col++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.setAttribute('role', 'gridcell');
      rowEl.appendChild(tile);
      tiles[row].push(tile);
    }
    boardEl.appendChild(rowEl);
  }

  const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', '+ZXCVBNM-'];
  const keyButtons = {};
  KEY_ROWS.forEach((letters) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'keyboard-row';
    letters.split('').forEach((char) => {
      const key = char === '+' ? 'ENTER' : char === '-' ? 'BACKSPACE' : char;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'key' + (key.length > 1 ? ' key--wide' : '');
      button.textContent = key === 'BACKSPACE' ? '⌫' : key === 'ENTER' ? 'Enter' : key;
      button.setAttribute('aria-label', key === 'BACKSPACE' ? 'Delete' : key);
      button.addEventListener('click', () => handleKey(key));
      keyButtons[key] = button;
      rowEl.appendChild(button);
    });
    keyboardEl.appendChild(rowEl);
  });

  // Physical keyboard support
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Enter') { event.preventDefault(); handleKey('ENTER'); }
    else if (event.key === 'Backspace') handleKey('BACKSPACE');
    else if (/^[a-z]$/i.test(event.key)) handleKey(event.key.toUpperCase());
  });

  // ---------- Input ----------
  function handleKey(key) {
    if (state.done || busy) return;
    const row = state.guesses.length;

    if (key === 'ENTER') return submitGuess();

    if (key === 'BACKSPACE') {
      if (current.length === 0) return;
      current = current.slice(0, -1);
      const tile = tiles[row][current.length];
      tile.textContent = '';
      tile.classList.remove('tile--filled');
      return;
    }

    if (current.length < WORD_LENGTH) {
      const tile = tiles[row][current.length];
      tile.textContent = key;
      tile.classList.add('tile--filled');
      current += key;
    }
  }

  function submitGuess() {
    const rowEl = boardEl.children[state.guesses.length];

    if (current.length < WORD_LENGTH) {
      shake(rowEl);
      return showToast('Not enough letters');
    }
    if (!validWords.has(current)) {
      shake(rowEl);
      return showToast('Not in word list');
    }

    state.guesses.push(current);
    const guess = current;
    current = '';
    revealRow(state.guesses.length - 1, guess, true);
  }

  // ---------- Reveal a row ----------
  function revealRow(row, guess, animate) {
    const result = scoreGuess(guess);
    busy = animate;

    result.forEach((status, i) => {
      const tile = tiles[row][i];
      tile.textContent = guess[i];
      const paint = () => {
        tile.classList.add(`tile--${status}`);
        updateKey(guess[i], status);
      };
      if (animate) setTimeout(paint, i * FLIP_DELAY);
      else paint();
    });

    const finish = () => {
      busy = false;
      if (!animate) return;
      checkEnd(guess);
    };
    if (animate) setTimeout(finish, WORD_LENGTH * FLIP_DELAY + 250);
    else finish();
  }

  // Keys keep their best colour: green beats orange beats grey
  const RANK = { absent: 1, present: 2, correct: 3 };
  function updateKey(letter, status) {
    const button = keyButtons[letter];
    const currentStatus = button.dataset.status;
    if (currentStatus && RANK[currentStatus] >= RANK[status]) return;
    button.dataset.status = status;
    button.classList.remove('key--absent', 'key--present', 'key--correct');
    button.classList.add(`key--${status}`);
  }

  // ---------- Game over ----------
  function checkEnd(guess) {
    const won = guess === answer;
    if (won || state.guesses.length === MAX_GUESSES) {
      state.done = true;
      state.won = won;
      recordResult(GAME, puzzle, won, state.guesses.length);
      updateStreakBadge();
      showToast(won ? WIN_MESSAGES[state.guesses.length - 1] : answer, 2200);
      setTimeout(showResult, 900);
    }
    saveDayState(GAME, state);
  }

  function showResult() {
    resultEl.querySelector('h2').textContent = state.won
      ? `Maith thú! Got it in ${state.guesses.length}`
      : 'Next time!';
    resultEl.querySelector('[data-answer]').textContent = answer;
    resultEl.querySelector('[data-meaning]').textContent = entry.meaning;
    resultEl.hidden = false;
  }

  document.getElementById('share-btn').addEventListener('click', () => {
    const grid = state.guesses
      .map((guess) => scoreGuess(guess).map((status) => EMOJI[status]).join(''))
      .join('\n');
    const score = state.won ? state.guesses.length : 'X';
    copyText(`Cúpla Ceist: Focal #${puzzle} ${score}/${MAX_GUESSES}\n${grid}`, 'Copied to clipboard');
  });

  // ---------- Restore a game in progress ----------
  state.guesses.forEach((guess, row) => revealRow(row, guess, false));
  if (state.done) showResult();
  startCountdowns();
})();
