/* Preview deliberately does not submit any information to a server. */
document.querySelectorAll('form[data-contact-preview="true"]').forEach(form => {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.contact-status');
  form.addEventListener('submit', event => {
    event.preventDefault();
    status.textContent = 'The form passed validation. No message was sent in this private preview.';
    status.hidden = false;
  });
  form.addEventListener('input', () => { status.hidden = true; });
  button.disabled = false;
});
