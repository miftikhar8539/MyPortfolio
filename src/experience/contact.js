import { PROFILE } from '../data/portfolio.js';
import { el, clearNode, sanitizeField } from '../utils/dom.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initContactForm() {
  const form = document.getElementById('contactForm');
  const statusEl = document.getElementById('formStatus');
  const submitBtn = document.getElementById('f-submit');
  if (!form || !statusEl || !submitBtn) return;

  const setStatus = (msg, isErr = false, mailtoHref = null) => {
    clearNode(statusEl);
    statusEl.className = `form-status${isErr ? ' is-err' : ''}`;
    statusEl.appendChild(document.createTextNode(msg));
    if (mailtoHref) {
      statusEl.appendChild(document.createTextNode(' '));
      statusEl.appendChild(el('a', { href: mailtoHref, text: 'Send directly by email instead ↗' }));
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements._honey?.value) return;

    const name = sanitizeField(form.elements.name?.value, 100);
    const email = sanitizeField(form.elements.email?.value, 160);
    const service = sanitizeField(form.elements.service?.value, 120);
    const message = sanitizeField(form.elements.message?.value, 2500);

    if (name.length < 2) return setStatus('Please enter your name (at least 2 characters).', true);
    if (!EMAIL_RE.test(email)) return setStatus('Please enter a valid email address.', true);
    if (!service) return setStatus('Please select a service.', true);
    if (message.length < 8) return setStatus('Please add a brief description of your project.', true);

    submitBtn.disabled = true;
    const labelSpan = submitBtn.querySelector('.venom-label > span') || submitBtn.querySelector('span:not(.venom-liquid):not(.venom-label)');
    if (labelSpan) labelSpan.textContent = 'Sending…';
    setStatus('');

    try {
      const res = await fetch(PROFILE.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name,
          email,
          service,
          message,
          _subject: `New project inquiry: ${service}`,
          _template: 'table',
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) === 'false') throw new Error(out.message || 'Submission failed');
      setStatus('Message sent successfully. I will reply within 24 hours.');
      form.reset();
    } catch {
      const body = `Name: ${name}\nEmail: ${email}\nService: ${service}\n\n${message}`;
      const mailto = `mailto:${PROFILE.email}?subject=${encodeURIComponent(`Project inquiry: ${service}`)}&body=${encodeURIComponent(body)}`;
      setStatus('Could not reach form server right now.', true, mailto);
    } finally {
      submitBtn.disabled = false;
      const doneSpan = submitBtn.querySelector('.venom-label > span') || submitBtn.querySelector('span:not(.venom-liquid):not(.venom-label)');
      if (doneSpan) doneSpan.textContent = 'Send Project Inquiry';
    }
  });
}
