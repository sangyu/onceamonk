// 从前有座山 / Once there was a mountain
// One small world, painted once, that contains itself: the old monk's fan shows the
// whole landscape again. The camera halves its distance to the fan over and over;
// after LOOP halvings the fan fills the view and the picture on it becomes the world.

const LOOP = 9;               // halvings of distance per telling
const FAR = 2 ** LOOP;        // starting distance; at distance 1 the fan covers the screen
const FAN_R = 0.757;          // radius of the silk inside the rim

/* ---------- the world, far to near (units: x right, y up, z towards the viewer) ---------- */
// s: sprite, box: [x0, x1, y0, y1], z: depth, nf: distance at which it starts to dissolve
const mist = (x, y, z, w, h, a, o = {}) => ({ s: o.b ? 'mistB' : 'mistA', box: [x - w / 2, x + w / 2, y - h / 2, y + h / 2], z, a, nf: o.nf ?? 40, drift: o.drift ?? w * .03, ph: x + y, only: o.only, in: o.in });
const WORLD = [
  { s: 'far1', box: [-2400, 2400, -500, 700], z: -2600 },
  { s: 'sky', box: [-1080, 1080, -520, 1280], z: -1000, only: 'dun' }, // flowers falling through the air of the cave paintings
  mist(-300, -260, -2000, 4200, 420, .8),
  { s: 'far2', box: [-1450, 1450, -420, 480], z: -1300 },
  mist(200, -190, -900, 2600, 330, .85, { b: 1 }),
  { s: 'mid', box: [-950, 950, -420, 430], z: -600 },
  mist(-120, -130, -420, 1500, 260, .8), mist(330, 40, -380, 760, 90, .55, { b: 1 }),
  { s: 'main', box: [-280, 340, -300, 235], z: -130 },
  { s: 'cloud', box: [-250, -100, 118, 168], z: -210, drift: 26, ph: 1, only: 'shadow dun' }, { s: 'cloud', flip: 1, box: [60, 260, 200, 267], z: -240, drift: 30, ph: 4, only: 'shadow dun' }, { s: 'cloud', box: [-50, 40, 96, 126], z: -90, drift: 16, ph: 2.4, only: 'shadow dun' },
  { s: 'seal', box: [143, 169, 93, 119], z: -60, nf: 30, link: 1 }, // the painter's seal, in the open sky beside the peak
  { s: 'bird', birds: 1, z: -70 },
  mist(-60, -20, -100, 620, 130, .95, { b: 1 }), mist(130, -70, -80, 560, 130, .9), mist(0, 4, -60, 260, 54, .85),
  { s: 'pagoda', box: [-47, -21, -10, 74], z: -26, hz: .35 },
  mist(-36, -6, -20, 120, 26, .9, { nf: 14 }),
  { s: 'pavilion', box: [-52, -26, -7, 21], z: -2, hz: .25 }, { s: 'pavilion', box: [26, 52, -7, 21], z: -2, hz: .25 },
  // what the hall's back window looks out on
  mist(0, 6, -58, 200, 90, 1, { nf: 1 }), { s: 'nearL', box: [-40, 22, -20, 21], z: -44, in: 1, hz: .5, hzc: .34 }, { s: 'nearR', flip: 1, box: [-6, 46, -18, 13], z: -34, in: 1, hzc: .18 }, mist(0, -4, -26, 90, 14, .9, { b: 1, in: 1, nf: 1 }),
  // inside the hall
  { s: 'wall', box: [-14, 14, -2.75, 13.25], z: -7, room: 1 },
  { s: 'ceil', quad: [[-14, 13, -7], [28, 0, 0], [0, 0, 15]], z: -6.9, room: 1 },
  { s: 'sidewall', quad: [[-14, -2.75, 8], [0, 0, -15], [0, 16, 0]], z: -6.9, room: 1 }, { s: 'sidewall', quad: [[14, -2.75, 8], [0, 0, -15], [0, 16, 0]], z: -6.9, room: 1 },
  { s: 'floor', quad: [[-14, -2.75, 8.5], [28, 0, 0], [0, 0, -15.5]], z: -6.8, room: 1 },
  { s: 'table', box: [5.3, 8.9, -2.8, -.5], z: -1.4, room: 1, nf: .8 },
  { s: 'littlemonk', box: [-5.2, -.7, -3.2, 1.3], flat: [-5.2, -.7, -3.5, 1.3], z: -.25, room: .5, nf: .5, bob: 1 },
  { s: 'oldmonk', box: [-1.2, 6.4, -3.4, 3.5], flat: [-1.2, 6.4, -3.5, 3.7], z: -.12, nf: .3 },
  { fan: 1, z: 0 },
  { s: 'fan', box: [-1, 1, -2.4, 1], z: 0, nf: .2 },
  { s: 'cat', box: [-2.05, -.45, -2.95, -1.83], z: .7, room: .5, nf: .5 },
  // the front of the hall and its courtyard
  { s: 'hall', box: [-31, 31, -7, 28.5], z: 8, hz: .22, nf: 2.2 }, { s: 'door', box: [-13, 13, -7, 15], z: 8, nf: 2.2, near: [70, 40] },
  { s: 'paving', quad: [[-46, -6.7, 46], [92, 0, 0], [0, 0, -38]], z: 9, nf: 1 },
  { s: 'deer', box: [-20, -8.4, -7.2, 3.4], z: 30, nf: 4, only: 'dun' },
  { s: 'censer', box: [-3.4, 3.4, -6.9, -1], z: 20, nf: 2 }, { smoke: 1, box: [-2.4, 2.4, -2.3, 9], z: 20, nf: 6 },
  { s: 'pine', box: [-43, -13, -9, 27], z: 26, hz: .2, nf: 5 }, { s: 'pine', flip: 1, box: [17, 43, -9, 22], z: 33, hz: .2, nf: 5 },
  { s: 'crag', box: [-210, 210, -300, 4], z: 46, nf: 130 }, { s: 'terrace', box: [-60, 60, -48, 6], z: 46.5, nf: 9, near: [420, 190] },
  // ink painting leaves more of the paper bare
  mist(-95, -95, 62, 330, 120, 1, { nf: 50, only: 'ink' }), mist(110, -70, 64, 300, 110, 1, { b: 1, nf: 50, only: 'ink' }), mist(0, -165, 100, 560, 130, 1, { nf: 50, only: 'ink' }),
  mist(-70, -22, 54, 110, 24, .8, { nf: 26 }), mist(66, -30, 58, 110, 26, .8, { b: 1, nf: 26 }), mist(10, -120, 70, 420, 70, .7, { nf: 50 }),
  { s: 'sideL', box: [-440, -34, -330, 85], z: 110, nf: 46 }, { s: 'sideR', box: [30, 420, -320, 50], z: 150, nf: 46 },
  mist(-150, -110, 160, 330, 70, .7, { b: 1 }), mist(150, -140, 170, 330, 70, .75), mist(0, -190, 172, 520, 80, .8, { b: 1 }),
  mist(-120, -80, 180, 260, 90, .9, { nf: 50, only: 'ink' }), mist(120, -120, 182, 300, 90, 1, { b: 1, nf: 50, only: 'ink' }),
  { s: 'water', box: [-300, 300, -270, -96], z: 190, nf: 50, water: 1 },
  { s: 'boat', box: [-26, -4, -134, -118.6], z: 214, nf: 40, sail: 1 },
  { s: 'cloud', box: [-150, -30, -84, -44], z: 200, nf: 50, drift: 20, ph: 3, only: 'shadow dun' }, { s: 'cloud', flip: 1, box: [30, 170, -112, -65], z: 196, nf: 50, drift: 22, ph: 5, only: 'shadow dun' },
  mist(40, -112, 220, 360, 34, .6), 
  { s: 'nearL', box: [-290, -26, -215, -18], z: 250, nf: 50 }, { s: 'nearR', box: [20, 235, -172, -38], z: 300, nf: 50 },
  mist(-40, -118, 330, 240, 30, .55, { b: 1 }),
  { s: 'bough', box: [-88, -8, -58, 56], z: 402, nf: 40 },
];
const FIRST = ['far1', 'far2', 'mid', 'main', 'mistA', 'mistB', 'crag', 'terrace', 'sideL', 'sideR', 'water', 'nearL', 'nearR', 'bough', 'hall', 'pagoda', 'oldmonk'];

