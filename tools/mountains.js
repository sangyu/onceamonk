// 青绿山水: each mountain is a stack of overlapping rock "lobes" painted back to front.
// Pigment is densest along each lobe's top edge and thins to ochre at its foot (分染),
// so every lobe reads against the pale foot of the one behind it.
const L = require('./lib');
const { C, hex, rgba, mix, lerp, clamp, smooth, rng, n2, fbm, brush, createCanvas } = L;

const ramps = {
  blue:  [[0, '#12324a'], [.05, '#1b4f74'], [.22, '#2a6c92'], [.42, '#4f9a9c'], [.64, '#8cbd98'], [.86, '#cdb27c'], [1, '#dcc698']],
  green: [[0, '#15443a'], [.05, '#256654'], [.24, '#3f8a70'], [.48, '#74ad8c'], [.70, '#a9c894'], [.87, '#d0b27a'], [1, '#dcc698']],
  teal:  [[0, '#103c46'], [.05, '#19606d'], [.24, '#2a8488'], [.48, '#63aa98'], [.70, '#a4c79a'], [.87, '#cfb27b'], [1, '#dcc698']],
};
function rampFn(stops, haze, hazeCol) {
  const T = 256, a = new Float32Array(T * 3);
  for (let i = 0; i < T; i++) { const t = i / (T - 1); let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], u = clamp((t - t0) / (t1 - t0)), x = hex(c0), y = hex(c1), z = hex(hazeCol);
    for (let j = 0; j < 3; j++) a[i * 3 + j] = lerp(lerp(x[j], y[j], u), z[j], haze); }
  return a;
}

