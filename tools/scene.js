// Paints every landscape sprite. World units: 1 unit is about a hand's breadth; y is up; the fan's centre is the origin.
const L = require('./lib');
const { C, rgba, mix, lerp, clamp, smooth, rng, n2, fbm, brush, curve, grain, fade, save, createCanvas } = L;
const { lobe, massif, tree } = require('./mountains');
const only = process.argv.slice(2), want = n => !only.length || only.includes(n);

// sprite canvas covering world box [x0,x1]x[y0,y1] at k px per unit
function box(x0, x1, y0, y1, k) { const cv = createCanvas(Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)); const ctx = cv.getContext('2d');
  return { cv, ctx, W: cv.width, H: cv.height, k, X: x => (x - x0) * k, Y: y => (y1 - y) * k }; }

function range(b, o) { // a run of overlapping massifs
  const r = rng(o.seed), n = o.n;
  const items = []; for (let i = 0; i < n; i++) { const u = (i + r.range(.2, .8)) / n; items.push({ u, s: r.range(o.lo, 1) * (o.shape ? o.shape(u) : 1) }); }
  items.sort((a, c) => c.s - a.s);
  items.forEach((m, i) => { const h = b.H * o.hh * m.s; massif(b.ctx, b.W, b.H, { ...o, x: m.u * b.W, top: b.H * o.base - h, w: h * (o.aspect || 1.7), h: h * 1.05, seed: o.seed * 100 + i }); });
}

if (want('far1')) { const b = box(-2400, 2400, -500, 700, 2048 / 4800);
  range(b, { n: 13, lo: .45, hh: .62, base: .88, shape: u => .62 + .5 * Math.abs(u - .5) * 1.6, seed: 3, lw: 1.1, haze: .74, hazeCol: '#cfd3bd', footHaze: .26, rows: 3, dense: 2.4, treeP: 0, moss: 0, cun: .4, aspect: 2.0 });
  fade(b.cv, (x, y) => 1 - smooth(.66, .92, y)); save(b.cv, 'far1', 78); }

if (want('far2')) { const b = box(-1450, 1450, -420, 480, 2048 / 2900);
  range(b, { n: 9, lo: .5, hh: .72, base: .92, shape: u => .55 + .9 * Math.abs(u - .47), seed: 14, lw: 1.4, haze: .52, hazeCol: '#d6d6bb', footHaze: .45, rows: 4, dense: 3, treeP: 0, moss: .4, cun: .7, aspect: 1.7 });
  fade(b.cv, (x, y) => 1 - smooth(.66, .95, y)); save(b.cv, 'far2', 80); }

if (want('mid')) { const b = box(-950, 950, -420, 430, 2048 / 1900);
  range(b, { n: 7, lo: .55, hh: .78, base: .94, shape: u => .38 + 1.15 * Math.abs(u - .5), seed: 27, lw: 1.8, haze: .24, hazeCol: '#dcd7b8', footHaze: .6, rows: 5, dense: 3.4, treeP: .35, moss: .8, aspect: 1.5 });
  fade(b.cv, (x, y) => 1 - smooth(.70, .97, y)); grain(b.cv, { wear: .25 }); save(b.cv, 'mid', 82); }

if (want('main')) { const b = box(-280, 340, -300, 235, 3.1);
  massif(b.ctx, b.W, b.H, { x: b.X(-60), top: b.Y(120), w: 900, h: 1150, seed: 51, lw: 2.6, haze: .06, footHaze: .75, rows: 5, treeP: .5, gold: true });
  massif(b.ctx, b.W, b.H, { x: b.X(52), top: b.Y(214), w: 1250, h: 1500, seed: 63, lw: 3, footHaze: .75, rows: 7, treeP: .55, gold: true, peak: 1.5 });
  // a thread of water falling from a high ledge
  const r = rng(8), wx = b.X(8), wy = b.Y(92); for (let i = 0; i < 26; i++) { const o = r.range(-7, 7), p = []; for (let j = 0; j < 14; j++) p.push([wx + o + Math.sin(j * .5 + i) * 1.6 + j * j * .05 * Math.sign(o), wy + j * 21 + r.range(-6, 6)]); brush(b.ctx, p, r.range(1.2, 3), '#f2ecd4', r.range(.4, .85), { taper: [.05, .4] }); }
  fade(b.cv, (x, y) => 1 - smooth(.60, .93, y + (n2(x * 9, y * 4) - .5) * .12)); grain(b.cv, { wear: .3 }); save(b.cv, 'main', 84); }

