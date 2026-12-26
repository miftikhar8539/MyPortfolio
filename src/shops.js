// The strip scrolls by itself (touch, wheel, keys). The mouse may also pull it, and two buttons turn it.
export function startStrip() {
  const strip = document.querySelector('.strip');
  const head = document.querySelector('.shops-head');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = () => strip.querySelector('.frame').offsetWidth + 20;

  const buttons = [['Back', -1], ['Next', 1]].map(([text, way]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-blue';
    button.textContent = text;
    button.addEventListener('click', () => strip.scrollBy({ left: way * step(), behavior: calm ? 'instant' : 'smooth' }));
    return button;
  });
  const turn = document.createElement('div');
  turn.className = 'turn';
  turn.setAttribute('role', 'group');
  turn.setAttribute('aria-label', 'Move the strip');
  turn.append(...buttons);
  const side = document.createElement('div');
  side.append(head.querySelector('p'), turn);
  head.append(side);

  const mark = () => {
    buttons[0].disabled = strip.scrollLeft < 8;
    buttons[1].disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8;
  };
  strip.addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();

  let from = null, left = 0, speed = 0, x = 0, glide = 0;
  const stop = () => {
    if (from === null) return;
    from = null;
    setTimeout(() => strip.classList.remove('held'));
    const roll = () => { strip.scrollLeft -= speed; speed *= 0.94; if (Math.abs(speed) > 0.4) glide = requestAnimationFrame(roll); };
    if (!calm) roll();
  };
  strip.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(glide);
    if (e.pointerType !== 'mouse' || e.button) return;
    from = x = e.clientX; left = strip.scrollLeft; speed = 0;
  });
  addEventListener('pointermove', (e) => {
    if (from === null) return;
    if (Math.abs(e.clientX - from) > 6) strip.classList.add('held');
    if (!strip.classList.contains('held')) return;
    speed = e.clientX - x; x = e.clientX;
    strip.scrollLeft = left - (e.clientX - from);
  });
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  strip.addEventListener('dragstart', (e) => e.preventDefault());
}
