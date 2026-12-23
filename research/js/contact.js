/* Submit asynchronously to the configured form endpoint; no personal data is stored in GitHub. */
document.querySelectorAll('form[data-contact-live="true"]').forEach(form => {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.contact-status');
  const originalLabel = button.innerHTML;
  let sending = false;
  function announce(message) {
    status.hidden = false;
    status.textContent = message;
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    sending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    announce('Sending your message…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
        signal: controller.signal
      });
      if (response.ok) {
        const body = await response.json();
        if (body && !body.errors && body.ok !== false) {
          form.reset();
          announce('Thank you. Your message has been submitted successfully.');
        } else {
          announce('Your message could not be confirmed. Please contact me directly by email.');
        }
      } else {
        announce('Your message could not be sent. Please try again later or contact me directly by email.');
      }
    } catch {
      announce('We could not confirm submission. Please contact me directly by email if needed.');
    } finally {
      clearTimeout(timer);
      sending = false;
      button.disabled = false;
      button.innerHTML = originalLabel;
      form.removeAttribute('aria-busy');
    }
  });
  form.addEventListener('input', () => { if (!sending) status.hidden = true; });
});
