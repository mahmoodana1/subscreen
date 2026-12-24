/* The mythic ambients: Nimbus, Urushi and Leviathan. In these the time is not text over a picture: the digits are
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
  blend(m) { if (!m) { gl.disable(gl.BLEND); return; } gl.enable(gl.BLEND); if (m === 'add') gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
  // geometry whose buffers may be rewritten each frame: attrs is [[name, size], ...], interleaved
  mesh(attrs, data, dynamic) {
    const vao = gl.createVertexArray(), b = gl.createBuffer(), stride = attrs.reduce((s, a) => s + a[1], 0) * 4; let off = 0;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    attrs.forEach(([, n], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
    gl.bindVertexArray(null);
    const M = { vao, b, n: data ? data.length * 4 / stride : 0, names: attrs.map(a => a[0]),
      set(d, count) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); M.n = count ?? d.length * 4 / stride; },
      draw(mode, from = 0, count = M.n) { gl.bindVertexArray(vao); gl.drawArrays(mode ?? gl.TRIANGLES, from, count); gl.bindVertexArray(null); } };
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
  get on() { return ready; },
  // o: { dim, time 'HHMM', next 'HHMM', box: DOMRect of the clock, alpha, panel: DOMRect|null, day }
  frame(dt, o) {
    T += dt; if (!cur) return;
    const now = performance.now();
    if (now - lastDraw < 12) return;                    // a 120 Hz screen gets every other frame
    if (o.dim > .97 && now - lastDraw < 30) return;     // behind another page, half of that again
    const gap = now - lastDraw; lastDraw = now;
    if (o.dim < .5 && gap < 200) {
      slow += (Math.min(gap, 50) - slow) * .03;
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
   A hill gets up and walks. It wades through a sea of clouds with the moon caught in its antlers, and somebody in a red
   cloak rides on its back, smoking a long pipe. The time is what they smoke: each figure is a cloud, and at the turn of
   the minute the old one frays and blows off and the next is puffed into its place. Touch the sky for a puff of your own.

   Everything is painted once, at the start, with one dry brush and one pen, into masks rather than colours: red, green and
   blue say which of a picture's paints goes where. So the same drawing can be mixed again for dawn, noon, dusk and night. */
