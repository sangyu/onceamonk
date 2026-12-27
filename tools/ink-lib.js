// 水墨: ink on xuan paper. Everything is one ink at different strengths, laid down as
// wet washes (with soft, bleeding edges and darker pools) or as bristle-by-bristle dry brush (飞白).
const L = require('./lib');
const { clamp, smooth, lerp, rng, n2, fbm, curve, createCanvas } = L;
const PAPER = [240, 238, 231], INK = [27, 27, 30], RED = [190, 40, 26];
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const tone = d => PAPER.map((p, i) => lerp(p, INK[i], clamp(d)));

// xuan paper tooth: where the brush is dry, ink only catches the high spots
const tooth = (x, y) => n2(x * .55, y * .55) * .6 + n2(x * .17 + 40, y * .23) * .4;

// one bristle-by-bristle stroke. d: strength, dry: 0 loaded .. 1 nearly empty
function stroke(ctx, pts, w, d, o = {}) {
  const n = pts.length; if (n < 2) return; const dry = o.dry ?? .35, col = o.col || INK, sd = o.seed ?? (pts[0][0] * 1.7 + pts[0][1] * 2.3 + w), taper = o.taper || [.08, .35], r = rng((Math.abs(sd) * 1000) | 0);
  const S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = S[n - 1] || 1;
  const N = [], W = []; for (let i = 0; i < n; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; N.push([-(q[1] - p[1]) / m, (q[0] - p[0]) / m]); const t = S[i] / T;
    let k = 1; if (taper[0]) k *= Math.min(1, .25 + t / taper[0]); if (taper[1]) k *= Math.min(1, .05 + (1 - t) / taper[1]); W.push(w * .5 * k * (1 + (n2(sd + S[i] / (w * 4 + 6), 3.1) - .5) * (o.rough ?? .7))); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (w < 2.6) { for (let i = 1; i < n; i++) { const a = d * (1 - dry * .8 * n2(sd + S[i] / 14, 9)); ctx.globalAlpha = clamp(a); ctx.strokeStyle = css(col); ctx.lineWidth = Math.max(.35, W[i] * 2); ctx.beginPath(); ctx.moveTo(...pts[i - 1]); ctx.lineTo(...pts[i]); ctx.stroke(); } ctx.globalAlpha = 1; return; }
  // wet core
  if (dry < .5) { const A = [], B = []; for (let i = 0; i < n; i++) { A.push([pts[i][0] + N[i][0] * W[i], pts[i][1] + N[i][1] * W[i]]); B.push([pts[i][0] - N[i][0] * W[i], pts[i][1] - N[i][1] * W[i]]); } ctx.globalAlpha = d * (1 - dry * .55) * .92; ctx.fillStyle = css(col); ctx.beginPath(); A.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); B.reverse().forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fill(); }
  const nb = clamp(Math.round(w / 1.25), 3, 60) | 0;
  for (let b = 0; b < nb; b++) { const u = clamp((nb > 1 ? b / (nb - 1) * 2 - 1 : 0) * r.range(.75, 1.05) + r.range(-.12, .12), -1, 1), load = 1 - dry * r.range(.2, 1.15), al = d * r.range(.45, 1); ctx.strokeStyle = css(col); ctx.lineWidth = Math.max(.7, w / nb * r.range(.8, 1.7));
    let on = false; for (let i = 0; i < n; i++) { const t = S[i] / T, have = n2(b * 5.7 + sd, S[i] / (10 + w * .7)) * .75 + .25 < load * 1.12 - dry * t * .55; const x = pts[i][0] + N[i][0] * W[i] * u, y = pts[i][1] + N[i][1] * W[i] * u;
      if (have) { if (!on) { ctx.beginPath(); ctx.moveTo(x, y); on = true; } else ctx.lineTo(x, y); } if (on && (!have || i === n - 1)) { ctx.globalAlpha = al; ctx.stroke(); on = false; } } }
  ctx.globalAlpha = 1;
}

