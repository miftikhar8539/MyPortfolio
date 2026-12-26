import { startFilm } from './film.js';
import { startForm } from './form.js';
import { startJumps } from './jump.js';
import { startStrip } from './shops.js';

const root = document.documentElement;
const top = document.querySelector('.top');
const menu = top.querySelector('.menu');
const film = document.querySelector('.film');

const fold = (open) => {
  top.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
};
menu.addEventListener('click', () => fold(!top.classList.contains('open')));
top.querySelector('nav').addEventListener('click', (e) => { if (e.target.closest('a')) fold(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { fold(false); menu.focus(); } });

const bar = document.querySelector('.phone-bar');
const closing = document.querySelector('.closing');
const contact = document.getElementById('contact');
const places = [['#shops', 'shops'], ['#services', 'services'], ['#about', 'about'], ['#contact', 'contact']]
  .map(([href, id]) => [top.querySelector(`nav a[href="${href}"]`), document.getElementById(id)]);

let waiting = false;
const look = () => {
  waiting = false;
  const past = film.getBoundingClientRect().bottom;
  top.classList.toggle('dark', film.getBoundingClientRect().top < -innerHeight * 0.9);
  top.classList.toggle('solid', past < 60);
  bar.classList.toggle('on', past < innerHeight * 0.3 && contact.getBoundingClientRect().top > innerHeight * 0.8);
  let here = null;
  for (const [link, section] of places) if (section.getBoundingClientRect().top < innerHeight * 0.5) here = link;
  for (const [link] of places) if (link === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  if (root.classList.contains('play')) {
    const box = closing.getBoundingClientRect();
    const gap = Math.min(1, Math.max(0, (box.top + box.height * 0.9 - innerHeight) / (innerHeight * 0.35)));
    closing.style.setProperty('--gap', gap.toFixed(3));
  }
};
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(look); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
look();

if (root.classList.contains('play')) { startFilm(); startJumps(); }
startStrip();
startForm();