Myth.themes.nimbus = (() => {
  const VS = `#version 300 es
precision highp float;in vec2 a;out vec2 v;uniform vec2 uRes;uniform vec4 uAt;uniform vec3 uTurnBy;
void main(){v=a;vec2 q=(a-uTurnBy.xy)*uAt.zw;float c=cos(uTurnBy.z),s=sin(uTurnBy.z);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+uTurnBy.xy*uAt.zw+uAt.xy;gl_Position=vec4(q/uRes*2.-1.,0.,1.);}`;
  const FS = `
in vec2 v;out vec4 o;uniform sampler2D uP;uniform vec4 uAt,uCut,uHaze,uEye;uniform vec3 c0,c1,c2,c3,c4;uniform float uBend,uGone,uSway;uniform vec2 uLook;uniform vec4 uFeel;uniform vec2 uDip;uniform float uOnly,uNod;uniform vec3 uLeg;                                             /* uFeel: the shake of the last footfall, the rider's breath, the ember, the swing of the charms */
void main(){
  vec2 q=v;float beat=floor(uT*5.);
  if(uBend!=0.){float n=smoothstep(.30,.95,q.y)*smoothstep(.24,.12,q.x);q.x-=uBend*n;q.y+=uBend*.35*n;}          /* the neck gives, the hill does not */
  /* a leg is fast at the hip: the swing and the lift grow towards the foot */
  if(uLeg.z>0.){float d=1.-q.y;q.x=q.x*2.-.5-uLeg.x*d*d;q.y=1.-d*(1.+uLeg.y*d);}
  float ember=0.;
  if(uBend!=0.){vec2 u=vec2(q.x*2400.,(1.-q.y)*1100.);float dx=(u.x-uDip.x)/230.;u.y-=uDip.y*exp(-dx*dx)*smoothstep(400.,560.,u.x)*smoothstep(980.,700.,u.y);                                                        /* in the drawing's own units, y down */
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
  vec4 t=textureGrad(uP,vec2(uCut.x+q.x*uCut.z,uCut.y+(1.-q.y)*uCut.w),dFdx(v)*uCut.zw*(1.+uLeg.z),dFdy(v)*uCut.zw*(1.+uLeg.z));if(t.a<.004)discard;
  vec3 m=t.rgb/t.a,c=c0;c=mix(c,c1,smoothstep(.2,.8,m.r));c=mix(c,c2,smoothstep(.2,.8,m.g));c=mix(c,c4,smoothstep(.2,.8,min(m.r,m.g)));c=mix(c,c3,smoothstep(.15,.85,m.b));
  if(uEye.w>0.){vec2 e=(q-uEye.xy)*uAt.zw/uAt.w/uEye.z;float d=length((e-uLook)*vec2(1.,1./max(uEye.w,.08)));if(uEye.w>.5)c=mix(c,c2,smoothstep(.40,.30,d));else{float l=length(e*vec2(.95,1.));c=mix(c,c2,smoothstep(1.02,.94,l));c=mix(c,c3,smoothstep(.13,.07,abs(e.y+.22-.28*e.x*e.x))*smoothstep(1.,.9,abs(e.x)));}}
  float a=t.a;if(uGone>0.)a*=smoothstep(uGone*1.25-.12,uGone*1.25+.02,noise(q*9.+uAt.xy*.01)*.7+noise(q*31.)*.3);
  c=mix(c,vec3(1.,.55,.16),step(.45,ember+.3*(noise(px*90.+uT*2.)-.5))*step(.01,ember));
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
  float m=abs(q.x)<.16?1.:turning(q.x),al=0.;vec3 c=cL;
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

  const SKIN = [.95, .70, .56], ONE = [0, 0, 1, 1], MID = [.5, .5], NIL = [0, 0];
  // which figures are on the move: the page tells us only how far along each is
  const moved = [0, 0, 0, 0]; let movedAt = -1; const clockChanged = (f, i, since) => { if (since < movedAt || since < .1) moved.fill(0); movedAt = since; if (f.morph[i] < 1) moved[i] = 1; return moved[i]; };
  let P, sky, fig, breath, veil, flat, quad, tC, tH, tL, tM, tB, C = null, puffs = [], idleAt = 6, stepAt = 0, lastPk = 0, seen = -99, tapSeen = -99, walk = 0, look = [0, 0];
  return {
    font: '400 $px "Macondo"', gap: -.06, colonGap: .30, morphTime: 5.6, stagger: .55, glyph,
    digits(k, d, s) { write(s, k.xs); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const [dy, r, a] of [[-.15, .066, .4], [.17, .074, -.3]]) { x.beginPath(); x.ellipse(cx + dy * 8, cy + dy * h, r * h * 1.12, r * h * .92, a, 0, TAU); x.fill(); } },
    async init(k) {
      const g = k.gl; P = k.program(VS, FS); sky = k.quad(SKY); fig = k.quad('\n#define WRITE\n' + FIG) || k.quad(FIG); breath = k.quad(BREATH); veil = k.quad(VEIL); flat = k.quad(FLAT); if (!P || !sky || !fig || !breath || !veil || !flat) throw new Error('nimbus');
      quad = k.mesh([['a', 2]], new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]));
      const load = c => { const t = k.tex(0, 0, { mip: true }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); return t; };
      // the pictures were painted beforehand (see paint below): on an old phone the painting alone took far too long
      const pic = async n => { const i = new Image(); i.src = 'nimbus/' + n + '.webp'; await i.decode(); return i; };
      for (const [n, set] of [['clouds', t => tC = t], ['hill', t => tH = t], ['leg', t => tL = t], ['moon', t => tM = t], ['bank', t => tB = t]]) { set(load(await pic(n))); await new Promise(go => setTimeout(go, 30)); }
    },
    // run by hand after changing a drawing; its canvases are saved as web/nimbus/*.webp
    paint() { const all = g => { let s; while (!(s = g.next()).done); return s.value; }; return { clouds: all(heavens()), hill: all(hill()), leg: leg(), moon: moon(), bank: all(bank()) }; },
    enter() { C = null; puffs = []; stepAt = 0; idleAt = 0; },
    frame(k, f) {
      const t = f.t, h = f.H, A = f.W / h, pk = k.smooth(0, 1, f.pk), want = DAY[f.day.key] || DAY.isha, nxt = DAY[f.day.next] || want, near = f.day.p > .85 ? (f.day.p - .85) / .15 * .5 : 0;
      const goal = {}; for (const n in want) goal[n] = want[n].map((v, i) => k.mix(v, nxt[n][i], near));
      if (!C) C = goal; else for (const n in goal) C[n] = C[n].map((v, i) => v + (goal[n][i] - v) * Math.min(1, f.dt * .5));
      k.into(null); k.blend(null); k.use(sky, { s0: C.s0, s1: C.s1, s2: C.s2, sF: C.sF, uGo: t * .012, uStar: C.st[0] }); k.fill();
      if (f.dim < .995) {
      k.blend('over');
      const no = [0, 0, 0, 0];
      // everything is placed in screen heights, from the lower left
      // there are some seventy pieces, so only what differs from the last one is sent
      const g = k.gl, u = P.u; let open = false, was = {};
      const send = (n, v) => { const s = was[n]; if (s && s.length === v.length && s.every((e, i) => e === v[i])) return; was[n] = v; g['uniform' + v.length + 'fv'](u[n], v); };
      const put = (tex, x, y, w, hh, cols, o = {}) => {
        if (x > A + .1 || x + w < -.1 || y > 1.1 || y + hh < -.1) return;
        if (!open) { k.use(P, { uP: tex }); open = true; was = { tex }; } else if (was.tex !== tex) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, was.tex = tex); }
        send('uAt', [x * h, y * h, w * h, hh * h]); send('uCut', o.cut || ONE); send('uTurnBy', [...(o.pivot || MID), o.turn || 0]); send('c0', cols[0]); send('c1', cols[1]); send('c2', cols[2] || cols[1]); send('c3', cols[3] || cols[0]); send('c4', C.red);
        send('uHaze', o.haze || no); send('uEye', o.eye || no); send('uLook', o.look || NIL); send('uBend', [o.bend || 0]); send('uGone', [o.gone || 0]); send('uSway', [o.sway || 0]); send('uFeel', o.feel || no); send('uOnly', [o.only || 0]); send('uNod', [o.nod || 0]); send('uLeg', o.leg || [0, 0, 0]); send('uDip', o.dip || NIL); quad.draw(); };
      const other = (Q, v) => { open = false; k.use(Q, v); k.fill(); };
      const cell = i => [i * .25 + .001, .001, .248, .123], heap = i => [(i & 1) * .5 + .001, .501 + (i >> 1) * .25, .498, .248], bit = i => [i * .125 + .001, .126, .123, .123], hz = (c, a) => [...c, a];
      const tall = A < 1, base = 0;
      // it pushes off, glides, and settles: the clouds go by at the pace of its feet. a foot comes down twice in a stride,
      // and what is on its back feels it a moment later
      const step = t * .46, ground = t - .62 * Math.sin(step * 2 + .6), fell = ((step / Math.PI + .5) % 1) * Math.PI / .46, jolt = fell > .12 ? Math.exp(-(fell - .12) * 1.5) * Math.sin((fell - .12) * 7) : 0;
      const dip = [Math.floor(step / Math.PI + .5) & 1 ? 600 + 560 * Math.max(0, fell - .3) : 1860 - 560 * Math.max(0, fell - .3), 34 * Math.sin(Math.pow(Math.min(1, fell / 3.2), .6) * Math.PI)], sag = u => { const d = (u - dip[0]) / 230; return dip[1] * Math.exp(-d * d); };
      const wake = Math.max(0, fell - .25), press = Math.exp(-wake * .9) * Math.sin(wake * 2.6) * Math.min(1, wake * 4), down = Math.floor(step / Math.PI + .5) & 1 ? 660 : 1740;
      const swing = .55 * Math.sin(step * 2 - 1.3) + Math.exp(-fell * .7) * Math.sin(fell * 3.4) * .8;
      // the rider breathes; before the minute turns the chest fills and the bowl glows, and then it is let go
      const now = new Date(), left = 60 - now.getSeconds() - now.getMilliseconds() / 1000, draw_ = k.smooth(3.2, .5, left) * (left < 3.4 ? 1 : 0), out = f.turn >= 0 && f.turn < 3.2 ? 1 - k.smooth(.1, 3.2, f.turn) : 0;
      const breath_ = .14 * Math.sin(t * 1.05) + (draw_ > 0 ? draw_ : f.turn >= 0 && f.turn < 6 ? Math.cos(Math.min(1, f.turn / 2.4) * Math.PI) * .72 + .28 - .44 * k.smooth(2.4, 6, f.turn) * -1 : 0), feel = [jolt, breath_, Math.max(draw_, out * .8, .34 * Math.max(0, Math.sin(t * 1.05 - .4))), swing];
      const nod = .022 * Math.sin(t * 1.05 - .7) + .085 * draw_ + (f.turn >= 0 && f.turn < 7 ? .085 * (1 - k.smooth(0, .5, f.turn)) + .20 * k.smooth(.05, .9, f.turn) * (1 - k.smooth(1.7, 4.4, f.turn)) - .05 * Math.sin(Math.PI * k.smooth(3.6, 7, f.turn)) : 0);
      // a long way off, the sea begins
      const sea = (row, low, w, sp, speed, cs, cl, bob) => { const off = ground * speed, n0 = Math.floor(-off / sp) - 2, n = Math.ceil((A + w) / sp) + 3; other(flat, { cV: cs, uAt: [0, 0, f.W, Math.max(0, (low - w * .085) * h)] });
        for (let i = 0; i < n; i++) { const id = n0 + i; let j = ((id + row) % 4 + 4) % 4; if (row === 3) j |= 1; const z = w * [1, .82, 1.20, .74, 1.06, .9, 1.12][((id * 3 + row) % 7 + 7) % 7]; put(tC, id * sp + off, low - z * .13 + bob * Math.sin(t * .35 + id * 1.9) + (row === 1 || row === 2 ? shove(id * sp + off + z * .5) : 0), z, z * .5, [cs, cl], { cut: heap(j) }); } };
      const mixc = (a, b, q) => a.map((v, i) => k.mix(v, b[i], q));
      sea(0, .165 - .02 * pk, .74, .50, .0035, C.fs, C.fl, .003);
      sea(4, .075 - .02 * pk, .50, .36, .0060, mixc(C.fs, C.cs, .45), mixc(C.fl, C.cl, .4), .004);
      // the hill: near and huge when the clock is alone, far off when there are things to read
      const S = tall ? .175 : k.mix(1, .290, pk), hx = tall ? A * .5 - .205 : k.mix(.03, A * .355, pk), hy = tall ? .15 : k.mix(-.028, .110, pk), heave = (.0100 * Math.sin(step * 2) - .0035 * jolt) * S;
      const cols = [C.hide, C.moss, C.bone, C.ink], hz1 = hz(C.s2, .10 * pk), X = u => hx + u / 1000 * S, Y = u => hy + heave + (1000 - u) / 1000 * S;
      const shove = x => { const d = (x - X(down)) / (.42 * S); const e = Math.min(Math.abs(x - X(700)), Math.abs(x - X(1750))) / (.26 * S); return -.030 * S * press * Math.exp(-d * d) - .062 * S * Math.exp(-e * e); };
      // the ring of cloud a leg stands in: some behind it, some in front
      const collar = (u, ph, front) => { const a = Math.sin(step + ph) * .19, up = Math.max(0, Math.cos(step + ph)), x = X(u + 110) + a * .30 * S, y = k.mix(.082, .128, pk) - up * .012 * S, hit = down === (u < 1000 ? 660 : 1740) ? press : 0;
        for (const [o, z, l, c] of front ? [[-.060, .200, -.040, 0], [.075, .165, -.044, 1], [.010, .150, -.056, 0]] : [[.070, .165, .016, 1], [-.080, .120, .012, 0]]) put(tC, x + (o * (1 + .7 * hit) - z * .5) * S, y + (l + .026 * hit - z * .5) * S, z * S, z * S * (1 + .10 * hit), [C.cs, C.cl], { cut: bit(6 + c), turn: .10 * Math.sin(u + o * 50) }); };
      const stride = (u, ph, far, top = 792) => { const up = Math.max(0, Math.cos(step + ph)); const w = far ? .36 : .44; put(tL, X(u + 110) - w / 2 * S, Y(top + .51 * sag(u)) - .44 * S, w * S, .44 * S, far ? cols.map(c => mixc(c, C.ink, .30)) : cols, { leg: [.54 * Math.sin(step + ph), .30 * up, 1], haze: hz1 }); };
      stride(830, 1.9, 1, 806); stride(1890, 4.6, 1, 846);
      const bend = .0085 * Math.sin(step - .9) + .003 * Math.sin(t * .31), my = Y(126) - .003 * jolt * S, mx = X(206) + bend * BW / 1000 * S;
      // it looks where the smoke goes, and blinks when it feels like it
      const since = f.turn, busy = since < 6 && since > 0, bl = (t * .13) % 1, lid = bl > .985 || (bl > .95 && bl < .962) ? 0 : 1, L = draw_ > .1 ? [.36, -.10] : busy ? [.30, .20] : [.24 * Math.sin(Math.floor(t * .16) * 2.7), .12 * Math.sin(Math.floor(t * .16) * 1.3)]; look = look.map((v, i) => v + (L[i] - v) * Math.min(1, f.dt * 3));
      put(tH, hx, hy + heave - .1 * S, BW / 1000 * S, BH / 1000 * S, cols, { bend: bend || .0001, haze: hz1, feel, nod, dip, eye: [158 / BW, 1 - 304 / BH, .0245, lid ? 1 : .09], look });
      const lag = fell > .45 ? Math.exp(-(fell - .45) * 1.1) * Math.sin((fell - .45) * 4.2) : 0;
      put(tM, mx + (.011 * Math.sin(step - 1.6) + .006) * S - .129 * S - .0025 * jolt * S, my - .129 * S, .258 * S, .258 * S, [C.crat, C.moon], { turn: -.24 * Math.sin(step - 1.6) - .06 * lag });
      g.enable(g.SCISSOR_TEST); g.scissor(Math.max(0, Math.floor((hx - .03 * S) * h)), Math.floor((Y(310) - .02 * S) * h), Math.ceil(.50 * S * h), Math.ceil(.50 * S * h));
      put(tH, hx, hy + heave - .1 * S, BW / 1000 * S, BH / 1000 * S, cols, { bend: bend || .0001, haze: hz1, feel, nod, dip, only: 1, eye: [158 / BW, 1 - 304 / BH, .0245, lid ? 1 : .09], look });
      g.disable(g.SCISSOR_TEST);
      const near_ = pk < .5; if (near_) { collar(588, 0, 0); collar(1640, 2.8, 0); } stride(588, 0, 0); stride(1640, 2.8, 0); if (near_) { collar(588, 0, 1); collar(1640, 2.8, 1); }
      [[996, .098, 0, 0], [1066, .072, 2.1, 0], [1132, .092, 4, 1], [1468, .080, 5.2, 0]].forEach(([u, s, o, flip]) => { const c = since > .5 + o * .22 && since < 5.5 + o * .3 || Math.sin(t * .21 + o * 2.3) > .72 ? 1 : 0, z = s * S, hop = -.004 * jolt * S, nib = c ? 0 : .03 * Math.sin(t * 2.6 + o) * (Math.sin(t * .37 + o) > 0 ? 1 : 0); put(tC, X(u) - z / 2, Y(ridge(u) + 9 + sag(u)) - z * .175 + hop, z, z, [C.ink, SKIN, C.bone, C.ink], { cut: flip ? (([a, b, w, v]) => [a + w, b, -w, v])(bit(4 + c)) : bit(4 + c), haze: hz1, turn: flip ? -nib : nib, pivot: [flip ? .4 : .6, .24] }); });
      other(fig, { cL: C.dl, cS: C.ds, cI: C.s1, uPath: PATH, uXs: k.xs });
      /* ---------- smoke ---------- */
      const bx = BOWL[0] - 1968, by = BOWL[1] - 540, bowl = [X(1968 + Math.cos(nod) * bx - Math.sin(nod) * by), Y(540 + Math.sin(nod) * bx + Math.cos(nod) * by)], F = f.box, slot = i => [(F[0] + k.xs[i] * F[2]) / h, F[1] / h], hd = F[2] / h;
      const from = [0, 1, 2, 3].filter(i => clockChanged(f, i, since)); if (busy) from.slice(-1).forEach(i => { const u = since - (3 - i) * .55, at = nib(i, Math.min(1, Math.max(0, (f.morph[i] - .30) / .66 * 1.12 - .04))), tip = [F[0] / h + at[0] * hd, F[1] / h + at[1] * hd]; if (u > -.3 && u < 5.8) other(breath, { cL: C.dl, cS: C.ds, uWay: [bowl[0], bowl[1], tip[0], tip[1]], uGoing: [(u - .05) * .72, (u - 4.1) * 1.1, i * 2.2] }); });
      if (since >= 0 && since < 1 && Math.abs(seen - (t - since)) > 2) { seen = t - since; from.forEach(i => { const s = slot(i); for (let q = 0; q < 4; q++) puffs.push({ t0: t + (3 - i) * .55 + (i < from[from.length - 1] ? .5 : 1.1) + q * .3, d: 3.4, a: [s[0] + ((Math.random() - .5) * .3 + (i < from[from.length - 1] ? .55 : 0)) * hd, s[1] + (Math.random() - .6) * .7 * hd], b: [s[0] - (.35 + .3 * Math.random()) * hd, s[1] + (.35 + .4 * Math.random()) * hd], s: hd * (.4 + .3 * Math.random()), c: q, lift: 0, fade: 1, wide: 1 }); }); }
      if (fell < .5 && t - stepAt > 2) { stepAt = t; const u = Math.floor(step / Math.PI + .5) & 1 ? 660 : 1740, a = [X(u), k.mix(.13, .15, pk)]; for (const [o, z, l, w, c] of [[.045, .215, .070, 0, 0], [-.060, .125, .050, .14, 1], [.135, .085, .035, .24, 0]]) puffs.push({ t0: t + w, d: 3.6, a: [a[0] + o * .4 * S, a[1] - .15 * S], b: [a[0] + (o * 1.4 + .09) * S, a[1] - .135 * S], s: z * S, c, lift: l * S, fade: 1, low: 1 }); }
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
      k.blend('over'); k.use(veil, { cV: [.018, .016, .062], cW: C.bank }); k.fill(); k.blend(null);
    },
  };
})();

/* ================= Urushi: metal =================
   The lid of a writing box, in the manner of Korin. Maki-e means "sprinkled picture": a figure is drawn in wet lacquer
   and gold powder is dusted on before it dries. So that is how the time is made here. The hares are nami-usagi, the ones
   that run over the waves toward the moon. Every minute one of them comes bounding along the tops of the figures and
   knocks the old gold off; the new figure is drawn, dark red and wet, stands a moment like that, and then the powder
   comes down and takes. Everything lies flat, nothing shines by itself, and the sea was never finished: past its edge
   there is only the red underdrawing. */
Myth.themes.urushi = (() => {
  const GOLD = `
const vec3 KIN=vec3(.86,.655,.335),AOKIN=vec3(.68,.635,.385),TIN=vec3(.47,.475,.46),SHU=vec3(.80,.165,.075),WET=vec3(.270,.052,.030);
/* the one reflection that slides over the lid */
float lampAt(vec2 px){vec2 q=(px-uRes*.5)/uRes.y;float a=q.x*.94+q.y*.52-1.25*sin(uT*.085);return exp(-a*a*3.2);}
/* powder: how much of this point is covered at density d. Coarse filings and fine ones, never the same size twice */
float powder(vec2 px,float d,out float tone){float K=uRes.y/620.;vec2 aq=rot(.4)*px/(1.75*K),bq=rot(-.7)*px/(3.1*K),a=floor(aq),b=floor(bq),ja=hash2(a+3.)-.5,jb=hash2(b+5.)-.5;float ha=hash(a),hb=hash(b+9.),la_=length(fract(aq)-.5-.25*ja),lb=length((fract(bq)-.5-.35*jb)*vec2(1.,1.+.7*ha));
  float ra=.30+.22*hash(a+5.),rb=.20+.26*hash(b+7.),gb=step(hb,d*d*.55)*smoothstep(rb+.14,rb-.14,lb),lo=max(step(ha,d)*smoothstep(ra+.26,ra-.16,la_),gb),hi=1.-step(d,ha)*smoothstep(ra+.34,ra-.06,la_)*(1.-gb);
  tone=.93+.12*hash(a+31.);tone=mix(tone,1.10,step(hb,d*.05));return step(.004,d)*max(mix(lo,hi,smoothstep(.40,.72,d)),step(.985,d));}
/* cut flakes among the dust: few, larger, never square */
float flake(vec2 px,float d){float K=uRes.y/620.;vec2 g=rot(1.1)*px/(4.6*K),i=floor(g),h=hash2(i+77.),f=rot(h.x*6.)*(fract(g)-.3-.4*h);return step(hash(i+81.),d)*smoothstep(.02,-.06,max(abs(f.x)*(.9+1.3*h.y)+.3*f.y,abs(f.y))-.12-.16*h.y);}
`;
  let ground, front, hare, sq, art = null, wave = null;
  const CW = 320, CH = 256, RUN = 12;                       // one drawing in the sheet, and how many make a bound

  /* the hare, drawn as a hand puppet: a spine, a head, ears and legs, posed four times and turned between those poses */
  const POSE = {
    fly:   { sp: [[96, 128, 40], [146, 116, 33], [200, 118, 31], [230, 100, 19], [250, 91, 20], [274, 99, 11]], ear: [[242, 78], [214, 58], [180, 56]], hind: [[92, 134, 25], [58, 146, 14], [34, 158, 8], [4, 156, 5]], fore: [[204, 132, 17], [240, 142, 9], [282, 138, 5]] },
    land:  { sp: [[92, 108, 40], [144, 104, 33], [198, 122, 31], [226, 114, 19], [246, 108, 20], [269, 118, 11]], ear: [[238, 94], [214, 66], [184, 52]], hind: [[88, 116, 25], [62, 142, 14], [44, 128, 8], [18, 138, 5]], fore: [[202, 136, 17], [222, 170, 9], [240, 208, 5]] },
    fold:  { sp: [[122, 112, 41], [156, 98, 34], [196, 114, 31], [222, 104, 19], [242, 96, 20], [265, 104, 11]], ear: [[234, 82], [222, 48], [200, 22]], hind: [[124, 126, 25], [158, 152, 14], [176, 172, 8], [222, 190, 5]], fore: [[196, 132, 17], [186, 164, 9], [156, 186, 5]] },
    push:  { sp: [[102, 134, 40], [148, 110, 33], [198, 98, 31], [224, 78, 19], [243, 68, 20], [267, 75, 11]], ear: [[234, 54], [214, 28], [186, 14]], hind: [[102, 144, 25], [120, 178, 14], [92, 196, 8], [70, 214, 5]], fore: [[204, 110, 17], [232, 130, 9], [214, 152, 5]] },
    sit:   { sp: [[108, 172, 47], [138, 150, 45], [168, 140, 34], [190, 120, 21], [207, 106, 21], [231, 114, 11]], ear: [[196, 90], [168, 70], [128, 62]], hind: [[112, 186, 29], [146, 205, 13], [128, 214, 8], [172, 216, 6]], fore: [[180, 152, 16], [188, 186, 9], [200, 216, 5]] },
    alert: { sp: [[108, 172, 47], [135, 148, 44], [161, 130, 33], [179, 104, 21], [194, 84, 21], [218, 91, 11]], ear: [[183, 68], [160, 40], [130, 18]], hind: [[112, 186, 29], [146, 205, 13], [128, 214, 8], [172, 216, 6]], fore: [[174, 144, 16], [184, 182, 9], [195, 216, 5]] },
  };
  const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, a[k].map((p, i) => p.map((v, j) => v + (b[k][i][j] - v) * t))]));
  function sheet() {
    const c = document.createElement('canvas'); c.width = CW * 4; c.height = CH * 4; const x = c.getContext('2d', { willReadFrequently: true }); x.lineJoin = x.lineCap = 'round';
    // red: metal; green: how far along the animal; what is black inside it was scratched out with a needle
    const path = (pts, n = 14) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < n; j++) { const t = j / n, u = t * t, w = u * t; o.push(p1.map((_, k) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * w))); } } o.push(pts[pts.length - 1]); return o; };
    const blob = (pts, col, grow = 0) => { x.fillStyle = col; for (const [a, b, r] of path(pts)) { x.beginPath(); x.arc(a, b, Math.max(.5, r + grow), 0, 7); x.fill(); } };
    const scratch = (pts, w0) => { const o = path(pts, 8); x.strokeStyle = '#000'; for (let i = 1; i < o.length; i++) { const t = i / o.length; x.lineWidth = w0 * (1 - .8 * Math.abs(t * 2 - .7)); if (x.lineWidth < .4) continue; x.beginPath(); x.moveTo(o[i - 1][0], o[i - 1][1]); x.lineTo(o[i][0], o[i][1]); x.stroke(); } };
    const G = '#f00', D = '#900';
    const draw = (P, seat) => {
      const { sp, ear, hind, fore } = P, off = (L, dx, dy) => L.map(([a, b, r], i) => [a + dx * (i / (L.length - 1) + .25), b + dy * i / (L.length - 1), r * .92]);
      const e1 = [[ear[0][0], ear[0][1], 7], [ear[1][0], ear[1][1], 10.5], [ear[2][0], ear[2][1], 2.5]], e2 = [[ear[0][0] + 5, ear[0][1] - 1, 6], [ear[1][0] + 17, ear[1][1] - 5, 9.5], [ear[2][0] + 24, ear[2][1] - 1, 2.5]];
      const parts = [[off(hind, seat ? 16 : 26, seat ? 0 : -9), D], [off(fore, seat ? 13 : 24, seat ? 0 : -8), D], [e2, D]];
      for (const [q, col] of parts) { blob(q, '#000', 4); blob(q, col); }
      const tl = sp[0], tail = seat ? [[tl[0] - tl[2] * .85, tl[1] + tl[2] * .30, 11], [tl[0] - tl[2] * 1.18, tl[1] + tl[2] * .22, 10], [tl[0] - tl[2] * 1.36, tl[1] - tl[2] * .02, 3]] : [[tl[0] - tl[2] * .80, tl[1] - tl[2] * .30, 10], [tl[0] - tl[2] * 1.22, tl[1] - tl[2] * .50, 9], [tl[0] - tl[2] * 1.40, tl[1] - tl[2] * .72, 2]];
      blob(tail, G); blob(sp, G); blob(e1, '#000', 3.5); blob(e1, G); blob(hind, G); blob(fore, G);
      // the needle: haunch, shoulder, the fold of the neck, inside of the ear, a few hairs, the eye
      const [hx, hy, hr] = sp[0]; scratch([[hx + hr * .15, hy - hr * .72], [hx + hr * .92, hy - hr * .15], [hx + hr * .70, hy + hr * .72], [hx + hr * .05, hy + hr * .95]], 5);
      const [cx, cy, cr] = sp[2]; scratch([[cx + cr * .25, cy - cr * .5], [cx - cr * .45, cy + cr * .05], [cx - cr * .05, cy + cr * .75]], 4);
      const [nx, ny, nr] = sp[3]; scratch([[nx - nr * .2, ny - nr * .6], [nx + nr * .2, ny + nr * .1], [nx + nr * .1, ny + nr * .9]], 3);
      scratch([[ear[0][0], ear[0][1]], [ear[1][0] + 1, ear[1][1]], [ear[2][0] + 2, ear[2][1] + 5]], 4.5);
      const [mx, my, mr] = sp[1]; for (let i = 1; i < 6; i += 2) { const t = i / 6, a = hx + (cx - hx) * (.28 + .56 * t), b = hy + (cy - hy) * (.28 + .56 * t) - mr * (.62 - .3 * (i % 3) * .5); scratch([[a, b], [a - 8, b + 2], [a - 17, b + 6]], 2.8); }
      const [ex, ey] = sp[4]; x.fillStyle = '#000'; x.beginPath(); x.ellipse(ex + 5, ey - 4, 5.2, 4.4, 0, 0, 7); x.fill(); x.fillStyle = '#00f'; x.beginPath(); x.arc(ex + 5.5, ey - 4, 2.5, 0, 7); x.fill();
      const [zx, zy] = sp[5]; scratch([[zx + 7, zy + 1], [zx - 1, zy + 5], [zx - 9, zy + 4]], 2.6);
    };
    const K = [POSE.push, POSE.fly, POSE.land, POSE.fold, POSE.push], at = [0, .34, .62, .84, 1];
    for (let i = 0; i < 16; i++) { x.save(); x.translate((i % 4) * CW, (i / 4 | 0) * CH); x.beginPath(); x.rect(0, 0, CW, CH); x.clip(); x.translate(12, 18);
      if (i < RUN) { const t = i / RUN; let j = 0; while (t >= at[j + 1]) j++; draw(blend(K[j], K[j + 1], (t - at[j]) / (at[j + 1] - at[j])), 0); }
else sitter(x, ...[[-.26, 0, 0, .04], [-.40, -2, -4, .20], [-.22, 0, 0, -.10], [.20, 4, 5, -.16]][i - RUN], G, D, [.34, .16, .62, .30][i - RUN]); x.restore(); }
    return c;
  }
  // the one that sits: a single swelling line for the back, long ears, and only the lines that are needed
  function sitter(x, rot, dx, dy, ears, G, D, cock = .30) { x.translate(22, 26); x.scale(.90, .90);
    const P = (d, col, w = 0) => { const q = new Path2D(d); if (w) { x.lineWidth = w; x.strokeStyle = col; x.stroke(q); } else { x.fillStyle = col; x.fill(q); } };
    const hair = (a, b, c, d, bend, w) => { for (let i = 0; i < 12; i++) { const t = i / 12, u = (i + 1) / 12, at = s => [a + (c - a) * s - (d - b) * bend * s * (1 - s), b + (d - b) * s + (c - a) * bend * s * (1 - s)]; x.strokeStyle = '#000'; x.lineWidth = Math.max(.5, w * Math.sin(Math.PI * Math.min(1, u * .8 + .12))); x.beginPath(); x.moveTo(...at(t)); x.lineTo(...at(u)); x.stroke(); } };
    P('M40 196 C26 194 14 184 14 172 C18 164 32 168 46 180Z', G);
    P('M196 128 C204 152 214 178 222 202 C230 206 240 208 241 216 L214 217 C202 196 190 170 180 146Z', D);                                   // the far foreleg
    P('M188 62 C172 78 146 88 116 98 C72 112 34 142 32 184 C32 200 38 212 50 217 C92 221 134 220 172 218 C182 217 184 208 174 204 C166 201 158 201 152 201 C164 192 174 180 181 168 C186 184 191 200 194 212 C200 219 214 219 223 217 C224 209 216 205 209 203 C205 184 206 162 214 142 C224 122 230 104 222 84Z', G);
    x.save(); x.translate(204 + dx, 84 + dy); x.rotate(rot); x.translate(-204, -84);
    for (const far of [1, 0]) { x.save(); x.translate(204, 62); x.rotate(ears + far * cock); x.translate(-204, -62); const e = 'M210 60 C194 34 158 8 104 2 C98 2 97 6 101 10 C122 36 158 62 194 74Z'; if (!far) P(e, '#000', 7); P(e, far ? D : G); if (!far) { hair(194, 62, 124, 14, -.16, 5); hair(186, 64, 142, 34, -.12, 2.4); } x.restore(); }
    P('M184 78 C186 58 204 46 224 49 C240 51 254 62 266 74 C273 81 272 90 263 93 C252 96 244 102 232 108 C216 114 196 108 188 96 C185 90 184 84 184 78Z', G);
    hair(269, 83, 258, 86, .1, 2.6); hair(214, 104, 204, 88, .3, 3); hair(196, 100, 192, 84, .2, 2); hair(236, 94, 222, 98, .15, 1.8); hair(238, 89, 226, 91, .1, 1.6);
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(233, 70, 8, 5, .35, 0, 7); x.fill(); x.fillStyle = G; x.beginPath(); x.arc(235.5, 68, 1.7, 0, 7); x.fill(); x.restore();
    // needle work: the thigh in one pull, then hairs laid the way the coat lies, close at the back and none on the belly
    hair(158, 200, 74, 148, .50, 6); hair(76, 150, 52, 176, -.25, 3); hair(181, 168, 190, 134, .22, 4.4);
    for (const [a, b, l, g] of [[168, 84, 40, 2.66], [142, 98, 34, 2.68], [118, 104, 38, 2.60], [92, 121, 30, 2.42], [66, 136, 34, 2.10], [212, 116, 30, 1.92]]) hair(a, b, a + Math.cos(g) * l, b + Math.sin(g) * l, .12, 3.2);
  }
  // one great wave, after Korin: strands drawn from the foot up over the back to the lip, and the lip breaking into claws
  function breaker() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 512; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
    const A = [[700, 530], [640, 370], [574, 214], [474, 100], [352, 50], [232, 78], [150, 176]], B = [[10, 512], [176, 474], [312, 398], [378, 290], [362, 214], [312, 186], [250, 214]];
    const strand = k => { const q = A.map((a, i) => { const e = Math.pow(k, 1 + .25 * Math.sin(i * 1.7)); return [a[0] + (B[i][0] - a[0]) * e, a[1] + (B[i][1] - a[1]) * e]; }), o = []; for (let i = 0; i < q.length - 1; i++) { const p0 = q[Math.max(0, i - 1)], p1 = q[i], p2 = q[i + 1], p3 = q[Math.min(q.length - 1, i + 2)]; for (let j = 0; j < 16; j++) { const t = j / 16, u = t * t, w = u * t; o.push([0, 1].map(n => .5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * u + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * w))); } } o.push(q[q.length - 1]); return o; };
    const a = strand(0), b = strand(1); x.fillStyle = '#400'; x.beginPath(); [...a, ...b.slice().reverse()].forEach(([m, n], i) => i ? x.lineTo(m, n) : x.moveTo(m, n)); x.fill();
    const pull = (o, w, s0, s1) => { x.strokeStyle = '#f00'; for (let i = Math.max(1, s0 * o.length | 0); i < o.length * s1; i++) { const t = (i / o.length - s0) / (s1 - s0); x.lineWidth = Math.max(.8, w * (.18 + Math.pow(Math.sin(Math.PI * Math.min(1, t * .9 + .06)), .8)) * (1 + .22 * Math.sin(i * .33 + w))); x.beginPath(); x.moveTo(...o[i - 1]); x.lineTo(...o[i]); x.stroke(); } };
    // one heavy line over the back; under it the strands start thick at the shoulder and run out to a hair in the foot
    [[0, 30, .0, 1], [.15, 5, .22, .97], [.25, 15, .16, .97], [.37, 3.5, .10, .9], [.47, 11, .24, .97], [.57, 3, .2, .8], [.66, 7.5, .06, .97], [.76, 2.5, .30, .9], [.85, 5, .12, .95], [1, 13, .04, 1]].forEach(([k, w, s, e]) => pull(strand(k), w, s, e));
    // the lip breaks into foam as Korin has it: ribs that run on past the edge, swell, and roll up on themselves
    const foam = (k, at, tw, l, w, roll) => { const o = strand(k), e = Math.min(o.length - 2, at * o.length | 0), N = 60, q = [o[e]], ws = [w * .22]; let a = Math.atan2(o[e + 1][1] - o[e - 2][1], o[e + 1][0] - o[e - 2][0]) + tw, [m, n] = o[e];
      for (let s = 1; s <= N; s++) { const t = s / N; a -= (.35 + roll * Math.pow(Math.max(0, t - .28), .85) * 1.9) / N; const st = l / N * (1.25 - .80 * t); m += Math.cos(a) * st; n += Math.sin(a) * st; q.push([m, n]); ws.push(w * (.22 + .78 * Math.pow(Math.min(1, t / .46), 1.3)) * (t > .62 ? 1 - .72 * (t - .62) / .38 : 1)); }
      for (const [col, g] of [['#000', 9], ['#f00', 0]]) { x.strokeStyle = col; for (let s = 1; s <= N; s++) { if (g && s < 9) continue; x.lineWidth = ws[s] + g; x.beginPath(); x.moveTo(...q[s - 1]); x.lineTo(...q[s]); x.stroke(); } } };
    for (const c of [[.80, .985, .10, 62, 7, 6.6], [1, .95, -.1, 40, 5, 6.6], [.56, .985, .30, 132, 23, 6.2], [.0, .84, .30, 96, 11, 6.4], [.22, .985, .62, 236, 41, 5.9], [.40, .985, .15, 56, 7, 6.6], [.66, .985, .05, 44, 5, 6.7], [.04, .985, .85, 172, 28, 6.1], [.12, .985, .20, 52, 6, 6.6]]) foam(...c);
    return c;
  }
  // the ten figures as they are written: strokes of [x, y, width], in figure heights. Loaded where the brush lands, thin where it is dragged, dry where it leaves
  const FIG = [
    [[[.08, -.44, .05], [-.10, -.43, .11], [-.25, -.16, .155], [-.26, .15, .15], [-.12, .41, .09], [.06, .45, .06], [.22, .28, .11], [.27, .0, .145], [.20, -.29, .10], [.05, -.45, .05], [-.05, -.48, .03]]],
    [[[-.17, -.27, .03], [-.06, -.35, .09], [.04, -.45, .12]], [[.04, -.44, .12], [.03, -.2, .16], [.0, .18, .145], [-.01, .40, .18], [.01, .47, .11]]],
    [[[-.23, -.22, .16], [-.20, -.35, .11], [-.03, -.45, .085], [.16, -.38, .14], [.20, -.18, .165], [.06, .08, .12], [-.14, .29, .07], [-.28, .41, .06]], [[-.28, .42, .07], [-.11, .36, .10], [.09, .41, .17], [.24, .42, .12], [.32, .30, .025]]],
    [[[-.22, -.31, .15], [-.08, -.44, .08], [.11, -.41, .13], [.17, -.25, .145], [.05, -.08, .08], [-.08, -.02, .04]], [[-.06, -.04, .05], [.13, .01, .11], [.23, .19, .17], [.13, .40, .12], [-.06, .46, .075], [-.21, .37, .14], [-.23, .30, .11]]],
    [[[.09, -.47, .12], [-.05, -.20, .10], [-.29, .13, .065], [-.31, .17, .07]], [[-.31, .17, .07], [.0, .15, .10], [.28, .11, .15], [.35, .07, .04]], [[.13, -.20, .09], [.12, .08, .165], [.10, .36, .15], [.07, .50, .05]]],
    [[[-.13, -.42, .12], [-.17, -.20, .085], [-.20, -.03, .05]], [[-.20, -.04, .05], [-.02, -.13, .09], [.17, -.03, .155], [.21, .18, .165], [.09, .39, .11], [-.08, .46, .07], [-.23, .36, .15]], [[-.14, -.42, .09], [.05, -.40, .10], [.22, -.44, .15], [.31, -.51, .03]]],
    [[[.20, -.48, .035], [.0, -.35, .10], [-.21, -.05, .16], [-.24, .20, .15], [-.10, .43, .085], [.09, .43, .09], [.22, .21, .15], [.13, .02, .10], [-.04, .01, .06], [-.19, .14, .035]]],
    [[[-.27, -.30, .10], [-.23, -.41, .12], [-.03, -.39, .085], [.24, -.43, .13], [.25, -.38, .09], [.11, -.12, .09], [-.01, .15, .14], [-.05, .39, .175], [-.03, .47, .11]]],
    [[[.19, -.31, .12], [.05, -.45, .07], [-.15, -.36, .13], [-.13, -.18, .13], [.06, -.02, .14], [.21, .18, .155], [.11, .41, .10], [-.08, .45, .07], [-.23, .27, .13], [-.11, .06, .07], [.10, -.12, .05], [.20, -.29, .07]]],
    [[[.19, -.21, .09], [.11, -.41, .08], [-.06, -.44, .085], [-.23, -.23, .16], [-.13, -.02, .11], [.04, .0, .065], [.19, -.15, .04]], [[.22, -.33, .09], [.23, -.06, .16], [.14, .23, .11], [-.05, .48, .025]]],
  ];
  // no figure is written the same way twice: each place on the clock leans, loads and drags in its own manner
  function write(x, d, i, cx, cy, h) {
    const nz = n => { const v = Math.sin(n * 127.1 + i * 311.7 + d * 74.7) * 43758.5453; return v - Math.floor(v) - .5; };
    FIG[d].forEach((st, k) => {
      const P = st.map(([a, b, w], j) => [a * (1 + .16 * nz(1)) + b * -.22 * nz(2) + .044 * nz(k * 20 + j + 5), b + .034 * nz(k * 20 + j + 50), w * (1.08 + .50 * nz(k * 20 + j + 90))]), o = [];
      for (let q = 0; q < P.length - 1; q++) { const p0 = P[Math.max(0, q - 1)], p1 = P[q], p2 = P[q + 1], p3 = P[Math.min(P.length - 1, q + 2)]; for (let j = 0; j < 30; j++) { const t = j / 30, u = t * t, w = u * t; o.push(p1.map((_, n) => .5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * u + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * w))); } } o.push(P[P.length - 1]);
      for (const [a, b, w] of o) { const W = Math.max(.014, w) * h / 2; x.beginPath(); x.ellipse(cx + a * h, cy + b * h, W, W * .74, -.62, 0, 7); x.fill(); }
      // where the brush runs dry its hairs part
      if (k === FIG[d].length - 1 && d !== 9) { x.save(); x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; const n0 = Math.floor(o.length * (.56 + .16 * nz(4)));
        for (let l = -2; l < 3; l++) { const from = n0 + Math.floor(34 * nz(l + 30)), to = o.length - 1; for (let q = from; q < to; q++) { const [a, b, w] = o[q], [c, e] = o[q + 1], L = Math.hypot(c - a, e - b) || 1, off = l * w * .165 + .010 * nz(l + 60), t = (q - from) / (to - from); if (w < .085 || (d === 0 && l & 1)) continue; x.lineWidth = h * .0125 * Math.min(1, t * 2.4 + .05) * (1 + .55 * t * t) * (.75 + .5 * nz(l + 70 + (q >> 4))); x.beginPath(); x.moveTo(cx + (a - (e - b) / L * off) * h, cy + (b + (c - a) / L * off) * h); const ext = q === to - 1 ? .07 / L : 0; x.lineTo(cx + (c + (c - a) * ext - (e - b) / L * off) * h, cy + (e + (e - b) * ext + (c - a) / L * off) * h); x.stroke(); } } x.restore(); }
    });
  }
  const edge = u => .045 + .36 * Math.pow(Math.max(0, Math.min(1, (u - .36) / .66)), 2) * (3 - 2 * Math.max(0, Math.min(1, (u - .36) / .66)));   // where the sea stops, u across the screen; the shader's sum
  return {
    font: '400 $px "Zen Antique"', gap: .06, colonGap: .36, morphTime: 7.5, stagger: .62, glyph: write,
    init(k) {
      ground = k.quad(GOLD + `out vec4 o;uniform sampler2D uP;uniform vec4 uWv,uHr;uniform vec2 uHc;uniform sampler2D uHa;uniform float uWt;
/* the great wave: ribs of gold over a back that is only dusted. It stands among the scales, the near ones in front of its foot */
vec3 surge(vec2 px,vec2 w,vec4 t,float la){float tn,q,cv=powder(px*.72,clamp(1.12-.60*smoothstep(-.15,-.95,w.y)+.35*(noise(w*4.)-.5),.2,1.),tn),thin=powder(px+31.,.03+.13*noise(w*5.),q);
  return mix(vec3(.0085,.0055,.0045)+KIN*q*(.5+.4*la)*max(thin,flake(px,.10*noise(w*3.))),KIN*tn*(.63+.36*la)*cv,smoothstep(.45,.70,t.r));}
/* the one that sits: a flat piece of silver, three lines cut in it */
vec3 sitting(vec2 px,vec2 w,vec4 t,float la){float tn,cv=powder(px+9.,1.32-.52*smoothstep(.05,-.85,w.y+.35*w.x)-.34*noise(w*3.),tn),far=step(t.r,.75)*step(.3,t.r);
  vec3 c=vec3(.60,.585,.53)*(.80+.40*la)*mix(1.,tn,.4)*mix(.14,1.,cv)*(1.-.45*far)*smoothstep(.12,.42,t.r)+WET*(1.-cv)*.15*smoothstep(.4,.7,t.r)*(1.-far);return mix(c,SHU*(.85+.3*la),smoothstep(.4,.8,t.b));}
void main(){
  vec2 px=gl_FragCoord.xy,uv=px/uRes;float H=uRes.y,asp=uRes.x/H,K=H/620.;vec2 p=px/H;float la=lampAt(px),tn;
  vec3 col=vec3(.0085,.0055,.0045)+vec3(.024,.017,.014)*la;                                      /* black, and the room moving in it */
  col+=vec3(.003)*noise(px*vec2(.012,.09))*la;
  /* the sea: it comes in from the right and stops where the maker stopped */
  float edge=.045-.035*uPk+.36*smoothstep(asp*.36,asp*1.02,p.x+.05*sin(p.y*14.))-.10*smoothstep(asp*.97,asp*1.15,p.x);
  if(p.y<edge+.33){float R,top_;vec2 wq=rot(-uWt)*(px-uWv.xy)/uWv.zw;vec4 wt=max(abs(wq.x),abs(wq.y))<1.?textureLod(uP,vec2(wq.x,-wq.y)*.5+.5,.6):vec4(0.);float hit=0.,back_=1.;vec4 ov=vec4(0.);vec2 hq=(px-uHr.xy)/uHr.zw;vec4 ht=max(abs(hq.x),abs(hq.y))<1.?textureLod(uHa,uHc+(vec2(-hq.x,-hq.y)*.5+.5)*.25,1.):vec4(0.);
    for(int i=0;i<15;i++){if(i==5&&ht.a>.3){float ha=smoothstep(.35,.65,ht.a);ov=vec4(mix(ov.rgb,sitting(px,hq,ht,la),ha),max(ov.a,ha));if(ha>.99){hit=1.;break;}}if(i==4&&wt.a>.3&&ov.a<.01){ov=vec4(surge(px,wq,wt,la),smoothstep(.35,.65,wt.a));if(ov.a>.99){hit=1.;break;}}float r=float(i),pk_=pow(.842,r);R=.150*pk_;float y0=-.125+.555*(1.-pk_)+.022*sin(p.x*2.7+.4-uT*.03)*(.4+r*.05);                /* large in front, small far off */
      for(int j=-1;j<2;j++){float x=p.x/(R*1.86)+.5*mod(r,2.),n=floor(x)+float(j);vec2 hh=hash2(vec2(n,r)+3.);if((n+.5-.5*mod(r,2.))*R*1.86<asp*(.36-.075*r)+.10*hh.x)continue;
        float sw=sin(n*.57-uT*.34+r*.55)*.6+.4*sin(n*.23+uT*.21+r*.9);
        vec2 c=vec2((n+.5-.5*mod(r,2.)+(hh.x-.5)*.30)*R*1.86,y0+sw*.015*(.5+r*.12)+(hh.y-.5)*.008);float RR=R*(.84+.46*hh.y*hh.y),d=length((p-c)*vec2(1.,.94+.66*hash(vec2(n,r)+61.)))/RR;
        if(d<1.){hit=1.;back_=step(4.5,r);
          float made=smoothstep(.03,-.035,c.y-edge+(hh.x-.5)*.06),under=smoothstep(.13,.03,c.y-edge);                        /* gilt; or only drawn; or not yet */
          float ang=atan(p.x-c.x,p.y-c.y),br=.60+.55*noise(vec2(ang*1.7+n*5.,r));vec3 cc=vec3(.0085,.0055,.0045)+vec3(.020,.014,.011)*la;
          float kind=hash(vec2(n,r)+17.);float bare=smoothstep(.54,.62,noise(vec2(n*.23+r*.11,r*.45)+40.))*step(.13,abs(c.x-uHr.x/H));float w=1.5/(RR*H),g=0.,u=0.;
          int rings=r<3.?(kind<.26?0:kind<.62?1:2):kind<.10?1:kind<.40?4:kind<.72?3:2;if(bare>.5)rings=kind<.75?0:1;if(rings==0&&c.x>uWv.x/H-.34)rings=1;                              /* large and nearly empty near us; and open water, left black */
          for(int q=0;q<4;q++){if(q>=rings)break;float rr=.885-(rings==3?.27:rings==2?.36:.215)*float(q)*(.78+.42*hash(vec2(n*3.+float(q),r)))+(noise(vec2(ang*1.3,n+r*9.+float(q)))-.5)*.024,wd=(q==0?.046:.018+.018*hh.y)*br*(.14+1.75*noise(vec2(ang*1.3+n*3.,float(q)*1.7+r)));{float yy=(p.y-c.y)/RR+.22*(hash(vec2(n+float(q)*7.,r+9.))-.5);wd*=smoothstep(.02,.55,yy);if(yy<.04)continue;}g=max(g,smoothstep(wd+w,wd-w*.3,abs(d-rr)));u=max(u,smoothstep(w*1.3,w*.2,abs(d-rr)));}
          top_=smoothstep(-.10,.22,(p.y-c.y)/RR);float take_=top_*(.30+.70*smoothstep(.05,.75,(p.y-c.y)/RR));u*=top_;{float wd_=uPk*max(smoothstep(-.02,.03,c.x-(uPanel.x-uPanel.z)/H+.07+.20*hh.x),smoothstep(.155,.115,p.y));made*=1.-wd_;u*=1.-.92*max(wd_,uPk*panel(px));}                /* a wave has no underside */
          vec3 gc=mix(KIN,AOKIN*.74,step(.55,h1(r+2.)))*(.60+.62*la);
          if(kind<.085&&r>1.5&&bare<.5&&d<.93&&length(c-uHr.xy/H)>.21){float cv=powder(px,(1.08-.30*noise(p*60.))*made*smoothstep(.02,.62,(p.y-c.y)/RR+.25*(noise(p*22.)-.5)),tn);cc=mix(cc,gc*tn*.92,cv);}                       /* one filled solid */
          float cv=powder(px*.72,(1.06-.50*smoothstep(.60,.78,noise(vec2(ang*2.1+n*7.,r*3.))))*made,tn);cc=mix(cc,gc*tn,g*cv);cc=mix(cc,WET*(1.+.8*la),u*under*(1.-made)*.95);
          col=under>.02?cc:col;break;}}
      if(hit>.5)break;}
    if(max(abs(hq.x),abs(hq.y))<1.)col*=1.-.97*back_*smoothstep(.10,.20,textureLod(uHa,uHc+(vec2(-hq.x,-hq.y)*.5+.5)*.25,2.6).a);col=mix(col,ov.rgb,ov.a);}
  /* nashiji: irregular flakes, sunk in the lacquer in one long drift that thins to nothing */
  if(p.y>edge+.03){vec2 dq=rot(-.20)*(p-vec2(asp*.20+.02*sin(uT*.05),.86));float dy_=dq.y+.045+.05*(noise(vec2(dq.x*3.,3.))-.5)+.012*noise(vec2(dq.x*21.,5.)),dr=smoothstep(-.004,.004,dy_)*exp(-max(dy_,0.)/.055)*1.25*smoothstep(-.55,-.1,dq.x)*smoothstep(.75,.0,dq.x)*(.35+1.1*noise(dq*9.));
    for(int i=0;i<2;i++){float s=(i==0?5.:9.)*K;vec2 g=rot(.7*float(i)+.3)*px/s,id=floor(g),hh=hash2(id+float(i)*50.);vec2 f=rot(hh.x*6.)*(fract(g)-.35-.3*hh);float on=step(hash(id+4.),max(0.,dr-.05)*(i==0?.24:.13)),sz=max(abs(f.x)*(.8+1.2*hh.y),abs(f.y)+.35*f.x);col=mix(col,KIN*(.32+.55*h1(hh.x*90.))*(.6+.9*la),on*smoothstep(.24,.14,sz));}}
  col*=(1.-.45*panel(px))*hush(px)*(1.-.35*uPk*smoothstep(.14,.05,uv.y));
  col*=mix(1.,.16,uDim);o=vec4(col+dither(px)*.5,1.);}`);
      front = k.quad(GOLD + `out vec4 o;uniform float uPearl;uniform vec4 uXs;
void main(){
  vec2 px=gl_FragCoord.xy,q=(px-uBox.xy)/uBox.z;float K=uRes.y/620.,da=.9/uBox.z,la=lampAt(px),tn;
  if(abs(q.x)>2.4||abs(q.y)>1.1)discard;
  vec3 c=vec3(0.);float a=0.;
  /* the colon: two rounds of red lacquer, a little unlike each other */
  if(uPearl>.5){for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec2 r=q-vec2(.006*s,s*.185);r*=rot(s*.5);float l=length(r*vec2(1.,1.08+.05*s))-.054-.003*sin(atan(r.y,r.x)*3.+s);
      a=max(a,smoothstep(da,-da,l));c=mix(c,SHU*(.80+.38*la),smoothstep(da,-da,l));}
    o=vec4(c*a*uK*mix(1.,.16,uDim),a*uK);return;}
  float k=turning(q.x),dA,dB;float sl=floor(q.x/uBox.w)+2.;vec2 uv=vec2(q.x+(h1(sl+3.)-.5)*.085*q.y+.013*sin(q.y*7.+sl*2.3),-q.y+.011*sin(q.x*6.+sl*3.1))/uSpan+.5;float e=length(max(abs(q)-uSpan*.49,0.));dA=texture(uA,uv).r+e;dB=texture(uB,uv).r+e;
  float wob=(noise(q*24.)-.5)*.0045+(noise(q*7.)-.5)*.005+(noise(q*vec2(2.3,3.1)+5.)-.5)*.008,n=noise(q*vec2(5.,7.));vec3 metal=KIN;
  /* each stroke is dusted from its upper left: thick there, and thin along the other side */
  vec2 E=vec2(.05,-.05)/uSpan;float lee=smoothstep(-.035,.030,texture(uB,uv+vec2(.026,.026)/uSpan).r),leeA=smoothstep(-.035,.030,texture(uA,uv+vec2(.026,.026)/uSpan).r);
  float worn=sl<.5?.0:sl<1.5?1.:sl<2.5?.15:.85;float body_=1.10+.12*(1.-worn)+.30*(q.y+.1)+.50*(fbm(q*vec2(2.2,3.0)+vec2(3.,uBox.w))-.5),dens=clamp(body_-.30*lee-.78*worn*smoothstep(.64,.86,noise(rot(.65)*q*vec2(2.6,11.)+20.+sl*3.)+.30*(noise(rot(.65)*q*vec2(9.,34.))-.5)),.16,1.),densA=clamp(body_-.30*leeA-.78*worn*smoothstep(.64,.86,noise(rot(.65)*q*vec2(2.6,11.)+20.+sl*3.)+.30*(noise(rot(.65)*q*vec2(9.,34.))-.5)),.16,1.);
  bool still=k>.998;
  float gone=smoothstep(.02,.20,k);                                                                    /* 1  a hare lands on it and the old gold flies */
  float drawn=smoothstep(.0,.03,(k-.17)/.13-(.5-q.y)*.62);                                               /* 2  the figure is drawn, wet and red, and left to stand */
  float fall=smoothstep(.52,1.,k);                                                                    /* 3  the powder comes down and takes, from one side */
  float d=dB+wob+.0075*(noise(px/K*.75)-.5)+.004*(noise(px/K*.33+9.)-.5),in_=smoothstep(da,-da,d)*(still?1.:drawn);
  float fresh=1.-smoothstep(7.,26.,uTurn);fresh*=step(.5,turning(q.x))*step(uMorph.w<-1.?1.:0.,.5);
  float side=(q.x*.5+.5-q.y)*.35+.30*n;float take=still?1.:smoothstep(0.,.34,fall*1.45-side-.05);
  float late=smoothstep(-.016,-.002,d)*fresh*.85;                                                       /* its edge stays red for a while after */
  vec3 wet=WET*(.92+.45*n)+vec3(.50,.25,.19)*.34*smoothstep(.10,.055,abs(q.y+.34*q.x+.10*sin(q.x*2.6)-1.1+uTurn*.30))*(1.-take);
  float cv=powder(px,dens*take*(1.-late),tn);vec3 g=metal*tn*(.74+.40*la+.08*n);c=mix(wet,g,cv);a=in_;
  if(k<.24){float o1=smoothstep(da,-da,dA+wob),keep=powder(px,densA*(1.-smoothstep(0.,1.,gone*1.5-(.5-q.y)*.45)),tn);c=mix(c,mix(WET*.75,metal*tn*(.74+.40*la),keep),o1);a=max(a,o1*max(keep,1.-gone));}
  /* grains that missed */
  float dn=still?dB:k<.2?dA:dB;vec2 fd=(rot(sl*1.35-.9)*vec2(.036,.022)+(vec2(noise(q*5.),noise(q*5.+9.))-.5)*.11+(vec2(noise(q*16.),noise(q*16.+9.))-.5)*.05)/uSpan;float ul=(k<.2&&!still?texture(uA,uv-fd).r:texture(uB,uv-fd).r),down=smoothstep(-.004,.050,dn-e-ul);float st_=smoothstep(-.60,-.53,q.y)*(sl<.5?.0:sl<1.5?.34:sl<2.5?.02:.27)*down*smoothstep(.46,.78,noise(q*vec2(1.5,1.9)+31.))*exp(-max(dn,0.)*17.)*(still?1.:k<.2?1.-gone:take),st=max(powder(px*.70+77.,st_,tn),flake(px,st_*.55))*step(0.,dn+wob);c=mix(c,metal*tn*.9,st*(1.-a));a=max(a,st);
  /* loose powder in the air: thrown up by the hare, and later let fall from above */
  float off=across(smoothstep(.01,.05,uMorph)*smoothstep(.34,.12,uMorph),q.x),on=across(smoothstep(.50,.56,uMorph)*smoothstep(1.,.90,uMorph),q.x);if(off+on>.01){
    int si=int(clamp(sl,0.,3.));vec2 lq=q-vec2(uXs[si],0.);float puff=.35+1.5*smoothstep(.25,.8,noise(q*2.6+vec2(uT*.25,-uT*.4))),
      c0=smoothstep(.95,.10,length(vec2(lq.x*1.05+.10,q.y-.12)))*puff,c1=smoothstep(.85,.05,length(vec2(lq.x*1.1-.08,(q.y-.22)*.95)))*puff;
    for(int i=0;i<3;i++){float fi=float(i),s=2.1+1.7*fi;vec2 cc=rot(.35+.8*fi)*(px/K+vec2(uT*18.*(fi-1.),uT*(95.+40.*fi)*(on-off*.7)))/s+fi*7.;vec2 id=floor(cc),hh=hash2(id);
      float near=off*c0*.20+on*c1*.12;float gr=step(hash(id+3.),near)*smoothstep(.16+.20*hh.y,.08+.12*hh.y,length((fract(cc)-.3-.4*hh)*vec2(1.,.7+.6*hh.x)));c=mix(c,metal*(.8+.4*hh.x),gr*(1.-a));a=max(a,gr);}}
  o=vec4(c*a*uK*mix(1.,.16,uDim),a*uK);}`);
      hare = k.program(`#version 300 es
precision highp float;in vec2 a;uniform vec2 uRes;uniform vec4 uAtR;uniform vec4 uCut;uniform float uTilt;out vec2 v,w;
void main(){vec2 q=a*abs(uAtR.zw);float c=cos(uTilt),s=sin(uTilt);w=a;v=uCut.xy+(vec2(a.x*sign(uAtR.z),-a.y)*.5+.5)*uCut.zw;gl_Position=vec4((uAtR.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c))/uRes*2.-1.,0.,1.);}`,
        GOLD + `in vec2 v,w;out vec4 o;uniform sampler2D uP;uniform float uKind;uniform vec4 uHr,uWv;uniform vec2 uHc;uniform sampler2D uWa;uniform float uWt;
