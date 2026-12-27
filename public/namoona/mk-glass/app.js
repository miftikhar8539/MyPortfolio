(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var PHONE = '923042000025';
  var CUT = 0.8;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function el(name, attrs, kids) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { if (k) n.appendChild(k); });
    return n;
  }
  function path(d, cls) { return el('path', { d: d, 'class': cls }); }
  function rect(x, y, w, h, cls) { return el('rect', { x: x, y: y, width: w, height: h, 'class': cls }); }
  function r1(n) { return Math.round(n * 10) / 10; }

  /* ---------- Hero: the reflection slides when you move, as on a real mirror wall ---------- */

  function heroMirror() {
    var scene = document.getElementById('m-move');
    var hero = document.getElementById('top');
    if (!scene || !hero || calm.matches) return;

    var shift = 0, goal = 0, busy = false, start = null;
    function put(v) { scene.setAttribute('transform', 'translate(' + r1(v) + ' ' + r1(v * 0.3) + ')'); }

    function follow() {
      shift += (goal - shift) * 0.09;
      if (Math.abs(goal - shift) < 0.4) { shift = goal; busy = false; } else { requestAnimationFrame(follow); }
      put(shift);
    }
    function to(v) {
      goal = v;
      if (!busy && start === 'done') { busy = true; requestAnimationFrame(follow); }
    }
    function opening(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / 2200, 1);
      shift = 640 * t * Math.pow(1 - t, 3);
      put(shift);
      if (t < 1) requestAnimationFrame(opening);
      else { start = 'done'; shift = 0; if (goal) to(goal); }
    }
    requestAnimationFrame(opening);

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      hero.addEventListener('pointermove', function (e) {
        to((0.5 - e.clientX / window.innerWidth) * 190);
      }, { passive: true });
      hero.addEventListener('pointerleave', function () { to(0); });
    } else {
      window.addEventListener('scroll', function () {
        if (window.scrollY < window.innerHeight) to(window.scrollY * 0.3);
      }, { passive: true });
    }
  }

  /* ---------- Chooser ---------- */

  var OPTIONS = {
    place: { kitchen: 'Kitchen cabinet front', wall: 'Mirror wall' },
    glass: {
      clear: 'saaf sheesha', frosted: 'frosted sheesha',
      tint: 'black tint sheesha', diamond: 'diamond pattern wala mirror'
    },
    frame: { black: 'black frame', silver: 'silver frame', gold: 'gold frame' },
    light: { on: 'light ke saath', off: 'baghair light' },
    panels: { 2: '2 panel', 3: '3 panel', 4: '4 panel', 5: '5 panel' }
  };
  var DEFAULTS = { place: 'kitchen', glass: 'clear', frame: 'black', light: 'on', panels: '4' };

  var form = document.getElementById('chooser');
  var svg = document.getElementById('drawing');
  var msg = document.getElementById('msg');
  var send = document.getElementById('send');

  function read() {
    var c = {};
    Object.keys(OPTIONS).forEach(function (k) {
      var on = form.querySelector('input[name="' + k + '"]:checked');
      var v = on ? on.value : '';
      c[k] = Object.prototype.hasOwnProperty.call(OPTIONS[k], v) ? v : DEFAULTS[k];
    });
    c.size = document.getElementById('size').value
      .replace(/[^\p{L}\p{N} .,x×*'"\/()+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return c;
  }

  function words(c) {
    return [
      OPTIONS.place[c.place], OPTIONS.glass[c.glass], OPTIONS.frame[c.frame],
      OPTIONS.panels[c.panels], OPTIONS.light[c.light]
    ].join(', ');
  }

  /* Cut diamonds: four bevel faces as single paths, and a flat centre per piece
     that gives back its own slightly shifted bit of the room. */
  function diamondDefs(tw, th) {
    var a = tw / 2 * CUT, b = th / 2 * CUT, back = room();
    back.setAttribute('id', 'c-room');
    return [
      el('clipPath', { id: 'c-cut' }, [path('M0 ' + r1(-b) + 'L' + r1(a) + ' 0 0 ' + r1(b) + ' ' + r1(-a) + ' 0z', '')]),
      back
    ];
  }
  function diamonds(x0, y0, w, h, tw, th) {
    var faces = ['', '', '', ''], a = tw / 2, b = th / 2;
    var g = el('g', {}, [rect(x0, y0, w, h, 'd-back')]), flats = el('g', {});
    var ni = Math.ceil(w / tw) + 1, nj = Math.ceil(h / th / 2) + 1;
    var ia = a * CUT, ib = b * CUT, da = a - ia;
    for (var i = -ni; i <= ni; i++) {
      for (var j = -nj; j <= nj; j++) {
        var x = r1(x0 + w / 2 + i * a), y = r1(y0 + h / 2 + j * th + (i % 2 ? b : 0));
        if (x <= x0 - a || x >= x0 + w + a || y <= y0 - b || y >= y0 + h + b) continue;
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (s, n) {
          faces[n] += 'M' + x + ' ' + r1(y - s[1] * b) + 'l' + r1(s[0] * a) + ' ' + r1(s[1] * b) +
            'h' + r1(-s[0] * da) + 'L' + x + ' ' + r1(y - s[1] * ib) + 'z';
        });
        var jx = ((i * 7 + j * 13 + 90) % 5 - 2) * 17, jy = ((i * 5 + j * 11 + 90) % 7 - 3) * 12;
        flats.appendChild(el('g', { transform: 'translate(' + x + ' ' + y + ')', 'clip-path': 'url(#c-cut)' }, [
          el('use', { href: '#c-room', x: r1(-x + jx), y: r1(-y + jy) })
        ]));
      }
    }
    faces.forEach(function (d, n) { g.appendChild(path(d, 'd-face' + n)); });
    g.appendChild(flats);
    return g;
  }

  function clip(id, x, y, w, h) {
    return el('clipPath', { id: id }, [el('rect', { x: x, y: y, width: w, height: h })]);
  }

  function frameOf(x, y, w, h, t) {
    var o = 'M' + r1(x) + ' ' + y + 'h' + r1(w) + 'v' + h + 'h' + r1(-w) + 'z';
    var i = 'M' + r1(x + t) + ' ' + (y + t) + 'v' + (h - 2 * t) + 'h' + r1(w - 2 * t) + 'v' + -(h - 2 * t) + 'z';
    var g = el('g', {}, [path(o + i, 'f')]);
    g.appendChild(path('M' + r1(x + 1.5) + ' ' + (y + h - 1.5) + 'V' + (y + 1.5) + 'H' + r1(x + w - 1.5), 'f-hi'));
    return g;
  }

  function glints(x, y, w, h) {
    var s = Math.min(w * 0.5, h * 0.42), gx = x + w * 0.16, gy = y + h * 0.14;
    return path(
      'M' + r1(gx) + ' ' + r1(gy + s) + 'l' + r1(s) + ' ' + r1(-s) +
      'M' + r1(gx + 4) + ' ' + r1(gy + s * 1.32) + 'l' + r1(s * 1.28) + ' ' + r1(-s * 1.28), 'glint');
  }

  /* Things on the shelves, drawn once. b is the shelf line. */
  function goods() {
    var g = el('g', { 'class': 'goods' });
    function plates(x, b, n) {
      for (var i = 0; i < n; i++) g.appendChild(rect(x + (i % 2) * 1.5, b - 6 - i * 6, 62, 5, i % 3 === 1 ? 'k-blue' : 'k-white'));
    }
    function tumblers(x, b, n) {
      for (var i = 0; i < n; i++) g.appendChild(path('M' + (x + i * 24) + ' ' + (b - 34) + 'h18l-3 34h-12z', 'k-glass'));
    }
    function jar(x, b, h, cls) {
      g.appendChild(rect(x, b - h, 34, h, cls));
      g.appendChild(rect(x + 3, b - h - 8, 28, 8, 'k-deep'));
    }
    function bowl(x, b, cls) { g.appendChild(path('M' + x + ' ' + (b - 26) + 'h58q-3 26-20 26h-18q-17 0-20-26z', cls)); }
    function jug(x, b) {
      g.appendChild(path('M' + x + ' ' + (b - 62) + 'h34l5 62h-44z', 'k-white'));
      g.appendChild(path('M' + (x + 36) + ' ' + (b - 50) + 'h16v32h-13', 'k-line'));
    }
    function cups(x, b, n) {
      for (var i = 0; i < n; i++) {
        g.appendChild(path('M' + (x + i * 34) + ' ' + (b - 22) + 'h22v14q0 8-8 8h-6q-8 0-8-8z', i % 2 ? 'k-white' : 'k-blue'));
        g.appendChild(path('M' + (x + 22 + i * 34) + ' ' + (b - 17) + 'h6v9h-6', 'k-line'));
      }
    }
    plates(92, 182, 8); tumblers(178, 182, 3); jug(278, 182); bowl(352, 182, 'k-blue'); bowl(356, 156, 'k-white');
    jar(440, 182, 48, 'k-white'); jar(480, 182, 34, 'k-blue'); cups(548, 182, 2); plates(638, 182, 5);
    jar(88, 296, 40, 'k-white'); jar(128, 296, 58, 'k-blue'); cups(196, 296, 3); plates(314, 296, 6); tumblers(402, 296, 4);
    bowl(516, 296, 'k-white'); bowl(520, 270, 'k-blue'); jug(612, 296); jar(674, 296, 46, 'k-white');
    return g;
  }

  function kitchen(c, n) {
    var X = 60, Y = 64, W = 680, H = 244, w = W / n, t = 10, i, x;
    var defs = el('defs', {}, [el('filter', { id: 'soft', x: '-5%', y: '-5%', width: '110%', height: '110%' }, [el('feGaussianBlur', { stdDeviation: 7 })])]);
    var out = [defs, rect(0, 0, 800, 560, 'wall')];

    var tiles = '';
    for (i = 0; i < 4; i++) tiles += 'M0 ' + (334 + i * 30) + 'h800';
    for (i = 1; i < 14; i++) tiles += 'M' + (i * 60 - 20) + ' 308v126';
    out.push(path(tiles, 'tiles'));

    out.push(el('g', { 'class': 'glow' }, [
      path('M60 308H740L800 434H0z', 'beam1'), path('M110 308H690L742 434H58z', 'beam2')
    ]));

    out.push(rect(X, Y, W, H, 'inside'));
    if (c.glass === 'diamond') {
      diamondDefs(56, 80).forEach(function (d) { defs.appendChild(d); });
    } else {
      var shelf = el('g', {}, [rect(X, 182, W, 5, 'shelf'), goods()]);
      if (c.glass === 'frosted') shelf.setAttribute('filter', 'url(#soft)');
      out.push(shelf);
    }
    for (i = 0; i < n; i++) {
      x = X + i * w;
      if (c.glass === 'diamond') {
        defs.appendChild(clip('p' + i, x + t, Y + t, w - 2 * t, H - 2 * t));
        out.push(el('g', { 'clip-path': 'url(#p' + i + ')' }, [diamonds(x + t, Y + t, w - 2 * t, H - 2 * t, 56, 80)]));
      } else {
        out.push(rect(x + t, Y + t, w - 2 * t, H - 2 * t, 'pane pane-' + c.glass));
        if (c.glass === 'tint') {
          out.push(el('g', { 'class': 'glow' }, [
            rect(x + t, Y + t, w - 2 * t, 58, 'led3'), rect(x + t, Y + t, w - 2 * t, 26, 'led2'), rect(x + t, Y + t, w - 2 * t, 5, 'led')
          ]));
        }
        if (c.glass !== 'frosted') out.push(glints(x + t, Y + t, w - 2 * t, H - 2 * t));
      }
      out.push(frameOf(x + 1, Y, w - 2, H, t));
      out.push(rect(r1(i < n / 2 ? x + w - t / 2 - 2.5 : x + t / 2 - 1.5), Y + H - 74, 4, 48, 'bar'));
    }
    out.push(rect(X, Y + H, W, 4, 'strip'));

    out.push(rect(0, 434, 800, 14, 'top'));
    out.push(rect(0, 448, 800, 112, 'units'));
    var low = '';
    for (i = 0; i < 5; i++) low += 'M' + (8 + i * 158) + ' 458h150v110h-150zM' + (58 + i * 158) + ' 470h50';
    out.push(path(low, 'units-line'));
    out.push(path('M560 434v-52q0-20 20-20t20 20v8M548 434h24', 'tap'));
    out.push(path('M150 434l6-46h52l6 46zM170 388q0-14 12-14t12 14M214 396l20-10M156 392q-26 2-18 34', 'pot'));
    out.push(path('M300 434v-74h54v74zM322 360v-10h10v10', 'pot'));
    return out;
  }

  /* The room that a mirror gives back */
  function room() {
    return el('g', {}, [
      rect(-120, -120, 1040, 800, 'r-back'),
      path('M-120 430h1040v250h-1040z', 'r-floor'),
      path('M112 126h196v196H112z', 'r-win'),
      path('M112 126h196v196H112zM210 126v196M112 224h196', 'r-line'),
      path('M74 104h38v326H74zM308 104h38v326h-38z', 'r-curtain'),
      path('M560 152h122v278H560z', 'r-door'),
      path('M548 430V140h146v290M584 178h74v96h-74zM584 296h74v100h-74z', 'r-line'),
      path('M434-120v234', 'r-line'), path('M392 152l24-40h36l24 40z', 'r-lamp')
    ]);
  }

  function wall(c, n) {
    var X = 70, Y = 60, W = 660, H = 424, w = W / n, t = 7, i, x;
    var defs = el('defs', {}, [el('filter', { id: 'soft', x: '-5%', y: '-5%', width: '110%', height: '110%' }, [el('feGaussianBlur', { stdDeviation: 11 })])]);
    var out = [defs, rect(0, 0, 800, 560, 'wall'), path('M0 500h800v60H0z', 'floor'), rect(0, 0, 800, 20, 'ceil'), rect(0, 494, 800, 7, 'skirt')];
    out.push(el('g', { 'class': 'glow' }, [
      rect(X - 34, Y - 34, W + 68, H + 60, 'halo1'), rect(X - 14, Y - 14, W + 28, H + 24, 'halo2'),
      path('M36 500H764L800 560H0z', 'halo1')
    ]));
    if (c.glass === 'diamond') diamondDefs(80, 114).forEach(function (d) { defs.appendChild(d); });
    for (i = 0; i < n; i++) {
      x = X + i * w;
      defs.appendChild(clip('p' + i, x + t, Y + t, w - 2 * t, H - 2 * t));
      var kids;
      if (c.glass === 'diamond') {
        kids = [diamonds(x + t, Y + t, w - 2 * t, H - 2 * t, 80, 114)];
      } else {
        var back = room();
        back.setAttribute('transform', 'translate(' + (i % 2 ? 5 : -3) + ' ' + (i % 2 ? 0 : 2) + ')');
        if (c.glass === 'frosted') back.setAttribute('filter', 'url(#soft)');
        kids = [back, rect(x, Y, w, H, 'pane pane-' + c.glass)];
        if (c.glass !== 'frosted') kids.push(glints(x + t, Y + t, w - 2 * t, H * 0.7));
      }
      out.push(el('g', { 'clip-path': 'url(#p' + i + ')' }, kids));
      out.push(frameOf(x + 2, Y, w - 4, H, t));
      out.push(el('g', { 'class': 'glow' }, [path('M' + r1(x + t + 5) + ' ' + (Y + t + 3) + 'h' + r1(w - 2 * t - 10) + 'v' + (H - 2 * t - 6) + 'h' + r1(10 + 2 * t - w) + 'z', 'led-line')]));
    }

    out.push(path('M236 408h328v12H236zM252 420v110h10V420zM538 420v110h10V420zM262 488h276v7H262z', 'table'));
    out.push(path('M300 408q-22-34 2-60h22q24 26 2 60z', 'vase'));
    out.push(path('M312 348q-4-50-34-78M314 348q0-60 6-104M316 348q8-40 36-62M292 300l-20-2M320 284l16-16M334 310l20 2', 'twig'));
    out.push(path('M430 398h84v10h-84zM438 388h70v10h-70zM434 379h62v9h-62z', 'books'));
    return out;
  }

  function draw(c) {
    var parts = (c.place === 'wall' ? wall : kitchen)(c, Number(c.panels));
    svg.replaceChildren.apply(svg, parts);
  }

  var last = '';
  function update() {
    var c = read();
    svg.setAttribute('data-frame', c.frame);
    svg.setAttribute('data-light', c.light);
    svg.setAttribute('aria-label', 'Drawing: ' + words(c));
    var shape = [c.place, c.glass, c.panels].join();
    if (shape !== last) { draw(c); last = shape; }

    var text = 'Assalam o Alaikum Kashif bhai, mujhe is ka rate chahiye: ' + words(c) + '. ' +
      (c.size ? 'Size: ' + c.size : 'Rate ke liye aap ko kaun sa size chahiye?');
    msg.textContent = text;
    send.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text);
  }

  if (form && svg && msg && send) {
    form.addEventListener('change', update);
    form.addEventListener('input', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    update();
  }
  heroMirror();
}());
