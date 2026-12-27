(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var PHONE = '923154865439';
  var LIMITS = { w: { min: 2, max: 16, name: 'Chaurai' }, h: { min: 2, max: 10, name: 'Unchai' } };
  var TYPES = { sliding: 'Sliding', openable: 'Openable', fixed: 'Fixed' };
  var GLASS = { clear: 'Clear', tinted: 'Tinted' };
  var COLORS = {
    silver: { name: 'Silver', face: '#b9bec2', light: '#d6dadd', dark: '#979da2', line: '#62686d' },
    black: { name: 'Black', face: '#2b2d2f', light: '#4a4e51', dark: '#1b1c1d', line: '#0c0d0d' },
    brown: { name: 'Brown', face: '#6a4632', light: '#8a614a', dark: '#4d3222', line: '#2f1d13' },
    white: { name: 'White', face: '#f4f5f5', light: '#ffffff', dark: '#d5d9dc', line: '#8b9196' }
  };

  var $ = function (id) { return document.getElementById(id); };
  var form = $('form'), body = $('drawing-body'), toggle = $('toggle');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // open: 0 = band, 1 = khuli
  var state = { type: 'sliding', color: 'silver', glass: 'clear', w: 5, h: 4, open: 1, wantOpen: true };
  var frame = 0;

  /* ---------- Drawing helpers ---------- */
  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    (parent || body).appendChild(node);
    return node;
  }
  function pts(list) {
    return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
  }
  function poly(list, attrs) { attrs.points = pts(list); return el('polygon', attrs); }
  function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  // Point inside a four-cornered shape: u from left to right, v from top to bottom
  function at(q, u, v) {
    var i = [0, 1], top = i.map(function (k) { return q[0][k] + (q[1][k] - q[0][k]) * u; });
    var low = i.map(function (k) { return q[3][k] + (q[2][k] - q[3][k]) * u; });
    return i.map(function (k) { return top[k] + (low[k] - top[k]) * v; });
  }
  // Four aluminium lengths with mitred corners around an opening
  function profile(q, tu, tv, c) {
    var inner = [at(q, tu, tv), at(q, 1 - tu, tv), at(q, 1 - tu, 1 - tv), at(q, tu, 1 - tv)];
    [c.light, c.face, c.dark, c.face].forEach(function (fill, i) {
      var j = (i + 1) % 4;
      poly([q[i], q[j], inner[j], inner[i]], { fill: fill, stroke: c.line, 'stroke-width': 1, 'stroke-linejoin': 'round' });
    });
    return inner;
  }
  function pane(q) {
    var tinted = state.glass === 'tinted';
    poly(q, tinted ? { fill: '#2e2723', 'fill-opacity': 0.72 } : { fill: '#ffffff', 'fill-opacity': 0.26 });
    [[0.52, 0.2], [0.8, 0.07]].forEach(function (s) {
      poly([at(q, s[0], 0), at(q, s[0] + s[1], 0), at(q, s[0] + s[1] - 0.42, 1), at(q, s[0] - 0.42, 1)],
        { fill: '#ffffff', 'fill-opacity': tinted ? 0.1 : 0.34 });
    });
  }
  function leaf(q, bar, w, h, c) { pane(profile(q, bar / w, bar / h, c)); }
  function handle(x, y, h, c) {
    el('rect', { x: x - 2.5, y: y - h / 2, width: 5, height: h, fill: c.line, stroke: c.light, 'stroke-width': 0.8 });
  }

  /* ---------- Three kinds of window, all inside the opening x y w h ---------- */
  function sliding(x, y, w, h, bar, c) {
    var n = state.w > 8 ? 4 : 2;
    var lap = bar * 0.9, sw = (w + lap * (n - 1)) / n, step = sw - lap;
    var travel = (step - bar * 1.4) * state.open;
    var hh = Math.min(h * 0.24, 46);
    if (n === 2) {
      leaf(rect(x + step, y, sw, h), bar, sw, h, c);
      leaf(rect(x + travel, y, sw, h), bar, sw, h, c);
      handle(x + travel + bar / 2, y + h / 2, hh, c);
      return;
    }
    leaf(rect(x, y, sw, h), bar, sw, h, c);
    leaf(rect(x + 3 * step, y, sw, h), bar, sw, h, c);
    leaf(rect(x + step - travel, y, sw, h), bar, sw, h, c);
    leaf(rect(x + 2 * step + travel, y, sw, h), bar, sw, h, c);
    handle(x + step - travel + sw - bar / 2, y + h / 2, hh, c);
    handle(x + 2 * step + travel + bar / 2, y + h / 2, hh, c);
  }

  function swing(x, y, w, h, bar, c, hingeLeft) {
    var angle = state.open * 1.08, seen = w * Math.cos(angle), out = Math.min(w * 0.16, 20) * Math.sin(angle);
    var free = hingeLeft ? x + seen : x + w - seen;
    var q = hingeLeft
      ? [[x, y], [free, y - out], [free, y + h + out], [x, y + h]]
      : [[free, y - out], [x + w, y], [x + w, y + h], [free, y + h + out]];
    leaf(q, bar, w, h, c);
    handle(hingeLeft ? free - bar * 0.4 : free + bar * 0.4, y + h / 2, Math.min(h * 0.2, 38), c);
  }

  function openable(x, y, w, h, bar, c, scale) {
    if (state.w <= 2.5) { swing(x, y, w, h, bar, c, true); return; }
    if (state.w <= 6) {
      swing(x, y, w / 2, h, bar, c, true);
      swing(x + w / 2, y, w / 2, h, bar, c, false);
      return;
    }
    var side = Math.min(2.5 * scale, w / 3);
    fixed(x + side, y, w - 2 * side, h, bar, c, (state.w - 5) / 4);
    [x + side, x + w - side].forEach(function (mx) {
      poly(rect(mx - bar / 2, y, bar, h), { fill: c.face, stroke: c.line, 'stroke-width': 1 });
    });
    swing(x, y, side - bar / 2, h, bar, c, true);
    swing(x + w - side + bar / 2, y, side - bar / 2, h, bar, c, false);
  }

  function fixed(x, y, w, h, bar, c, count) {
    var n = Math.max(1, Math.ceil(count)), pw = w / n, i;
    for (i = 0; i < n; i++) pane(rect(x + i * pw, y, pw, h));
    for (i = 1; i < n; i++) poly(rect(x + i * pw - bar / 2, y, bar, h), { fill: c.face, stroke: c.line, 'stroke-width': 1 });
  }

  /* ---------- Measuring tape: one mark per foot ---------- */
  function tape(x, y, length, feet, upright) {
    var g = el('g', { transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' + (upright ? ' rotate(-90)' : '') });
    el('rect', { x: 0, y: 0, width: length.toFixed(1), height: 12, fill: '#c9a24b' }, g);
    var d = '';
    for (var f = 0; f <= feet + 0.001; f += 0.5) {
      d += 'M' + (f * length / feet).toFixed(1) + ' 0v' + (f % 1 ? 5 : 12);
    }
    el('path', { d: d + 'M' + length.toFixed(1) + ' 0v12', stroke: '#26282a', 'stroke-width': 1.5, fill: 'none' }, g);
    var label = el('text', { x: (length / 2).toFixed(1), y: upright ? -12 : 40, 'text-anchor': 'middle' }, g);
    label.textContent = num(feet) + ' ft';
  }

  function draw() {
    var c = COLORS[state.color];
    var fit = Math.min(500 / state.w, 380 / state.h);
    // Bigger windows look bigger, small ones stay large enough to read
    var scale = fit * (0.8 + 0.2 * Math.max(state.w / LIMITS.w.max, state.h / LIMITS.h.max));
    var W = state.w * scale, H = state.h * scale;
    var x = 340 - W / 2, y = 222 - H / 2;
    var bar = Math.max(8, Math.min(15, Math.min(W, H) * 0.055));

    body.textContent = '';
    el('use', { href: '#view', x: x, y: y, width: W, height: H });
    var inner = profile(rect(x, y, W, H), bar / W, bar / H, c);
    var ix = inner[0][0], iy = inner[0][1], iw = W - 2 * bar, ih = H - 2 * bar;
    var sash = bar * 0.85;
    if (state.type === 'sliding') sliding(ix, iy, iw, ih, sash, c);
    else if (state.type === 'openable') openable(ix, iy, iw, ih, sash, c, scale);
    else fixed(ix, iy, iw, ih, sash, c, state.w / 4);
    tape(x, y + H + 18, W, state.w, false);
    tape(x - 30, y + H, H, state.h, true);
  }

  /* ---------- Text, message and link ---------- */
  function num(value) { return String(Math.round(value * 100) / 100); }

  function write() {
    var area = num(state.w * state.h), size = num(state.w) + ' x ' + num(state.h) + ' foot';
    var frameName = COLORS[state.color].name, glassName = GLASS[state.glass];
    var text = 'Assalam o alaikum, mujhe is khirki ka rate chahiye:\n' +
      'Qisam: ' + TYPES[state.type] + '\n' +
      'Size: ' + size + ' (chaurai x unchai), ' + area + ' square foot\n' +
      'Frame: ' + frameName + '\n' +
      'Sheesha: ' + glassName;
    $('area-num').textContent = area;
    $('msg').textContent = text;
    $('send').href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text);
    $('drawing-title').textContent = TYPES[state.type] + ' khirki, ' + size + ', ' + frameName + ' frame, ' + glassName + ' sheesha';
    toggle.hidden = state.type === 'fixed';
    toggle.textContent = state.wantOpen ? 'Band karein' : 'Khol kar dekhein';
  }

  function move(open) {
    state.wantOpen = open;
    cancelAnimationFrame(frame);
    var from = state.open, to = open ? 1 : 0, start = 0;
    if (still.matches || document.hidden) { state.open = to; draw(); return; }
    (function step(now) {
      if (now && !start) start = now;
      var t = now ? Math.min(1, (now - start) / 650) : 0;
      state.open = from + (to - from) * (1 - Math.pow(1 - t, 3));
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    })(0);
  }

  /* ---------- Fields ---------- */
  function readSize(key, field) {
    var limit = LIMITS[key], raw = field.value.trim(), value = Number(raw);
    var ok = raw !== '' && isFinite(value) && value >= limit.min && value <= limit.max;
    $(key + '-err').textContent = ok ? '' : limit.name + ' ' + limit.min + ' se ' + limit.max + ' foot ke darmiyan likhein.';
    $(key).setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (ok) state[key] = Math.round(value * 4) / 4;
    return ok;
  }

  ['w', 'h'].forEach(function (key) {
    var field = $(key), range = $(key + '-range');
    field.addEventListener('input', function () {
      if (readSize(key, field)) { range.value = state[key]; draw(); write(); }
    });
    // Browsers can leave a number field half below the screen when Tab reaches it
    field.addEventListener('focus', function () { field.scrollIntoView({ block: 'nearest' }); });
    // Leaving the field: a size outside the limits moves to the nearest limit, the note stays
    field.addEventListener('change', function () {
      if (!readSize(key, field)) {
        var raw = Number(field.value);
        if (field.value.trim() !== '' && isFinite(raw)) {
          state[key] = Math.min(LIMITS[key].max, Math.max(LIMITS[key].min, raw));
        }
        field.setAttribute('aria-invalid', 'false');
      }
      field.value = num(state[key]);
      range.value = state[key];
      draw(); write();
    });
    range.addEventListener('input', function () {
      field.value = range.value;
      readSize(key, field); draw(); write();
    });
  });

  form.addEventListener('change', function (event) {
    var name = event.target.name, value = event.target.value;
    if (name === 'type' && Object.prototype.hasOwnProperty.call(TYPES, value)) {
      state.type = value; state.open = 0; move(true);
    } else if (name === 'color' && Object.prototype.hasOwnProperty.call(COLORS, value)) {
      state.color = value; draw();
    } else if (name === 'glass' && Object.prototype.hasOwnProperty.call(GLASS, value)) {
      state.glass = value; draw();
    } else { return; }
    write();
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  toggle.addEventListener('click', function () { move(!state.wantOpen); write(); });

  /* ---------- Start: the browser may have kept earlier choices after a reload ---------- */
  ['type', 'color', 'glass'].forEach(function (name) {
    var picked = form.querySelector('input[name="' + name + '"]:checked');
    if (picked) state[name] = picked.value;
  });
  ['w', 'h'].forEach(function (key) {
    if (!readSize(key, $(key))) { $(key).value = num(state[key]); readSize(key, $(key)); }
    $(key + '-range').value = state[key];
  });
  draw();
  write();
})();