void main(){vec2 px=gl_FragCoord.xy;vec4 t=texture(uP,v);vec2 wq=rot(-uWt)*(px-uWv.xy)/uWv.zw;if(uKind>.5&&max(abs(wq.x),abs(wq.y))<1.&&textureLod(uWa,vec2(wq.x,-wq.y)*.5+.5,1.).a>.3)discard;vec2 hq=(px-uHr.xy)/uHr.zw;if(uKind>.5&&max(abs(hq.x),abs(hq.y))<1.&&textureLod(uP,uHc+(vec2(-hq.x,-hq.y)*.5+.5)*.25,2.5).a>.08)discard;
  {vec2 e=vec2(.0045,.0056);float rim=max(max(texture(uP,v+vec2(e.x,0.)).a,texture(uP,v-vec2(e.x,0.)).a),max(texture(uP,v+vec2(0.,e.y)).a,texture(uP,v-vec2(0.,e.y)).a));if(t.a<.45&&rim>.4&&(uKind<.5||px.x>uRes.x*.34)){o=vec4(0.,0.,0.,uK*(1.-t.a));return;}}      /* a thin reserve all round, so it parts from the gold */
  if(t.a<.02)discard;float la=lampAt(px),tn,far=step(t.r,.75)*step(.3,t.r);
  float dens=clamp(1.15-.55*smoothstep(.1,-.75,w.y)+.35*(noise(w*4.)-.5),.2,1.)*mix(1.,.62,far);float cv=powder(px,dens,tn);
  vec3 c;
  if(uKind<.5)c=KIN*tn*(.74+.42*la)*cv;else{float thin=powder(px+9.,1.02-.35*smoothstep(-.1,-.8,w.y),tn);c=vec3(.56,.535,.47)*(.86+.45*la)*mix(1.,tn,.5)*mix(.16,1.,thin)*(1.-.40*far);}
  c*=smoothstep(.12,.42,t.r);c=mix(c,SHU*(.85+.3*la),smoothstep(.4,.8,t.b));
  float al=smoothstep(.2,.7,t.a);if(uKind>.5){vec2 e=vec2(.0026,.0033);float mn=min(min(texture(uP,v+vec2(e.x,0.)).a,texture(uP,v-vec2(e.x,0.)).a),min(texture(uP,v+vec2(0.,e.y)).a,texture(uP,v-vec2(0.,e.y)).a)),gilt=smoothstep(.0,.06,px.x/uRes.x-.30+.10*(noise(w*3.)-.5)),ln=max(smoothstep(.75,.35,mn),smoothstep(.42,.12,t.r))*al;c=mix(WET*2.0,c,gilt);al=mix(ln,al,gilt);}          /* until they reach the gold they are only underdrawing */
  o=vec4(c*(1.-.85*panel(px))*hush(px)*mix(1.,.16,uDim),1.)*al*uK;}`);
      sq = k.mesh([['a', 2]], new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
      const g = k.gl; art = k.tex(0, 0, { mip: true }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const c = sheet(); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D);
      wave = k.tex(0, 0, { mip: true }); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, breaker()); g.generateMipmap(g.TEXTURE_2D);
      this.sheet = () => c;
    },
    frame(k, f) {
      const g = k.gl, b = f.box, h = b[2], t = f.t, W = f.W, H = f.H, asp = W / H, U = Math.min(1, asp * .8);
      const put = (x, y, size, frame, kind, dir, tilt = 0) => { k.use(hare, { uP: art, uAtR: [x, y, size * U * dir, size * U * CH / CW], uCut: [(frame % 4) / 4, (frame / 4 | 0) / 4, .25, .25], uTilt: tilt, uKind: kind, uHr: sat[0], uHc: sat[1], uWa: wave, uWv: sat[2], uWt: sat[3] }); sq.draw(); };
      const twos = q => Math.floor(((q % 1) + 1) % 1 * RUN) % RUN;                                    // twelve drawings to a bound, held like drawings
      let sat; k.blend(null); k.into(null); const sit = t * .23 % 4, fr = f.turn < 7 && f.turn >= 0 ? 13 : sit < 1.6 ? 12 : sit < 1.75 ? 14 : sit < 2.6 ? 13 : sit < 2.75 ? 14 : sit < 3.4 ? 12 : 15, hs = H * .124 * U * (1 - .16 * f.pk);      // one that sits and looks at the hour; an ear turns, the nose goes down, it looks up again
      sat = [[W * k.mix(.752, .682, k.smooth(0, 1, f.pk)), H * (.194 - .020 * f.pk) + hs * CH / CW * .72, hs, hs * CH / CW], [(fr % 4) / 4, (fr / 4 | 0) / 4], [W * .908 + H * .010 * Math.sin(t * .21), H * (.290 + .010 * Math.sin(t * .34) - .62 * f.pk), H * .335, H * .268], .022 * Math.sin(t * .27)];
      k.use(ground, { uHa: art, uHr: sat[0], uHc: sat[1], uP: wave, uWv: sat[2], uWt: sat[3] }); k.fill(); k.blend('over');     // it has been about to break for three hundred years
      // three that run along the sea's edge, up toward the right, and are gone again for a while
      const crest = u => H * (edge(u) + .055 - .035 * f.pk);
      [[0, 1, .074, 1], [.17, 1, .062, 1], [.31, 1, .050, 1]].forEach(([lag, kind, s, dir], i) => {
        const cyc = 34, q = ((t + 24 - lag * 9) % cyc) / 13; if (q > 1) return;                        // thirteen seconds of running in every thirty-four
        const u = -.08 + 1.16 * q, c = u * W, bound = u * (9.5 + 1.2 * i) + lag * 3, ph = ((bound % 1) + 1) % 1, air = Math.max(0, Math.sin((ph - .02) / .66 * Math.PI)) * (ph < .68 ? 1 : 0), up = (crest(u + .02) - crest(u - .02)) / (.04 * W);
        put(c, crest(u) + H * (s * .55 + .060 * air - .022 - .020 * f.pk), H * s * 1.28 * (1 - .2 * f.pk), twos(ph), kind, dir, Math.atan(up) * .7 + .22 * Math.cos(ph / .66 * Math.PI) * (ph < .66 ? 1 : 0)); });
      k.use(front, { uPearl: 0, uXs: k.xs }); k.fill(); k.use(front, { uPearl: 1 }); k.fill();
      // the messenger: a bound for each figure, right to left, touching down as each one is due to change
      if (f.turn > .3 && f.turn < 5) {
        const xs = k.xs, stops = [xs[3] + 1.35, xs[3], xs[2], xs[1], xs[0], xs[0] - 1.5], n = (f.turn - .32) / .62, i = Math.floor(n), z = n - i; 
        if (i >= 0 && i < 5) { const x = b[0] + (stops[i] + (stops[i + 1] - stops[i]) * k.mix(z, z * z * (3 - 2 * z), .35)) * h, drop = i === 0 ? (1 - z) * -.25 : i === 4 ? -z * z * 1.1 : 0, air = Math.sin(z * Math.PI);
          put(x, b[1] + h * (.5 + .125 + .09 * air + drop), h * .24, twos(.02 + z * .96), 0, -1, -(.30 * Math.cos(z * Math.PI)) - (i === 4 ? z * .5 : 0)); } }
      k.blend(null);
    },
  };
})();

/* ================= Leviathan: life =================
   The old bestiaries tell of a beast so large that sailors moor to it and light their fires, taking it for an island.
   It is cut here the way such a picture would be: a black board, a scraper, bone-white lines, and one yellow for the
   lamps. Tone comes only from how wide a line is. The digits are stippled, thousands of dots; when the minute turns the
   beast draws the old digit's dots down its blowhole and breathes the new one out. Touch the dots and they scatter. */
Myth.themes.leviathan = (() => {
  const CUT = `
