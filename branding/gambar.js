// The pictures, icons and logo of the Kuisytihar brand guideline 2.0, as pure
// functions that return SVG text. Copied from the bundle of the design system
// "Kuisytihar" (31 December 2026) with one addition: `bare: true` leaves the
// words out of a picture, for a page that writes them in HTML.
// No DOM here, so build/branding.js draws the still pictures at build time and
// branding/branding.js draws the interactive ones in the browser from the same
// code. A picture reads the colour tokens of branding/tokens.css; `flat: true`
// writes the hex values instead, for a file that leaves the page.

/* ---------- colour ---------------------------------------------------- */
// The three grounds. Pictures read the CSS tokens; `flat: true` writes the hex
// values instead, for a file that leaves the browser (PNG, PDF, Canva, video).
var TONES = {
  kertas: { ground: '#F7F7F5', text: '#0E1015', 'text-quiet': '#575A61', dot: '#B9BAB4', 'dot-won': '#D9F84A', 'dot-won-line': '#0E1015', 'shape-1': '#E9E9E4', 'shape-2': '#CFCFC8', line: '#0E1015', marker: '#D9F84A', 'on-marker': '#0E1015', action: '#D9F84A', 'on-action': '#0E1015', leak: '#A3401A' },
  lime: { ground: '#D9F84A', text: '#0E1015', 'text-quiet': '#3C4218', dot: '#A9C42F', 'dot-won': '#0E1015', 'dot-won-line': '#0E1015', 'shape-1': '#CDEB3F', 'shape-2': '#BBD934', line: '#0E1015', marker: '#F7F7F5', 'on-marker': '#0E1015', action: '#0E1015', 'on-action': '#D9F84A', leak: '#A3401A' },
  malam: { ground: '#0E1015', text: '#FCFCFC', 'text-quiet': '#B4B6BD', dot: '#565963', 'dot-won': '#D9F84A', 'dot-won-line': '#D9F84A', 'shape-1': '#1B1E26', 'shape-2': '#2C303B', line: '#FCFCFC', marker: '#D9F84A', 'on-marker': '#0E1015', action: '#D9F84A', 'on-action': '#0E1015', leak: '#E8845C' }
};
function col(o, k) { var hex = TONES[o.tone || 'kertas'][k]; return o.flat ? hex : 'var(--' + k + ', ' + hex + ')'; }
var SERIF = 'Newsreader, Georgia, serif', SANS = "'Hanken Grotesk', system-ui, sans-serif";
function face(o, serif) { return o.flat ? (serif ? SERIF : SANS) : 'var(--font-' + (serif ? 'serif' : 'sans') + ', ' + (serif ? SERIF : SANS) + ')'; }

