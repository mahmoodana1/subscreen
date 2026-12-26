/* The mythic ambients; Nimbus is here and the others are in myth2.js. In these the time is not text over a picture: the digits are
   part of the world, so its light, metal or creatures act on them. This file draws the whole scene, digits included,
   on one WebGL2 canvas; index.html keeps an empty box where the clock goes and tells us each frame where it is.

   The digits are a signed distance field (how far each point is from the edge of a stroke), made from the theme's font.
   There are two, the minute that was and the minute that is, and a digit changes by sliding from one to the other.
   A theme is { font, colon, init(kit), frame(kit, f) }; everything it needs from the page comes in f. */
window.Myth = (canvas) => {
'use strict';
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: false, powerPreference: 'low-power' });
if (!gl) return null;
const HALF = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const TAU = Math.PI * 2;

/* ---------- small GL kit ---------- */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec2 uRes;uniform float uT,uDim,uK;uniform vec4 uBox;uniform vec2 uSpan;uniform vec4 uMorph;uniform vec4 uTap;uniform vec4 uPanel,uCalm;uniform float uTurn,uPk,uShut;uniform sampler2D uA,uB;
#define TAU 6.2831853
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
/* how far the digit at x is through changing, 0..1 */
float turning(float x){vec3 w=smoothstep(vec3(-1.,0.,1.)*uBox.w-.03,vec3(-1.,0.,1.)*uBox.w+.03,vec3(x));return mix(mix(mix(uMorph.x,uMorph.y,w.x),uMorph.z,w.y),uMorph.w,w.z);}
/* a value each digit has, passed softly from one to the next: for halos, which spill over their neighbours */
float across(vec4 v,float x){vec3 w=smoothstep(vec3(-1.,0.,1.)*uBox.w-.22,vec3(-1.,0.,1.)*uBox.w+.22,vec3(x));return mix(mix(mix(v.x,v.y,w.x),v.z,w.y),v.w,w.z);}
/* distance to the digits at pixel p, in digit heights: negative inside a stroke */
float digitsAt(vec2 p,float m){
  vec2 q=(p-uBox.xy)/uBox.z,uv=vec2(q.x,-q.y)/uSpan+.5;
  float e=length(max(abs(q)-uSpan*.49,0.));
  float a=texture(uA,uv).r,b=texture(uB,uv).r;
  if(uShut>.5)return (m<.5?a+.16*smoothstep(0.,.5,m):b+.16*smoothstep(1.,.5,m))+e;    /* the strokes narrow to a sliver, then open as the next digit */
  return mix(a,b,m)+e;
}
float digits(vec2 p){return digitsAt(p,turning((p.x-uBox.x)/uBox.z));}
float digitsHalo(vec2 p){return digitsAt(p,across(uMorph,(p.x-uBox.x)/uBox.z));}
/* 1 where the side panel's words are, soft at its edges, so a scene can keep calm behind them */
float panel(vec2 p){vec2 d=abs(p-uPanel.xy)-uPanel.zw;return uPk*(1.-smoothstep(-.02*uRes.y,.13*uRes.y,max(d.x,d.y)));}
/* and where an alert's words are: the scene bows its head there */
float hush(vec2 p){vec2 d=(p-uCalm.xy)/max(uCalm.zw*vec2(1.25,1.5),1.);return 1.-(uCalm.z>0.?.93*exp(-pow(dot(d,d),1.6)):0.);}
float dither(vec2 p){return (hash(p+fract(uT)*61.)-.5)/255.;}
`;
const QUAD = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
function shader(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('myth shader', gl.getShaderInfoLog(s)); return null; }
  return s;
}
function program(vs, fs, attribs) {
  const v = shader(gl.VERTEX_SHADER, vs), f = shader(gl.FRAGMENT_SHADER, HEAD + fs); if (!v || !f) return null;
  const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f);
  (attribs || ['a']).forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('myth link', gl.getProgramInfoLog(p)); return null; }
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, a.name); }
  return { p, u, was: {} };
}
const quadVAO = gl.createVertexArray(), quadBuf = gl.createBuffer();
gl.bindVertexArray(quadVAO); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
function tex(w, h, o = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrap || gl.CLAMP_TO_EDGE);
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, o.half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, o.half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  return t;
}
// a picture to draw into, sized as a share of the canvas
function target(scale) {
  const T = { t: null, f: gl.createFramebuffer(), w: 0, h: 0, fit() {
    const w = Math.max(2, Math.round(canvas.width * scale)), h = Math.max(2, Math.round(canvas.height * scale));
    if (w === T.w && h === T.h) return;
    if (T.t) gl.deleteTexture(T.t);
    T.w = w; T.h = h; T.t = tex(w, h, { half: !!HALF });
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0);
  } };
  return T;
}
const kit = {
  gl, program, tex, target, QUAD, HEAD, clamp, mix, smooth, TAU, canvas, half: !!HALF,
  quad: fs => program(QUAD, fs),
  into(T) { if (T) T.fit(); gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.f : null); gl.viewport(0, 0, T ? T.w : canvas.width, T ? T.h : canvas.height); kit.res = T ? [T.w, T.h] : [canvas.width, canvas.height]; },
  // set a program up with everything the shared header declares, then the theme's own values
  use(P, vals = {}) {
    if (!P) return false;
    const u = P.u, f = kit.f, k = kit.res[1] / canvas.height; gl.useProgram(P.p);
    if (P.seen !== f || P.rw !== kit.res[0] || P.rh !== kit.res[1]) {   // the same for every draw of a frame
    P.seen = f; P.rw = kit.res[0]; P.rh = kit.res[1];
    gl.uniform2f(u.uRes, kit.res[0], kit.res[1]); gl.uniform1f(u.uT, f.t); gl.uniform1f(u.uDim, f.dim); gl.uniform1f(u.uK, f.alpha); gl.uniform1f(u.uTurn, f.turn); gl.uniform1f(u.uPk, f.pk); gl.uniform1f(u.uShut, cur?.shutter || 0);
    gl.uniform4f(u.uBox, f.box[0] * k, f.box[1] * k, f.box[2] * k, clock.pitch); gl.uniform2f(u.uSpan, SPANX, SPANY); gl.uniform4fv(u.uMorph, f.morph);
    gl.uniform4f(u.uPanel, f.panel[0] * k, f.panel[1] * k, f.panel[2] * k, f.panel[3] * k);
    gl.uniform4f(u.uCalm, f.calm[0] * k, f.calm[1] * k, f.calm[2] * k, f.calm[3] * k);
    gl.uniform4f(u.uTap, f.tap[0] * k, f.tap[1] * k, f.tap[2], f.tap[3]);
    }
    let n = 0;
    const bind = (loc, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, n++); };
    if (u.uA) bind(u.uA, clock.a); if (u.uB) bind(u.uB, clock.b);
    for (const key in vals) {
      const loc = u[key], v = vals[key]; if (!loc) continue;
      if (v instanceof WebGLTexture) bind(loc, v);
      else if (typeof v === 'number') { if (P.was[key] !== v) { P.was[key] = v; gl.uniform1f(loc, v); } }      // a program remembers what it was told: say only what is new
      else if (!v.n && v.length < 5) { const o = P.was[key]; let same = !!o; for (let i = 0; same && i < v.length; i++) same = o[i] === v[i]; if (!same) { P.was[key] = Array.from(v); gl['uniform' + v.length + 'fv'](loc, v); } }
      else if (v.n) gl['uniform' + v.n + 'fv'](loc, v.v);
      else gl['uniform' + v.length + 'fv'](loc, v);
    }
    return true;
  },
  fill() { gl.bindVertexArray(quadVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); },
  fillIn(x, y, w, h) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x), Math.max(0, Math.floor(y)), Math.ceil(w), Math.ceil(h)); kit.fill(); gl.disable(gl.SCISSOR_TEST); },   // only a box of the screen
  // a kept picture, put back as it is
  show(T, P = kit.shower ||= program(QUAD, 'out vec4 o;uniform sampler2D uP;void main(){o=vec4(texelFetch(uP,ivec2(gl_FragCoord.xy),0).rgb,1.);}')) { kit.use(P, { uP: T.t }); kit.fill(); },
  // the last thing over a scene: it only shows behind another page or an alert, and the rest of the time there is nothing to draw
  veil(P, vals) { if (kit.f.dim > .02 || kit.f.calm[2] > 0) { kit.use(P, vals); kit.fill(); } },
  blend(m) { if (!m) { gl.disable(gl.BLEND); return; } gl.enable(gl.BLEND); if (m === 'add') gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
  // geometry whose buffers may be rewritten each frame: attrs is [[name, size], ...], interleaved
  mesh(attrs, data, dynamic) {
    const stride = attrs.reduce((s, a) => s + a[1], 0) * 4;
    const make = d => { const vao = gl.createVertexArray(), b = gl.createBuffer(); let off = 0; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      attrs.forEach(([, n], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; }); gl.bindVertexArray(null); return { vao, b }; };
    // a rewritten mesh goes round a ring of buffers: writing to one the last draw is still reading stalls, and now and then loses the draw
    const ring = [make(data)]; let at = 0;
    const M = { n: data ? data.length * 4 / stride : 0, names: attrs.map(a => a[0]),
      set(d, count) { at = (at + 1) % 64; const r = ring[at] || (ring[at] = make(null)); gl.bindBuffer(gl.ARRAY_BUFFER, r.b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); M.n = count ?? d.length * 4 / stride; },
      draw(mode, from = 0, count = M.n) { gl.bindVertexArray(ring[at].vao); gl.drawArrays(mode ?? gl.TRIANGLES, from, count); gl.bindVertexArray(null); } };
    return M;
  },
};

/* ---------- the digits ---------- */
const TW = 1024, TH = 384, DH = 226;               // the field's size, and how tall a digit is in it
const SPANX = TW / DH, SPANY = TH / DH, INF = 1e20;
const clock = { a: null, b: null, pitch: .8, shown: null, turnAt: -99, job: null, changed: [0, 0, 0, 0], lay: null };
kit.span = () => clock.width;   // how wide the whole time is, in digit heights
const pen = document.createElement('canvas'); pen.width = TW; pen.height = TH;
const penx = pen.getContext('2d', { willReadFrequently: true });
// where each digit sits: every digit gets the same room, so nothing shifts when the minute turns
function layout(theme) {
  penx.font = theme.font.replace('$', DH * 1.4);
  let top = 0, wide = 0;
  for (const c of '0123456789') { const m = penx.measureText(c); top = Math.max(top, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); wide = Math.max(wide, m.actualBoundingBoxLeft + m.actualBoundingBoxRight); }
  const size = DH * 1.4 * DH / top, k = size / (DH * 1.4), pitch = wide * k + DH * (theme.gap ?? .07), colon = DH * (theme.colonGap ?? .3);
  clock.lay = { size, xs: [-1.5, -.5, .5, 1.5].map((s, i) => TW / 2 + s * pitch + (i < 2 ? -1 : 1) * colon / 2), wide: wide * k };
  clock.pitch = (pitch + colon / 2) / DH;   // the seam between an hour's (or minute's) two digits, for the shader
  clock.width = (4 * pitch + colon) / DH; kit.xs = clock.lay.xs.map(x => (x - TW / 2) / DH);   // the middle of each digit, in digit heights
}
function ink(theme, s) {
  const L = clock.lay; penx.clearRect(0, 0, TW, TH); penx.fillStyle = '#fff'; penx.font = theme.font.replace('$', L.size); penx.textBaseline = 'alphabetic';
  [...s].forEach((c, i) => {
    if (theme.glyph) return theme.glyph(penx, +c, i, L.xs[i], TH / 2, DH);
    const m = penx.measureText(c), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    penx.fillText(c, L.xs[i] - w / 2 + m.actualBoundingBoxLeft, TH / 2 + h / 2 - m.actualBoundingBoxDescent);
  });
  theme.colon?.(penx, TW / 2, TH / 2, DH);
  return penx.getImageData(0, 0, TW, TH).data;
}
// the exact distance transform (Felzenszwalb), as a generator so it can be spread over many frames
function* field(px) {
  const n = TW * TH, out = new Float32Array(n), inn = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = px[i * 4 + 3] / 255; out[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.max(0, .5 - a) ** 2; inn[i] = a >= 1 ? INF : a <= 0 ? 0 : Math.max(0, a - .5) ** 2; }
  yield;
  const f = new Float64Array(TW), z = new Float64Array(TW + 1), v = new Int32Array(TW);
  const line = (g, o, st, len) => {
    for (let q = 0; q < len; q++) f[q] = g[o + q * st];
    v[0] = 0; z[0] = -INF; z[1] = INF; let k = 0;
    for (let q = 1, s = 0; q < len; q++) {
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, k2 = 0; q < len; q++) { while (z[k2 + 1] < q) k2++; const r = v[k2]; g[o + q * st] = f[r] + (q - r) * (q - r); }
  };
  for (const g of [out, inn]) {
    for (let x = 0; x < TW; x++) { line(g, x, TW, TH); if (x % 64 === 63) yield; }
    for (let y = 0; y < TH; y++) { line(g, y * TW, 1, TW); if (y % 24 === 23) yield; }
  }
  for (let i = 0; i < n; i++) out[i] = (Math.sqrt(out[i]) - Math.sqrt(inn[i])) / DH;
  yield;
  for (let k = 0; k < 2; k++) {   // two light passes of smoothing: the edges of small letters blown this large must not show steps
    for (let i = 1; i < n - 1; i++) inn[i] = (out[i - 1] + 2 * out[i] + out[i + 1]) / 4;
    yield;
    for (let i = TW; i < n - TW; i++) out[i] = (inn[i - TW] + 2 * inn[i] + inn[i + TW]) / 4;
    yield;
  }
  return out;
}
function upload(t, d) {
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, TW, TH, 0, gl.RED, gl.FLOAT, d);
}
const finish = g => { let r; while (!(r = g.next()).done); return r.value; };
function setTime(theme, s, t, instant) {
  if (s === clock.shown) return;
  const old = clock.shown; clock.shown = s;
  const J = clock.job && clock.job.s === s ? clock.job : null, d = J ? J.done || finish(J.g) : finish(field(ink(theme, s)));
  clock.job = null;
  if (!clock.a) { clock.a = tex(); clock.b = tex(); }
  [clock.a, clock.b] = [clock.b, clock.a];
  upload(clock.b, d); if (old === null || instant) upload(clock.a, d);
  clock.changed = [...s].map((c, i) => !old || instant ? 0 : +(c !== old[i]));
  clock.turnAt = old === null || instant ? -99 : t; clock.old = old || s;
  theme.digits?.(kit, d, s, old, clock);
}
// the next minute's field is made ahead of time, a little per frame, so the turn never stutters
function prepare(theme, s) {
  if (s === clock.shown) return;
  if (!clock.job || clock.job.s !== s) clock.job = { s, g: field(ink(theme, s)), done: null };
  const J = clock.job; if (J.done) return;
  const r = J.g.next(); if (r.done) J.done = r.value;
}

/* ---------- running a theme ---------- */
const THEMES = window.Myth.themes = window.Myth.themes || {};
let cur = null, ready = false, dead = false, giveUp = null, token = 0, scale = 1.5, slow = 0, dropped = 0, raised = -1e9, patience = 90000, lastDraw = 0, T = 0, T0 = 0, wait = 0, cap = 1.5, least = .75;   // a theme that is light to draw may ask for a sharper picture (th.sharp)
// these run all day on a phone that has no fan: a slow scene is as good at 30 even frames, and only the turn of the minute and a touch get 60
const lively = () => T - clock.turnAt < 6 || T - tap[2] < 2.5, pace = dim => dim > .97 ? 200 : lively() ? 1000 / 60 : 1000 / 30;
const tap = [0, 0, -99, 0];
let calm = [0, 0, 0, 0];
let pan = null, pk = 0;   // the side panel, eased: it grows with its rows and fades with the idle layout
function resize() {
  const s = Math.min(devicePixelRatio || 1, scale), w = Math.max(2, Math.round(innerWidth * s)), h = Math.max(2, Math.round(innerHeight * s));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
addEventListener('resize', resize);
canvas.addEventListener('webglcontextlost', () => { console.warn('myth context lost'); dead = true; cur = null; ready = false; canvas.style.opacity = 0; giveUp?.(); });
return {
  names: () => Object.keys(THEMES), kit,
  ratio: () => clock.width,
  use(name, fail) {
    const my = ++token; cur = null; ready = false; canvas.style.opacity = 0;
    const th = THEMES[name]; if (!th) return;
    if (dead) return fail?.();
    giveUp = fail;
    const go = () => {
      if (my !== token) return;
      cap = th.sharp || 1.5; least = th.sharp ? 1 : .75; scale = cap; slow = 14; dropped = 0; raised = -1e9; patience = 90000; T0 = T; resize(); clock.shown = null; clock.job = null; layout(th);
      const start = () => { if (my !== token) return; cur = th; calm = [0, 0, 0, 0]; th.enter?.(kit); wait = 2; }, sorry = e => { console.warn('myth', e); th.making = null; if (my === token) fail?.(); };
      if (th.made) return start();
      try { th.making = th.making || th.init(kit); } catch (e) { return sorry(e); }
      if (th.making?.then) th.making.then(() => { th.made = true; start(); }, sorry); else { th.made = true; start(); }
    };
    (document.fonts ? document.fonts.load(th.font.replace('$', 100), '0123456789') : Promise.resolve()).then(go, go);
  },
  tap(x, y) { const s = canvas.height / innerHeight; tap[0] = x * s; tap[1] = canvas.height - y * s; tap[2] = T; tap[3] = 1; cur?.tap?.(kit, tap); },
  holds(x, y) { return !!cur?.holds?.(x / innerHeight, 1 - y / innerHeight); },   // something here that likes to be touched
  get on() { return ready; },
  pace,   // how long until the next frame is due, in ms
  // o: { dim, time 'HHMM', next 'HHMM', box: DOMRect of the clock, alpha, panel: DOMRect|null, day }
  frame(dt, o) {
    T += dt; if (!cur) return;
    const now = performance.now();
    const due = pace(o.dim); if (now - lastDraw < due - 5) return;
    const gap = now - lastDraw; lastDraw = now;
    if (o.dim < .5 && gap < 200) {
      slow += (Math.min(gap * 16.7 / due, 50) - slow) * .03;   // as if at 60 a second
      if (slow > 24 && scale > least && T - T0 > 3) { scale -= .25; slow = 14; if (now - raised < 30000) patience *= 2; dropped = now; resize(); }
      else if (scale < cap && slow < 18.5 && now - dropped > patience) { scale += .25; slow = 14; raised = dropped = now; resize(); }   // cooled down: try the sharper picture again, less often each time it fails
    }   // a hot phone: fewer pixels rather than dropped frames
    setTime(cur, o.time, T); prepare(cur, o.next);
    const s = canvas.height / innerHeight, b = o.box, W = clock.width, since = T - clock.turnAt;
    const h = b.width / W, morph = [0, 1, 2, 3].map(i => clock.changed[i] ? smooth(0, 1, (since - (3 - i) * (cur.stagger ?? .22)) / (cur.morphTime || 1.6)) : 1);
    const p = o.panel, q = p && [(p.left + p.width / 2) * s, canvas.height - (p.top + p.height / 2) * s, p.width / 2 * s, p.height / 2 * s], ease = Math.min(1, gap / 1000 * 5);
    if (q) pan = pan && pk > .05 ? pan.map((v, i) => i === 0 ? q[0] : v + (q[i] - v) * ease) : q;
    const cr = o.calm; if (cr) { const w = calm[2] > 0 ? ease * .6 : 1, c = [(cr.left + cr.width / 2) * s, canvas.height - (cr.top + cr.height / 2) * s, Math.max(cr.width / 2, innerWidth * .3) * s, cr.height / 2 * s]; calm = calm[2] > 0 ? calm.map((v, i) => v + (c[i] - v) * w) : [c[0], c[1], c[2], 1]; }
    else if (calm[2] > 0) { calm[3] *= 1 - ease; if (calm[3] < 4) calm = [0, 0, 0, 0]; }
    pk += ((q ? 1 : 0) - pk) * Math.min(1, gap / 1000 * 4);
    kit.f = { t: T, dt: Math.min(gap / 1000, .1), dim: o.dim, alpha: o.alpha, box: [(b.left + b.width / 2) * s, canvas.height - (b.top + b.height / 2) * s, Math.max(1, h * s)], morph, turn: since, tap,
      panel: pan || [-9999, -9999, 1, 1], pk, calm: calm.map(v => v), day: o.day, W: canvas.width, H: canvas.height, S: s };
    cur.frame(kit, kit.f);
    if (!ready && --wait <= 0) { ready = true; canvas.style.opacity = 1; }
  },
};
};
Myth.themes = {};

/* ================= Nimbus: cloud =================
   A hill gets up and swims. It winds through a sea of clouds like a ribbon, with the moon caught in its antlers, and somebody in a red
   cloak rides on its back, smoking a long pipe. The time is what they smoke: each figure is a cloud, and at the turn of
   the minute the old one frays and blows off and the next is puffed into its place. Touch the sky for a puff of your own.

   Everything is painted once, at the start, with one dry brush and one pen, into masks rather than colours: red, green and
   blue say which of a picture's paints goes where. So the same drawing can be mixed again for dawn, noon, dusk and night. */
Myth.themes.nimbus = (() => {
  const VS = `#version 300 es