uniform vec2 uAt,uHead;                                              /* how far we have swum */
const vec3 BONE=vec3(.925,.895,.815),LAMP=vec3(.97,.69,.20);
/* one cut per whole step of ph, as wide as the tone asks; the hand is never quite steady */
float cut(float ph,float tone,float along){
  float id=floor(ph),aa=fwidth(ph)*1.0;float w=tone*(.78+.5*noise(vec2(along,id*7.3)))+.10*(noise(vec2(along*3.1,id*3.7))-.5)*step(.03,tone);
  float d=abs(fract(ph)-.5)*2.;return smoothstep(w+aa,w-aa,d)*smoothstep(.035,.055,w)*smoothstep(1.3,.6,aa);}
/* the same, but the hand lifts: each line starts and stops where it likes, and tapers to nothing at both ends */
float lift(float ph,float tone,float along,float often){float id=floor(ph);return cut(ph,tone*smoothstep(often-.13,often+.16,noise(vec2(along*.16+id*7.7,id*3.1))),along);}
float beat(float n){return floor(uT*n);}
/* the swell: round backs and sharp crests, as a graver cuts them */
float swell(float x,float i){float t=uT*(.30+.05*i);float a=x*(2.6+.35*i)+uAt.x*(2.+.5*i)+i*2.1,b=x*(5.1-.3*i)-t*.5+i*4.;
  float u=sin(a+.35*sin(b)+.45*cos(a)),v=sin(b*.83+t*.4);return (1.-sqrt(u*u+.045))*.68+(1.-sqrt(v*v+.07))*.25+.035*sin(x*19.+i*9.+t);}