/* ---------- WebGL ---------- */
const canvas = document.getElementById('view');
const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const VS = `#version 300 es
in vec2 q; uniform vec3 O,U,V; uniform vec4 cam; uniform vec2 sway; uniform vec4 uvr; out vec2 uv; out vec2 st;
void main(){ vec3 p=O+U*q.x+V*q.y; p.xy+=sway*p.z; st=q; uv=vec2(mix(uvr.x,uvr.z,q.x),mix(uvr.y,uvr.w,q.y));
  gl_Position=vec4(cam.xy*p.xy,0.,cam.z-p.z); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; in vec2 st; out vec4 o;
uniform sampler2D tex,weave; uniform int mode; uniform float alpha,time,light,haze,F; uniform vec3 clip,paper; uniform vec2 res; uniform float ink,bloom; uniform int kind;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){ vec2 c=gl_FragCoord.xy-res*.5; float a=alpha; float r=length(c);
  if(clip.z>0.) a*=clamp(clip.z-r+.5,0.,1.);
  if(a<=.002) discard;
  vec4 t;
  if(mode==1){ // bare silk: a little blue wash at the top, pale where the mist gathers
    vec2 p=c/F; float y=p.y; vec3 k=mix(vec3(.925,.875,.745),vec3(.835,.765,.585),smoothstep(-.02,.42,y));
    k=mix(k,vec3(.60,.70,.655),smoothstep(.30,.74,y)*.62); k=mix(k,vec3(.80,.80,.66),smoothstep(-.1,-.5,y)*.7);
    k*=1.+(n(p*7.)-.5)*.05;
    if(ink>.5){ // blank paper; a pale wash of cloud leaves the moon white (烘云托月)
      float f=n(p*4.+3.)*.55+n(p*9.)*.3+n(p*21.)*.15, m=length(p-vec2(-.135,.295));
      float w=.17*smoothstep(.30,.75,f)*smoothstep(.02,.34,y)+.15*exp(-m*m*60.)*(.45+f); w*=smoothstep(.0445,.0490,m+(f-.5)*.004);
      k=mix(paper,vec3(.105,.105,.12),w); }
    if(kind==2) k=paper*(1.+(n(p*5.)-.5)*.03);                                            // the cloth screen
    if(kind==3){ float f=n(p*3.)*.6+n(p*9.)*.4; k=paper*(.90+.20*f); k=mix(k,vec3(.63,.70,.64),smoothstep(.62,.80,n(p*2.+7.)*.7+n(p*13.)*.3)*.35); } // bare plaster, stained
    t=vec4(k,1.);
  } else if(mode==2){ // incense smoke
    float y=st.y; float k=smoothstep(0.,.35,y); float w=.5+(sin(y*17.-time*.9)*.13+sin(y*31.-time*1.4+1.)*.05+(n(vec2(y*7.-time*.35,2.))-.5)*.5)*k;
    float w2=.5+(sin(y*14.-time*.8+2.)*.15+(n(vec2(y*9.-time*.4,7.))-.5)*.5)*k;
    float s=.008+.030*y; float m=exp(-pow((st.x-w)/s,2.))+.7*exp(-pow((st.x-w2)/(s*1.5),2.));
    m*=smoothstep(0.,.05,y)*(1.-smoothstep(.2,.8,y))*.42; t=ink>.5?vec4(vec3(.16)*m*.8,m*.8):kind==2?vec4(vec3(.30,.16,.07)*m,m):vec4(vec3(.95,.93,.85)*m,m);
  } else if(mode==3){ // shading on the fan's silk, gone once you are inside
    float e=r/clip.z; float m=.34*smoothstep(.72,1.,e); m*=1.-ink*.45; t=vec4(mix(vec3(.22,.15,.07),vec3(.12),ink)*m,m);
  } else { vec2 u=uv; if(mode==4){ u.x+=sin(uv.y*60.+time*.8)*.0011; u.y+=sin(uv.x*30.+time*.5)*.0016; } t=texture(tex,u); }
  t.rgb*=light; t.rgb=mix(t.rgb,(kind==0?vec3(.90,.862,.74):paper)*t.a,haze);
  if(bloom<1.){ vec2 b=c/length(res*.5); t.rgb=mix(paper*t.a,t.rgb,smoothstep(0.,.35,bloom*1.92-r/length(res*.5)-n(b*5.)*.34-n(b*19.)*.12)); }
  float g=texture(weave,gl_FragCoord.xy/(kind==3?1024.:256.)).r; t.rgb*=kind==3?.80+.36*g:mix(.93+.14*g,.955+.07*g,ink);
  float v=r/length(res*.5); t.rgb*=1.-mix(.20,.08,ink)*smoothstep(.55,1.05,v);
  if(kind==2){ // one oil lamp behind the cloth
    float q=length((gl_FragCoord.xy-res*vec2(.5,.53))/length(res)*2.); float fl=1.+.018*sin(time*7.3)+.014*sin(time*12.9+1.)+.02*(n(vec2(time*2.1,3.))-.5);
    vec3 l=mix(vec3(1.05,1.01,.93),vec3(.93,.66,.36),smoothstep(.10,.62,q)); l=mix(l,vec3(.30,.13,.05),smoothstep(.55,1.08,q)); t.rgb*=l*fl; }
  o=t*a; }`;
