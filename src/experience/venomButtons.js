// Ramotion-inspired "Venom" Liquid Symbiote Button Hover Engine.
// Wraps button contents safely via DOM nodes (zero innerHTML) so outer edges remain
// razor-sharp at 0px border-radius and typography stays 100% crisp above the gooey liquid layer.

const VENOM_SELECTOR =
  '.btn, .btn-nav-cta, .filter-btn, .social-pill, .github-chip, .drawer-close';

function attachVenomBehavior(btn) {
  if (!btn || btn.dataset.venomReady === '1') return;
  btn.dataset.venomReady = '1';
  btn.classList.add('venom-btn');

  // Move existing children safely into an unblurred foreground label span
  const label = document.createElement('span');
  label.className = 'venom-label';
  while (btn.firstChild) label.appendChild(btn.firstChild);

  // Build gooey liquid layer: 1 pointer-tracking symbiote droplet + 4 morphing tendrils
  const liquid = document.createElement('span');
  liquid.className = 'venom-liquid';
  liquid.setAttribute('aria-hidden', 'true');

  const drop = document.createElement('i');
  drop.className = 'venom-drop';
  liquid.appendChild(drop);

  for (let i = 1; i <= 4; i++) {
    const blob = document.createElement('i');
    blob.className = `venom-blob b${i}`;
    liquid.appendChild(blob);
  }

  btn.append(liquid, label);

  const setPoint = (clientX, clientY) => {
    const r = btn.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.max(-10, Math.min(r.width + 10, clientX - r.left));
    const y = Math.max(-10, Math.min(r.height + 10, clientY - r.top));
    btn.style.setProperty('--vx', `${x.toFixed(1)}px`);
    btn.style.setProperty('--vy', `${y.toFixed(1)}px`);
  };

  let touchTimer = 0;

  btn.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    setPoint(e.clientX, e.clientY);
    void btn.offsetWidth;
    btn.classList.add('is-venom');
  });

  btn.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    setPoint(e.clientX, e.clientY);
  }, { passive: true });

  btn.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    setPoint(e.clientX, e.clientY);
    btn.classList.remove('is-venom');
  });

  btn.addEventListener('focus', () => {
    if (!btn.matches(':focus-visible')) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--vx', `${(r.width * 0.5).toFixed(1)}px`);
    btn.style.setProperty('--vy', `${(r.height * 0.5).toFixed(1)}px`);
    btn.classList.add('is-venom');
  });

  btn.addEventListener('blur', () => {
    btn.classList.remove('is-venom');
  });

  // Fast crisp tap-triggered symbiote surge on touchscreens
  btn.addEventListener('touchstart', (e) => {
    const t = e.changedTouches?.[0];
    if (t) setPoint(t.clientX, t.clientY);
    window.clearTimeout(touchTimer);
    btn.classList.add('is-venom');
  }, { passive: true });

  const endTouch = () => {
    window.clearTimeout(touchTimer);
    touchTimer = window.setTimeout(() => btn.classList.remove('is-venom'), 320);
  };
  btn.addEventListener('touchend', endTouch, { passive: true });
  btn.addEventListener('touchcancel', endTouch, { passive: true });
}

export function enhanceVenomButtons(root = document) {
  if (!root) return;
  if (root.matches?.(VENOM_SELECTOR)) attachVenomBehavior(root);
  root.querySelectorAll?.(VENOM_SELECTOR).forEach(attachVenomBehavior);
}
