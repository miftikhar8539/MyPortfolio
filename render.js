// Small HTML templates. They run once, during the build.
import name from './src/name.json' with { type: 'json' };
import { LINKS, PROJECTS, SERVICES, SHOPS, SKILLS } from './content.js';

const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const out = (href, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${href}" target="_blank" rel="noopener">${label}</a>`;

const half = (path) => `<svg class="name" viewBox="-86 -26.43 172 52.86" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;

const shot = (id, [alt, line], i) => {
  const file = `/work/${id}-${i + 1}`;
  return `<figure class="shot" data-shot="${i}">
          <picture>
            <source media="(max-width: 799px) and (max-aspect-ratio: 13/10), (max-aspect-ratio: 9/10)" type="image/avif" srcset="${file}-phone.avif" width="780" height="1000">
            <source type="image/avif" srcset="${file}-960.avif 960w, ${file}.avif 1600w" sizes="62vw" width="1600" height="1000">
            <img src="${file}-960.webp" alt="${esc(alt)}" width="960" height="600" loading="lazy" decoding="async">
          </picture>
          <figcaption>${esc(line)}</figcaption>
        </figure>`;
};

const scene = (p) => `<article class="scene" data-scene="${p.id}" aria-labelledby="${p.id}-name">
      <div class="bill">
        <h3 id="${p.id}-name">${p.name}</h3>
        <p class="line">${esc(p.line)}</p>
        <p class="made">${p.made}</p>
        <p class="acts">${out(p.live, `Open ${p.name}`, 'btn')}${p.code ? out(p.code, 'See the code', 'link') : ''}</p>
      </div>
      <div class="screen">
        ${p.shots.map((s, i) => shot(p.id, s, i)).join('\n        ')}
      </div>
    </article>`;

const frame = ([id, title, text, href]) => {
  const inner = `<picture><source type="image/avif" srcset="/shops/${id}.avif"><img src="/shops/${id}.webp" alt="Start page of ${esc(title)}" width="880" height="550" loading="lazy" decoding="async" draggable="false"></picture>
          <span class="shop">${esc(title)}</span><span class="kind">${esc(text)}</span>`;
  return `<li class="frame">${href ? `<a href="${href}" target="_blank" rel="noopener" draggable="false">${inner}</a>` : `<div>${inner}</div>`}</li>`;
};

const service = (s, i) => `<details class="row" name="service"${i ? '' : ' open'}>
        <summary><h3>${esc(s.name)}</h3><span class="sign" aria-hidden="true"></span></summary>
        <div class="fold"><p>${esc(s.text)}</p><ul>${s.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </details>`;

export const PARTS = {
  first: [...'MUHAMMAD'].map((x) => `<span>${x}</span>`).join(''),
  upper: half(name.upper),
  lower: half(name.lower),
  scenes: PROJECTS.map(scene).join('\n    '),
  chapters: PROJECTS.map((p) => `<li><a href="#${p.id}" data-chapter="${p.id}"><span>${p.name}</span><i></i></a></li>`).join(''),
  marks: PROJECTS.map((p) => `<span class="mark" id="${p.id}"></span>`).join(''),
  shops: SHOPS.map(frame).join('\n        '),
  services: SERVICES.map(service).join('\n      '),
  skills: SKILLS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''),
  links: LINKS.map(([k, v]) => `<li>${out(v, k)}</li>`).join(''),
  sameAs: JSON.stringify(LINKS.map(([, v]) => v)),
};

export const fill = (html) => html.replace(/<!--\s*part:(\w+)\s*-->|"part:(\w+)"/g, (all, a, b) => PARTS[a || b] ?? all);