// two paintings of the same world
const STYLES = {
  ink: { dir: 'art/ink/', paper: [.941, .933, .906], label: '水墨', name: '水墨 ink wash' },
  blue: { dir: 'art/', paper: [.847, .780, .612], label: '青绿', name: '青绿 blue-green' },
  shadow: { dir: 'art/shadow/', paper: [1, .925, .722], label: '皮影', name: '皮影 shadow puppets' },
  dun: { dir: 'art/dun/', paper: [.855, .733, .573], label: '敦煌', name: '敦煌 Dunhuang mural' },
};
const KIND = { blue: 0, ink: 1, shadow: 2, dun: 3 };
let prog, loc = {}, tex = {}, weaves = {}, style = 'ink', paper = STYLES.ink.paper.slice(), bloom = 0, bloomTo = 0;
function setupGL() {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  for (const n of ['O', 'U', 'V', 'cam', 'sway', 'uvr', 'tex', 'weave', 'mode', 'alpha', 'time', 'light', 'haze', 'F', 'clip', 'res', 'paper', 'ink', 'bloom', 'kind']) loc[n] = gl.getUniformLocation(prog, n);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const q = gl.getAttribLocation(prog, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  gl.uniform1i(loc.tex, 0); gl.uniform1i(loc.weave, 1);
  // the ground, tiled over the whole picture: woven silk, or paper with a few long fibres
  const N = 256, up = (d, N = 256) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
  gl.activeTexture(gl.TEXTURE1); const silk = new Uint8Array(N * N * 4), xuan = new Uint8Array(N * N * 4), v = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0; silk.fill(128 + (x % 2 ? 16 : -16) * Math.random() + (y % 2 ? 22 : -22) * Math.random() + (Math.random() - .5) * 70, i * 4, i * 4 + 4); v[i] = 150 + (Math.random() - .5) * 60; }
  for (let f = 0; f < 90; f++) { let x = Math.random() * N, y = Math.random() * N, a = Math.random() * 7; const d = Math.random() < .5 ? -34 : 40; for (let k = 0; k < 46; k++) { v[((y | 0) & 255) * N + ((x | 0) & 255)] += d; a += (Math.random() - .5) * .3; x += Math.cos(a); y += Math.sin(a); } }
  for (let i = 0; i < N * N; i++) xuan.fill(clamp(v[i], 0, 255), i * 4, i * 4 + 4);
  const cloth = new Uint8Array(N * N * 4), M = 1024, wall = new Uint8Array(M * M * 4), c = new Float32Array(M * M);
  for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0; cloth.fill(clamp(128 + (x % 4 < 2 ? 26 : -26) * Math.random() + (y % 4 < 2 ? 30 : -30) * Math.random() + (Math.random() - .5) * 40, 0, 255), i * 4, i * 4 + 4); }
  for (let i = 0; i < M * M; i++) c[i] = 150 + (Math.random() - .5) * 64;
  const crack = (x, y, a, n) => { for (let k = 0; k < n; k++) { const q = ((y | 0) & 1023) * M + ((x | 0) & 1023); c[q] -= 62 * Math.min(1, (n - k) / 60); a += (Math.random() - .5) * .55; if (Math.random() < .05) a += (Math.random() - .5) * 1.8; if (n > 90 && Math.random() < .010) crack(x, y, a + (Math.random() < .5 ? 1 : -1), n * .4 | 0); x += Math.cos(a); y += Math.sin(a); } }; // hairline cracks in the plaster
  for (let f = 0; f < 9; f++) crack(Math.random() * M, Math.random() * M, Math.random() * 7, 200 + Math.random() * 300);
  for (let i = 0; i < M * M; i++) wall.fill(clamp(c[i], 0, 255), i * 4, i * 4 + 4);
  weaves = { blue: up(silk), ink: up(xuan), shadow: up(cloth), dun: up(wall, M) }; gl.activeTexture(gl.TEXTURE0);
}
const small = Math.hypot(screen.width, screen.height) * Math.min(2, devicePixelRatio || 1) < 2400;
async function fetchSprite(name, dir) { const im = new Image(); im.src = `${dir}${name}.webp`; await im.decode(); return im; }
function upload(name, im, set) {
  let src = im;
  if (small && Math.max(im.width, im.height) > 1100) { const c = document.createElement('canvas'); c.width = im.width * .75 | 0; c.height = im.height * .75 | 0; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); src = c; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  set[name] = t;
}

