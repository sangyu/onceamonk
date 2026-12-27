// Two more hands for the same world, both built from flat, banded shapes:
//   shadow  皮影: dyed leather, dark rims, light coming through the knife cuts
//   dun     敦煌: mineral colours in stepped bands (叠晕) on a plaster wall
const L = require('./lib'); const { clamp, smooth, lerp, rng, n2, fbm, curve, poly, hex, mix, createCanvas } = L;
const fs = require('fs'), path = require('path');
const T = {
  shadow: { dir: 'shadow', light: '#ffecb8', edge: '#1a0d06', ground: '#ffecb8',
    sets: [['#1f6b58', '#2c8a63', '#174a45'], ['#1d5a72', '#2b7f8c', '#143f55'], ['#a8611c', '#d18f2c', '#6e3a12'], ['#4d6b22', '#7f9a35', '#33481a']],
    c: { robe: '#c98a2e', robe2: '#8f5a1c', kasaya: '#cc2a1a', skin: '#ffecb8', little: '#1f6f66', roof: '#1c5a4c', roof2: '#1d5a72', ridge: '#2f1a0d', wood: '#3a200f', wall: '#e0a846', stone: '#a06a2a', gold: '#f2bd45', blue: '#1d5f7c', green: '#2f8054', leaf: ['#1f6b4a', '#2f8a56', '#1d5a72'], trunk: '#3a200f', beard: '#fff3d0', pot: '#1f6b58' } },
  dun: { dir: 'dun', light: '#f3ead6', edge: '#3b2a22', ground: '#dabb92',
    sets: [['#1d4a70', '#3c7ca3', '#8db7bf', '#dcd9c2'], ['#25604e', '#4f9a7e', '#a0c9ae', '#dfe0c6'], ['#5f3a24', '#98643a', '#c99a68', '#e6cfa6'], ['#2c2523', '#5d4e45', '#978472', '#d0bd9f'], ['#a08e70', '#d3c5a8', '#ebe2cc', '#f5efe0']],
    c: { robe: '#6fa58c', robe2: '#2f6488', kasaya: '#b93a24', skin: '#e6bb94', little: '#3f7fa6', roof: '#2f6488', roof2: '#4f8f78', ridge: '#3a7a64', wood: '#6b4226', wall: '#ecdcbc', stone: '#c79a6b', gold: '#d8a94a', blue: '#2f6488', green: '#4f9a7e', leaf: ['#25604e', '#4f9a7e', '#1d4a70'], trunk: '#5f3a24', beard: '#f5efe0', pot: '#4f9a7e' } },
};
function setup(name) {
  const t = T[name], S = name === 'shadow', OUT = path.join(__dirname, '..', 'art', t.dir); fs.mkdirSync(OUT, { recursive: true }); const LT = hex(t.light), ED = hex(t.edge), GR = hex(t.ground);
  const save = (cv, n, q = 84) => { const b = cv.toBuffer('image/webp', q); fs.writeFileSync(path.join(OUT, n + '.webp'), b); console.log(name, n.padEnd(11), cv.width + 'x' + cv.height, (b.length / 1024 | 0) + ' KB'); };
  // surface: leather is mottled and lets the lamp through unevenly; a wall loses its paint in flakes
  function surface(cv, o = {}) { const x = cv.getContext('2d'), w = cv.width, h = cv.height, im = x.getImageData(0, 0, w, h), d = im.data, s = o.scale ?? 1, wear = o.wear ?? .6, r = rng(7);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = (j * w + i) * 4; if (!d[e + 3]) continue; const lum = (d[e] + d[e + 1] + d[e + 2]) / 765; let k = 1 + (fbm(i / (70 * s), j / (70 * s), 3) - .5) * (S ? .5 * (1 - lum * .7) : .22) + (r() - .5) * (S ? .05 : .13); let R = d[e] * k, G = d[e + 1] * k, B = d[e + 2] * k;
      if (!S && wear) { const f = fbm(i / (46 * s) + 7, j / (46 * s), 4), g = fbm(i / (7 * s), j / (7 * s) + 3, 3), z = smooth(.60, .67, f * .62 + g * .42) * wear; R = lerp(R, GR[0] * 1.03, z); G = lerp(G, GR[1] * 1.03, z); B = lerp(B, GR[2] * 1.03, z); }
      d[e] = clamp(R, 0, 255); d[e + 1] = clamp(G, 0, 255); d[e + 2] = clamp(B, 0, 255); } x.putImageData(im, 0, 0); return cv; }

  function box(x0, x1, y0, y1, k) { const cv = createCanvas(Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)), ctx = cv.getContext('2d'), b = { cv, ctx, W: cv.width, H: cv.height, k, X: x => (x - x0) * k, Y: y => (y1 - y) * k }; b.P = a => a.map(p => [b.X(p[0]), b.Y(p[1])]); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    const strokePath = (P, w, c, closed, dash) => { ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); if (closed) ctx.closePath(); ctx.setLineDash(dash || []); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); ctx.setLineDash([]); };
    // the basic shape. e: rim width in units
    b.piece = (pts, col, o = {}) => { const P = b.P(pts), e = (o.e ?? .12) * k; poly(ctx, P); ctx.fillStyle = col; ctx.fill(); ctx.save(); poly(ctx, P); ctx.clip(); if (o.inside) o.inside();
      if (S) { if (o.cut !== 0) strokePath(P, 2 * (e * 1.9 + (o.cut ?? .5) * e), t.light, true, [e * 15, e * 1.5]); strokePath(P, 2 * e * (o.cut !== 0 ? 1.9 : 1.2), o.rim || t.edge, true); if (o.cut !== 0) { strokePath(P, 2 * e * 1.05, o.rim || t.edge, true); } }
      else { const st = o.step ?? 2.0; if (o.band !== 0) { ctx.globalAlpha = .9; strokePath(P, 2 * e * (1 + st * 2.1), mix(col, '#ffffff', .16), true); strokePath(P, 2 * e * (1 + st), mix(col, t.edge, .22), true); ctx.globalAlpha = 1; if (o.white !== 0) strokePath(P, 2 * e * 1.55, t.light, true); } strokePath(P, 2 * e * .95, o.rim || t.edge, true); }
      ctx.restore(); };
    b.shape = (pts, col, o = {}) => { const p = curve(pts, o.seg || 12, true); b.piece(p, col, o); (o.folds || []).forEach(f => b.fold(f, o.fw)); };
    b.fold = (f, w = .055) => { const p = curve(f, 12); if (S) b.taper(p, w * 1.25, t.light); else { b.taper(p.map(q => [q[0] + w * .9, q[1]]), w * 2.2, mix(t.light, t.edge, .10), .45); b.taper(p, w, t.edge); } };
    b.taper = (p, w, c, a = 1) => L.brush(ctx, b.P(p), w * k, c, a, { taper: [.2, .45], rough: .05 });
    b.dark = (pts, w, c = t.edge, a = 1) => { ctx.globalAlpha = a; strokePath(b.P(pts), w * k, c, false); ctx.globalAlpha = 1; };
    b.cut = (pts, w, c) => strokePath(b.P(pts), w * k, c || t.light, false);                                        // a line opened with the knife, or a white mural line
    b.dot = (x, y, r, c, ry = r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(b.X(x), b.Y(y), r * k, ry * k, 0, 0, 7); ctx.fill(); };
    b.rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    b.flower = (x, y, r, col, n = 6, core) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .26, cx = x + Math.cos(a) * r * .56, cy = y + Math.sin(a) * r * .56; const q = Array.from({ length: 9 }, (_, j) => { const z = j / 8 * 6.283; return [cx + Math.cos(z) * r * .42 * Math.cos(a) - Math.sin(z) * r * .25 * Math.sin(a), cy + Math.cos(z) * r * .42 * Math.sin(a) + Math.sin(z) * r * .25 * Math.cos(a)]; }); poly(ctx, b.P(q)); ctx.fillStyle = Array.isArray(col) ? col[i % col.length] : col; ctx.fill(); } b.dot(x, y, r * .24, core || t.c.gold); };
    b.stud = (x, y, r) => { if (!S) return; b.dot(x, y, r, t.edge); b.dot(x, y, r * .55, t.light); b.dot(x, y, r * .26, t.edge); };                                        // the knotted joint of a puppet
    return b; }

  // one hill. Bands run parallel to its crest: carved rows for leather, stepped colour for the mural
  function hill(ctx, W, H, o) { const { cx, top, hw, h, seed } = o, r = rng(seed * 7919 + 5), u = o.u, x0 = Math.max(0, Math.floor(cx - hw)), x1 = Math.min(W - 1, Math.ceil(cx + hw)), w = x1 - x0 + 1; if (w < 8) return;
    const a = o.sharp ?? (S ? r.range(1.5, 2.2) : r.range(1.55, 1.95)), lean = o.lean ?? r.range(-.26, .26), sd = seed * 3.7, R = new Float32Array(w), A = new Float32Array(w), n = Math.max(3, Math.round(hw / (u * (S ? 11 : 999)))), hz = o.haze || 0;
    for (let i = 0; i < w; i++) { let q = clamp((x0 + i - cx) / hw, -1, 1); q = clamp(q - lean * (1 - q * q), -1, 1); const at = Math.abs(q); let p = 1 - Math.pow(1 - Math.pow(at, a), S ? .9 : 1.05); let bump = S && a < 5 ? -Math.abs(Math.sin(q * n * 1.5708 + seed)) * u * 4.2 * (1 - at * .5) : (n2(q * 4 + sd, 2) - .5) * h * .035; R[i] = Math.max(o.cap ?? -1e9, top + h * p + bump); if (i) A[i] = A[i - 1] + Math.hypot(1, Math.min(6, Math.abs(R[i] - R[i - 1]))); }
    const y0 = Math.max(0, Math.floor(Math.min(...R)) - 1), y1 = Math.min(H - 1, Math.ceil(top + h * 1.5)); if (y1 <= y0) return; const hh = y1 - y0 + 1, cv = createCanvas(w, hh), c = cv.getContext('2d'), im = c.createImageData(w, hh), D = im.data;
    const set = t.sets[o.set ?? (r() * t.sets.length | 0)].map(hex), st = S ? u : Math.max(u * 3.4, h * (o.band ?? .075));
    for (let i = 0; i < w; i++) { const sl = i > 2 && i < w - 3 ? (R[i + 3] - R[i - 3]) / 6 : 0, cs = 1 / Math.sqrt(1 + sl * sl), s = A[i];
      for (let y = Math.max(y0, Math.floor(R[i])); y <= y1; y++) { const dp = y - R[i], cov = clamp(dp + 1), X = x0 + i, ft = (y - top) / h; let d = Math.max(0, dp) * cs, col;
        if (S) { d /= u; const br = m => ((s / u + m) % 17 + 17) % 17 < 1.7; const f = m => ((s / u) % m + m) % m / m;
          if (d < 1.7) col = ED; else if (d < 2.6) col = br(0) ? ED : LT; else if (d < 9.2) col = d > 4.2 && d < 7.6 && f(3.4) < .40 ? LT : set[0]; else if (d < 10.1) col = br(6) ? set[0] : LT; else if (d < 22) { const px = (f(13) - .5) * 13, py = d - 16, q = Math.hypot(px, py); col = (q > 2.7 && q < 3.7) || q < 1.0 || (Math.abs(q - 5.2) < .4 && py < 0) ? LT : set[1]; } else if (d < 22.9) col = br(11) ? set[1] : LT; else { const q = f(8.5); col = q < .085 && n2(s / u / 8.5 | 0, d / 14) > .38 ? LT : set[2]; }
        } else { const wob = (n2(X / (u * 14) + sd, y / (u * 14)) - .5) * .5; const q = d / st + wob * smooth(0, .4, d / st); if (d < u * .75) col = ED; else if (d < u * 1.35) col = set[3]; else if (q < .85) col = set[0]; else if (q < 1.75) col = set[1]; else if (q < 2.75) col = set[2]; else if (q < 3.6) col = set[3]; else col = GR; }
        const foot = smooth(S ? .62 : .55, S ? 1.15 : 1.02, ft) * (S ? .85 : .8), e = ((y - y0) * w + i) * 4, m = 1 - (1 - hz) * (1 - foot); for (let k = 0; k < 3; k++) D[e + k] = lerp(col[k], (S ? LT : GR)[k], m); D[e + 3] = 255 * cov * (1 - smooth(.95, 1.45, ft)); } }
    c.putImageData(im, 0, 0); ctx.drawImage(cv, x0, y0);
    for (let k = 0; k < (o.trees || 0); k++) { const i = w * r.range(.15, .85) | 0; if (R[i] < top + h * .7 && hz < .4) tree(ctx, x0 + i, R[i] + u, (o.treeH || h * .16) * r.range(.75, 1.25), r, u); } }
  function tree(ctx, x, y, h, r, u) { if (y - h * 1.3 < 2 || x - h * .5 < 0 || x + h * .5 > ctx.canvas.width) return; const b = { X: q => q, Y: q => -q }; ctx.strokeStyle = t.edge; ctx.lineWidth = Math.max(1.2, h * .06); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + h * .04, y - h * .75); ctx.stroke(); const lf = t.c.leaf;
    for (const [dx, dy, s] of [[-.22, .50, .24], [.24, .56, .22], [0, .82, .30]]) { const cx = x + dx * h, cy = y - dy * h, R = s * h; ctx.fillStyle = t.edge; ctx.beginPath(); ctx.ellipse(cx, cy, R, R * .72, 0, 0, 7); ctx.fill(); ctx.fillStyle = lf[r() * 3 | 0]; ctx.beginPath(); ctx.ellipse(cx, cy, R * .86, R * .60, 0, 0, 7); ctx.fill(); ctx.strokeStyle = t.light; ctx.lineWidth = Math.max(.7, h * .02); for (let a = 0; a < 7; a++) { const g = Math.PI * (a + .5) / 7; ctx.beginPath(); ctx.moveTo(cx + Math.cos(g) * R * .2, cy + R * .25 - Math.sin(g) * R * .15); ctx.lineTo(cx + Math.cos(g) * R * .68, cy + R * .1 - Math.sin(g) * R * .5); ctx.stroke(); } } }
  // a mountain: a peak, then rows of hills stepping down in front of it
  function mass(ctx, W, H, o) { const r = rng(o.seed), { x, top, w, h } = o, rows = o.rows ?? (S ? 4 : 6), q = [{ cx: x, top, hw: w * .20, h: h * .62, t: 0, sharp: 1.6 }, { cx: x - w * .14, top: top + h * .15, hw: w * .15, h: h * .5, t: .1 }, { cx: x + w * .15, top: top + h * .12, hw: w * .14, h: h * .5, t: .1 }];
    for (let i = 1; i <= rows; i++) { const v = i / rows, y = top + h * (.14 + .74 * v), sp = w * (.15 + .35 * v), n = Math.round(2 + v * (o.dense ?? (S ? 2.6 : 5))); for (let k = 0; k < n; k++) { const uu = n > 1 ? k / (n - 1) * 2 - 1 : 0; q.push({ cx: x + (uu + r.range(-.3, .3) / n) * sp, top: y + Math.abs(uu) * h * .08 + r.range(-.05, .05) * h, hw: w * (S ? r.range(.11, .20) : r.range(.07, .13)), h: h * (S ? r.range(.2, .34) : r.range(.17, .28)), t: v }); } }
    q.sort((a, b) => a.top - b.top); let last = -1; q.forEach((l, i) => { let set; do set = Math.floor(r() * t.sets.length); while (set === last); last = set; hill(ctx, W, H, { ...l, set, seed: o.seed * 31 + i, u: o.u, haze: 1 - (1 - (o.haze || 0)) * (1 - (o.footHaze ?? .45) * smooth(.45, 1.05, (l.top - top) / h)), trees: r() < (o.treeP ?? .4) ? 1 + (r() * 2 | 0) : 0, treeH: o.treeH || h * .055 }); }); }
  return { name, S, t, c: t.c, save, surface, box, hill, mass, tree };
}
module.exports = { setup, T };
