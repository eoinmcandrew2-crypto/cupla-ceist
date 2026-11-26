// main.js: shared helpers loaded on every page.
// Mobile menu, the streak badge in the nav, toast messages and loading JSON files.

document.addEventListener('DOMContentLoaded', () => {
  setUpMobileMenu();
  updateStreakBadge();
});

// Hamburger menu on small screens
function setUpMobileMenu() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    const isOpen = links.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}

// Shows the player's best current streak across the three games
function updateStreakBadge() {
  const badge = document.querySelector('[data-streak]');
  if (!badge) return;
  const today = getPuzzleNumber();
  const best = Math.max(...GAMES.map((game) => getCurrentStreak(game, today)));
  badge.textContent = `${best} day streak`;
}

// Short message that appears at the top of the screen, then fades
let toastTimer;
function showToast(message, duration = 1600) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), duration);
}

// Loads a JSON file from the data folder
async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

// Friendly message if the data can't load (usually because the page
// was opened by double-clicking instead of through Live Server)
function showLoadError(container) {
  const box = document.createElement('p');
  box.className = 'load-error';
  box.textContent = 'Sorry, the puzzle could not load. If you are running this locally, open the site with Live Server in VS Code.';
  container.prepend(box);
}

// Copies text to the clipboard and confirms with a toast
async function copyText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch (error) {
    showToast('Copying is blocked in this browser');
  }
}

// Plays the shake animation on an element
function shake(element) {
  element.classList.remove('shake');
  void element.offsetWidth; // restart the animation
  element.classList.add('shake');
}
