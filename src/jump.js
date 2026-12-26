// Links inside the page. Near places are scrolled to. For far ones the page must not race
// through the films, so the red and blue curtain closes for a moment and opens at the new place.
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const nextFrame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

export function startJumps() {
  const film = document.querySelector('.film');
  const stage = film.querySelector('.stage');
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.append(document.createElement('i'), document.createElement('i'));
  document.body.append(curtain);
  let busy = false;

  // How many screens of film lie between here and there?
  const filmBetween = (target) => {
    const end = scrollY + film.getBoundingClientRect().bottom;
    const there = Math.min(end, scrollY + target.getBoundingClientRect().top);
    return Math.abs(there - Math.min(end, scrollY)) / stage.offsetHeight;
  };

  const arrive = (hash, target, behavior) => {
    if (location.hash !== hash) history.pushState(null, '', hash);
    target.scrollIntoView({ behavior });
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  };

  document.addEventListener('click', async (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const hash = link.getAttribute('href');
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (busy) return;
    if (filmBetween(target) < 1.8) { arrive(hash, target, 'smooth'); return; }

    busy = true;
    curtain.classList.add('shut');
    await wait(360);
    arrive(hash, target, 'instant');
    await nextFrame();
    await wait(90);
    curtain.classList.remove('shut');
    busy = false;
  });
}