precision highp float;in vec2 a;in vec3 b;out vec2 v;uniform vec2 uRes;uniform vec4 uAt;uniform vec3 uTurnBy,uSp[44],uLimb;uniform float uKind;
/* how the spine lies now, against how it was drawn: moved by xy, turned by z */
vec3 spine(float s){float f=clamp(s,0.,1.)*43.;int i=int(min(floor(f),42.));float t=f-float(i);vec3 p=uSp[max(i-1,0)],q=uSp[i],r=uSp[i+1],w=uSp[min(i+2,43)];return .5*(2.*q+(r-p)*t+(2.*p-5.*q+4.*r-w)*t*t+(3.*q-p-3.*r+w)*t*t*t);}
void main(){v=a;vec2 q;
  if(uKind>1.5){float d=1.-a.y,h=d/8.,k=0.;vec2 c=vec2(0.);for(int i=0;i<8;i++){k=(float(i)+.5)*h;k=uLimb.x+uLimb.y*k+uLimb.z*k*k;c+=h*vec2(sin(k),-cos(k));}k=uLimb.x+uLimb.y*d+uLimb.z*d*d;q=uAt.xy+vec2(.5*uAt.z,uAt.w)+c*uAt.w+(a.x-.5)*uAt.z*vec2(cos(k),sin(k));}      /* a leg bends all along its length */
  else if(uKind>.5){vec3 m=spine(b.x);float c=cos(m.z),s=sin(m.z);vec2 e=vec2(a.x*2400.,(1.-a.y)*1100.)+m.xy+vec2((c-1.)*b.y-s*b.z,s*b.y+(c-1.)*b.z);q=uAt.xy+vec2(e.x/2400.,1.-e.y/1100.)*uAt.zw;}
  else{q=(a-uTurnBy.xy)*uAt.zw;float c=cos(uTurnBy.z),s=sin(uTurnBy.z);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+uTurnBy.xy*uAt.zw+uAt.xy;}
  gl_Position=vec4(q/uRes*2.-1.,0.,1.);}`;
  const FS = `
in vec2 v;out vec4 o;uniform sampler2D uP;uniform vec4 uAt,uCut,uHaze,uEye;uniform vec3 c0,c1,c2,c3,c4;uniform float uBend,uGone,uSway;uniform vec2 uLook;uniform vec4 uFeel;uniform float uOnly,uNod,uFoot;                                             /* uFeel: how the ride tugs at what stands on the back, the rider's breath, the ember, the swing of the charms */
void main(){
  vec2 q=v;float beat=floor(uT*5.);
  float ember=0.;
  if(uBend!=0.){vec2 u=vec2(q.x*2400.,(1.-q.y)*1100.);if((u.x<1700.||u.x>2160.||u.y>620.)&&textureLod(uP,vec2(q.x,1.-q.y),6.).a<.002){o=vec4(0.);return;}   /* a coarse look first: most of the sheet is bare, and nothing bends that far */
                                                         /* in the drawing's own units, y down */
    float in_=smoothstep(1800.,1880.,u.x)*smoothstep(2090.,2060.,u.x)*smoothstep(566.,540.,u.y)*smoothstep(370.,384.,u.y);
    float nd=uNod*smoothstep(552.,512.,u.y)*smoothstep(1774.,1790.,u.x)*smoothstep(2110.,2090.,u.x)*smoothstep(340.,360.,u.y);vec2 u0=u,pv=u-vec2(1968.,540.);u=vec2(1968.,540.)+vec2(cos(nd)*pv.x+sin(nd)*pv.y,cos(nd)*pv.y-sin(nd)*pv.x);if(nd!=0.&&u0.x<1868.&&u.y>518.)u=u0.y<516.?vec2(1760.,400.):u0;   /* head, hand and pipe go together, from the hips */
    u.y+=in_*(556.-u.y)*(.13*uFeel.y);u.x+=in_*(556.-u.y)*(-.05*uFeel.y+.012*uFeel.x);                          /* the chest fills, the shoulders go back; the seat stays where it is */
    float tail=smoothstep(2000.,2062.,u.x)*smoothstep(1.,.0,abs(u.y-416.)/46.);u.y+=tail*(7.*sin(uT*1.7-u.x*.05)+10.*uFeel.x);
    float up=smoothstep(604.,480.,u.y)*smoothstep(700.,720.,u.x)*smoothstep(960.,940.,u.x);u.x+=up*up*(4.*sin(uT*.8)+9.*uFeel.x);       /* the tree: its root does not move */
    float th=max(smoothstep(324.,336.,u.x)*smoothstep(424.,416.,u.x)*smoothstep(130.,240.,u.y),smoothstep(62.,48.,u.x)*smoothstep(140.,250.,u.y))*step(u.y,262.);u.x+=th*uFeel.w*13.;
    ember=uFeel.z*smoothstep(26.,8.,length((u-vec2(1810.,458.))*vec2(1.,1.9)));
    q=vec2(u.x/2400.,1.-u.y/1100.);if(uOnly>0.&&(u.x>430.||u.y>300.||(u.x<212.&&u.y<214.+(212.-u.x)*.16)))discard;}
  vec2 px=q*uAt.zw/uRes.y;
  q+=vec2(sin(px.y*97.+beat*7.1+2.*sin(px.x*61.+beat)),sin(px.x*89.+beat*3.7+2.*sin(px.y*71.+beat)))*.0010*uRes.y/uAt.zw;                          /* redrawn five times a second, as a hand would */
  if(uSway!=0.)q.x+=uSway*(noise(vec2(px.y*9.,uT*.25))-.5);
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 t=textureGrad(uP,vec2(uCut.x+q.x*uCut.z,uCut.y+(1.-q.y)*uCut.w),dFdx(v)*uCut.zw,dFdy(v)*uCut.zw);if(t.a<.004)discard;
  vec3 m=t.rgb/t.a,c=c0;c=mix(c,c1,smoothstep(.2,.8,m.r));c=mix(c,c2,smoothstep(.2,.8,m.g));c=mix(c,c4,smoothstep(.2,.8,min(m.r,m.g)));c=mix(c,c3,smoothstep(.15,.85,m.b));
  if(uEye.w>0.){vec2 e=(q-uEye.xy)*uAt.zw/uAt.w/uEye.z;float d=length((e-uLook)*vec2(1.,1./max(uEye.w,.08)));if(uEye.w>.5)c=mix(c,c2,smoothstep(.40,.30,d));else{float l=length(e*vec2(.95,1.));c=mix(c,c2,smoothstep(1.02,.94,l));c=mix(c,c3,smoothstep(.13,.07,abs(e.y+.22-.28*e.x*e.x))*smoothstep(1.,.9,abs(e.x)));}}
  float a=t.a;if(uFoot>0.){float x=(q.x-.43)/.33,e=.985-.13*x*x*x*x-(1.-q.y)+.006*(noise(q*22.)-.5);a*=smoothstep(-.004,.004,e);c=mix(c,c3,smoothstep(.030,.022,e));c=mix(c,c3,smoothstep(.022,.012,min(abs(x+.42),abs(x-.12)))*step(e,.095));}      /* a round foot with three toes */
  if(uGone>0.)a*=smoothstep(uGone*1.25-.12,uGone*1.25+.02,noise(q*9.+uAt.xy*.01)*.7+noise(q*31.)*.3);
  if(ember>=.01)c=mix(c,vec3(1.,.55,.16),step(.45,ember+.3*(noise(px*90.+uT*2.)-.5)));
  o=vec4(mix(c,uHaze.rgb,uHaze.a)*a,a);}`;
  const SKY = `
