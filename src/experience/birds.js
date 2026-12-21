// Signature GPU-Accelerated 2-Birds Editorial Vector Animation System.
// Minimalist origami-swallow SVG silhouettes (#ffffff + subtle #ff7e42 wing accent).
// Lifecycle:
//   1. Fast Entrance Swoop (~1.35s) across viewport -> lands smoothly on Hero Name.
//   2. Perched State: precisely anchored on top of Hero Name letters (#perchA, #perchB)
//      with subtle idle breathing/head-tilt micro-motion (tracks resize & scroll cleanly).
//   3. Hover (desktop) or Tap (mobile) on Hero Name -> lifts off, flaps & glides along
//      graceful organic Bezier arcs around the viewport (~4.0s).
//   4. Smooth Disappear: scales & fades cleanly out near viewport edges.
//   5. Automatic Return Loop: after ~5.2s calm pause, swoops back in from off-screen
//      and lands gently back on top of Hero Name.
// Zero innerHTML (pure createElementNS), pointer-events: none, 60fps transform/opacity only.

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function createBirdNode(variant) {
  const wrap = document.createElement('div');
  wrap.className = `bird-actor bird-${variant}`;

  const svg = svgEl('svg', { viewBox: '0 0 44 32', fill: 'none' });
  const bodyWrap = svgEl('g', { class: 'bird-body-wrap' });

  // Far wing (warm parchment depth visible over Obsidian Forge, Paper, and Blue)
  const wingFar = svgEl('g', { class: 'bird-wing-far' });
  wingFar.appendChild(svgEl('path', { d: 'M21 16 L8 5 L15 17 Z', fill: '#CFC3B4' }));

  // Sleek editorial geometric swallow body & forked tail (Ivory #F4ECE1)
  const body = svgEl('path', {
    d: 'M7 22 L17 17 L27 14 L34 12 L39 14 L34 16 L28 21 L18 22 L10 25 L14 21 Z',
    fill: '#F4ECE1',
  });

  // Subtle forged molten ember beak
  const beak = svgEl('path', { d: 'M34 12 L40 13.5 L34.5 15.2 Z', fill: '#FF8A3D' });

  // Near wing (ivory silhouette + forged ember #FF6A24 tip accent)
  const wingNear = svgEl('g', { class: 'bird-wing-near' });
  wingNear.appendChild(svgEl('path', { d: 'M22 17 L10 3 L26 11 Z', fill: '#F4ECE1' }));
  wingNear.appendChild(svgEl('path', { d: 'M15 9 L10 3 L19 7.8 Z', fill: '#FF6A24' }));

  bodyWrap.append(wingFar, body, beak, wingNear);
  svg.appendChild(bodyWrap);
  wrap.appendChild(svg);
  return wrap;
}

function cubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}