/* ---------- drawing ---------- */
let W = 0, H = 0, F = 1, diag = 1, sx = 0, sy = 0, clock = 0;
function resize() { const r = Math.min(small ? 2 : 1.75, devicePixelRatio || 1); W = canvas.width = Math.round(innerWidth * r); H = canvas.height = Math.round(innerHeight * r); diag = Math.hypot(W, H); F = diag * .68; if (gl) gl.viewport(0, 0, W, H); }

function quad(name, O, U, V, o) {
  gl.uniform3fv(loc.O, O); gl.uniform3fv(loc.U, U); gl.uniform3fv(loc.V, V);
  gl.uniform1i(loc.mode, o.mode || 0); gl.uniform1f(loc.alpha, o.a); gl.uniform1f(loc.light, o.light ?? 1); gl.uniform1f(loc.haze, o.haze || 0);
  gl.uniform4fv(loc.uvr, o.uv || [0, 0, 1, 1]);
  if (name) gl.bindTexture(gl.TEXTURE_2D, tex[name]);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// u: how many halvings into this copy of the world. Below 0 it is still a flat picture on the fan.
function drawWorld(u, clip) {
  const flat = u < 0 ? 2 ** u : 1, D = u < 0 ? FAR : FAR * 2 ** -u, live = smooth(0, 1.2, u);
  const cam = [2 * F * flat / W, 2 * F * flat / H, D, 0], sway = [sx * live, sy * live];
  const set = () => { gl.uniform4fv(loc.cam, cam); gl.uniform2fv(loc.sway, sway); gl.uniform1f(loc.F, F * flat); gl.uniform3f(loc.clip, 0, 0, clip); }; set();
  const covered = F * FAN_R / D * flat > diag * .5; // the fan already fills the view
  const room = .5 + .5 * smooth(46, 13, D);
  if (!covered) { gl.uniform4f(loc.cam, 1, 1, 1, 0); gl.uniform2f(loc.sway, 0, 0); quad(null, [-1, -1, 0], [2, 0, 0], [0, 2, 0], { mode: 1, a: 1 }); set(); }
  for (const it of WORLD) {
    if (it.fan) { const r = F * FAN_R / D * flat;
      if (r > 1.2) { drawWorld(u - LOOP, Math.min(r, clip || 1e9) > diag * .5 ? 0 : r); const sh = smooth(0, -2.2, u - LOOP); if (sh > 0 && r < diag) { gl.uniform3f(loc.clip, 0, 0, r); gl.uniform4f(loc.cam, 1, 1, 1, 0); gl.uniform2f(loc.sway, 0, 0); quad(null, [-1, -1, 0], [2, 0, 0], [0, 2, 0], { mode: 3, a: sh }); } set(); }
      continue; }
    if (covered && it.z <= 0) continue;
    if (it.s && !tex[it.s]) continue;
    const d = D - it.z, nf = it.nf ?? 0; if (!it.quad && d <= nf * .22) continue; if (it.quad && D <= it.quad[0][2] - Math.abs(it.quad[2][2]) - 10) continue;
    let a = (it.a ?? 1) * (nf && !it.quad ? smooth(nf * .22, nf, d) : 1);
    if (it.only && !it.only.includes(drawn)) continue;
    if (it.drift && it.s !== 'cloud' && KIND[drawn] > 1 && it.z > 50) a *= .55; // cut and painted shapes need less mist between them
    if (it.in) a *= smooth(44, 26, D);
    if (it.near) a *= 1 - smooth(it.near[1], it.near[0], d);
    if (a < .004) continue;
    const o = { a, light: it.room && drawn !== 'shadow' ? 1 - (1 - room) * it.room : 1, haze: it.hzc || (it.hz ? it.hz * smooth(60, 480, d) : 0) };
    if (it.quad) { quad(it.s, ...it.quad, o); continue; }
    if (it.birds) { birds(it, o, d, flat); continue; }
    let [x0, x1, y0, y1] = (it.flat && KIND[drawn] > 1 && it.flat) || it.box;
    if (it.drift) { const m = Math.sin(clock * .05 + it.ph) * it.drift; x0 += m; x1 += m; }
    if (it.sail) { const m = Math.sin(clock * .045) * 16, b = Math.sin(clock * .9) * .25; x0 += m; x1 += m; y0 += b; y1 += b; }
    if (it.bob) { y1 += Math.sin(clock * 1.7) * .018; }
    const k = F * flat / d; if ((x1 - x0) * k < .4 || x1 * k < -W || x0 * k > W || y1 * k < -H || y0 * k > H) continue;
    if (it.smoke) o.mode = 2; if (it.water) o.mode = 4; if (it.flip) o.uv = [1, 0, 0, 1];
    const nod = it.bob && drawn === 'shadow' ? .05 * Math.sin(clock * 2.3) * Math.max(0, Math.sin(clock * .6)) : 0; // a puppet nods when the rod is moved
    if (it.link) { const at = [x0, x1].map(x => (x + sway[0] * it.z) * k), up = [y0, y1].map(y => (y + sway[1] * it.z) * k); sealAt = [W / 2 + (at[0] + at[1]) / 2, H / 2 - (up[0] + up[1]) / 2, a > .3 && (!clip || Math.hypot(at[1], up[1]) < clip) ? at[1] - at[0] : 0]; }
    quad(it.s, [x0 - nod * 1.2, y0, it.z], [x1 - x0, 0, 0], [nod * (y1 - y0), y1 - y0, 0], o);
  }
}
const FLOCK = { ink: [6, 7, 46, 5], blue: [6, 7, 46, 5], shadow: [5, 9, 50, 4], dun: [3, 19, 64, 2.4] }; // how many, how big, seconds to cross, wing beats
function birds(it, o, d, flat) { // egrets crossing the valley; on the cave wall, apsaras
  if (4 * F * flat / d < .5) return; const [n, s, T, beat] = FLOCK[drawn], p = (clock % T) / T, gap = s / 7;
  [[0, 0], [-9, 5], [-10, -5], [-19, 9], [-20, -8], [-30, 13]].slice(0, n).forEach(([dx, dy], i) => { const x = -190 + p * 400 + dx * gap, y = 58 + Math.sin(p * 5) * 14 + dy * .7 * gap + p * 26 + Math.sin(clock * .8 + i * 2) * s * .06, f = Math.floor(clock * beat + i * 1.3) % 4;
    quad('bird', [x, y, it.z], [s, 0, 0], [0, s, 0], { ...o, a: o.a * smooth(0, .08, p) * smooth(1, .92, p), uv: [f / 4, 0, (f + 1) / 4, 1] }); });
}

/* ---------- the telling ---------- */
const LINES = [
  { at: 7.7, zh: '从前有座山', en: 'Once there was a mountain,' },
  { at: 1.5, zh: '山上有座庙', en: 'and on the mountain there was a temple,' },
  { at: 3.8, zh: '庙里有个老和尚', en: 'and in the temple there was an old monk,' },
  { at: 5.05, zh: '老和尚对小和尚说：', en: 'and the old monk said to the little monk,' },
];
let pos = 0;                  // total halvings travelled, any real number
let push = 0, playing = !calm.matches, lang = 'both', shown = '', ready = false, last = 0;
try { lang = localStorage.getItem('oam-lang') || 'both'; } catch { }
// One telling lasts 32 s: four lines of 8 s, the length of one phrase of the music. The curve passes
// through each line's starting depth on the beat and eases between them.
const LINE = 8, START = -1.3, STEPS = [2.8, 2.3, 1.25, 2.65], EASE = STEPS.map((d, i) => { const a = STEPS[(i + 3) % 4]; return 2 * a * d / (a + d); });
function depth(t) { // seconds into the story -> halvings
  const lap = Math.floor(t / 32); t -= lap * 32; const i = Math.min(3, t / LINE | 0), x = t / LINE - i, a = START + STEPS.slice(0, i).reduce((p, c) => p + c, 0), m0 = EASE[i], m1 = EASE[(i + 1) % 4];
  return lap * LOOP + a + STEPS[i] * x * x * (3 - 2 * x) + m0 * x * (1 - x) * (1 - x) - m1 * x * x * (1 - x);
}
function clockAt(p) { const lap = Math.floor((p - START) / LOOP); let a = lap * 32, b = a + 32; for (let i = 0; i < 34; i++) { const m = (a + b) / 2; depth(m) < p ? a = m : b = m; } return (a + b) / 2; }

function caption() {
  const u = pos - Math.floor(pos / LOOP) * LOOP, i = u >= 7.7 || u < 1.5 ? 0 : u < 3.8 ? 1 : u < 5.05 ? 2 : 3, key = i + lang;
  if (key === shown) return; shown = key; const l = LINES[i];
  $('zh').replaceChildren(...[...l.zh].map((c, k) => { const s = document.createElement('span'); s.textContent = c; s.style.animationDelay = k * 130 + 'ms'; return s; }));
  const en = $('en'); en.textContent = l.en; en.style.animation = 'none'; void en.offsetWidth; en.style.animation = '';
}
function frame(t) {
  const real = Math.min(.5, (t - last) / 1000 || 0), dt = Math.min(.05, real); last = t; // the story keeps real time even when frames are dropped
  if (!calm.matches || playing) clock += dt;
  const P = STYLES[style].paper, k = Math.min(1, dt * 5); paper = paper.map((v, i) => v + (P[i] - v) * k); bloom = calm.matches ? bloomTo : clamp(bloom + (bloomTo > bloom ? dt / 2.4 : -dt / .7));
  if (ready) { if (playing) { const now = clockAt(pos), beat = music.time; let rate = 1; if (beat !== null) { const off = ((beat - now + 8) % 16 + 16) % 16 - 8; rate = clamp(1 + off * .12, .72, 1.32); } pos = depth(now + real * rate); } // drift gently until line and phrase meet
    pos += push * Math.min(1, dt * 7); push *= 1 - Math.min(1, dt * 7); }
  render(); requestAnimationFrame(frame);
}
let mx = 0, my = 0, sealAt = null;
function followSeal() { // a real link lies over the painted seal and moves with it
  const e = $('seal'), r = innerWidth / W, show = !!sealAt && bloom > .9 && sealAt[2] * r > 14; e.style.visibility = show ? 'visible' : 'hidden'; if (!show) return;
  const s = Math.max(44, sealAt[2] * r); e.style.width = e.style.height = s + 'px'; e.style.transform = `translate(${sealAt[0] * r - s / 2}px,${sealAt[1] * r - s / 2}px)`;
}
function render() {
  const a = calm.matches ? 0 : 1; sx += ((mx * .035 + Math.sin(clock * .23) * .012 * a) - sx) * .04; sy += ((my * .018 + Math.sin(clock * .17 + 1) * .005 * a) - sy) * .04;
  sealAt = null; gl.uniform2f(loc.res, W, H); gl.uniform1f(loc.time, clock); gl.uniform3fv(loc.paper, paper); gl.uniform1f(loc.ink, drawn === 'ink' ? 1 : 0); gl.uniform1i(loc.kind, KIND[drawn]); gl.uniform1f(loc.bloom, bloom); drawWorld(pos - Math.floor(pos / LOOP) * LOOP, 0); followSeal(); caption();
}

/* ---------- switching painting ---------- */
const namesFor = st => [...new Set(WORLD.filter(w => w.s && (!w.only || w.only.includes(st))).map(w => w.s))];
let drawn = 'ink', turn = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
// the style, language and sound buttons show what is on now; a tap moves to the next choice
const nextStyle = n => ({ ink: 'blue', blue: 'shadow', shadow: 'dun', dun: 'ink' })[n];
function showStyle(now) { $('style').textContent = STYLES[now].label; $('style').setAttribute('aria-label', `画风 Style: ${STYLES[now].name}. 下一个 Next: ${STYLES[nextStyle(now)].name}`); }
async function setStyle(name) {
  const mine = ++turn, first = !ready; style = name; const S = STYLES[name]; document.body.dataset.style = name;
  showStyle(name); try { localStorage.setItem('oam-style', name); } catch { }
  bloomTo = 0; const order = [...FIRST, ...namesFor(name).filter(n => !FIRST.includes(n))]; let done = 0, ims;
  const all = Promise.all(order.map(n => fetchSprite(n, S.dir).then(im => { if (first) $('bar').style.transform = `scaleX(${++done / order.length})`; return im; })));
  try { [ims] = await Promise.all([all, first ? 0 : wait(calm.matches ? 0 : 720)]); } catch (e) { if (first) throw e; if (mine === turn) { style = drawn; document.body.dataset.style = drawn; showStyle(drawn); bloomTo = 1; } return; }
  if (mine !== turn) return; // another switch overtook this one
  for (const t of Object.values(tex)) gl.deleteTexture(t); // the screen is bare now: let go of the old painting before taking up the new one
  tex = {}; order.forEach((n, i) => upload(n, ims[i], tex)); drawn = name;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, weaves[name]); gl.activeTexture(gl.TEXTURE0);
  if (first) paper = S.paper.slice(); bloomTo = 1;
}