/* one ridge of the sea: its ink, and whether it covers this point */
vec2 ridge(vec2 p,float i,float y0,float amp,float gap){
  float hd=length((p-uHead)*vec2(.75,1.)),y=y0+amp*swell(p.x,i)-step(3.5,i)*(.056-.030*uPk)*exp(-pow((p.x-uHead.x-.04)*3.6,2.)),d=y-p.y;if(d<-.004)return vec2(0.);
  float e=.004,sl=(swell(p.x+e,i)-swell(p.x-e,i))/(2.*e)*amp;                                   /* the side that faces the moon takes more light */
  float K=uRes.y/620.,n=pow(d*uRes.y/gap,.90)/sqrt(1.+sl*sl*.6)*(.92+.30*noise(vec2(p.x*1.3+i,2.)))+1.1*noise(vec2(p.x*4.+i*3.,d*7.));
  float tone=clamp(.40+.62*sl,.0,.86)*exp(-d*(8.5-.5*i))+.05;float wx=p.x+uAt.x*.77;
  tone*=(.42+1.15*h1(floor(n+.5)+i*13.))*(.5+noise(vec2(wx*5.,floor(n+.5)*3.7+i)));tone*=(1.-.34*smoothstep(.25,.52,abs(p.x*uRes.y/uRes.x-.42)))*smoothstep(i>3.5?.47:i<1.5?.42:.38,i>3.5?.62:.58,noise(vec2(wx*1.5+i*5.,d*13.+i*3.)))*smoothstep(.115,.150,hd)*(i<.5?.55:i<1.5?.8:i>3.5?1.15:1.);     /* no two alike, and troughs left black */
  float ln=lift(n+.5,tone,p.x*24.,.33+.20*smoothstep(0.,.10,d));
  float gz=smoothstep(.60,.80,noise(vec2(wx*3.1+i*9.,d*16.+i)))*smoothstep(.004,.02,d)*smoothstep(.13,.05,d);ln=max(ln,lift((d*1.05+(p.x+uAt.x*.77)*.20*(mod(i,2.)<.5?1.:-1.))*uRes.y/(gap*1.15),.62*gz,p.x*30.,.40)*step(.08,gz));
  ln=max(ln,smoothstep(1.9/uRes.y,.7/uRes.y,abs(d-.0012)-.0011*noise(vec2(p.x*30.,i+beat(3.)))));
  return vec2(ln,smoothstep(-.0015,.0,d));}
