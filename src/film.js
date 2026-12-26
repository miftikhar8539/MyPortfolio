// The film: one stage stays on screen while the page scrolls. s counts screens scrolled.
import { makeLens } from './lens.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => x * x * (3 - 2 * x);

const LENGTH = 2.4; // screens per project
const FIRST = 1.65; // where Tarazu stands still
const STEP = 0.5; // screens per picture

export function startFilm() {
  const film = document.querySelector('.film');
  const stage = film.querySelector('.stage');
  const [red, blue] = film.querySelectorAll('.leaf');
  const opening = film.querySelector('.opening');
  const canvas = film.querySelector('.lens');
  const chapters = film.querySelector('.chapters');
  const links = [...chapters.querySelectorAll('a')];
  const beam = film.querySelector('.beam');
  const scenes = [...film.querySelectorAll('.scene')].map((node, i) => ({
    node, start: FIRST + i * LENGTH, screen: node.querySelector('.screen'), shots: [...node.querySelectorAll('.shot')],
  }));
  let lens = null;
  let height = 1, now = 0, goal = 0, running = false, seen = true, last = 0;

  const load = (i) => scenes[i]?.node.classList.add('near');
  const where = () => clamp(-film.getBoundingClientRect().top / height, 0, 8.6);

  function paint(time) {
    // 1. the cut opens like a curtain
    const open = soft(part(now, 0.04, 1.1));
    red.style.transform = `translate3d(${-open * 14}%, ${-open * 62}%, 0)`;
    blue.style.transform = `translate3d(${open * 14}%, ${open * 88}%, 0)`;
    red.firstElementChild.style.opacity = 1 - part(now, 0.02, 0.2);
    opening.style.pointerEvents = open > 0.5 ? 'none' : '';

    // 2. the medal turns in the gap, then the film comes through it
    const shown = now > 0.03 && now < 1.7;
    canvas.style.visibility = shown ? 'visible' : 'hidden';
    if (shown && lens) {
      const fly = part(now, 0.92, 1.6), sway = (time / 1000), loose = 1 - soft(part(now, 0.6, 1));
      const round = Math.PI * 2 * (1 - (1 - part(now, 0, 1.05)) ** 1.8);
      const lean = Math.sin(sway * 0.8) * 0.28 * loose;
      canvas.style.opacity = 1 - part(now, 1.5, 1.68);
      lens.draw(
        [[round + lean, lean * 0.6], [lean, -round - lean], [0, Math.sin(sway) * 0.5 * loose]],
        [0.8 * (1 + fly ** 2 * 7), 0.8 * (1 + fly ** 2 * 11), 0.8 * (1 - soft(part(now, 0.85, 1.12)))],
      );
    }

    // 3. the projects
    let current = -1;
    scenes.forEach((scene, i) => {
      const t = now - scene.start;
      const come = soft(part(t, -0.5, 0)), go = i === scenes.length - 1 ? 0 : soft(part(t, LENGTH - 0.45, LENGTH));
      const visible = come > 0 && go < 1;
      scene.node.classList.toggle('show', visible);
      const on = come > 0.75 && go < 0.3;
      scene.node.classList.toggle('on', on);
      if (t > -0.25 && t <= LENGTH - 0.25 || (i === scenes.length - 1 && t > 0)) current = i;
      if (t > -1.6) load(i);
      if (t > LENGTH - 1.6) load(i + 1);
      if (!visible) return;
      scene.screen.style.transform = `translate3d(0, ${(1 - come) * 74 - go * 92}%, ${(come - 1) * 420 - go * 260}px) rotateX(${(1 - come) * 58 - go * 46}deg)`;
      let said = 0;
      scene.shots.forEach((shot, k) => {
        if (!k) return;
        const wipe = soft(part(t, k * STEP - 0.14, k * STEP + 0.1));
        shot.style.setProperty('--y', `${110 - wipe * 130}%`);
        if (wipe > 0.5) said = k;
      });
      scene.shots.forEach((shot, k) => shot.classList.toggle('said', on && k === said));
      links[i].style.setProperty('--done', clamp((t + 0.25) / (LENGTH - 0.25)).toFixed(3));
    });
    chapters.classList.toggle('on', now > FIRST - 0.35);
    beam.style.opacity = soft(part(now, 0.5, 1.3));
    links.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      if (i < current) a.style.setProperty('--done', 1);
      if (i > current) a.style.setProperty('--done', 0);
    });
  }

  function frame(time) {
    const span = Math.min(64, time - last);
    last = time;
    if (Math.abs(goal - now) > 1.4) now = goal; // a jump, not a scroll
    now += (goal - now) * (1 - Math.exp(-span / 85));
    if (Math.abs(goal - now) < 0.0008) now = goal;
    paint(time);
    if (seen && (now !== goal || (now > 0.03 && now < 1.7 && lens))) requestAnimationFrame(frame);
    else running = false;
  }
  const wake = () => {
    goal = where();
    if (running || !seen) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };
  const measure = () => {
    height = stage.offsetHeight;
    lens?.fit();
    now = goal = where();
    paint(performance.now());
  };

  measure();
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); wake(); });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wake(); }).observe(stage);

  // The medal and the first pictures come after the first paint.
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 400));
  addEventListener('load', () => later(() => {
    try { lens = makeLens(canvas); } catch { lens = null; }
    lens?.fit();
    load(0);
    wake();
  }));
  if (document.readyState === 'complete') dispatchEvent(new Event('load'));

  canvas.addEventListener('webglcontextlost', () => { lens = null; canvas.style.visibility = 'hidden'; });

  // Keyboard: whatever gets the focus is brought on screen.
  film.addEventListener('focusin', ({ target }) => {
    const scene = target.closest('.scene');
    if (scene && !scene.classList.contains('on')) document.getElementById(scene.dataset.scene).scrollIntoView({ behavior: 'instant' });
    if (target.closest('.opening') && now > 0.4) scrollTo({ top: 0, behavior: 'instant' });
  });

  // The halves of the name follow the mouse a little, along the cut.
  if (matchMedia('(hover: hover)').matches) {
    opening.addEventListener('pointermove', (e) => opening.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3)));
  }
}
