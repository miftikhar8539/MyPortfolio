import './styles/main.css';
import {
  PROFILE,
  WORKFLOW_STEPS,
  PROJECTS,
  MORE_GITHUB,
  MARQUEE_BRANDS,
  SKILLS,
  SERVICES,
  FILTERS,
} from './data/portfolio.js';
import { el } from './utils/dom.js';
import { initMotion } from './experience/motion.js';
import { createDrawerController } from './experience/modal.js';
import { initContactForm } from './experience/contact.js';
import { initSignatureBirds } from './experience/birds.js';
import { initHeroTesseract } from './experience/tesseract.js';
import { initForgedSwordCursor } from './experience/swordCursor.js';
import { enhanceVenomButtons } from './experience/venomButtons.js';

function renderPortfolio(motion, drawer) {
  // Dual Track Kinetic Editorial Marquee (2x items per half -> >4000px per half, 0px seam on 360px to 2560px+)
  const trackLeft = document.getElementById('marqueeTrackLeft');
  if (trackLeft) {
    const capLoop = [...PROFILE.marqueeCapabilities, ...PROFILE.marqueeCapabilities];
    for (let copy = 0; copy < 2; copy++) {
      trackLeft.appendChild(
        el(
          'div',
          { class: 'marquee-group' },
          capLoop.map((item, idx) =>
            el('span', { class: `marquee-item${idx % 2 === 1 ? ' is-outline' : ''}` }, [
              item,
              el('span', { class: 'marquee-sep-star', text: '✦' }),
            ]),
          ),
        ),
      );
    }
  }

  const trackRight = document.getElementById('marqueeTrackRight');
  if (trackRight) {
    const brandLoop = [...MARQUEE_BRANDS, ...MARQUEE_BRANDS];
    for (let copy = 0; copy < 2; copy++) {
      trackRight.appendChild(
        el(
          'div',
          { class: 'marquee-group' },
          brandLoop.map((brand) =>
            el('span', { class: 'marquee-item' }, [
              brand,
              el('span', { class: 'marquee-sep-slash', text: '/' }),
            ]),
          ),
        ),
      );
    }
  }

  // Awwwards Editorial Interactive Project Index (Warm Paper Chapter)
  const filterBar = document.getElementById('filterBar');
  const workIndex = document.getElementById('workIndex');
  let activeFilter = 'all';
  const rowNodes = [];

  const isMobileAccordion = () => window.innerWidth <= 860;

  function expandMobileRow(targetRow) {
    const alreadyOpen = targetRow.classList.contains('is-expanded');
    rowNodes.forEach((r) => {
      const open = r === targetRow && !alreadyOpen;
      r.classList.toggle('is-expanded', open);
      r.querySelector('.work-row-trigger')?.setAttribute('aria-expanded', String(open));
    });
  }

  if (workIndex) {
    PROJECTS.forEach((project, idx) => {
      const runwayMedia = el('div', { class: 'runway-media' });
      if (project.shot) {
        runwayMedia.appendChild(
          el('img', {
            src: project.shot,
            alt: `${project.title} live website screenshot`,
            width: 800,
            height: 500,
            loading: idx === 0 ? 'eager' : 'lazy',
            decoding: 'async',
          }),
        );
      } else {
        runwayMedia.appendChild(
          el('div', { class: 'app-poster' }, [
            el('span', { class: 'app-poster-badge', text: project.categoryLabel }),
            el('div', { class: 'app-poster-title', text: project.title }),
            el('div', { class: 'app-poster-sub', text: project.tags.join(' · ') }),
          ]),
        );
      }

      const runwayActions = [];
      if (project.live) {
        runwayActions.push(
          el('a', {
            class: 'btn btn-ember',
            href: project.live,
            target: '_blank',
            rel: 'noopener noreferrer',
            text: 'Live Site ↗',
          }),
        );
      }
      if (project.github) {
        runwayActions.push(
          el('a', {
            class: project.live ? 'btn btn-ink' : 'btn btn-ember',
            href: project.github,
            target: '_blank',
            rel: 'noopener noreferrer',
            text: 'GitHub ↗',
          }),
        );
      }
      runwayActions.push(
        el('button', {
          class: 'btn btn-ink-outline',
          type: 'button',
          text: 'Case Study',
          onClick: () => drawer.openProject(project),
        }),
      );

      const runway = el('div', { class: 'work-runway' }, [
        el('div', { class: 'work-runway-inner' }, [
          el('div', { class: 'work-runway-pad' }, [
            runwayMedia,
            el('p', { class: 'runway-summary', text: project.summary }),
            el('div', { class: 'runway-tags' }, project.tags.map((t) => el('span', { text: t }))),
            el('div', { class: 'runway-actions' }, runwayActions),
          ]),
        ]),
      ]);

      const trigger = el(
        'button',
        {
          class: 'work-row-trigger',
          type: 'button',
          'aria-expanded': String(idx === 0),
          onMouseenter: () => motion.showFloatPreview(project),
          onMouseleave: () => motion.hideFloatPreview(),
          onFocus: () => motion.showFloatPreview(project),
          onBlur: () => motion.hideFloatPreview(),
          onClick: () => {
            if (isMobileAccordion()) {
              expandMobileRow(row);
            } else {
              motion.hideFloatPreview();
              drawer.openProject(project);
            }
          },
        },
        [
          el('span', { class: 'work-num', text: project.index }),
          el('div', { class: 'work-main' }, [
            el('div', { class: 'work-title', text: project.title }),
            el('div', { class: 'work-sub', text: `${project.categoryLabel} · ${project.collab} · ${project.region}` }),
          ]),
          el('div', { class: 'work-tags' }, project.tags.slice(0, 3).map((t) => el('span', { text: t }))),
          el('span', { class: 'work-arrow', 'aria-hidden': 'true', text: '↗' }),
        ],
      );

      const row = el(
        'article',
        {
          class: `work-row reveal${idx === 0 ? ' is-expanded' : ''}`,
          dataset: { category: project.category, delay: Math.min(idx * 45, 240) },
        },
        [trigger, runway],
      );

      workIndex.appendChild(row);
      rowNodes.push(row);
    });

    workIndex.addEventListener('mouseleave', () => motion.hideFloatPreview());
  }

  function applyFilter(filterId) {
    activeFilter = filterId;
    motion.hideFloatPreview();
    filterBar?.querySelectorAll('.filter-btn').forEach((btn) => {
      const on = btn.dataset.filter === filterId;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    let firstShown = null;
    rowNodes.forEach((row) => {
      const match = filterId === 'all' || row.dataset.category === filterId;
      row.classList.toggle('is-hidden', !match);
      row.classList.remove('is-expanded');
      if (match) {
        row.classList.add('is-in');
        if (!firstShown) firstShown = row;
      }
    });
    if (firstShown && isMobileAccordion()) {
      firstShown.classList.add('is-expanded');
    }
  }

  if (filterBar) {
    FILTERS.forEach((f) => {
      filterBar.appendChild(
        el(
          'button',
          {
            class: `filter-btn${f.id === activeFilter ? ' is-active' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(f.id === activeFilter),
            dataset: { filter: f.id },
            onClick: () => applyFilter(f.id),
          },
          [el('span', { text: f.label }), el('em', { text: `0${f.count}`.slice(-2) })],
        ),
      );
    });
  }

  // More on GitHub archive band
  const moreGithub = document.getElementById('moreGithub');
  if (moreGithub) {
    MORE_GITHUB.forEach((item) => {
      moreGithub.appendChild(
        el(
          'a',
          {
            class: 'github-chip',
            href: item.url,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          [el('span', { text: item.title }), el('small', { text: item.tag })],
        ),
      );
    });
  }

  // Editorial "How I Ship" AI Native Process Strip (Electric Blue Chapter)
  const processStrip = document.getElementById('processStrip');
  if (processStrip) {
    WORKFLOW_STEPS.forEach((step, idx) => {
      processStrip.appendChild(
        el('article', { class: 'process-step reveal', dataset: { delay: idx * 70 } }, [
          el('span', { class: 'process-num', text: `${step.num} / STEP` }),
          el('h3', { text: step.title }),
          el('p', { text: step.desc }),
        ]),
      );
    });
  }

  // Interview Safe Curated Skills Matrix (Electric Blue Chapter)
  const skillsMatrix = document.getElementById('skillsMatrix');
  if (skillsMatrix) {
    SKILLS.forEach((mod) => {
      const headKids = [el('h4', { text: mod.group })];
      if (mod.note) headKids.push(el('span', { class: 'skill-group-note', text: mod.note }));
      skillsMatrix.appendChild(
        el('div', { class: 'skill-row' }, [
          el('div', { class: 'skill-group-head' }, headKids),
          el('div', { class: 'skill-chips' }, mod.items.map((item) => el('span', { text: item }))),
        ]),
      );
    });
  }

  // Editorial Ruled Services List
  const servicesList = document.getElementById('servicesList');
  if (servicesList) {
    SERVICES.forEach((svc, i) => {
      servicesList.appendChild(
        el('article', { class: 'service-row reveal', dataset: { delay: (i % 2) * 65 } }, [
          el('span', { class: 'service-num', text: svc.num }),
          el('div', {}, [
            el('h3', { text: svc.title }),
            el('p', { text: svc.desc }),
          ]),
        ]),
      );
    });
  }

  // About & Impact Strip (Warm Paper Chapter)
  const aboutLead = document.getElementById('aboutLead');
  if (aboutLead) aboutLead.textContent = PROFILE.aboutLead;
  const aboutBody = document.getElementById('aboutBody');
  if (aboutBody) PROFILE.aboutParagraphs.forEach((p) => aboutBody.appendChild(el('p', { text: p })));
  const impactStrip = document.getElementById('impactStrip');
  if (impactStrip) {
    PROFILE.stats.forEach((st) => {
      impactStrip.appendChild(
        el('div', { class: 'impact-cell' }, [
          el('strong', { text: st.value }),
          el('span', { text: st.label }),
        ]),
      );
    });
  }
  const terminalCode = document.getElementById('terminalCode');
  if (terminalCode) {
    terminalCode.textContent = `$ cat profile.json\n${JSON.stringify(
      {
        name: PROFILE.name,
        role: PROFILE.role,
        workflow: 'Vibe Coding with Human Verified Code',
        location: PROFILE.location,
        experience: '1+ year',
        projects: '10+ live',
        stack: ['Shopify Liquid', 'React', 'Laravel', 'WordPress', 'SEO'],
        status: 'Available for hire',
      },
      null,
      2,
    )}`;
  }

  motion.observeReveals();
}

function initNavigation() {
  const burger = document.getElementById('navBurger');
  const drawer = document.getElementById('mobileDrawer');
  const closeDrawer = () => {
    burger?.classList.remove('open');
    drawer?.classList.remove('open');
    burger?.setAttribute('aria-expanded', 'false');
    drawer?.setAttribute('aria-hidden', 'true');
  };

  burger?.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
    drawer.setAttribute('aria-hidden', String(!isOpen));
  });

  const scrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
    if (!id) return;
    e.preventDefault();
    closeDrawer();
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: scrollBehavior });
      return;
    }
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
  });
}

function boot() {
  initHeroTesseract();
  initForgedSwordCursor();
  const birds = initSignatureBirds();
  const motion = initMotion({ onCurtainLift: () => birds.triggerEntrance() });
  const drawer = createDrawerController();
  renderPortfolio(motion, drawer);
  enhanceVenomButtons(document);
  initNavigation();
  initContactForm();
}

boot();