/* ---------- music ---------- */
const sounds = new Promise(done => { const here = () => setTimeout(() => done(Guqin.compute()), 60); // worked out ahead of time, off the main thread if possible
  try { const w = new Worker('guqin.js'); w.onmessage = e => { done(e.data); w.terminate(); }; w.onerror = here; } catch { here(); } });
const music = Guqin.player(sounds);
function setMusic(on) {
  on ? music.start(() => Math.round(clockAt(pos) / LINE + .05) % 4 + (clockAt(pos) < 0 ? 4 : 0)) : music.stop();
  $('sound').classList.toggle('playing', on); $('sound').setAttribute('aria-label', on ? '琴声：开 Music on' : '琴声：关 Music off');
}
// Sound is on unless it was turned off last time. Browsers hold it back until the first tap, click or key,
// so try at once and otherwise wait for one. The button shows what can really be heard.
let soundOff = false; try { soundOff = localStorage.getItem('oam-sound') === 'off'; } catch { }
function wakeMusic() {
  if (soundOff) return; let probe; const evs = ['pointerup', 'keydown'];
  const begin = () => { evs.forEach(n => removeEventListener(n, touch, true)); probe?.close().catch(() => { }); probe = null; if (!soundOff && !music.on) setMusic(true); };
  const touch = e => { if (e.target.closest?.('#sound,#seal') || navigator.userActivation?.isActive === false) return; begin(); }; // the speaker answers for itself
  evs.forEach(n => addEventListener(n, touch, true));
  try { probe = new (window.AudioContext || window.webkitAudioContext)(); if (probe.state === 'running') begin(); else probe.onstatechange = () => { if (probe?.state === 'running') begin(); }; } catch { }
}
document.addEventListener('visibilitychange', () => music.hush(document.hidden));

