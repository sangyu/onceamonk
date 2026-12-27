// 古琴: a small string model and one endlessly turning phrase. No recordings; every sound is computed here.
//
//   2/2, half note = 30 (one beat = 2 s)        1 = F, standard tuning (正调)
//   | 5. 6. 1 | -  - | 6. 1 5. | -  - |         5. and 6. are the open sixth and seventh strings
//
// Runs in three places: as a Worker (strings are computed off the main thread), in the page, and in Node for tests.
(function (root) {
  const SR = 32000, C3 = 130.81, F3 = C3 * 4 / 3, D3 = F3 * 27 / 32; // tuned by fifths and fourths, as a qin is
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // how the hollow wooden body answers at each frequency
  const PEAKS = [[118, .22, 3], [205, .20, 5], [330, .16, 4], [520, .20, 3], [790, .16, -4], [1180, .22, 3], [2100, .25, -2]];
  const body = f => { let db = 0; for (const [c, w, g] of PEAKS) db += g * Math.exp(-((Math.log(f / c) / w) ** 2)); return 10 ** (db / 20) * (f * f / (f * f + 80 * 80)) / (1 + (f / 2100) ** 2) ** .75; };

  // One plucked string, as a sum of slowly dying partials.
  //   stopped: a finger on the string (warmer, shorter); slide: semitones it starts away from pitch (绰); yin: vibrato depth in cents (吟)
  function pluck({ f, dur, stopped = false, slide = 0, slideT = .22, yin = 0, bright = 1, seed = 1 }) {
    const N = Math.round(dur * SR), out = new Float32Array(N), r = rng(seed * 7919), B = 5e-5 * (200 / f) ** .8, B_ = 32, blocks = Math.ceil(N / B_), bend = new Float32Array(blocks), move = new Float32Array(blocks);
    for (let b = 0; b < blocks; b++) { const t = b * B_ / SR, on = Math.max(0, t - .55); // pitch over time: settling tension, the slide, then a vibrato that slows and fades
      const vib = yin * Math.min(1, on / .5) * Math.exp(-on / 1.7) * Math.sin(2 * Math.PI * (3.6 * on - .22 * on * on * Math.exp(-on * .15)));
      const s = t < slideT * 3 ? -slide * 100 * Math.exp(-((t / slideT) ** 1.6) * 1.9) : 0; bend[b] = 2 ** ((5 * Math.exp(-t / .07) + s + vib) / 1200); move[b] = b ? Math.abs(bend[b] - bend[b - 1]) : 0; }
    const at = .115 + r() * .012, top = Math.min(56, Math.floor(6500 / f)); // plucked close to the bridge end
    for (let n = 1; n <= top; n++) { const fn = n * f * Math.sqrt(1 + B * n * n), k = fn / 1000; const amp = Math.abs(Math.sin(n * Math.PI * at)) / n * Math.exp(-((k / (3.3 * bright)) ** 1.3)) * body(fn) * (.85 + r() * .3); if (amp < 1e-5) continue;
      const loss = (stopped ? .115 + .40 * k ** 1.35 : .085 + .20 * k ** 1.4) * (.85 + r() * .3);
      for (let p = 0; p < 2; p++) { // the string swings in two planes that decay and beat slightly apart
        const g = amp * (p ? .34 : .72), sig = 6.908 * loss * (p ? .55 : 1.15), fp = fn + (p ? (.10 + r() * .22) * (r() < .5 ? -1 : 1) : 0), ph = r() * .9; let x = g * Math.cos(ph), y = g * Math.sin(ph); const d = Math.exp(-sig / SR), stop = Math.min(N, Math.ceil(Math.log(g / 4e-6) / sig * SR));
        for (let b = 0, i = 0; i < stop; b++) { const w = 2 * Math.PI * fp * bend[b] / SR, c = Math.cos(w) * d, s = Math.sin(w) * d, e = Math.min(stop, i + B_); for (; i < e; i++) { const u = x * c - y * s; y = x * s + y * c; x = u; out[i] += y; } } } }
    // the nail, the knock on the wood, and the finger moving along the string
    let lp = 0, lp2 = 0, sl = 0; const thud = [[104, 34], [176, 42], [262, 55], [410, 70]].map(([q, s]) => [2 * Math.PI * q * (.97 + r() * .06) / SR, s, r() * 6]);
    for (let i = 0; i < N; i++) { const t = i / SR, wn = r() * 2 - 1; if (t < .09) { lp += (wn - lp) * .42; lp2 += (lp - lp2) * .12; out[i] += (lp - lp2) * .16 * bright * Math.exp(-t / .0045); for (const [w, s, h] of thud) out[i] += .030 * Math.sin(w * i + h) * Math.exp(-t * s); }
      if (slide || yin) { sl += (wn - sl) * .22; out[i] += (wn - sl) * Math.min(.004, move[i / B_ | 0] * 5) * Math.exp(-t / .9); } }
    const a = Math.round(.0016 * SR), z = Math.round(.35 * SR); for (let i = 0; i < a; i++) out[i] *= .5 - .5 * Math.cos(Math.PI * i / a); for (let i = 0; i < z; i++) out[N - 1 - i] *= i / z;
    let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(out[i])); for (let i = 0; i < N; i++) out[i] /= pk; return out;
  }

  // a large quiet room: noise that dies away, losing its top first
  function room(sec = 3.4) { const N = Math.round(sec * SR), ch = []; for (let c = 0; c < 2; c++) { const o = new Float32Array(N), r = rng(91 + c); let a = 0, b = 0, hp = 0; for (let i = 0; i < N; i++) { const t = i / SR, k = .50 * Math.exp(-t * 1.5) + .045; a += ((r() * 2 - 1) - a) * k; b += (a - b) * k; hp += (b - hp) * .012; o[i] = (b - hp) * Math.exp(-t * 6.908 / sec) * Math.min(1, t / .025) / Math.sqrt(k); }
      for (const [t, g] of [[.019, .5], [.031, -.38], [.047, .3], [.071, -.22]]) o[Math.round((t + c * .0023) * SR)] += g * .6; let e = 0; for (const v of o) e += v * v; e = Math.sqrt(e); for (let i = 0; i < N; i++) o[i] /= e; ch.push(o); } return ch; }

  // string: a new note on a string silences the old one on that string
  const NOTES = {
    sol: { f: C3, dur: 9, string: 6, pan: .10, seed: 3 }, la: { f: D3, dur: 8, string: 7, pan: .16, seed: 4, bright: .95 },
    do1: { f: F3, dur: 8, string: 7, pan: .05, seed: 5, stopped: true, slide: 1.1, yin: 17 }, do2: { f: F3, dur: 8, string: 7, pan: .05, seed: 6, stopped: true, slide: .35, slideT: .12, yin: 10, bright: .92 },
    SOL: { f: C3 / 2, dur: 9, string: 1, pan: -.16, seed: 7, bright: .72 }, DO: { f: F3 / 2, dur: 9, string: 3, pan: -.10, seed: 8, bright: .72 },
  };
  // [seconds into the phrase, note, loudness]. Four phrases of two bars, one to each line of the story, then round again.
  const PHRASE = 8, SCORE = [
    [[0, 'sol', .60], [1, 'la', .54], [2, 'do1', .70], [2, 'DO', .18]],
    [[0, 'la', .54], [1, 'do2', .50], [2, 'sol', .66], [2, 'SOL', .26]],
    [[0, 'sol', .56], [1, 'la', .52], [2, 'do2', .64], [2, 'DO', .30]],
    [[0, 'la', .50], [1, 'do2', .47], [2, 'sol', .60], [2, 'SOL', .32]],
  ];
  const compute = () => ({ notes: Object.fromEntries(Object.entries(NOTES).map(([k, o]) => [k, pluck(o)])), room: room() });

  function player(sounds) { // sounds: a promise for compute()'s result
    let ctx, out, send, bufs, t0 = 0, first = 0, next = 0, timer = 0, want = false; const live = {}, r = rng(Date.now() & 65535);
    const fit = chs => { const R = ctx.sampleRate, n = Math.floor(chs[0].length * R / SR), b = ctx.createBuffer(2, n, R); chs.forEach((c, k) => { const d = b.getChannelData(k); for (let i = 0; i < n; i++) { const x = i * SR / R, j = x | 0; d[i] = (c[j] + ((c[j + 1] || 0) - c[j]) * (x - j)) * SR / R; } }); return b; }; // a convolver only takes the device's own rate
    const graph = s => { const mk = (chs) => { const b = ctx.createBuffer(chs.length, chs[0].length, SR); chs.forEach((c, i) => b.copyToChannel(c, i)); return b; };
      bufs = Object.fromEntries(Object.entries(s.notes).map(([k, v]) => [k, mk([v])])); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 6; lim.connect(ctx.destination); out = ctx.createGain(); out.gain.value = 0; out.connect(lim);
      const wet = ctx.createGain(), cv = ctx.createConvolver(); cv.normalize = false; cv.buffer = fit(s.room); wet.gain.value = .17; send = ctx.createGain(); send.connect(out); send.connect(cv); cv.connect(wet); wet.connect(out); };
    const note = (t, name, g) => { const o = NOTES[name], src = ctx.createBufferSource(), v = ctx.createGain(); src.buffer = bufs[name]; t += (r() - .5) * .022; v.gain.setValueAtTime(g * (.93 + r() * .14) * .62, t); src.connect(v); let tail = v; if (ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = o.pan; v.connect(tail); } tail.connect(send); src.start(t);
      const old = live[o.string]; if (old) { old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0, t - .012, .035); } live[o.string] = v; };
    const fill = () => { while (t0 + (next - first) * PHRASE < ctx.currentTime + 1.6) { const at = t0 + (next - first) * PHRASE; for (const [s, n, g] of SCORE[next % 4]) note(Math.max(at + s, ctx.currentTime + .02), n, g); next++; } };
    return {
      get on() { return want; },
      get time() { return ctx && t0 && want ? (ctx.currentTime - t0) + first * PHRASE : null; }, // seconds into the cycle, for keeping the picture in step
      async start(phrase) { want = true; ctx ||= new (root.AudioContext || root.webkitAudioContext)({ latencyHint: 'playback' }); try { if (root.navigator.audioSession) root.navigator.audioSession.type = 'playback'; } catch { } ctx.resume();
        const s = await sounds; if (!want) return; if (!out) graph(s); clearInterval(timer); for (const k in live) { live[k].gain.setTargetAtTime(0, ctx.currentTime, .05); delete live[k]; }
        const p = typeof phrase === 'function' ? phrase() : phrase || 0; t0 = ctx.currentTime + .15; first = next = p; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(1.5, ctx.currentTime, .08); fill(); timer = setInterval(fill, 300); },
      stop() { want = false; clearInterval(timer); if (!out) return; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, .45); setTimeout(() => { if (!want) ctx.suspend(); }, 2500); },
      hush(h) { if (ctx && want) h ? ctx.suspend() : ctx.resume(); },
    };
  }
  const api = { SR, PHRASE, SCORE, NOTES, pluck, room, compute, player };
  if (typeof module !== 'undefined') module.exports = api;
  else if (typeof document === 'undefined') { const s = compute(); root.postMessage(s, [...Object.values(s.notes), ...s.room].map(a => a.buffer)); }
  else root.Guqin = api;
})(typeof self !== 'undefined' ? self : globalThis);
