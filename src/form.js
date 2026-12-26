// The form also works without this file. With it, the visitor stays on the page.
const MAIL = 'muhammadiftikhar.web@gmail.com';
const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);

export function startForm() {
  const form = document.getElementById('form');
  const note = document.getElementById('form-note');
  const button = form.querySelector('button');
  form.noValidate = true;

  const say = (text, link) => {
    note.textContent = text;
    if (!link) return;
    const a = document.createElement('a');
    a.href = link;
    a.textContent = 'Send it from your own mail app';
    note.append(' ', a);
  };
  const check = (field, good, text) => {
    field.classList.toggle('wrong', !good);
    field.setAttribute('aria-invalid', String(!good));
    if (good) return true;
    say(text);
    field.focus();
    return false;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { name, email, site, message, _honey } = form.elements;
    if (_honey.value || button.disabled) return;
    const data = { name: clean(name.value, 100), email: clean(email.value, 160), site: clean(site.value, 300), message: clean(message.value, 2500) };
    if (!check(name, data.name.length > 1, 'Please write your name.')) return;
    if (!check(email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email), 'Please check your email address, so I can answer.')) return;
    if (!check(message, data.message.length > 7, 'Please write one or two sentences about what you need.')) return;

    button.disabled = true;
    button.textContent = 'Sending';
    say('');
    const slow = setTimeout(() => say('Still sending. The mail service can take a few seconds.'), 3000);
    try {
      const answer = await fetch(`https://formsubmit.co/ajax/${MAIL}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, _subject: `Portfolio message from ${data.name}`, _template: 'table' }),
        signal: AbortSignal.timeout(45000),
      });
      const result = await answer.json().catch(() => ({}));
      clearTimeout(slow);
      if (!answer.ok || String(result.success) === 'false') throw new Error('not sent');
      form.reset();
      say('Your message is on its way. I will answer within 24 hours.');
    } catch {
      const body = `Name: ${data.name}\nEmail: ${data.email}\nSite: ${data.site}\n\n${data.message}`;
      say('The message did not go through.', `mailto:${MAIL}?subject=${encodeURIComponent('Message from the portfolio')}&body=${encodeURIComponent(body)}`);
    } finally {
      clearTimeout(slow);
      button.disabled = false;
      button.textContent = 'Send the message';
    }
  });
}