/* ---------- controls ---------- */
const go = d => { push = clamp(push + d, -3, 3); document.body.classList.add('moved'); };
function setPlay(p) { playing = p; const b = $('play'); b.classList.toggle('paused', !p); b.setAttribute('aria-label', p ? '暂停 Pause' : '继续 Play'); }
const LANGS = { both: ['中英', '中英双语 both languages'], zh: ['中', '中文 Chinese only'], en: ['EN', '英文 English only'] }, NEXT = { both: 'zh', zh: 'en', en: 'both' };
function setLang(l) { lang = LANGS[l] ? l : 'both'; document.body.dataset.lang = lang; $('lang').textContent = LANGS[lang][0]; $('lang').setAttribute('aria-label', `语言 Language: ${LANGS[lang][1]}. 下一个 Next: ${LANGS[NEXT[lang]][1]}`); shown = ''; try { localStorage.setItem('oam-lang', lang); } catch { } }
$('play').onclick = () => setPlay(!playing);
$('sound').onclick = () => { setMusic(!music.on); soundOff = !music.on; try { localStorage.setItem('oam-sound', soundOff ? 'off' : 'on'); } catch { } };
$('style').onclick = () => setStyle(nextStyle(style));
$('lang').onclick = () => setLang(NEXT[lang]);
addEventListener('wheel', e => { e.preventDefault(); const k = e.deltaMode === 1 ? 18 : 1; go(e.ctrlKey ? -e.deltaY * .012 : e.deltaY * k * .0016); }, { passive: false });
addEventListener('keydown', e => { if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlay(!playing); } else if (['ArrowUp', 'ArrowRight', '+', '='].includes(e.key)) go(.5); else if (['ArrowDown', 'ArrowLeft', '-'].includes(e.key)) go(-.5); });
const pts = new Map(); let span = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); span = 0; });
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; }
  const p = pts.get(e.pointerId); if (!p) return; const dy = p[1] - e.clientY; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 1) go(dy / innerHeight * 3.2); else { const [a, b] = [...pts.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) go(Math.log2(s / span) * 1.3); span = s; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { pts.delete(e.pointerId); span = 0; });
addEventListener('resize', resize);

/* ---------- start ---------- */
(async () => {
  setLang(lang); setPlay(playing); resize();
  if (!gl) { document.body.classList.add('nogl'); return; }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload());
  setupGL();
  const q = new URLSearchParams(location.search); let st = q.get('style'); try { st ||= localStorage.getItem('oam-style'); } catch { }
  await setStyle(STYLES[st] ? st : 'ink'); document.body.classList.add('ready'); ready = true;
  // for checking stills: ?at=5.3 opens paused at that depth
  const at = q.get('at'); if (at !== null) { pos = +at; setPlay(false); clock = 12; bloom = 1; } else wakeMusic();
  requestAnimationFrame(frame);
})();