out vec4 o;uniform vec3 s0,s1,s2,sF;uniform float uGo,uStar;
void main(){
  vec2 p=gl_FragCoord.xy/uRes.y;float asp=uRes.x/uRes.y;
  /* three flat washes; where they meet, the brush ran dry */
  float br=noise(vec2(p.x*2.6,p.y*46.))*.5+noise(vec2(p.x*24.,p.y*150.))*.22+noise(vec2(p.x*90.,p.y*170.))*.10+noise(p*5.)*.6;
  vec3 c=mix(s1,s0,smoothstep(.508,.520,p.y-.10*(p.x/asp-.5)+.22*(br-.7)));c=mix(s2,c,smoothstep(.294,.306,p.y+.18*(br-.7)));
  /* bare patches: the darker ground shows where the paint was scraped */
  vec2 w=vec2(p.x+uGo*.12,p.y);float f=noise(w*vec2(4.2,7.5)+3.)*.62+noise(w*vec2(17.,36.))*.27+noise(w*vec2(60.,130.))*.11;
  c=mix(c,sF,.75*smoothstep(.735,.75,f)*smoothstep(.45,.6,p.y));
  vec2 id=floor(w*26.),h=hash2(id);if(uStar>.02&&hash(id+7.)>.955){vec2 d=fract(w*26.)-.2-.6*h;c=mix(c,mix(c,vec3(1.,1.,.88),.8*uStar),smoothstep(.075,.05,length(d*vec2(1.,1.3))));}
  o=vec4(c,1.);}`;
  const FIG = `
out vec4 o;uniform vec3 cL,cS,cI;
#ifdef WRITE
uniform vec4 uPath[112];uniform vec4 uXs;
#endif
/* how far along the pen's way this point lies */
#ifdef WRITE
float along(vec2 q){int j=q.x<.5*(uXs.x+uXs.y)?0:q.x<.5*(uXs.y+uXs.z)?1:q.x<.5*(uXs.z+uXs.w)?2:3;float best=9.,at=0.;for(int i=0;i<27;i++){vec4 a=uPath[j*28+i],b=uPath[j*28+i+1];if(b.w<.5)continue;vec2 e=b.xy-a.xy,w=q-a.xy;float h=clamp(dot(w,e)/max(dot(e,e),1e-6),0.,1.),d=length(w-e*h);if(d<best){best=d;at=mix(a.z,b.z,h);}}return at;}
#endif
float tooth(vec2 q){return (noise(q*5.)-.5)*.014+(noise(q*24.)-.5)*.008+(noise(q*95.)-.5)*.006*smoothstep(.35,.7,noise(q*6.+8.));}
void main(){
  vec2 p=gl_FragCoord.xy,q=(p-uBox.xy)/uBox.z;if(abs(q.x)>uSpan.x*.5||abs(q.y)>.95)discard;
  float m=abs(q.x)<.16?1.:turning(q.x),al=0.;vec3 c=cL;if(m>=1.&&texture(uB,vec2(q.x,-q.y)/uSpan+.5).r>.036){o=vec4(0.);return;}                /* a figure at rest: the sky round it needs no work */
  for(int k=0;k<2;k++){
    if(k==0&&m>=1.)continue;
    /* the smoke climbs through the figure: above the front the old one still stands, below it the new one is being drawn, thin first */
    float front=mix(-.72,.98,smoothstep(.02,.50,m))+.05*sin(q.x*9.+uT)+.07*(noise(q*4.+uT*.3)-.5),s=k==0?smoothstep(.20,-.04,q.y-front):m>=1.?0.:
#ifdef WRITE
    smoothstep(-.10,.015,along(q)-clamp((m-.30)/.66,0.,1.)*1.12+.012*(noise(q*30.)-.5));
#else
    smoothstep(-.42,.02,q.y-front);
#endif
if(s>=1.)continue;
    /* going: it drifts off to the left and up, tearing. coming: it gathers out of scraps */
    vec2 u=q+(k==0?vec2(.16,-.12)*s*s+vec2(noise(q*3.+uT*.2)-.5,noise(q*3.+9.)-.5)*.22*s:vec2(noise(q*3.+5.+uT*.2)-.5,noise(q*3.)-.5)*.10*s*s);
    vec2 uv=vec2(u.x,-u.y)/uSpan+.5;float ia=(k==0?texture(uA,uv).r:texture(uB,uv).r);if(ia>.035)continue;       /* most of the sky ends here */
    float n=noise(u*5.5+float(k)*9.)*.88+noise(u*15.)*.12;
    float gone=k==0?s*(.03+.13*n):s*(.095+.02*n),d=ia+gone+tooth(u)*(1.+3.*s);
    float a=smoothstep(.0032,-.0032,d);if(a<=0.)continue;
    /* two tones, as in the clouds: the foot stands in the shade, and the brush that put it there was nearly dry */
    float hair=noise(vec2(u.x*58.+u.y*9.,u.y*3.4+7.)),lump=noise(u*vec2(4.6,3.2)+2.),sh=smoothstep(.0,.03,-u.y-.09+(hair-.5)*.22+(noise(vec2(u.x*140.,u.y*6.))-.5)*.12+(lump-.5)*.52);
    /* the cut line runs down the lit side only, and swells as a pen does */
    vec2 un=uv+vec2(-.026,-.010)/uSpan;float il=(k==0?texture(uA,un).r:texture(uB,un).r),wd=.0012+.0052*noise(u*3.7+3.);
    float in_=smoothstep(.0035,-.0005,abs(ia+.036+.006*(noise(u*6.)-.5))-wd)*smoothstep(.006,.016,il-ia)*step(.30,noise(u*vec2(3.,2.6)+21.))*(1.-s);
    vec3 cc=mix(cL,cS,sh);cc=mix(cc,cI,in_);c=mix(c,cc,a);al=max(al,a);
  }
  al*=uK;o=vec4(c*al,al);}`;
  /* the smoke itself: one long breath from the bowl to the figure, thin at the pipe, wide and torn at its end */
  const BREATH = `
out vec4 o;uniform vec3 cL,cS;uniform vec4 uWay;uniform vec3 uGoing;
vec2 way(float s){vec2 a=uWay.xy,b=uWay.zw,c=a+vec2(-.035,.19),e=b+vec2(.13,-.03);float i=1.-s;vec2 q=a*i*i*i+c*3.*i*i*s+e*3.*i*s*s+b*s*s*s;q.y+=.014*sin(s*9.-uT*1.5+uGoing.z)*s;q.x+=.012*sin(s*7.-uT*1.1)*s;return q;}
void main(){vec2 p=gl_FragCoord.xy/uRes.y,lo=min(uWay.xy,uWay.zw)-.2,hi=max(uWay.xy,uWay.zw)+.24;if(any(lessThan(p,lo))||any(greaterThan(p,hi)))discard;
  float best=9.,at=0.,side=0.;vec2 a=way(0.);for(int i=1;i<=14;i++){vec2 b=way(float(i)/14.),e=b-a,w=p-a;float h=clamp(dot(w,e)/dot(e,e),0.,1.);vec2 n=w-e*h;float d=length(n);if(d<best){best=d;at=(float(i)-1.+h)/14.;side=sign(e.x*w.y-e.y*w.x);}a=b;}
  float wd=mix(.0055,.034,pow(at,1.1))*mix(.25,1.,smoothstep(0.,.30,uGoing.x-at))*mix(.22,1.,smoothstep(1.,.70,at)),n=noise(vec2(at*9.-uT*.55+uGoing.z,side*best*26.+3.))*.62+noise(vec2(at*31.-uT*1.1,side*best*70.))*.38;
  float live=smoothstep(uGoing.x,uGoing.x-.10,at)*smoothstep(uGoing.y-.02,uGoing.y+.25,at);
  float d=best/wd+(1.15-live)*1.3+(n-.5)*(.45+1.7*at)-.18,a_=smoothstep(.62,.54,d);if(a_<=0.)discard;
  vec3 c=mix(cS,cL,smoothstep(-.1,.16,-side*best/wd*.6+(n-.5)*.9));a_*=uK;o=vec4(c*a_,a_);}`;
  const VEIL = `
out vec4 o;uniform vec3 cV,cW;void main(){float a=.955*smoothstep(0.,1.,uDim),b=.93*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy)+.30*(noise(gl_FragCoord.xy/uRes.y*vec2(5.,42.))-.5)*step(1.,uCalm.z));o=vec4(cV*a+cW*b*(1.-a),a+b*(1.-a));}`;
  const FLAT = `