function stairs(b, pts, w) { const p = curve(pts.map(q => [b.X(q[0]), b.Y(q[1])]), 26); brush(b.ctx, p, w * b.k * 1.5, '#6e5230', .8, { taper: [0, 0], rough: .4 }); brush(b.ctx, p, w * b.k, '#e6d3a2', 1, { taper: [0, 0], rough: .3 });
  for (let i = 0, y = -1e9; i < p.length; i++) { if (p[i][1] - y < Math.max(2.6, .95 * b.k)) continue; y = p[i][1]; b.ctx.globalAlpha = .6; b.ctx.fillStyle = '#6e5230'; b.ctx.fillRect(p[i][0] - w * b.k * .5, y, w * b.k, Math.max(1, .16 * b.k)); } b.ctx.globalAlpha = 1; }

function cragLobes(b, seed, det) { // the temple's own crag: flat-topped, then stepping down to the water
  const r = rng(seed), k = b.k, ctx = b.ctx, q = [];
  const add = (cx, top, hw, h, o = {}) => q.push({ cx: b.X(cx), top: b.Y(top), hw: hw * k, h: h * k, ...o });
  add(0, -6.6, 50, 120, { sharp: 5.5, kind: 'green', lean: 0, shoulder: .01 }); 
  add(-38, -15, 26, 90, { kind: 'blue', sharp: 2.6 }); add(40, -13, 26, 95, { kind: 'teal', sharp: 2.4 });
  add(-12, -26, 25, 80, { kind: 'blue', sharp: 2.2 }); add(18, -30, 24, 80, { kind: 'green', sharp: 2 });
  for (let i = 0; i < 44; i++) { const t = Math.pow(r(), .8), y = -34 - t * 225, sp = 34 + t * 150; add(r.range(-1, 1) * sp, y - r() * 10, r.range(15, 34) * (1 + t * .5), r.range(50, 95), { kind: r() < .62 - t * .3 ? 'blue' : r() < .4 ? 'teal' : 'green' }); }
  q.sort((a, c) => a.top - c.top);
  q.forEach((l, i) => { const wy = (b.Y(0) - l.top) / k; const hz = .75 * smooth(150, 265, -wy);
    lobe(ctx, b.W, b.H, { ...l, seed: seed * 100 + i, lw: det * k, cap: b.Y(-6.9), gold: r() < .55, trees: r() < .6 ? 1 + (r() * 3 | 0) : 0, treeH: 9 * k * r.range(.7, 1.1), soft: true, foot: 1.6, haze: hz, hazeCol: C.mist }); });
}
if (want('crag')) { const b = box(-210, 210, -300, 4, 4.4); cragLobes(b, 5, .62);
  stairs(b, [[2, -7], [-3, -13], [9, -22], [-6, -34], [6, -48], [-14, -62], [-2, -78], [-22, -94], [-8, -112], [-30, -130], [-16, -150]], 2.6);
  fade(b.cv, (x, y) => (1 - smooth(.78, .99, y)) * smooth(0, .10, x) * smooth(0, .10, 1 - x)); grain(b.cv, { wear: .25 }); save(b.cv, 'crag', 84); }
if (want('terrace')) { const b = box(-60, 60, -48, 6, 17);
  const r = rng(12), k = b.k;
  lobe(b.ctx, b.W, b.H, { cap: b.Y(-6.75), cx: b.X(0), top: b.Y(-6.5), hw: 58 * k, h: 60 * k, sharp: 7, kind: 'green', lean: 0, seed: 90, lw: .32 * k, shoulder: .004, gold: true, foot: 1.3, moss: 1.2, cun: 1.6, reach: .5 });
  [[-44, -11, 17, 40, 'blue'], [46, -10, 16, 42, 'teal'], [-24, -15, 15, 34, 'green'], [27, -16, 16, 36, 'blue'], [-54, -19, 14, 36, 'green'], [55, -20, 14, 36, 'green'], [-9, -22, 12, 30, 'blue'], [12, -25, 13, 30, 'green'], [-36, -26, 14, 30, 'teal'], [39, -28, 13, 30, 'green'], [-20, -33, 13, 26, 'green'], [25, -36, 14, 26, 'teal'], [2, -38, 13, 26, 'blue']].forEach((l, i) =>
    lobe(b.ctx, b.W, b.H, { cap: b.Y(-7.4), cx: b.X(l[0]), top: b.Y(l[1]), hw: l[2] * k, h: l[3] * k, kind: l[4], seed: 700 + i, lw: .30 * k, gold: true, sharp: r.range(1.5, 2.6), trees: r() < .6 ? 2 : 0, treeH: 6.5 * k, foot: 1.5 }));
  stairs(b, [[2, -6.8], [-3, -13], [9, -22], [-6, -34], [6, -48]], 2.7);
  fade(b.cv, (x, y) => (1 - smooth(.52, .96, y + (n2(x * 14, 3) - .5) * .16)) * smooth(0, .08, x) * smooth(0, .08, 1 - x)); grain(b.cv, { wear: .2, amt: .08 }); save(b.cv, 'terrace', 84); }

