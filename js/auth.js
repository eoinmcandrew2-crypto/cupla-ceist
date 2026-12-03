// Browser-only account prototype. Not a real authentication service.
(() => {
  const USERS = 'cupla-ceist-users';
  const SESSION = 'cupla-ceist-session';
  const readUsers = () => JSON.parse(localStorage.getItem(USERS) || '[]');
  const currentUser = () => readUsers().find(user => user.username === localStorage.getItem(SESSION));
  // Store a salted password digest instead of the original password.
  async function digest(password, salt) {
    const bytes = new TextEncoder().encode(salt + password);
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  function logout() {
    localStorage.removeItem(SESSION);
    location.href = 'login.html';
  }
  function updateMenu(user) {
    if (!user) return;
    for (const link of document.querySelectorAll('.nav-login a, .nav-actions a[href="login.html"]')) {
      const name = document.createElement('span');
      name.textContent = user.username;
      name.style.overflowWrap = 'anywhere';
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'btn btn--dark'; button.textContent = 'Log out';
      button.addEventListener('click', logout);
      const group = document.createElement('span');
      group.style.cssText = 'display:inline-flex;align-items:center;gap:var(--space-2);flex-wrap:wrap';
      if (link.closest('.nav-actions')) { group.className = 'btn'; group.style.cssText += ';border:0;padding:0'; }
      else { button.style.display = 'inline-flex'; }
      group.append(name, button); link.replaceWith(group);
    }
  }
  function error(form, field, message) {
    form.querySelector('#' + field + '-error').textContent = message;
    form.elements[field].setAttribute('aria-invalid', 'true');
  }
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('#signup-form, #login-form');
    try {
      const user = currentUser(); updateMenu(user);
      if (user && form) {
        form.hidden = true; form.style.display = 'none';
        const status = document.getElementById('account-status');
        status.hidden = false; status.style.display = 'grid';
        status.textContent = 'You are logged in as ' + user.username + '.';
        const button = document.createElement('button'); button.className = 'btn btn--dark'; button.textContent = 'Log out'; button.addEventListener('click', logout); status.append(button);
        const home = document.createElement('a'); home.href = 'index.html'; home.textContent = 'Back to games'; status.append(home);
        return;
      }
    } catch (err) { if (form) form.querySelector('#form-error').textContent = 'Browser storage is unavailable.'; }
    if (!form) return;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      form.querySelectorAll('.field-error').forEach(el => el.textContent = '');
      form.querySelectorAll('input').forEach(el => el.removeAttribute('aria-invalid'));
      const username = form.elements.username.value.trim();
      const password = form.elements.password.value;
      const signup = form.id === 'signup-form';
      try {
        const users = readUsers();
        const existing = users.find(user => user.username.toLowerCase() === username.toLowerCase());
        if (!username || username.length > 24) error(form, 'username', 'Enter a username of 1–24 characters.');
        if (signup) {
          const email = form.elements.email.value.trim();
          if (existing) error(form, 'username', 'That username is already taken.');
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error(form, 'email', 'Enter a valid email address.');
          else if (users.some(user => user.email.toLowerCase() === email.toLowerCase())) error(form, 'email', 'That email is already registered.');
          if (password.length < 8) error(form, 'password', 'Use at least 8 characters.');
          if (!form.elements.confirm.value || password !== form.elements.confirm.value) error(form, 'confirm', 'Passwords must match.');
          if (form.querySelector('[aria-invalid="true"]')) { form.querySelector('[aria-invalid="true"]').focus(); return; }
          const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
          users.push({ username, email, salt, hash: await digest(password, salt) });
          localStorage.setItem(USERS, JSON.stringify(users));
          localStorage.setItem(SESSION, username);
        } else {
          if (!password) error(form, 'password', 'Enter your password.');
          if (form.querySelector('[aria-invalid="true"]')) { form.querySelector('[aria-invalid="true"]').focus(); return; }
          if (!existing || await digest(password, existing.salt) !== existing.hash) { error(form, 'password', 'Username or password is incorrect.'); form.elements.password.focus(); return; }
          localStorage.setItem(SESSION, existing.username);
        }
        location.href = 'login.html';
      } catch (err) { form.querySelector('#form-error').textContent = 'Could not save or access your account. Use Live Server and enable browser storage.'; }
      finally { submit.disabled = false; }
    });
  });
})();