function lobe(ctx, W, H, o) {
  const { cx, top, hw, h, seed, lw } = o, r = rng(seed * 7919 + 13);
  const x0 = Math.max(0, Math.floor(cx - hw)), x1 = Math.min(W - 1, Math.ceil(cx + hw)); if (x1 - x0 < 6) return;
  const a = o.sharp ?? r.range(1.25, 1.9), b = r.range(.85, 1.15), lean = o.lean ?? r.range(-.22, .22);
  const sd = seed * 3.7, w = x1 - x0 + 1, R = new Float32Array(w);
  for (let i = 0; i < w; i++) {
    let t = (x0 + i - cx) / hw; t = clamp(t - lean * (1 - t * t), -1, 1);
    const p = 1 - Math.pow(1 - Math.pow(Math.abs(t), a), b);
    const step = (fbm(t * 2.6 + sd, sd, 3) - .5) * .30 * h * smooth(0, .35, Math.abs(t) + .12) + (n2(t * 11 + sd, 3.3) - .5) * .055 * h + (n2(t * 34 + sd, 8.1) - .5) * .014 * h
      - (o.shoulder ?? .10) * h * Math.sin(Math.abs(t) * 9 + sd * 5) * smooth(.08, .3, Math.abs(t)) * (1 - smooth(.8, 1, Math.abs(t)));
    R[i] = Math.max(o.cap ?? -1e9, top + h * p + step * (a > 5 ? .22 : 1));
  }
  const y0 = Math.max(0, Math.floor(R.reduce((m, v) => Math.min(m, v), 1e9)) - 2), y1 = Math.min(H - 1, Math.ceil(top + h * (o.foot ?? 1.25)));
  if (y1 <= y0) return;
  const hh = y1 - y0 + 1, tmp = createCanvas(w, hh), tc = tmp.getContext('2d'), im = tc.createImageData(w, hh), d = im.data;
  const ramp = rampFn(ramps[o.kind], o.haze || 0, o.hazeCol || C.mist);
  const vx = cx - lean * hw * .4, vy = top - h * .45, reach = (o.reach ?? .8) * h, K = 26 * (o.fold ?? 1);
  for (let i = 0; i < w; i++) {
    const X = x0 + i, sl = i > 1 && i < w - 2 ? (R[i + 2] - R[i - 2]) / 4 : 0, cs = 1 / Math.sqrt(1 + sl * sl * .55);
    for (let y = Math.max(y0, Math.floor(R[i])); y <= y1; y++) {
      const dep = (y - R[i]); const cov = clamp(dep + 1);
      const ang = Math.atan2(X - vx, y - vy), rad = Math.hypot(X - vx, y - vy) / h;
      const wob = n2(rad * 3 + sd, ang * 5) * .22;
      const f = n2(ang * K * .5 + wob * 6 + sd, rad * 1.3), f2 = n2(ang * K * 1.7 + wob * 9 + sd * 2, rad * 2.6 + 4);
      let q = dep * cs / reach; q = q * (0.72 + .75 * f) + (f2 - .5) * .13 * smooth(0, .2, q);
      const k = clamp(q) * 255 | 0;
      const ridge = 1 - Math.abs(f - .5) * 2, crease = smooth(.86, 1, ridge) * smooth(.02, .15, q) * (1 - smooth(.7, 1, q));
      const ridge2 = 1 - Math.abs(f2 - .5) * 2, cr2 = smooth(.9, 1, ridge2) * .5 * smooth(.04, .2, q) * (1 - smooth(.5, .9, q));
      const lite = 1 + (f - .5) * .20 - (crease * .30 + cr2 * .24) * (1 - (o.haze || 0));
      const e = ((y - y0) * w + i) * 4;
      d[e] = clamp(ramp[k * 3] * lite, 0, 255); d[e + 1] = clamp(ramp[k * 3 + 1] * lite, 0, 255); d[e + 2] = clamp(ramp[k * 3 + 2] * lite, 0, 255);
      const foot = (o.foot ?? 1.25), ft = (y - top) / h;
      d[e + 3] = 255 * cov * (o.soft ? 1 - smooth(foot * .62, foot * .98, ft + (n2(X / 40 + sd, y / 14) - .5) * .25) : 1);
    }
  }
  tc.putImageData(im, 0, 0); ctx.drawImage(tmp, x0, y0);

  const ink = 1 - (o.haze || 0) * .95, inkCol = o.ink || '#17262a';
  // contour line
  const pts = []; for (let i = 0; i < w; i += Math.max(2, w / 160 | 0)) if (R[i] < top + h * 1.02) pts.push([x0 + i, R[i] + lw * .3]);
  if (pts.length > 3) {
    brush(ctx, pts, lw, inkCol, .82 * ink, { taper: [.08, .08], rough: .75, seed: sd });
    // a thread of gold just inside the contour (金碧)
    if (o.gold) { const g = pts.map(p => [p[0], p[1] + lw * 1.7]); const m = g.length; const s0 = m * r.range(.12, .3) | 0, s1 = m * r.range(.55, .85) | 0; brush(ctx, g.slice(s0, s1), lw * .55, C.gold, .75 * ink, { rough: .5 }); }
  }
  // cun: tapered creases running down the slope
  const nc = Math.round((o.cun ?? 1) * (6 + hw / (lw * 11)));
  for (let k = 0; k < nc; k++) {
    const i = Math.floor(r() * w); if (R[i] > top + h * .85) continue;
    const X = x0 + i, ang = Math.atan2(X - vx, R[i] - vy), len = h * r.range(.10, .38), q = [];
    const s0 = r.range(0, .12) * h; let px = X + Math.sin(ang) * s0, py = R[i] + 2 + s0;
    for (let j = 0; j < 9; j++) { const ci = Math.round(px - x0); if (ci < 1 || ci >= w - 1 || py < R[ci] + 1) break; q.push([px, py]); const a2 = ang * (1 - j * .05) + (n2(k * 3.1 + j * .5, sd) - .5) * .7; px += Math.sin(a2) * len / 9; py += Math.abs(Math.cos(a2)) * len / 9; }
    brush(ctx, q, lw * r.range(.45, .95), inkCol, r.range(.25, .55) * ink, { taper: [.05, .8], rough: .5, seed: k + sd });
  }
  // moss dots (点苔) gathered along the contour
  const nm = Math.round((o.moss ?? 1) * hw / (lw * 2.3));
  let cl = r() * w;
  for (let k = 0; k < nm; k++) {
    if (r() < .12) cl = r() * w;
    const i = clamp(Math.round(cl + (r() + r() - 1) * hw * .20), 0, w - 1); if (R[i] > top + h * .9) continue;
    const X = x0 + i, Y = R[i] + r() * r() * h * .16 - lw * .5, s = lw * r.range(.6, 1.35);
    ctx.globalAlpha = .82 * ink; ctx.fillStyle = r() < .22 ? '#2d7257' : '#122a24';
    ctx.beginPath(); ctx.ellipse(X, Y, s * 1.25, s * .8, r.range(-.3, .3), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // little trees on the shoulders
  const nt = o.trees || 0;
  for (let k = 0; k < nt; k++) { const i = Math.floor(w * r.range(.08, .92)); if (R[i] > top + h * .95) continue; tree(ctx, x0 + i, R[i] + lw * 2, (o.treeH || h * .1) * r.range(.7, 1.25), r, ink); }
  return { R, x0 };
}

function tree(ctx, x, y, h, r, ink = 1) {
  const pine = r() < .55, lean = r.range(-.15, .15);
  const top = [x + lean * h, y - h];
  brush(ctx, [[x, y], [x + lean * h * .3 + r.range(-.04, .04) * h, y - h * .5], top], h * .075, '#2b2119', .9 * ink, { taper: [0, .6] });
  if (pine) for (let k = 0; k < 5; k++) { const t = .42 + k * .15, cx = x + lean * h * t + (k % 2 ? 1 : -1) * h * .16 * (1.25 - t), cy = y - h * t, rw = h * .30 * (1.35 - t), rh = h * .085;
    ctx.globalAlpha = .95 * ink; ctx.fillStyle = '#0f3529'; ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2c7a5c'; ctx.globalAlpha = .8 * ink; ctx.beginPath(); ctx.ellipse(cx, cy - rh * .4, rw * .75, rh * .5, 0, 0, 7); ctx.fill(); }
  else { const c = r.pick(['#1a5140', '#24654e', '#2b6b77', '#7d7a35']); for (let k = 0; k < 26; k++) { const a = r() * 7, q = Math.sqrt(r()) * h * .33; ctx.globalAlpha = .85 * ink; ctx.fillStyle = r() < .4 ? mix(c, '#d9d79a', .28) : c;
    ctx.beginPath(); ctx.ellipse(x + lean * h * .8 + Math.cos(a) * q, y - h * .72 + Math.sin(a) * q * .8, h * .062, h * .042, 0, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
}

// One massif: a summit, then rows of smaller lobes stepping down and forward.
function massif(ctx, W, H, o) {
  const r = rng(o.seed), { x, top, w, h } = o, rows = o.rows || 6, list = [];
  const kinds = t => { const u = r(); return t < .3 ? (u < .5 ? 'blue' : u < .78 ? 'teal' : 'green') : t < .62 ? (u < .34 ? 'blue' : u < .6 ? 'teal' : 'green') : (u < .14 ? 'blue' : u < .34 ? 'teal' : 'green'); };
  list.push({ cx: x, top, hw: w * .20, h: h * .62, t: 0, sharp: o.peak || 1.35 });
  list.push({ cx: x - w * .13, top: top + h * .13, hw: w * .14, h: h * .45, t: .1 });
  list.push({ cx: x + w * .14, top: top + h * .10, hw: w * .13, h: h * .5, t: .1 });
  for (let i = 1; i <= rows; i++) {
    const t = i / rows, y = top + h * (.10 + .80 * Math.pow(t, .92)), sp = w * (.13 + .37 * Math.pow(t, .8)), n = Math.round(2 + t * (o.dense || 4.5));
    for (let k = 0; k < n; k++) { const u = n > 1 ? k / (n - 1) * 2 - 1 : 0;
      list.push({ cx: x + (u + r.range(-.25, .25) / n * 2) * sp, top: y + Math.abs(u) * h * .10 + r.range(-.07, .07) * h, hw: w * r.range(.085, .17) * (1.1 - .25 * t), h: h * r.range(.2, .36) * (1.1 - .2 * t), t }); }
  }
  list.sort((a, b) => a.top - b.top);
  list.forEach((l, i) => { const haze = clamp((o.haze || 0) + (o.footHaze || 0) * smooth(.55, 1.05, (l.top - top) / h));
    lobe(ctx, W, H, { ...l, seed: o.seed * 31 + i, kind: o.kind || kinds(l.t), haze, hazeCol: o.hazeCol, lw: o.lw, gold: o.gold && r() < .6, trees: r() < (o.treeP ?? .5) ? 1 + (r() * 4 | 0) : 0, treeH: o.treeH || h * .05, moss: o.moss, cun: o.cun, soft: true, foot: 1.5 }); });
}
module.exports = { lobe, massif, tree, ramps };

if (require.main === module) {
  const cv = createCanvas(1400, 1100), x = cv.getContext('2d'); x.fillStyle = C.silk; x.fillRect(0, 0, 1400, 1100);
  console.time('t');
  massif(x, 1400, 1100, { x: 350, top: 260, w: 900, h: 800, seed: 4, lw: 2.4, haze: .35, footHaze: .5, treeP: .3 });
  massif(x, 1400, 1100, { x: 820, top: 120, w: 1000, h: 980, seed: 9, lw: 3, gold: true, footHaze: .6 });
  L.grain(cv, { wear: .5 }); console.timeEnd('t');
  require('fs').writeFileSync('/tmp/m.png', cv.toBuffer('image/png'));
}