/* ---------- small tools ----------------------------------------------- */
function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n1(v) { return Math.round(v * 10) / 10; }
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function open(o, w, h, label) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (o.box || '0 0 ' + w + ' ' + h) + '" width="' + (o.width || '100%') + '"' + (o.width ? ' height="' + n1(o.width * h / w) + '"' : '') + ' role="img" aria-label="' + esc(o.label || label) + '" style="display:block;overflow:visible">';
}
function dots(list, r, fill, line, sw) {
  if (!list.length) return '';
  return '<g style="fill:' + fill + (line ? ';stroke:' + line + ';stroke-width:' + n1(sw) : '') + '">' + list.map(function (p) { return '<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(p[2] || r) + '"/>'; }).join('') + '</g>';
}
function stroke(o, d, w, key) { return '<path d="' + d + '" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:' + col(o, key || 'line') + ';stroke-width:' + w + '"/>'; }
// Advance widths of the two brand faces in 1/100 em, characters 32 to 126.
var ADV = { serif: [22,28,37,59,59,81,73,20,29,29,43,51,25,36,24,40,59,59,59,59,59,59,59,59,59,59,26,27,51,51,51,46,89,73,66,71,77,65,61,76,82,35,46,75,62,100,78,78,63,78,67,57,68,78,71,100,74,70,64,33,40,33,51,41,50,47,56,45,57,47,36,51,57,29,26,56,28,85,59,53,57,56,41,40,36,55,54,76,52,54,44,32,25,32,51], sans: [26,24,34,70,56,75,69,17,22,22,40,56,24,33,24,42,56,56,56,56,56,56,56,56,56,56,24,24,56,56,56,52,87,64,60,70,68,58,56,73,68,25,55,63,50,84,68,75,55,77,60,56,59,66,66,96,64,60,58,26,45,26,55,40,29,54,59,52,59,54,34,51,55,23,23,53,26,83,55,58,59,59,41,47,35,55,52,75,52,52,47,24,26,24,56], strong: [26,25,36,70,56,74,70,19,26,26,40,56,24,33,24,42,56,56,56,56,56,56,56,56,56,56,24,24,56,56,56,52,87,66,61,71,68,58,56,73,69,26,55,65,50,85,68,75,56,78,61,57,58,66,67,97,66,62,60,29,46,29,60,46,31,54,58,52,58,54,34,52,56,24,24,55,27,84,56,57,58,58,42,47,36,56,53,75,53,53,47,27,27,27,56] };
function measure(s, size, serif, weight) { var A = ADV[serif ? 'serif' : (weight >= 600 ? 'strong' : 'sans')], w = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 32; w += c >= 0 && c < 95 ? A[c] : 52; } return w / 100 * size * (serif ? 1 : 1) - (serif ? .012 * size * s.length : 0); }
function wrap(s, width, size, serif, weight) {
  var out = [], line = '';
  String(s).split('\n').forEach(function (part) {
    line = '';
    part.split(' ').forEach(function (w) { if (line && measure((line + ' ' + w).trim(), size, serif, weight) > width) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
    out.push(line);
  });
  return out;
}
function text(o, s, x, y, t) {
  t = t || {};
  var size = t.size || 30, lines = t.width ? wrap(s, t.width, size, t.serif, t.weight) : String(s).split('\n'), lh = t.lh || 1.3;
  return '<text x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + (t.anchor || 'start') + '" style="font-family:' + face(o, t.serif).replace(/"/g, "'") + ';font-size:' + size + 'px;font-weight:' + (t.weight || (t.serif ? 500 : 400)) + (t.serif ? ";font-variation-settings:'opsz' 16;letter-spacing:-.012em" : '') + ';fill:' + col(o, t.fill || 'text') + '">' +
    lines.map(function (l, i) { return '<tspan x="' + n1(x) + '"' + (i ? ' dy="' + n1(size * lh) + '"' : '') + '>' + esc(l) + '</tspan>'; }).join('') + '</text>';
}
// Keeps every dot apart from the others, so a crowd can still be counted.
function scatter(count, sample, gap, rand) {
  var P = [], g = gap, tries = 0;
  while (P.length < count && g > 3) {
    var q = sample(rand); tries++;
    var ok = true;
    for (var i = P.length - 1; i >= 0; i--) { var dx = P[i][0] - q[0], dy = P[i][1] - q[1]; if (dx * dx + dy * dy < g * g) { ok = false; break; } }
    if (ok) P.push(q);
    if (tries > 900) { g *= 0.96; tries = 0; }
  }
  return P;
}
function sunflower(count, k) { var P = []; for (var i = 0; i < count; i++) { var R = k * Math.sqrt(i + 0.5), a = i * 2.399963; P.push([R * Math.cos(a), R * Math.sin(a)]); } return P; }
function pickSpread(P, m, k, phase) {
  var Rm = k * Math.sqrt(P.length), used = {}, out = [];
  for (var j = 0; j < m; j++) {
    var a = phase + j * 2.399963 * 1.0, q = (m < 9 ? (j % 2 ? 0.42 : 0.78) : Math.sqrt((j + 0.5) / m) * 0.94) * Rm;
    if (m < 9) a = phase + 2 * Math.PI * j / m;
    var tx = q * Math.cos(a), ty = q * Math.sin(a), best = -1, bd = 1e9;
    for (var i = 0; i < P.length; i++) if (!used[i]) { var dx = P[i][0] - tx, dy = P[i][1] - ty, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
    if (best >= 0) { used[best] = 1; out.push(best); }
  }
  return used;
}
function bez(B, t) { var u = 1 - t; return [0, 1].map(function (i) { return u * u * u * B[0][i] + 3 * u * u * t * B[1][i] + 3 * u * t * t * B[2][i] + t * t * t * B[3][i]; }); }
function smooth(t) { return t * t * (3 - 2 * t); }

/* ---------- the marker ------------------------------------------------- */
// One highlighter stroke, x y w h of the words it sits behind.
function markerPath(x, y, w, h) {
  var c = Math.min(h * .3, w * .3), L = function (a, b) { return n1(x + c * a) + ' ' + n1(y + h * b); }, M = function (a, b) { return n1(x + c + (w - 2 * c) * a) + ' ' + n1(y + h * b); }, R = function (a, b) { return n1(x + w - c + c * a) + ' ' + n1(y + h * b); };
  return 'M' + L(1, .04) + ' C' + M(.3, .01) + ' ' + M(.7, .02) + ' ' + R(0, .06) + ' C' + R(.5, .05) + ' ' + R(.82, .06) + ' ' + R(.9, .12) + ' C' + R(1, .27) + ' ' + R(.98, .72) + ' ' + R(.9, .87) + ' C' + R(.85, .95) + ' ' + R(.5, .945) + ' ' + R(0, .935) + ' C' + M(.7, .985) + ' ' + M(.3, .98) + ' ' + L(1, .965) + ' C' + L(.34, .96) + ' ' + L(.1, .94) + ' ' + L(.07, .83) + ' C' + L(.02, .67) + ' ' + L(.02, .38) + ' ' + L(.11, .22) + ' C' + L(.2, .08) + ' ' + L(.58, .055) + ' ' + L(1, .04) + ' Z';
}
function marker(o, x, y, w, h) { return '<path d="' + markerPath(x, y, w, h) + '" style="fill:' + col(o, 'marker') + '"/>'; }
// A pen arrow: shaft with a slight bend, open head.
function arrow(o, x1, y1, x2, y2, bend, w) {
  var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy), b = (bend == null ? .16 : bend) * L;
  var cx = mx - dy / L * b, cy = my + dx / L * b, a = Math.atan2(y2 - cy, x2 - cx), h = Math.min(26, L * .32);
  var pt = function (da) { return n1(x2 - h * Math.cos(a + da)) + ' ' + n1(y2 - h * Math.sin(a + da)); };
  return stroke(o, 'M' + n1(x1) + ' ' + n1(y1) + ' Q' + n1(cx) + ' ' + n1(cy) + ' ' + n1(x2) + ' ' + n1(y2), w || 4) + stroke(o, 'M' + pt(.52) + ' L' + n1(x2) + ' ' + n1(y2) + ' L' + pt(-.5), w || 4);
}

/* ---------- picture 1: LeadField --------------------------------------- */
// Every dot is one person. Up to 1,000 people.
function leadField(o) {
  o = o || {};
  var total = Math.max(1, Math.min(1000, Math.round(o.total == null ? 100 : o.total))), won = Math.max(0, Math.min(total, Math.round(o.won == null ? 4 : o.won)));
  var S = 400, k = Math.min(24, (S / 2 - 8) / Math.sqrt(Math.max(total, o.compareTo || 0))), r = k * .43;
  var P = sunflower(total, k), used = pickSpread(P, won, k, o.phase == null ? .5 : o.phase), A = [], B = [];
  P.forEach(function (p, i) { (used[i] ? B : A).push([p[0] + S / 2, p[1] + S / 2]); });
  return open(o, S, S, num(total) + ' leads, ' + num(won) + ' jadi pesakit') + dots(A, r, col(o, 'dot')) + dots(B, r * 1.17, col(o, 'dot-won'), col(o, 'dot-won-line'), Math.max(1.4, r * .38)) + '</svg>';
}

// Same people, seen as a stream: a crowd at the ad, a handful at the door.
function leadStream(o) {
  o = o || {};
  var wide = o.shape === 'wide', total = Math.max(10, Math.min(300, o.total == null ? 100 : o.total)), won = Math.max(0, Math.min(8, o.won == null ? 4 : o.won)), rest = total - won, rand = rng(o.seed || 11);
  var W = wide ? 1920 : 1080, H = wide ? 430 : 470, C = wide ? [[-70, 128], [560, -10], [980, 330], [1812, 176]] : [[-60, 135], [330, 0], [560, 385], [1010, 225]];
  var low = wide ? 414 : 452, edgeX = wide ? 1230 : 690, edgeY = wide ? 214 : 268, spread = wide ? 112 : 104, fallBy = wide ? 118 : 150, step = wide ? 400 : 230;
  var P = [], g = (wide ? 35 : 29) * Math.sqrt(100 / Math.max(100, total)), tries = 0, inkA = [], fade = ['', '', '', ''];
  while (P.length < rest && g > 6) {
    var t = Math.pow(rand(), 1.55) * .8, c = bez(C, t), w = spread * Math.pow(1 - t, 1.05) + 16, off = Math.max(-1, Math.min(1, (rand() + rand() + rand() - 1.5) * 1.05)), fall = Math.pow(rand(), 2.2) * fallBy * Math.max(0, t - .12) * 1.5;
    var q = [c[0] + (rand() * 2 - 1) * (wide ? 26 : 14), c[1] + off * w + fall], ok = q[0] > 14 && q[1] > 13 && q[1] < low && !(q[0] > edgeX && q[1] > edgeY); tries++;
    for (var i = P.length - 1; ok && i >= 0; i--) { var dx = P[i][0] - q[0], dy = P[i][1] - q[1]; if (dx * dx + dy * dy < g * g) ok = false; }
    if (ok) P.push(q);
    if (tries > 1500) { g *= .96; tries = 0; }
  }
  var r = (wide ? 12.5 : 10.5) * Math.sqrt(100 / Math.max(100, total)), s = open(o, W, H, num(total) + ' leads masuk, ' + num(won) + ' jadi pesakit');
  P.forEach(function (q) { fade[Math.min(3, Math.floor(Math.max(0, q[0] - 120) / step))] += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="' + n1(r) + '"/>'; });
  fade.forEach(function (d, i) { if (d) s += '<g style="fill:' + col(o, 'dot') + ';opacity:' + [1, .84, .68, .52][i] + '">' + d + '</g>'; });
  for (var j = 0; j < won; j++) { var z = bez(C, .996 - (won - 1 - j) * (.141 / Math.max(3, won - 1))); inkA.push(z); }
  return s + dots(inkA, wide ? 17 : 14, col(o, 'dot-won'), o.tone === 'kertas' || !o.tone ? col(o, 'dot-won-line') : null, 4) + '</svg>';
}

/* ---------- picture 2: Bottleneck -------------------------------------- */
function bottleneck(o) {
  o = o || {};
  var W = 1080, cy = 214, before = Math.max(0, Math.min(260, o.before == null ? 160 : o.before)), after = Math.max(0, Math.min(12, o.after == null ? 7 : o.after));
  var L = o.stages || ['Leads dari iklan', 'Chat WhatsApp', 'Booking'], rand = rng(5);
  var top = [[[-24, -162], [170, -180], [330, -168], [452, -80]], [[452, -80], [520, -32], [560, -30], [640, -30]], [[640, -30], [740, -30], [800, -78], [1104, -92]]];
  function half(x) { for (var i = 0; i < 3; i++) { var B = top[i]; if (x >= B[0][0] && x <= B[3][0]) { var lo = 0, hi = 1; for (var j = 0; j < 26; j++) { var m = (lo + hi) / 2; if (bez(B, m)[0] < x) lo = m; else hi = m; } return -bez(B, lo)[1]; } } return 0; }
  function edge(s) { var f = function (q) { return q[0] + ' ' + n1(cy + s * q[1]); }; return 'M' + f(top[0][0]) + top.map(function (B) { return ' C' + f(B[1]) + ' ' + f(B[2]) + ' ' + f(B[3]); }).join(''); }
  var T = edge(1), Bm = edge(-1), rev = top.slice().reverse().map(function (B) { var f = function (q) { return q[0] + ' ' + n1(cy - q[1]); }; return ' C' + f(B[2]) + ' ' + f(B[1]) + ' ' + f(B[0]); }).join('');
  var last = top[2][3];
  var crowd = scatter(before, function (r) { var x = Math.pow(r(), .8) * 470 - 8, h = Math.max(0, half(x) - 20); return [x, cy + (r() * 2 - 1) * h]; }, Math.min(34, 24.5 * Math.sqrt(230 / Math.max(1, before))), rand);
  var out = [], i;
  for (i = 0; i < 5; i++) out.push([498 + i * 31, cy]);
  var free = [[690, 2], [735, -20], [790, 22], [842, -12], [905, 12], [968, -28], [1030, 22], [712, 24], [870, 34], [936, -44], [1000, -4], [1052, -30]];
  for (i = 0; i < after; i++) out.push([free[i][0], cy + free[i][1]]);
  var s = open(o.bare ? Object.assign({}, o, { box: '0 28 1080 372' }) : o, W, 440, L.join(', kemudian ') + '. Paling ramai tersekat di ' + L[1] + '.');
  s += '<path d="' + T + ' L' + last[0] + ' ' + n1(cy - last[1]) + rev + ' Z" style="fill:' + col(o, 'shape-1') + '"/>';
  s += dots(crowd, 8.6, col(o, 'dot')) + dots(out, 9.6, col(o, 'dot-won'), col(o, 'dot-won-line'), 3);
  s += stroke(o, T, 5) + stroke(o, Bm, 5);
  if (o.bare) return s + '</svg>';
  s += text(o, o.note || 'Leads tersekat dekat sini', 610, 62, { size: 31, weight: 600 }) + arrow(o, 640, 84, 578, 160, -.12);
  s += text(o, L[0], 140, 434, { size: 31, weight: 600 }) + text(o, L[1], 536, 328, { size: 31, weight: 600 }) + text(o, L[2], 850, 374, { size: 31, weight: 600 });
  return s + '</svg>';
}

/* ---------- picture 3: NestedCircles ----------------------------------- */
// Area follows value. The last, smallest circle is the one that matters.
function nestedCircles(o) {
  o = o || {};
  var V = o.values || [{ value: 600, text: 'RM600', note: 'harga satu rawatan' }, { value: 360, text: 'RM360', note: 'untung kasar, lepas tolak kos bahan dan upah' }, { value: 36, text: 'RM36', note: 'maksimum kos per lead, kalau 10 leads baru dapat seorang pesakit' }];
  var W = 1080, R0 = 214, bx = 300, by = 452, max = V[0].value, R = V.map(function (v) { return R0 * Math.sqrt(v.value / max); });
  var fills = ['shape-1', 'shape-2', 'dot'], n = V.length, bare = o.bare, s = open(bare ? Object.assign({}, o, { box: '76 14 448 448' }) : o, W, 544, V.map(function (v) { return v.text + ' ' + v.note; }).join('. '));
  R.forEach(function (r, i) { var lastOne = i === n - 1; s += '<circle cx="' + bx + '" cy="' + n1(by - r) + '" r="' + n1(r) + '" style="fill:' + col(o, lastOne ? 'dot-won' : fills[i % 3]) + (lastOne ? ';stroke:' + col(o, 'line') + ';stroke-width:4' : '') + '"/>'; });
  if (bare) return s + '</svg>';
  var y = [];
  V.forEach(function (v, i) { y.push(i === n - 1 ? by - 72 : 54 + i * ((by - 72 - 54) / (n - 1)) * (n > 2 ? .92 : 1)); });
  V.forEach(function (v, i) {
    var lastOne = i === n - 1, a = [-48, -22, -10][Math.min(i, 2)] * Math.PI / 180, r = R[i];
    var px = lastOne ? bx + r + 2 : bx + r * Math.cos(a), py = lastOne ? by - r : by - r + r * Math.sin(a), size = lastOne ? 80 : 62;
    if (lastOne) s += marker(o, 573, y[i] - 50, measure(v.text, size, true) + 28, 88);
    s += stroke(o, 'M' + n1(px) + ' ' + n1(py) + ' C' + n1(px + 42) + ' ' + n1(py) + ' 540 ' + n1(y[i]) + ' 564 ' + n1(y[i]), 3) + dots([[px, py]], 6, col(o, 'line'));
    s += text(o, v.text, 586, y[i] + size * .27, { size: size, serif: true, fill: lastOne ? 'on-marker' : 'text' }) + text(o, v.note, 586, y[i] + size * .27 + 46, { size: 30, fill: 'text-quiet', width: 410, lh: 1.28 });
  });
  return s + '</svg>';
}

/* ---------- picture 4: TimeSpiral -------------------------------------- */
// One full turn is one working day (8 hours) unless perTurn says otherwise.
function timeSpiral(o) {
  o = o || {};
  var min = Math.max(1, Math.round(o.minutes == null ? 1000 : o.minutes)), per = o.perTurn || 480, turns = min / per, full = Math.max(2, Math.ceil(turns + .25)), cx = 262, cy = 262, step = Math.min(62, 236 / (full + 1)), r0 = 248 - step * full, wd = step * .55;
  function sp(t1) { var P = [], n = Math.max(2, Math.ceil(t1 * 60)); for (var i = 0; i <= n; i++) { var t = t1 * i / n, r = r0 + step * t, a = -Math.PI / 2 + 2 * Math.PI * t; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return P; }
  function path(P) { return 'M' + P.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join(' L'); }
  var go = sp(Math.min(turns, full)), e = go[go.length - 1], h = Math.floor(min / 60), m = min % 60;
  var big = [h ? h + ' jam' : '', m ? m + ' minit' : ''].filter(Boolean);
  var s = open(o.bare ? Object.assign({}, o, { box: '6 6 512 512' }) : o, 1080, 544, big.join(' ') + ' ' + (o.note || ''));
  s += stroke(o, path(sp(full)), n1(wd), 'shape-1') + stroke(o, path(go), n1(wd + 6)) + stroke(o, path(go), n1(wd), 'dot-won') + dots([e], Math.max(5, wd * .26), col(o, o.tone === 'malam' ? 'ground' : 'dot-won-line'));
  if (o.bare) return s + '</svg>';
  s += stroke(o, 'M' + n1(e[0] + 16) + ' ' + n1(e[1] - 14) + ' C' + n1(e[0] + 70) + ' ' + n1(e[1] - 52) + ' 520 ' + (big.length > 1 ? 128 : 178) + ' 572 ' + (big.length > 1 ? 142 : 192), 3);
  var y0 = big.length > 1 ? 166 : 216;
  s += text(o, big.join('\n'), 588, y0, { size: 92, serif: true, lh: 1.02 });
  s += text(o, o.note || 'masa untuk balas 100 leads, kalau setiap chat ambil 10 minit', 588, y0 + (big.length > 1 ? 160 : 66), { size: 32, width: 380, lh: 1.36 });
  s += text(o, o.scale || 'Satu pusingan penuh = ' + num(per / 60) + ' jam kerja seorang staff', 588, y0 + (big.length > 1 ? 160 : 66) + 168, { size: 28, fill: 'text-quiet', width: 380, lh: 1.32 });
  return s + '</svg>';
}

/* ---------- picture 5: LeakPath ---------------------------------------- */
// Width of the path follows the number of people still on it. Whoever leaves,
// falls out, one dot each. The biggest loss is brick; nothing else is.
function leakPath(o) {
  o = o || {};
  var S = o.stages || [{ name: 'Chat masuk', n: 96 }, { name: 'Dibalas', n: 51, lost: 'tak dibalas' }, { name: 'Menjawab', n: 32, lost: 'terus senyap' }, { name: 'Temujanji', n: 12, lost: 'tak jadi book' }, { name: 'Datang', n: 9, lost: 'tak datang' }];
  var W = 1080, N = S.length, x0 = o.margin == null ? 40 : o.margin, seg = (W - x0) / N, base = 250, TH = 150, max = Math.max(1, S[0].n), rand = rng(o.seed || 9);
  var lost = S.map(function (st, i) { return i ? Math.max(0, S[i - 1].n - st.n) : 0; }), worst = lost.indexOf(Math.max.apply(null, lost));
  if (lost[worst] === 0) worst = -1;
  var r = Math.max(2.6, Math.min(7.4, Math.sqrt((seg * TH * .62) / max / 3.9)));
  function th(n) { return n <= 0 ? 0 : Math.max(2 * r + 15, TH * n / max); }
  function wave(x) { return base + 10 * Math.sin(x / 170 + .6) - x * .012; }
  // half-thickness at x: eases from one stage's width to the next around the boundary
  function half(x) { var i = Math.max(0, Math.min(N - 1, Math.floor((x - x0) / seg))), t = (x - x0 - i * seg) / seg, a = th(S[i].n), b = i ? th(S[i - 1].n) : a; var z = i && t < .46 ? smooth(t / .46) : 1; return (b + (a - b) * z) / 2; }
  var topP = [], botRuns = [[]], x, area = [];
  for (x = -10; x <= W + 10; x += 10) {
    var c = wave(x), h = half(Math.max(x0, x)); topP.push([x, c - h]); area.push([x, c + h]);
    var i2 = Math.floor((x - x0) / seg), t2 = (x - x0 - i2 * seg) / seg, gap = i2 > 0 && lost[i2] > 0 && t2 > .1 && t2 < .36;
    if (gap) { if (botRuns[botRuns.length - 1].length) botRuns.push([]); } else botRuns[botRuns.length - 1].push([x, c + h]);
  }
  function line(P) { return 'M' + P.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join(' L'); }
  var s = open(o.bare ? Object.assign({}, o, { box: '0 158 1080 330' }) : o, W, 600, S.map(function (st) { return st.name + ' ' + num(st.n); }).join(', ') + (worst > 0 ? '. Bocor paling besar: ' + num(lost[worst]) + ' ' + (S[worst].lost || 'hilang') + '.' : ''));
  s += '<path d="' + line(topP) + ' L' + area.slice().reverse().map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join(' L') + ' Z" style="fill:' + col(o, 'shape-1') + '"/>';
  S.forEach(function (st, i) {
    var a = x0 + i * seg + (i ? seg * .34 : -x0 + 6), b = x0 + (i + 1) * seg + 6, isLast = i === N - 1;
    if (isLast) b = W - r - 4;
    var cnt = Math.min(st.n, 400), P, file = Math.floor((b - a) / (r * 2.6));
    if (cnt && cnt > file && th(st.n) < r * 5.4) { a = x0 + i * seg + seg * .1; file = Math.floor((b - a) / (r * 2.45)); }
    if (cnt && cnt <= file && th(st.n) < r * 5.4) { P = []; var sp = Math.min((b - a) / cnt, r * 4.6), st0 = a + r; for (var q0 = 0; q0 < cnt; q0++) { var X0 = st0 + q0 * sp; P.push([X0, wave(X0)]); } }
    else P = scatter(cnt, function (q) { var X = a + q() * (b - a), H = Math.max(0, half(X) - r - 5); return [X, wave(X) + (q() * 2 - 1) * H]; }, r * 2.5, rand);
    s += isLast ? dots(P, r * 1.02, col(o, 'dot-won'), col(o, 'dot-won-line'), Math.max(1.6, r * .4)) : dots(P, r, col(o, 'dot'));
  });
  s += stroke(o, line(topP), 5) + botRuns.filter(function (q) { return q.length > 1; }).map(function (q) { return stroke(o, line(q), 5); }).join('');
  S.forEach(function (st, i) {
    var X = x0 + i * seg + (i ? 12 : 0), key = i === worst ? 'leak' : 'dot';
    if (!o.bare) s += text(o, st.name, X, 66, { size: 29, weight: 600 }) + text(o, num(st.n), X, 122, { size: 58, serif: true });
    if (!lost[i]) return;
    var gx = x0 + i * seg + seg * .23, gy = wave(gx) + half(gx), n = Math.min(lost[i], 400), spreadY = Math.min(150, 26 + n * 2.6);
    var P = scatter(n, function (q) { var t = Math.pow(q(), .8), w = 16 + t * Math.min(58, 18 + n * .9); return [gx + (q() * 2 - 1) * w, gy + 14 + t * spreadY]; }, r * 2.5, rand);
    s += dots(P, r, col(o, key));
    if (o.bare) return;
    var ly = 520;
    s += text(o, num(lost[i]), X, ly, { size: 40, serif: true, fill: i === worst ? 'leak' : 'text' }) + text(o, st.lost || 'hilang', X, ly + 40, { size: 29, weight: i === worst ? 600 : 400, fill: i === worst ? 'leak' : 'text-quiet' });
  });
  return s + '</svg>';
}

// The same leak without numbers, for a closing card or a page header.
function leakScene(o) {
  o = o || {};
  var rand = rng(o.seed || 3), y = -960, up = 'M-20 74 C200 34 420 152 640 106 C800 70 940 30 1100 52', lo1 = 'M-20 200 C170 162 330 252 470 258', lo2 = 'M610 236 C780 204 940 156 1100 178';
  var B = [[-20, 74], [200, 34], [420, 152], [640, 106]], mid = function (x) { return bez(B, Math.max(0, Math.min(1, (x + 20) / 660)))[1] + 66; };
  var A = scatter(o.inside == null ? 75 : o.inside, function (r) { var x = 6 + r() * 534; return [x, mid(x) + (r() * 2 - 1) * 40]; }, 25, rand), F = scatter(o.lost == null ? 26 : o.lost, function (r) { var t = r(); return [540 + (r() + r() - 1) * (14 + 46 * t), 264 + t * 130]; }, 25, rand);
  return open(o, 1080, 400, o.label || 'Laluan leads yang bocor di tengah, hanya empat sampai ke hujung') + '<path d="' + up + ' L1100 178 C940 156 780 204 610 236 C560 250 520 258 470 258 C330 252 170 162 -20 200 Z" style="fill:' + col(o, 'shape-1') + '"/>' + dots(A, 8.6, col(o, 'dot')) + '<g style="opacity:.75">' + dots(F, 8.6, col(o, 'dot')) + '</g>' + dots([[690, 162], [800, 138], [905, 113], [1010, 106]], 11, col(o, 'dot-won'), o.tone === 'malam' || !o.flat ? col(o, 'dot-won-line') : col(o, 'line'), 3) + [up, lo1, lo2].map(function (q) { return stroke(o, q, 5); }).join('') + '</svg>';
}

/* ---------- the walked line: numbered steps, and a hand-drawn circle ----- */
function stepsLine(o) {
  o = o || {};
  var n = Math.max(2, Math.min(6, o.steps || 4)), row = o.row || 214, H = n * row, xs = [64, 100], y = function (i) { return row / 2 + i * row; }, d = 'M' + (xs[0] + 18) + ' ' + n1(y(0) - row * .44) + ' C' + (xs[0] + 4) + ' ' + n1(y(0) - row * .3) + ' ' + xs[0] + ' ' + n1(y(0) - row * .2) + ' ' + xs[0] + ' ' + n1(y(0)), i, s = open(o, 164, H, n + ' langkah');
  for (i = 0; i < n - 1; i++) d += ' C' + xs[i % 2] + ' ' + n1(y(i) + row * .42) + ' ' + xs[(i + 1) % 2] + ' ' + n1(y(i + 1) - row * .42) + ' ' + xs[(i + 1) % 2] + ' ' + n1(y(i + 1));
  d += ' C' + xs[(n - 1) % 2] + ' ' + n1(y(n - 1) + row * .3) + ' ' + (xs[(n - 1) % 2] - 14) + ' ' + n1(y(n - 1) + row * .4) + ' ' + (xs[(n - 1) % 2] - 10) + ' ' + n1(y(n - 1) + row * .46);
  s += stroke(o, d, 7, 'shape-2');
  for (i = 0; i < n; i++) s += '<circle cx="' + xs[i % 2] + '" cy="' + n1(y(i)) + '" r="36" style="fill:' + col(o, 'dot-won') + ';stroke:' + col(o, 'dot-won-line') + ';stroke-width:4"/>' + text(o, String(i + 1), xs[i % 2], y(i) + 13, { size: 38, weight: 600, anchor: 'middle', fill: 'on-action' });
  return s + '</svg>';
}
function handCircle(o) {
  o = o || {}; var a = (o.turn || 0) * 37;
  return open(o, 64, 64, o.done ? 'Dah siap' : 'Belum siap') + '<g transform="rotate(' + a + ' 32 32)">' + (o.done ? '<circle cx="32" cy="32" r="27" style="fill:' + col(o, 'marker') + '"/>' : '') + stroke(o, 'M32 4 C50 2 62 18 61 34 C60 51 46 62 29 60 C12 58 2 44 4 28 C6 12 20 1 38 4', 5.5) + '</g>' + (o.done ? stroke(o, 'M19 33 C24 37 27 41 30 46 C35 34 41 26 50 18', 6, 'on-marker') : '') + '</svg>';
}

/* ---------- picture 6: Congkak ----------------------------------------- */
// Seven holes from the ad to the clinic door. `hole` is the one being taught;
// `counts` are the people who stopped in each hole (the last one: who came).
var HOLES = ['Nampak', 'Klik', 'Chat', 'Dibalas', 'Follow up', 'Temujanji', 'Datang'];
function congkak(o) {
  o = o || {};
  var W = 1080, names = o.names || HOLES, C = o.counts || null, active = o.hole == null ? 4 : o.hole, gap = 138, cx0 = 126, rx = 57, ry = 53, rand = rng(3);
  function cyAt(i) { var t = (i - 3) / 3; return 150 - 26 * t * t; }
  var s = open(o.bare ? Object.assign({}, o, { box: '8 26 1064 218' }) : o, W, C ? 376 : 334, 'Papan congkak tujuh lubang: ' + names.join(', ') + '.' + (active ? ' Lubang yang ditanda: ' + names[active - 1] + '.' : ''));
  s += '<path d="M18 74 C40 34 84 40 128 50 C300 84 780 84 952 50 C996 40 1040 34 1062 74 C1080 130 1010 190 930 208 C760 244 320 244 150 208 C70 190 0 130 18 74 Z" stroke-linejoin="round" style="fill:' + col(o, 'shape-1') + ';stroke:' + col(o, 'line') + ';stroke-width:5"/>';
  for (var i = 0; i < 7; i++) {
    var x = cx0 + i * gap, y = cyAt(i) - 6, on = i + 1 === active;
    s += on ? '<ellipse cx="' + x + '" cy="' + n1(y) + '" rx="' + rx + '" ry="' + ry + '" style="fill:' + col(o, 'marker') + ';stroke:' + col(o, 'line') + ';stroke-width:5"/>' : '<ellipse cx="' + x + '" cy="' + n1(y) + '" rx="' + rx + '" ry="' + ry + '" style="fill:' + col(o, 'dot') + '"/><ellipse cx="' + x + '" cy="' + n1(y + 5) + '" rx="' + (rx - 4) + '" ry="' + (ry - 5) + '" style="fill:' + col(o, 'shape-2') + '"/>';
    var n = C ? C[i] : (on ? (o.stuck == null ? 14 : o.stuck) : 0);
    if (n > 0) {
      n = Math.min(n, 120);
      var k = Math.min(13, (ry - 9) / Math.sqrt(n)), P = sunflower(n, k).map(function (p) { return [x + p[0] * 1.08, y + p[1]]; }), r = Math.min(6.6, k * .44), won = C && i === 6;
      s += won && !on ? dots(P, r * 1.05, col(o, 'dot-won'), col(o, 'dot-won-line'), Math.max(1.4, r * .36)) : dots(P, r, col(o, on ? 'on-marker' : (o.tone === 'malam' ? 'text-quiet' : 'line')));
    }
    if (o.bare) continue;
    s += text(o, String(i + 1), x, 282, { size: 40, serif: true, anchor: 'middle', fill: on ? 'text' : 'text-quiet' }) + text(o, names[i], x, 322, { size: 28, weight: on ? 600 : 400, anchor: 'middle', fill: on ? 'text' : 'text-quiet' });
    if (C && C[i] != null) s += text(o, num(C[i]), x, 364, { size: 29, weight: 600, anchor: 'middle' });
  }
  return s + '</svg>';
}

/* ---------- picture 7: SamePair (Cuba Ukur) ---------------------------- */
// Two things that look different and are drawn from the same numbers.
function samePair(o) {
  o = o || {};
  var kind = o.kind || 'syiling', W = 1080, H = 560, s = '', f = col(o, 'dot-won'), ln = col(o, 'line'), g = col(o, 'shape-2');
  var lime = 'fill:' + f + ';stroke:' + ln + ';stroke-width:5', i;
  function tick(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L * 15, ny = dx / L * 15; return stroke(o, 'M' + n1(x1) + ' ' + n1(y1) + ' L' + n1(x2) + ' ' + n1(y2) + ' M' + n1(x1 - nx) + ' ' + n1(y1 - ny) + ' L' + n1(x1 + nx) + ' ' + n1(y1 + ny) + ' M' + n1(x2 - nx) + ' ' + n1(y2 - ny) + ' L' + n1(x2 + nx) + ' ' + n1(y2 + ny), 5); }
  if (kind === 'syiling') {
    var R = 76, A = [292, 280], B = [806, 280];
    for (i = 0; i < 6; i++) s += '<circle cx="' + n1(A[0] + 186 * Math.cos(i * Math.PI / 3 + .5)) + '" cy="' + n1(A[1] + 186 * Math.sin(i * Math.PI / 3 + .5)) + '" r="86" style="fill:' + g + '"/>';
    for (i = 0; i < 9; i++) s += '<circle cx="' + n1(B[0] + 122 * Math.cos(i * Math.PI / 4.5)) + '" cy="' + n1(B[1] + 122 * Math.sin(i * Math.PI / 4.5)) + '" r="22" style="fill:' + g + '"/>';
    s += '<circle cx="' + A[0] + '" cy="' + A[1] + '" r="' + R + '" style="' + lime + '"/><circle cx="' + B[0] + '" cy="' + B[1] + '" r="' + R + '" style="' + lime + '"/>';
    if (o.reveal) s += tick(A[0] - R, A[1], A[0] + R, A[1]) + tick(B[0] - R, B[1], B[0] + R, B[1]);
  } else if (kind === 'kuih') {
    var K = 98, a1 = [300, 280], b1 = [796, 280];
    s += '<circle cx="' + a1[0] + '" cy="' + a1[1] + '" r="238" style="fill:' + g + '"/><circle cx="' + a1[0] + '" cy="' + a1[1] + '" r="196" style="fill:' + col(o, 'shape-1') + '"/><circle cx="' + b1[0] + '" cy="' + b1[1] + '" r="140" style="fill:' + g + '"/><circle cx="' + b1[0] + '" cy="' + b1[1] + '" r="118" style="fill:' + col(o, 'shape-1') + '"/>';
    [a1, b1].forEach(function (c) { s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + K + '" style="' + lime + '"/>' + stroke(o, sunflower(19, 19).map(function (p, i) { var t = i * 1.9, x = c[0] + p[0], y = c[1] + p[1]; return 'M' + n1(x - 7 * Math.cos(t)) + ' ' + n1(y - 7 * Math.sin(t)) + ' l' + n1(14 * Math.cos(t)) + ' ' + n1(14 * Math.sin(t)); }).join(' '), 4); });
    if (o.reveal) s += tick(a1[0] - K, a1[1], a1[0] + K, a1[1]) + tick(b1[0] - K, b1[1], b1[0] + K, b1[1]);
  } else if (kind === 'pisang') {
    var r1 = 560, r2 = 420, half = 24 * Math.PI / 180;
    var arc = function (cx, cy) { var p = function (r, a) { return n1(cx + r * Math.sin(a)) + ' ' + n1(cy - r * Math.cos(a)); }; return 'M' + p(r1, -half) + ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(r1, half) + ' L' + p(r2, half) + ' A' + r2 + ' ' + r2 + ' 0 0 0 ' + p(r2, -half) + ' Z'; };
    [[500, 632], [560, 838]].forEach(function (c) {
      var at = function (r, a) { return n1(c[0] + r * Math.sin(a)) + ' ' + n1(c[1] - r * Math.cos(a)); }, mid = r2 + 62;
      s += stroke(o, 'M' + at(r1 - 14, -half) + ' Q' + at(r1 + 10, -half - .035) + ' ' + at(r1 + 34, -half - .07), 16) + '<path d="' + arc(c[0], c[1]) + '" stroke-linejoin="round" style="' + lime + '"/>' + stroke(o, 'M' + at(mid, -half * .86) + ' A' + mid + ' ' + mid + ' 0 0 1 ' + at(mid, half * .8), 4) + '<path d="M' + at(r2 + 34, half) + ' L' + at(r2, half) + ' L' + at(r2, half - .06) + ' Z" stroke-linejoin="round" style="fill:' + ln + ';stroke:' + ln + ';stroke-width:5"/>';
    });
    if (o.reveal) { var d = r1 * Math.sin(half); s += tick(500 - d, 38, 500 + d, 38) + tick(560 - d, 516, 560 + d, 516); }
  } else {
    // Shepard's tables: both tops are the parallelogram 300 x 150 at 60 degrees.
    var q = function (P, legs) { var body = ''; legs.forEach(function (l) { body += stroke(o, 'M' + l[0] + ' ' + l[1] + ' L' + l[0] + ' ' + (l[1] + l[2]), 16) + stroke(o, 'M' + l[0] + ' ' + l[1] + ' L' + l[0] + ' ' + (l[1] + l[2]), 7, 'ground'); }); return body + '<path d="M' + P.map(function (p) { return n1(p[0]) + ' ' + n1(p[1]); }).join(' L') + ' Z" stroke-linejoin="round" style="' + lime + '"/>'; };
    var c = Math.cos(Math.PI / 3), z = Math.sin(Math.PI / 3), T = function (x, y, w, l) { return [[x, y], [x + w, y], [x + w + l * c, y - l * z], [x + l * c, y - l * z]]; };
    var a = T(150, 372, 150, 300), b = T(560, 372, 300, 150);
    s += q(a, [[168, 372, 120], [282, 372, 120], [430, 132, 120]]) + q(b, [[580, 372, 120], [842, 372, 120], [918, 262, 104]]);
    if (o.reveal) s += tick(a[0][0] - 26, a[0][1], a[3][0] - 26, a[3][1]) + tick(b[0][0], b[0][1] + 30, b[1][0], b[1][1] + 30);
  }
  return open(o, W, H, 'Dua benda yang sama saiz, tapi nampak berbeza') + s + '</svg>';
}

/* ---------- picture 8: DecisionLines ----------------------------------- */
// One line per ad, one dot per patient it brought. The line's ending is the
// decision: tutup stops, biar runs on, uji splits.
function decisionLines(o) {
  o = o || {};
  var A = o.ads || [{ name: 'Iklan A', patients: 0, decision: 'tutup' }, { name: 'Iklan B', patients: 5, decision: 'biar' }, { name: 'Iklan C', patients: 1, decision: 'uji' }];
  var W = 1080, row = 176, s = open(o, W, A.length * row + 8, A.map(function (a) { return a.name + ' ' + a.decision + ', ' + a.patients + ' pesakit'; }).join('. '));
  A.forEach(function (a, i) {
    var y = i * row + 112, d = String(a.decision).toLowerCase(), wob = [6, -5, 4, -6][i % 4], stop = d === 'tutup' ? 560 : (d === 'uji' ? 600 : W + 12);
    var yAt = function (x) { return y + wob * Math.sin(x / 120 + i); };
    var P = [], x; for (x = 10; x <= stop; x += 12) P.push(n1(x) + ' ' + n1(yAt(x)));
    s += stroke(o, 'M' + P.join(' L'), 8);
    if (d === 'tutup') s += stroke(o, 'M' + n1(stop - 2) + ' ' + n1(yAt(stop) - 32) + ' C' + (stop + 3) + ' ' + n1(yAt(stop) - 8) + ' ' + (stop - 5) + ' ' + n1(yAt(stop) + 10) + ' ' + stop + ' ' + n1(yAt(stop) + 34), 11);
    if (d === 'uji') { var e = yAt(stop); s += stroke(o, 'M' + (stop - 6) + ' ' + n1(e) + ' C' + (stop + 80) + ' ' + n1(e) + ' ' + (stop + 90) + ' ' + n1(e - 46) + ' ' + (stop + 180) + ' ' + n1(e - 46) + ' L' + (W + 12) + ' ' + n1(e - 42), 8) + stroke(o, 'M' + (stop - 6) + ' ' + n1(e) + ' C' + (stop + 80) + ' ' + n1(e) + ' ' + (stop + 90) + ' ' + n1(e + 34) + ' ' + (stop + 180) + ' ' + n1(e + 34) + ' L' + (W + 12) + ' ' + n1(e + 38), 8); }
    var n = Math.min(12, Math.max(0, a.patients || 0)), D = [], span = d === 'biar' ? 640 : 430; for (var j = 0; j < n; j++) { var X = 92 + j * Math.min(74, span / Math.max(1, n)); D.push([X, yAt(X)]); }
    s += dots(D, 16, col(o, 'dot-won'), col(o, 'dot-won-line'), 4);
    if (!o.bare) s += text(o, a.name, 0, y - 48, { size: 31, weight: 600 }) + text(o, (a.patients || 0) + ' pesakit', 18 + measure(a.name, 31, false, 600), y - 48, { size: 28, fill: 'text-quiet' });
    var word = d.charAt(0).toUpperCase() + d.slice(1);
    s += d === 'tutup' ? text(o, word, stop + 44, y + 20, { size: 62, serif: true }) : d === 'biar' ? text(o, word, 836, y - 34, { size: 62, serif: true }) : text(o, word, 836, y - 78, { size: 62, serif: true });
  });
  return s + '</svg>';
}

/* ---------- twelve icons ------------------------------------------------ */
// 7 holes, 2 amounts, 3 decisions. 96 x 96, outline 5, one lime part each.
var ICONS = {
  nampak: ['M10 50 C22 28 36 22 48 22 C62 22 76 30 87 50 C74 70 61 76 48 76 C34 76 21 69 10 50 Z', '<circle cx="48" cy="49" r="14" class="f"/>'],
  klik: ['M44 45 L82 58 L64 66 L56 84 Z', '<circle cx="40" cy="41" r="9" class="f"/>', 'M40 13 V20 M16 25 L22 30 M12 48 L20 47 M64 22 L59 27'],
  chat: ['M14 44 C14 26 29 17 49 17 C70 17 83 28 83 44 C83 61 68 71 49 71 C44 71 39 70 35 69 L19 80 L23 63 C17 58 14 52 14 44 Z', '<circle cx="33" cy="45" r="5.5" class="f"/><circle cx="49" cy="45" r="5.5" class="f"/><circle cx="65" cy="45" r="5.5" class="f"/>'],
  dibalas: ['M10 33 C10 20 21 13 35 13 C50 13 60 21 60 33 C60 45 50 52 35 52 C32 52 29 52 26 51 L15 59 L18 47 C13 43 10 38 10 33 Z', '<path d="M86 60 C86 47 76 40 62 40 C47 40 37 48 37 60 C37 72 47 79 62 79 C65 79 68 79 71 78 L82 86 L79 74 C84 70 86 65 86 60 Z" class="f"/>'],
  'follow-up': ['M20 56 C16 34 32 17 52 18 C70 19 82 34 80 52 C78 70 62 81 45 78 M45 78 L56 67 M45 78 L58 86', '<circle cx="20" cy="57" r="9" class="f"/>'],
  temujanji: ['M15 25 C36 22 61 22 82 25 C84 44 84 61 81 80 C60 83 37 83 16 80 C13 61 13 44 15 25 Z M15 41 C38 39 60 39 83 41 M32 14 V30 M64 14 V30', '<circle cx="61" cy="61" r="9" class="f"/>'],
  datang: ['M27 84 V20 C41 16 57 16 71 20 V84 M12 84 H86', '<circle cx="49" cy="62" r="11" class="f"/>', 'M60 41 V46'],
  duit: ['M48 12 A36 36 0 1 0 48.1 12 Z', '<circle cx="48" cy="48" r="20" class="f"/>'],
  masa: ['M48 12 A36 36 0 1 0 48.1 12 Z', '<path d="M48 48 V20 A28 28 0 0 1 76 48 Z" class="f"/>', 'M48 48 V20 M48 48 H70'],
  tutup: ['M20 50 C32 47 44 52 58 49 M59 27 C61 42 57 56 60 72', '<circle cx="19" cy="50" r="9" class="f"/>'],
  biar: ['M20 50 C38 45 58 54 88 48 M88 48 L75 38 M88 48 L76 60', '<circle cx="19" cy="50" r="9" class="f"/>'],
  uji: ['M20 50 C38 50 42 50 50 48 C60 45 62 27 86 27 M50 48 C60 52 62 71 86 71', '<circle cx="19" cy="50" r="9" class="f"/>']
};
function icon(o) {
  o = o || {};
  var I = ICONS[o.name || 'chat'], f = 'style="fill:' + col(o, 'dot-won') + ';stroke:' + col(o, 'line') + ';stroke-width:5" stroke-linejoin="round"';
  if (!I) return '';
  return open(o, 96, 96, o.name) + '<path d="' + I[0] + '" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:' + col(o, 'line') + ';stroke-width:5"/>' + I[1].replace(/class="f"/g, f) + (I[2] ? stroke(o, I[2], 5) : '') + '</svg>';
}

/* ---------- logo --------------------------------------------------------- */
var LOGO = /*LOGO*/{"w":{"vb":"0 0 821.91 106.44","d":"M62.82 103.22 36.32 59.67 23.28 75.43V103.22H1.5V3.22H23.28V31.44V50.78H24.14L38.32 31.44L60.81 3.22H85.46L51.79 44.34L88.46 103.22ZM95.63 3.22H116.83V64.54Q116.83 71.56 118.62 76.21Q120.41 80.87 124.42 83.23Q128.44 85.6 134.88 85.6Q141.33 85.6 145.27 83.23Q149.21 80.87 151.07 76.21Q152.93 71.56 152.93 64.54V3.22H174.14V62.25Q174.14 77 170.27 86.46Q166.4 95.91 157.81 100.43Q149.21 104.94 134.88 104.94Q120.56 104.94 111.96 100.43Q103.36 95.91 99.5 86.46Q95.63 77 95.63 62.25ZM234.31 103.22H186.75V85.88H199.64V20.56H186.75V3.22H234.31V20.56H221.42V85.88H234.31ZM279.87 104.94Q266.83 104.94 257.59 100.35Q248.35 95.77 241.9 88.75L256.23 74.28Q261.24 80.01 267.62 82.88Q273.99 85.74 281.3 85.74Q289.32 85.74 293.19 82.45Q297.06 79.15 297.06 73.71Q297.06 70.99 296.13 68.76Q295.2 66.54 292.69 65.04Q290.18 63.54 285.46 62.96L275.57 61.67Q265.11 60.24 258.31 56.44Q251.5 52.65 248.21 46.41Q244.91 40.18 244.91 31.87Q244.91 22.85 249.42 16.04Q253.94 9.24 262.32 5.37Q270.7 1.5 282.45 1.5Q293.77 1.5 302.36 5.15Q310.96 8.81 317.12 15.54L302.65 30.15Q299.07 26 293.98 23.35Q288.89 20.7 281.16 20.7Q273.85 20.7 270.27 23.28Q266.69 25.86 266.69 30.44Q266.69 33.88 267.91 36.03Q269.12 38.18 271.77 39.32Q274.42 40.47 278.58 41.19L288.46 42.76Q298.78 44.34 305.51 48.06Q312.25 51.79 315.54 57.8Q318.84 63.82 318.84 72.42Q318.84 82.02 314.32 89.32Q309.81 96.63 301.07 100.78Q292.33 104.94 279.87 104.94ZM372.56 103.22H350.64V64.11L316.4 3.22H340.76L362.25 43.05H362.53L383.16 3.22H406.8L372.56 63.96ZM483.31 22.56H456.23V103.22H434.45V22.56H407.38V3.22H483.31ZM536.32 103.22H488.75V85.88H501.64V20.56H488.75V3.22H536.32V20.56H523.42V85.88H536.32ZM609.38 103.22V62.25H571.27V103.22H549.5V3.22H571.27V43.05H609.38V3.22H631.16V103.22ZM732.45 103.22H709.81L702.65 79.44H669.27L662.1 103.22H640.04L672.99 3.22H699.93ZM697.35 60.96 691.19 40.18 686.17 22.99H685.46L680.58 40.18L674.42 60.96ZM763.11 66.54V103.22H741.33V3.22H788.75Q798.06 3.22 804.8 7.23Q811.53 11.24 815.26 18.41Q818.98 25.57 818.98 35.17Q818.98 45.2 814.47 52.86Q809.95 60.53 800.79 63.96L820.41 103.22H796.2L778.72 66.54ZM763.11 48.21H786.03Q789.32 48.21 791.62 47.06Q793.91 45.91 795.2 43.69Q796.49 41.47 796.49 38.32V32.02Q796.49 28.72 795.2 26.57Q793.91 24.42 791.62 23.28Q789.32 22.13 786.03 22.13H763.11Z"},"t":{"vb":"0 0 821.91 235.84","d":"M62.82 103.22 36.32 59.67 23.28 75.43V103.22H1.5V3.22H23.28V31.44V50.78H24.14L38.32 31.44L60.81 3.22H85.46L51.79 44.34L88.46 103.22ZM95.63 3.22H116.83V64.54Q116.83 71.56 118.62 76.21Q120.41 80.87 124.42 83.23Q128.44 85.6 134.88 85.6Q141.33 85.6 145.27 83.23Q149.21 80.87 151.07 76.21Q152.93 71.56 152.93 64.54V3.22H174.14V62.25Q174.14 77 170.27 86.46Q166.4 95.91 157.81 100.43Q149.21 104.94 134.88 104.94Q120.56 104.94 111.96 100.43Q103.36 95.91 99.5 86.46Q95.63 77 95.63 62.25ZM234.31 103.22H186.75V85.88H199.64V20.56H186.75V3.22H234.31V20.56H221.42V85.88H234.31ZM279.87 104.94Q266.83 104.94 257.59 100.35Q248.35 95.77 241.9 88.75L256.23 74.28Q261.24 80.01 267.62 82.88Q273.99 85.74 281.3 85.74Q289.32 85.74 293.19 82.45Q297.06 79.15 297.06 73.71Q297.06 70.99 296.13 68.76Q295.2 66.54 292.69 65.04Q290.18 63.54 285.46 62.96L275.57 61.67Q265.11 60.24 258.31 56.44Q251.5 52.65 248.21 46.41Q244.91 40.18 244.91 31.87Q244.91 22.85 249.42 16.04Q253.94 9.24 262.32 5.37Q270.7 1.5 282.45 1.5Q293.77 1.5 302.36 5.15Q310.96 8.81 317.12 15.54L302.65 30.15Q299.07 26 293.98 23.35Q288.89 20.7 281.16 20.7Q273.85 20.7 270.27 23.28Q266.69 25.86 266.69 30.44Q266.69 33.88 267.91 36.03Q269.12 38.18 271.77 39.32Q274.42 40.47 278.58 41.19L288.46 42.76Q298.78 44.34 305.51 48.06Q312.25 51.79 315.54 57.8Q318.84 63.82 318.84 72.42Q318.84 82.02 314.32 89.32Q309.81 96.63 301.07 100.78Q292.33 104.94 279.87 104.94ZM372.56 103.22H350.64V64.11L316.4 3.22H340.76L362.25 43.05H362.53L383.16 3.22H406.8L372.56 63.96ZM483.31 22.56H456.23V103.22H434.45V22.56H407.38V3.22H483.31ZM536.32 103.22H488.75V85.88H501.64V20.56H488.75V3.22H536.32V20.56H523.42V85.88H536.32ZM609.38 103.22V62.25H571.27V103.22H549.5V3.22H571.27V43.05H609.38V3.22H631.16V103.22ZM732.45 103.22H709.81L702.65 79.44H669.27L662.1 103.22H640.04L672.99 3.22H699.93ZM697.35 60.96 691.19 40.18 686.17 22.99H685.46L680.58 40.18L674.42 60.96ZM763.11 66.54V103.22H741.33V3.22H788.75Q798.06 3.22 804.8 7.23Q811.53 11.24 815.26 18.41Q818.98 25.57 818.98 35.17Q818.98 45.2 814.47 52.86Q809.95 60.53 800.79 63.96L820.41 103.22H796.2L778.72 66.54ZM763.11 48.21H786.03Q789.32 48.21 791.62 47.06Q793.91 45.91 795.2 43.69Q796.49 41.47 796.49 38.32V32.02Q796.49 28.72 795.2 26.57Q793.91 24.42 791.62 23.28Q789.32 22.13 786.03 22.13H763.11Z","d2":"M1.5 217.83V163.48H19.72Q26.49 163.48 31.52 166.48Q36.54 169.48 39.26 175.51Q41.99 181.55 41.99 190.66Q41.99 199.77 39.26 205.8Q36.54 211.83 31.52 214.83Q26.49 217.83 19.72 217.83ZM8.04 212.07H19.72Q24.24 212.07 27.66 210.04Q31.09 208.02 33.04 204.24Q34.98 200.47 34.98 195.09V186.22Q34.98 180.85 33.04 177.03Q31.09 173.21 27.66 171.23Q24.24 169.24 19.72 169.24H8.04ZM56.24 168.23Q54.29 168.23 53.36 167.26Q52.42 166.29 52.42 164.73V163.72Q52.42 162.16 53.36 161.19Q54.29 160.21 56.24 160.21Q58.26 160.21 59.16 161.19Q60.05 162.16 60.05 163.72V164.73Q60.05 166.29 59.16 167.26Q58.26 168.23 56.24 168.23ZM53.12 217.83V177.65H59.35V217.83ZM97.35 217.83V211.29H97.04Q95.87 214.17 93.34 216.47Q90.81 218.76 85.75 218.76Q79.6 218.76 75.9 214.75Q72.2 210.74 72.2 203.43V177.65H78.43V202.34Q78.43 207.71 80.76 210.43Q83.1 213.16 87.62 213.16Q90.11 213.16 92.33 212.34Q94.55 211.52 95.95 209.81Q97.35 208.1 97.35 205.45V177.65H103.58V217.83ZM116.82 217.83V160.21H123.04V189.57V196.73H123.36L129.51 189.88L140.87 177.65H148.43L133.56 193.54L149.91 217.83H142.35L129.04 197.35L123.04 203.5V217.83ZM181.83 217.83V211.29H181.52Q180.35 214.17 177.82 216.47Q175.29 218.76 170.23 218.76Q164.08 218.76 160.38 214.75Q156.68 210.74 156.68 203.43V177.65H162.91V202.34Q162.91 207.71 165.25 210.43Q167.58 213.16 172.1 213.16Q174.59 213.16 176.81 212.34Q179.03 211.52 180.43 209.81Q181.83 208.1 181.83 205.45V177.65H188.06V217.83ZM207.52 217.83H201.3V177.65H207.52V185.05H207.91Q208.61 183.1 210.09 181.43Q211.57 179.76 213.91 178.7Q216.25 177.65 219.52 177.65H221.93V183.88H218.27Q214.92 183.88 212.51 184.78Q210.09 185.67 208.81 187.15Q207.52 188.63 207.52 190.58ZM227.61 208.72Q230.1 208.72 231.23 210Q232.36 211.29 232.36 213.31V214.4Q232.36 217.52 230.49 221.41Q228.63 225.3 225.28 228.19H220.06Q222.4 225.69 223.84 223.48Q225.28 221.26 225.9 218.53Q224.34 218.14 223.6 217.05Q222.86 215.96 222.86 214.4V213.31Q222.86 211.29 224.03 210Q225.2 208.72 227.61 208.72ZM263.2 217.83V160.21H269.43V184.19H269.74Q271.29 180.38 274.33 178.55Q277.37 176.72 281.49 176.72Q286.55 176.72 290.21 179.29Q293.87 181.86 295.86 186.57Q297.84 191.28 297.84 197.74Q297.84 204.13 295.86 208.88Q293.87 213.63 290.21 216.19Q286.55 218.76 281.49 218.76Q277.37 218.76 274.45 216.9Q271.53 215.03 269.74 211.29H269.43V217.83ZM279.78 213.16Q285.08 213.16 288.11 209.85Q291.15 206.54 291.15 201.17V194.32Q291.15 188.94 288.11 185.63Q285.08 182.32 279.78 182.32Q276.98 182.32 274.6 183.34Q272.23 184.35 270.83 186.06Q269.43 187.78 269.43 190.03V204.98Q269.43 207.55 270.83 209.38Q272.23 211.21 274.6 212.18Q276.98 213.16 279.78 213.16ZM333.12 217.83V211.29H332.8Q331.64 214.17 329.11 216.47Q326.58 218.76 321.51 218.76Q315.36 218.76 311.67 214.75Q307.97 210.74 307.97 203.43V177.65H314.2V202.34Q314.2 207.71 316.53 210.43Q318.87 213.16 323.38 213.16Q325.88 213.16 328.09 212.34Q330.31 211.52 331.71 209.81Q333.12 208.1 333.12 205.45V177.65H339.35V217.83ZM352.58 217.83V160.21H358.81V189.57V196.73H359.12L365.27 189.88L376.64 177.65H384.19L369.32 193.54L385.67 217.83H378.12L364.81 197.35L358.81 203.5V217.83ZM425.93 217.83H422.42Q419.93 217.83 418.38 216.78Q416.82 215.73 416.12 213.86Q415.42 211.99 415.42 209.58V209.03L417.83 211.29H415.11Q413.86 214.95 410.78 216.86Q407.71 218.76 403.5 218.76Q397.12 218.76 393.58 215.49Q390.03 212.22 390.03 206.62Q390.03 202.8 391.9 200.19Q393.77 197.59 397.55 196.22Q401.32 194.86 407.16 194.86H415.11V190.89Q415.11 186.61 412.77 184.35Q410.43 182.09 405.61 182.09Q402.02 182.09 399.53 183.73Q397.04 185.36 395.41 188.09L391.67 184.58Q393.3 181.39 396.89 179.05Q400.47 176.72 405.92 176.72Q413.16 176.72 417.25 180.3Q421.33 183.88 421.33 190.27V212.38H425.93ZM415.11 199.53H406.85Q401.56 199.53 399.07 201.09Q396.57 202.65 396.57 205.61V207.24Q396.57 210.2 398.75 211.83Q400.93 213.47 404.52 213.47Q407.63 213.47 410.01 212.5Q412.38 211.52 413.74 209.85Q415.11 208.18 415.11 206.15ZM441.03 217.83H434.8V177.65H441.03V184.19H441.34Q442.82 180.77 445.51 178.74Q448.2 176.72 452.71 176.72Q458.94 176.72 462.56 180.73Q466.18 184.74 466.18 192.06V217.83H459.95V193.15Q459.95 187.78 457.66 185.05Q455.36 182.32 450.84 182.32Q448.35 182.32 446.09 183.14Q443.84 183.96 442.43 185.67Q441.03 187.39 441.03 189.96ZM523.1 217.83V211.29H522.79Q521 215.03 518.08 216.9Q515.16 218.76 511.03 218.76Q506.05 218.76 502.35 216.19Q498.65 213.63 496.67 208.88Q494.68 204.13 494.68 197.74Q494.68 191.28 496.67 186.57Q498.65 181.86 502.35 179.29Q506.05 176.72 511.03 176.72Q515.16 176.72 518.19 178.55Q521.23 180.38 522.79 184.19H523.1V160.21H529.33V217.83ZM512.74 213.16Q515.63 213.16 517.96 212.18Q520.3 211.21 521.7 209.38Q523.1 207.55 523.1 204.98V190.03Q523.1 187.78 521.7 186.06Q520.3 184.35 517.96 183.34Q515.63 182.32 512.74 182.32Q507.53 182.32 504.45 185.63Q501.38 188.94 501.38 194.32V201.17Q501.38 206.54 504.45 209.85Q507.53 213.16 512.74 213.16ZM545.68 168.23Q543.73 168.23 542.8 167.26Q541.86 166.29 541.86 164.73V163.72Q541.86 162.16 542.8 161.19Q543.73 160.21 545.68 160.21Q547.7 160.21 548.6 161.19Q549.5 162.16 549.5 163.72V164.73Q549.5 166.29 548.6 167.26Q547.7 168.23 545.68 168.23ZM542.57 217.83V177.65H548.79V217.83ZM594.73 217.83H591.23Q588.74 217.83 587.18 216.78Q585.62 215.73 584.92 213.86Q584.22 211.99 584.22 209.58V209.03L586.64 211.29H583.91Q582.66 214.95 579.59 216.86Q576.51 218.76 572.31 218.76Q565.92 218.76 562.38 215.49Q558.84 212.22 558.84 206.62Q558.84 202.8 560.71 200.19Q562.58 197.59 566.35 196.22Q570.13 194.86 575.97 194.86H583.91V190.89Q583.91 186.61 581.57 184.35Q579.24 182.09 574.41 182.09Q570.83 182.09 568.34 183.73Q565.85 185.36 564.21 188.09L560.47 184.58Q562.11 181.39 565.69 179.05Q569.27 176.72 574.72 176.72Q581.96 176.72 586.05 180.3Q590.14 183.88 590.14 190.27V212.38H594.73ZM583.91 199.53H575.66Q570.36 199.53 567.87 201.09Q565.38 202.65 565.38 205.61V207.24Q565.38 210.2 567.56 211.83Q569.74 213.47 573.32 213.47Q576.44 213.47 578.81 212.5Q581.19 211.52 582.55 209.85Q583.91 208.18 583.91 206.15ZM637.48 222.27Q637.48 226.39 635.3 229.08Q633.12 231.77 628.8 233.05Q624.48 234.34 618.01 234.34Q611.79 234.34 607.85 233.17Q603.92 232 602.13 229.78Q600.34 227.56 600.34 224.45Q600.34 221.18 602.05 219.31Q603.77 217.44 606.72 216.66V215.81Q605.01 214.95 604.08 213.59Q603.14 212.22 603.14 210.2Q603.14 207.16 605.09 205.57Q607.04 203.97 610.07 203.19V202.88Q606.49 201.17 604.51 197.98Q602.52 194.78 602.52 190.58Q602.52 186.45 604.39 183.34Q606.26 180.22 609.68 178.47Q613.11 176.72 617.62 176.72Q619.81 176.72 621.71 177.11Q623.62 177.5 625.26 178.28V177.58Q625.26 175.24 626.35 173.72Q627.44 172.2 629.93 172.2H635.92V177.65H628.29V180.22Q630.47 182.09 631.68 184.74Q632.89 187.39 632.89 190.58Q632.89 194.63 631.02 197.78Q629.15 200.93 625.72 202.69Q622.3 204.44 617.7 204.44Q616.69 204.44 615.68 204.32Q614.67 204.2 613.81 204.05Q611.86 204.59 610.19 205.64Q608.52 206.7 608.52 208.56Q608.52 210.36 610.23 210.98Q611.94 211.6 614.67 211.6H623.23Q630.71 211.6 634.09 214.44Q637.48 217.28 637.48 222.27ZM631.64 222.74Q631.64 220.32 629.81 218.88Q627.98 217.44 623.31 217.44H609.92Q607.97 218.3 607.07 219.66Q606.18 221.02 606.18 222.89Q606.18 225.54 608.16 227.41Q610.15 229.28 614.9 229.28H620.66Q625.88 229.28 628.76 227.64Q631.64 226.01 631.64 222.74ZM617.7 199.45Q621.67 199.45 624.01 197.55Q626.35 195.64 626.35 191.67V189.49Q626.35 185.52 624.01 183.61Q621.67 181.7 617.7 181.7Q613.73 181.7 611.4 183.61Q609.06 185.52 609.06 189.49V191.67Q609.06 195.64 611.4 197.55Q613.73 199.45 617.7 199.45ZM677.19 217.83H673.69Q671.19 217.83 669.64 216.78Q668.08 215.73 667.38 213.86Q666.68 211.99 666.68 209.58V209.03L669.09 211.29H666.37Q665.12 214.95 662.05 216.86Q658.97 218.76 654.77 218.76Q648.38 218.76 644.84 215.49Q641.3 212.22 641.3 206.62Q641.3 202.8 643.16 200.19Q645.03 197.59 648.81 196.22Q652.59 194.86 658.42 194.86H666.37V190.89Q666.37 186.61 664.03 184.35Q661.69 182.09 656.87 182.09Q653.29 182.09 650.79 183.73Q648.3 185.36 646.67 188.09L642.93 184.58Q644.57 181.39 648.15 179.05Q651.73 176.72 657.18 176.72Q664.42 176.72 668.51 180.3Q672.6 183.88 672.6 190.27V212.38H677.19ZM666.37 199.53H658.11Q652.82 199.53 650.33 201.09Q647.84 202.65 647.84 205.61V207.24Q647.84 210.2 650.02 211.83Q652.2 213.47 655.78 213.47Q658.89 213.47 661.27 212.5Q663.64 211.52 665 209.85Q666.37 208.18 666.37 206.15ZM686.07 217.83V160.21H692.29V189.57V196.73H692.61L698.76 189.88L710.13 177.65H717.68L702.81 193.54L719.16 217.83H711.6L698.29 197.35L692.29 203.5V217.83ZM731.07 218.76Q728.66 218.76 727.49 217.48Q726.32 216.19 726.32 214.25V213.24Q726.32 211.21 727.49 209.97Q728.66 208.72 731.07 208.72Q733.56 208.72 734.69 209.97Q735.82 211.21 735.82 213.24V214.25Q735.82 216.19 734.69 217.48Q733.56 218.76 731.07 218.76Z"},"k":{"vb":"0 0 100 100","d":"M60.47 76 46.69 53.35 39.91 61.55V76H28.59V24H39.91V38.68V48.73H40.36L47.73 38.68L59.43 24H72.24L54.74 45.38L73.81 76Z"}}/*/LOGO*/;
function wordmark(o) {
  o = o || {}; var L = o.tagline ? LOGO.t : LOGO.w, b = L.vb.split(' ').map(Number);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + L.vb + '" width="' + (o.width || '100%') + '"' + (o.width ? ' height="' + n1(o.width * b[3] / b[2]) + '"' : '') + ' role="img" aria-label="Kuisytihar' + (o.tagline ? '. Diukur, bukan diagak.' : '') + '" style="display:block"><path d="' + L.d + '" style="fill:' + col(o, 'text') + '"/>' + (o.tagline ? '<path d="' + L.d2 + '" style="fill:' + col(o, 'text-quiet') + '"/>' : '') + '</svg>';
}
function avatar(o) {
  o = o || {}; var dark = o.ground === 'ink';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + (o.size || '100%') + '"' + (o.size ? ' height="' + o.size + '"' : '') + ' role="img" aria-label="Kuisytihar" style="display:block"><rect width="100" height="100" fill="' + (dark ? '#0E1015' : '#D9F84A') + '"/><path d="' + LOGO.k.d + '" fill="' + (dark ? '#D9F84A' : '#0E1015') + '"/></svg>';
}

export { TONES, HOLES, ICONS, LOGO, leadField, leadStream, leakScene, stepsLine, handCircle, bottleneck, nestedCircles, timeSpiral, leakPath, congkak, samePair, decisionLines, icon, wordmark, avatar };