`;
  // the whale's outline: how far its back and belly are from its spine, and how wide it is, from snout to tail
  const PROF = [[0, .001, -.004, .002], [.010, .027, -.036, .026], [.035, .042, -.064, .050], [.075, .049, -.086, .066], [.12, .054, -.101, .080], [.24, .070, -.126, .100], [.38, .080, -.120, .104], [.54, .074, -.106, .086], [.70, .054, -.078, .054], [.80, .038, -.064, .038], [.88, .026, -.036, .028], [.93, .015, -.015, .016], [.97, .004, -.002, .004], [1, .002, -.002, .003]];
  const prof = s => { let i = 0; while (i < PROF.length - 2 && s > PROF[i + 1][0]) i++; const a = PROF[Math.max(0, i - 1)], b = PROF[i], c = PROF[i + 1], d = PROF[Math.min(PROF.length - 1, i + 2)], t = (s - b[0]) / (c[0] - b[0]);
    return [1, 2, 3].map(k => { const m0 = (c[k] - a[k]) / (c[0] - a[0]) * (c[0] - b[0]), m1 = (d[k] - b[k]) / (d[0] - b[0]) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m1; }); };
  let ground, fore, skin, glow, sparks, stamp, isle, plate, sm, pts = null, P0 = null, P1 = null, seeds, swum = 0, spots = {};
  const NP = 5200, ST = 9, pdat = new Float32Array(NP * ST);
  const SW = 2048, SH = 614, ISLE = [.155, .655];         // the painted strips, and the stretch of its back they stand on

  function build(k) {
    const out = [], tri = (a, b, c) => out.push(...a, ...b, ...c);
    const seg = {}, mark = n => { seg[n] = [out.length / 10, 0]; return () => { seg[n][1] = out.length / 10 - seg[n][0]; }; };
    // vertex: x y z (body lengths), normal, s, around, part, edge
    const NS = 92, NA = 40;
    let end = mark('body');
    const ring = i => { const s = Math.pow(i / NS, 1.7), [t, b, w] = prof(s), row = []; const e = .004, A = prof(Math.max(0, s - e)), B = prof(Math.min(1, s + e)), dx = Math.min(1, s + e) - Math.max(0, s - e);
      for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), h = c > 0 ? t : -b, pw = v => Math.sign(v) * Math.pow(Math.abs(v), .92);
        const y = pw(c) * h, z = pw(d) * w, hs = c > 0 ? (B[0] - A[0]) / dx : -(B[1] - A[1]) / dx, ws = (B[2] - A[2]) / dx;
        let ny = c / h, nz = d / w, l = Math.hypot(ny, nz); ny /= l; nz /= l; const nx = -(ny * c * hs + nz * d * ws); l = Math.hypot(nx, ny, nz);
        row.push([s, y, z, nx / l, ny / l, nz / l, s, a / (Math.PI * 2), 0, 0]); } return row; };
    let prev = ring(0);
    for (let i = 1; i <= NS; i++) { const r = ring(i); for (let j = 0; j < NA; j++) { tri(prev[j], r[j], prev[j + 1]); tri(prev[j + 1], r[j], r[j + 1]); } prev = r; }
    end();
    // the flukes: a wide flat crescent with a notch
    end = mark('fluke');
    const fl = (t, e) => { const a = Math.abs(t), lead = .868 + .030 * Math.min(1, a * 6) + .150 * Math.pow(a, 1.3), ch = .150 * Math.pow(1 - a, .92) * (1 + .20 * Math.sin(a * 6.6 - .5)) - .058 * Math.exp(-a * 13) + .001; return [lead + ch * e, .010 * (1 - a) - .012 * a * a, t * .185, 0, 1, 0, 1, a, 1, e]; };
    for (let i = 0; i < 64; i++) for (let j = 0; j < 5; j++) { const t0 = -1 + i / 32, t1 = t0 + 1 / 32, a = fl(t0, j / 5), b = fl(t1, j / 5), c = fl(t0, (j + 1) / 5), d = fl(t1, (j + 1) / 5); tri(a, b, c); tri(c, b, d); }
    end();
    // the long arms of a humpback
    for (const [n, sd] of [['far', -1], ['near', 1]]) { end = mark(n);
      const ar = (t, e) => { const ch = .070 * (1 - .50 * t) * Math.pow(Math.max(0, 1 - Math.pow(t, 4)), .6), kn = (1 - e) * .0075 * Math.abs(Math.sin(t * 17 + .4)) * Math.min(1, t * 5); return [.215 + t * .205 + .05 * t * t + ch * (e - .3) - kn, -.060 - t * .085 - .035 * t * t, sd * (.060 + t * .150), .1, .55, sd * .83, t, t, sd > 0 ? 3 : 2, e]; };
      for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) { const a = ar(i / 24, j / 4), b = ar((i + 1) / 24, j / 4), c = ar(i / 24, (j + 1) / 4), d = ar((i + 1) / 24, (j + 1) / 4); tri(a, b, c); tri(c, b, d); }
      end(); }
    // what lives on its back: three strips, bent to the curve of the spine, one behind the other
    [[.040, 0], [.004, 1], [-.036, 2]].forEach(([z, row]) => { end = mark('isle' + row);
      const [s0, s1] = ISLE, H = (s1 - s0) * SH / SW, c = (i, e) => { const s = s0 + (s1 - s0) * i / 40, [t, , w] = prof(s), y = t * Math.sqrt(Math.max(0, 1 - (z / w) * (z / w))) - .012; return [s, y + e * H, -z, 0, 0, 1, i / 40, (row + 1 - e) / 3, 4, e]; };
      for (let i = 0; i < 40; i++) { const a = c(i, 0), b = c(i + 1, 0), d = c(i, 1), e = c(i + 1, 1); tri(a, b, d); tri(d, b, e); }
      end(); });
    // back to front in one buffer, so the whole beast is a single draw
    const all = ['far', 'isle0', 'isle1', 'fluke', 'body', 'isle2', 'near'].flatMap(n => out.slice(seg[n][0] * 10, (seg[n][0] + seg[n][1]) * 10));
    return k.mesh([['p', 3], ['n', 3], ['m', 4]], new Float32Array(all));
  }

  /* a scraper and a black board. Red is the white line, green is the yellow plate, alpha is what stands in front */
  function board(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.lineJoin = x.lineCap = 'round';
    let sd = 23; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rr = (a, b) => a + (b - a) * rnd();
    const W = 'rgb(255,0,0)', K = 'rgb(0,0,0)', Y = 'rgb(0,255,0)';
    // a line pulled by hand: it wanders a little and is thinner where it is quick
    const line = (p, w = 9, col = W) => { x.strokeStyle = col; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, l / 26 | 0); let px = ax, py = ay; const bow = rr(-.022, .022) * l;
        for (let j = 1; j <= n; j++) { const t = j / n, s = Math.sin(t * Math.PI) * bow, qx = ax + (bx - ax) * t - (by - ay) / (l || 1) * s + (j < n ? rr(-1.2, 1.2) : 0), qy = ay + (by - ay) * t + (bx - ax) / (l || 1) * s + (j < n ? rr(-1.2, 1.2) : 0); x.lineWidth = w * rr(.78, 1.12); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; } } };
    const shape = (p, w, fill = K) => { x.fillStyle = fill; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); if (w) line([...p, p[0]], w); };
    // cuts across a shape, all leaning one way
    const hatch = (p, gap, w, ang) => { x.save(); x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); const xs = p.map(q => q[0]), ys = p.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, r = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy), c0 = Math.cos(ang), s0 = Math.sin(ang);
      for (let d = -r; d < r; d += gap * rr(.8, 1.2)) line([[cx - c0 * r - s0 * d, cy - s0 * r + c0 * d], [cx + c0 * r - s0 * d, cy + s0 * r + c0 * d]], w); x.restore(); };
    return { c, x, rnd, rr, W, K, Y, line, shape, hatch };
  }
  function paint() {
    const B = board(SW, SH * 3), { x, rr, rnd, Y, line, shape, hatch } = B, y0 = SH - 30;
    const env = u => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, u)))), .6);
    const land = (amp, ph, tuft) => { const g = u => y0 - amp * env(u) * (.62 + .25 * Math.sin(u * 9 + ph) + .13 * Math.sin(u * 23 + ph * 2)), p = []; for (let i = 0; i <= 90; i++) p.push([i / 90 * SW, g(i / 90)]);
      shape([...p, [SW, SH + 20], [0, SH + 20]], 0); line(p.filter((_, i) => i > 3 && i < 87), 8);
      for (let i = 0; i < tuft; i++) { const u = rr(.08, .92), a = u * SW, b = g(u) + rr(14, 60); line([[a, b], [a + rr(18, 60), b + rr(-3, 5)]], rr(4, 7)); } return g; };
    const pine = (a, b, h) => { const w = h * rr(.17, .25), n = 5 + (rnd() * 3 | 0), L = [[a + rr(-4, 4), b - h]], R = []; shape([[a, b - h * 1.12], [a + w * 1.7, b - h * .2], [a + w * 1.7, b + 12], [a - w * 1.7, b + 12], [a - w * 1.7, b - h * .2]], 0);
      for (let i = 1; i <= n; i++) { const y = b - h * (1 - .86 * i / n), v = w * (.18 + .82 * i / n) * rr(.8, 1.15); L.push([a - v, y + rr(-3, 5)], [a - v * .45, y - h * .03]); R.push([a + v, y + rr(-3, 5)], [a + v * .45, y - h * .03]); }
      line([[a, b + 4], [a, b - h * .2]], 9); shape([...L, [a, b - h * .12], ...R.reverse()], 0, B.W);                                             // a white mass, and the dark side cut back out of it
      for (let q = .20; q < .95; q += 17 / h) { const v = w * (1 - q) * 1.2; line([[a + v * rr(-.15, .2), b - h * q - 7], [a + v * 1.15, b - h * q + v * .35]], rr(5, 9), B.K); } };
    const round = (a, b, h) => { const k = rnd(), r = h * (k < .35 ? .22 : .32), ry = k < .35 ? h * .44 : r * rr(.8, 1), cy = b - h * .18 - ry, p = [], N = 13; line([[a, b + 4], [a + 3, cy]], 10);
      x.fillStyle = B.K; x.beginPath(); x.ellipse(a, cy, r + 5, ry + 5, 0, 0, 7); x.fill(); x.lineCap = 'butt'; x.strokeStyle = B.W;                  // leaves are crescents, cut from the moon's side, hard at both ends
      for (let i = 0; i < 3; i++) { const q = 1 - i * .30, t0 = 3.5 + rr(-.25, .2), n = 5; for (let j = 0; j < n; j++) { const s = t0 - 1.35 * q + 2.5 * q * j / n; x.lineWidth = r * .27 * (1 - .16 * i) * rr(.8, 1.1); x.beginPath(); x.ellipse(a + r * .10 * i, cy + ry * .05 * i, r * q, ry * q, 0, s, s + 2.5 * q / n * rr(.62, .95)); x.stroke(); } } x.lineCap = 'round'; };
    const lit = (a, b, w, h) => { x.fillStyle = Y; x.fillRect(a - w / 2, b - h, w, h); };
    // a gabled house seen a little from its corner
    const house = (a, b, w, h, wins, chim) => { const e = w * .40, r = h * .72; shape([[a - w / 2, b + 16], [a - w / 2, b - h], [a + w / 2, b - h], [a + w / 2, b + 16]], 8); shape([[a - w / 2, b + 16], [a - w / 2, b - h], [a - w / 2 - e / 2, b - h - r], [a - w / 2 - e, b - h], [a - w / 2 - e, b + 16]], 8, B.W);   // the gable faces the moon
      const roof = [[a - w / 2 - e / 2, b - h - r], [a + w / 2 - e * .35, b - h - r], [a + w / 2 + 9, b - h + 5], [a - w / 2 + 5, b - h + 5]]; shape(roof, 8); hatch(roof, 17, 6, .02);
      if (chim) { const m = a + w * .18; shape([[m - 9, b - h - r + 8], [m - 9, b - h - r - 34], [m + 11, b - h - r - 34], [m + 11, b - h - r + 8]], 7); chim(m + 1, b - h - r - 38); }
      for (let i = 0; i < wins; i++) lit(a - w / 2 + (i + .5) * w / wins, b - h * .28, w * .17, h * .42); x.fillStyle = B.K; x.fillRect(a - w / 2 - e * .64, b - h * .9, e * .28, h * .40); };
    const strip = (r, fn) => { x.save(); x.beginPath(); x.rect(0, r * SH, SW, SH); x.clip(); x.translate(0, r * SH); fn(); x.restore(); };
    strip(0, () => { const g = land(110, 1, 0), at = u => g(u) + 10; for (const [u, h] of [[.10, 90], [.15, 130], [.185, 105], [.24, 160], [.31, 190], [.345, 150], [.63, 180], [.665, 210], [.70, 150], [.865, 130], [.91, 95]]) pine(u * SW, at(u), h);
      const m = .795 * SW, b = at(.795) - 6;                 // a windmill, its sails are turned by the shader
      shape([[m - 36, b + 14], [m - 24, b - 118], [m + 24, b - 118], [m + 36, b + 14]], 8); hatch([[m + 4, b + 10], [m + 2, b - 114], [m + 22, b - 114], [m + 33, b + 10]], 15, 5.5, .1); shape([[m - 31, b - 114], [m, b - 158], [m + 31, b - 114]], 8); lit(m - 8, b - 40, 14, 24); spots.mill = [m, b - 122]; });
    strip(1, () => { const g = land(120, 2.2, 8), at = u => g(u) + 8;
      round(.255 * SW, at(.255), 120); x.save(); x.translate(.335 * SW, at(.335)); x.rotate(-.085); house(0, 0, 96, 62, 2); x.restore();                 // it has leaned since the day the island turned over
      house(.455 * SW, at(.455), 118, 62, 3, (a, b) => { spots.smoke = [a, b]; }); round(.392 * SW, at(.392), 105);
      const a = .56 * SW, b = at(.56);                    // the church: nave, tower, a crooked spire, a cock on top
      const nave = [[a + 22, b - 82], [a + 34, b - 136], [a + 128, b - 136], [a + 142, b - 82]]; shape([[a + 22, b + 16], [a + 22, b - 82], [a + 138, b - 82], [a + 138, b + 16]], 8); shape(nave, 8); hatch(nave, 17, 6, .02); for (const q of [48, 80, 112]) { lit(a + q, b - 26, 13, 34); }
      shape([[a - 34, b + 16], [a - 32, b - 176], [a + 32, b - 176], [a + 34, b + 16]], 9); hatch([[a + 10, b + 10], [a + 10, b - 170], [a + 30, b - 170], [a + 31, b + 10]], 15, 5.5, .05); shape([[a - 40, b - 172], [a + 5, b - 296], [a + 40, b - 172]], 9); hatch([[a + 6, b - 176], [a + 6, b - 280], [a + 36, b - 176]], 15, 5.5, .12);
      lit(a - 9, b - 122, 17, 34); lit(a - 9, b - 40, 15, 28); line([[a + 5, b - 296], [a + 6, b - 326]], 6.5); shape([[a - 16, b - 340], [a + 2, b - 328], [a + 24, b - 346], [a + 14, b - 316], [a - 4, b - 314]], 0, B.W);
      house(.705 * SW, at(.705), 90, 50, 2); pine(.88 * SW, at(.88), 90); });
    strip(2, () => { const g = land(54, 4, 16), at = u => g(u) + 8; for (const [u, h, q] of [[.07, 74, 1], [.115, 104, 0], [.205, 96, 1], [.90, 92, 1], [.855, 118, 0], [.94, 66, 0]]) (q ? round : pine)(u * SW, at(u), h);
      // a fence, a gate left open, somebody walking home with a lantern
      for (let u = .30; u < .47; u += .017) { const a = u * SW; line([[a, at(u) + 4], [a + rr(-3, 3), at(u) - 42]], 6.5); } for (const q of [32, 16]) line([.30, .34, .38, .42, .464].map(u => [u * SW, at(u) - q]), 5.5);
      for (let u = .60; u < .80; u += .022) { const c = u * SW, d = at(u); for (const q of [-9, 0, 9]) line([[c, d + 4], [c + q * 1.4, d - rr(20, 34)]], 5); } });
    return B.x.getImageData(0, 0, SW, SH * 3);
  }
  // the moon with its face, and a boat whose people have seen something
  function stamps() {
    const B = board(1024, 512), { x, W, K, Y, line, shape } = B, curve = (d, w, col = W, fill) => { const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (w) { x.strokeStyle = col; x.lineWidth = w; x.stroke(p); } };
    // rays first, long and short by turns, none the same
    for (let i = 0; i < 26; i++) { if ([3, 4, 9, 12, 13, 14, 19, 22, 23].includes(i)) continue; const a = i / 26 * 6.283 + B.rr(-.10, .10), r0 = 196 + B.rr(-6, 14), r1 = r0 + (i % 2 ? B.rr(16, 26) : B.rr(34, 50)); line([[256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0], [256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1]], i % 2 ? 6 : 9); }
    curve('M300 84 C190 66 84 146 84 258 C84 372 196 452 306 426 C262 410 236 384 226 352 C214 350 210 338 222 330 C212 324 212 314 224 308 C214 296 196 290 184 276 C196 262 214 246 220 226 C206 206 214 130 300 84Z', 9, W, W);
    curve('M206 214 C190 202 170 202 154 212 M200 236 C188 226 168 226 158 240 C170 250 190 250 200 236Z', 7, K, '#000'); curve('M196 300 C186 306 178 302 176 294 M224 326 C208 322 194 324 180 332', 7, K);
    curve('M150 330 C156 356 176 384 206 400 M128 300 C132 344 158 388 196 410 M108 262 C108 320 134 372 176 402 M118 190 C108 214 104 238 106 256 M140 150 C128 164 120 176 116 188', 6, K);
    x.fillStyle = W; x.beginPath(); x.arc(181, 238, 5, 0, 7); x.fill();
    x.save(); x.translate(512, 0);
    // the boat: hull, planks, a patched sail, a pennant, three heads and a pointing arm
    curve('M60 352 C96 366 372 366 420 330 L446 318 C430 400 392 440 330 446 L150 446 C96 440 70 404 60 352Z', 10, W, K);
    curve('M74 380 C140 394 340 394 432 352 M86 406 C150 418 330 418 412 384 M108 430 C170 438 320 438 384 414', 7); line([[236, 356], [240, 64]], 11);
    curve('M118 108 C190 122 300 122 366 104 C352 170 356 228 376 288 C300 306 186 306 108 290 C132 230 134 168 118 108Z', 10, W, W); curve('M150 122 C162 176 158 236 142 288 M196 128 C204 180 202 240 194 296 M244 130 C250 184 250 240 246 298 M292 126 C292 180 296 236 302 294 M332 120 C326 172 332 232 344 286', 8, K);
    curve('M262 222 L300 218 L306 262 L266 264Z', 7, K, K); curve('M270 232 L296 252 M272 248 L290 228', 5);
    curve('M240 66 C276 48 300 74 344 52 C326 70 330 82 348 92 C306 100 280 78 240 92Z', 5, W, W); line([[118, 108], [84, 340]], 5); line([[366, 104], [412, 326]], 5);
    for (const [a, b] of [[156, 334], [196, 330], [352, 326]]) { x.fillStyle = W; x.beginPath(); x.arc(a, b, 13, 0, 7); x.fill(); curve(`M${a - 20} 360 C${a - 16} ${b + 14} ${a + 16} ${b + 14} ${a + 20} 360`, 7, W, K); } line([[368, 340], [404, 308]], 7); 
    line([[420, 330], [452, 262]], 7); x.fillStyle = Y; x.beginPath(); x.ellipse(454, 280, 14, 18, 0, 0, 7); x.fill();
    x.restore(); return B.x.getImageData(0, 0, 1024, 512);
  }
  // where a point of the whale is on the screen; the same sums as the vertex shader, for the breath
  let pose = null;
  const POSE = `
uniform vec4 uW;uniform vec4 uV;                                /* where it is and how long in px;  yaw, pitch, roll, stroke */
vec3 swim(vec3 p,float s,out float sl){float a=.006+.060*s*s,ph=uV.w-s*3.6;sl=(.120*s*sin(ph)-a*3.6*cos(ph));p.y+=a*sin(ph);return p;}
vec3 turnW(vec3 p){float c=cos(uV.z),s=sin(uV.z);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(uV.x);s=sin(uV.x);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);c=cos(uV.y);s=sin(uV.y);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
`;
  const where = (x, y, z) => { const { W, V } = pose, a = .006 + .06 * x * x; y += a * Math.sin(V[3] - x * 3.6); let px = x - .45, c = Math.cos(V[2]), s = Math.sin(V[2]); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(V[0]); s = Math.sin(V[0]); [px, z] = [px * c + z * s, -px * s + z * c]; c = Math.cos(V[1]); s = Math.sin(V[1]); [y, z] = [y * c - z * s, y * s + z * c]; const k = 1 / (1 - z * .55); return [W[0] + px * W[2] * k, W[1] + y * W[2] * k]; };

  // a dot for every place in the strokes
  function scatter(d, T) {
    const { TW, TH, DH } = T, seats = [[], [], [], []], mids = T.lay.xs;
    for (let y = 2; y < TH - 2; y += 2) for (let x = 2; x < TW - 2; x += 2) { const v = d[y * TW + x]; if (v < -.002) { let q = 0; for (let i = 1; i < 4; i++) if (Math.abs(x - mids[i]) < Math.abs(x - mids[q])) q = i; if (Math.abs(x - TW / 2) < DH * .14) continue; seats[q].push([x, y, v]); } }
    return seats;
  }
  return {
    font: '700 $px "Aref Ruqaa"', gap: .10, colonGap: .42, morphTime: 4.8,
    colon(x, cx, cy, h) { for (const s of [-1, 1]) { x.save(); x.translate(cx, cy + s * h * .18); x.rotate(.62 + s * .12); const r = h * .058; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); } },   // a broad nib's dots
    init(k) {
      ground = k.quad(CUT + `out vec4 o;