if (want('sideL')) { const b = box(-440, -34, -330, 85, 3.4);
  massif(b.ctx, b.W, b.H, { x: b.X(-215), top: b.Y(70), w: 1150, h: 1330, seed: 71, lw: 3, footHaze: .5, rows: 7, treeP: .6, gold: true });
  massif(b.ctx, b.W, b.H, { x: b.X(-120), top: b.Y(-74), w: 640, h: 880, seed: 77, lw: 3, footHaze: .5, rows: 5, treeP: .7, gold: true });
  fade(b.cv, (x, y) => (1 - smooth(.72, .98, y)) * (1 - smooth(.9, 1, x))); grain(b.cv, { wear: .3 }); save(b.cv, 'sideL', 82); }
if (want('sideR')) { const b = box(30, 420, -320, 50, 3.6);
  massif(b.ctx, b.W, b.H, { x: b.X(235), top: b.Y(38), w: 1150, h: 1280, seed: 84, lw: 3.1, footHaze: .5, rows: 7, treeP: .6, gold: true });
  massif(b.ctx, b.W, b.H, { x: b.X(118), top: b.Y(-92), w: 600, h: 820, seed: 88, lw: 3.1, footHaze: .5, rows: 5, treeP: .7, gold: true });
  fade(b.cv, (x, y) => (1 - smooth(.72, .98, y)) * smooth(0, .1, x)); grain(b.cv, { wear: .3 }); save(b.cv, 'sideR', 82); }

if (want('water')) { const b = box(-300, 300, -270, -96, 3.2), x = b.ctx, r = rng(4);
  const g = x.createLinearGradient(0, 0, 0, b.H); g.addColorStop(0, '#cfd0ac'); g.addColorStop(.35, '#a9c3a8'); g.addColorStop(1, '#6fa39a'); x.fillStyle = g; x.fillRect(0, 0, b.W, b.H);
  // 网巾水: a net of fine scalloped lines
  for (let j = 0, y = b.H * .06; y < b.H; j++) { const t = y / b.H, amp = 1.2 + t * 3.6, wl = 16 + t * 34; const p = [];
    for (let X = -20; X < b.W + 20; X += 4) { const ph = X / wl + (j % 2) * .5 + n2(X / 200, j * .7) * 1.2, s = Math.abs(Math.sin(ph * Math.PI)); p.push([X, y - s * amp + (n2(X / 130, j) - .5) * 5]); }
    let i = 0; while (i < p.length) { const m = 30 + r() * 130 | 0; if (r() < .86) brush(x, p.slice(i, i + m), .9 + t * 1.1, '#1f5a5e', .22 + t * .34, { taper: [.1, .1], rough: .6, seed: j + i }); i += m; }
    y += 4.5 + t * 7.5; }
  fade(b.cv, (u, v) => smooth(0, .34, v)); grain(b.cv, { amt: .06 }); save(b.cv, 'water', 80); }

if (want('nearL')) { const b = box(-290, -26, -215, -18, 5);
  massif(b.ctx, b.W, b.H, { x: b.X(-190), top: b.Y(-34), w: 1100, h: 900, seed: 93, lw: 4, rows: 6, treeP: .8, treeH: 80, gold: true, footHaze: .15 });
  massif(b.ctx, b.W, b.H, { x: b.X(-104), top: b.Y(-112), w: 620, h: 520, seed: 97, lw: 4, rows: 4, treeP: .9, treeH: 90, gold: true, kind: 'green' });
  fade(b.cv, (x, y) => 1 - smooth(.9, 1, x)); grain(b.cv, { wear: .25 }); save(b.cv, 'nearL', 80); }
if (want('nearR')) { const b = box(20, 235, -172, -38, 6);
  massif(b.ctx, b.W, b.H, { x: b.X(150), top: b.Y(-48), w: 1000, h: 760, seed: 103, lw: 4.4, rows: 6, treeP: .8, treeH: 90, gold: true });
  massif(b.ctx, b.W, b.H, { x: b.X(72), top: b.Y(-116), w: 560, h: 380, seed: 105, lw: 4.4, rows: 3, treeP: .9, treeH: 100, gold: true, kind: 'teal' });
  fade(b.cv, (x, y) => smooth(0, .1, x)); grain(b.cv, { wear: .25 }); save(b.cv, 'nearR', 80); }

