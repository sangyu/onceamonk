// Ruled-line architecture (界画): hall, pavilion, pagoda, pine, censer, room.
const L = require('./lib');
const { C, rgba, mix, lerp, clamp, smooth, rng, n2, fbm, brush, curve, poly, grain, fade, save, createCanvas, GlobalFonts } = L;
const only = process.argv.slice(2), want = n => !only.length || only.includes(n);
const INK = '#1b2422', WOOD = '#4b3424', WOODL = '#76543a', PAPER = '#dccb9b', TILE = '#2b5a78', TILED = '#16344a', GRN = '#2f7d66';
function box(x0, x1, y0, y1, k) { const cv = createCanvas(Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)), ctx = cv.getContext('2d');
  const b = { cv, ctx, W: cv.width, H: cv.height, k, X: x => (x - x0) * k, Y: y => (y1 - y) * k };
  b.P = a => a.map(p => [b.X(p[0]), b.Y(p[1])]);
  b.fill = (pts, c) => { poly(ctx, b.P(pts)); ctx.fillStyle = c; ctx.fill(); };
  b.rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(b.X(x), b.Y(y + h), w * k, h * k); };
  b.line = (pts, w, c = INK, a = .9, o = {}) => brush(ctx, b.P(pts), w * k, c, a, { taper: [0, 0], rough: .35, ...o });
  b.vg = (y0, y1, stops) => { const g = ctx.createLinearGradient(0, b.Y(y1), 0, b.Y(y0)); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
  b.hg = (x0, x1, stops) => { const g = ctx.createLinearGradient(b.X(x0), 0, b.X(x1), 0); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
  b.outline = (x, y, w, h, t, c, a) => { b.line([[x, y], [x + w, y]], t, c, a); b.line([[x, y + h], [x + w, y + h]], t, c, a); b.line([[x, y], [x, y + h]], t, c, a); b.line([[x + w, y], [x + w, y + h]], t, c, a); };
  return b; }

function column(b, x, y0, y1, w) { b.rect(x - w / 2, y0, w, y1 - y0, b.hg(x - w / 2, x + w / 2, [[0, '#33241a'], [.35, WOODL], [.6, WOOD], [1, '#2a1c14']])); b.outline(x - w / 2, y0, w, y1 - y0, .10, INK, .8);
  b.fill([[x - w * .85, y0], [x - w * .6, y0 + w * .55], [x + w * .6, y0 + w * .55], [x + w * .85, y0]], '#b7a981'); b.line([[x - w * .85, y0], [x - w * .6, y0 + w * .55], [x + w * .6, y0 + w * .55], [x + w * .85, y0]], .08, INK, .7); }
function lattice(b, x, y, w, h, n) { // one 隔扇 leaf
  b.rect(x, y, w, h, WOODL); const m = .16; const ly = y + h * .40;
  b.rect(x + m, ly, w - 2 * m, h * .60 - m, PAPER); const gx = 4, gy = Math.round((h * .6) / ((w - 2 * m) / gx) * .8);
  for (let i = 1; i < gx; i++) b.line([[x + m + (w - 2 * m) * i / gx, ly], [x + m + (w - 2 * m) * i / gx, y + h - m]], .07, '#3a2a1c', .85);
  for (let j = 1; j < gy; j++) b.line([[x + m, ly + (h * .6 - m) * j / gy], [x + w - m, ly + (h * .6 - m) * j / gy]], .07, '#3a2a1c', .85);
  b.rect(x + m, y + m, w - 2 * m, h * .40 - 2 * m, GRN); b.outline(x + m * 1.8, y + m * 1.8, w - 3.6 * m, h * .40 - 3.6 * m, .06, C.gold, .8);
  b.outline(x, y, w, h, .09, INK, .85); }
function beamPaint(b, x0, x1, y, h, seg) { // blue-green painted beam (青绿彩画)
  const w = (x1 - x0) / seg; for (let i = 0; i < seg; i++) { const x = x0 + i * w, blue = i % 2; b.rect(x, y, w, h, blue ? '#235f86' : '#2f7f63');
    const cx = x + w / 2, cy = y + h / 2; b.fill([[x + w * .12, cy], [cx, y + h * .86], [x + w * .88, cy], [cx, y + h * .14]], blue ? '#5b9bb4' : '#86b99a'); b.line([[x + w * .12, cy], [cx, y + h * .86], [x + w * .88, cy], [cx, y + h * .14], [x + w * .12, cy]], .06, '#efe4c0', .9);
    b.fill([[x + w * .34, cy], [cx, y + h * .66], [x + w * .66, cy], [cx, y + h * .34]], C.gold); }
  b.line([[x0, y], [x1, y]], .12, INK, .9); b.line([[x0, y + h], [x1, y + h]], .12, INK, .9); }
function dougong(b, x0, x1, y, h, step) { b.rect(x0, y, x1 - x0, h, '#1c3a3c'); let i = 0; for (let x = x0 + step / 2; x < x1; x += step, i++) { const c = i % 2 ? '#2e769c' : '#3c9073', d = i % 2 ? '#8dbccb' : '#a9d0b2';
    const s = step; for (const [w, yy, hh] of [[.26, 0, .28], [.56, .28, .26], [.90, .56, .30]]) { b.fill([[x - s * w * .36, y + h * yy], [x - s * w * .5, y + h * (yy + hh)], [x + s * w * .5, y + h * (yy + hh)], [x + s * w * .36, y + h * yy]], c); b.line([[x - s * w * .5, y + h * (yy + hh)], [x + s * w * .5, y + h * (yy + hh)]], .10, d, .95); b.line([[x - s * w * .36, y + h * yy], [x - s * w * .5, y + h * (yy + hh)]], .06, INK, .8); b.line([[x + s * w * .36, y + h * yy], [x + s * w * .5, y + h * (yy + hh)]], .06, INK, .8); } }
  b.line([[x0, y + h], [x1, y + h]], .12, INK, .9); }

// front view of a tiled slope between a top edge and a curved eave
function slope(b, top, eave, n, o = {}) {
  const T = curve(top, 30), E = curve(eave, 30), at = (c, t) => { const i = clamp(t) * (c.length - 1), j = Math.min(c.length - 2, i | 0), f = i - j; return [lerp(c[j][0], c[j + 1][0], f), lerp(c[j][1], c[j + 1][1], f)]; };
  const sag = o.sag ?? .22, pt = (u, v) => { const a = at(T, u), e = at(E, u); const s = Math.sin(Math.PI * v) * sag * (a[1] - e[1]) * .5; return [lerp(a[0], e[0], v + (Math.abs(u - .5) * 2) ** 2 * -.12 * Math.sin(Math.PI * v)), lerp(a[1], e[1], v) - s]; };
  const L0 = [], R0 = []; for (let i = 0; i <= 16; i++) { L0.push(pt(0, i / 16)); R0.push(pt(1, i / 16)); }
  const y1 = Math.max(...top.map(p => p[1])), y0 = Math.min(...eave.map(p => p[1]));
  poly(b.ctx, b.P([...T, ...R0, ...E.slice().reverse(), ...L0.slice().reverse()])); b.ctx.fillStyle = b.vg(y0, y1, [[0, '#1d4560'], [.45, TILE], [1, '#4f8fa6']]); b.ctx.fill();
  for (let i = 0; i <= n; i++) { const u = i / n, l = []; for (let j = 0; j <= 14; j++) l.push(pt(u, j / 14)); b.line(l, (o.tw || .30), TILED, .85); b.line(l.map(p => [p[0] + (o.tw || .30) * .45, p[1]]), (o.tw || .30) * .4, '#8cc0cc', .45); }
  for (let j = 1; j < 9; j++) { const l = []; for (let i = 0; i <= 40; i++) l.push(pt(i / 40, j / 9)); b.line(l, .05, TILED, .35); }
  // round tile ends along the eave
  const r = (o.tw || .30) * .85; for (let i = 0; i <= n; i++) { const p = pt(i / n, 1); b.ctx.fillStyle = '#3f8f78'; b.ctx.beginPath(); b.ctx.arc(b.X(p[0]), b.Y(p[1]), r * b.k, 0, 7); b.ctx.fill(); b.ctx.fillStyle = C.gold; b.ctx.beginPath(); b.ctx.arc(b.X(p[0]), b.Y(p[1]), r * .4 * b.k, 0, 7); b.ctx.fill(); }
  b.line(E.map(p => [p[0], p[1] - r * 1.1]), .22, INK, .9); b.line(E.map(p => [p[0], p[1] - r * 2.2]), .30, '#c8a765', .9);
  return { L0, R0 }; }
function ridge(b, pts, w) { b.line(pts, w * 1.35, INK, 1); b.line(pts, w, '#2f7f66', 1); b.line(pts.map(p => [p[0], p[1] + w * .22]), w * .22, '#a7d0ad', .9); }
function chiwen(b, x, y, s, h) { const p = [[0, -.3], [.1, .6], [-.25, 1.2], [.15, 1.75], [.95, 1.65], [.72, 1.25], [.85, .8], [1.2, .5], [1.25, -.3]].map(q => [x + s * (q[0] - .6) * h, y + q[1] * h]); poly(b.ctx, b.P(curve(p, 8, true))); b.ctx.fillStyle = '#2b7a86'; b.ctx.fill(); b.line(curve([...p, p[0]], 8), .14, INK, 1); b.line(curve([[x + s * .1 * h, y + .3 * h], [x - s * .1 * h, y + .9 * h], [x + s * .2 * h, y + 1.4 * h]], 8), .10, C.gold, .9); }

function hallRoof(b, s = 1) { const S = a => a.map(p => [p[0] * s, p[1]]);
  // hips and eave
  const eave = [[-29, 14.6], [-26, 12.1], [-20, 10.9], [-10, 10.6], [0, 10.6], [10, 10.6], [20, 10.9], [26, 12.1], [29, 14.6]];
  slope(b, S([[-16.6, 24.2], [-8, 23.7], [0, 23.6], [8, 23.7], [16.6, 24.2]]), S(eave), Math.round(62 * s), { tw: .30, sag: .34 });
  ridge(b, curve(S([[-15.8, 24.4], [-17.2, 20], [-19.2, 17]]), 12), .75); ridge(b, curve(S([[15.8, 24.4], [17.2, 20], [19.2, 17]]), 12), .75);
  ridge(b, curve(S([[-19.0, 17.2], [-22.5, 14.9], [-26, 14.1], [-29.8, 15.6]]), 12), .66); ridge(b, curve(S([[19.0, 17.2], [22.5, 14.9], [26, 14.1], [29.8, 15.6]]), 12), .66);
  ridge(b, curve(S([[-16.4, 24.8], [-8, 24.2], [0, 24.1], [8, 24.2], [16.4, 24.8]]), 12), 1.25); chiwen(b, -16.2 * s, 24.4, 1, 1.9); chiwen(b, 16.2 * s, 24.4, -1, 1.9);
  // flaming pearl on the ridge, in gold
  b.fill(curve([[-.7, 24.8], [-.8, 25.8], [0, 27.4], [.8, 25.8], [.7, 24.8]], 8), C.gold); b.line(curve([[-.7, 24.8], [-.8, 25.8], [0, 27.4], [.8, 25.8], [.7, 24.8]], 8), .12, INK, .9);
  for (const q of [-1, 1]) { b.line([[q * 28.6 * s, 13.9], [q * 28.6 * s, 12.7]], .1, INK); b.fill([[q * 28.6 * s - .45, 11.6], [q * 28.6 * s - .3, 12.7], [q * 28.6 * s + .3, 12.7], [q * 28.6 * s + .45, 11.6]], C.gold); } }

function hall(b) {
  // stone platform and steps
  b.rect(-26, -6.6, 52, 4.2, b.vg(-6.6, -2.4, [[0, '#d9cba1'], [1, '#a99a72']])); for (let j = 0; j < 3; j++) { b.line([[-26, -6.4 + j * 1.3], [26, -6.4 + j * 1.3]], .08, '#5d5238', .6); for (let x = -26 + (j % 2) * 1.6; x < 26; x += 3.2) b.line([[x, -6.4 + j * 1.3], [x, -5.1 + j * 1.3]], .07, '#5d5238', .5); } b.rect(-26.6, -2.9, 53.2, .7, '#e3d6ad'); b.outline(-26.6, -2.9, 53.2, .7, .1, INK, .8);
  // hall front
  b.rect(-22, -2.3, 44, 9.4, '#6a4a32'); const cols = [-21.4, -14, -6.6, 6.6, 14, 21.4];
  for (const [x0, x1] of [[-20.7, -14.7], [-13.3, -7.3], [7.3, 13.3], [14.7, 20.7]]) for (let i = 0; i < 3; i++) lattice(b, x0 + i * 2, -2.1, 2, 8.2);
  // the open door: a true hole, with its leaves folded back
  b.ctx.clearRect(b.X(-5.9), b.Y(6.2), 11.8 * b.k, 8.6 * b.k); lattice(b, -5.9, -2.3, 1.15, 8.4); lattice(b, 4.75, -2.3, 1.15, 8.4); b.rect(-5.9, -2.4, 11.8, .45, WOODL); b.line([[-5.9, -1.95], [5.9, -1.95]], .1, INK);
  cols.forEach(x => column(b, x, -2.2, 7.2, 1.3));
  beamPaint(b, -22.4, 22.4, 6.2, 1.7, 14); dougong(b, -23.4, 23.4, 7.9, 2.5, 2.6); hallRoof(b);
  // upright name board: 回环寺, "Temple of the Loop"
  b.rect(-2.05, 6.7, 4.1, 7.0, C.gold); b.rect(-1.6, 7.15, 3.2, 6.1, '#143a57'); b.outline(-2.05, 6.7, 4.1, 7.0, .14, INK, 1); b.outline(-1.6, 7.15, 3.2, 6.1, .08, INK, .8);
  b.ctx.fillStyle = '#ecd48a'; b.ctx.textAlign = 'center'; b.ctx.textBaseline = 'middle'; b.ctx.font = `${1.84 * b.k}px Stele`; ['回', '环', '寺'].forEach((c, i) => b.ctx.fillText(c, b.X(0), b.Y(12.15 - i * 1.95)));
  // steps
  for (let i = 0; i < 6; i++) { const y = -2.6 - i * .72, w = 6.2 + i * .28; b.rect(-w, y - .72, 2 * w, .72, i % 2 ? '#cdbf94' : '#ddd0a6'); b.line([[-w, y - .72], [w, y - .72]], .09, '#5d5238', .8); b.line([[-w, y], [w, y]], .07, INK, .55); }
}
module.exports = { box, INK };

if (require.main === module) paint();
function paint() {
GlobalFonts.registerFromPath(__dirname + '/font/huihuan-stele.ttf', 'Stele');
if (want('hall')) { const b = box(-31, 31, -7, 28.5, 33); hall(b); grain(b.cv, { amt: .07, wear: .12 }); save(b.cv, 'hall', 86); }
if (want('door')) { const b = box(-13, 13, -7, 15, 74); hall(b); fade(b.cv, (x, y) => smooth(0, .07, x) * smooth(0, .07, 1 - x) * smooth(0, .08, y) * smooth(0, .05, 1 - y)); grain(b.cv, { amt: .06, scale: 2 }); save(b.cv, 'door', 84); }

if (want('pavilion')) { const b = box(-13, 13, -7, 21, 26);
  b.rect(-10, -6.6, 20, 2.4, b.vg(-6.6, -4.2, [[0, '#d9cba1'], [1, '#a99a72']])); b.outline(-10, -6.6, 20, 2.4, .12, INK, .8);
  b.rect(-7.5, -4.2, 15, 8, '#6a4a32'); for (let i = 0; i < 6; i++) lattice(b, -7 + i * 2.33, -4, 2.2, 7.2); [-7.6, 0, 7.6].forEach(x => column(b, x, -4.2, 4, 1)); beamPaint(b, -8, 8, 3.4, 1.1, 8); dougong(b, -8.4, 8.4, 4.5, 1.4, 2);
  slope(b, [[-5, 12], [0, 11.6], [5, 12]], [[-12, 8.4], [-9.6, 6.7], [-5, 6.1], [0, 6], [5, 6.1], [9.6, 6.7], [12, 8.4]], 26, { tw: .28, sag: .4 });
  ridge(b, curve([[-5, 12.2], [-8, 9], [-12.4, 9.2]], 10), .55); ridge(b, curve([[5, 12.2], [8, 9], [12.4, 9.2]], 10), .55); ridge(b, curve([[-5.2, 12.4], [0, 12], [5.2, 12.4]], 10), .8); chiwen(b, -5, 12.2, 1, 1.2); chiwen(b, 5, 12.2, -1, 1.2);
  grain(b.cv, { amt: .07 }); save(b.cv, 'pavilion', 84); }

if (want('pagoda')) { const b = box(-13, 13, -10, 74, 17); const n = 7; let y = -10;
  for (let i = 0; i < n; i++) { const w = 7.6 - i * .68, h = 6.4 - i * .32; b.rect(-w, y, 2 * w, h, b.hg(-w, w, [[0, '#bda97a'], [.4, '#efe3bd'], [1, '#ab9767']])); b.outline(-w, y, 2 * w, h, .14, INK, .85);
    for (const q of [-.62, 0, .62]) { const x = q * w, ww = w * .16; b.fill([...curve([[x - ww, y + .6], [x - ww, y + h * .5], [x, y + h * .72], [x + ww, y + h * .5], [x + ww, y + .6]], 6)], q ? GRN : '#203c42'); b.line(curve([[x - ww, y + .6], [x - ww, y + h * .5], [x, y + h * .72], [x + ww, y + h * .5], [x + ww, y + .6]], 6), .12, INK, .9); }
    for (const q of [-1, -.33, .33, 1]) b.line([[q * w * .97, y], [q * w * .97, y + h]], .28, WOOD, .9);
    beamPaint(b, -w, w, y + h - 1, 1, 6); const e = w + 3.6, t = w * .86; slope(b, [[-t, y + h + 2.3], [0, y + h + 2.2], [t, y + h + 2.3]], [[-e, y + h + 1.9], [-w, y + h + .35], [0, y + h], [w, y + h + .35], [e, y + h + 1.9]], 18 - i, { tw: .26, sag: .3 });
    ridge(b, curve([[-t, y + h + 2.4], [-w - 1, y + h + 1.3], [-e - .3, y + h + 2.3]], 8), .42); ridge(b, curve([[t, y + h + 2.4], [w + 1, y + h + 1.3], [e + .3, y + h + 2.3]], 8), .42); y += h + 2.2; }
  b.fill([[-3.4, y], [-1, y + 3], [1, y + 3], [3.4, y]], TILE); b.line([[-3.4, y], [-1, y + 3], [1, y + 3], [3.4, y]], .14, INK); for (let i = 0; i < 5; i++) { b.fill(curve([[-1.5 + i * .22, y + 3.6 + i * 1.3], [0, y + 4 + i * 1.3], [1.5 - i * .22, y + 3.6 + i * 1.3], [0, y + 3.2 + i * 1.3]], 6, true), C.gold); } b.line([[0, y + 3], [0, y + 11.5]], .28, INK);
  grain(b.cv, { amt: .07 }); save(b.cv, 'pagoda', 84); }

// 伞形松针: fans of needles laid in tiers on a twisted trunk
function pine(b, trunk, w, branches, seed) { const r = rng(seed), ctx = b.ctx, k = b.k;
  const T = curve(trunk, 14); const bark = (p, w) => { b.line(p, w * 1.12, INK, 1, { taper: [0, .8], rough: .5 }); b.line(p, w, '#6d4c33', 1, { taper: [0, .8], rough: .5 }); b.line(p.map(q => [q[0] - w * .2, q[1] + w * .1]), w * .3, '#a37a50', .7, { taper: [0, .8] }); };
  branches.forEach(q => bark(curve(q.p, 10), q.w)); bark(T, w);
  for (let i = 0; i < T.length; i += 2) for (let j = 0; j < 2; j++) { const t = i / T.length, q = T[i], s = w * (1 - t * .7); ctx.globalAlpha = .55; ctx.strokeStyle = INK; ctx.lineWidth = .06 * k; ctx.beginPath(); ctx.arc(b.X(q[0] + r.range(-.4, .4) * s), b.Y(q[1] + r.range(-.4, .4)), s * .2 * k, 0, 5); ctx.stroke(); } ctx.globalAlpha = 1;
  const fan = (x, y, s) => { ctx.globalAlpha = .96; ctx.fillStyle = '#17503e'; ctx.beginPath(); ctx.ellipse(b.X(x), b.Y(y + s * .2), s * k, s * .46 * k, 0, 0, 7); ctx.fill(); for (let i = 0; i < 30; i++) { const a = Math.PI * (i / 29), l = s * (1.0 + r() * .22), c = i % 3 == 0 ? '#8cc7a2' : i % 3 == 1 ? '#3f9474' : '#0d3329'; brush(ctx, [[b.X(x), b.Y(y - s * .1)], [b.X(x + Math.cos(a) * l), b.Y(y + Math.sin(a) * l * .74)]], .10 * k * s / 1.7, c, .95, { taper: [.1, .5], rough: 0 }); } };
  const pads = []; branches.forEach(q => { const p = curve(q.p, 10); for (let i = 0; i < q.n; i++) { const t = .32 + .68 * (i / Math.max(1, q.n - 1)), e = p[Math.round(t * (p.length - 1))]; pads.push([e[0] + r.range(-.8, .8) * q.s, e[1] + r.range(-.1, .5) * q.s, q.s * r.range(.8, 1.2)]); pads.push([e[0] + r.range(-1.2, 1.2) * q.s, e[1] + r.range(.4, 1.0) * q.s, q.s * r.range(.6, .95)]); } });
  pads.sort((a, c) => c[1] - a[1]); pads.forEach(p => fan(...p)); }
if (want('pine')) { const b = box(-15, 15, -8, 28, 32);
  pine(b, [[2, -8], [.6, -2], [2.6, 4], [.4, 10], [2, 16], [.2, 22]], 2.1, [
    { p: [[1.4, 21], [-2, 23.5], [-6, 23.6]], w: .5, n: 4, s: 2.1 }, { p: [[.6, 20], [4, 22.6], [8, 22]], w: .5, n: 4, s: 2.1 }, { p: [[1.5, 16], [6, 17.2], [12, 15.6]], w: .7, n: 5, s: 2.2 },
    { p: [[.8, 13], [-4, 15.2], [-11.6, 14]], w: .8, n: 6, s: 2.2 }, { p: [[1.6, 7], [6.5, 9.2], [11.6, 7.6]], w: .7, n: 4, s: 2 }, { p: [[2.4, 4], [-3, 7.4], [-9.6, 6.2]], w: .7, n: 4, s: 2 }], 5);
  grain(b.cv, { amt: .06 }); save(b.cv, 'pine', 84); }
if (want('bough')) { const b = box(-64, 16, -44, 70, 13); // the big pine you pass first, leaning in from the left
  pine(b, [[-62, -44], [-50, -22], [-56, 4], [-42, 24], [-46, 46], [-34, 58]], 8, [
    { p: [[-44, 26], [-28, 30], [-12, 22], [2, 24]], w: 3, n: 7, s: 7 }, { p: [[-46, 44], [-30, 48], [-14, 44]], w: 2.4, n: 5, s: 7 }, { p: [[-54, 2], [-40, 8], [-26, 0]], w: 2.4, n: 4, s: 6 }, { p: [[-38, 54], [-24, 58], [-16, 56]], w: 2, n: 3, s: 6 }], 11);
  grain(b.cv, { amt: .06, wear: .1 }); save(b.cv, 'bough', 82); }

if (want('censer')) { const b = box(-4, 4, -6.5, .4, 80), m = [[0, '#2a5c50'], [.35, '#6fae93'], [.6, '#3a7d6a'], [1, '#1c4038']];
  for (const x of [-1.9, 1.9]) { b.fill(curve([[x - .45, -4.2], [x + (x > 0 ? .5 : -.5), -5.2], [x + (x > 0 ? .75 : -.75), -6.4], [x + (x > 0 ? .1 : -.1), -6.4], [x * .75, -4.4]], 8), '#2f6a5a'); b.line(curve([[x - .45, -4.2], [x + (x > 0 ? .5 : -.5), -5.2], [x + (x > 0 ? .75 : -.75), -6.4], [x + (x > 0 ? .1 : -.1), -6.4], [x * .75, -4.4]], 8), .09, INK, .95); }
  poly(b.ctx, b.P(curve([[-2.9, -2.5], [-3.0, -3.8], [-1.8, -4.8], [0, -5], [1.8, -4.8], [3.0, -3.8], [2.9, -2.5]], 10))); b.ctx.fillStyle = b.hg(-3, 3, m); b.ctx.fill(); b.line(curve([[-2.9, -2.5], [-3.0, -3.8], [-1.8, -4.8], [0, -5], [1.8, -4.8], [3.0, -3.8], [2.9, -2.5]], 10), .09, INK, .95);
  b.rect(-3.2, -2.7, 6.4, .5, b.hg(-3.2, 3.2, m)); b.outline(-3.2, -2.7, 6.4, .5, .08, INK, .95); for (const s of [-1, 1]) { const q = curve([[s * 2.7, -2.2], [s * 3.4, -1.7], [s * 3.3, -.9], [s * 2.6, -.8]], 8); b.line(q, .46, INK, 1); b.line(q, .30, '#3d8570', 1); }
  for (let i = -3; i <= 3; i++) b.line(curve([[i * .7 - .25, -3.5], [i * .7, -3.2], [i * .7 + .25, -3.5], [i * .7, -3.8], [i * .7 - .25, -3.5]], 6), .06, C.gold, .9); for (const x of [-.7, 0, .7]) b.line([[x, -2.3], [x * 1.1, -.9 + (x ? -.2 : 0)]], .07, '#7a5a34', 1);
  grain(b.cv, { amt: .07 }); save(b.cv, 'censer', 84); }

if (want('paving')) { const cv = createCanvas(1024, 512), x = cv.getContext('2d'), r = rng(3); x.fillStyle = '#c9ba8e'; x.fillRect(0, 0, 1024, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 13; i++) { const c = mix('#b9a87a', '#ded2aa', r()); x.fillStyle = r() < .12 ? '#a3ad88' : c; x.fillRect(i * 85 + (j % 2) * 42, j * 64, 85, 64); x.strokeStyle = rgba('#5b5136', .7); x.lineWidth = 2; x.strokeRect(i * 85 + (j % 2) * 42, j * 64, 85, 64); }
  grain(cv, { amt: .09 }); fade(cv, (u, v) => smooth(0, .12, u) * smooth(0, .12, 1 - u)); save(cv, 'paving', 78); }
if (want('floor')) { const cv = createCanvas(1024, 1024), x = cv.getContext('2d'), r = rng(9); for (let i = 0; i < 14; i++) { const X = i * 1024 / 14, c = mix('#8d6d49', '#a98760', r()); x.fillStyle = c; x.fillRect(X, 0, 75, 1024); for (let k = 0; k < 26; k++) { const p = [], a = X + r() * 73, y0 = r() * 1024, len = 100 + r() * 500; for (let j = 0; j < 12; j++) p.push([a + (n2(j * .4 + k, i) - .5) * 8, y0 + len * j / 12]); brush(x, p, 1.8, '#4f3823', .28); } x.fillStyle = '#33241a'; x.fillRect(X - 1.5, 0, 3, 1024); x.fillRect(X, r() * 1024, 75, 3); }
  grain(cv, { amt: .06 }); save(cv, 'floor', 78); }

if (want('wall')) { const b = box(-14, 14, -2.4, 13.6, 64), r = rng(2), ctx = b.ctx; // back wall, with a wide window open onto the mountains
  b.rect(-14, -2.4, 28, 16, b.vg(-2.4, 13.6, [[0, '#a58d5e'], [.5, '#d6c597'], [1, '#c6b382']])); 
  for (let i = 0; i < 60; i++) { ctx.globalAlpha = .05; ctx.fillStyle = r() < .5 ? '#6b8f78' : '#8a6a3c'; ctx.beginPath(); ctx.ellipse(r() * b.W, r() * b.H, r() * 160, r() * 90, r() * 3, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  const wx = -8.6, wy = .5, ww = 17.2, wh = 6.4; ctx.clearRect(b.X(wx), b.Y(wy + wh), ww * b.k, wh * b.k);
  // fretwork border
  const fr = (x, y, s, a, c) => { const q = [[0, 0], [1, 0], [1, 1], [.3, 1], [.3, .45], [.65, .45]].map(p => [x + p[0] * s * a, y + p[1] * s * c]); b.line(q, .17, WOOD, 1, { rough: .1 }); };
  for (const [X, Y, a, c] of [[wx, wy, 1, 1], [wx + ww, wy, -1, 1], [wx, wy + wh, 1, -1], [wx + ww, wy + wh, -1, -1]]) { fr(X, Y, 1.7, a, c); fr(X + a * 1.7, Y, 1.05, a, c); fr(X, Y + c * 1.7, 1.05, a, c); }
  for (const x of [wx + ww * .25, wx + ww * .75]) b.line([[x, wy], [x, wy + wh]], .16, WOOD, 1, { rough: .1 });
  const fw = .46; b.rect(wx - fw, wy - fw, ww + 2 * fw, fw, WOODL); b.rect(wx - fw, wy + wh, ww + 2 * fw, fw, WOODL); b.rect(wx - fw, wy, fw, wh, WOODL); b.rect(wx + ww, wy, fw, wh, WOODL); b.outline(wx - fw, wy - fw, ww + 2 * fw, wh + 2 * fw, .09, INK, .9); b.outline(wx, wy, ww, wh, .08, INK, .9);
  // rolled bamboo blind
  b.rect(wx + .1, wy + wh - 1.35, ww - .2, 1.35, '#b9a263'); for (let j = 0; j < 9; j++) b.line([[wx + .1, wy + wh - 1.3 + j * .15], [wx + ww - .1, wy + wh - 1.3 + j * .15]], .05, '#5f6a3a', .75); b.rect(wx - .1, wy + wh - 1.75, ww + .2, .5, '#9fae72'); b.outline(wx - .1, wy + wh - 1.75, ww + .2, .5, .07, INK, .85); for (const x of [-5.5, 0, 5.5]) b.line([[x, wy + wh - 1.8], [x, wy + wh]], .1, '#2f6f86', 1);
  // columns, beams, skirting
  [-13.2, -9.9, 9.9, 13.2].forEach(x => column(b, x, -2.4, 13.6, 1)); beamPaint(b, -14, 14, 8.3, 1.5, 12); b.rect(-14, 11.4, 28, 1.0, WOOD); b.outline(-14, 11.4, 28, 1, .1, INK, .9); b.rect(-14, -2.4, 28, .5, WOOD); b.line([[-14, -1.9], [14, -1.9]], .08, INK);
  // hanging scrolls between the outer columns
  for (const x of [-11.55, 11.55]) { b.rect(x - 1.0, 1.2, 2.0, 6.0, '#5b8a86'); b.rect(x - .75, 1.8, 1.5, 4.6, '#eadfbb'); b.outline(x - 1.0, 1.2, 2.0, 6.0, .07, INK, .8); b.rect(x - 1.2, 1.05, 2.4, .26, WOOD); ctx.fillStyle = '#1b2422'; ctx.font = `${.94 * b.k}px Stele`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; (x < 0 ? ['山', '中', '有', '寺'] : ['寺', '外', '有', '山']).forEach((c, i) => ctx.fillText(c, b.X(x), b.Y(5.75 - i * 1.08))); }
  grain(b.cv, { amt: .06 }); save(b.cv, 'wall', 84); }
if (want('sidewall')) { const b = box(0, 16, -2.4, 13.6, 40); b.rect(0, -2.4, 16, 16, b.vg(-2.4, 13.6, [[0, '#8d774d'], [.5, '#bba878'], [1, '#a08c5d']])); b.rect(0, 8.3, 16, 1.5, '#245f74'); b.outline(0, 8.3, 16, 1.5, .1, INK, .9); [.6, 5.5, 10.5, 15.4].forEach(x => column(b, x, -2.4, 13.6, 1)); for (const x of [1.4, 6.3, 11.3]) for (let i = 0; i < 2; i++) lattice(b, x + i * 1.75, -1.4, 1.65, 8.6); grain(b.cv, { amt: .06 }); save(b.cv, 'sidewall', 78); }
if (want('ceil')) { const cv = createCanvas(512, 512), x = cv.getContext('2d'); x.fillStyle = '#4a3a29'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9; i++) { x.fillStyle = '#6c5138'; x.fillRect(i * 60, 0, 20, 512); x.fillStyle = '#2a1f16'; x.fillRect(i * 60 + 20, 0, 4, 512); } x.fillStyle = '#205a6c'; for (let j = 0; j < 4; j++) x.fillRect(0, j * 140, 512, 34); grain(cv, {}); save(cv, 'ceil', 76); }
}
