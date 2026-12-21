import { el, clearNode } from '../utils/dom.js';
import { enhanceVenomButtons } from './venomButtons.js';

// XSS safe full height Case Study Drawer (Obsidian Forge & Ivory Editorial Print).
// Strictly zero dashes in visible copy.

export function createDrawerController() {
  const backdrop = document.getElementById('projectDrawer');
  const content = document.getElementById('drawerContent');
  const kicker = document.getElementById('drawerKicker');
  const closeBtn = document.getElementById('drawerClose');
  let lastFocused = null;

  function close() {
    if (!backdrop.classList.contains('is-open')) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    lastFocused?.focus?.();
  }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) close();
  });

  function openProject(project) {
    lastFocused = document.activeElement;
    clearNode(content);
    if (kicker) kicker.textContent = `CASE STUDY · ${project.index}`;

    const shotWrap = el('div', { class: 'drawer-shot' });
    if (project.shot) {
      shotWrap.appendChild(
        el('img', {
          src: project.shot,
          alt: `${project.title} live website preview`,
          loading: 'eager',
          decoding: 'async',
        }),
      );
    } else {
      shotWrap.appendChild(
        el('div', { class: 'app-poster' }, [
          el('span', { class: 'app-poster-badge', text: project.categoryLabel }),
          el('div', { class: 'app-poster-title', text: project.title }),
          el('div', { class: 'app-poster-sub', text: `${project.tags.join(' · ')} · ${project.domain}` }),
        ]),
      );
    }

    const actions = [];
    if (project.live) {
      actions.push(
        el('a', {
          class: 'btn btn-forge',
          href: project.live,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: 'Visit Live Site ↗',
        }),
      );
    }
    if (project.github) {
      actions.push(
        el('a', {
          class: project.live ? 'btn btn-ivory' : 'btn btn-forge',
          href: project.github,
          target: '_blank',
          rel: 'noopener noreferrer',
          text: 'View on GitHub ↗',
        }),
      );
    }

    const body = el('div', { class: 'drawer-body' }, [
      el('div', { class: 'drawer-badges' }, [
        el('span', { class: 'drawer-badge', text: project.categoryLabel }),
        el('span', { class: 'drawer-badge drawer-badge-ivory', text: project.collab }),
        el('span', { class: 'drawer-badge drawer-badge-muted', text: project.region }),
      ]),
      el('h3', { id: 'drawerTitle', text: project.title }),
      el('p', { text: project.summary }),
      el('div', { class: 'drawer-tags' }, project.tags.map((t) => el('span', { text: t }))),
      el('div', { class: 'drawer-actions' }, actions),
    ]);

    content.appendChild(shotWrap);
    content.appendChild(body);
    enhanceVenomButtons(content);
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    closeBtn.focus();
  }

  return { openProject, close };
}
