(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var PHONE = '923215370703';

  /* The only values the page accepts. Everything read from the form is checked against these lists. */
  var SEATS = {
    '1': { n: 1, w: 262, label: '1 seater' },
    '2': { n: 2, w: 226, label: '2 seater' },
    '3': { n: 3, w: 202, label: '3 seater' },
    'L': { n: 3, w: 192, label: 'L shape', chaise: true }
  };
  var CLOTHS = {
    velvet: { label: 'Velvet (makhmal)' },
    jute: { label: 'Jute' },
    leatherette: { label: 'Leatherette (rexine)' },
    printed: { label: 'Printed' }
  };
  var COLOURS = {
    maroon: { label: 'Maroon', hex: '#86233a' },
    sabz: { label: 'Bottle green', hex: '#1f5a4a' },
    navy: { label: 'Navy blue', hex: '#2b4270' },
    firozi: { label: 'Firozi', hex: '#2f8f95' },
    sarson: { label: 'Sarson', hex: '#cf9a2c' },
    badami: { label: 'Badami', hex: '#cfb189' },
    chocolate: { label: 'Chocolate', hex: '#64412f' },
    surmai: { label: 'Surmai', hex: '#666a70' }
  };

  /* ---------- small helpers ---------- */

  function make(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) { parent.appendChild(node); }
    return node;
  }

  function mix(hex, other, amount) {
    function part(h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }
    var out = '#';
    for (var i = 0; i < 3; i += 1) {
      var v = Math.round(part(hex, i) + (part(other, i) - part(hex, i)) * amount);
      out += ('0' + v.toString(16)).slice(-2);
    }
    return out;
  }

  function tones(hex) {
    return {
      light: mix(hex, '#fff6e4', 0.2),
      lift: mix(hex, '#fff6e4', 0.09),
      base: hex,
      dark: mix(hex, '#140a10', 0.2),
      deep: mix(hex, '#140a10', 0.4),
      line: mix(hex, '#140a10', 0.6),
      piping: mix(hex, '#fff6e4', 0.36)
    };
  }

  /* ---------- cloth patterns, one tile each ---------- */

  function patterns(defs) {
    function tile(id, w, h, draw) {
      /* the "top" copy is squashed, for faces that lie flat */
      [['', ''], ['-top', 'scale(1 .55)']].forEach(function (v) {
        var p = make('pattern', { id: 'p-' + id + v[0], width: w, height: h, patternUnits: 'userSpaceOnUse' }, defs);
        if (v[1]) { p.setAttribute('patternTransform', v[1]); }
        draw(p);
      });
    }

    tile('velvet', 11, 14, function (p) {
      make('path', { d: 'M2 1v5M7.5 8v5', stroke: '#fff', 'stroke-opacity': '.1', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, p);
      make('path', { d: 'M4.7 7v5M9.8 1v5', stroke: '#000', 'stroke-opacity': '.12', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, p);
    });

    tile('jute', 16, 16, function (p) {
      make('path', { d: 'M0 0h8v8H0zM8 8h8v8H8z', fill: '#000', 'fill-opacity': '.1' }, p);
      make('path', { d: 'M.8 2.4h6.4M.8 5.6h6.4M8.8 10.4h6.4M8.8 13.6h6.4', stroke: '#fff', 'stroke-opacity': '.28', 'stroke-width': 1.7, 'stroke-linecap': 'round' }, p);
      make('path', { d: 'M10.4.8v6.4M13.6.8v6.4M2.4 8.8v6.4M5.6 8.8v6.4', stroke: '#fff', 'stroke-opacity': '.22', 'stroke-width': 1.7, 'stroke-linecap': 'round' }, p);
      make('path', { d: 'M0 8h16M8 0v16', stroke: '#000', 'stroke-opacity': '.2', 'stroke-width': 0.9 }, p);
    });

    /* leather grain: small uneven cells that meet at the tile edges */
    tile('leatherette', 40, 32, function (p) {
      var nudge = [0, 1.5, -1.2, 0.6, -0.7, 1.1, -1.6, 0.4, 1.3, -0.4, 0.9, -1.3, 0.2, -1, 1.6, -0.2];
      function at(col, row) {
        var c = ((col % 8) + 8) % 8;
        var r = ((row % 4) + 4) % 4;
        var x = col * 5 + nudge[(c * 3 + r * 5) % 16];
        var y = row * 8 + ((c + r) % 2 ? 1.7 : -1.7) + nudge[(c * 5 + r * 7 + 3) % 16] * 0.7;
        return x.toFixed(1) + ' ' + y.toFixed(1);
      }
      var d = '';
      for (var row = -1; row <= 5; row += 1) {
        d += 'M' + at(-1, row);
        for (var col = 0; col <= 9; col += 1) { d += 'L' + at(col, row); }
        for (col = -1; col <= 9; col += 1) {
          if ((((col + row) % 2) + 2) % 2) { d += 'M' + at(col, row) + 'L' + at(col, row + 1); }
        }
      }
      make('path', { d: d, fill: 'none', stroke: '#fff', 'stroke-opacity': '.13', 'stroke-width': 1.3, 'stroke-linejoin': 'round', transform: 'translate(.9 .9)' }, p);
      make('path', { d: d, fill: 'none', stroke: '#000', 'stroke-opacity': '.26', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, p);
    });

    /* block print: a flower and a keri, one after the other */
    tile('printed', 56, 56, function (p) {
      var thread = { fill: 'none', stroke: '#fff2d6', 'stroke-opacity': '.7', 'stroke-width': 1.6, 'stroke-linecap': 'round' };
      function put(x, y, d, attrs) {
        var a = { d: d, transform: 'translate(' + x + ' ' + y + ')' };
        Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; });
        make('path', a, p);
      }
      put(14, 12, 'M0 5q-1 7-6 11M-1 10q5 0 7 4M-3 13q-5-2-8 1', thread);
      for (var i = 0; i < 6; i += 1) {
        make('ellipse', { cx: 0, cy: -5, rx: 2.3, ry: 4.2, fill: '#fff2d6', 'fill-opacity': '.88', transform: 'translate(14 12) rotate(' + i * 60 + ')' }, p);
      }
      make('circle', { cx: 14, cy: 12, r: 2, fill: '#e5a93a' }, p);
      put(42, 40, 'M-1 10C-9 10-11 1-6-4-2-8 5-6 5-13 11-6 9 10-1 10Z', { fill: '#fff2d6', 'fill-opacity': '.88' });
      put(42, 40, 'M-1 6C-6 6-6 0-3-2 1-4 4-3 5-6 7 0 4 6-1 6Z', { fill: '#000', 'fill-opacity': '.42' });
      put(42, 40, 'M-.5 2.2h.01', { stroke: '#e5a93a', 'stroke-width': 3.6, 'stroke-linecap': 'round' });
      make('path', { d: 'M42 9h.01M14 39h.01M28 26h.01M0 26h.01M56 26h.01M28 54h.01M37 14h.01M47 14h.01M9 44h.01M19 44h.01', stroke: '#fff2d6', 'stroke-opacity': '.6', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, p);
    });

    tile('purana', 18, 18, function (p) {
      make('path', { d: 'M0 4h18M0 13h18', stroke: '#fff', 'stroke-opacity': '.1', 'stroke-width': 1.4 }, p);
      make('path', { d: 'M5 0v18M14 0v18', stroke: '#000', 'stroke-opacity': '.08', 'stroke-width': 1.4 }, p);
    });
  }

  /* ---------- the sofa ---------- */

  function sofaBounds(size) {
    var half = (size.n * size.w) / 2;
    return { left: 500 - half - 90, right: 500 + half + 90 };
  }

  function drawSofa(svg, size, cloth, hex, worn) {
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }

    var t = tones(hex);
    var L = 500 - (size.n * size.w) / 2;
    var R = 500 + (size.n * size.w) / 2;
    var root = make('g', { transform: 'translate(0 ' + (size.chaise ? -10 : 26) + ')' }, svg);
    var gloss = { velvet: 0.2, jute: 0.07, leatherette: 0.34, printed: 0.12, purana: 0.06 }[cloth];
    var wood = worn ? '#7c6450' : '#6b3f24';

    function face(d, tone, flat) {
      make('path', { d: d, fill: tone }, root);
      make('path', { d: d, fill: 'url(#p-' + cloth + (flat ? '-top' : '') + ')' }, root);
    }
    function shade(d, amount) { make('path', { d: d, fill: '#12060c', 'fill-opacity': amount }, root); }
    function shine(d, amount) { make('path', { d: d, fill: '#fff8ea', 'fill-opacity': amount }, root); }
    function line(d, colour, width, more) {
      var a = { d: d, fill: 'none', stroke: colour, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      Object.keys(more || {}).forEach(function (k) { a[k] = more[k]; });
      return make('path', a, root);
    }
    function piping(d) {
      line(d, t.line, 6);
      line(d, worn ? t.light : t.piping, 3.2);
    }
    function stitches(d) {
      line(d, worn ? '#d9ccb2' : '#ffeecb', 2.4, { 'stroke-dasharray': worn ? '9 7 9 7 9 30' : '9 7' });
    }

    /* shadow on the floor */
    shade('M' + (L - 104) + ' 478C' + (L - 104) + ' 466 ' + (R + 104) + ' 466 ' + (R + 104) + ' 478S' + (L - 104) + ' 494 ' + (L - 104) + ' 478Z', 0.24);

    function leg(x, y, k) {
      var d = 'M' + (x - 13 * k) + ' ' + y + 'H' + (x + 13 * k) + 'L' + (x + 10 * k) + ' ' + (y + 9) + 'Q' + (x + 16 * k) + ' ' + (y + 14) + ' ' + (x + 9 * k) + ' ' + (y + 19) +
        'L' + (x + 6 * k) + ' ' + (y + 40) + 'H' + (x - 6 * k) + 'L' + (x - 9 * k) + ' ' + (y + 19) + 'Q' + (x - 16 * k) + ' ' + (y + 14) + ' ' + (x - 10 * k) + ' ' + (y + 9) + 'Z';
      make('path', { d: d, fill: wood }, root);
      make('path', { d: 'M' + (x - 6 * k) + ' ' + (y + 20) + 'L' + (x - 3.4 * k) + ' ' + (y + 38), stroke: '#fff1d8', 'stroke-opacity': '.35', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, root);
      make('path', { d: 'M' + (x - 11 * k) + ' ' + (y + 10) + 'H' + (x + 11 * k), stroke: '#1d0d08', 'stroke-opacity': '.45', 'stroke-width': 2 }, root);
    }

    /* back legs and the dark under the seat */
    make('path', { d: 'M' + (L - 58) + ' 430H' + (R + 58) + 'V449H' + (L - 58) + 'Z', fill: '#241512' }, root);
    make('path', { d: 'M' + (L - 8) + ' 296H' + (R + 8) + 'V430H' + (L - 8) + 'Z', fill: t.line }, root);

    /* back frame, a soft camel top */
    var top = 'M' + (L - 26) + ' 312C' + (L - 34) + ' 230 ' + (L - 34) + ' 170 ' + (L - 20) + ' 128Q' + (L - 12) + ' 104 ' + (L + 22) + ' 101Q500 ' + (worn ? 80 : 74) + ' ' + (R - 22) + ' 101Q' + (R + 12) + ' 104 ' + (R + 20) + ' 128C' + (R + 34) + ' 170 ' + (R + 34) + ' 230 ' + (R + 26) + ' 312';
    face(top + 'Z', t.dark);
    shine('M' + (L - 14) + ' 132Q' + (L - 6) + ' 110 ' + (L + 24) + ' 107Q500 81 ' + (R - 24) + ' 107Q' + (R - 6) + ' 108 ' + (R + 6) + ' 118Q500 94 ' + (L - 14) + ' 132Z', gloss + 0.05);
    piping(top);

    /* back cushions */
    var i;
    for (i = 0; i < size.n; i += 1) { backCushion(L + i * size.w, L + (i + 1) * size.w, i); }

    function backCushion(a, b, k) {
      var m = (a + b) / 2;
      var y = worn ? 132 : 122;
      var crown = worn ? y + 13 + (k % 2) * 6 : y - 12;
      var lean = worn ? (k % 2 ? 5 : -4) : 0;
      var edge = 'M' + (a + 5) + ' 304C' + (a - 1) + ' 250 ' + (a + lean) + ' 190 ' + (a + 6) + ' ' + (y + 28) + 'Q' + (a + 9) + ' ' + (y + 3) + ' ' + (a + 34) + ' ' + (y + 1) +
        'Q' + m + ' ' + crown + ' ' + (b - 34) + ' ' + (y + 1) + 'Q' + (b - 9) + ' ' + (y + 3) + ' ' + (b - 6) + ' ' + (y + 28) + 'C' + (b + lean) + ' 190 ' + (b + 1) + ' 250 ' + (b - 5) + ' 304';
      face(edge + 'Z', t.base);
      /* light from the top left, dark towards the seat and the right side */
      shade('M' + (a + 5) + ' 304L' + (a + 3) + ' 252Q' + m + ' 292 ' + (b - 2) + ' 236L' + (b - 5) + ' 304Z', 0.17);
      shade('M' + (a + 5) + ' 304L' + (a + 4) + ' 280Q' + m + ' 300 ' + (b - 4) + ' 272L' + (b - 5) + ' 304Z', 0.2);
      shade('M' + (b - 6) + ' ' + (y + 28) + 'C' + (b + lean) + ' 190 ' + (b + 1) + ' 250 ' + (b - 5) + ' 304Q' + (b - 26) + ' 220 ' + (b - 24) + ' ' + (y + 12) + 'Q' + (b - 9) + ' ' + (y + 10) + ' ' + (b - 6) + ' ' + (y + 28) + 'Z', 0.14);
      shine('M' + (a + 16) + ' ' + (y + 40) + 'Q' + (a + 18) + ' ' + (y + 14) + ' ' + (a + 42) + ' ' + (y + 12) + 'Q' + m + ' ' + (crown + 11) + ' ' + (b - 44) + ' ' + (y + 13) + 'Q' + m + ' ' + (crown + 25) + ' ' + (a + 46) + ' ' + (y + 27) + 'Q' + (a + 28) + ' ' + (y + 30) + ' ' + (a + 16) + ' ' + (y + 40) + 'Z', gloss);
      piping(edge);

      /* two buttons with the folds they pull into the cloth */
      [a + (b - a) * 0.3, a + (b - a) * 0.7].forEach(function (x, n) {
        var by = worn ? 208 + n * 5 : 202;
        line('M' + (x - 9) + ' ' + (by - 5) + 'q-10-4-20-14M' + (x + 9) + ' ' + (by - 5) + 'q10-4 20-14M' + (x - 8) + ' ' + (by + 7) + 'q-7 6-11 17M' + (x + 8) + ' ' + (by + 7) + 'q7 6 11 17', t.line, 2.6, { 'stroke-opacity': 0.75 });
        line('M' + (x - 8) + ' ' + (by - 9) + 'q-7-4-14-13M' + (x + 12) + ' ' + (by - 3) + 'q10-3 19-11', t.piping, 1.8, { 'stroke-opacity': worn ? 0.3 : 0.55 });
        if (worn && (k + n) % 3 === 1) {
          /* the button is gone, only the thread is left */
          make('circle', { cx: x, cy: by, r: 4, fill: '#3a2c20' }, root);
          line('M' + x + ' ' + by + 'q9 9 3 17t5 15', '#efe3c8', 1.8);
        } else {
          make('circle', { cx: x, cy: by + 1.6, r: 8.4, fill: t.line }, root);
          make('circle', { cx: x, cy: by, r: 7.4, fill: t.dark }, root);
          make('circle', { cx: x - 2.2, cy: by - 2.4, r: 2.4, fill: '#fff8ea', 'fill-opacity': worn ? 0.22 : 0.5 }, root);
        }
      });

      if (worn) {
        line('M' + (a + 30) + ' 262q26 10 52 2M' + (b - 70) + ' 258q20 12 44 3M' + (m - 18) + ' 172q10 18 4 34', t.deep, 2, { 'stroke-opacity': 0.5 });
      }
    }

    /* seat tops */
    var sag = worn ? 16 : -7;
    for (i = 0; i < size.n; i += 1) {
      var sa = L + i * size.w;
      var sb = sa + size.w;
      if (size.chaise && i === size.n - 1) { continue; }
      face('M' + (sa + 5) + ' 302H' + (sb - 5) + 'L' + (sb - 1) + ' 342Q' + (sa + sb) / 2 + ' ' + (342 + sag) + ' ' + (sa + 1) + ' 342Z', t.light, true);
      shade('M' + (sa + 5) + ' 302H' + (sb - 5) + 'L' + (sb - 4) + ' 313Q' + (sa + sb) / 2 + ' 317 ' + (sa + 4) + ' 313Z', 0.26);
      shine('M' + (sa + 22) + ' 331Q' + (sa + 60) + ' 321 ' + (sb - 60) + ' 323Q' + (sa + sb) / 2 + ' 329 ' + (sa + 22) + ' 331Z', gloss);
    }

    /* seat fronts */
    for (i = 0; i < size.n; i += 1) {
      if (size.chaise && i === size.n - 1) { continue; }
      seatFront(L + i * size.w, L + (i + 1) * size.w, 340, 394, i);
    }

    function seatFront(a, b, y, y2, k) {
      var m = (a + b) / 2;
      var dip = y + sag;
      var up = 'M' + (a + 3) + ' ' + y + 'Q' + m + ' ' + dip + ' ' + (b - 3) + ' ' + y;
      var down = 'M' + (a + 3) + ' ' + y2 + 'Q' + m + ' ' + (y2 + 6) + ' ' + (b - 3) + ' ' + y2;
      face(up + 'Q' + (b + 3) + ' ' + (y + y2) / 2 + ' ' + (b - 3) + ' ' + y2 + 'Q' + m + ' ' + (y2 + 6) + ' ' + (a + 3) + ' ' + y2 + 'Q' + (a - 3) + ' ' + (y + y2) / 2 + ' ' + (a + 3) + ' ' + y + 'Z', t.base);
      shade('M' + (a + 1) + ' ' + (y2 - 16) + 'Q' + m + ' ' + (y2 - 8) + ' ' + (b - 1) + ' ' + (y2 - 18) + 'L' + (b - 3) + ' ' + y2 + 'Q' + m + ' ' + (y2 + 6) + ' ' + (a + 3) + ' ' + y2 + 'Z', 0.2);
      shade('M' + (b - 16) + ' ' + (y + 2) + 'L' + (b - 3) + ' ' + y + 'Q' + (b + 3) + ' ' + (y + y2) / 2 + ' ' + (b - 3) + ' ' + y2 + 'H' + (b - 12) + 'Q' + (b - 7) + ' ' + (y + y2) / 2 + ' ' + (b - 16) + ' ' + (y + 2) + 'Z', 0.13);
      if (!worn) {
        shine('M' + (a + 14) + ' ' + (y + 10) + 'Q' + m + ' ' + (dip + 9) + ' ' + (b - 34) + ' ' + (y + 9) + 'Q' + m + ' ' + (dip + 17) + ' ' + (a + 14) + ' ' + (y + 18) + 'Z', gloss * 0.8);
      } else {
        line('M' + (a + 18) + ' ' + (y + 14) + 'q22 16 48 18M' + (b - 20) + ' ' + (y + 12) + 'q-18 18-44 22', t.deep, 2.2, { 'stroke-opacity': 0.6 });
      }
      piping(down);
      piping(up);
      if (worn && k === 0) { tear(a + (b - a) * 0.5, y + 24); }
    }

    /* foam coming out of the seat */
    function tear(x, y) {
      make('path', { d: 'M' + (x - 44) + ' ' + (y - 4) + 'l14-12 12 5 13-10 14 9 15-6 9 12 14 3-9 11 3 11-17 1-10 9-14-8-15 7-9-10-15 0Z', fill: '#4a3727' }, root);
      make('path', { d: 'M' + (x - 35) + ' ' + (y - 2) + 'q10-12 22-8 8-9 20-2 12-6 18 4 12 1 6 10-2 10-15 7-9 9-20 3-11 5-17-3-14 0-14-11Z', fill: '#efd393' }, root);
      make('path', { d: 'M' + (x - 22) + ' ' + (y + 3) + 'q8-5 14 0M' + (x + 4) + ' ' + (y - 2) + 'q8-4 14 2M' + (x - 4) + ' ' + (y + 11) + 'q8 3 14-2M' + (x + 24) + ' ' + (y + 7) + 'h6', fill: 'none', stroke: '#b98d45', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, root);
      make('path', { d: 'M' + (x - 40) + ' ' + (y - 3) + 'q-4 14 3 24t-4 20M' + (x + 36) + ' ' + (y + 12) + 'q8 10 1 20t3 15M' + (x - 2) + ' ' + (y + 19) + 'q-5 9 1 17', fill: 'none', stroke: '#f3ead4', 'stroke-width': 2, 'stroke-linecap': 'round' }, root);
    }

    /* front rail with the running stitch */
    var railEnd = size.chaise ? R - size.w + 4 : R + 6;
    var rail = 'M' + (L - 6) + ' 396H' + railEnd + 'V438H' + (L - 6) + 'Z';
    face(rail, t.dark);
    shade('M' + (L - 6) + ' 396H' + railEnd + 'V406H' + (L - 6) + 'Z', 0.32);
    stitches('M' + (L + 16) + ' 425H' + (railEnd - 18));

    /* arms */
    arm(L - 40, 1);
    arm(R + 40, -1);

    function arm(x, s) {
      /* top of the arm, running to the back */
      var bx = x + 12 * s;
      var body = 'M' + (x - 49) + ' 290L' + (bx - 43) + ' 214Q' + (bx - 40) + ' 176 ' + bx + ' 176T' + (bx + 43) + ' 214L' + (x + 49) + ' 290Z';
      face(body, t.lift);
      shine('M' + (x - 36) + ' 262L' + (bx - 30) + ' 210Q' + (bx - 26) + ' 187 ' + (bx - 4) + ' 185Q' + (bx - 14) + ' 196 ' + (bx - 13) + ' 212L' + (x - 14) + ' 246Q' + (x - 28) + ' 250 ' + (x - 36) + ' 262Z', gloss);
      shade('M' + (x + 49) + ' 290L' + (bx + 43) + ' 214Q' + (bx + 41) + ' 190 ' + (bx + 22) + ' 180Q' + (bx + 30) + ' 200 ' + (x + 28) + ' 250Z', 0.2);
      line('M' + (x - 49) + ' 290L' + (bx - 43) + ' 214Q' + (bx - 40) + ' 176 ' + bx + ' 176T' + (bx + 43) + ' 214L' + (x + 49) + ' 290', t.line, 3);

      /* scroll front */
      function scroll(k) {
        return 'M' + (x - 35 + k) + ' ' + (440 - k) + 'V356C' + (x - 35 + k) + ' 334 ' + (x - 49 + k) + ' 326 ' + (x - 49 + k) + ' 292A' + (49 - k) + ' ' + (49 - k) + ' 0 0 1 ' + (x + 49 - k) + ' 292C' + (x + 49 - k) + ' 326 ' + (x + 35 - k) + ' 334 ' + (x + 35 - k) + ' 356V' + (440 - k);
      }
      face(scroll(0) + 'Z', t.base);
      shade('M' + (x + 35) + ' 440V356C' + (x + 35) + ' 334 ' + (x + 49) + ' 326 ' + (x + 49) + ' 292A49 49 0 0 0 ' + (x + 20) + ' 247Q' + (x + 34) + ' 290 ' + (x + 14) + ' 340L' + (x + 12) + ' 440Z', 0.17);
      shine('M' + (x - 34) + ' 296A35 35 0 0 1 ' + (x - 2) + ' 257Q' + (x - 22) + ' 272 ' + (x - 24) + ' 298Q' + (x - 26) + ' 316 ' + (x - 18) + ' 334Q' + (x - 34) + ' 318 ' + (x - 34) + ' 296Z', gloss);
      piping(scroll(0));

      /* brass nails along the scroll */
      var nails = worn ? '0 13 0 13 0 39 0 13 0 26' : '0 13';
      line(scroll(12), '#3c2408', 7.4, { 'stroke-dasharray': nails, 'stroke-opacity': 0.55 });
      line(scroll(12), worn ? '#a08a5c' : '#e2ab45', 6, { 'stroke-dasharray': nails });
      line(scroll(12), '#fff4d2', 2, { 'stroke-dasharray': nails, 'stroke-opacity': worn ? 0.35 : 0.9, transform: 'translate(-1.2 -1.2)' });

      if (worn && s === 1) {
        /* cloth rubbed through where the hand rests */
        make('path', { d: 'M' + (x - 26) + ' 204q12-22 34-18t26 24q-4 22-24 22t-30-6-6-22Z', fill: '#d8c7a2' }, root);
        line('M' + (x - 20) + ' 206h48M' + (x - 22) + ' 214h54M' + (x - 18) + ' 222h46M' + (x - 8) + ' 192v38M' + (x + 4) + ' 188v44M' + (x + 16) + ' 190v40', '#8b7450', 1.5, { 'stroke-opacity': 0.8 });
      }
      if (worn && s === -1) {
        line('M' + (x + 26) + ' 344q-9 16 2 30t-6 32q-4 10 4 16', '#f3ead4', 2.2);
      }
    }

    /* legs */
    leg(L - 40, 440, 1);
    leg(R + 40, 440, 1);
    if (size.n === 3 && !size.chaise) { leg(500, 440, 0.8); }

    if (size.chaise) { chaise(); }

    /* the long seat of the L, coming towards the viewer */
    function chaise() {
      var a = R - size.w;
      var fa = a + 12;
      var fb = R + 32;
      var m = (fa + fb) / 2;
      var y = 428;
      shade('M' + (a - 20) + ' 470H' + (fb + 14) + 'Q' + (fb + 44) + ' 500 ' + (fb + 36) + ' 546C' + (fb + 30) + ' 562 ' + (fa - 40) + ' 562 ' + (fa - 34) + ' 546Q' + (fa - 30) + ' 500 ' + (a - 20) + ' 470Z', 0.24);
      leg(fa + 20, 512, 0.95);
      leg(fb - 20, 512, 0.95);
      /* the side we see from the middle of the room */
      face('M' + (a + 1) + ' 342L' + fa + ' ' + y + 'V514L' + (a + 1) + ' 438Z', t.deep);
      face('M' + (a + 5) + ' 302H' + (R - 5) + 'L' + (fb - 1) + ' ' + y + 'Q' + m + ' ' + (y + sag) + ' ' + (fa + 1) + ' ' + y + 'L' + (a + 1) + ' 342Z', t.light, true);
      shade('M' + (a + 5) + ' 302H' + (R - 5) + 'L' + (R - 1) + ' 314Q' + (a + R) / 2 + ' 320 ' + (a + 4) + ' 314Z', 0.26);
      shade('M' + (R - 5) + ' 302L' + (fb - 1) + ' ' + y + 'L' + (fb - 24) + ' ' + (y - 3) + 'L' + (R - 22) + ' 314Z', 0.12);
      shine('M' + (a + 24) + ' 338Q' + (a + 70) + ' 326 ' + (a + 128) + ' 330Q' + (a + 66) + ' 344 ' + (a + 48) + ' 412Q' + (a + 30) + ' 380 ' + (a + 24) + ' 338Z', gloss * 0.8);
      line('M' + (a + 1) + ' 342L' + fa + ' ' + y, t.line, 4);
      line('M' + (R + 8) + ' 330L' + (fb + 1) + ' ' + y + 'V516', t.line, 4);
      if (worn) {
        line('M' + (a + 40) + ' 360q30 22 70 14M' + (a + 60) + ' 392q36 14 76 0', t.deep, 2.2, { 'stroke-opacity': 0.55 });
      }
      seatFront(fa - 2, fb + 2, y, 482, 9);
      face('M' + fa + ' 485H' + fb + 'V516H' + fa + 'Z', t.dark);
      shade('M' + fa + ' 485H' + fb + 'V493H' + fa + 'Z', 0.32);
      stitches('M' + (fa + 14) + ' 505H' + (fb - 14));
    }

    if (worn) {
      /* tea on the seat back, and an old repair */
      var sx = L + size.w * (size.n - 0.42);
      make('path', { d: 'M' + (sx - 34) + ' 246q-6-22 18-24t36 4 18 24-22 22-34 4-16-8-16-30Z', fill: '#5a4027', 'fill-opacity': '.26' }, root);
      make('path', { d: 'M' + (sx - 20) + ' 246q0-13 15-13t22 6 6 15-16 10-22 2-5-3-5-10Z', fill: '#5a4027', 'fill-opacity': '.2' }, root);
      var px = L + size.w * 0.5;
      make('path', { d: 'M' + (px - 26) + ' 236l50-7 6 40-51 7Z', fill: '#8c5f4e' }, root);
      line('M' + (px - 22) + ' 240l43-6 5 32-44 6Z', '#f0e2c2', 2.2, { 'stroke-dasharray': '6 5' });
    }
  }

  /* ---------- page ---------- */

  var form = document.getElementById('chooser');
  var stage = document.getElementById('stage');
  if (!form || !stage) { return; }

  var defs = make('defs', {}, document.getElementById('cloths'));
  patterns(defs);

  var oldSvg = document.getElementById('sofa-old');
  var newSvg = document.getElementById('sofa-new');
  var range = document.getElementById('split');
  var choiceText = document.getElementById('choice');
  var sendLink = document.getElementById('send');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cut = 50;
  var moving = 0;

  function pick(name, list, fallback) {
    var found = form.querySelector('input[name="' + name + '"]:checked');
    return found && Object.prototype.hasOwnProperty.call(list, found.value) ? found.value : fallback;
  }

  /* where the seam rests: a third of the sofa stays old, so the new cloth is always seen */
  function restingCut(size) {
    var b = sofaBounds(size);
    return (b.left + (b.right - b.left) * 0.34) / 10;
  }

  function setCut(value) {
    cut = Math.min(100, Math.max(0, value));
    stage.style.setProperty('--cut', cut.toFixed(2) + '%');
    range.value = String(Math.round(cut));
    range.setAttribute('aria-valuetext', Math.round(100 - cut) + ' feesad naya sofa');
  }

  function glide(to) {
    window.cancelAnimationFrame(moving);
    if (calm.matches) { setCut(to); return; }
    var from = cut;
    var start = null;
    function step(now) {
      if (start === null) { start = now; }
      var p = Math.min(1, (now - start) / 520);
      setCut(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) { moving = window.requestAnimationFrame(step); }
    }
    moving = window.requestAnimationFrame(step);
  }

  function render(first) {
    var seat = pick('seats', SEATS, '3');
    var cloth = pick('cloth', CLOTHS, 'velvet');
    var colour = pick('colour', COLOURS, 'maroon');
    var size = SEATS[seat];

    drawSofa(oldSvg, size, 'purana', '#a8977c', true);
    drawSofa(newSvg, size, cloth, COLOURS[colour].hex, false);

    form.querySelectorAll('[data-swatch]').forEach(function (svg) {
      paintSwatch(svg, svg.getAttribute('data-swatch'), COLOURS[colour].hex);
    });

    form.querySelectorAll('[data-colour]').forEach(function (svg) {
      paintSwatch(svg, cloth, COLOURS[svg.getAttribute('data-colour')].hex);
    });

    var words = size.label + ', ' + CLOTHS[cloth].label + ', ' + COLOURS[colour].label;
    choiceText.textContent = words;
    stage.setAttribute('aria-label', 'Sofay ki drawing: ' + words + '. Ek taraf purana, doosri taraf naya.');

    var message = 'Assalam o alaikum! Mujhe apne sofay par naya kapra lagwana hai.\n' +
      'Sofa: ' + size.label + '\n' +
      'Kapra: ' + CLOTHS[cloth].label + '\n' +
      'Rang: ' + COLOURS[colour].label + '\n' +
      'Sofay ki tasveer is message ke saath hai. Rate bata dein.';
    sendLink.setAttribute('href', 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(message));

    if (first) { setCut(restingCut(size)); } else { glide(restingCut(size)); }
  }

  /* a small cut of cloth with a pinked edge */
  function paintSwatch(svg, cloth, hex) {
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    var d = 'M0 7';
    var x;
    for (x = 0; x < 144; x += 12) { d += 'L' + (x + 6) + ' 0L' + (x + 12) + ' 7'; }
    d += 'V89';
    for (x = 144; x > 0; x -= 12) { d += 'L' + (x - 6) + ' 96L' + (x - 12) + ' 89'; }
    d += 'Z';
    make('path', { d: d, fill: hex }, svg);
    make('path', { d: d, fill: 'url(#p-' + cloth + ')' }, svg);
  }

  form.addEventListener('change', function (e) {
    if (e.target !== range) { render(false); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  range.addEventListener('input', function () {
    window.cancelAnimationFrame(moving);
    var v = Number(range.value);
    if (isFinite(v)) { setCut(v); }
  });

  range.addEventListener('focus', function () { stage.classList.add('keys'); });
  range.addEventListener('blur', function () { stage.classList.remove('keys'); });

  /* drag the seam with a finger or the mouse, scrolling up and down stays free */
  var dragging = false;
  function follow(e) {
    var box = stage.getBoundingClientRect();
    window.cancelAnimationFrame(moving);
    setCut(((e.clientX - box.left) / box.width) * 100);
  }
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) { return; }
    dragging = true;
    stage.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') { follow(e); }
  });
  stage.addEventListener('pointermove', function (e) { if (dragging) { follow(e); } });
  stage.addEventListener('pointerup', function (e) {
    if (dragging) { follow(e); }
    dragging = false;
  });
  stage.addEventListener('pointercancel', function () { dragging = false; });

  document.querySelectorAll('[data-cut]').forEach(function (button) {
    button.addEventListener('click', function () { glide(button.getAttribute('data-cut') === 'purana' ? 100 : 0); });
  });

  document.documentElement.classList.add('ready');
  render(true);
}());