out vec4 o;uniform vec3 cV;uniform vec4 uAt;void main(){vec2 p=gl_FragCoord.xy;if(p.x<uAt.x||p.x>uAt.x+uAt.z||p.y<uAt.y||p.y>uAt.y+uAt.w)discard;o=vec4(cV,1.);}`;

  /* ---------- brush and pen ---------- */
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ra = (a, b) => a + (b - a) * R();
  const BASE = '#000', LIT = '#f00', PALE = '#0f0', INK = '#00f';
  // a smooth line through points
  function curve(P, closed, step = 14) {
    const n = P.length, out = [], at = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < step; k++) {
      const t = k / step, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
    if (!closed) out.push(P[n - 1].slice()); return out;
  }
  const trace = (x, L, closed) => { x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (closed) x.closePath(); };
  // a stroke of a wide flat brush: many hairs, each with its own amount of paint
  function drag(x, P, w, col, dry = .3) {
    const L = curve(P, false, 8), n = L.length, hairs = Math.max(6, Math.round(w / 2.1)); x.strokeStyle = col; x.lineCap = 'round';
    for (let h = 0; h < hairs; h++) {
      const o = (h / (hairs - 1) - .5) * w, edge = Math.abs(o) / w * 2, a = Math.floor(R() * n * .10 * (1 + edge * 2)), e = n - Math.floor(R() * R() * n * (dry + .3 * edge));
      x.lineWidth = ra(1.5, 4.2); x.beginPath(); let up = true;
      for (let i = a; i < e; i++) {
        const p = L[i], q = L[Math.min(n - 1, i + 1)], r = L[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1;
        const X = p[0] - dy / l * o + ra(-.7, .7), Y = p[1] + dx / l * o + ra(-.7, .7);
        if (R() < dry * .22 * (.3 + i / n)) { up = true; continue; }
        up ? x.moveTo(X, Y) : x.lineTo(X, Y); up = false;
      }
      x.stroke();
    }
  }
  // a pen line that swells and thins, and is lifted now and then
  function pen(x, P, w = 3.4, o = {}) {
    const L = o.raw ? P : curve(P, o.closed, 10); x.fillStyle = o.col || INK; const f = ra(.02, .05), ph = R() * 9;
    for (let i = 0; i < L.length - (o.closed ? 0 : 1); i++) {
      const a = L[i], b = L[(i + 1) % L.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(l / 1.2), t0 = i / L.length;
      for (let j = 0; j < k; j++) {
        const t = j / k, u = t0 + t / L.length, taper = o.closed ? 1 : Math.min(1, u * 9 + .25, (1 - u) * 9 + .2);
        const r = w * .5 * taper * (.72 + .42 * Math.sin((i + t) * f * 9 + ph) + .16 * Math.sin((i + t) * 1.7 + ph));
        x.beginPath(); x.arc(a[0] + (b[0] - a[0]) * t + ra(-.25, .25), a[1] + (b[1] - a[1]) * t + ra(-.25, .25), Math.max(.55, r), 0, TAU); x.fill();
      }
    }
  }
  // a contour: hair-thin and broken where the light falls, pooled where the shape turns under
  function contour(x, L, thin = 2.6, fat = 10, open = () => 1) {
    x.fillStyle = INK; const n = L.length;
    for (let i = 0; i < n; i++) {
      const a = L[i], b = L[(i + 1) % n], q = L[(i + 6) % n], s = L[(i + n - 6) % n], dx = q[0] - s[0], dy = q[1] - s[1], l = Math.hypot(dx, dy) || 1, under = Math.max(0, -dx / l * .85 - dy / l * .30), v = noise1(i * .11);
      if (under < .05 && v < .20 || under > .6 && noise1(i * .045 + 31) < .24) continue; const w = thin * (.6 + .8 * v) + fat * under * (.12 + 1.25 * noise1(i * .05 + 9)), k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4);
      for (let j = 0; j < k; j++) { const t = j / k; const X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t, o = open(X, Y); if (o <= 0) continue; x.beginPath(); x.arc(X + ra(-.3, .3), Y + ra(-.3, .3), w / 2 * o, 0, TAU); x.fill(); }
    }
  }
  // short shading strokes from an edge inwards
  function hatch(x, P, from, to, len, ang, gap = 7, w = 2.4, col = INK) {
    const L = curve(P, false, 40); let acc = 0;
    for (let i = 1; i < L.length; i++) {
      const t = i / L.length; acc += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (t < from || t > to || acc < gap * ra(.6, 1.4)) continue; acc = 0;
      const s = len * ra(.45, 1.15) * Math.min(1, (t - from) * 8 + .3, (to - t) * 8 + .3), a = ang + ra(-.13, .13), p = L[i];
      pen(x, [[p[0], p[1]], [p[0] + Math.cos(a) * s * .5 + 1.5, p[1] + Math.sin(a) * s * .5], [p[0] + Math.cos(a) * s, p[1] + Math.sin(a) * s]], w, { col });
    }
  }
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const TAU = Math.PI * 2;

  // the same hand paints the scenes in myth2.js
  Myth.hand = { seed: n => { seed = n; }, R, ra, curve, trace, drag, pen, hatch, sheet, figures: () => N };

  /* ---------- clouds ---------- */
  // heads of cloud on one heap; 'sea' ones are filled down to the bottom, free ones have a flat, ragged foot
  function cloud(x, ox, oy, W, H, sea) {
    x.save(); x.beginPath(); x.rect(ox + 1, oy + 1, W - 2, H - 2); x.clip(); x.translate(ox, oy);
    const n = sea ? 6 : 4 + Math.floor(R() * 3), top = ra(.30, .62), foot = H * (sea ? 1.05 : .80), lobes = [];
    for (let i = 0; i < n; i++) { const u = (i + .5) / n + ra(-.05, .05), h = (1 - Math.pow(Math.abs(u - top) * 1.55, 1.25)) * (sea ? .62 : .58) * ra(.8, 1.1), r = W * ra(.085, .135) * (.65 + h * .75); lobes.push([W * (.12 + .76 * u), Math.max(r + 8, foot - H * Math.max(sea ? .10 : .02, h) + (sea ? 0 : r * .35)), r]); }
    const solid = c => { x.fillStyle = c; for (const [a, b, r] of lobes) { x.beginPath(); x.arc(a, b, r * .93, 0, TAU); x.fill(); if (sea) x.fillRect(a - r * .9, b, r * 1.8, foot - b); } x.beginPath(); x.moveTo(lobes[0][0], foot); for (const [a, b] of lobes) x.lineTo(a, b); x.lineTo(lobes[n - 1][0], foot); x.fill(); };
    if (!sea) { x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, foot); for (let X = W; X >= 0; X -= 5) x.lineTo(X, foot + ra(-3, 4) + 5 * Math.sin(X * .05)); x.closePath(); x.save(); x.clip(); }
    solid(BASE); if (sea) { x.fillRect(0, H * .80, W, H); }
    for (const [a, b, r] of lobes) for (let k = 0; k < 5; k++) { const s = ra(-2.9, -.6), e = s + ra(.6, 1.1), q = r * ra(.86, .98); drag(x, [0, .5, 1].map(t => [a + Math.cos(s + (e - s) * t) * q, b + Math.sin(s + (e - s) * t) * q]), r * .22, BASE, .7); }
    if (!sea) x.restore();
    if (!sea) for (let k = 0; k < 12; k++) { const X = ra(.10, .66) * W, l = ra(.16, .32) * W, y = foot - ra(2, 16); drag(x, [[X, y], [X + l * .5, y + ra(-2, 2)], [X + l, y + ra(-2, 2)]], ra(9, 20), BASE, 1); }
    // the light: laid along the upper left of every head, then broken back into the shade
    [...lobes].sort((p, q) => p[1] - q[1]).forEach(([a, b, r]) => {
      x.fillStyle = BASE; x.beginPath(); x.arc(a + r * .10, b + r * .14, r * .80, 0, TAU); x.fill();
      for (let k = 0; k < 4; k++) { const q = r * (.90 - k * .15), s = -3.0 + k * .16 + ra(-.1, .1), e = -.95 - k * .30 + ra(-.2, .2); drag(x, [0, .33, .66, 1].map(t => [a + Math.cos(s + (e - s) * t) * q, b + Math.sin(s + (e - s) * t) * q]), r * .20, LIT, .22 + k * .22); }
      for (let k = 0; k < 3; k++) { const q = r * ra(.25, .7), s = ra(-2.6, -1.6), X = a + Math.cos(s) * q, Y = b + Math.sin(s) * q; drag(x, [[X, Y], [X + r * .16, Y + r * .10], [X + r * .24, Y + r * .30]], r * .18, LIT, .9); }
    });
    x.restore();
  }
  function puff(x, ox, oy, s) {
    x.save(); x.translate(ox + s / 2, oy + s / 2); const r = s * .27, L = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + ra(-.3, .3); L.push([Math.cos(a) * r * .55, Math.sin(a) * r * .42, r * ra(.5, .74)]); }
    x.fillStyle = BASE; for (const [a, b, q] of L) { x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); }
    const [lc, l] = sheet(s, s), all = (d, k) => { for (const [a, b, q] of L) { l.beginPath(); l.arc(s / 2 + a + d * .7, s / 2 + b + d, q * k, 0, TAU); l.fill(); } };
    l.fillStyle = LIT; all(0, 1.05); l.globalCompositeOperation = 'destination-out'; l.fillStyle = '#000'; all(r * .34, 1); for (const [a, b, q] of L) for (let k = 0; k < 3; k++) { const e = ra(-3, -1.2); drag(l, [0, .5, 1].map(t => [s / 2 + a + r * .24 + Math.cos(e + .6 * t) * q, s / 2 + b + r * .34 + Math.sin(e + .6 * t) * q]), q * .22, '#000', .8); }
    x.globalCompositeOperation = 'source-atop'; x.drawImage(lc, -s / 2, -s / 2); x.globalCompositeOperation = 'source-over';
    x.restore();
  }
  // a great heap: two or three big heads, small ones on their shoulders, and between them long low stretches with almost
  // nothing on them. one side is lit, all the rest is a single flat shade
  function mass(x, ox, oy, W, H, big) {
    x.save(); x.beginPath(); x.rect(ox, oy, W, H); x.clip(); x.translate(ox, oy); const lobes = [];
    for (const [u, v, r] of big) { lobes.push([u * W, v * H, r * W, 1]); const n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const a = ra(-3.3, .15), q = r * W * ra(.78, 1); lobes.push([u * W + Math.cos(a) * q, v * H + Math.sin(a) * q * .9, r * W * ra(.12, .56), 0]); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lobes.push([u * W + s * r * W * (.95 + i * .30 + ra(-.1, .1)), v * H + r * W * (.35 + i * .45 + ra(-.1, .1)), r * W * ra(.26, .52), 0]); }
    const floor = X => H * .74 + 9 * Math.sin(X * .013 + ox) + 6 * Math.sin(X * .037) + H * .17 * (1 - Math.pow(Math.sin(Math.min(1, Math.min(X, W - X) / (W * .16)) * Math.PI / 2), .8));
    x.fillStyle = BASE; x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 6) x.lineTo(X, floor(X)); x.lineTo(W, H); x.fill();
    for (let X = -10; X < W + 20; X += ra(16, 52)) { const q = ra(9, 34); x.beginPath(); x.arc(X, floor(X) + q * .3, q, 0, TAU); x.fill(); }
    for (const [a, b, r, m] of lobes) { x.beginPath(); x.arc(a, b, r * .96, 0, TAU); x.fill(); if (m) { x.beginPath(); x.moveTo(a - r * .95, b); x.quadraticCurveTo(a - r * 1.1, b + r * .8, a - r * 1.7, H); x.lineTo(a + r * 1.9, H); x.quadraticCurveTo(a + r * 1.15, b + r * .7, a + r * .95, b); x.fill(); for (let k = 0; k < 9; k++) { const s = ra(-2.9, -.1), q = r * ra(.93, 1.03); drag(x, [0, .5, 1].map(t => [a + Math.cos(s + .42 * t) * q, b + Math.sin(s + .42 * t) * q]), r * ra(.10, .22), BASE, 1.2); } } }
    for (const [a, b, r] of lobes) for (let k = 0; k < 4; k++) { const s = ra(-3.1, -.3), e = s + ra(.4, .9), q = r * ra(.9, 1.0); drag(x, [0, .5, 1].map(t => [a + Math.cos(s + (e - s) * t) * q, b + Math.sin(s + (e - s) * t) * q]), Math.min(20, r * .22), BASE, .8); }
    // the light is one piece: the whole heap in light, and then the same heap again in shade, set down a little lower
    // and further from the moon, with a dry brush. what is left showing is the side that is lit
    const [lc, l] = sheet(W, H), all = (g, dx, dy, k) => { for (const [a, b, r] of lobes) { g.beginPath(); g.arc(a + dx, b + dy, r * k, 0, TAU); g.fill(); } };
    const reach = ra(.044, .082) * W, dx = reach * ra(.45, .9), dy = reach * ra(.75, 1.05);
    l.fillStyle = LIT; all(l, 0, 0, 1.06); l.globalCompositeOperation = 'destination-out'; l.fillStyle = '#000'; all(l, dx, dy, .97);
    for (const [a, b, r, m] of lobes) for (let k = 0; k < (m ? 9 : 4); k++) { const s = ra(-3.3, -.7), e = s + ra(.5, 1.2), q = r * ra(.93, 1.07); drag(l, [0, .5, 1].map(t => [a + dx + Math.cos(s + (e - s) * t) * q, b + dy + Math.sin(s + (e - s) * t) * q]), Math.min(26, r * ra(.12, .30)), '#000', .9); }
    l.globalCompositeOperation = 'source-over'; 
    l.globalCompositeOperation = 'destination-out';
    // nothing low down is lit, and a few heads in front catch a patch of their own
    l.fillStyle = '#000'; const end = X => H * (.71 + .05 * Math.sin(X * .011 + ox) + .035 * Math.sin(X * .031 + oy)); l.beginPath(); l.moveTo(0, H); for (let X = 0; X <= W; X += 6) l.lineTo(X, end(X) + 14); l.lineTo(W, H); l.fill(); for (let X = -20; X < W; X += ra(14, 34)) { const y = end(X) + 16; drag(l, [[X, y + 14], [X + ra(4, 14), y - ra(8, 26)], [X + ra(16, 40), y - ra(20, 74)]], ra(12, 30), '#000', .8); } l.globalCompositeOperation = 'source-over';
    lobes.filter(p => p[3] && p[2] > W * .065).slice(1).filter(() => R() < .10).forEach(([a, b, r]) => {
      const [pc, g] = sheet(W, H), s0 = ra(-2.9, -2.5), q0 = r * .86; g.fillStyle = LIT; g.beginPath(); g.arc(a, b, q0, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(a + r * .30, b + r * .34, r * .98, 0, TAU); g.fill();
      for (let k = 0; k < 6; k++) { const s = s0 + k * .28, q = r * ra(.95, 1.04); drag(g, [0, .5, 1].map(t => [a + r * .30 + Math.cos(s + .5 * t) * q, b + r * .34 + Math.sin(s + .5 * t) * q]), r * ra(.10, .26), '#000', 1); }
      l.drawImage(pc, 0, 0); });
    x.globalCompositeOperation = 'source-atop'; x.drawImage(lc, 0, 0); x.globalCompositeOperation = 'source-over';
    x.restore();
  }
  // a torn scrap of smoke
  function wisp(x, ox, oy) {
    x.save(); x.translate(ox + 128, oy + 128); for (let i = 0; i < 5; i++) { const y = ra(-26, 26), l = ra(50, 92), b = ra(-22, 22); drag(x, [[-l + b, y + ra(-8, 8)], [-l * .3 + b, y - 14], [l * .3 + b, y + 8], [l + b, y - ra(4, 22)]], ra(12, 30), i > 2 ? LIT : BASE, .8); } x.restore();
  }
  // a small cloud that has taken up grazing: head down, head up
  function sheep(x, ox, oy, up) {
    x.save(); x.translate(ox + 140, oy + 128); x.scale(3.1, 3.1); for (const [a, l] of [[-12, 0], [-6, 3], [9, 0], [15, 3]]) pen(x, [[a, 4], [a + .8, 16], [a - .6, 29 - l], [a - 2.4, 29.5 - l]], 4);
    const wool = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, d = i & 1 ? 1 : 1.2; wool.push([Math.cos(a) * 20 * d + 1, Math.sin(a) * 12.5 * d - 2]); }
    trace(x, curve(wool, true, 6), true); x.fillStyle = PALE; x.fill(); hatch(x, wool.slice(0, 7), .05, .95, 5, -1.7, 2.6, 1); pen(x, wool, 1.9, { closed: true });
    const [a, b, t] = up ? [-24, -9, .35] : [-24, 11, -.75]; x.translate(a, b); x.rotate(t); const face = [[7, -3], [0, -5], [-8, -3.6], [-12, 0], [-9, 3.6], [0, 5], [7, 4]]; trace(x, curve(face, true, 8), true); x.fillStyle = LIT; x.fill(); pen(x, face, 1.8, { closed: true }); x.fillStyle = INK; x.beginPath(); x.ellipse(6, -5, 5.5, 2.1, .7, 0, TAU); x.fill(); x.beginPath(); x.arc(-3.4, -1.2, 1.25, 0, TAU); x.fill(); x.restore();
  }
  function* heavens() {
    const [c, x] = sheet(2048, 2048); seed = 4242;
    for (let i = 0; i < 4; i++) { cloud(x, i * 512, 0, 512, 256, false); wisp(x, i * 256, 256); yield; } sheep(x, 1024, 256, 0); sheep(x, 1280, 256, 1); puff(x, 1536, 256, 256); puff(x, 1792, 256, 256);
    mass(x, 0, 1024, 1024, 512, [[.33, .30, .085], [.27, .46, .090], [.38, .54, .100], [.20, .66, .075], [.50, .70, .055]]); yield;
    mass(x, 1024, 1024, 1024, 512, [[.30, .70, .05], [.40, .64, .062], [.51, .60, .078], [.64, .59, .085], [.76, .63, .07], [.86, .70, .05]]); yield;
    mass(x, 0, 1536, 1024, 512, [[.43, .50, .092], [.33, .57, .070], [.53, .56, .078], [.63, .64, .060], [.24, .67, .052], [.73, .71, .045]]); yield;
    mass(x, 1024, 1536, 1024, 512, [[.24, .68, .075], [.35, .72, .05], [.80, .62, .10], [.68, .70, .065], [.92, .73, .05]]);
    return c;
  }
  // a tall bank of cloud seen from its side: its near edge is all heads, the rest is one flat paint to write on
  function* bank() {
    const [c, x] = sheet(768, 1024); seed = 77; const L = [];
    for (let i = 0; i < 9; i++) { const y = -10 + i * 128 + ra(-20, 20); L.push([205 + 46 * Math.sin(i * 1.9) + ra(-22, 22) - i * 5, y, ra(74, 128)]); }
    x.fillStyle = BASE; x.beginPath(); x.moveTo(768, 0); L.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(768, 1100); x.fill(); x.fillRect(250, 0, 600, 1024);
    for (const [a, b, r] of L) { x.beginPath(); x.arc(a, b, r * .94, 0, TAU); x.fill(); for (let k = 0; k < 7; k++) { const s = ra(-4, -1.2), e = s + ra(.5, 1), q = r * ra(.88, 1); drag(x, [0, .5, 1].map(t => [a + Math.cos(s + (e - s) * t) * q, b + Math.sin(s + (e - s) * t) * q]), r * .2, BASE, .7); } }
    yield; for (const [a, b, r] of [...L].reverse()) { x.fillStyle = BASE; x.beginPath(); x.arc(a + r * .12, b + r * .12, r * .82, 0, TAU); x.fill(); for (let k = 0; k < 4; k++) { const q = r * (.92 - k * .15), s = -3.7 + k * .2 + ra(-.1, .1), e = -1.35 - k * .35 + ra(-.2, .2); drag(x, [0, .33, .66, 1].map(t => [a + Math.cos(s + (e - s) * t) * q, b + Math.sin(s + (e - s) * t) * q]), r * .19, LIT, .25 + k * .22); } yield; }
    return c;
  }

  /* ---------- the hill that walks, 2400 x 1000 ---------- */
  const BW = 2400, BH = 1100, HIDE = [[60, 382], [84, 318], [122, 268], [168, 232], [216, 220], [264, 244], [318, 340], [384, 478], [486, 592], [640, 640], [900, 624], [1200, 640], [1500, 592], [1780, 548], [2000, 560], [2170, 632], [2238, 690], [2318, 716], [2374, 786], [2312, 780], [2276, 838], [2160, 896], [1960, 884], [1660, 822], [1330, 868], [1010, 866], [740, 834], [560, 846], [424, 766], [334, 640], [276, 520], [236, 410], [204, 364], [168, 392], [118, 424], [76, 420]];
  const ridge = X => { let y = 600; for (let i = 7; i < 16; i++) { const a = HIDE[i], b = HIDE[i + 1]; if (X >= a[0] && X <= b[0]) { y = a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]); break; } } return y; };
  function* hill() {
    const k = .8, [c, x] = sheet(BW * k, BH * k); x.scale(k, k); seed = 99;
    // antlers first, behind the head
    const horns = [], horn = (P, w) => horns.push([P, w]), grow = () => { for (const [col, g] of [[INK, 6], [PALE, 0]]) for (const [P, w] of horns) { const L = curve(P, false, 60); x.fillStyle = col; L.forEach((p, i) => { x.beginPath(); x.arc(p[0], p[1], Math.max(1.2, w * (1 - i / L.length * .82) / 2 + g / 2 * (1 - i / L.length * .5)), 0, TAU); x.fill(); }); } };
    horn([[232, 236], [312, 196], [338, 120], [300, 40]], 21); horn([[322, 176], [366, 150], [380, 104]], 12); horn([[336, 112], [366, 76], [366, 44]], 9); horn([[330, 170], [292, 150], [272, 112]], 11);
    horn([[186, 236], [104, 204], [70, 128], [102, 42]], 23); horn([[92, 186], [44, 164], [26, 118]], 13); horn([[72, 120], [40, 84], [44, 50]], 9); horn([[86, 174], [124, 160], [142, 124]], 10); horn([[240, 226], [262, 196], [254, 164]], 10);
    grow();
    // charms on threads
    for (const [X, Y, l] of [[380, 106, 74], [28, 120, 92], [350, 166, 40]]) { pen(x, [[X, Y], [X + 2, Y + l / 2], [X, Y + l + 2]], 3, { col: PALE }); x.fillStyle = INK; x.beginPath(); x.ellipse(X, Y + l + 13, 10, 15, 0, 0, TAU); x.fill(); x.fillStyle = LIT; x.beginPath(); x.ellipse(X, Y + l + 13, 6.4, 11, 0, 0, TAU); x.fill(); }
    yield;
    const body = curve(HIDE, true, 14); x.save(); trace(x, body, true); x.fillStyle = BASE; x.fill(); x.clip();
    // where the hill turns away from the light, and under the hang of the moss, a darker violet
    const DUSK = '#000060', leggy = X => X > 560 && X < 830 || X > 1620 && X < 1880;
    for (let X = 840; X < 2200; X += ra(10, 17)) { if (leggy(X)) continue; const e = X < 1620 ? Math.sin((X - 830) / 790 * Math.PI) : .9, y = 880, l = 60 + (62 + 26 * Math.sin(X * .013)) * Math.sqrt(Math.max(0, e)); drag(x, [[X, y], [X + 6, y - l * .55], [X + 16, y - l * ra(.86, 1.08)]], ra(20, 38), DUSK, .35); }
    for (let X = 500; X < 2220; X += ra(9, 16)) { const y = ridge(X) + 70, l = 42 + 60 * noise1(X * .0085 + 3) + 34 * Math.sin(X * .009); drag(x, [[X, y], [X + 5, y + l * .5], [X + 9, y + l * ra(.8, 1.1)]], ra(16, 30), DUSK, .5); }
    // moss: poured over the back, its lower edge dragged down with a dry brush
    const low = X => 66 + 34 * Math.sin(X * .009) + 15 * Math.sin(X * .023 + 2) + 26 * Math.max(0, Math.sin(X * .0052 + 1));
    x.fillStyle = LIT; x.beginPath(); x.moveTo(470, 540); for (let X = 470; X <= 2280; X += 8) x.lineTo(X, ridge(X) + low(X) + ra(-7, 7)); x.lineTo(2300, 480); x.closePath(); x.fill();
    for (let X = 480; X < 2260; X += ra(9, 22)) { const y = ridge(X) + low(X) - 26, l = ra(24, 74) * (.30 + 2.1 * Math.pow(noise1(X * .0085 + 3), 2)); drag(x, [[X, y], [X + ra(-5, 9), y + l * .5], [X + ra(-4, 16), y + l]], ra(12, 32), LIT, .85); }
    for (let X = 1660; X < 1850; X += ra(8, 15)) { const y = ridge(X) + 50, l = ra(.6, 1.1) * (120 - (X - 1660) * .42); drag(x, [[X, y], [X + 4, y + l * .5], [X + ra(4, 18), y + l]], ra(14, 26), LIT, .8); }
    yield;
    // it runs up the nape in a mane
    for (let i = 0; i < 46; i++) { const t = i / 45, P = [[258, 246], [312, 340], [380, 480], [486, 596]], s = Math.min(2.999, t * 3), j = Math.floor(s), f = s - j, X = P[j][0] + (P[j + 1][0] - P[j][0]) * f, Y = P[j][1] + (P[j + 1][1] - P[j][1]) * f; drag(x, [[X + 10, Y - 8], [X - 12 - 16 * t, Y + 16], [X - 22 - 30 * t, Y + 46 + 30 * t]], 24 + 14 * t, LIT, .7); }
    yield;
    // the face is a long pale mask
    const mask = [[56, 384], [82, 316], [120, 268], [166, 236], [204, 236], [214, 270], [196, 318], [166, 360], [118, 424], [70, 424]]; trace(x, curve(mask, true, 10), true); x.fillStyle = PALE; x.fill(); pen(x, mask, 3.6, { closed: true });
    drag(x, [[196, 262], [186, 316], [150, 366], [116, 408]], 17, BASE, .8);
    x.fillStyle = INK; trace(x, curve([[132, 306], [146, 284], [170, 280], [182, 298], [172, 322], [146, 328]], true, 8), true); x.fill();
    pen(x, [[126, 298], [146, 272], [176, 268], [192, 286]], 3); pen(x, [[74, 398], [98, 392], [126, 378], [146, 356]], 3.2); pen(x, [[74, 366], [82, 358], [86, 364]], 5); pen(x, [[106, 290], [100, 318], [88, 342]], 2.2); pen(x, [[116, 296], [112, 316]], 1.9);
    yield;
    // shade under the throat and belly, with the pen
    hatch(x, [[236, 410], [276, 520], [334, 640], [424, 764], [560, 852]], .02, .98, 62, -.38, 9, 2.8); hatch(x, [[276, 520], [334, 640], [424, 764], [560, 852]], .1, .95, 34, .34, 11, 2.2);
    hatch(x, [[2276, 752], [2170, 632], [2060, 575]], .02, .7, 60, 2.5, 10, 2.8);
    yield;
    // shoulder and haunch, and one pool of ink under the belly
    // the belly turns under: long strokes that follow it, thickest in the middle
    for (const P of [[[806, 860], [836, 800], [846, 776], [868, 806], [930, 836], [1010, 850], [1000, 880]], [[1858, 880], [1886, 846], [1898, 822], [1920, 838], [1970, 856], [2060, 878], [2050, 910]], [[980, 880], [1100, 853], [1300, 846], [1470, 846], [1560, 842], [1400, 880]], [[196, 372], [232, 392], [262, 452], [288, 520], [252, 470], [226, 410]]]) { x.fillStyle = INK; trace(x, curve(P, true, 10), true); x.fill(); const E = curve(P.slice(1, 6), false, 20); for (let k = 2; k < E.length - 8; k += 5) drag(x, [E[k], E[k + 3], [E[k + 6][0] + 4, E[k + 6][1] - 5]], ra(9, 18), INK, 1.1); }
    for (let i = 0; i < 26; i++) { const X = 900 + i * 34 + ra(-10, 10), d = Math.sin(i / 25 * Math.PI), y = 838 + 26 * Math.sin((X - 760) / 1100 * Math.PI), l = (16 + 34 * d) * ra(.5, 1.1); pen(x, [[X, y + 6], [X + 10, y - l * .5], [X + 26, y - l]], 2.2 + 2.6 * d * R()); }
    for (let i = 0; i < 7; i++) { const X = 330 + i * 17, Y = 470 + i * 38; pen(x, [[X - 26, Y + 30], [X - 6, Y + 22], [X + 14, Y + 2]], 2.2); }   // folds of the neck
    x.restore();
    yield;
    contour(x, body, 3.1, 11, (X, Y) => Y < 790 ? 1 : Math.min(1, ...[[614, 792], [1666, 1844]].map(([a, b]) => Math.max(a - X, X - b) / 60 + .12)));     // it thins away where a leg takes the line over
    // the line of the belly runs on up into the flank, over the shoulder and over the haunch
    pen(x, [[803, 842], [830, 806], [834, 756], [812, 712]], 6); pen(x, [[1855, 852], [1886, 810], [1890, 750], [1858, 694]], 6.5); hatch(x, [[830, 806], [834, 756], [814, 716]], 0, 1, 30, 2.7, 9, 2.6); hatch(x, [[1886, 810], [1890, 750], [1862, 700]], 0, 1, 38, 2.7, 9, 2.8);
    yield;
    // grass along the back, leaning the way the wind goes
    for (let X = 500; X < 2150; X += ra(5, 13)) { if (noise1(X * .013) < .33) continue; const y = ridge(X) + 2, h = ra(7, 19) * (R() < .1 ? 1.6 : 1); pen(x, [[X, y + 3], [X + h * .2, y - h * .5], [X + h * .55, y - h]], 2.4); }
    for (let i = 0; i < 40; i++) { const X = ra(560, 2150), y = ridge(X) + ra(18, 66); pen(x, [[X, y], [X + 3, y - 7], [X + 8, y - 11]], 2); if (R() < .5) pen(x, [[X + 6, y + 1], [X + 10, y - 6], [X + 16, y - 9]], 2); }
    const tuft = (a, b, n) => { for (let k = 0; k < n; k++) { const X = ra(a, b), y = ridge(X) + 14, h = ra(12, 26); drag(x, [[X, y + 6], [X + 2, y - h * .4], [X + ra(3, 9), y - h]], 5, LIT, .3); if (k % 3 === 0) pen(x, [[X + 2, y + 2], [X + 4, y - h * .4], [X + 9, y - h]], 2.1); } for (let k = 0; k < n * .5; k++) { const X = ra(a, b), y = ridge(X) + ra(17, 24); pen(x, [[X, y], [X + 14, y + 1]], 2.4); } };
    yield;
    // three old stones and a door somebody lives behind
    const block = (P, sh) => { trace(x, curve(P, true, 4), true); x.fillStyle = BASE; x.fill(); pen(x, P, 3.6, { closed: true }); hatch(x, sh, 0, 1, 17, 2.9, 5, 2); };
    block([[1602, 584], [1598, 528], [1606, 500], [1624, 496], [1634, 512], [1634, 580]], [[1633, 512], [1634, 574]]); block([[1648, 578], [1646, 546], [1654, 532], [1670, 534], [1674, 574]], [[1672, 538], [1673, 570]]); block([[1572, 588], [1572, 566], [1586, 560], [1594, 568], [1594, 586]], [[1593, 568], [1593, 582]]);
    x.save(); x.translate(500, 720); x.rotate(.10); x.translate(-506, -730); const D = 500; x.fillStyle = INK; x.beginPath(); x.arc(D, 716, 33, Math.PI, 0); x.lineTo(D + 33, 764); x.lineTo(D - 33, 764); x.fill(); x.fillStyle = PALE; x.beginPath(); x.arc(D, 716, 24, Math.PI, 0); x.lineTo(D + 24, 760); x.lineTo(D - 24, 760); x.fill(); pen(x, [[D, 694], [D + 1, 728], [D, 760]], 3.4); pen(x, [[D - 24, 726], [D, 724], [D + 24, 727]], 3.4);
    { const sill = [[D - 45, 758], [D + 40, 763], [D + 43, 777], [D - 42, 772]]; trace(x, curve(sill, true, 4), true); x.fillStyle = BASE; x.fill(); pen(x, sill, 3.6, { closed: true }); hatch(x, [[D - 38, 779], [D + 40, 783]], 0, 1, 15, 1.5, 6, 2.6);
      for (let k = 0; k < 13; k++) { const a = D - 44 + k * 7, y = 676 + 13 * Math.pow((k - 6) / 6, 2); drag(x, [[a, y - 14], [a + 1, y + 2], [a + ra(-2, 5), y + ra(8, 27)]], 9, LIT, .5); } for (let k = 0; k < 6; k++) { const a = D - 40 + k * 15; pen(x, [[a, 688 + ra(0, 5)], [a + 2, 697], [a + 1, 705]], 2); }
      } x.restore();
    yield;
    // a tree the wind has had its way with
    { const X = 760, Y = ridge(760) + 4, L = [[[[-3, 8], [3, -14], [8, -36], [24, -62], [52, -85], [98, -100]], 13], [[[14, -44], [8, -72], [6, -102]], 7], [[[40, -76], [50, -100], [70, -122]], 7], [[[4, -10], [-10, 2], [-26, 9]], 9], [[[6, -10], [16, 2], [32, 7]], 9], [[[4, -14], [2, 0], [-4, 9]], 7]];
      for (const [col, g] of [[INK, 6.5], [BASE, 0]]) for (const [T, w] of L) { x.fillStyle = col; const Q = curve(T, false, 50); Q.forEach((p, i) => { x.beginPath(); x.arc(X + p[0], Y + p[1], w * (1 - .84 * Math.pow(i / Q.length, .8)) + 1 + g / 2, 0, TAU); x.fill(); }); }
      hatch(x, [[X + 9, Y - 2], [X + 13, Y - 34], [X + 30, Y - 60]], 0, 1, 8, 3, 4, 1.8);
      for (const [a, b, w, h] of [[4, -104, 30, 13], [70, -122, 40, 15], [118, -100, 46, 14]]) { const leaf = []; for (let i = 0; i < 16; i++) { const s = i / 16 * TAU, d = i & 1 ? .86 : 1.1; leaf.push([X + a + Math.cos(s) * w * d + (Math.sin(s) < 0 ? 5 : 0), Y + b + Math.sin(s) * h * d * (Math.sin(s) > 0 ? .7 : 1.15)]); }
        trace(x, curve(leaf, true, 6), true); x.fillStyle = LIT; x.fill(); pen(x, leaf, 3, { closed: true }); hatch(x, leaf.slice(1, 8), .05, .95, 11, -1.7, 6, 2); } }
    tuft(1566, 1690, 30); for (let k = 0; k < 15; k++) { const a = 720 + k * 5.4, y = ridge(a) + 17 + ra(-3, 3); drag(x, [[a, y + 6], [a + 1, y - ra(1, 5)], [a + 4, y - ra(4, 16)]], 11, LIT, .3); } tuft(724, 738, 4); tuft(786, 806, 4); const under = X => { for (let k = 0; k < 7; k++) { const a = X + ra(-26, 14), y = ridge(a) + ra(6, 10); pen(x, [[a, y], [a + ra(14, 24), y + 1]], 3.6); } }; [996, 1066, 1132, 1468].forEach(under);
    // moss hanging from the jaw
    for (let i = 0; i < 13; i++) { const X = 128 + i * 7, Y = 414 - i * 4.2, l = ra(22, 62) * (1 - Math.abs(i - 6) / 12); pen(x, [[X, Y], [X + 3, Y + l * .5], [X + ra(-2, 9), Y + l]], 5, { col: LIT }); if (i % 3 === 0) pen(x, [[X + 3, Y + 4], [X + 6, Y + l * .5], [X + 8, Y + l]], 1.8); }
    yield;
    // the rider: a cloak, a hood with a long tail, a beard, a pipe
    rider(x, 1948, 556); return c;
  }
  const noise1 = v => { const i = Math.floor(v), f = v - i, h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f); };
  function rider(x, X, Y) {
    const at = P => P.map(p => [X + p[0], Y + p[1]]), fill = (P, c) => { trace(x, curve(at(P), true, 10), true); x.fillStyle = c; x.fill(); };
    x.save();
    const cloak = [[-84, 13], [-62, -24], [-44, -78], [-22, -104], [16, -108], [46, -84], [72, -30], [108, 12], [62, 19], [22, 11], [-24, 20]];
    fill(cloak, '#ff0'); pen(x, at(cloak), 4.2, { closed: true });
    const tail = [[-34, -100], [-40, -132], [-22, -160], [8, -166], [40, -152], [74, -156], [112, -134], [80, -138], [52, -126], [40, -100], [8, -90]];
    fill(tail, '#ff0'); pen(x, at(tail), 4, { closed: true });
    fill([[-37, -104], [-41, -130], [-27, -146], [-10, -138], [-6, -114], [-18, -98]], INK);                               // the dark inside the hood
    x.fillStyle = PALE; for (const [a, b] of [[-31, -127], [-18, -126]]) { x.beginPath(); x.arc(X + a, Y + b, 3.4, 0, TAU); x.fill(); }
    const beard = [[-38, -112], [-22, -118], [-6, -112], [-10, -84], [-26, -48], [-40, -30], [-44, -62]]; fill(beard, PALE); pen(x, at(beard), 3, { closed: true }); for (const d of [0, 8, 16]) pen(x, at([[-34 + d, -102], [-33 + d * .7, -78], [-38 + d * .5, -50]]), 1.9);
    hatch(x, at([[16, -106], [46, -84], [70, -36], [82, 2]]), .02, .98, 34, 2.75, 6, 2.5); hatch(x, at([[40, -150], [52, -126], [40, -102]]), 0, 1, 20, 3.0, 5, 2.2);
    pen(x, at([[2, -86], [-4, -48], [-14, 6]]), 2.6); pen(x, at([[26, -78], [30, -36], [22, 11]]), 2.6); pen(x, at([[52, -60], [62, -22], [62, 16]]), 2.6); pen(x, at([[-44, -34], [-50, -8], [-58, 12]]), 2.4);
    // the arm and the pipe
    const arm = [[10, -80], [-20, -62], [-62, -80], [-68, -62], [-24, -42], [14, -52]]; fill(arm, '#ff0'); pen(x, at(arm), 3.4, { closed: true });
    const bowl = [[-92, -70], [-106, -54], [-130, -44], [-150, -54], [-157, -78], [-158, -104], [-124, -106], [-126, -80], [-118, -68], [-102, -76]]; fill(bowl, PALE); pen(x, at(bowl), 4.6, { closed: true }); hatch(x, at([[-125, -102], [-127, -80], [-120, -62]]), 0, 1, 13, 3, 4, 2); pen(x, at([[-160, -104], [-141, -100], [-122, -106]]), 3.4);
    pen(x, at([[-46, -100], [-30, -99], [-18, -102]]), 3.2);
    const stem = curve([[-27, -93], [-50, -88], [-76, -77], [-98, -72]], false, 40); for (const [col, w] of [[INK, 9], [PALE, 3.8]]) { x.fillStyle = col; stem.forEach(p => { x.beginPath(); x.arc(X + p[0], Y + p[1], w / 2, 0, TAU); x.fill(); }); }
    const hand = [[-48, -70], [-50, -86], [-60, -94], [-73, -88], [-75, -72], [-62, -62]]; fill(hand, '#ff0'); pen(x, at(hand), 3, { closed: true }); for (const d of [0, 8, 16]) pen(x, at([[-72 + d * .8, -89 + d * .1], [-74 + d * .8, -80], [-70 + d * .8, -70]]), 2.4);
    for (let k = 0; k < 26; k++) { const a = ra(-88, 108), h = 5 + 26 * R() * R() * (Math.abs(a - 10) > 55 ? 1.3 : .6); drag(x, at([[a, 20], [a + 3, 16 - h * .4], [a + ra(2, 9), 14 - h]]), 5, LIT, .3); if (k % 3 === 0) pen(x, at([[a + 2, 17], [a + 5, 12 - h * .4], [a + 9, 13 - h]]), 2.2); }
    for (let k = 0; k < 6; k++) { const a = ra(-70, 86); pen(x, at([[a, 24 + ra(-3, 6)], [a + ra(8, 24), 26 + ra(-3, 6)]]), 2.4); }
    x.restore();
  }
  const BOWL = [1948 - 141, 556 - 106];
  function leg() {
    const [c, x] = sheet(256, 512), P = [[60, 8], [6, 44], [30, 84], [46, 150], [64, 246], [58, 360], [40, 470], [30, 520], [190, 520], [176, 470], [162, 356], [190, 246], [212, 150], [226, 88], [250, 44], [196, 8]]; seed = 31;
    trace(x, curve(P, true, 10), true); x.fillStyle = BASE; x.fill(); x.save(); x.clip();
    hatch(x, [[208, 130], [212, 160], [184, 236], [160, 356], [180, 500]], .02, .98, 56, 2.8, 9, 3); for (const y of [214, 232, 250]) pen(x, [[74, y], [110, y + 12], [150, y + 6]], 2.8); x.restore();
    pen(x, [[4, 46], [28, 78], [46, 150], [64, 246], [58, 360], [40, 470], [30, 524]], 8); pen(x, [[252, 46], [228, 82], [212, 150], [190, 246], [162, 356], [176, 470], [190, 524]], 11); hatch(x, [[60, 236], [58, 360], [40, 470]], 0, 1, 20, .2, 12, 2.4); hatch(x, [[226, 92], [211, 150], [196, 226]], 0, 1, 66, 2.6, 8, 3.2); return c;
  }
  function moon() { const [c, x] = sheet(256, 256); seed = 5; x.fillStyle = LIT; x.beginPath(); x.arc(128, 128, 104, 0, TAU); x.fill();
    for (let k = 0; k < 16; k++) { const s = k / 16 * TAU; drag(x, [0, .5, 1].map(t => [128 + Math.cos(s + t * .5) * 104, 128 + Math.sin(s + t * .5) * 104]), 10, LIT, .7); }
    for (let k = 0; k < 4; k++) drag(x, [2.75, 2.1, 1.5, .8, .3].map(s => [128 + Math.cos(s) * (99 - k * 6), 128 + Math.sin(s) * (99 - k * 6)]), 9, BASE, .15 + k * .25);      // where it lies in the horns it is in its own shade
    for (const [a, b, r] of [[150, 96, 24], [104, 150, 17], [168, 160, 13], [92, 92, 9]]) { x.fillStyle = BASE; x.beginPath(); x.ellipse(a, b, r, r * .8, .5, 0, TAU); x.fill(); drag(x, [[a - r, b], [a, b + r * .7], [a + r, b + r * .3]], r * .6, BASE, .9); } return c; }

  /* ---------- lettering: storybook figures, thick and thin, with curled ends. each point is x, y, half-width ---------- */
  const N = [
    [[[.02, -.455, .045], [-.15, -.34, .075], [-.215, 0, .095], [-.14, .33, .08], [.01, .455, .045], [.16, .33, .08], [.215, 0, .095], [.14, -.34, .07], [.02, -.455, .045]]],
    [[[-.17, -.29, .03], [-.06, -.38, .05], [.03, -.45, .07], [.035, -.2, .085], [.02, .15, .09], [.03, .42, .085]], [[-.16, .45, .04], [.01, .43, .055], [.19, .46, .04]]],
    [[[-.12, -.23, .045], [-.20, -.23, .058], [-.22, -.34, .048], [-.10, -.45, .05], [.08, -.43, .078], [.19, -.29, .095], [.13, -.09, .082], [-.03, .13, .062], [-.19, .34, .048], [-.25, .43, .05]], [[-.25, .43, .055], [-.08, .375, .062], [.08, .43, .078], [.2, .42, .056], [.265, .31, .026]]],
    [[[-.13, -.26, .042], [-.20, -.30, .055], [-.15, -.42, .045], [.02, -.455, .06], [.155, -.34, .085], [.12, -.17, .062], [-.05, -.07, .036]], [[-.05, -.07, .036], [.14, -.02, .072], [.205, .17, .096], [.12, .37, .078], [-.06, .45, .052], [-.2, .38, .05], [-.21, .27, .058], [-.14, .24, .042]]],
    [[[.08, -.465, .04], [-.07, -.2, .052], [-.25, .12, .062]], [[-.26, .135, .058], [0, .11, .05], [.17, .13, .05], [.28, .09, .03]], [[.1, -.17, .068], [.09, .15, .09], [.1, .43, .08]]],
    [[[-.13, -.42, .055], [.03, -.41, .062], [.15, -.45, .045], [.21, -.42, .03]], [[-.13, -.42, .055], [-.15, -.25, .05], [-.17, -.06, .045]], [[-.17, -.06, .04], [-.02, -.13, .062], [.15, -.03, .09], [.195, .17, .096], [.1, .37, .075], [-.07, .45, .052], [-.2, .38, .05], [-.21, .27, .058], [-.14, .24, .042]]],
    [[[.19, -.33, .045], [.15, -.43, .042], [.02, -.42, .062], [-.13, -.24, .085], [-.2, .08, .096], [-.13, .35, .08], [.03, .45, .055], [.175, .33, .082], [.19, .13, .085], [.06, -.02, .05], [-.09, .05, .04], [-.16, .16, .04]]],
    [[[-.17, -.24, .034], [-.225, -.31, .052], [-.2, -.42, .058], [-.05, -.40, .066], [.1, -.41, .06], [.24, -.46, .04], [.13, -.2, .062], [.03, .1, .084], [-.01, .43, .09]]],
    [[[.02, -.04, .06], [-.14, -.18, .078], [-.13, -.37, .066], [.02, -.455, .05], [.15, -.35, .072], [.12, -.17, .06], [-.04, -.02, .07], [-.19, .16, .088], [-.16, .36, .08], [.01, .455, .055], [.18, .35, .085], [.18, .15, .08], [.02, -.04, .06]]],
    [[[-.19, .33, .045], [-.15, .43, .042], [-.02, .42, .062], [.13, .24, .085], [.2, -.08, .096], [.13, -.35, .08], [-.03, -.45, .055], [-.175, -.33, .082], [-.19, -.13, .085], [-.06, .02, .05], [.09, -.05, .04], [.16, -.16, .04]]],
  ];
  function glyph(x, d, slot, cx, cy, h) {
    x.save(); x.translate(cx, cy + (slot & 1 ? 2.5 : -1.5)); x.rotate((slot - 1.5) * .012); x.fillStyle = '#fff'; const v = [1, .94, 1.05, .97][slot];
    for (const S of N[d]) for (const [a, b, w] of curve(S, false, 22)) { x.beginPath(); x.arc(a * h * v, b * h, Math.max(1.5, w * h * .93), 0, TAU); x.fill(); }
    x.restore();
  }

  // the same strokes for the shader: 28 points to a figure, each with how much of the way is behind it; w is 0 where the pen is lifted
  const PATH = { n: 4, v: new Float32Array(448) };
  function write(s, xs) {
    [...s].forEach((c, i) => {
      const S = N[+c], v = [1, .94, 1.05, .97][i], each = S.map(P => { const L = curve(P, false, 12), D = [0]; for (let k = 1; k < L.length; k++) D.push(D[k - 1] + Math.hypot((L[k][0] - L[k - 1][0]) * v, L[k][1] - L[k - 1][1])); return [L, D]; });
      const all = each.reduce((a, [, D]) => a + D[D.length - 1], 0); let o = i * 112, before = 0, room = 28;
      each.forEach(([L, D], e) => { const len = D[D.length - 1], n = e === each.length - 1 ? room : Math.max(4, Math.min(room - 4 * (each.length - 1 - e), Math.round(28 * len / all))); room -= n; let k = 0;
        for (let q = 0; q < n; q++) { const t = len * q / (n - 1); while (k < D.length - 2 && D[k + 1] < t) k++; const f = Math.min(1, (t - D[k]) / (D[k + 1] - D[k] || 1)), a = L[k], b = L[k + 1]; PATH.v.set([xs[i] + (a[0] + (b[0] - a[0]) * f) * v, -(a[1] + (b[1] - a[1]) * f), (before + t) / all, q ? 1 : 0], o); o += 4; }
        before += len; });
    });
  }
  const nib = (i, t) => { const v = PATH.v; let o = i * 112; for (let k = 0; k < 27 && v[o + 6] < t; k++) o += 4; const f = Math.max(0, Math.min(1, (t - v[o + 2]) / (v[o + 6] - v[o + 2] || 1))); return [v[o] + (v[o + 4] - v[o]) * f, v[o + 1] + (v[o + 5] - v[o + 1]) * f]; };

  /* ---------- paints ---------- */
  const H = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  const DAY = {};
  const set = (k, o) => { DAY[k] = Object.fromEntries(Object.entries(o).map(([n, v]) => [n, H(v)])); };
  set('isha', { s0: '#2434b4', s1: '#2c5fd6', s2: '#3b93dc', sF: '#1c27a0', cl: '#d3f3d0', cs: '#4db4c4', fl: '#8fd6d0', fs: '#3b86cb', nl: '#8fe0c8', ns: '#2c74c2', hide: '#6b63bd', moss: '#c3d656', bone: '#f3f1cc', ink: '#1a0c7c', red: '#e4563f', dl: '#fbfbdf', ds: '#93e2cd', moon: '#fbf0b2', crat: '#edd484', st: '#ffffff', bank: '#1b1a86', bk2: '#2a35ac' });
  set('fajr', { ...rehex('isha'), s0: '#233f9f', s1: '#3f7fc4', s2: '#f2a47c', sF: '#1d3390', cl: '#ffe2b4', cs: '#7fb3c4', fl: '#f9c79a', fs: '#a493bd', nl: '#ffd3a2', ns: '#5c8fc0', moss: '#cfcf5a' });
  set('sunrise', { ...rehex('isha'), s0: '#1f8fae', s1: '#4fb9b4', s2: '#f7c873', sF: '#197fa4', cl: '#fff2bd', cs: '#f0a873', fl: '#ffe3a0', fs: '#e9b87c', nl: '#fff0b8', ns: '#69b9b0', hide: '#8a72a8', moss: '#dcd75a', moon: '#ffdf5e', crat: '#ffdf5e', st: '#000000', ink: '#23108a', bank: '#17498f', bk2: '#2465a8' });
  set('dhuhr', { ...rehex('isha'), s0: '#1177e2', s1: '#0f9cf3', s2: '#28bff0', sF: '#0c67d4', cl: '#e2f7d6', cs: '#5bd0ca', fl: '#b9ecd6', fs: '#4fc4dc', nl: '#d2f3d4', ns: '#3fc0cd', hide: '#8b86d8', moss: '#dfe65c', moon: '#ffe94a', crat: '#ffe94a', st: '#000000', ink: '#1d12a0', bank: '#1c2fa6', bk2: '#2650c6' });
  set('asr', { ...rehex('dhuhr'), s0: '#1583c4', s1: '#1fb0c8', s2: '#5fd4bd', sF: '#1272b6', cl: '#fbf6c0', cs: '#66dcae', fl: '#dcf3bd', fs: '#58cfc0', nl: '#eef8bc', ns: '#46c6b6' });
  set('maghrib', { ...rehex('isha'), s0: '#4a2f9e', s1: '#a8438f', s2: '#f47c55', sF: '#3e2690', cl: '#ffd596', cs: '#d8607c', fl: '#fcb07c', fs: '#c9578a', nl: '#ffc487', ns: '#9a4596', hide: '#7d4f9e', moss: '#e0b04c', red: '#f0503c', ds: '#ffc39c', moon: '#ffd08a', crat: '#f0a562', st: '#777777', ink: '#260a6e', bank: '#2c1577', bk2: '#4a2796' });
  function rehex(k) { return Object.fromEntries(Object.entries(DAY[k]).map(([n, v]) => [n, '#' + v.map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('')])); }

  /* ---------- the spine ----------
     The hill is drawn once, lying still, and swims by bending along a line from its brow to its tail. A wave starts behind the
     head and runs back, growing as it goes: every part does what the part before it did a moment ago. The line keeps its
     length, so nothing stretches; the head stays nearly level, and what stands on the back leans with the ground under it. */
  const NS = 44, BONE = curve([[150, 320], [212, 345], [292, 480], [398, 640], [560, 730], [880, 742], [1300, 748], [1700, 705], [2000, 728], [2240, 760], [2372, 778]], false, 24), ALONG = [0];
  for (let i = 1; i < BONE.length; i++) ALONG.push(ALONG[i - 1] + Math.hypot(BONE[i][0] - BONE[i - 1][0], BONE[i][1] - BONE[i - 1][1]));
  const LONG = ALONG[ALONG.length - 1], onBone = s => { let i = 1; while (i < ALONG.length - 1 && ALONG[i] < s) i++; const f = Math.max(0, Math.min(1, (s - ALONG[i - 1]) / (ALONG[i] - ALONG[i - 1]))), a = BONE[i - 1], b = BONE[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const st = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  // which part of the spine a point of the drawing hangs on
  const hang = (x, y) => { let near = 1e9; for (const p of BONE) near = Math.min(near, (p[0] - x) ** 2 + (p[1] - y) ** 2); let n = 0, w = 0; BONE.forEach((p, i) => { const e = Math.exp((near - (p[0] - x) ** 2 - (p[1] - y) ** 2) / 9000); n += e * ALONG[i]; w += e; }); return n / w; };
  const bone = (x, y) => {
    let s = hang(x, y);
    for (const [a, b, c] of [[690, 910, 760], [1560, 1690, 1622], [1770, 2120, 1950]]) { const w = st(a - 40, a, x) * st(b + 40, b, x) * st(ridge(x) + 8, ridge(x) - 40, y); if (w) s += (hang(c, ridge(c)) - s) * w; }   // tree, stones and rider stand; they do not bend
    const q = (s - 150) / 40; return 150 + 40 * (q > 20 ? q : Math.log(1 + Math.exp(q)));   // the skull and its horns are one piece
  };
  const REST = Array.from({ length: NS }, (_, i) => { const s = i / (NS - 1) * LONG, a = onBone(s - 8), b = onBone(s + 8); return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  const WAVE = 1380, BEAT = TAU / 6.4, phase = t => BEAT * t + .32 * Math.sin(BEAT * .29 * t);
  const lean = (s, t, turn) => { const P = phase(t), A = .06 + .135 * st(120, 620, s) + .11 * st(700, 2500, s), z = (s - 520 * turn + 700) / 230;
    return A * ((.92 + .14 * Math.sin(t * .11)) * Math.sin(P - s / WAVE * TAU) + .22 * Math.sin(.61 * P - s / WAVE * 3.3 + 1)) + (turn >= 0 && turn < 8 ? .17 * z * Math.exp(-z * z / 2) : 0); };   // and as the minute turns, one glad ripple
  const SP = { n: 3, v: new Float32Array(NS * 3) };
  function flex(t, turn) {
    const v = SP.v, ds = LONG / (NS - 1); let x = 0, y = 0, mx = 0, my = 0, px = 0, py = 0;
    for (let i = 0; i < NS; i++) { const a = lean(i * ds, t, turn), dx = Math.cos(REST[i] + a) - Math.cos(REST[i]), dy = Math.sin(REST[i] + a) - Math.sin(REST[i]);
      if (i) { x += (dx + px) / 2 * ds; y += (dy + py) / 2 * ds; } px = dx; py = dy; v[i * 3] = x; v[i * 3 + 1] = y; v[i * 3 + 2] = a; mx += x / NS; my += y / NS; }
    const ox = v[9] * .75 + mx * .25, oy = my - 14; for (let i = 0; i < NS; i++) { v[i * 3] -= ox; v[i * 3 + 1] -= oy; }
  }
  // where a point of the drawing is now, and how far it is turned
  const known = {}, ride = (x, y, key) => { const K = key && known[key] || (() => { const s = bone(x, y), c = onBone(s); return [s / LONG * (NS - 1), c[0], c[1]]; })(); if (key) known[key] = K;
    const i = Math.min(NS - 2, Math.floor(K[0])), f = K[0] - i, v = SP.v, m = [0, 1, 2].map(j => v[i * 3 + j] + (v[i * 3 + 3 + j] - v[i * 3 + j]) * f), c = Math.cos(m[2]) , n = Math.sin(m[2]), dx = x - K[1], dy = y - K[2];
    return [K[1] + m[0] + c * dx - n * dy, K[2] + m[1] + n * dx + c * dy, m[2]]; };
  function grid(nx, ny, f) { const o = [], put = (i, j) => o.push(...f(i / nx, j / ny)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { put(i, j); put(i + 1, j); put(i, j + 1); put(i, j + 1); put(i + 1, j); put(i + 1, j + 1); } return new Float32Array(o); }

  const SKIN = [.95, .70, .56], ONE = [0, 0, 1, 1], MID = [.5, .5], NIL = [0, 0];
  // which figures are on the move: the page tells us only how far along each is
  const moved = [0, 0, 0, 0]; let movedAt = -1; const clockChanged = (f, i, since) => { if (since < movedAt || since < .1) moved.fill(0); movedAt = since; if (f.morph[i] < 1) moved[i] = 1; return moved[i]; };
  let P, sky, kept, keptAt = -9, far, farAt = -9, farPk = 0, fig, breath, veil, flat, quad, hide, limb, charm = [0, 0], headWas = null, hips = [0, 0], tC, tH, tL, tM, tB, C = null, puffs = [], idleAt = 6, stepAt = 0, lastPk = 0, seen = -99, tapSeen = -99, walk = 0, look = [0, 0];
  return {
    font: '400 $px "Macondo"', gap: -.06, colonGap: .30, morphTime: 5.6, stagger: .55, glyph,
    digits(k, d, s) { write(s, k.xs); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const [dy, r, a] of [[-.15, .066, .4], [.17, .074, -.3]]) { x.beginPath(); x.ellipse(cx + dy * 8, cy + dy * h, r * h * 1.12, r * h * .92, a, 0, TAU); x.fill(); } },
    async init(k) {
      const g = k.gl; P = k.program(VS, FS, ['a', 'b']); sky = k.quad(SKY); kept = k.target(1); far = k.target(1); fig = k.quad('\n#define WRITE\n' + FIG) || k.quad(FIG); breath = k.quad(BREATH); veil = k.quad(VEIL); flat = k.quad(FLAT); if (!P || !sky || !fig || !breath || !veil || !flat) throw new Error('nimbus');
      quad = k.mesh([['a', 2]], new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]));
      { const memo = new Map(); hide = k.mesh([['a', 2], ['b', 3]], grid(84, 34, (u, w) => { const key = u + ' ' + w; if (!memo.has(key)) { const x = u * BW, y = (1 - w) * BH, s = bone(x, y), c = onBone(s); memo.set(key, [u, w, s / LONG, x - c[0], y - c[1]]); } return memo.get(key); })); limb = k.mesh([['a', 2]], grid(1, 18, (u, w) => [u, w])); }
      const load = c => { const t = k.tex(0, 0, { mip: true }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); return t; };
      // the pictures were painted beforehand (see paint below): on an old phone the painting alone took far too long
      const pic = async n => { const i = new Image(); i.src = 'nimbus/' + n + '.webp'; await i.decode(); return i; };
      for (const [n, set] of [['clouds', t => tC = t], ['hill', t => tH = t], ['leg', t => tL = t], ['moon', t => tM = t], ['bank', t => tB = t]]) { set(load(await pic(n))); await new Promise(go => setTimeout(go, 30)); }
    },
    // run by hand after changing a drawing; its canvases are saved as web/nimbus/*.webp
    paint() { const all = g => { let s; while (!(s = g.next()).done); return s.value; }; return { clouds: all(heavens()), hill: all(hill()), leg: leg(), moon: moon(), bank: all(bank()) }; },
    enter() { C = null; headWas = null; charm = [0, 0]; puffs = []; stepAt = 0; idleAt = 0; },
    frame(k, f) {
      const t = f.t, h = f.H, A = f.W / h, pk = k.smooth(0, 1, f.pk), want = DAY[f.day.key] || DAY.isha, nxt = DAY[f.day.next] || want, near = f.day.p > .85 ? (f.day.p - .85) / .15 * .5 : 0;
      const goal = {}; for (const n in want) goal[n] = want[n].map((v, i) => k.mix(v, nxt[n][i], near));
      if (!C) C = goal; else for (const n in goal) C[n] = C[n].map((v, i) => v + (goal[n][i] - v) * Math.min(1, f.dt * .5));
      k.blend(null); if (t - keptAt > .25 || kept.w !== f.W || kept.h !== f.H) { keptAt = t; k.into(kept); k.use(sky, { s0: C.s0, s1: C.s1, s2: C.s2, sF: C.sF, uGo: t * .012, uStar: C.st[0] }); k.fill(); }   // it drifts less than a dot a second
      if (f.dim >= .995) { k.into(null); k.show(kept); }
      if (f.dim < .995) {
      k.blend('over');
      const no = [0, 0, 0, 0];
      // everything is placed in screen heights, from the lower left
      // there are some seventy pieces, so only what differs from the last one is sent
      const g = k.gl, u = P.u; let open = false, was = {};
      const send = (n, v) => { const s = was[n]; if (s && s.length === v.length && s.every((e, i) => e === v[i])) return; was[n] = v; g['uniform' + v.length + 'fv'](u[n], v); };
      const put = (tex, x, y, w, hh, cols, o = {}) => {
        if (!o.kind && (x > A + .1 || x + w < -.1 || y > 1.1 || y + hh < -.1)) return;
        if (!open) { k.use(P, { uP: tex, uSp: SP }); open = true; was = { tex }; } else if (was.tex !== tex) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, was.tex = tex); }
        send('uAt', [x * h, y * h, w * h, hh * h]); send('uCut', o.cut || ONE); send('uTurnBy', [...(o.pivot || MID), o.turn || 0]); send('c0', cols[0]); send('c1', cols[1]); send('c2', cols[2] || cols[1]); send('c3', cols[3] || cols[0]); send('c4', C.red);
        send('uHaze', o.haze || no); send('uEye', o.eye || no); send('uLook', o.look || NIL); send('uBend', [o.bend || 0]); send('uGone', [o.gone || 0]); send('uSway', [o.sway || 0]); send('uFeel', o.feel || no); send('uOnly', [o.only || 0]); send('uNod', [o.nod || 0]); send('uKind', [o.kind || 0]); send('uFoot', [o.kind === 2 ? 1 : 0]); if (o.limb) send('uLimb', o.limb); (o.kind === 1 ? hide : o.kind === 2 ? limb : quad).draw(); };
      const other = (Q, v) => { open = false; k.use(Q, v); if (Q === flat) { const [x, y, w, z] = v.uAt; k.fillIn(Math.max(0, x), y, w + 1, z + 1); } else k.fill(); };
      const cell = i => [i * .25 + .001, .001, .248, .123], heap = i => [(i & 1) * .5 + .001, .501 + (i >> 1) * .25, .498, .248], bit = i => [i * .125 + .001, .126, .123, .123], hz = (c, a) => [...c, a];
      const tall = A < 1, base = 0;
      // the clouds go by at the pace of its swimming, a little faster on each push; what hangs from it or sits on it feels
      // every bend a moment later
      flex(t, f.turn); const beat = phase(t), ground = 1.9 * t - .45 * Math.sin(beat + .6), tilt = (s, late) => lean(s, t - late, f.turn - late), head = ride(206, 126, 'moon'), seat = tilt(2170, .3), tug = 4.5 * (tilt(960, .55) - tilt(960, .1));
      { const vx = headWas ? (head[0] - headWas[0]) / Math.max(f.dt, .008) : 0; const n = Math.max(1, Math.ceil(f.dt / .02)), d = f.dt / n; for (let i = 0; i < n; i++) { charm[1] += (-(charm[0] - vx * .012) * 9 - charm[1] * 1.1) * d; charm[0] += charm[1] * d; } headWas = head; }
      const swing = k.clamp(charm[0], -1.4, 1.4) - 6 * head[2];
      // the rider breathes; before the minute turns the chest fills and the bowl glows, and then it is let go
      const now = new Date(), left = 60 - now.getSeconds() - now.getMilliseconds() / 1000, draw_ = k.smooth(3.2, .5, left) * (left < 3.4 ? 1 : 0), out = f.turn >= 0 && f.turn < 3.2 ? 1 - k.smooth(.1, 3.2, f.turn) : 0;
      const breath_ = .14 * Math.sin(t * 1.05) + (draw_ > 0 ? draw_ : f.turn >= 0 && f.turn < 6 ? Math.cos(Math.min(1, f.turn / 2.4) * Math.PI) * .72 + .28 - .44 * k.smooth(2.4, 6, f.turn) * -1 : 0), feel = [tug, breath_, Math.max(draw_, out * .8, .34 * Math.max(0, Math.sin(t * 1.05 - .4))), swing];
      const nod = -.6 * seat + .022 * Math.sin(t * 1.05 - .7) + .085 * draw_ + (f.turn >= 0 && f.turn < 7 ? .085 * (1 - k.smooth(0, .5, f.turn)) + .20 * k.smooth(.05, .9, f.turn) * (1 - k.smooth(1.7, 4.4, f.turn)) - .05 * Math.sin(Math.PI * k.smooth(3.6, 7, f.turn)) : 0);
      // a long way off, the sea begins
      const sea = (row, low, w, sp, speed, cs, cl, bob) => { const off = ground * speed, n0 = Math.floor(-off / sp) - 2, n = Math.ceil((A + w) / sp) + 3; other(flat, { cV: cs, uAt: [0, 0, f.W, Math.max(0, (low - w * .085) * h)] });
        for (let i = 0; i < n; i++) { const id = n0 + i; let j = ((id + row) % 4 + 4) % 4; if (row === 3) j |= 1; const z = w * [1, .82, 1.20, .74, 1.06, .9, 1.12][((id * 3 + row) % 7 + 7) % 7]; put(tC, id * sp + off, low - z * .13 + bob * Math.sin(t * .35 + id * 1.9) + (row === 1 || row === 2 ? shove(id * sp + off + z * .5) : 0), z, z * .5, [cs, cl], { cut: heap(j) }); } };
      const mixc = (a, b, q) => a.map((v, i) => k.mix(v, b[i], q));
      if (t - farAt > .06 || far.w !== f.W || far.h !== f.H || Math.abs(pk - farPk) > 1e-4) { farAt = t; farPk = pk; k.into(far); k.blend(null); k.show(kept); k.blend('over');   // the far clouds crawl: every other frame is plenty
      sea(0, .165 - .02 * pk, .74, .50, .0035, C.fs, C.fl, .003);
      sea(4, .075 - .02 * pk, .50, .36, .0060, mixc(C.fs, C.cs, .45), mixc(C.fl, C.cl, .4), .004); }
      k.into(null); k.blend(null); k.show(far); k.blend('over'); open = false;
      // the hill: near and huge when the clock is alone, far off when there are things to read
      const S = tall ? .175 : k.mix(1, .290, pk), hx = tall ? A * .5 - .205 : k.mix(.03, A * .355, pk), hy = tall ? .15 : k.mix(-.028, .110, pk)
      const cols = [C.hide, C.moss, C.bone, C.ink], hz1 = hz(C.s2, .10 * pk), X = u => hx + u / 1000 * S, Y = u => hy + (1000 - u) / 1000 * S;
      const hipAt = [ride(698, 800, 'h0'), ride(1750, 800, 'h1')], sunk = hipAt.map(p => (p[1] - 800) / 60);   // how deep shoulder and haunch lie in the cloud: 1 is a trough
      const shove = x => { let s = 0; hipAt.forEach((p, i) => { const d = (x - X(p[0])) / (.26 * S); s -= (.062 + .022 * sunk[i]) * S * Math.exp(-d * d); }); return s; };   // the cloud gives where the body leans on it
      // the ring of cloud a leg stands in: some behind it, some in front
      const collar = (i, front) => { const p = hipAt[i], x = X(p[0]) + .03 * S, hit = k.clamp(sunk[i], -.6, 1), y = k.mix(.082, .128, pk) - .012 * S * sunk[i];
        for (const [o, z, l, c] of front ? [[-.060, .200, -.040, 0], [.075, .165, -.044, 1], [.010, .150, -.056, 0]] : [[.070, .165, .016, 1], [-.080, .120, .012, 0]]) put(tC, x + (o * (1 + .4 * hit) - z * .5) * S, y + (l + .012 * hit - z * .5) * S, z * S, z * S * (1 + .08 * hit), [C.cs, C.cl], { cut: bit(6 + c), turn: .10 * Math.sin(i * 7 + o * 50) }); };
      // the legs trail and paddle: each follows its own stretch of the spine, thigh first, foot last
      const stride = (u, v, far) => { const p = ride(u, v, 'l' + u), s = u + 230, ph = beat - s / WAVE * TAU - (far ? .9 : 0), w = far ? .18 : .22; put(tL, X(p[0]) - w / 2 * S, Y(p[1]) - .44 * S, w * S, .44 * S, far ? cols.map(c => mixc(c, C.ink, .30)) : cols, { kind: 2, limb: [-p[2] + .10 + .10 * Math.sin(ph - .5), .55 + .34 * Math.sin(ph - 1.2), .30 * Math.sin(ph - 2.1)], haze: hz1 }); };
      stride(940, 806, 1); stride(2000, 846, 1);
      // it looks where the smoke goes, and blinks when it feels like it
      const since = f.turn, busy = since < 6 && since > 0, bl = (t * .13) % 1, lid = bl > .985 || (bl > .95 && bl < .962) ? 0 : 1, L = draw_ > .1 ? [.36, -.10] : busy ? [.30, .20] : [.24 * Math.sin(Math.floor(t * .16) * 2.7), .12 * Math.sin(Math.floor(t * .16) * 1.3)]; look = look.map((v, i) => v + (L[i] - v) * Math.min(1, f.dt * 3));
      put(tH, hx, hy - .1 * S, BW / 1000 * S, BH / 1000 * S, cols, { kind: 1, bend: 1, haze: hz1, feel, nod, eye: [158 / BW, 1 - 304 / BH, .0245, lid ? 1 : .09], look });
      put(tM, X(head[0]) + (.006 + .010 * Math.sin(beat - 1.5)) * S - .129 * S, Y(head[1]) - .129 * S, .258 * S, .258 * S, [C.crat, C.moon], { turn: -head[2] - .16 * Math.sin(beat - 1.5) });   // the moon rolls a little in its cradle
      g.enable(g.SCISSOR_TEST); { const x = Math.max(0, Math.floor((X(head[0]) - .30 * S) * h)); g.scissor(x, Math.max(0, Math.floor((Y(head[1]) - .27 * S) * h)), Math.ceil(.62 * S * h), Math.ceil(.50 * S * h)); }
      put(tH, hx, hy - .1 * S, BW / 1000 * S, BH / 1000 * S, cols, { kind: 1, bend: 1, haze: hz1, feel, nod, only: 1, eye: [158 / BW, 1 - 304 / BH, .0245, lid ? 1 : .09], look });
      g.disable(g.SCISSOR_TEST);
      const near_ = pk < .5 && !tall; if (near_) { collar(0, 0); collar(1, 0); } stride(698, 792, 0); stride(1750, 792, 0); if (near_) { collar(0, 1); collar(1, 1); }
      [[996, .098, 0, 0], [1066, .072, 2.1, 0], [1132, .092, 4, 1], [1468, .080, 5.2, 0]].forEach(([u, s, o, flip]) => { const c = since > .5 + o * .22 && since < 5.5 + o * .3 || Math.sin(t * .21 + o * 2.3) > .72 ? 1 : 0, z = s * S, at = ride(u, ridge(u) + 9, 'w' + u), nib = c ? 0 : .03 * Math.sin(t * 2.6 + o) * (Math.sin(t * .37 + o) > 0 ? 1 : 0); put(tC, X(at[0]) - z / 2, Y(at[1]) - z * .175, z, z, [C.ink, SKIN, C.bone, C.ink], { cut: flip ? (([a, b, w, v]) => [a + w, b, -w, v])(bit(4 + c)) : bit(4 + c), haze: hz1, turn: (flip ? -nib : nib) - at[2], pivot: [.5, .175] }); });
      other(fig, { cL: C.dl, cS: C.ds, cI: C.s1, uPath: PATH, uXs: k.xs });
      /* ---------- smoke ---------- */
      const bx = BOWL[0] - 1968, by = BOWL[1] - 540, mouth = ride(1968 + Math.cos(nod) * bx - Math.sin(nod) * by, 540 + Math.sin(nod) * bx + Math.cos(nod) * by), bowl = [X(mouth[0]), Y(mouth[1])], F = f.box, slot = i => [(F[0] + k.xs[i] * F[2]) / h, F[1] / h], hd = F[2] / h;
      const from = [0, 1, 2, 3].filter(i => clockChanged(f, i, since)); if (busy) from.slice(-1).forEach(i => { const u = since - (3 - i) * .55, at = nib(i, Math.min(1, Math.max(0, (f.morph[i] - .30) / .66 * 1.12 - .04))), tip = [F[0] / h + at[0] * hd, F[1] / h + at[1] * hd]; if (u > -.3 && u < 5.8) other(breath, { cL: C.dl, cS: C.ds, uWay: [bowl[0], bowl[1], tip[0], tip[1]], uGoing: [(u - .05) * .72, (u - 4.1) * 1.1, i * 2.2] }); });
      if (since >= 0 && since < 1 && Math.abs(seen - (t - since)) > 2) { seen = t - since; from.forEach(i => { const s = slot(i); for (let q = 0; q < 4; q++) puffs.push({ t0: t + (3 - i) * .55 + (i < from[from.length - 1] ? .5 : 1.1) + q * .3, d: 3.4, a: [s[0] + ((Math.random() - .5) * .3 + (i < from[from.length - 1] ? .55 : 0)) * hd, s[1] + (Math.random() - .6) * .7 * hd], b: [s[0] - (.35 + .3 * Math.random()) * hd, s[1] + (.35 + .4 * Math.random()) * hd], s: hd * (.4 + .3 * Math.random()), c: q, lift: 0, fade: 1, wide: 1 }); }); }
      // cloud is thrown up where shoulder or haunch comes down into it
      sunk.forEach((d, i) => { if (!tall && hips[i] < .1 && d >= .1 && t - stepAt > 1) { stepAt = t; const a = [X(hipAt[i][0]), k.mix(.13, .15, pk)]; for (const [o, z, l, w, c] of [[.045, .215, .060, 0, 0], [-.060, .125, .044, .14, 1], [.135, .085, .030, .24, 0]]) puffs.push({ t0: t + w, d: 3.6, a: [a[0] + o * .4 * S, a[1] - .15 * S], b: [a[0] + (o * 1.4 + .13) * S, a[1] - .135 * S], s: z * S, c, lift: l * S, fade: 1, low: 1 }); } hips[i] = d; });
      if (t > idleAt && !busy) { idleAt = t + 3.5 + Math.random() * 5; for (let q = Math.floor(Math.random() * 3); q >= 0; q--) puffs.push({ t0: t + q * .9, d: 6.5 + q, a: bowl, b: [bowl[0] + (.06 + .06 * q) * S, bowl[1] + (.26 + .10 * q) * S], s: (.10 + .05 * Math.random()) * S, c: Math.floor(Math.random() * 4), lift: 0, wide: 1, fade: 1 }); }
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const p = [f.tap[0] / h, f.tap[1] / h]; for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; puffs.push({ t0: t + q * .04, d: 3.2, a: p, b: [p[0] + Math.cos(a) * .10, p[1] + .10 + Math.sin(a) * .07], s: .13, c: q % 4, lift: 0, fade: 1 }); } }
      if (Math.abs(pk - lastPk) > .002) puffs = puffs.filter(p => p.s > .9 * hd);  lastPk = pk;     // the scene is being re-framed: what was in the air belongs to the old frame
      puffs = puffs.filter(p => t < p.t0 + p.d);
      for (const p of puffs) { const u = (t - p.t0) / p.d; if (u < 0) continue; const e = 1 - Math.pow(1 - u, 2.2), sz = p.s * (p.low ? .7 + .3 * e : .22 + .95 * e), x = k.mix(p.a[0], p.b[0], e) + .012 * Math.sin(t * 1.3 + p.c * 2), y = k.mix(p.a[1], p.b[1], e) + p.lift * Math.sin(u * Math.PI); put(tC, x - sz / 2, y - sz / 2, sz, sz, p.low ? [C.cs, C.cl] : [C.ds, C.dl], { cut: bit(p.wide ? p.c : 6 + (p.c & 1)), turn: p.low ? .12 * Math.sin(p.c * 5 + 1) : p.wide ? .5 * Math.sin(p.c * 2) : u * .7 + p.c, gone: k.smooth(p.low ? .8 : p.fade ? .35 : .62, 1, u) }); }
      /* ---------- the near sea ---------- */
      const q = pk; sea(1, .000 - .02 * q, .74, .52, .009, C.cs, C.cl, .006); sea(2, -.085 - .14 * q, .84, .62, .020, mixc(C.ns, C.bank, q), mixc(C.nl, C.bk2, q), .009);
      if (q > .002) { sea(3, -.25 + .372 * q, .44, .27, .012, C.bank, mixc(C.bank, C.bk2, .85), .004); other(flat, { cV: C.bank, uAt: [0, 0, f.W, .066 * h * q] }); }
      // a bank of evening cloud comes in from the right, and the day's list is written on it
      if (q > .002 && !tall) { const l = (f.panel[0] - f.panel[2]) / h - .13 + (1 - q) * (A - (f.panel[0] - f.panel[2]) / h + .4); other(flat, { cV: C.bank, uAt: [(l + .60) * h, 0, f.W, h] });
        put(tB, l - .10 + .004 * Math.sin(t * .2), -.02, .78, 1.04, [C.bank, C.bk2], { sway: .010 }); }
      }
      k.blend('over'); k.veil(veil, { cV: [.018, .016, .062], cW: C.bank }); k.blend(null);
    },
  };
})();