// a wet wash over the shape that mask() draws. region in px. d: strength (number, or f(u,v) over the region)
function wash(ctx, reg, mask, d, o = {}) {
  let [x0, y0, x1, y1] = reg.map(Math.round); const pad = Math.ceil((o.bleed ?? 3) * 3 + 4); x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(ctx.canvas.width, x1 + pad); y1 = Math.min(ctx.canvas.height, y1 + pad);
  const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return; const mk = (blur) => { const c = createCanvas(w, h), x = c.getContext('2d'); if (blur) x.filter = `blur(${blur}px)`; x.translate(-x0, -y0); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; mask(x); return x.getImageData(0, 0, w, h).data; };
  const bl = o.bleed ?? 3, pool = o.pool ?? .35, A = mk(bl), B = mk(o.poolW ?? Math.max(6, bl * 4)), c = createCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), D = im.data, col = o.col || INK, bs = o.scale ?? Math.max(30, Math.min(w, h) * .28), blot = o.blotch ?? .45, dry = o.dry ?? 0, fn = typeof d === 'function' ? d : () => d, sd = o.seed ?? x0 * .37 + y0 * .11;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = (j * w + i) * 4 + 3; if (A[e] < 3) continue; const X = i + x0, Y = j + y0;
    const a = A[e] / 255, edge = smooth(.5 - .42, .5 + .30, a + (n2(X / 5, Y / 5) - .5) * .5 + (n2(X / 17 + 5, Y / 17) - .5) * .4 - .05); if (edge <= 0) continue;
    const f = fbm(X / bs + sd, Y / bs, 4), rim = 1 - smooth(.55, .98, B[e] / 255), back = smooth(.10, 0, Math.abs(f - .56)) * (f > .56 ? .5 : 1) * .10;
    let v = fn(i / w, j / h) * (1 - blot + 2 * blot * f) + pool * rim * .35 * (fn(i / w, j / h) > .02 ? 1 : 0) + back * blot; if (dry) v *= smooth(dry - .22, dry + .08, tooth(X * .5, Y * 1.6) + (n2(X / 60, Y / 14) - .5) * .5 + .12);
    v *= .90 + .22 * tooth(X, Y); D[e - 3] = col[0]; D[e - 2] = col[1]; D[e - 1] = col[2]; D[e] = 255 * clamp(v) * edge; }
  x.putImageData(im, 0, 0); ctx.drawImage(c, x0, y0);
}

// hand tremor: shift pixels by slow noise so ruled lines look drawn
function tremor(cv, amp, sc) { const x = cv.getContext('2d'), w = cv.width, h = cv.height, s = x.getImageData(0, 0, w, h), t = x.createImageData(w, h), S = s.data, T = t.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const fx = clamp(i + (fbm(i / sc, j / sc, 3) - .5) * 2 * amp, 0, w - 1.01), fy = clamp(j + (fbm(i / sc + 50, j / sc + 9, 3) - .5) * 2 * amp, 0, h - 1.01), xi = fx | 0, yi = fy | 0, u = fx - xi, v = fy - yi, a = (yi * w + xi) * 4, b = a + 4, c = Math.min(h - 1, yi + 1) * w * 4 + xi * 4, d = c + 4, e = (j * w + i) * 4;
    const wa = (1 - u) * (1 - v) * S[a + 3], wb = u * (1 - v) * S[b + 3], wc = (1 - u) * v * S[c + 3], wd = u * v * S[d + 3], q = wa + wb + wc + wd; if (q > 0) { for (let k = 0; k < 3; k++) T[e + k] = (S[a + k] * wa + S[b + k] * wb + S[c + k] * wc + S[d + k] * wd) / q; T[e + 3] = q; } }
  x.putImageData(t, 0, 0); return cv; }

