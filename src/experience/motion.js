import { el, clearNode } from '../utils/dom.js';

// Editorial motion system:
// - Fast weighted entrance curtain (~0.52s) + hero reveal trigger
// - Scroll progress hairline & dynamic chapter aware sticky navbar (Forge / Paper / Blue)
// - Staggered IntersectionObserver scroll reveals with safety reveal fallback
// - Magnetic CTAs
// - Desktop floating cursor following project preview with spring inertia & scroll auto hide

export function initMotion({ onCurtainLift } = {}) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Punchy Obsidian Forge entrance curtain
  const preloader = document.getElementById('preloader');
  if (preloader) {
    if (reduced) {
      preloader.classList.add('is-done');
      document.body.classList.add('hero-entered');
      onCurtainLift?.();
    } else {
      window.setTimeout(() => {
        preloader.classList.add('is-done');
        document.body.classList.add('hero-entered');
        onCurtainLift?.();
      }, 520);
    }
  } else {
    document.body.classList.add('hero-entered');
    onCurtainLift?.();
  }

  // 2. Scroll progress hairline & Dynamic Chapter Aware Sticky Header
  const progressBar = document.getElementById('scrollProgress');
  const header = document.getElementById('siteHeader');
  const themedChapters = [...document.querySelectorAll('[data-theme]')];

  const applyNavTheme = (theme) => {
    if (!header) return;
    header.classList.toggle('nav-forge', theme === 'forge');
    header.classList.toggle('nav-paper', theme === 'paper');
  };

  const syncNavTheme = () => {
    if (!header || !themedChapters.length) return;
    const probeY = (header.offsetHeight || 72) * 0.65;
    let activeTheme = 'forge';
    for (const sec of themedChapters) {
      const r = sec.getBoundingClientRect();
      if (r.top <= probeY && r.bottom > probeY) {
        activeTheme = sec.dataset.theme || 'forge';
        break;
      }
    }
    applyNavTheme(activeTheme);
  };

  // IntersectionObserver complements scroll sync cleanly
  if (themedChapters.length) {
    const navIO = new IntersectionObserver(
      () => syncNavTheme(),
      { rootMargin: '-1px 0px -88% 0px', threshold: [0, 0.05] },
    );
    themedChapters.forEach((sec) => navIO.observe(sec));
  }

  const updateScrollUI = () => {
    const y = window.scrollY;
    const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    if (progressBar) progressBar.style.width = `${Math.min(100, (y / max) * 100)}%`;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    syncNavTheme();
  };
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', syncNavTheme, { passive: true });
  updateScrollUI();

  // 3. Smooth Scroll Section & Row Reveals (never stays permanently hidden)
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const delay = Number(entry.target.dataset.delay || 0);
        if (delay > 0 && !reduced) entry.target.style.transitionDelay = `${delay}ms`;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
  );

  const observeReveals = (root = document) => {
    const nodes = root.querySelectorAll('.reveal:not(.is-in)');
    nodes.forEach((node) => {
      if (reduced) node.classList.add('is-in');
      else revealObserver.observe(node);
    });
  };
  observeReveals();

  // Safety check on scroll so fast jumps never leave elements hidden above viewport
  window.addEventListener('scroll', () => {
    const vh = window.innerHeight;
    document.querySelectorAll('.reveal:not(.is-in)').forEach((node) => {
      if (node.getBoundingClientRect().top < vh * 0.96) node.classList.add('is-in');
    });
  }, { passive: true });

  // 4. Magnetic CTA buttons (desktop fine pointer)
  if (finePointer && !reduced) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // 5. Desktop Floating Cursor Following Project Preview with spring inertia
  const floatEl = document.getElementById('workFloatPreview');
  const floatDomain = document.getElementById('floatDomain');
  const floatIdx = document.getElementById('floatIdx');
  const floatStage = document.getElementById('floatStage');

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let fx = mx;
  let fy = my;
  let floatVisible = false;
  let activeFloatId = null;
  let floatRaf = 0;

  if (finePointer && !reduced) {
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX;
      my = e.clientY;
    }, { passive: true });
  }

  function tickFloat() {
    if (!floatVisible || !floatEl || window.innerWidth <= 860) {
      floatRaf = 0;
      return;
    }
    const prevFx = fx;
    const targetX = Math.min(Math.max(mx + 30, 20), window.innerWidth - 444);
    const targetY = Math.min(Math.max(my - 148, 86), window.innerHeight - 310);
    fx += (targetX - fx) * 0.15;
    fy += (targetY - fy) * 0.15;
    const tilt = Math.max(-5, Math.min(5, (fx - prevFx) * 0.34));
    floatEl.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(1)`;
    floatRaf = requestAnimationFrame(tickFloat);
  }

  function showFloatPreview(project) {
    if (!floatEl || !finePointer || window.innerWidth <= 860) return;
    if (activeFloatId !== project.id) {
      activeFloatId = project.id;
      if (floatDomain) floatDomain.textContent = project.domain;
      if (floatIdx) floatIdx.textContent = project.index;
      if (floatStage) {
        clearNode(floatStage);
        if (project.shot) {
          floatStage.appendChild(
            el('img', { src: project.shot, alt: `${project.title} preview`, decoding: 'async' }),
          );
        } else {
          floatStage.appendChild(
            el('div', { class: 'app-poster' }, [
              el('span', { class: 'app-poster-badge', text: project.categoryLabel }),
              el('div', { class: 'app-poster-title', text: project.title }),
              el('div', { class: 'app-poster-sub', text: project.tags.join(' · ') }),
            ]),
          );
        }
      }
    }
    if (!floatVisible) {
      fx = Math.min(Math.max(mx + 30, 20), window.innerWidth - 444);
      fy = Math.min(Math.max(my - 148, 86), window.innerHeight - 310);
    }
    floatVisible = true;
    floatEl.classList.add('is-visible');
    if (!floatRaf) floatRaf = requestAnimationFrame(tickFloat);
  }

  function hideFloatPreview() {
    floatVisible = false;
    floatEl?.classList.remove('is-visible');
  }

  window.addEventListener('scroll', hideFloatPreview, { passive: true });

  return { observeReveals, showFloatPreview, hideFloatPreview };
}