// mist: pale bands, soft above and streaked along their length
for (const [n, sd] of [['mistA', 1], ['mistB', 40]]) if (want(n)) { const cv = createCanvas(1024, 320), x = cv.getContext('2d'), im = x.createImageData(1024, 320), m = L.hex('#efe6cb');
  for (let j = 0; j < 320; j++) for (let i = 0; i < 1024; i++) { const u = i / 1024, v = j / 320, e = (j * 1024 + i) * 4;
    const w = fbm(u * 5 + sd, v * 5 + sd, 5), st = fbm(u * 3 + sd * 2, v * 13 + w * 1.5, 4);
    const env = Math.pow(Math.sin(Math.PI * clamp(u)), 1.1) * Math.pow(Math.sin(Math.PI * clamp(v + (w - .5) * .25)), 1.5);
    im.data[e] = m[0]; im.data[e + 1] = m[1]; im.data[e + 2] = m[2]; im.data[e + 3] = 255 * clamp(env * smooth(.22, .62, st) * 1.15); }
  x.putImageData(im, 0, 0); save(cv, n, 70); }

if (want('boat')) { const b = box(-10, 10, -4, 10, 24), x = b.ctx, P = a => a.map(q => [b.X(q[0]), b.Y(q[1])]);
  L.poly(x, curve(P([[-8.5, 1.2], [-6, -.9], [0, -1.5], [6, -1], [9, 1.6], [6, .5], [0, 0], [-6, .3]]), 10, true)); x.fillStyle = '#5a3d26'; x.fill();
  brush(x, curve(P([[-8.8, 1.4], [-6, .4], [0, 0], [6, .6], [9.2, 1.8]])), 5, '#22201a', 1, { taper: [.05, .05] });
  L.poly(x, curve(P([[-3.6, .2], [-3.2, 2.6], [0, 3.5], [3, 2.7], [3.4, .3]]), 10)); x.fillStyle = '#c9a869'; x.fill(); for (let i = -3; i <= 3; i++) brush(x, P([[i, .3], [i * .9, 3.2 - Math.abs(i) * .22]]), 1.6, '#6e5230', .7);
  brush(x, curve(P([[-3.6, .2], [-3.2, 2.6], [0, 3.5], [3, 2.7], [3.4, .3]])), 3, '#22201a', .9);
  L.poly(x, curve(P([[5, .6], [4.9, 2.6], [5.5, 4], [6.3, 2.8], [6.7, .8]]), 8, true)); x.fillStyle = '#33607a'; x.fill(); brush(x, curve(P([[5, .6], [4.9, 2.6], [5.5, 4], [6.3, 2.8], [6.7, .8]])), 2, '#1a2220', .9);
  x.fillStyle = '#e2c096'; x.beginPath(); x.arc(b.X(5.5), b.Y(4.5), 14, 0, 7); x.fill(); L.poly(x, P([[4, 4.9], [5.6, 6.2], [7.1, 4.8]])); x.fillStyle = '#8a6a3c'; x.fill();
  brush(x, P([[7.8, 7.5], [6.2, 3], [4.4, -3.4]]), 3.4, '#33261a', 1, { taper: [0, 0] }); save(b.cv, 'boat', 86); }

if (want('bird')) { // egret, four wing positions side by side
  const cv = createCanvas(512, 128), x = cv.getContext('2d'); [1, .35, -.45, .3].forEach((a, i) => { const o = i * 128, P = q => q.map(p => [o + 64 + p[0], 66 - p[1]]);
    const wing = s => curve(P([[s * 3, 2], [s * 20, 6 + 22 * a], [s * 38, 4 + 34 * a], [s * 54, -4 + 34 * a], [s * 36, -4 + 20 * a], [s * 18, -4 + 6 * a], [s * 4, -5]]), 8, true);
    for (const s of [-1, 1]) { L.poly(x, wing(s)); x.fillStyle = '#f6f1df'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#26332f'; x.stroke(); }
    L.poly(x, curve(P([[-3, 14], [0, 24], [3, 14], [5, -2], [0, -26], [-5, -2]]), 8, true)); x.fillStyle = '#f6f1df'; x.fill(); x.stroke(); brush(x, P([[0, 22], [1, 32]]), 3, '#26332f', 1); brush(x, P([[0, -24], [0, -38]]), 2.4, '#26332f', 1); });
  save(cv, 'bird', 86); }