void main(){
  vec2 px=gl_FragCoord.xy,p=px/uRes.y,q=(px-uBox.xy)/uBox.z;float asp=uRes.x/uRes.y,K=uRes.y/620.,ink=0.;
  /* the night is long level cuts, close together only where cloud is; it keeps well away from the hour */
  float calm=smoothstep(.55,1.15,max(abs(q.x)/2.15,abs(q.y+.10)/.88));
  float n=noise(vec2(p.x*1.25+uAt.x*.16,p.y*6.+uT*.010))*.62+noise(vec2(p.x*3.4+uAt.x*.22,p.y*15.-uT*.012))*.38;
  float tone=smoothstep(.52,.82,n)*.40*calm*smoothstep(.30,.42,p.y)*(1.-smoothstep(.84,.93,p.y));
  tone*=1.-smoothstep(.0,.5,panel(px));{vec2 dl=(q-vec2(0.,.70))/vec2(1.75,.24);tone*=smoothstep(.9,1.7,dot(dl,dl));}
  ink=lift(px.y/(6.4*K)+1.9*noise(vec2(p.x*1.5+uAt.x*.1,p.y*3.))+.9*sin(p.x*1.7+1.)+.16*noise(vec2(p.x*9.,p.y*60.)),tone*1.25,p.x*13.,.40);
  /* stars: three strokes of the point across each other */
  for(int i=0;i<2;i++){float fi=float(i),s=mix(8.5,15.,fi);vec2 g=(p+vec2(uAt.x*.03*(1.+fi),0.))*s,id=floor(g),h=hash2(id+fi*31.);if(hash(id+7.+fi)<.76)continue;
    vec2 f=(fract(g)-.25-.5*h)/s*uRes.y;f=rot(h.x*3.)*f;float r=length(f),R=(2.2+(5.5-2.5*fi)*h.y*h.y*1.3)*K*(.86+.14*hash(id+beat(2.5)));
    float a=mod(atan(f.y,f.x),1.0472)-.5236,l=r*abs(sin(a)),w=.95*K*(1.-r/R);float st=smoothstep(w+.6,w-.4,l)*step(r,R);if(R<3.4*K)st=smoothstep(1.7*K,.7*K,r);
    vec2 dl=(q-vec2(0.,.70))/vec2(1.9,.19);float keep=step(tone,.012)*step(1.,dot(dl,dl))*step(1.,max(abs(q.x)/2.12,abs(q.y+.06)/.62))*step(.135,length(p-vec2(asp*.082,.855)))*(1.-panel(px))*(1.-uPk*step(uPanel.x-uPanel.z*1.1,px.x));
    ink=mix(ink,st,smoothstep(R+4.*K,R+2.*K,r)*smoothstep(.34,.44,p.y)*keep);}
  vec3 col=BONE*ink*.95;
  for(int i=0;i<3;i++){float fi=float(i);vec2 r=ridge(p,fi,.262-.038*fi,.052,(5.2+.5*fi)*K);col=mix(col,BONE*r.x*.95,r.y);}
  col*=smoothstep(-.05,.05,noise(vec2(p.x*13.,p.y*170.))+.06-1.12*max(panel(px),uPk*smoothstep(-.16,-.03,p.x-(uPanel.x-uPanel.z)/uRes.y+.05*(noise(vec2(p.y*60.,4.))-.5))))*hush(px);
  col*=mix(1.,.14,uDim);o=vec4(col,1.);}`);
      fore = k.quad(CUT + `out vec4 o;void main(){vec2 px=gl_FragCoord.xy,p=px/uRes.y;if(p.y>.30)discard;float K=uRes.y/620.;vec4 c=vec4(0.);
  for(int i=0;i<3;i++){float fi=float(i);vec2 r=ridge(p,fi+4.,.093-.046*fi,.060,(6.2+.7*fi)*K);c=mix(c,vec4(BONE*r.x*.94,1.),r.y);}
  c.rgb*=smoothstep(-.05,.05,noise(vec2(p.x*13.,p.y*170.))+.06-1.12*max(panel(px),uPk*smoothstep(-.16,-.03,p.x-(uPanel.x-uPanel.z)/uRes.y+.05*(noise(vec2(p.y*60.,4.))-.5))))*hush(px)*smoothstep(-.05,.05,noise(vec2(p.x*15.,p.y*170.))+.06-1.06*uPk*smoothstep(.150,.112,p.y));o=vec4(c.rgb*mix(1.,.14,uDim),c.a);}`);
      stamp = k.program(`#version 300 es
precision highp float;in vec2 a;uniform vec2 uRes;uniform vec4 uAtR;uniform vec4 uCut;uniform float uTilt;out vec2 v;
void main(){vec2 q=a*uAtR.zw;float c=cos(uTilt),s=sin(uTilt);v=uCut.xy+(vec2(a.x,-a.y)*.5+.5)*uCut.zw;gl_Position=vec4((uAtR.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c))/uRes*2.-1.,0.,1.);}`,
        CUT + `in vec2 v;out vec4 o;uniform sampler2D uP;uniform float uWl;void main(){vec2 fp=gl_FragCoord.xy;float K=uRes.y/620.;if(fp.y<uWl+2.2*K*sin(fp.x/K*.11+uT*.9)+1.2*K*sin(fp.x/K*.27-uT))discard;vec4 t=texture(uP,v+(vec2(noise(v*40.+beat(3.)*5.),noise(v*40.+beat(3.)*5.+40.))-.5)*.0028);if(t.a<.02)discard;
  o=vec4((BONE*t.r+LAMP*t.g*(.9+.1*sin(uT*5.)))*(1.-.97*panel(gl_FragCoord.xy))*hush(gl_FragCoord.xy)*step(uRes.y,uRes.x)*(1.-smoothstep(.0,.9,uDim)),1.)*smoothstep(.2,.7,t.a);}`);
      skin = k.program(`#version 300 es
