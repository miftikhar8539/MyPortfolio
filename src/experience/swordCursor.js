// Permanent Full Portfolio Forged Molten Sword Cursor + Flying "Bhatti" Sparks System.
// Enabled strictly on desktop fine pointer devices (width >= 920px, not reduced motion).
// Always visible across every section; intensifies glow, scale, and sparks on interactive hover;
// emits crisp spark micro burst on click; hides cleanly on window leave; disabled on touch/mobile.

const SVG_NS = 'http://www.w3.org/2000/svg';
const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], .work-row-trigger, #heroName, .dual-marquee, .filter-btn, .github-chip, .process-step, .service-row, .skill-row, select, [data-cursor]';
const TEXT_INPUT_SELECTOR = 'input[type="text"], input[type="email"], textarea';

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function buildForgedSwordSVG() {
  // Razor sharp tip anchored right at (2, 2) so hotspot aligns 1:1 with (clientX, clientY)
  const svg = svgEl('svg', { viewBox: '0 0 84 84', fill: 'none' });
  const defs = svgEl('defs');

  // Hammered Damascus steel spine gradient
  const spineGrad = svgEl('linearGradient', { id: 'forgeSpine', x1: '3', y1: '3', x2: '58', y2: '58', gradientUnits: 'userSpaceOnUse' });
  spineGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#4c433d' }),
    svgEl('stop', { offset: '30%', 'stop-color': '#26211e' }),
    svgEl('stop', { offset: '64%', 'stop-color': '#3a322d' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#171311' }),
  );

  // Superheated molten cutting edge (white hot tip -> fiery amber -> deep forge orange)
  const moltenGrad = svgEl('linearGradient', { id: 'forgeEdge', x1: '2', y1: '2', x2: '56', y2: '56', gradientUnits: 'userSpaceOnUse' });
  moltenGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#FFF8DC' }),
    svgEl('stop', { offset: '26%', 'stop-color': '#FFD166' }),
    svgEl('stop', { offset: '58%', 'stop-color': '#FF8C24' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#E83B0A' }),
  );

  // Hand forged iron/bronze guard
  const guardGrad = svgEl('linearGradient', { id: 'forgeGuard', x1: '44', y1: '62', x2: '64', y2: '42', gradientUnits: 'userSpaceOnUse' });
  guardGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#2b2420' }),
    svgEl('stop', { offset: '50%', 'stop-color': '#7e5e48' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#211b18' }),
  );

  defs.append(spineGrad, moltenGrad, guardGrad);
  svg.appendChild(defs);

  // Superheated molten cutting bevel
  svg.appendChild(
    svgEl('path', {
      class: 'sword-molten-edge',
      d: 'M2 2 L23 11 L58 46 L52 52 L46 58 L11 23 Z',
      fill: 'url(#forgeEdge)',
    }),
  );

  // Dark hammered Damascus steel core ridge
  svg.appendChild(
    svgEl('path', {
      d: 'M6 6 L21.5 14 L54.5 47 L47 54.5 L14 21.5 Z',
      fill: 'url(#forgeSpine)',
    }),
  );

  // Molten fuller ridge glint down center spine
  svg.appendChild(
    svgEl('path', {
      d: 'M7.5 7.5 L49 49',
      stroke: '#FFC46B',
      'stroke-width': '1.25',
      'stroke-linecap': 'round',
      'stroke-opacity': '0.84',
    }),
  );

  // White hot razor tip highlight right at click hotspot (2, 2)
  svg.appendChild(
    svgEl('path', {
      d: 'M2 2 L15 9.5 L9.5 15 Z',
      fill: '#FFF8DC',
      'fill-opacity': '0.94',
    }),
  );

  // Forged crossguard angled perpendicular to blade
  svg.appendChild(
    svgEl('path', {
      d: 'M41 62 L62 41 L66 45 L45 66 Z',
      fill: 'url(#forgeGuard)',
      stroke: '#FF8C24',
      'stroke-width': '0.75',
      'stroke-opacity': '0.6',
    }),
  );

  // Wrapped dark hilt & pommel
  svg.appendChild(
    svgEl('path', {
      d: 'M55 59 L59 55 L73 69 L69 73 Z',
      fill: '#1e1916',
      stroke: '#5e4d41',
      'stroke-width': '0.8',
    }),
  );
  svg.appendChild(
    svgEl('circle', {
      cx: '73.5',
      cy: '73.5',
      r: '3.6',
      fill: '#342c27',
      stroke: '#FF7A29',
      'stroke-width': '1',
    }),
  );

  return svg;
}

export function initForgedSwordCursor() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const swordHost = document.getElementById('swordCursor');
  const sparkCanvas = document.getElementById('sparkCanvas');

  if (reduced || !finePointer || !swordHost || !sparkCanvas) return;

  swordHost.appendChild(buildForgedSwordSVG());
  const ctx = sparkCanvas.getContext('2d');
  if (!ctx) return;

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let W = window.innerWidth;
  let H = window.innerHeight;

  // Sword motion state (declared before resize so TDZ is impossible on narrow viewports)
  let mx = -200;
  let my = -200;
  let sx = -200;
  let sy = -200;
  let prevMx = -200;
  let prevMy = -200;
  let tilt = 0;
  let visible = false;
  let isHot = false;
  let overText = false;
  let seenPointer = false;
  let rafId = 0;
  let lastNow = performance.now();
  let sizzleAcc = 0;

  // Molten spark particle pool
  const sparks = [];
  const MAX_SPARKS = 160;

  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    sparkCanvas.width = Math.round(W * DPR);
    sparkCanvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (W < 920) setVisible(false);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function emitSparks(x, y, count, speedScale = 1, burst = false) {
    if (W < 920) return;
    for (let i = 0; i < count; i++) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      const along = burst ? Math.random() * 8 : 4 + Math.random() * 24;
      const side = Math.random() < 0.5 ? -1 : 1;
      const ox = x + along * 0.72 + side * (1.8 + Math.random() * 2);
      const oy = y + along * 0.72 - side * (1.8 + Math.random() * 2);

      // Tangential outward spray off both blade bevels
      const baseAngle = burst
        ? Math.random() * Math.PI * 2
        : (side > 0 ? -Math.PI * 0.25 : Math.PI * 0.75) + (Math.random() - 0.5) * 0.9;
      const speed = (burst ? 115 + Math.random() * 235 : 48 + Math.random() * 135) * speedScale;

      sparks.push({
        x: ox,
        y: oy,
        px: ox,
        py: oy,
        vx: Math.cos(baseAngle) * speed,
        vy: Math.sin(baseAngle) * speed - (burst ? 36 : 20),
        life: 0,
        maxLife: burst ? 0.34 + Math.random() * 0.34 : 0.22 + Math.random() * 0.28,
        width: burst ? 1.4 + Math.random() * 1.4 : 0.95 + Math.random() * 1.1,
      });
    }
    ensureLoop();
  }

  function setVisible(on) {
    if (W < 920) on = false;
    if (on === visible) return;
    visible = on;
    swordHost.classList.toggle('is-visible', visible);
    document.body.classList.toggle('sword-on', visible);
    if (visible) ensureLoop();
  }

  function setHot(hot, textField) {
    if (hot !== isHot) {
      isHot = hot;
      swordHost.classList.toggle('is-hot', isHot);
      if (isHot && visible) emitSparks(mx, my, 4, 0.9, false);
    }
    if (textField !== overText) {
      overText = textField;
      swordHost.classList.toggle('is-text', overText);
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || W < 920) {
      setVisible(false);
      return;
    }
    prevMx = mx;
    prevMy = my;
    mx = e.clientX;
    my = e.clientY;
    if (!seenPointer) {
      seenPointer = true;
      sx = mx;
      sy = my;
      prevMx = mx;
      prevMy = my;
    }

    setVisible(true);

    const textField = !!e.target?.closest?.(TEXT_INPUT_SELECTOR);
    const overInteractive = !textField && !!e.target?.closest?.(INTERACTIVE_SELECTOR);
    setHot(overInteractive, textField);

    const dist = Math.hypot(mx - prevMx, my - prevMy);
    if (!textField && dist > (isHot ? 3.2 : 6.5)) {
      const count = isHot
        ? Math.min(4, Math.max(1, Math.floor(dist / 6.5)))
        : Math.min(2, Math.max(1, Math.floor(dist / 14)));
      emitSparks(mx, my, count, isHot ? Math.min(1.5, 0.72 + dist * 0.025) : Math.min(1.1, 0.55 + dist * 0.015), false);
    }
    ensureLoop();
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || W < 920) return;
    if (!e.target?.closest?.(TEXT_INPUT_SELECTOR)) {
      emitSparks(e.clientX, e.clientY, isHot ? 16 : 10, isHot ? 1.15 : 0.9, true);
    }
  }, { passive: true });

  document.documentElement.addEventListener('mouseenter', (e) => {
    if (W >= 920 && seenPointer) {
      mx = sx = e.clientX;
      my = sy = e.clientY;
      setVisible(true);
    }
  });
  document.documentElement.addEventListener('mouseleave', () => {
    setVisible(false);
    setHot(false, false);
  });
  window.addEventListener('blur', () => {
    setVisible(false);
    setHot(false, false);
  });

  function tick(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;

    if (visible) {
      // Snappy pinpoint tracking (zero mushy feel) + subtle velocity tilt
      const dx = mx - sx;
      const dy = my - sy;
      sx += dx * Math.min(1, dt * 36);
      sy += dy * Math.min(1, dt * 36);
      if (Math.abs(dx) < 0.15) sx = mx;
      if (Math.abs(dy) < 0.15) sy = my;

      const targetTilt = Math.max(-13, Math.min(13, dx * 0.42 - dy * 0.16));
      tilt += (targetTilt - tilt) * Math.min(1, dt * 16);
      swordHost.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;

      // Subtle continuous ember sizzle when poised over interactive targets
      if (isHot && !overText) {
        sizzleAcc += dt;
        if (sizzleAcc > 0.15) {
          sizzleAcc = 0;
          emitSparks(sx, sy, 1, 0.65, false);
        }
      }
    }

    // Render sparks with blackbody heat cooling & ember trails
    ctx.clearRect(0, 0, W, H);
    if (sparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        p.px = p.x;
        p.py = p.y;
        p.vx *= Math.exp(-2.8 * dt);
        p.vy = p.vy * Math.exp(-1.6 * dt) + 275 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const k = p.life / p.maxLife;
        const alpha = (1 - k) * (1 - k * 0.4);
        const r = 255;
        const g = Math.max(24, Math.round(k < 0.28 ? 246 - k * 140 : k < 0.65 ? 206 - (k - 0.28) * 320 : 88 - (k - 0.65) * 160));
        const b = Math.max(8, Math.round(k < 0.24 ? 210 - k * 760 : 24));

        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
        ctx.lineWidth = p.width * (1 - k * 0.55);
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        if (k < 0.42) {
          ctx.fillStyle = `rgba(255,250,224,${((1 - k / 0.42) * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.width * 0.58, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const stillMoving = visible && (Math.abs(mx - sx) > 0.2 || Math.abs(my - sy) > 0.2 || Math.abs(tilt) > 0.1 || isHot);
    if (stillMoving || sparks.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function ensureLoop() {
    if (!rafId) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }
}