export function initSignatureBirds() {
  const layer = document.getElementById('birdsLayer');
  const heroName = document.getElementById('heroName');
  const perchA = document.getElementById('perchA');
  const perchB = document.getElementById('perchB');
  if (!layer || !heroName || !perchA || !perchB) return { triggerEntrance() {} };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const birdA = createBirdNode('a');
  const birdB = createBirdNode('b');
  layer.append(birdA, birdB);

  // State machine: 'hidden' | 'entrance' | 'perched' | 'flying' | 'away' | 'returning'
  let phase = 'hidden';
  let phaseStart = 0;
  let awayTimer = 0;
  let rafId = 0;
  let flightSegmentsA = [];
  let flightSegmentsB = [];

  function getPerchCoords() {
    const rA = perchA.getBoundingClientRect();
    const rB = perchB.getBoundingClientRect();
    const compact = window.innerWidth <= 640;
    return {
      a: { x: rA.left + rA.width * 0.48, y: rA.top + (compact ? -4 : 1) },
      b: { x: rB.left + rB.width * 0.56, y: rB.top + (compact ? -1 : 4) },
    };
  }

  function applyTransform(node, x, y, angleDeg, flipX, scale = 1, opacity = 1) {
    node.style.opacity = opacity.toFixed(3);
    node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(flipX ? -scale : scale).toFixed(3)}, ${scale.toFixed(3)}) rotate(${angleDeg.toFixed(1)}deg)`;
  }

  function setClassState(mode) {
    const flying = mode === 'entrance' || mode === 'flying' || mode === 'returning';
    const perched = mode === 'perched';
    [birdA, birdB].forEach((b) => {
      b.classList.toggle('is-flying', flying);
      b.classList.toggle('is-perched', perched);
    });
  }

  function samplePath(segments, t) {
    const total = segments.length;
    const scaled = Math.min(Math.max(t, 0), 0.9999) * total;
    const idx = Math.floor(scaled);
    const localT = scaled - idx;
    const [p0, p1, p2, p3] = segments[idx];
    const pos = cubicBezier(p0, p1, p2, p3, localT);
    const nextPos = cubicBezier(p0, p1, p2, p3, Math.min(localT + 0.025, 1));
    const dx = nextPos.x - pos.x;
    const dy = nextPos.y - pos.y;
    const flipX = dx < -0.15;
    const rawAngle = Math.atan2(dy, Math.abs(dx) + 0.001) * (180 / Math.PI);
    const angle = Math.max(-32, Math.min(32, rawAngle));
    return { x: pos.x, y: pos.y, angle, flipX };
  }

  function buildEntrancePaths() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const p = getPerchCoords();
    flightSegmentsA = [
      [
        { x: -70, y: H * 0.34 },
        { x: W * 0.34, y: H * 0.06 },
        { x: W * 0.64, y: H * 0.36 },
        { x: p.a.x, y: p.a.y },
      ],
    ];
    flightSegmentsB = [
      [
        { x: W + 70, y: H * 0.16 },
        { x: W * 0.62, y: H * 0.04 },
        { x: W * 0.28, y: H * 0.24 },
        { x: p.b.x, y: p.b.y },
      ],
    ];
  }

  function buildHoverFlightPaths() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const p = getPerchCoords();
    // Bird A sweeps upward-right, banks smoothly across mid-screen, then exits upper-right
    flightSegmentsA = [
      [
        p.a,
        { x: p.a.x + W * 0.18, y: Math.max(40, p.a.y - 130) },
        { x: W * 0.72, y: H * 0.18 },
        { x: W * 0.76, y: H * 0.48 },
      ],
      [
        { x: W * 0.76, y: H * 0.48 },
        { x: W * 0.68, y: H * 0.74 },
        { x: W * 0.24, y: H * 0.56 },
        { x: W + 90, y: H * 0.22 },
      ],
    ];
    // Bird B lifts left-upward, arcs gracefully across the canvas, then exits upper-left
    flightSegmentsB = [
      [
        p.b,
        { x: Math.max(20, p.b.x - W * 0.16), y: Math.max(36, p.b.y - 110) },
        { x: W * 0.24, y: H * 0.42 },
        { x: W * 0.54, y: H * 0.64 },
      ],
      [
        { x: W * 0.54, y: H * 0.64 },
        { x: W * 0.82, y: H * 0.78 },
        { x: W * 0.46, y: H * 0.22 },
        { x: -90, y: H * 0.16 },
      ],
    ];
  }

  function buildReturnPaths() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const p = getPerchCoords();
    flightSegmentsA = [
      [
        { x: -80, y: H * 0.18 },
        { x: W * 0.22, y: H * 0.05 },
        { x: p.a.x - 90, y: Math.max(20, p.a.y - 80) },
        p.a,
      ],
    ];
    flightSegmentsB = [
      [
        { x: W + 80, y: H * 0.24 },
        { x: W * 0.68, y: H * 0.06 },
        { x: p.b.x + 110, y: Math.max(20, p.b.y - 95) },
        p.b,
      ],
    ];
  }

  function landOnPerch() {
    phase = 'perched';
    setClassState('perched');
    updatePerchedPositions();
  }

  function updatePerchedPositions() {
    if (phase !== 'perched') return;
    const p = getPerchCoords();
    // Fade gently if hero name scrolls out of viewport so birds never float awkwardly over footer
    const visible = p.a.y > -20 && p.a.y < window.innerHeight + 20;
    const op = visible ? 1 : 0;
    applyTransform(birdA, p.a.x, p.a.y, -4, false, 0.92, op);
    applyTransform(birdB, p.b.x, p.b.y, 3, true, 0.82, op);
  }

  function triggerFlight() {
    if (reduced || phase !== 'perched') return;
    clearTimeout(awayTimer);
    buildHoverFlightPaths();
    phase = 'flying';
    phaseStart = performance.now();
    setClassState('flying');
    ensureLoop();
  }

  function triggerReturn() {
    if (reduced || phase !== 'away') return;
    buildReturnPaths();
    phase = 'returning';
    phaseStart = performance.now();
    setClassState('returning');
    ensureLoop();
  }

  function tick(now) {
    if (phase === 'entrance') {
      const dur = 1120; // crisp fast swoop right as curtain lifts (~1.5s total with curtain)
      const pLive = getPerchCoords();
      flightSegmentsA[0][3] = pLive.a;
      flightSegmentsB[0][3] = pLive.b;
      const raw = Math.min((now - phaseStart) / dur, 1);
      const tA = easeOutQuart(raw);
      const tB = easeOutQuart(Math.max(0, Math.min(1, (raw - 0.08) / 0.92)));
      const sA = samplePath(flightSegmentsA, tA);
      const sB = samplePath(flightSegmentsB, tB);
      applyTransform(birdA, sA.x, sA.y, sA.angle * (1 - raw * 0.8), sA.flipX, 0.92 + (1 - raw) * 0.25, Math.min(1, raw * 4));
      applyTransform(birdB, sB.x, sB.y, sB.angle * (1 - raw * 0.8), raw > 0.85 ? true : sB.flipX, 0.82 + (1 - raw) * 0.24, Math.min(1, raw * 4));
      if (raw >= 1) {
        landOnPerch();
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
      return;
    }

    if (phase === 'flying') {
      const dur = 4000;
      const raw = Math.min((now - phaseStart) / dur, 1);
      const tA = easeInOutCubic(raw);
      const tB = easeInOutCubic(Math.min(1, raw * 1.04));
      const sA = samplePath(flightSegmentsA, tA);
      const sB = samplePath(flightSegmentsB, tB);
      // Smooth disappear over final 22% of flight
      const fade = raw > 0.78 ? Math.max(0, 1 - (raw - 0.78) / 0.22) : 1;
      const scaleA = 0.96 * (0.55 + fade * 0.45);
      const scaleB = 0.86 * (0.55 + fade * 0.45);
      applyTransform(birdA, sA.x, sA.y, sA.angle, sA.flipX, scaleA, fade);
      applyTransform(birdB, sB.x, sB.y, sB.angle, sB.flipX, scaleB, fade);
      if (raw >= 1) {
        phase = 'away';
        setClassState('away');
        birdA.style.opacity = '0';
        birdB.style.opacity = '0';
        rafId = 0;
        // Calm pause (~5.2s) before smooth automatic return
        awayTimer = window.setTimeout(triggerReturn, 5200);
        return;
      }
      rafId = requestAnimationFrame(tick);
      return;
    }

    if (phase === 'returning') {
      const dur = 1650;
      const pLive = getPerchCoords();
      flightSegmentsA[0][3] = pLive.a;
      flightSegmentsB[0][3] = pLive.b;
      const raw = Math.min((now - phaseStart) / dur, 1);
      const tA = easeOutQuart(raw);
      const tB = easeOutQuart(Math.max(0, Math.min(1, (raw - 0.09) / 0.91)));
      const sA = samplePath(flightSegmentsA, tA);
      const sB = samplePath(flightSegmentsB, tB);
      const fadeIn = Math.min(1, raw * 3.5);
      applyTransform(birdA, sA.x, sA.y, sA.angle * (1 - raw), sA.flipX, 0.92, fadeIn);
      applyTransform(birdB, sB.x, sB.y, sB.angle * (1 - raw), raw > 0.82 ? true : sB.flipX, 0.82, fadeIn);
      if (raw >= 1) {
        landOnPerch();
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
      return;
    }

    rafId = 0;
  }

  function ensureLoop() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  // Hover on desktop, tap on mobile
  heroName.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') triggerFlight();
  });
  heroName.addEventListener('click', () => triggerFlight());

  window.addEventListener('scroll', updatePerchedPositions, { passive: true });
  window.addEventListener('resize', updatePerchedPositions, { passive: true });

  // Initially hidden until entrance curtain lifts
  birdA.style.opacity = '0';
  birdB.style.opacity = '0';

  return {
    triggerEntrance() {
      if (reduced) {
        landOnPerch();
        return;
      }
      // Slight delay so hero letters are settled at exact bounding coordinates for landing
      window.setTimeout(() => {
        buildEntrancePaths();
        phase = 'entrance';
        phaseStart = performance.now();
        setClassState('entrance');
        ensureLoop();
      }, 140);
    },
    getState: () => phase,
  };
}