precision highp float;in vec3 p;in vec3 n;in vec4 m;uniform vec2 uRes;uniform float uT,uIsl;out vec3 vN;out vec4 vM;out vec3 vP;` + POSE + `
void main(){vec3 q=p,N=n;float sl;float s=clamp(p.x,0.,1.3);
  if(m.z>1.5&&m.z<3.5){float t=m.x,f=(sin(uV.w*.5+.6)*.30-.42)*smoothstep(0.,.5,t);float c=cos(f),d=sin(f);vec2 r=vec2(q.y+.066,abs(q.z)-.066);r=vec2(r.x*c-r.y*d,r.x*d+r.y*c);q.y=r.x-.066;q.z=sign(q.z)*(r.y+.066);s=.24;}
  q=swim(q,s,sl);if(m.z>.5&&m.z<1.5){float e=p.x-.90;q.y+=e*(.54+.16*sin(uV.w-3.6-.9))-q.z*.16-m.y*m.y*.018*cos(uV.w-3.6-.6);}   /* always tilted a little to us, so it is never a line; its tips trail */
  N.x-=sl*N.y;N=normalize(N);
  vP=p;q.x-=.45;q=turnW(q);vN=turnW(N);float k=1./(1.-q.z*.55);
  vM=m;vec2 xy=uW.xy+q.xy*uW.z*k;gl_Position=vec4(xy/uRes*2.-1.,0.,1.);if(m.z>3.5&&uIsl<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
        CUT + `in vec3 vN;in vec4 vM;in vec3 vP;out vec4 o;uniform vec4 uW;uniform sampler2D uP;uniform float uSing;uniform vec4 uSpot;
void main(){
  vec2 px=gl_FragCoord.xy;float part=vM.z,K=uRes.y/620.,ink=0.,shade=(1.-.97*panel(px))*hush(px)*mix(1.,.14,uDim);
  if(part>3.5){                                                                     /* the village */
    float row=floor(vM.y*3.-.0001);vec2 s=vec2(vM.x*${SW}.,(vM.y*3.-row)*${SH}.);
    vec4 t=texture(uP,vM.xy);t.a*=smoothstep(.995,.97,vM.w);float fl=.92+.08*sin(uT*4.+floor(vM.x*24.)*9.)*sin(uT*2.3+vM.x*20.);vec3 c=BONE*t.r+LAMP*t.g*fl;
    if(row<.5){vec2 d=rot(uT*.45)*(s-uSpot.xy);float w=0.,cv=0.;for(int i=0;i<4;i++){d=vec2(-d.y,d.x);float in_=step(20.,d.x)*step(d.x,98.);w=max(w,smoothstep(5.5,3.,abs(d.y))*step(0.,d.x)*step(d.x,102.));
        w=max(w,in_*step(0.,d.y)*max(smoothstep(4.5,2.5,abs(d.y-25.)),step(d.y,25.)*smoothstep(4.5,2.5,abs(mod(d.x,19.5)-9.7))));cv=max(cv,step(14.,d.x)*step(d.x,102.)*step(-6.,d.y)*step(d.y,29.));}
      float hub=length(s-uSpot.xy);w=max(w,smoothstep(12.,9.,hub));cv=max(cv,step(hub,13.));c=mix(c,BONE*w,cv);t.a=max(t.a,cv);}
    else if(row<1.5){float h=uSpot.w-s.y;if(h>0.&&h<190.){float g=h/190.,u=s.x-uSpot.z-h*.32-sin(h*.055-uT*1.3)*(4.+24.*g);float l=smoothstep(6.*(1.-g)+3.,3.*(1.-g)+1.,abs(u))*step(.10,fract(h*.009-uT*.07))*smoothstep(1.,.75,g);c=mix(c,BONE,l);t.a=max(t.a,l);}}
    else{float tr=abs(fract(uT/300.+.18)*2.-1.),dirx=fract(uT/300.+.18)<.5?-1.:1.,u=.20+.62*tr,g=614.-30.-54.*pow(sin(3.14159*u),.6)*(.62+.25*sin(u*9.+4.)+.13*sin(u*23.+8.));
      vec2 q=(s-vec2(u*2048.,g+12.))*vec2(dirx,-1.)/1.4;if(abs(q.x)<60.&&q.y>-8.&&q.y<100.){q.x-=q.y*.10;float st=sin(floor(uT*6.)/6.*5.2),b;
        vec2 h0=vec2(0.,30.),f1=vec2(13.*st,0.),f2=vec2(-13.*st,0.);
        #define SEG(p,a,b) length((p)-(a)-((b)-(a))*clamp(dot((p)-(a),(b)-(a))/dot((b)-(a),(b)-(a)),0.,1.))
        float legs=min(SEG(q,h0,f1),SEG(q,h0,f2))-3.6,coat=max(SEG(q,vec2(0.,30.),vec2(0.,56.))-9.+(q.y-30.)*.12,24.-q.y),head=length(q-vec2(3.,71.))-7.5,hat=SEG(q,vec2(-8.,77.),vec2(14.,78.))-2.6,arm=SEG(q,vec2(2.,54.),vec2(25.,46.))-3.,lan=max(abs(q.x-27.)-5.5,abs(q.y-34.)-7.5);
        b=min(min(min(legs,coat),min(head,hat)),arm);float w=smoothstep(1.2,-1.2,b)*(1.-smoothstep(.5,2.,q.x-1.)*step(coat,-1.5)*.0),y=smoothstep(1.2,-1.2,lan);float cv=smoothstep(8.,6.,min(b,lan)-3.);
        c=mix(c,max(BONE*w,LAMP*y),cv);t.a=max(t.a,cv);}}
    if(t.a<.02)discard;float a=smoothstep(.15,.75,t.a);o=vec4(c*shade*a,a);return;}
  vec3 N=normalize(vN);float s=vM.x,ar=vM.y,face=abs(N.z),N0=uW.z/(6.3*K);                                 /* cuts keep the same spacing whatever the beast's size */
  float lit=max(0.,dot(N,normalize(vec3(-.52,.74,.42))));
  float ph=fract(uT*.085)*1.9-.35,wave=exp(-pow((s-ph)*7.,2.))+1.6*exp(-pow((s-uSing*.42+.1)*6.,2.))*step(0.,uSing)*step(uSing,4.);
  if(part<.5){if(!gl_FrontFacing||s>.968)discard;
    float th=abs(ar*2.-1.);                                                         /* 1 along the back, 0 under the belly */
    /* cuts run round the body like the hoops of a barrel, and swell where the moon is on them */
    float mot=noise(vec2(s*26.,ar*20.)),tone=.86*pow(lit,1.5)*(.70+.5*mot)-.20*smoothstep(.35,.0,th);tone*=smoothstep(.06,.24,tone+.10*noise(vec2(s*60.,1.)));
    float worn=smoothstep(.62,.80,noise(vec2(s*13.+4.,ar*11.)));tone*=1.-.75*worn;tone*=.40+1.05*noise(vec2(s*70.,8.));
    vec2 ey=vec2(s-.126,vP.y+.015);float bend=.9*(N0/150.)*4.*exp(-dot(ey,ey)*2600.)*sign(ey.x)*step(vP.z,1.);
    ink=cut(s*N0*.92+bend+1.1*noise(vec2(ar*7.,s*5.))+1.5*noise(vec2(s*34.,6.))+.6*cos(ar*TAU)*.6,tone,ar*46.);
    ink*=mix(1.,smoothstep(.34,.40,noise(vec2(s*19.,3.))),step(.16,s));                                       /* the hand works in runs, and rests */
    float hh=cut(s*N0*.60+ar*N0*.34,.30*smoothstep(.40,.72,lit)*(1.-worn),ar*30.);ink=max(ink,hh*step(.5,mot));            /* a second set across the brightest part */
    /* the long grooves of its throat */
    float bz=smoothstep(.47,.44,th)*smoothstep(.60,.52,s+.05*noise(vec2(ar*60.,1.)))*step(.028,s),g=ar*60.+1.2*sin(s*9.),f1=fwidth(g);
    float gr=cut(g,(.10+.17*lit+.20*wave*smoothstep(0.,.2,s))*smoothstep(.58,.24,s+.10*(h1(floor(g))-.5)),s*40.);ink=mix(ink,gr*step(f1,.42),smoothstep(.2,.8,bz));
    /* the blowhole: two lips, and they part when it sings */
    {vec2 b=vec2((s-.142)/.016,(ar-.052)/.020);float l=length(b),wd=.16+.30*step(0.,uSing)*smoothstep(6.,4.,uSing);ink=mix(ink,smoothstep(.26,.14,abs(l-.95))*step(.12,abs(b.x+b.y*.4)+.2*step(b.y,0.)),step(l,1.35)*step(40.,N0));ink*=1.-smoothstep(wd+.2,wd,abs(b.y))*step(l,.8);}
    /* the eye: small, old, and it has seen you */
    vec2 e=vec2(s-.126,vP.y+.015);float ew=.0150,ex=clamp(e.x/ew,-1.,1.),op=1.-.97*exp(-pow((fract(uT*.036)-.5)*150.,2.));op*=uSing>=0.?1.-.6*smoothstep(0.,.8,uSing)*smoothstep(5.,3.,uSing):1.;
    float ea=fwidth(e.y)*1.1+1e-5,au=1.-ex*ex,yu=.0030*au*op+.0014*ex*au,yl=-.0056*au,off=max(yl-e.y,e.y-yu),big=step(40.,N0);
    float sock=smoothstep(.0190,.0172,length((e+vec2(0.,-.0008))*vec2(.70,.95)))*big;ink*=1.-sock;
    float ball=smoothstep(ea,-ea,off)*step(abs(e.x),ew),pu=smoothstep(.0041+ea,.0041-ea,length(e-vec2(-.0018+.002*sin(uT*.13),-.0010+.0020*step(0.,uSing)*smoothstep(0.,.5,uSing)*smoothstep(8.,7.,uSing))));
    ink=max(ink,ball*(1.-pu)*big);ink=max(ink,smoothstep(.0009,.0003,length(e-vec2(-.0030,.0002)))*ball*big);
    float lid=e.y-(.0062*au+.0016+.0016*ex);ink=max(ink,smoothstep(ea*2.2,ea*.8,abs(lid))*step(abs(e.x),ew*1.08)*big);                          /* a heavy lid, and two folds under it */
    for(int i=0;i<5;i++){float fi=float(i),up_=step(fi,1.5),k_=up_>.5?fi:fi-2.,hw=.0190+.0030*k_-.004*h1(fi+3.),x_=(e.x-.0025*(h1(fi+9.)-.5))/hw,arc=1.-x_*x_,yy=up_>.5?.0098+.0036*k_-.0052*(1.-arc)+.0020*x_:-.0088-.0030*k_+.0048*(1.-arc)+.0022*x_;ink=max(ink,smoothstep(ea*1.5*arc+ea*.3,ea*.4*arc,abs(e.y-yy))*step(abs(x_),1.)*big);}      /* folds that follow the skull, above and below */
    /* the mouth: long, level, and not amused */
    float mk=clamp(s/.190,0.,1.),ml=vP.y+.014+.062*mk*(1.80-mk)+.016*pow(smoothstep(.62,1.,mk),2.),mv=smoothstep(.200,.176,s);ink*=1.-smoothstep(ea*9.,ea*7.,abs(ml-ea*1.5))*mv;
    {float wd=ea*(1.9-1.5*mk)*(.75+.5*noise(vec2(s*40.,2.)));ink=max(ink,smoothstep(wd+ea*.5,wd-ea*.4,abs(ml))*step(s,.198));for(int i=0;i<3;i++){float fi=float(i),a0=.030+.042*fi,le=.034+.012*h1(fi),u_=(s-a0)/le,ar_=4.*u_*(1.-u_);ink=max(ink,smoothstep(ea*(.2+1.0*ar_),ea*.3*ar_,abs(ml+ea*(4.2+1.3*fi)))*step(0.,ar_));}}        /* one line, and three short cuts for the lip under it */
    float ga=fwidth(face),und=smoothstep(.62,.35,th)*smoothstep(.40,.52,s);
    float bl=ar*46.+.9*sin(s*8.+.5);ink=max(ink,lift(bl,.30*und*smoothstep(.86-.42*h1(floor(bl)+7.),.72-.42*h1(floor(bl)+7.),s)*(.5+.8*h1(floor(bl)+3.)),s*70.,.40)*step(fwidth(bl),.45));                 /* long cuts that run on past the throat to the tail */
    ink=max(ink,cut(s*N0*.80+1.6*cos(ar*TAU),.42*smoothstep(.50,.88,s)*smoothstep(.75,.35,th)*smoothstep(.95,.30,face)*(.25+1.1*noise(vec2(s*30.,ar*9.)))*smoothstep(.34,.42,noise(vec2(s*24.,5.))),ar*40.));      /* and hoops again where it narrows */
    for(int i=0;i<4;i++){float fi=float(i);vec2 c=vec2(.044+.0165*fi+.004*h1(fi+1.),.017+.011*h1(fi+5.)),z=vec2(s,vP.y)-c;float l=length(z*vec2(1.,.85+.3*h1(fi+2.))),R=.0036+.0022*h1(fi+9.),gp=max(step(.30,noise(vec2(atan(z.y,z.x)*1.6+fi*3.,2.))),.0);ink=mix(ink,max(smoothstep(ea*1.6,ea*.5,abs(l-R))*gp,smoothstep(ea*1.3,ea*.2,l-R*.26)),smoothstep(R+ea*4.,R+ea*2.6,l)*big);}      /* four old barnacles */
    {float hv=1.9+1.5*noise(vec2(s*9.,3.))*(1.-und);ink=max(ink,smoothstep(hv*ga+.05,(hv-1.5)*ga+.05,face)*(1.-smoothstep(.945,.965,s))*.98*mix(1.,.80+.20*noise(vec2(s*31.,9.)),und));}                                    /* its outline */
  }else{
    float e=vM.w,t=part<1.5?ar:s,ed=min(e,1.-e),de=fwidth(e),n=part<1.5?15.*t/(e+.26):e*9.+1.5*t;
    float tone=part<1.5?.66*smoothstep(.16+.30*h1(floor(n)+2.),.85,e)*smoothstep(.95,.40,t+.25*(h1(floor(n))-.5))*(.45+.75*h1(floor(n)+5.)):(part>2.5?.16+.55*smoothstep(.2,1.,e):.10);
    ink=cut(n+.4*noise(vec2(t*9.,e*4.)),tone,(part<1.5?e:t)*22.)*step(part<1.5?fwidth(n):de*11.,.75);
    if(part<1.5){ink=max(ink,smoothstep(de*2.3,de*1.1,e));ink=max(ink,smoothstep(de*(2.9-1.7*t),de*(1.7-1.2*t),1.-e));}else{ink=max(ink,smoothstep(de*2.1,de*1.1,ed));ink=max(ink,smoothstep(fwidth(t)*2.,fwidth(t),1.-t));}
    if(part<1.5){ink*=smoothstep(.03,.13,t+.07*e);}
  }
  o=vec4(BONE*ink*shade,1.);}`, ['p', 'n', 'm']);
      glow = k.quad(CUT + `out vec4 o;uniform vec4 uXs;
float hold(vec2 c,vec2 q){vec2 t=c-uTap.xy;float r=length(t)/uBox.z,age=uT-uTap.z;return uTap.w*exp(-r*r*3.2)*(age<0.?0.:smoothstep(0.,.12,age)*(1.-smoothstep(1.4,3.4,age)));}
void main(){vec2 px=gl_FragCoord.xy,q=(px-uBox.xy)/uBox.z;if(abs(q.x)>2.6||abs(q.y)>.9)discard;
  float K=uRes.y/620.,v=0.,sweep=exp(-pow((q.x*.8+q.y*.4-mod(uT*.16,5.)+2.5)*2.6,2.));
  vec2 uv=vec2(q.x,-q.y)/uSpan+.5;float e=length(max(abs(q)-uSpan*.49,0.)),dA=texture(uA,uv).r+e,dB=texture(uB,uv).r+e;
  /* the point goes round the edge first, close and small; then the inside, heavy at the top and more and more open toward the foot */
  if(min(dA,dB)<.03)for(int pass=0;pass<2;pass++){float C=(pass==0?2.35:4.3)*K;vec2 id=floor(px/C+float(pass)*31.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 n=id+vec2(i,j),h=hash2(n),c=(n-float(pass)*31.+.5+(h-.5)*(pass==0?.80:1.05))*C,cq=(c-uBox.xy)/uBox.z;
    float k=turning(cq.x);vec2 u2=vec2(cq.x,-cq.y)/uSpan+.5;float d=k<.5?texture(uA,u2).r:texture(uB,u2).r;if(d>-.0030||abs(cq.y)>.8)continue;if(pass==0&&d<-.0135)continue;if(pass==1&&d>-.0125)continue;
    float r0=hash(n+3.);if(pass==0&&hash(n+17.)>mix(.22,1.,smoothstep(-.42,.05,cq.y+.10*(noise(cq*5.)-.5))))continue;if(k<.5?r0<k*7.:r0*.62+(.5+cq.y)*.45>(k-.66)/.34*1.15)continue;if(hold(c,cq)>r0*.9+.08)continue;
    float R=C*(pass==0?.34+.30*h.x:0.);if(pass==1){float tn=clamp(.55+.88*(cq.y+.06)-.15*(cq.x-uXs[cq.x<-uBox.w?0:cq.x<0.?1:cq.x<uBox.w?2:3])-.03*cq.x+.40*(noise(cq*3.2)-.5)+.12*sweep,0.,1.);if(abs(cq.x)<.16)tn=max(tn,.62);float big=h.x*h.x;R=C*mix(.13+.24*big,.92,tn*tn*(3.-2.*tn));if(tn<.30&&r0>tn*2.2+.52)continue;}
    vec2 w=rot(h.y*6.)*(px-c);v=max(v,smoothstep(R+.6,R-.6,length(w*vec2(1.,.62+.62*h.x))));}}                          /* flecks, not beads */
  {int si=q.x<-uBox.w?0:q.x<0.?1:q.x<uBox.w?2:3;float k=turning(q.x),da=1.1/uBox.z,dd=(k<.5?dA:dB)+.0040*(noise(q*22.)-.5)+.0030*(noise(q*60.)-.5),set=k<.5?1.-smoothstep(.0,.03,k):smoothstep(.965,1.,k);
    float brk=q.y+.20*(noise(q*vec2(7.,4.)+3.)-.5)+.13*(noise(q*vec2(31.,24.))-.5)+.05*(q.x-uXs[si])*-1.;{float hq_=floor(dot(q,vec2(.52,.85))*46.+1.1*noise(q*5.)+.5*noise(q*13.)+.5);brk+=.24*(h1(hq_*1.3+float(si))-.5);}if(abs(q.x)<.16)brk=q.y>0.?1.:.30+q.y*1.6+.35*(noise(q*40.)-.5);
    float so=smoothstep(da,-da,dd)*step(.02+.17*h1(float(si)*3.+2.),brk)*step(hash(floor(px/(2.*K))),set*1.01)*step(hold(px,q),.06+.10*noise(px*.2));
    float kz=set*step(.999,set)*step(.10+.17*h1(float(si)*3.+2.),brk)*step(hold(px,q),.06);v=mix(v,min(v,smoothstep(da,-da,dd)),kz);
    vec2 so2=vec2(.050,-.030)/uSpan;float sh_=smoothstep(-.030,.012,(k<.5?texture(uA,vec2(q.x,-q.y)/uSpan+.5+vec2(so2.x,-so2.y)).r:texture(uB,vec2(q.x,-q.y)/uSpan+.5+vec2(so2.x,-so2.y)).r)),hp=dot(q,vec2(.52,.85))*46.+1.1*noise(q*5.)+.5*noise(q*13.);
    float sc=smoothstep(.06,-.02,abs(fract(hp)-.5)-.34*sh_*(.35+.9*noise(vec2(floor(hp)*3.1,q.x*9.))))*step(.12,sh_)*step(.17,abs(q.x))*step(.28,noise(vec2(floor(hp)*1.7,4.)));v=max(v,so);v*=1.-sc*step(.01,so);}     /* the knife slipped a few times, along the stroke */
  vec4 hO=smoothstep(.17,.0,uMorph)*step(uMorph,vec4(.5)),hI=smoothstep(.66,1.,uMorph);
  float clr=max(across(hO,q.x)*smoothstep(.062,.040,dA),across(hI,q.x)*smoothstep(.062,.040,dB));       /* the board is left black round the figures */
  float dm=mix(1.,.14,uDim);o=vec4(BONE*1.04*v*uK*dm,max(v,clr)*uK);}`);
      // a = where it was, b = where it will be (digit heights), c = its nature, d = which digit
      sparks = k.program(`#version 300 es
precision highp float;in vec2 a;in vec2 b;in vec4 c;in float d;uniform vec2 uRes,uHole;uniform float uT,uK,uDim;uniform vec4 uBox,uMorph,uTap;out float v;
void main(){float m=uMorph[int(d)];float lag=c.x*.42;m=clamp((m-lag)/(1.-.42),0.,1.);
  vec2 A=uBox.xy+a*uBox.z,B=uBox.xy+b*uBox.z;
  vec2 H=uHole+(c.yz-.5)*uBox.z*vec2(.07,.05);
  vec2 p;float w=smoothstep(0.,.03,m)*smoothstep(1.,.985,m);                                                   /* down into it, held a moment, then out in one tall breath that arcs over and falls into place */
  if(m<.40)p=mix(A,H,pow(m/.40,2.2));else if(m<.50)p=H;
  else{float t=(m-.50)/.50;t=1.-pow(1.-t,1.5);vec2 j=c.yz-.5;vec2 P1=vec2(H.x+j.x*uBox.z*.16,uBox.y+uBox.z*(.52+.16*c.x)),P2=vec2(mix(H.x,B.x,.75)+j.x*uBox.z*.25,uBox.y+uBox.z*(.50+.10*c.z));float u=1.-t;p=u*u*u*H+3.*u*u*t*P1+3.*u*t*t*P2+t*t*t*B;}
  p+=uBox.z*w*smoothstep(.0,.3,abs(m-.5)*2.)*.05*vec2(sin(uT*1.7+c.x*40.+p.y*.01),cos(uT*1.3+c.y*40.));
  
  vec2 t0=p-uTap.xy;float age=uT-uTap.z,r=length(t0)/uBox.z;float hit=uTap.w*exp(-r*r*2.6)*(age<0.?0.:smoothstep(0.,.18,age)*exp(-max(age-.18,0.)*1.1));
  p+=normalize(t0+.01)*hit*uBox.z*(.35+.5*c.x)+hit*uBox.z*.15*vec2(sin(c.y*50.+uT*2.),cos(c.z*50.+uT*2.));
  v=max(w*step(m,.41)+w*step(.495,m),smoothstep(.05,.12,hit));vec2 dl=((p-uBox.xy)/uBox.z-vec2(0.,.70))/vec2(1.80,.16);v*=smoothstep(.8,1.3,dot(dl,dl));       /* they go round the words */
  gl_Position=vec4(p/uRes*2.-1.,0.,1.);
  gl_PointSize=(2.6+2.6*c.z*c.z+.9*w*c.y)*uRes.y/620.;}`,
        CUT + `in float v;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.,g=smoothstep(1.,.62,r)*min(v,1.)*uK;o=vec4(BONE*g*mix(1.,.14,uDim),g);}`, ['a', 'b', 'c', 'd']);
      this.whale = build(k); pts = k.mesh([['a', 2], ['b', 2], ['c', 4], ['d', 1]], pdat, true); sm = k.mesh([['a', 2]], new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
      const g = k.gl, load = im => { const t = k.tex(0, 0, { mip: true }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); return t; };
      isle = load(paint()); plate = load(stamps());
    },
    enter() { P0 = P1 = null; },
    digits(k, d, s, old, C) {
      const T = { TW: 1024, TH: 384, DH: 226, lay: C.lay }, seats = scatter(d, T), each = NP / 4 | 0; if (!seeds) seeds = Float32Array.from({ length: NP * 4 }, Math.random);
      const next = new Float32Array(NP * 2);
      for (let i = 0; i < NP; i++) { const q = Math.min(3, i / each | 0), S = seats[q];
        if (P1 && C.changed[q] === 0) { next[i * 2] = P1[i * 2]; next[i * 2 + 1] = P1[i * 2 + 1]; continue; }
        const c = S[Math.random() * S.length | 0] || [T.TW / 2, T.TH / 2]; next[i * 2] = (c[0] + Math.random() * 2 - T.TW / 2) / T.DH; next[i * 2 + 1] = -(c[1] + Math.random() * 2 - T.TH / 2) / T.DH; }
      P0 = P1 || next; P1 = next;
      for (let i = 0; i < NP; i++) { const o = i * ST; pdat[o] = P0[i * 2]; pdat[o + 1] = P0[i * 2 + 1]; pdat[o + 2] = P1[i * 2]; pdat[o + 3] = P1[i * 2 + 1]; for (let j = 0; j < 4; j++) pdat[o + 4 + j] = seeds[i * 4 + j]; pdat[o + 8] = Math.min(3, i / each | 0); }
      pts.set(pdat, NP);
    },
    frame(k, f) {
      const g = k.gl, t = f.t, H = f.H, stroke = t * .62 + .25 * Math.sin(t * .21); swum += f.dt * (.052 + .016 * Math.cos(stroke));
      const L = Math.min(f.W * .72, H * 1.62) * (1 - .20 * f.pk);
      const me = { W: [0, H * (.199 - .015 * f.pk + .012 * Math.sin(t * .11) + .010 * Math.sin(stroke)), L, 0], V: [.30 + .13 * Math.sin(t * .045), .19 + .03 * Math.sin(t * .07), .05 * Math.sin(t * .09), stroke] };
      pose = me; me.W[0] = f.box[0] + 9 * f.S * Math.sin(t * .1) - where(.435, .13, 0)[0];   // the church always stands between the hour and the minutes
      { const top = where(.435, .13, 0)[1], cap = f.box[1] - f.box[2] * .388; if (top > cap) me.W[1] -= top - cap; }      // only the steeple may come up between the figures
      const hole = where(.135, .058, 0), at = [swum, 0], hd = (q => [q[0] / H, q[1] / H])(where(.085, -.030, 0)), sing = f.turn >= 0 && f.turn < 12 ? f.turn : -1;
      k.blend(null); k.into(null); k.use(ground, { uAt: at, uHead: hd }); k.fill();
      k.blend('over');
      const print = (r, cut, tilt, wl = -99) => { k.use(stamp, { uAt: at, uP: plate, uAtR: r, uCut: cut, uTilt: tilt, uWl: wl }); sm.draw(); };
      const mr = H * .098; print([f.W * .082, H * .855, mr, mr], [0, 0, .5, 1], .06 * Math.sin(t * .09) + .12);
      const bx = k.mix(.058, .030, f.pk) + .008 * Math.sin(t * .02), bs = H * k.mix(.066, .056, f.pk); print([f.W * bx, H * (.315 + .010 * Math.sin(t * .8)), bs, bs], [.5, 0, .5, 1], .07 * Math.sin(t * .8 + .9), H * (.315 - .76 * bs / H));     // low in the water, as a loaded boat is
      const whale = (w, isl) => { k.use(skin, { uW: w.W, uV: w.V, uP: isle, uSing: sing, uAt: at, uSpot: [...spots.mill, ...spots.smoke], uIsl: isl ? 1 : 0 }); this.whale.draw(); };
      whale(me, true);
      k.use(fore, { uAt: at, uHead: hd }); k.fill();
      k.use(glow, { uAt: at, uXs: k.xs }); k.fill();
      k.use(sparks, { uHole: hole }); pts.draw(g.POINTS, 0, NP);
      k.blend(null);
    },
  };
})();
