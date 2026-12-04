const CONTACT_MAX = 1000;
const CONTACT_MIN = 10;

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const sent = document.getElementById('contact-sent');
  const message = form.elements.message;
  const count = document.getElementById('contact-count');

  const updateCount = () => {
    count.textContent = `${message.value.length} / ${CONTACT_MAX}`;
  };
  message.addEventListener('input', updateCount);

  const showError = (field, text) => {
    document.getElementById(`contact-${field}-error`).textContent = text;
    form.elements[field].setAttribute('aria-invalid', 'true');
  };

  const clearErrors = () => {
    form.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearErrors();

    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const topic = form.elements.topic.value;
    const text = message.value.trim();

    if (!name) showError('name', 'Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) showError('email', 'Enter a valid email address.');
    if (!topic) showError('topic', 'Choose what your message is about.');
    if (text.length < CONTACT_MIN) showError('message', `Write at least ${CONTACT_MIN} characters.`);

    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    document.getElementById('contact-sent-title').textContent = `Go raibh maith agat, ${name}!`;
    document.getElementById('contact-sent-text').textContent = `Thanks for your message. In a real version of the site, we'd reply to ${email}.`;
    form.reset();
    updateCount();
    form.hidden = true;
    sent.hidden = false;
    sent.focus();
  });

  document.getElementById('contact-again').addEventListener('click', () => {
    sent.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
});