/* ---------- mountains ---------- */
// One rock mass: ink is heaviest along part of the crest and is dragged down the slope, drying as it goes.
function rock(ctx, W, H, o) {
  const { cx, top, hw, h, seed, lw } = o, T = o.tone ?? 1, r = rng(seed * 7919 + 31), x0 = Math.max(0, Math.floor(cx - hw)), x1 = Math.min(W - 1, Math.ceil(cx + hw)), w = x1 - x0 + 1; if (w < 8) return;
  const a = o.sharp ?? r.range(1.2, 2.1), b = r.range(.8, 1.2), lean = o.lean ?? r.range(-.28, .28), sd = seed * 3.7, R = new Float32Array(w), soft = o.soft ?? 1;
  for (let i = 0; i < w; i++) { let t = clamp((x0 + i - cx) / hw, -1, 1); t = clamp(t - lean * (1 - t * t), -1, 1); const at = Math.abs(t), p = 1 - Math.pow(1 - Math.pow(at, a), b), q = a > 5 ? .2 : 1;
    R[i] = Math.max(o.cap ?? -1e9, top + h * p + q * ((fbm(t * 2.3 + sd, sd, 3) - .5) * .34 * h * smooth(0, .4, at + .12) - .09 * h * Math.sin(at * 8 + sd * 5) * smooth(.08, .3, at) * (1 - smooth(.8, 1, at)) + (n2(t * 13 + sd, 3.3) - .5) * .045 * h)); }
  const y0 = Math.max(0, Math.floor(Math.min(...R)) - 24), y1 = Math.min(H - 1, Math.ceil(top + h * 1.5)); if (y1 <= y0) return; const hh = y1 - y0 + 1, cv = createCanvas(w, hh), c = cv.getContext('2d'), im = c.createImageData(w, hh), D = im.data;
  const vx = cx - lean * hw * .5, vy = top - h * .5, reach = h * (o.reach ?? .7), side = r() < .5 ? 1 : -1, wet = o.wet ?? .5;
  for (let i = 0; i < w; i++) { const X = x0 + i, sl = i > 1 && i < w - 2 ? (R[i + 2] - R[i - 2]) / 4 : 0, cs = 1 / Math.sqrt(1 + sl * sl * .6), u = (X - cx) / hw;
    const along = smooth(.25, .7, n2(X / (hw * .42) + sd, 7.7) * .75 + .25 * (u * side + 1) * .5 + .12), sf = soft * lerp(1.2, 9, smooth(.45, .75, n2(X / (hw * .3) + sd * 2, 2.2)) * wet);
    for (let y = Math.max(y0, Math.floor(R[i] - 22)); y <= y1; y++) { const dep = y - R[i], fz = (n2(X / 4, y / 4) - .5) * sf * 1.3 + (n2(X / 13, y / 13 + 3) - .5) * sf * 1.6, cov = smooth(-sf, sf * .6, dep + fz); if (cov <= 0) continue;
      const q = Math.max(0, dep) * cs / reach, ang = Math.atan2(X - vx, y - vy), rad = Math.hypot(X - vx, y - vy) / h, wob = n2(rad * 3 + sd, ang * 5) * .3;
      const f = n2(ang * 15 + wob * 6 + sd, rad * 1.1), f2 = n2(ang * 58 + wob * 10 + sd * 2, rad * 1.9 + 4), f3 = n2(ang * 190 + sd, rad * 5);
      const lowf = fbm(X / (hw * .5) + sd, y / (h * .35), 3);
      // wet crest, then dragged dry strokes, then a pale wash
      let v = along * .95 * Math.exp(-q * lerp(15, 5.5, lowf)) + (.30 + .5 * along) * smooth(.46 + q * .55, .72 + q * .55, f * .5 + f2 * .35 + f3 * .22 + .06) * Math.exp(-q * 1.7) * .95 + .24 * lowf * Math.exp(-q * 1.5) * (.4 + along);
      v += smooth(.03, 0, Math.abs(lowf - .5)) * .07 * Math.exp(-q * 1.2); // tide mark
      v *= (.80 + .42 * tooth(X, y)) * T; const e = ((y - y0) * w + i) * 4, k = tone(v), ft = (y - top) / h; const inkEdge = 1 - smooth(0, sf + .5, dep); const kk = inkEdge > 0 ? tone(lerp(v, Math.max(v, .55 * along * T), inkEdge)) : k;
      D[e] = kk[0]; D[e + 1] = kk[1]; D[e + 2] = kk[2]; D[e + 3] = 255 * cov * (1 - smooth(.86, 1.42, ft + (n2(X / 60 + sd, y / 30) - .5) * .4)); } }
  c.putImageData(im, 0, 0); ctx.drawImage(cv, x0, y0); if (o.plain) return;
  // broken contour strokes
  const pts = []; for (let i = 0; i < w; i += Math.max(2, w / 140 | 0)) if (R[i] < top + h * .92) pts.push([x0 + i, R[i] + lw * .6]);
  const ns = 1 + (r() * 2.4 | 0); for (let k = 0; k < ns && pts.length > 8; k++) { const s = r.range(0, .55), l = r.range(.25, .6), seg = pts.slice(s * pts.length | 0, (s + l) * pts.length | 0); if (seg.length > 5) stroke(ctx, r() < .5 ? seg : seg.reverse(), lw * r.range(1.1, 2.8), r.range(.5, .95) * T, { dry: r.range(.35, .9), seed: seed + k * 3.3, taper: [.1, .5] }); }
  // cun: side-brush drags
  const nc = Math.round((o.cun ?? 1) * (4 + hw / (lw * 14))); for (let k = 0; k < nc; k++) { const i = r() * w | 0; if (R[i] > top + h * .8) continue; const s0 = r() * r() * .3 * h, len = h * r.range(.12, .42); let px = x0 + i, py = R[i] + s0 + 3, ang = Math.atan2(px - vx, py - vy), q = [];
    for (let j = 0; j < 12; j++) { const ci = Math.round(px - x0); if (ci < 1 || ci >= w - 1 || py < R[ci] + 1) break; q.push([px, py]); const a2 = ang * (1 - j * .03) + (n2(k * 3.1 + j * .4, sd) - .5) * .8; px += Math.sin(a2) * len / 12; py += Math.abs(Math.cos(a2)) * len / 12; }
    stroke(ctx, q, lw * r.range(.5, 2.6), r.range(.25, .7) * T, { dry: r.range(.55, .95), seed: k * 1.9 + sd, taper: [.25, .6] }); }
  // wet moss dots
  const nm = Math.round((o.moss ?? 1) * hw / (lw * 5)); let cl = r() * w; for (let k = 0; k < nm; k++) { if (r() < .16) cl = r() * w; const i = clamp(Math.round(cl + (r() + r() - 1) * hw * .16), 0, w - 1); if (R[i] > top + h * .8) continue; const s = lw * r.range(.7, 2.1); dab(ctx, x0 + i, R[i] + r() * r() * h * .12, s * 1.2, s * .85, r.range(.5, .95) * T, r); }
  for (let k = 0; k < (o.trees || 0); k++) { const i = w * r.range(.12, .88) | 0; if (R[i] < top + h * .85) inkTree(ctx, x0 + i, R[i] + lw * 2, (o.treeH || h * .12) * r.range(.7, 1.3), r, T); }
}
function dab(ctx, x, y, rx, ry, d, r) { ctx.fillStyle = css(INK); const rot = r.range(-.4, .4); ctx.globalAlpha = clamp(d * .55); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x + r.range(-.35, .35) * rx, y + r.range(-.3, .3) * ry, rx * r.range(.6, 1), ry * r.range(.6, 1), rot, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
function inkTree(ctx, x, y, h, r, T = 1) { if (y - h * 1.2 < 3 || x - h * .5 < 0 || x + h * .5 > ctx.canvas.width) return; const l = r.range(-.2, .2), p = curve([[x, y], [x + l * h * .5 + r.range(-.06, .06) * h, y - h * .5], [x + l * h, y - h]], 6); stroke(ctx, p, Math.max(1.4, h * .07), .9 * T, { dry: .25, taper: [0, .6] }); const pine = r() < .5;
  if (pine) for (let k = 0; k < 6; k++) { const t = .38 + k * .125, s = k % 2 ? 1 : -1, cx = x + l * h * t, cy = y - h * t, rw = h * .42 * (1.25 - t); stroke(ctx, curve([[cx, cy], [cx + s * rw * .6, cy - h * .03], [cx + s * rw, cy + h * .02]], 5), Math.max(1.6, h * .10), r.range(.6, .95) * T, { dry: .3, taper: [.1, .5] }); }
  else for (let k = 0; k < 22; k++) { const a = r() * 7, q = Math.sqrt(r()) * h * .36; dab(ctx, x + l * h * .85 + Math.cos(a) * q, y - h * .74 + Math.sin(a) * q * .75, h * .055, h * .04, r.range(.25, .9) * T, r); } }

function massif(ctx, W, H, o) { const r = rng(o.seed), { x, top, w, h } = o, rows = o.rows ?? 4, L0 = [{ cx: x, top, hw: w * .21, h: h * .7, sharp: o.peak || 1.45, t: 0 }, { cx: x - w * .15, top: top + h * .17, hw: w * .15, h: h * .5, t: .1 }, { cx: x + w * .16, top: top + h * .13, hw: w * .14, h: h * .52, t: .1 }];
  for (let i = 1; i <= rows; i++) { const t = i / rows, y = top + h * (.16 + .74 * Math.pow(t, .95)), sp = w * (.16 + .34 * t), n = Math.round(1.6 + t * (o.dense || 2.6)); for (let k = 0; k < n; k++) { const u = n > 1 ? k / (n - 1) * 2 - 1 : 0; L0.push({ cx: x + (u + r.range(-.5, .5) / n) * sp, top: y + Math.abs(u) * h * .08 + r.range(-.08, .08) * h, hw: w * r.range(.11, .22), h: h * r.range(.2, .36), t }); } }
  L0.sort((a, b) => a.top - b.top); L0.forEach((l, i) => rock(ctx, W, H, { ...l, seed: o.seed * 31 + i, lw: o.lw, tone: (o.tone ?? 1) * lerp(1, o.footTone ?? .5, smooth(.35, 1, l.t)) * r.range(.72, 1.08), wet: o.wet, soft: o.soft, plain: o.plain, moss: o.moss, cun: o.cun, trees: r() < (o.treeP ?? .4) ? 1 + (r() * 3 | 0) : 0, treeH: o.treeH || h * .06, reach: o.reach })); }

// a distant range: a single pale wash with a soft crest
function ridge(ctx, W, H, o) { const im = ctx.getImageData(0, 0, W, H), D = im.data, sd = o.seed * 5.3; for (let i = 0; i < W; i++) { const u = i / W, sh = o.shape ? o.shape(u) : 1; const y = o.base - o.h * sh * (.35 + .9 * Math.pow(fbm(u * o.freq + sd, sd, 4), 1.3) + .35 * Math.pow(Math.max(0, 1 - Math.abs(((u * o.freq * .62 + sd) % 1 + 1) % 1 - .5) * 3.2), 1.4)) + (n2(i / 9, sd) - .5) * 3;
    const sf = lerp(1.5, 9, smooth(.4, .7, n2(i / 90, sd + 3))) * (o.soft ?? 1); for (let j = Math.max(0, y - 14 | 0); j < Math.min(H, o.base + o.h * .5); j++) { const dp = j - y + (n2(i / 22, j / 14) - .5) * sf * 1.5, cov = smooth(-sf, sf, dp); if (cov <= 0) continue; const q = Math.max(0, dp) / (o.h * .62), low = fbm(i / 130 + sd, j / 70, 3); let v = o.d * (.55 + .9 * low) * Math.exp(-q * 2.1) + o.d * .35 * Math.exp(-q * 14); v *= .88 + .24 * tooth(i, j);
      const fade = 1 - smooth(.55, 1.15, q), al = cov * fade, k = tone(v), e = (j * W + i) * 4, pa = D[e + 3] / 255, na = al + pa * (1 - al); for (let c = 0; c < 3; c++) D[e + c] = na ? (k[c] * al + D[e + c] * pa * (1 - al)) / na : 0; D[e + 3] = na * 255; } }
  ctx.putImageData(im, 0, 0); }
module.exports = { PAPER, INK, RED, css, tone, tooth, stroke, wash, tremor, rock, massif, ridge, dab, inkTree };
if (require.main === module) { const cv = createCanvas(1400, 1100), x = cv.getContext('2d'); x.fillStyle = css(PAPER); x.fillRect(0, 0, 1400, 1100); console.time('t');
  ridge(x, 1400, 1100, { seed: 3, base: 620, h: 260, freq: 4, d: .22 }); ridge(x, 1400, 1100, { seed: 8, base: 760, h: 260, freq: 3, d: .34 });
  massif(x, 1400, 1100, { x: 330, top: 330, w: 760, h: 760, seed: 4, lw: 2.2, tone: .55 }); massif(x, 1400, 1100, { x: 860, top: 110, w: 950, h: 980, seed: 9, lw: 2.8 }); console.timeEnd('t'); require('fs').writeFileSync('/tmp/m.png', cv.toBuffer('image/png')); }
