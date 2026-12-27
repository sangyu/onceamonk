// Shared brush-and-pigment helpers for the painter.
const fs = require('fs');
const path = require('path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const OUT = path.join(__dirname, '..', 'art');

// Mineral pigments. The only red (cinnabar) is used once, on the old monk's kasaya.
const C = {
  silk: '#d8c79c', silkLt: '#e8dcb9', silkDk: '#b99e69',
  mist: '#e6dcbd',
  azDk: '#12395c', az: '#1f6391', azLt: '#5c9fb8',      // 石青 azurite
  maDk: '#14523f', ma: '#2f8a6b', maLt: '#8fc4a0',      // 石绿 malachite
  ocDk: '#7a4d28', oc: '#ab7844', ocLt: '#d3ab72',      // 赭石 ochre
  ink: '#1c2320', inkLt: '#46524a',
  gold: '#d8b45a',
  cinnabar: '#c5301d',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}

// value noise
const P = new Float32Array(65536);
{ const r = rng(77); for (let i = 0; i < 65536; i++) P[i] = r(); }
const h2 = (x, y) => P[((x & 255) + ((y & 255) << 8)) & 65535];
function n2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, o = 4) { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; }

// A brush stroke: variable width polygon along points, with pressure and a slightly ragged edge.
function brush(ctx, pts, w, color, alpha = 1, o = {}) {
  const n = pts.length; if (n < 2) return;
  const taper = o.taper || [.12, .3], rough = o.rough ?? .25, sd = o.seed ?? pts[0][0] * 3.1 + pts[0][1];
  let len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len[n - 1] || 1, A = [], B = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)];
    let dx = q[0] - p[0], dy = q[1] - p[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const t = len[i] / L;
    let k = 1; if (taper[0] > 0) k *= Math.min(1, .15 + t / taper[0]); if (taper[1] > 0) k *= Math.min(1, .06 + (1 - t) / taper[1]);
    const nz = 1 + (n2(sd + len[i] / (w * 5 + 1), sd * .7) - .5) * 2 * rough;
    const h = w * .5 * k * nz;
    A.push([pts[i][0] - dy * h, pts[i][1] + dx * h]); B.push([pts[i][0] + dy * h, pts[i][1] - dx * h]);
  }
  ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(A[i][0], A[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(B[i][0], B[i][1]);
  ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1;
}
// sample "M x y C ..." style curves given as arrays: [x0,y0, c1x,c1y,c2x,c2y,x,y, ...]
function bez(a, seg = 22) {
  const out = [[a[0], a[1]]]; let x = a[0], y = a[1];
  for (let i = 2; i + 5 < a.length + 0; i += 6) {
    const [x1, y1, x2, y2, x3, y3] = a.slice(i, i + 6);
    for (let k = 1; k <= seg; k++) { const t = k / seg, u = 1 - t; out.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); }
    x = x3; y = y3;
  }
  return out;
}
// smooth curve through points (Catmull-Rom)
function curve(p, seg = 12, closed = false) {
  const out = [], n = p.length, g = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    for (let k = 0; k < seg; k++) { const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } }
  if (!closed) out.push(p[n - 1]); return out;
}
const poly = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };

// Mineral pigment is ground stone: grainy, uneven, a little worn. Applied to a finished sprite.
function grain(cv, o = {}) {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height, im = ctx.getImageData(0, 0, w, h), d = im.data;
  const amt = o.amt ?? .10, wear = o.wear ?? 0, s = o.scale ?? 1, silk = hex(C.silk);
  const r = rng(o.seed ?? 5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (!d[i + 3]) continue;
    const g = (r() - .5) * .55 + (n2(x / (2.3 * s), y / (2.3 * s)) - .5) * .9 + (n2(x / (60 * s), y / (44 * s)) - .5) * .5;
    const k = 1 + g * amt * 2;
    let R = d[i] * k, G = d[i + 1] * k, B = d[i + 2] * k;
    if (wear) { const z = smooth(.60, .92, fbm(x / (90 * s), y / (80 * s), 3) * .5 + fbm(x / (5 * s) + 9, y / (7 * s), 3) * .6) * wear; R = lerp(R, silk[0], z); G = lerp(G, silk[1], z); B = lerp(B, silk[2], z); }
    d[i] = clamp(R, 0, 255); d[i + 1] = clamp(G, 0, 255); d[i + 2] = clamp(B, 0, 255);
  }
  ctx.putImageData(im, 0, 0); return cv;
}
// multiply alpha by f(x,y) in 0..1 of normalized coordinates
function fade(cv, f) {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height, im = ctx.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3; if (d[i]) d[i] = d[i] * clamp(f(x / w, y / h)); }
  ctx.putImageData(im, 0, 0); return cv;
}
function save(cv, name, q = 84) { const b = cv.toBuffer('image/webp', q); fs.writeFileSync(path.join(OUT, name + '.webp'), b); console.log(name.padEnd(14), cv.width + 'x' + cv.height, (b.length / 1024 | 0) + ' KB'); }

module.exports = { C, hex, rgba, mix, lerp, clamp, smooth, rng, n2, fbm, brush, bez, curve, poly, grain, fade, save, createCanvas, GlobalFonts, OUT };
