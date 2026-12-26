/* Three more mythic ambients, painted by the same hand as Nimbus (see Myth.hand in myth.js):
   Suigetsu, Tsuyu and Lullaby. Their pictures are painted once by paint() and kept as web/<theme>/*.webp;
   the phone only loads them. */
(() => {
'use strict';
const { seed, R, ra, curve, trace, drag, pen, hatch, sheet } = Myth.hand, TAU = Math.PI * 2;
const at = (P, u) => { let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = Math.max(0, Math.min(1, (u - b[0]) / (c[0] - b[0]))); return .5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t * t + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t * t * t); };
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const paints = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, c]) => [n, typeof c === 'string' ? hex(c) : c]))]));
// the pictures of a theme, one at a time with a breath between, so an old phone never stands still
async function pictures(k, dir, names, o = {}) {
  const g = k.gl, out = {};
  for (const n of names) {
    const i = new Image(); i.src = dir + '/' + n + '.webp'; await i.decode();
    const t = out[n] = k.tex(0, 0, { mip: true }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); t.w = i.width; t.h = i.height;
    await new Promise(go => setTimeout(go, 24));
  }
  return out;
}
// colours for this hour, moving slowly to the next prayer's
function mixer(DAY) { let C = null; return { reset() { C = null; }, at(k, f) {
  const want = DAY[f.day.key] || DAY.isha, nxt = DAY[f.day.next] || want, near = f.day.p > .85 ? (f.day.p - .85) / .15 * .5 : 0, goal = {}; for (const n in want) goal[n] = want[n].map((v, i) => k.mix(v, nxt[n][i], near));
  if (!C) C = goal; else for (const n in goal) C[n] = C[n].map((v, i) => v + (goal[n][i] - v) * Math.min(1, f.dt * .5)); return C; } }; }
const blob = (x, L, col) => { x.fillStyle = col; trace(x, L, true); x.fill(); };
// a ragged, hand-cut patch
const patch = (cx, cy, rx, ry, n = 9, j = .22) => curve(Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = ra(1 - j, 1 + j); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }), true, 8);

/* ================= Suigetsu: the moon on the water =================
   Suigetsu, "water moon", is a thing you can see and not hold. A dark, still pond at night, four big old koi, and the time
   lying on the surface as moonlight does. The water is a real sheet of water, small and coarse. Just before the minute one
   of them comes round, lines up on the figure that is due, and goes for it: the light bursts, and as the water stills it
   comes together as the next. */
Myth.themes.suigetsu = (() => {
  const INK = '#0a1020';
  /* ---------- the paintings ---------- */
  const KW = 1024, KH = 320, BODY = [[0, 0], [.012, .055], [.04, .100], [.09, .142], [.16, .176], [.25, .192], [.35, .178], [.46, .135], [.56, .092], [.63, .070], [.69, .056], [.76, .030], [.80, 0]];
  const COATS = [
    { base: '#f6efe2', shade: '#cfc9d2', p: [['#d8412a', [[.085, .0, .055, .10], [.25, -.03, .075, .17], [.42, .05, .06, .11], [.58, 0, .035, .07]]]], fin: '#f3e9df', ray: '#b9a9b4' },
    { base: '#f2ead9', shade: '#c4c2cf', p: [['#e2592c', [[.20, .05, .09, .14], [.44, -.03, .07, .12]]], ['#1b1c33', [[.10, -.07, .035, .05], [.30, -.10, .05, .06], [.36, .09, .035, .05], [.53, .03, .03, .05]]]], fin: '#eee4d6', ray: '#8a8398' },
    { base: '#e9b54a', shade: '#b9793a', p: [['#f3d27a', [[.22, 0, .16, .06]]]], fin: '#f0cd80', ray: '#b9793a' },
    { base: '#20233f', shade: '#14162c', p: [['#efe6d8', [[.055, .06, .03, .04], [.30, -.10, .05, .05], [.50, .06, .04, .05]]], ['#cf3f2c', [[.17, .03, .06, .08], [.40, -.02, .05, .08]]]], fin: '#5a5d80', ray: '#20233f' },
  ];
  // from above, nose at the left; the page bends it along its own back
  function carp(k) {
    const [c, x] = sheet(KW, KH), C = COATS[k], m = KH / 2, Y = v => m + v * KH, X = u => u * KW; seed(40 + k * 7);
    const side = s => { const L = []; for (let u = 0; u <= .797; u += .008) L.push([X(u) + 6, Y(s * at(BODY, u))]); return L; };
    const up = side(-1), dn = side(1), all = [...up, ...dn.slice().reverse()];
    // the tail: one fin, forked and thin as wet silk, growing out of a thick root
    { const V = curve([[X(.56), Y(-.075)], [X(.66), Y(-.066)], [X(.74), Y(-.078)], [X(.84), Y(-.140)], [X(.93), Y(-.205)], [X(.992), Y(-.215)], [X(.962), Y(-.140)], [X(.915), Y(-.065)], [X(.888), Y(.000)], [X(.910), Y(.060)], [X(.945), Y(.130)], [X(.965), Y(.200)], [X(.900), Y(.180)], [X(.81), Y(.112)], [X(.73), Y(.074)], [X(.66), Y(.066)], [X(.56), Y(.075)]], true, 12), ray = q => { const a = Math.abs(q), s = Math.sign(q) || 1; return [[X(.60), Y(.045 * q)], [X(.70), Y((.010 + .070 * a) * s)], [X(.80), Y((.020 + .092 * a) * s)], [X(.880 + .075 * a), Y((.018 + .165 * a) * s)]]; };
      x.globalAlpha = .80; blob(x, V, C.fin); x.save(); trace(x, V, true); x.clip(); x.globalAlpha = .5; for (let i = -7; i <= 7; i++) drag(x, ray(i / 7), 15, i & 1 ? C.fin : C.ray, .45); x.globalAlpha = .8; for (let i = -9; i <= 9; i++) pen(x, ray(i / 9 + ra(-.03, .03)), 2.1, { col: C.ray }); x.restore(); x.globalAlpha = 1; pen(x, V.filter((_, i) => i % 7 === 0), 3.8, { col: INK, closed: true }); }
    // small fins behind, seen edge-on
    for (const s of [-1, 1]) { const V = curve([[X(.43), Y(.13 * s)], [X(.47), Y(.24 * s)], [X(.535), Y(.27 * s)], [X(.52), Y(.18 * s)], [X(.49), Y(.115 * s)]], false, 10); x.globalAlpha = .85; blob(x, V, C.fin); x.globalAlpha = 1; for (let i = 0; i < 4; i++) pen(x, [[X(.45 + i * .01), Y(.13 * s)], [X(.485 + i * .013), Y((.215 - i * .012) * s)]], 2, { col: C.ray }); pen(x, V.filter((_, i) => i % 6 === 0), 3, { col: INK }); }
    blob(x, all, C.base);
    x.save(); trace(x, all, true); x.clip();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) drag(x, [.06, .2, .35, .5, .66].map(u => [X(u), Y(s * at(BODY, u) * (.95 - i * .10))]), 18, C.shade, .35 + i * .2);
    for (const [col, L] of C.p) for (const [u, v, a, b] of L) {
      const P = patch(X(u), Y(v), a * KW, b * KH, 9, .26); blob(x, P, col);
      for (let i = 0; i < 9; i++) { const t = ra(0, TAU), px = X(u) + Math.cos(t) * a * KW * .9, py = Y(v) + Math.sin(t) * b * KH * .9; drag(x, [[px - 16, py + ra(-4, 4)], [px, py], [px + ra(18, 34), py + ra(-5, 5)]], 13, col, .8); }
    }
    // scales: rows of little brush-ends, only where a painter would bother
    x.globalAlpha = .30; for (let i = 0; i < 26; i++) { const u = .185 + i * .0185, w = at(BODY, u); for (let j = -5; j <= 5; j++) { const v = (j + (i & 1 ? .5 : 0)) * .031; if (Math.abs(v) > w * .86 || R() < .16) continue; const q = ra(.8, 1.1) * 8.5; x.strokeStyle = INK; x.lineWidth = ra(1.2, 2.6); x.beginPath(); x.arc(X(u - 1.1 * v * v), Y(v), q, -1.05 + ra(-.1, .1), 1.05 + ra(-.1, .1)); x.stroke(); } }
    x.globalAlpha = .55; drag(x, [[X(.02), Y(-.028)], [X(.08), Y(-.05)], [X(.14), Y(-.055)]], 10, '#ffffff', .5); drag(x, [[X(.2), Y(-.10)], [X(.33), Y(-.105)], [X(.46), Y(-.07)]], 11, '#ffffff', .9); x.globalAlpha = 1;
    x.restore();
    // the fin on its back, folded over to one side; the root is only a shadow
    const D = curve([[X(.24), Y(-.004)], [X(.29), Y(.040)], [X(.37), Y(.066)], [X(.46), Y(.056)], [X(.53), Y(.012)], [X(.44), Y(-.008)], [X(.33), Y(-.012)]], true, 8); x.globalAlpha = .35; blob(x, D.map(([a, b]) => [a + 7, b + 9]), INK); x.globalAlpha = .86; blob(x, D, C.fin); x.globalAlpha = .9; for (let i = 0; i < 10; i++) pen(x, [[X(.25 + i * .025), Y(-.006)], [X(.268 + i * .026), Y(.026)], [X(.292 + i * .024), Y(.054 - .003 * Math.abs(i - 4))]], 2, { col: C.ray }); x.globalAlpha = 1; pen(x, D.filter((_, i) => i % 6 === 0), 2.6, { col: INK, closed: true });
    pen(x, up.filter((_, i) => i % 5 === 0), 4.4, { col: INK }); pen(x, dn.filter((_, i) => i % 5 === 0), 7.5, { col: INK });
    // gill, nostrils, eyes, whiskers
    for (const s of [-1, 1]) {
      pen(x, [[X(.125), Y(.155 * s)], [X(.150), Y(.105 * s)], [X(.142), Y(.045 * s)]], 3.6, { col: INK });
      x.fillStyle = INK; x.beginPath(); x.ellipse(X(.060), Y(.103 * s), 11, 8.5, .35 * s, 0, TAU); x.fill(); x.fillStyle = '#f3d27a'; x.beginPath(); x.ellipse(X(.060), Y(.108 * s), 7, 5, .3 * s, 0, TAU); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(X(.059), Y(.109 * s), 3.4, 0, TAU); x.fill();
      x.beginPath(); x.arc(X(.026), Y(.030 * s), 2.4, 0, TAU); x.fill(); pen(x, [[X(.014), Y(.052 * s)], [X(.004), Y(.085 * s)], [X(.012), Y(.125 * s)]], 3.4, { col: INK });
    }
    pen(x, [[X(.012), Y(-.032)], [X(.017), Y(0)], [X(.012), Y(.032)]], 3.4, { col: INK });
    return c;
  }
  function fin(k) { const [c, x] = sheet(192, 192), C = COATS[k]; seed(9 + k); const V = curve([[10, 20], [60, 12], [128, 40], [176, 104], [168, 150], [120, 156], [74, 120], [30, 66]], true, 10); x.globalAlpha = .86; blob(x, V, C.fin); x.save(); trace(x, V, true); x.clip(); for (let i = 0; i < 7; i++) drag(x, [[12, 24], [70, 40 + i * 8], [172 - i * 8, 84 + i * 13]], 9, i & 1 ? C.fin : C.ray, .6); x.restore(); x.globalAlpha = 1; for (let i = 0; i < 6; i++) pen(x, [[16, 26], [74, 44 + i * 10], [160 - i * 10, 92 + i * 11]], 2.4, { col: C.ray }); pen(x, V.filter((_, i) => i % 6 === 0), 4.4, { col: INK, closed: true }); return c; }
  const LEAF = ['#2f7f6d', '#4fa57c', '#1c5a5c', '#93c97e'];
  function pad(x, r, notch, o = {}) {
    const [b, l, d, hi] = o.c || LEAF, L = []; for (let i = 0; i <= 60; i++) { const a = notch + .16 + (TAU - .32) * i / 60; L.push([Math.cos(a) * r * (1 + .022 * Math.sin(a * 7) + ra(-.006, .006)), Math.sin(a) * r * (1 + .022 * Math.sin(a * 5 + 1))]); } L.push([Math.cos(notch) * r * .10, Math.sin(notch) * r * .10]);
    blob(x, L, b); x.save(); trace(x, L, true); x.clip();
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + ra(-.1, .1), light = Math.cos(a + 2.2) > -.1; drag(x, [[Math.cos(a) * r * .16, Math.sin(a) * r * .16], [Math.cos(a + .04) * r * .55, Math.sin(a + .04) * r * .55], [Math.cos(a) * r * .96, Math.sin(a) * r * .96]], r * .13, light ? l : d, .55); }
    for (let i = 0; i < 7; i++) { const a = ra(-3.0, -1.7); drag(x, [[Math.cos(a) * r * .5, Math.sin(a) * r * .5], [Math.cos(a) * r * .85, Math.sin(a) * r * .85]], r * .07, hi, .9); } x.restore();
    for (let i = 0; i < 11; i++) { const a = notch + .5 + (TAU - 1) * i / 10, e = r * ra(.72, .92); pen(x, [[Math.cos(a) * r * .06, Math.sin(a) * r * .06], [Math.cos(a + .05) * e * .5, Math.sin(a + .05) * e * .5], [Math.cos(a) * e, Math.sin(a) * e]], r * .022, { col: INK }); for (const s of [-1, 1]) if (R() < .75) pen(x, [[Math.cos(a) * e * .62, Math.sin(a) * e * .62], [Math.cos(a + s * .14) * e * .92, Math.sin(a + s * .14) * e * .92]], r * .014, { col: INK }); }
    pen(x, L.filter((_, i) => i % 3 === 0), r * .034, { col: INK, closed: true });
    for (let i = 0; i < 5; i++) { const a = ra(0, TAU), q = r * ra(.25, .8), s = r * ra(.02, .042); x.fillStyle = '#e9f7ee'; x.beginPath(); x.ellipse(Math.cos(a) * q, Math.sin(a) * q, s, s * .8, 0, 0, TAU); x.fill(); x.fillStyle = d; x.beginPath(); x.ellipse(Math.cos(a) * q + s * .2, Math.sin(a) * q + s * .22, s * .66, s * .5, 0, 0, TAU); x.fill(); }
  }
  // pads: a plain one, one with a lotus, one with a frog, a small one
  function pads() {
    const [c, x] = sheet(1024, 1024); seed(21);
    const cell = (i, f) => { x.save(); x.translate((i & 1) * 512 + 256, (i >> 1) * 512 + 256); f(); x.restore(); };
    cell(0, () => { pad(x, 232, .7);
      // the frog: haunches, back, head turned a little; it sits on the leaf, so the leaf darkens under it
      x.save(); x.translate(34, 20); x.rotate(-.5); x.globalAlpha = .55; blob(x, patch(8, 16, 104, 92, 11, .08), INK); x.globalAlpha = 1; const G = '#a8c94a', g2 = '#6f9a3a';
      for (const s of [-1, 1]) { const leg = curve([[30, 30 * s], [70, 66 * s], [20, 96 * s], [-24, 84 * s], [6, 60 * s]], true, 8); blob(x, leg, g2); pen(x, leg.filter((_, i) => i % 6 === 0), 6, { col: INK, closed: true }); for (let q = 0; q < 3; q++) pen(x, [[-18, 88 * s], [-40 - q * 6, (98 - q * 11) * s]], 9, { col: g2 }); const arm = curve([[-44, 34 * s], [-66, 62 * s], [-92, 66 * s]], false, 8); pen(x, arm.filter((_, i) => i % 4 === 0), 19, { col: INK }); pen(x, arm.filter((_, i) => i % 4 === 0), 11, { col: g2 }); for (let q = -1; q < 2; q++) pen(x, [[-90, 66 * s], [-108, (66 + q * 12) * s]], 7, { col: INK }); }
      const B = curve([[78, 0], [60, 40], [10, 54], [-50, 48], [-92, 26], [-104, 0], [-92, -26], [-50, -48], [10, -54], [60, -40]], true, 10); blob(x, B, G); x.save(); trace(x, B, true); x.clip(); drag(x, [[70, 34], [0, 48], [-80, 36]], 26, g2, .4); for (const y of [-20, 20]) drag(x, [[62, y * .7], [0, y], [-52, y * .9]], 9, '#e6ee9a', .3); for (let i = 0; i < 9; i++) { x.fillStyle = g2; x.beginPath(); x.ellipse(ra(-30, 60), ra(-36, 36), ra(4, 9), ra(3, 7), 0, 0, TAU); x.fill(); } x.restore(); pen(x, B.filter((_, i) => i % 5 === 0), 7, { col: INK, closed: true });
      for (const s of [-1, 1]) { x.fillStyle = INK; x.beginPath(); x.arc(-66, 37 * s, 19, 0, TAU); x.fill(); x.fillStyle = G; x.beginPath(); x.arc(-66, 36 * s, 14.5, 0, TAU); x.fill(); x.fillStyle = '#f3d27a'; x.beginPath(); x.ellipse(-69, 39 * s, 9.5, 8, 0, 0, TAU); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(-70, 40 * s, 7, 3.2, 0, 0, TAU); x.fill(); }
      x.restore(); });
    cell(1, () => { pad(x, 226, 2.6, { c: ['#256e66', '#3f957a', '#174e55', '#7dbb7c'] });
      x.save(); x.translate(-40, -34); x.globalAlpha = .5; blob(x, patch(14, 20, 122, 112, 11, .1), INK); x.globalAlpha = 1;
      for (const [n, r, w, a0, c1, c2] of [[9, 118, 38, 0, '#dfe3da', '#a9b7b4'], [8, 88, 34, .3, '#f0efe2', '#c3cbc0'], [6, 56, 27, .1, '#fffbee', '#dcdccb']]) for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU + a0 + ra(-.06, .06)); const L = curve([[0, 0], [w * .75, -r * .42], [w * .62, -r * .78], [0, -r], [-w * .62, -r * .78], [-w * .75, -r * .42]], true, 8); blob(x, L, c1); x.save(); trace(x, L, true); x.clip(); for (let q = -2; q < 3; q++) drag(x, [[q * 2, -r * .96], [q * w * .24, -r * .62], [q * w * .1, -r * .2]], 8, q & 1 ? c2 : '#fff6f2', .8); x.restore(); pen(x, L.filter((_, q) => q % 6 === 0), 4.2, { col: INK, closed: true }); x.restore(); }
      x.fillStyle = '#efc046'; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.fill(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; pen(x, [[Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a) * 29, Math.sin(a) * 29]], 4, { col: i & 1 ? '#d8902c' : '#efc046' }); } x.fillStyle = '#7f9a3a'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.cos(i) * 9, Math.sin(i) * 9, 3, 0, TAU); x.fill(); } x.restore(); });
    cell(2, () => pad(x, 226, 1.1, { c: ['#2a6f66', '#478f72', '#1a5254', '#86b878'] }));
    return c;
  }
  // one enormous leaf comes in from the right, and the day's list is written on it
  function shade() {
    const W = 1024, Hh = 1024, [c, x] = sheet(W, Hh); seed(33); const cx = W * 1.02, cy = Hh * .46, r = 830, L = [];
    for (let i = 0; i <= 90; i++) { const a = Math.PI * .5 + Math.PI * i / 90, k = 1 + .022 * Math.sin(a * 11) + .014 * Math.sin(a * 23 + 1) + ra(-.003, .003); L.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]); }
    blob(x, [...L, [W + 300, -400], [W + 300, Hh + 400]], '#123f46'); x.save(); trace(x, [...L, [W + 300, -400], [W + 300, Hh + 400]], true); x.clip();
    for (let i = 0; i < 64; i++) { const a = Math.PI * .5 + Math.PI * (i + ra(0, 1)) / 64; drag(x, [.42, .7, .985].map(q => [cx + Math.cos(a + ra(-.01, .01)) * r * q, cy + Math.sin(a) * r * q]), ra(22, 46), i % 3 ? '#16494d' : '#0e353f', .6); }
    for (let i = 0; i < 46; i++) { const a = Math.PI * .56 + Math.PI * .88 * i / 46; drag(x, [[cx + Math.cos(a) * r * ra(.86, .92), cy + Math.sin(a) * r * .9], [cx + Math.cos(a) * r * .99, cy + Math.sin(a) * r * .99]], ra(14, 26), a > Math.PI ? '#3d8a72' : '#256860', .9); }
    x.restore();
    for (let i = 0; i < 15; i++) { const a = Math.PI * .5 + Math.PI * (i + .5) / 15, e = r * ra(.90, .955), p = q => [cx + Math.cos(a + .012 * Math.sin(q * 7)) * q, cy + Math.sin(a + .012 * Math.sin(q * 7)) * q]; pen(x, [p(r * .66), p(r * .78), p(e)], 6, { col: '#0a2531' }); for (const s of [-1, 1]) pen(x, [p(r * .80), [cx + Math.cos(a + s * .05) * r * .88, cy + Math.sin(a + s * .05) * r * .88], [cx + Math.cos(a + s * .075) * r * .955, cy + Math.sin(a + s * .075) * r * .955]], 3.6, { col: '#0a2531' }); }
    pen(x, L.filter((_, i) => i % 3 === 0), 12, { col: INK });
    return c;
  }
  /* ---------- the pond ---------- */
  const WATER = `
uniform sampler2D uW;
vec2 slope(vec2 uv){vec2 e=vec2(1./128.,uRes.x/uRes.y/128.);return vec2(texture(uW,uv+vec2(e.x,0.)).r-texture(uW,uv-vec2(e.x,0.)).r,texture(uW,uv+vec2(0.,e.y)).r-texture(uW,uv-vec2(0.,e.y)).r);}
`;
  const FLOOR = WATER + `
out vec4 o;uniform sampler2D uP;uniform vec3 deep,mid,low,weed;
void main(){vec2 p=gl_FragCoord.xy/uRes.y;
  vec2 b=mat2(.94,.34,-.34,.94)*p;float hair=noise(b*vec2(9.,170.)),big=noise(b*vec2(1.5,2.6)+vec2(uT*.008,3.))*.72+noise(b*vec2(5.,13.)+7.)*.28;
  float n=big+(hair-.5)*.16;
  vec3 c=mix(deep,mid,smoothstep(.52,.535,n));c=mix(c,low,smoothstep(.375,.36,n));
  vec4 s=texture(uP,p*vec2(.62,1.24)+vec2(.13,.21));float show=smoothstep(.34,.60,big+.10*(hair-.5));
  c=mix(c,low,show*.75*smoothstep(.3,.7,s.b));c=mix(c,weed,show*.34*smoothstep(.4,.7,s.g));c=mix(c,weed*1.25,show*.42*smoothstep(.4,.7,s.r));
  o=vec4(c,1.);}`;
  const THRU = WATER + `
out vec4 o;uniform sampler2D uP;void main(){vec2 uv=gl_FragCoord.xy/uRes;o=vec4(texture(uP,uv+slope(uv)*.022*vec2(uRes.y/uRes.x,1.)).rgb+dither(gl_FragCoord.xy),1.);}`;
  // the surface: the figures and the moon lying on it, a few lines of light, and every ring that anything has made
  const SURF = WATER + `
out vec4 o;uniform sampler2D uL;uniform vec3 line,moonc,crat,ringl,ringd;uniform vec3 uMoon;uniform vec4 uText,uHit,uXs;
float pick(vec4 v,float x){return x<0.?(x<-uBox.w?v.x:v.y):(x<uBox.w?v.z:v.w);}
/* dabs of light, long and flat, in rows that slide a little */
float dabs(vec2 m,float hh,float s,out float rn,out vec2 at){vec2 z=vec2(hh*4.6,hh),u=m/z;float row=floor(u.y),sl=h1(row*3.7+s)*7.+.05*sin(uT*.35+row*2.);u.x+=sl;vec2 id=vec2(floor(u.x),row),f=fract(u)-.5;rn=hash(id+s*23.);float r2=hash(id.yx+7.+s);at=(vec2(id.x+.5-sl,row+.5))*z;
  float w=.18+.30*rn,l=(1.-pow(abs(f.x)/w,2.))*(.15+.25*r2);return smoothstep(-.02,.05,l-abs(f.y+.22*f.x*(r2-.5)));}
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=gl_FragCoord.xy/uRes.y,g=slope(uv);vec4 c=vec4(0.);float H=uRes.y,on=0.;
  /* ---- the time ---- */
  float S=uBox.z/H;vec2 k0=p-uBox.xy/H;
  if(abs(k0.x)<uSpan.x*.56*S&&abs(k0.y)<.86*S){
    float hs=pick(uHit,k0.x/S),e=smoothstep(0.,.10,hs)*(1.-smoothstep(.55,2.3,hs)),half_=step(.50,hs);vec2 ctr=vec2(pick(uXs,k0.x/S)*S,0.);        /* seconds since a fish struck this figure */
    vec2 w=clamp(g*.16,-.014,.014);w.x+=S*(.0016*sin(p.y*46.+uT*.6)+.0014*sin(p.y*21.-uT*.4));w-=(k0-ctr)*e*(.10+.20*h1(floor(k0.y/(S*.06))));float rim=smoothstep(.56,.34,length((k0-ctr)/S*vec2(1.15,.80)));                              /* water is never quite still */
    float row=floor(p.y/(S*.030)+.35*sin(p.x*9.));w.x+=S*e*(h1(row*1.7)-.5)*.20;w.y+=S*e*(noise(vec2(p.x*14.,uT*.7))-.5)*.06;    /* and at the minute it is not still at all */
    vec2 q=p+w;float d=digitsAt(q*H,half_)+(noise(q*vec2(26.,120.)/S*.36)-.5)*.010;d+=e*.05;
    float rn,rk;vec2 at,ak;float dk=dabs(k0+w*.6,S*.030,2.,rn,at),d2=digitsAt((p-k0-w*.6+at+w)*H,half_);                   /* each dab is lit or not as a whole */
    float a=smoothstep(.005,-.005,d);
    /* thin troughs lie across the strokes, more where the water moves */
    float rough=clamp(length(g)*5.-.12,0.,1.),tr=dabs(k0+w*.4+3.1,S*.052,5.,rk,ak);a*=1.-tr*step(.93-.30*rough-.50*e,rk)*.80*step(.18,abs(k0.x/S));
    a=max(a,dk*step(d2,.020+.075*e*rim+.02*rough)*step(.02,d2+.05+.05*e)*step(.84-.40*e*rim-.20*rough,rn));
    a*=1.-.30*e*e;
    vec3 mc=mix(moonc,crat,smoothstep(.55,.60,noise(q*vec2(5.,9.))*.85+.15*noise(q*vec2(24.,130.)))*.55);
    c=mix(c,vec4(mc,1.),a*.93);on=a;
  }
  /* ---- the moon they are made of ---- */
  if(uMoon.z>0.){vec2 m=p+clamp(g*.12,-.010,.010)-uMoon.xy;float r0=length(m)/uMoon.z;if(r0<1.8){m.x+=uMoon.z*(.022*sin(m.y*70.+uT*.5)+.016*sin(m.y*41.-uT*.35));
    float a=smoothstep(1.,.96,length(m)/uMoon.z+.04*(noise(m*40.+uT*.1)-.5)),rn,rk;vec2 at,ak;float tr=dabs(m+5.3,uMoon.z*.17,4.,rk,ak);a*=1.-tr*step(.74,rk)*.9;
    float dk=dabs(m,uMoon.z*.15,9.,rn,at),ra=length(at*vec2(.8,1.))/uMoon.z;a=max(a,dk*step(.9,ra)*step(ra,1.42)*step(.55+.9*(ra-.9),rn));
    vec3 mc=mix(moonc,crat,smoothstep(.52,.56,noise(m/uMoon.z*1.7+4.))*.8);c=mix(c,vec4(mc,1.),a*.94);on=max(on,a);}}
  /* a few lines of light, and the rings */
  vec2 q=p+clamp(g*.16,-.012,.012);vec2 l=mat2(.94,.34,-.34,.94)*q+.005*vec2(sin(q.y*13.+uT*.4),sin(q.x*9.+uT*.5));float by=smoothstep(.46,.74,noise(q*vec2(1.5,2.2)+vec2(uT*.03,5.)));
  vec2 lu=l*vec2(.72,1.44)+vec2(uT*.008,0.);float ln=texture(uL,lu).a*smoothstep(.0,.10,by-1.+textureLod(uL,lu,2.5).a*1.25);
  vec2 tw=abs(p-uText.xy)-uText.zw;float quiet=smoothstep(.07,-.02,length(max(vec2(tw.x*.22,tw.y)+.02,0.))-.02);
  c=mix(c,vec4(line,1.),ln*.34*(1.-on)*(1.-quiet));
  float s=dot(g,vec2(-.55,.83));c=mix(c,vec4(ringd,1.),smoothstep(.012,.07,-s)*.38*(1.-on));c=mix(c,vec4(ringl,1.),smoothstep(.016,.030,s)*smoothstep(.075,.045,s)*.24*(1.-on)*(1.-.7*quiet)*step(.40,noise(l*vec2(16.,90.))));
  c=mix(c,vec4(ringd,1.),.34*quiet*(1.-on));
  o=c;}`;
  const FISHV = `#version 300 es
precision highp float;in vec2 a;in vec2 b;out vec2 v;out vec2 w;uniform vec2 uRes,uOff;void main(){v=b;w=(a+uOff);gl_Position=vec4(w*uRes.y/uRes*2.-1.,0.,1.);}`;
  const FISH = WATER + `
in vec2 v;in vec2 w;out vec4 o;uniform sampler2D uP;uniform vec3 sea,mul;uniform float uDeep,uFlat,uFade;uniform vec4 uCut;uniform float uBlink,uPulse,uBig;
void main(){vec2 g=slope(gl_FragCoord.xy/uRes);vec2 q=v+g*vec2(.03,.07);if(uPulse!=0.){vec2 z=v*512.-vec2(262.,285.);q-=z/512.*uPulse*exp(-dot(z,z)/5200.);}if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 t=textureGrad(uP,uCut.xy+q*uCut.zw,dFdx(v)*uCut.zw,dFdy(v)*uCut.zw);if(t.a<.01)discard;vec3 c=t.rgb/t.a;if(uBlink>.5){vec2 z=v*512.;float e=min(length(z-vec2(248.,343.)),length(z-vec2(210.7,275.)));c=mix(c,vec3(.62,.74,.27),step(e,12.5));}c*=mul;
  if(uBig>.5){float y=abs(v.y*2.-1.);c=mix(c,vec3(dot(c,vec3(.33))),.25)*mix(vec3(1.25),vec3(.34,.40,.50),smoothstep(.05,.95,y));float jn=smoothstep(.62,.76,v.x)*smoothstep(.96,.82,v.x),ry=noise(vec2(v.x*5.,(v.y-.5)/(.35+max(0.,v.x-.70)*2.2)*34.));c=mix(c,vec3(.13,.14,.25)*(.60+.95*smoothstep(.3,.75,ry)),jn*.82);}   /* only its back is in the light; its sides go down into the dark */
  c=mix(c,sea,uDeep);float a=t.a*uFade;if(uFlat>0.){c=sea;a*=uFlat;}o=vec4(c*a,a);}`;
  const VEIL = `
out vec4 o;uniform vec3 cV,cW;void main(){float a=.955*smoothstep(0.,1.,uDim),b=.93*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy)+.30*(noise(gl_FragCoord.xy/uRes.y*vec2(5.,42.))-.5)*step(1.,uCalm.z));o=vec4(cV*a+cW*b*(1.-a),a+b*(1.-a));}`;
  const DAY = paints({
    isha: { deep: '#0e2036', mid: '#142b44', low: '#0a1727', weed: '#15303a', line: '#5f8ea0', moonc: '#f6edd0', crat: '#e2d3a4', ringl: '#9fc3c4', ringd: '#050b16', mul: [.92, .93, .98], leaf: [.55, .66, .72], moon: [1], sh: '#040914' },
    fajr: { deep: '#13263f', mid: '#1c3550', low: '#0d1b30', weed: '#234450', line: '#d9a994', moonc: '#fbe6cf', crat: '#eccbab', ringl: '#e8cdbb', ringd: '#0a1526', mul: [.94, .92, .98], leaf: [.68, .74, .82], moon: [.85], sh: '#081222' },
    sunrise: { deep: '#123c44', mid: '#1a4d50', low: '#0c2c36', weed: '#245a50', line: '#e8cf98', moonc: '#ffe7b0', crat: '#f7d087', ringl: '#efe0b4', ringd: '#08222b', mul: [1, .97, .92], leaf: [.85, .88, .78], moon: [0], sh: '#071d25' },
    dhuhr: { deep: '#11444c', mid: '#18585c', low: '#0b323b', weed: '#236658', line: '#bfe3d0', moonc: '#f8f6e2', crat: '#e4e6c4', ringl: '#d4eedf', ringd: '#07272f', mul: [1, 1, .97], leaf: [.92, .97, .86], moon: [0], sh: '#06212a' },
    asr: { deep: '#1c4640', mid: '#285a4a', low: '#123331', weed: '#3a6847', line: '#e9d79a', moonc: '#fbebbb', crat: '#f0d38f', ringl: '#efe2b2', ringd: '#0c2725', mul: [1.02, .97, .88], leaf: [.93, .90, .74], moon: [0], sh: '#0a211f' },
    maghrib: { deep: '#2a2146', mid: '#3b2a55', low: '#1b1633', weed: '#47345a', line: '#e79a7c', moonc: '#ffdcb4', crat: '#f3b98a', ringl: '#f0b9a0', ringd: '#130f26', mul: [1, .90, .92], leaf: [.72, .68, .78], moon: [.7], sh: '#100c20' },
  }), tint = mixer(DAY);

  const GW = 128, NS = 32, STEP = .007;
  let TH, still, stillAt = -9, T, wtex, GH = 58, hgt, vel, tmp, fishMesh, FL, SU, FI, VE, A = 2.2, fish = [], xs = [0, 0, 0, 0], tapSeen = -99, rain = 3, food = [], struck = [9, 9, 9, 9], caller = null, called = '', old = null, nextOld = 22, gloom = 0;
  const rnd = (a, b) => a + (b - a) * Math.random(), clampA = (v, a, b) => Math.max(a, Math.min(b, v));
  const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), wav = (t, s) => Math.sin(t * .29 + s) * .5 + Math.sin(t * .157 + s * 1.7) * .3 + Math.sin(t * .071 + s * 2.9) * .2;
  function touch(x, y, v, r = 1.4) { const cx = x / A * GW, cy = y * GH, R2 = Math.ceil(r * 2); for (let j = Math.max(1, Math.floor(cy - R2)); j <= Math.min(GH - 2, cy + R2); j++) for (let i = Math.max(1, Math.floor(cx - R2)); i <= Math.min(GW - 2, cx + R2); i++) { const d = ((i - cx) ** 2 + (j - cy) ** 2) / (r * r); vel[j * GW + i] -= v * Math.exp(-d); } }
  function ripple() { for (let j = 1; j < GH - 1; j++) for (let i = 1, o = j * GW + 1; i < GW - 1; i++, o++) vel[o] = (vel[o] + (hgt[o - 1] + hgt[o + 1] + hgt[o - GW] + hgt[o + GW] - 4 * hgt[o]) * .21) * .970; for (let o = 0; o < hgt.length; o++) hgt[o] = (hgt[o] + vel[o]) * .996; }
  const lean = (x, y) => { const i = clampA(x / A * GW | 0, 1, GW - 2), j = clampA(y * GH | 0, 1, GH - 2), o = j * GW + i; return [hgt[o + 1] - hgt[o - 1], hgt[o + GW] - hgt[o - GW]]; };
  /* ---------- the koi ----------
     A fish does not turn like a boat: the head chooses, and the body goes through the water where the head went. So the head
     leaves a trail and the body lies along it. The tail beats a few times, then the fish folds its fins out and glides. */
  const KOI = [   // L: length, v: cruising speed, in heights of the screen
    { k: 0, L: .54, v: .082 }, { k: 3, L: .46, v: .078 }, { k: 2, L: .40, v: .080 }, { k: 1, L: .34, v: .076 },
  ];
  function hatchlings() { fish = KOI.map((K, i) => { const x = A * [.30, .74, .62, .16][i], y = [.24, .30, .80, .70][i], h = [.2, 2.7, 3.4, -.5][i], trail = []; for (let s = 0; s < K.L * 1.3; s += STEP) trail.push([x - Math.cos(h) * s, y - Math.sin(h) * s]); return { ...K, i, x, y, h, tr: 0, sp: K.v, amp: .5, beat: rnd(0, 6), seed: i * 7.3 + 1, dep: .4, trail, push: rnd(0, 3), on: true, power: .5, rib: new Float32Array(NS * 8), fin: new Float32Array(48), sp2: Array.from({ length: NS }, () => [0, 0, 0, 0]) }; }); }
  function swim(f, dt, t, W, goal) {
    const L = f.L; let turn = wav(t * .9, f.seed) * .5, hurry = 1;
    const la = L * .62, ax = f.x + Math.cos(f.h) * la, ay = f.y + Math.sin(f.h) * la, mx = .24, my = .25;                       // it sees the bank coming and goes along it
    const out = Math.max(0, mx - ax, ax - (W - mx)) / mx + Math.max(0, my - ay, ay - (1 - my)) / my;
    if (out > 0) turn += angTo(f.h, Math.atan2(.5 + .3 * wav(t * .2, f.seed + 3) - f.y, W * (.5 + .36 * wav(t * .2, f.seed + 5)) - f.x)) * Math.min(3, out * 2.4);
    const pal = f.buddy != null ? fish[f.buddy] : null;
    for (const o of fish) if (o !== f) { const dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy) || 1e-3, r = (L + o.L) * .52, rel = angTo(f.h, Math.atan2(dy, dx)); if (d < r && Math.abs(rel) < 2) turn -= Math.sign(rel || 1) * (1 - d / r) * 1.8; else if (o !== pal && d < .70 && Math.abs(rel) < 1.8) turn -= Math.sign(rel || 1) * (1 - d / .70) * .4; }
    if (pal) { const X = pal.x - Math.cos(pal.h) * pal.L * .9 + Math.cos(pal.h + 1.57) * pal.L * .55, Y = pal.y - Math.sin(pal.h) * pal.L * .9 + Math.sin(pal.h + 1.57) * pal.L * .55, d = Math.hypot(X - f.x, Y - f.y); if (d > L * .5) { turn += angTo(f.h, Math.atan2(Y - f.y, X - f.x)) * Math.min(.7, d / (L * 3.5)); hurry += Math.min(.35, d / (L * 8)); } }
    if (goal) { const d = Math.hypot(goal[0] - f.x, goal[1] - f.y); turn = turn * .25 + angTo(f.h, Math.atan2(goal[1] - f.y, goal[0] - f.x)) * 2; hurry = clampA(goal[2] || (d > L ? 1.9 : 1.2), .5, 2.6); }
    if (old && !goal) for (const i of [1, 6, 12, 18, 24]) { const m = old.sp2[i], dx = m[0] - f.x, dy = m[1] - f.y, d = Math.hypot(dx, dy) || 1e-3; if (d < .56) { turn -= Math.sign(angTo(f.h, Math.atan2(dy, dx)) || 1) * (1 - d / .56) * 4.5; hurry = Math.max(hurry, 1.4 + 1.8 * (1 - d / .56)); } }
    const lim = Math.max(.20, f.sp / (L * (goal ? .30 : .40))) * (1 + Math.min(.9, out * .7)); f.tr += (clampA(turn, -lim, lim) - f.tr) * Math.min(1, dt * (goal ? 2.4 : 1.3)); f.h += f.tr * dt;   // a big fish needs room to come about
    // a few beats, then a glide; a turn or an errand wants the tail as well
    if (t > f.push) { f.on = !f.on; f.push = t + (f.on ? rnd(1.4, 2.8) : rnd(1.8, 4.2)); }
    const work = Math.min(1.35, (f.on ? .80 : .08) + Math.abs(f.tr) * .5 + (hurry - 1) * .5); f.power += (work - f.power) * Math.min(1, dt * (work > f.power ? 2.4 : 1.1));
    f.sp += (f.v * (.50 + .95 * f.power) * Math.max(1, hurry * .85) - f.sp) * Math.min(1, dt * (f.power > .6 ? 1.3 : .45)); f.beat += dt * (.7 + 3.4 * f.power + Math.min(1, f.sp / L) * 5);
    f.x += Math.cos(f.h) * f.sp * dt; f.y += Math.sin(f.h) * f.sp * dt; const last = f.trail[0]; if (Math.hypot(f.x - last[0], f.y - last[1]) > STEP) { f.trail.unshift([f.x, f.y]); if (f.trail.length > 130) f.trail.length = 130; }
    f.dep += ((goal ? 0 : .40 + .34 * wav(t * .22, f.seed + 11)) - f.dep) * Math.min(1, dt * (goal ? .9 : .4));
  }
  /* The old one. Longer than the pond is wide, and nobody has seen all of it at once. Every so often it goes by underneath,
     without hurry; the water darkens, the others get out of its way, and on the hour it comes up nearly to the light. */
  function rouse(t, hour) { const L = 2.5, s = Math.random() < .5 ? 1 : -1, y = hour ? .52 : rnd(.36, .62), h = s > 0 ? rnd(-.10, .10) : Math.PI + rnd(-.10, .10), x = s > 0 ? -.30 : A + .30, trail = []; for (let q = 0; q < L * 1.15; q += .05) trail.push([x - Math.cos(h) * q, y - Math.sin(h) * q]);
    return { k: Math.random() < .6 ? 3 : 0, L, x, y, y0: y, h0: h, h, s, t0: t, w0: rnd(0, 6), hour, tr: 0, power: .55, beat: 0, dep: .8, trail, rib: new Float32Array(NS * 8), fin: new Float32Array(48), sp2: Array.from({ length: NS }, () => [0, 0, 0, 0]) }; }
  function pass(f, dt, t) {
    const age = t - f.t0 - 3; if (age < 0) return true; const v = (f.hour ? .21 : .155) * (1 + .16 * Math.sin(age * .52)); f.h = f.h0 + .30 * Math.sin(age * .40 + f.w0) * f.s; f.x += Math.cos(f.h) * v * dt; f.y += (Math.sin(f.h) * v * .9 + (f.y0 - f.y) * .06) * dt;
    f.beat += dt * 1.15; f.power = .50 + .18 * Math.sin(age * .52 + 1); const l = f.trail[0]; if (Math.hypot(f.x - l[0], f.y - l[1]) > .05) { f.trail.unshift([f.x, f.y]); if (f.trail.length > 72) f.trail.length = 72; }
    f.dep += ((f.hour ? .24 : .40) - f.dep) * Math.min(1, dt * .35); const tail = f.sp2[NS - 1][0]; return age < 6 || (f.s > 0 ? tail < A + .15 : tail > -.15);
  }
  function shape(f, grow) {
    const L = f.L * grow, S2 = f.sp2, rib = f.rib, H = L * KH / KW * .62, seg = L / (NS - 1), amp = L * (.022 + .062 * f.power); let j = 0, a = [f.x, f.y], b = f.trail[0], left = Math.hypot(a[0] - b[0], a[1] - b[1]), run = 0;
    for (let i = 0; i < NS; i++) { const s = i * seg; while (run + left < s && j < f.trail.length - 1) { run += left; a = f.trail[j]; b = f.trail[++j]; left = Math.hypot(a[0] - b[0], a[1] - b[1]); } const u = left > 1e-6 ? (s - run) / left : 0; S2[i][0] = a[0] + (b[0] - a[0]) * u; S2[i][1] = a[1] + (b[1] - a[1]) * u; }
    for (let z = 0; z < 4; z++) for (let i = 1; i < NS - 1; i++) { const p = S2[i]; p[0] = (S2[i - 1][0] + 2 * p[0] + S2[i + 1][0]) / 4; p[1] = (S2[i - 1][1] + 2 * p[1] + S2[i + 1][1]) / 4; }
    const dir = i => { const p = S2[Math.max(0, i - 2)], q = S2[Math.min(NS - 1, i + 2)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; S2[i][2] = (p[0] - q[0]) / l; S2[i][3] = (p[1] - q[1]) / l; };
    for (let i = 0; i < NS; i++) dir(i);
    for (let i = 0; i < NS; i++) { const u = i / (NS - 1), s = amp * (.16 * (1 - u) * (1 - u) + 1.25 * Math.pow(u, 1.9)) * Math.sin(f.beat - u * 4.6), p = S2[i]; p[0] -= p[3] * s; p[1] += p[2] * s; }     // the wave runs from the shoulders to the tail and grows on its way
    for (let i = 0; i < NS; i++) dir(i);
    for (let i = 0; i < NS; i++) { const p = S2[i], u = i / (NS - 1), o = i * 8; rib[o] = p[0] - p[3] * H; rib[o + 1] = p[1] + p[2] * H; rib[o + 2] = u; rib[o + 3] = 0; rib[o + 4] = p[0] + p[3] * H; rib[o + 5] = p[1] - p[2] * H; rib[o + 6] = u; rib[o + 7] = 1; }
    const root = S2[Math.round(NS * .19)]; for (const s of [1, -1]) {   // the arms: spread on the glide, folded on the beat, and the inside one out in a turn
      const slow = 1 - Math.min(1, f.power), flap = -.10 + .55 * slow + .22 * Math.sin(f.beat * .35 + (s > 0 ? 0 : 1.3)) * slow + s * f.tr * .30, z = L * .165, an = Math.atan2(-root[3], -root[2]) - s * (.25 + flap), ca = Math.cos(an), sa = Math.sin(an), ox = root[0] - root[3] * s * L * .046, oy = root[1] + root[2] * s * L * .046, P = (u, v) => { const X = (u - .05) * z, Y = (v - .10) * z * s; return [ox + ca * X + sa * Y, oy + sa * X - ca * Y, u, v]; };
      f.fin.set([...P(0, 0), ...P(1, 0), ...P(0, 1), ...P(0, 1), ...P(1, 0), ...P(1, 1)], s > 0 ? 0 : 24); }
  }
  // light on water, as a printmaker cuts it: little families of bowed lines, thick in the middle. It repeats
  function glints() {
    const W = 1024, Hh = 512, [c, x] = sheet(W, Hh); seed(63);
    for (let i = 0; i < 21; i++) { const X = ra(0, W), Y = (i + ra(0, 1)) / 21 * Hh, l = ra(26, 190), n = R() < .74 ? 1 : 2, up = ra(-1, 1) > 0 ? 1 : -1; for (let q = 0; q < n; q++) { const s0 = Math.floor(R() * 2e9) + 1, s = l * (1 - q * .24) * .5, o = ra(-10, 14), b = ra(5, 12) * up; for (const ox of [-W, 0, W]) for (const oy of [-Hh, 0, Hh]) { if (Y + oy < -60 || Y + oy > Hh + 60) continue; seed(s0); const cx = X + ox + o, cy = Y + oy + q * 11; pen(x, [[cx - s, cy + b * .8], [cx - s * .45, cy - b * .2], [cx + s * .1, cy - b * .5], [cx + s * .6, cy + b * .1], [cx + s, cy + b]], (l < 70 ? 3 : 5.4) - q, { col: '#fff' }); } } }
    return c;
  }
  // the bed of the pond, in three paints: red is a stone's lit side, green its shade, blue the ink round it. It repeats
  function bed() {
    const W = 1024, Hh = 512, [c, x] = sheet(W, Hh); seed(91); const L = [];
    for (let i = 0; i < 900 && L.length < 74; i++) { const k = R(), r = k < .16 ? ra(56, 82) : k < .5 ? ra(30, 48) : ra(12, 24), a = [ra(0, W), ra(0, Hh), r, ra(.62, .9), ra(-.7, .7)]; if (Math.sin(a[0] / W * TAU * 2 + 1.2) + Math.cos(a[1] / Hh * TAU + a[0] / W * TAU) < -.35) continue; if (L.every(b => { let dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); dx = Math.min(dx, W - dx); dy = Math.min(dy, Hh - dy); return Math.hypot(dx, dy) > (r + b[2]) * .80; })) L.push(a); }
    for (const [X, Y, r, q, t] of L) { const s0 = Math.floor(R() * 2e9) + 1; for (const ox of [-W, 0, W]) for (const oy of [-Hh, 0, Hh]) { if (X + ox + r * 1.3 < 0 || X + ox - r * 1.3 > W || Y + oy + r * 1.3 < 0 || Y + oy - r * 1.3 > Hh) continue; seed(s0); x.save(); x.translate(X + ox, Y + oy); x.rotate(t); const P = patch(0, 0, r, r * q, 9, .10); blob(x, P, '#0f0'); x.save(); trace(x, P, true); x.clip();
      for (let i = 0; i < 4; i++) drag(x, [[-r, -r * q * (.62 - i * .20)], [-r * .1, -r * q * (.86 - i * .24)], [r * (.75 - i * .2), -r * q * (.52 - i * .18)]], r * .30, '#f00', .3 + i * .16); if (r > 26) for (let i = 0; i < 5; i++) { x.fillStyle = '#0f0'; x.beginPath(); x.arc(ra(-.6, .4) * r, ra(-.6, 0) * r * q, ra(1.5, 4), 0, TAU); x.fill(); } x.restore();
      pen(x, P.filter((_, i) => i % 6 === 0), Math.max(3, r * .09), { col: '#00f', closed: true }); if (r > 40) hatch(x, [[r * .75, -r * q * .2], [r * .72, r * q * .42], [r * .1, r * q * .84]], .05, .95, r * .3, Math.PI * 1.15, 8, 2.6); x.restore(); } }
    return c;
  }
  return {
    font: '400 $px "Yuji Syuku"', gap: .02, colonGap: .36, morphTime: 3.4, stagger: 0, sharp: 1.75,
    glyph(x, d, slot, cx, cy, h) { x.save(); x.translate(cx, cy); x.fillStyle = '#fff'; for (const S of Myth.hand.figures()[d]) for (const [a, b, w] of curve(S, false, 22)) { x.beginPath(); x.arc(a * h * 1.02, b * h * .94, h * (.026 + w * .40), 0, TAU); x.fill(); } x.restore(); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * h * .008, cy + s * h * .16, h * .046, h * .040, 0, 0, TAU); x.fill(); } },
    digits(k, d, s, old, clock) { xs = k.xs; if (old !== null) struck = clock.changed.map(c => c ? 1e-4 : 9); },
    async init(k) {
      const g = k.gl; FL = k.quad(FLOOR); TH = k.quad(THRU); still = k.target(1); SU = k.quad(SURF); FI = k.program(FISHV, FISH, ['a', 'b']); VE = k.quad(VEIL); if (!FL || !TH || !SU || !FI || !VE) throw new Error('suigetsu');
      fishMesh = k.mesh([['a', 2], ['b', 2]], new Float32Array(NS * 8), true); wtex = k.tex();
      T = await pictures(k, 'suigetsu', ['koi0', 'koi1', 'koi2', 'koi3', 'fins', 'pads', 'shade', 'bed', 'glints']); for (const n of ['bed', 'glints']) { g.bindTexture(g.TEXTURE_2D, T[n]); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT); }
    },
    paint: () => ({ koi0: carp(0), koi1: carp(1), koi2: carp(2), koi3: carp(3), bed: bed(), glints: glints(), fins: (() => { const [c, x] = sheet(384, 384); for (let i = 0; i < 4; i++) x.drawImage(fin(i), (i & 1) * 192, (i >> 1) * 192); return c; })(), pads: pads(), shade: shade() }),
    enter() { tint.reset(); fish = []; food = []; struck = [9, 9, 9, 9]; caller = null; called = ''; old = null; nextOld = 0; gloom = 0; },
    frame(k, f) {
      const g = k.gl, h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], C = tint.at(k, f), grow = k.mix(1, .84, pk);
      const A1 = f.W / h; if (Math.abs(A1 - A) > .01 || !hgt) { A = A1; GH = Math.max(24, Math.min(240, Math.round(GW / A))); hgt = new Float32Array(GW * GH); vel = new Float32Array(GW * GH); fish = []; }
      if (!fish.length) hatchlings();
      const slot = i => [F[0] + xs[i] * F[2], F[1]];
      // some seconds before the minute a fish for every figure that will change comes round and lines up on it; with the minute it strikes
      const now = new Date(), left = 60 - now.getSeconds() - now.getMilliseconds() / 1000, four = d => String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0'), a0 = four(now), a1 = four(new Date(now.getTime() + 60000)), LUNGE = .55;
      if (left < 13 && left > 1.5 && called !== a1) { called = a1; caller = []; const free = fish.slice(); for (const i of [3, 2, 1, 0]) if (a0[i] !== a1[i] && free.length) { const S = slot(i), q = free.reduce((b, c) => Math.hypot(c.x - S[0], c.y - S[1]) + c.i * .06 < Math.hypot(b.x - S[0], b.y - S[1]) + b.i * .06 ? c : b); free.splice(free.indexOf(q), 1); caller.push({ i, f: q, lag: (3 - i) * .16, from: null }); } }
      if (caller && f.turn > 2 && f.turn < 40 && left > 14) caller = null;
      // where the water is broken, the light breaks: a slap at each figure that changes, one after the other
      struck.forEach((s, i) => { if (s < 8) { const was = s, at_ = (3 - i) * .16; struck[i] = s + dt; const S = slot(i); if (was <= at_ && struck[i] > at_) { touch(S[0], S[1], .55, 2.2); touch(S[0] + .05, S[1] - .22 * F[2], .22, 1.4); touch(S[0] - .06, S[1] + .20 * F[2], .22, 1.4); } if (struck[i] > 7) struck[i] = 9; } });
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const X = f.tap[0] / h, Y = f.tap[1] / h; touch(X, Y, .30, 1.4); food.push({ x: X, y: Y, t, n: 3 }); if (food.length > 3) food.shift(); }
      food = food.filter(q => t - q.t < 14 && q.n > 0);
      for (const q of fish) {
        let goal = null, dart = null; const job = caller && caller.find(c => c.f === q);
        if (job) {
          const S = slot(job.i), to = left > 30 ? job.lag - f.turn : left + job.lag;                                        // seconds until its strike; below nothing once it has struck
          if (to > LUNGE) { job.side ??= S[0] < A * .30 ? 1 : S[0] > A * .62 ? -1 : q.x < S[0] ? -1 : 1; const X = clampA(S[0] + job.side * (.30 + q.L * .45), .26, A - .26), Y = clampA(S[1] - .16, .1, .9), d = Math.hypot(X - q.x, Y - q.y); goal = d < .10 || job.near ? (job.near = 1, [S[0], S[1], .22]) : [X, Y, d / Math.max(.8, to - 1.6) / q.v]; }   // it hangs there, looking at it
          else if (to > 0 || job.from && !job.hit) {                                                                        // the strike itself: off its mark slowly, then all at once, and always home
            job.from ??= [q.x, q.y, q.h]; const [x0, y0, h0] = job.from, d = Math.hypot(S[0] - x0, S[1] - y0), u = Math.min(1, 1 - Math.max(0, to) / LUNGE), e = u * u * (1.6 - .6 * u), X = x0 + Math.cos(h0) * d * .4, Y = y0 + Math.sin(h0) * d * .4, P = v => [(1 - v) ** 2 * x0 + 2 * v * (1 - v) * X + v * v * S[0], (1 - v) ** 2 * y0 + 2 * v * (1 - v) * Y + v * v * S[1]], p = P(e), b = P(Math.max(0, e - .02)), n = P(Math.min(1, e + .02));
            dart = [p[0], p[1], Math.atan2(n[1] - b[1], n[0] - b[0])]; if (u >= 1) { job.hit = 1; q.sp = q.v * 4; } }
          else if (to > -1.4) { job.out ??= [clampA(q.x + Math.cos(q.h) * .7, .2, A - .2), clampA(q.y + Math.sin(q.h) * .3 - .25, .16, .84)]; goal = [...job.out, 1.5]; }
        }
        else { let b = 9; for (const m of food) if (t - m.t > .25 + q.i * .28) { const d = Math.hypot(m.x - q.x, m.y - q.y); if (d < b && d < 1.3) { b = d; goal = [m.x, m.y]; if (d < q.L * .14) { m.n--; touch(m.x, m.y, .16, 1); m.x += rnd(-.05, .05); m.y += rnd(-.05, .05); } } } }
        if (dart) { [q.x, q.y] = dart; q.h = dart[2]; q.tr = 0; q.power += (1.5 - q.power) * Math.min(1, dt * 12); q.beat += dt * 17; q.dep += (0 - q.dep) * Math.min(1, dt * 6); q.trail.unshift([q.x, q.y]); if (q.trail.length > 130) q.trail.length = 130; }
        else swim(q, dt, t, A, goal); shape(q, grow);
        const near = 1 - Math.min(1, q.dep * 1.7); if (near > 0) { const tail = q.sp2[NS - 3], sh = q.sp2[4]; touch(tail[0], tail[1], Math.sin(q.beat) * .010 * near * q.power, 1.3); touch(sh[0], sh[1], .006 * near * Math.min(1.5, q.sp * 8), 1.8); }
        if (q.dep < .16 && t > (q.kiss || 6)) { q.kiss = t + rnd(25, 60); touch(q.x, q.y, .10, 1); }             // a kiss at the surface
      }
      /* the old one goes by */
      if (!nextOld) nextOld = t + rnd(16, 26); const hour = a0.slice(0, 2) !== a1.slice(0, 2);
      if (!old && (hour && left < 7 && left > 5 || t > nextOld && !(hour && left < 45) && left > 8)) old = rouse(t, hour && left < 7);
      if (old) { if (pass(old, dt, t)) { shape(old, 1); } else { old = null; nextOld = t + rnd(55, 120); } }
      gloom += ((old ? 1 : 0) - gloom) * Math.min(1, dt * .5);
      if (t > rain) { rain = t + rnd(6, 14); touch(rnd(0, A), rnd(0, 1), .06, 1); }                              // a gnat, a bubble
      ripple(); if (dt > .02) ripple();
      g.bindTexture(g.TEXTURE_2D, wtex); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, GW, GH, 0, g.RED, g.FLOAT, hgt);
      /* ---------- drawing ---------- */
      const PADS = [[k.mix(A - .13, A * (A > 1 ? .9 : .86), pk), k.mix(.085, A > 1 ? -.18 : .05, pk), .27, 0, .3], [.085, k.mix(.06, .05, pk), .23, 1, -.4], [k.mix(A - .33, A * .66, pk), k.mix(.0, -.12, pk), .15, 2, 2.0], [.02, .27, .13, 2, 2.4]];
      const W = { uW: wtex }; k.blend(null); if (t - stillAt > .1 || still.w !== f.W || still.h !== f.H) { stillAt = t; k.into(still); const dk = c => c.map(v => v * (1 - .34 * gloom)); k.use(FL, { uP: T.bed, deep: dk(C.deep), mid: dk(C.mid), low: dk(C.low), weed: dk(C.weed) }); k.fill(); }
      k.into(null); k.use(TH, { ...W, uP: still.t }); k.fill(); k.blend('over');
      if (f.dim < .995) {
        const ONE = [0, 0, 1, 1], strip = (tex, data, n, md, o) => { k.use(FI, { ...W, uP: tex, sea: o.sea || C.deep, mul: o.mul || C.mul, uDeep: o.deep || 0, uFlat: o.flat || 0, uFade: o.fade ?? 1, uCut: o.cut || ONE, uBlink: o.blink || 0, uPulse: o.pulse || 0, uBig: o.big || 0, uOff: o.off || [0, 0] }); fishMesh.set(data, n); fishMesh.draw(md); };
        if (old) { const c = old, cut = [(c.k & 1) * .5, (c.k >> 1) * .5, .5, .5], all = o => { strip(T.fins, c.fin, 12, g.TRIANGLES, { ...o, cut, fade: o.big ? .55 : 1 }); strip(T['koi' + c.k], c.rib, NS * 2, g.TRIANGLE_STRIP, o); }; for (const s of [1, 2, 3]) all({ flat: .26, sea: C.sh, off: [.022 * s, -.030 * s] }); all({ big: 1, deep: c.dep, sea: C.low, mul: [.62, .70, .84] }); }
        for (const c of [...fish].sort((a, b) => b.dep - a.dep)) { const s = .016 + .034 * c.dep, cut = [(c.k & 1) * .5, (c.k >> 1) * .5, .5, .5], all = o => { strip(T.fins, c.fin, 12, g.TRIANGLES, { ...o, cut }); strip(T['koi' + c.k], c.rib, NS * 2, g.TRIANGLE_STRIP, o); }; all({ flat: .42, sea: C.sh, off: [s * .6, -s] }); all({ deep: .04 + .44 * c.dep }); }
        k.use(SU, { ...W, uL: T.glints, line: C.line, moonc: C.moonc, crat: C.crat, ringl: C.ringl, ringd: C.ringd, uHit: struck.map((s, i) => s < 8 ? s - (3 - i) * .16 : 9), uXs: xs, uText: [F[0], F[1] - .665 * F[2], 1.12 * F[2], .085 * F[2]], uMoon: [A < 1 ? A * .76 : k.mix(A - .20, .085, pk), A < 1 ? .905 : k.mix(.80, .905, pk), A < 1 ? .038 : k.mix(.082, .050, pk) * (C.moon[0] > .1 ? 1 : 0)] }); k.fill();
        const quadOf = (x, y, w, hh, a) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => { const X = (u - .5) * w, Y = (.5 - v) * hh; return [x + c * X - s * Y, y + s * X + c * Y, u, v]; }; return new Float32Array([...P(0, 0), ...P(1, 0), ...P(0, 1), ...P(1, 1)]); }, put = (tex, q, o) => strip(tex, q, 4, g.TRIANGLE_STRIP, o);
        for (const [x, y, z, c, a] of PADS) { const [gx, gy] = lean(x, y), r = a + (.05 + .05 * gloom) * Math.sin(t * .23 + x * 3) + .05 * gloom * Math.sin(t * .9 + x * 2) + gx * .35, Q = quadOf(x - gx * .12, y - gy * .12, z, z, r), cut = [(c & 1) * .5, (c >> 1) * .5, .5, .5]; put(T.pads, Q, { cut, flat: .5, sea: C.sh, off: [.008, -.014] }); put(T.pads, Q, { cut, mul: C.leaf, blink: !c && ((t * .17 + x) % 1 > .96 || gloom > .12 && gloom < .22) ? 1 : 0, pulse: c || gloom > .5 ? 0 : .035 + .035 * Math.sin(t * 5.2 + x) * (.6 + .4 * Math.sin(t * .5)) }); }
        if (pk > .002 && A > 1) { const l = (f.panel[0] - f.panel[2]) / h - .30 + (1 - pk) * 1.1, Q = new Float32Array([l, 1.15, 0, 0, l + 1.30, 1.15, 1, 0, l, -.15, 0, 1, l + 1.30, -.15, 1, 1]); put(T.shade, Q, { flat: .5, sea: C.sh, off: [-.022, -.02] }); put(T.shade, Q, { mul: C.leaf }); }
      }
      k.veil(VE, { cV: [.012, .022, .04], cW: C.low }); k.blend(null);
    },
  };
})();

/* ================= Tsuyu: glass =================
   Tsuyu is the rainy season. A toad the size of a hill sits in a flooded village and holds a lotus leaf over it. From the
   leaf, on strings, hang the figures: glass, blown in one bend, like wind-bells. What drips off the leaf fills them, and
   they are full when the minute is. A goldfish lives in each. Then the toad croaks, the leaf jumps, everything pours
   out, and the next figure is let down on its string. */
Myth.themes.tsuyu = (() => {
  const INK = '#0c1a1c';
  function toad() {
    const [c, x] = sheet(1000, 920); seed(12); const B = '#a65f3a', LT = '#d58c49', SH = '#6b3734', BE = '#ecd3a0', BS = '#c99a69';
    const L = curve([[60, 940], [16, 800], [30, 640], [96, 500], [196, 396], [310, 326], [380, 262], [408, 196], [462, 160], [526, 176], [566, 226], [618, 232], [650, 180], [708, 160], [764, 192], [786, 256], [832, 316], [884, 380], [900, 436], [872, 492], [812, 540], [792, 620], [812, 760], [806, 940]], true, 12);
    blob(x, L, B); x.save(); trace(x, L, true); x.clip();
    for (let i = 0; i < 9; i++) drag(x, [[20 + i * 16, 900], [36 + i * 22, 660 - i * 6], [130 + i * 26, 470 - i * 2], [330 + i * 18, 336 + i * 14]], 34, i < 3 ? SH : i < 6 ? B : LT, .5);
    drag(x, [[210, 400], [330, 330], [420, 290], [560, 300]], 44, LT, .3); drag(x, [[600, 262], [720, 250], [820, 330], [880, 400]], 40, LT, .3);
    // the belly, pale and tight as a drum
    const V = curve([[560, 560], [700, 586], [800, 548], [830, 700], [830, 960], [470, 960], [452, 780], [490, 640]], true, 10); blob(x, V, BE); x.save(); trace(x, V, true); x.clip(); for (let i = 0; i < 6; i++) drag(x, [[470 + i * 12, 940], [470 + i * 14, 760], [540 + i * 16, 590]], 24, BS, .4 + i * .1); for (let i = 0; i < 7; i++) pen(x, [[500 + i * 8, 690 + i * 36], [620, 712 + i * 36], [800, 690 + i * 36]], 2.6, { col: BS }); x.restore();
    // lips: one long line, pleased with itself
    const M = [[452, 440], [540, 496], [660, 516], [790, 486], [880, 420]]; drag(x, [[470, 420], [560, 470], [680, 488], [800, 456], [870, 404]], 26, LT, .2); drag(x, [[480, 480], [600, 540], [720, 548], [820, 508]], 30, BE, .3);
    for (let i = 0; i < 74; i++) { const X = ra(40, 640), Y = ra(250, 880), r = ra(4, 17) * (X < 420 ? 1 : .6); if (Y < 330 && X < 320 || X > 470 && Y > 440 && X < 900 || Y < 300 && X > 500) continue; x.fillStyle = SH; x.beginPath(); x.ellipse(X + r * .18, Y + r * .25, r, r * .85, 0, 0, TAU); x.fill(); x.fillStyle = R() < .5 ? LT : '#e2a765'; x.beginPath(); x.ellipse(X - r * .1, Y - r * .1, r * .72, r * .58, 0, 0, TAU); x.fill(); }
    hatch(x, [[40, 900], [26, 720], [80, 540], [200, 410]], .02, .98, 70, -.3, 13, 3.6, INK); hatch(x, [[800, 560], [784, 640], [804, 780], [800, 910]], .05, .95, 44, Math.PI - .25, 11, 3, INK);
    x.restore();
    // the haunch
    const K = curve([[70, 940], [84, 780], [180, 668], [310, 660], [396, 740], [408, 850], [380, 950]], false, 12); x.save(); trace(x, [...K, [70, 960]], true); x.clip(); x.fillStyle = B; x.fill(); for (let i = 0; i < 7; i++) drag(x, [[110 + i * 20, 900], [130 + i * 22, 760 + i * 10], [240 + i * 16, 690 + i * 14], [360 + i * 4, 740 + i * 20]], 32, i < 3 ? LT : i < 5 ? B : SH, .4); for (let i = 0; i < 13; i++) { const X = ra(120, 370), Y = ra(710, 900), r = ra(6, 15); x.fillStyle = SH; x.beginPath(); x.arc(X + 2, Y + 3, r, 0, TAU); x.fill(); x.fillStyle = '#e2a765'; x.beginPath(); x.arc(X - 1, Y - 1, r * .7, 0, TAU); x.fill(); } x.restore(); pen(x, K.filter((_, i) => i % 8 === 0), 13, { col: INK });
    pen(x, L.filter((_, i) => i % 7 === 0), 10, { col: INK, closed: true });
    pen(x, M, 11, { col: INK }); pen(x, [[444, 424], [450, 446], [470, 452]], 8, { col: INK }); pen(x, [[880, 432], [890, 416], [880, 400]], 7, { col: INK });
    for (const X of [828, 856]) { x.fillStyle = INK; x.beginPath(); x.ellipse(X, 360 + (X - 828) * .8, 6, 4, .6, 0, TAU); x.fill(); }
    // the eyes: gold leaf, and a sleepy slot. The lids and the slot are the shader's
    for (const [X, Y, r] of [[470, 238, 50], [716, 236, 47]]) { x.fillStyle = INK; x.beginPath(); x.arc(X, Y, r + 9, 0, TAU); x.fill(); x.fillStyle = '#f0b53c'; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); x.save(); x.clip(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; pen(x, [[X + Math.cos(a) * r * .5, Y + Math.sin(a) * r * .4], [X + Math.cos(a) * r * .95, Y + Math.sin(a) * r * .95]], 4, { col: i & 1 ? '#d98a2b' : '#f8d778' }); } x.restore(); }
    // a small one asleep on the big one's head
    x.save(); x.translate(592, 196); const s = curve([[-46, 34], [-40, 2], [-10, -18], [24, -14], [46, 8], [50, 34]], false, 10); blob(x, s, '#7fae4a'); drag(x, [[-34, 12], [0, -6], [36, 10]], 16, '#b9d36a', .3); pen(x, s.filter((_, i) => i % 6 === 0), 6, { col: INK }); pen(x, [[-46, 35], [0, 40], [50, 35]], 6, { col: INK }); pen(x, [[14, 4], [24, 8], [34, 5]], 5, { col: INK }); pen(x, [[20, 24], [36, 26], [48, 20]], 3.6, { col: INK }); x.restore();
    return c;
  }
  // the hand that holds the stalk, over it; and the drum under the chin
  const limb = (x, P, w, col) => { x.strokeStyle = col; x.lineCap = x.lineJoin = 'round'; x.lineWidth = w; trace(x, curve(P, false, 10), false); x.stroke(); };
  function hand() {
    const [c, x] = sheet(420, 420); seed(4); const P = [[40, 330], [150, 372], [246, 300], [300, 196]];
    limb(x, P, 118, INK); limb(x, P, 100, '#a65f3a'); drag(x, [[60, 306], [150, 336], [226, 274], [280, 190]], 34, '#d58c49', .3); drag(x, [[60, 356], [160, 396], [270, 320]], 18, '#6b3734', .4);
    for (const [a, b, d, e, w] of [[290, 214, 372, 214, 34], [288, 184, 378, 176, 36], [292, 152, 368, 138, 32], [300, 128, 346, 100, 26]]) { limb(x, [[a, b], [(a + d) / 2, b - 8], [d, e]], w + 14, INK); limb(x, [[a, b], [(a + d) / 2, b - 8], [d, e]], w, '#c07743'); x.fillStyle = INK; x.beginPath(); x.arc(d, e, w * .66, 0, TAU); x.fill(); x.fillStyle = '#e2a765'; x.beginPath(); x.arc(d, e, w * .47, 0, TAU); x.fill(); }
    return c;
  }
  function sac() { const [c, x] = sheet(400, 300); seed(8); const L = patch(200, 150, 180, 128, 12, .03); blob(x, L, '#f4dfb0'); x.save(); trace(x, L, true); x.clip(); for (let i = 0; i < 5; i++) drag(x, [[30, 190 + i * 16], [200, 262 + i * 6], [370, 190 + i * 16]], 26, '#d9ac78', .4); drag(x, [[80, 90], [150, 50], [240, 44]], 26, '#fff6da', .5); for (let i = 0; i < 6; i++) pen(x, [[50 + i * 8, 110 + i * 24], [200, 124 + i * 26], [350 - i * 8, 110 + i * 24]], 2.6, { col: '#d9ac78' }); x.restore(); pen(x, L.filter((_, i) => i % 6 === 0), 9, { col: INK, closed: true }); return c; }
  // the leaf from underneath, lit by the lanterns below it
  const RIM = [[-40, 470], [60, 418], [170, 330], [300, 286], [420, 316], [560, 262], [720, 236], [880, 270], [1020, 226], [1200, 222], [1340, 262], [1500, 240], [1640, 268], [1760, 330], [1880, 352], [1990, 452], [2090, 560]], SIDE = [[2110, 420], [2110, 250], [2110, 90]], HUB = [560, -430];
  function leaf() {
    const [c, x] = sheet(2048, 620); seed(17); const E = curve(RIM, false, 14), L = [[-60, -40], ...E, [2110, -40]]; blob(x, L, '#33704a'); x.save(); trace(x, L, true); x.clip();
    for (const p of [...curve([[-60, 60], [-60, 250], [-50, 420]], false, 5), ...E.filter((v, i) => i % 3 === 0 && v[0] < 1080)]) for (let q = 0; q < 2; q++) drag(x, [0, .4, .75, 1].map(t => [HUB[0] + (p[0] - HUB[0]) * t + ra(-6, 6), HUB[1] + (p[1] - HUB[1]) * t + (p[0] > 600 ? -34 : 0) * Math.sin(t * 3.1)]), ra(18, 40), ['#2b6245', '#3f8350', '#5b9a52', '#33704a'][Math.floor(R() * 4)], .5);
    // a side vein leaves its own vein at one angle, bends towards the rim and thins out
    const taper = (F, a, b, w, col) => { const l = [], r = []; for (let i = 0; i <= 14; i++) { const u = a + (b - a) * i / 14, p = F(u), q = F(u + .01), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, h = w * (1 - .86 * i / 14) * (.9 + .2 * R()) / 2; l.push([p[0] - (q[1] - p[1]) / d * h, p[1] + (q[0] - p[0]) / d * h]); r.unshift([p[0] + (q[1] - p[1]) / d * h, p[1] - (q[0] - p[0]) / d * h]); } blob(x, [...l, ...r], col); };
    const fork = (F, u, s, l) => { const a = F(u), z = F(u + .02), th = Math.atan2(z[1] - a[1], z[0] - a[0]), G = v => { const w = s * (.34 - .20 * v), r = l * v; return [a[0] + Math.cos(th + w) * r, a[1] + Math.sin(th + w) * r]; }; taper(G, 0, 1, 9, '#1d4a38'); };
    // the far side, in fields of flat colour between bent veins
    const VE_ = [[1080, 224], [1340, 262], [1640, 268], [1880, 352], [2100, 440], [2110, 190], [2110, -30]], vein = (p, u) => { const b = 70 * Math.sin(u * 3.0) * (p[0] - 900) / 1200; return [HUB[0] + (p[0] - HUB[0]) * u, HUB[1] + (p[1] - HUB[1]) * u - b]; };
    for (let i = 0; i < VE_.length - 1; i++) { const a = VE_[i], b = VE_[i + 1], U = [.2, .4, .6, .8, 1.03]; blob(x, [...U.map(u => vein(a, u)), ...U.slice().reverse().map(u => vein(b, u))], ['#3f8350', '#33704a', '#4a8f50', '#33704a', '#3f8350', '#2b6245'][i]); for (let q = 0; q < 7; q++) { const m = ra(.12, .88), u0 = ra(.42, .82), P = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; drag(x, [vein(P, u0), vein(P, u0 + .07), vein(P, u0 + ra(.11, .20))], ra(20, 46), ['#5b9a52', '#2b6245', '#4a8f50'][q % 3], .45); } }
    for (let i = 1; i < E.length - 1; i++) for (let q = 0; q < 2; q++) { const p = E[i]; if (p[0] > 1080 && (i % 3 || q)) continue; const u0 = .70 + .22 * noise(i * .21 + q * 5) + ra(0, .06), at_ = t => [HUB[0] + (p[0] - HUB[0]) * t + ra(-2, 2), HUB[1] + (p[1] - HUB[1]) * t]; pen(x, [at_(u0), at_((u0 + .985) / 2), at_(.985)], ra(7, 17), { col: q ? '#8fb24f' : '#b4cb62' }); }
    for (const p of VE_) { const V = q => vein(p, q); for (const [u, s] of [[.44, 1], [.60, -1], [.72, 1]]) fork(V, u, s, 250 - 150 * u); taper(V, .16, .99, 24, '#1d4a38'); taper(q => { const b = V(q); return [b[0] - 3, b[1] - 4]; }, .16, .94, 10, '#a9c465'); }
    for (const p of [...RIM, ...SIDE]) { if (p[0] > 1050) continue; const v = t => [HUB[0] + (p[0] - HUB[0]) * t, HUB[1] + (p[1] - HUB[1]) * t + 26 * Math.sin(t * 3.1) * (p[0] > 600 ? -1 : 0)]; for (const [u, s] of [[.50, 1], [.66, -1]]) fork(v, u, s, 190 - 130 * u); taper(v, .1, .99, 17, '#1d4a38'); taper(q => { const b = v(q); return [b[0] - 2, b[1] - 2]; }, .1, .92, 6.5, '#9cb95a'); }
    x.restore();
    // one corner has curled over and shows its pale back
    { const P = curve([[1500, 246], [1560, 196], [1650, 176], [1740, 214], [1786, 300], [1740, 316], [1650, 276]], true, 10); x.save(); x.translate(8, -14); blob(x, P, '#1d4a38'); x.restore(); blob(x, P, '#a9c06a'); x.save(); trace(x, P, true); x.clip(); for (let i = 0; i < 6; i++) drag(x, [[1530 + i * 40, 190 + i * 4], [1556 + i * 38, 240 + i * 8], [1590 + i * 34, 300 + i * 8]], 20, i & 1 ? '#c8d68a' : '#8fae58', .5); x.restore(); pen(x, P.filter((_, i) => i % 8 === 0), 8, { col: INK, closed: true }); }
    // the lip, turned over
    for (let i = 0; i < E.length - 9; i += 8) if (noise(i * .07 + 5) > .30) drag(x, [E[i], E[i + 4], E[i + 9]].map(p => [p[0], p[1] - 6]), 15, '#c8d676', .3);
    pen(x, RIM, 15, { col: INK });
    const HOLES = [[196, 214, 25], [238, 238, 11], [1390, 156, 22], [1432, 182, 12], [866, 170, 10]];
    // something has been eating it; and the wet stands on it in beads
    for (const [X, Y, r] of HOLES) { const P = patch(X, Y, r * 1.25, r, 8, .2); x.globalCompositeOperation = 'destination-out'; blob(x, P, '#000'); x.globalCompositeOperation = 'source-over'; const lip = P.map(([a, b]) => [X + (a - X) * 1.30, Y + (b - Y) * 1.30]); pen(x, lip.filter((_, i) => i % 6 === 0), 10, { col: '#d9e08a', closed: true }); pen(x, P.filter((_, i) => i % 6 === 0), 5, { col: '#5a5a26', closed: true }); }
    for (let i = 0; i < 15; i++) { const p = E[8 + Math.floor(R() * (E.length - 20))], X = p[0] + ra(-14, 14), big_ = i % 5 === 0, Y = p[1] - (big_ ? ra(60, 120) : ra(16, 100)), r = big_ ? ra(14, 19) : ra(3, 7); if (HOLES.some(([a, b, z]) => Math.hypot(a - X, b - Y) < z * 1.5 + r + 8)) continue; x.fillStyle = '#1d4a38'; x.beginPath(); x.ellipse(X + 1.5, Y + 2, r, r * 1.2, 0, 0, TAU); x.fill(); x.fillStyle = '#bfeadb'; x.beginPath(); x.ellipse(X, Y, r * .78, r, 0, 0, TAU); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(X - r * .25, Y - r * .35, r * .25, 0, TAU); x.fill(); } return c;
  }
  const noise = v => { const i = Math.floor(v), f = v - i, h = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f); return h(i) + (h(i + 1) - h(i)) * u; };
  function stalk() { const [c, x] = sheet(96, 1024); seed(6); const P = [[52, -10], [40, 260], [54, 560], [46, 1034]], L = curve(P, false, 30); for (let i = 0; i < 24; i++) { const p = L[Math.floor(R() * (L.length - 6)) + 3], s = R() < .5 ? -1 : 1; blob(x, [[p[0], p[1] - 9], [p[0] + s * 33, p[1] - 7], [p[0], p[1] + 10]], INK); } limb(x, P, 40, INK); limb(x, P, 27, '#4f8f4c'); drag(x, P.map(p => [p[0] - 6, p[1]]), 9, '#b4cb5e', .3); drag(x, P.map(p => [p[0] + 8, p[1]]), 8, '#2b6245', .3); return c; }
  // a street of roofs with the water up to the sills
  function village() {
    const W = 1800, Hh = 560, G = 520, [c, x] = sheet(W, Hh + 50); seed(29); x.translate(0, 50);
    const win = (X, Y, w, h, who) => { x.fillStyle = INK; x.fillRect(X - 5, Y - 5, w + 10, h + 10); x.fillStyle = '#ffc65a'; x.fillRect(X, Y, w, h); drag(x, [[X + 4, Y + h * .25], [X + w * .8, Y + h * .3]], h * .4, '#ffe49a', .5); if (who) { x.fillStyle = '#7a3a24'; if (who === 1) { x.beginPath(); x.arc(X + w * .6, Y + h * .52, h * .16, 0, TAU); x.fill(); x.beginPath(); x.ellipse(X + w * .6, Y + h * 1.02, h * .28, h * .36, 0, Math.PI, TAU); x.fill(); } else { x.beginPath(); x.ellipse(X + w * .4, Y + h * .92, h * .22, h * .24, 0, Math.PI, TAU); x.fill(); x.beginPath(); x.moveTo(X + w * .4 - h * .2, Y + h * .82); x.lineTo(X + w * .4 - h * .17, Y + h * .52); x.lineTo(X + w * .4 - h * .04, Y + h * .70); x.lineTo(X + w * .4 + h * .1, Y + h * .52); x.lineTo(X + w * .4 + h * .18, Y + h * .82); x.fill(); } } const n = w > 60 ? 3 : 2; for (let i = 1; i < n; i++) pen(x, [[X + w * i / n, Y - 2], [X + w * i / n + 1, Y + h + 2]], 4.5, { col: INK }); pen(x, [[X - 2, Y + h * .45], [X + w + 2, Y + h * .45]], 4, { col: INK }); };
    // roof: straw, thick at the eaves, sagging a little
    const roof = (a, b, y, top, thick, col = ['#7d6a4a', '#b09058', '#4e4238']) => { const m = (a + b) / 2, s = (b - a), P = curve([[a, y], [a + s * .10, y - (y - top) * .30], [m - s * .24, top + 8], [m - s * .18, top], [m, top + 5], [m + s * .18, top - 2], [m + s * .24, top + 8], [b - s * .10, y - (y - top) * .32], [b, y], [b - 6, y + thick], [m, y + thick + 6], [a + 8, y + thick]], true, 8); blob(x, P, col[0]); x.save(); trace(x, P, true); x.clip(); for (let i = 0; i < s / 9; i++) { const u = R(), X = a + u * s, d = (u - .5) * 60; drag(x, [[m + (X - m) * .55, top], [X - d * .1, (y + top) / 2], [X + d * .2, y + thick]], 11, col[u < .42 ? 1 : R() < .3 ? 0 : 2], .8); } x.restore(); for (let i = 0; i < s / 11; i++) { const X = a + 8 + i * 11 + ra(-3, 3); pen(x, [[X, y + thick * .1 + ra(-4, 4)], [X + ra(-3, 3), y + thick + ra(0, 9)]], 3.6, { col: INK }); } pen(x, P.filter((_, i) => i % 7 === 0), 7.5, { col: INK, closed: true }); pen(x, [[m - s * .20, top + 1], [m, top + 7], [m + s * .20, top]], 14, { col: INK }); for (let i = -2; i < 3; i++) pen(x, [[m + i * s * .075 - 9, top - 13], [m + i * s * .075 + 9, top + 15]], 6, { col: INK }); };
    const wall = (a, b, y, col) => { x.fillStyle = col; x.fillRect(a, y, b - a, G + 40 - y); for (let i = 0; i < 4; i++) drag(x, [[a, y + 12 + i * 22], [b, y + 10 + i * 22]], 24, i ? '#3b4a42' : '#22302e', .8); for (const X of [a, (a + b) / 2, b]) pen(x, [[X, y], [X + 1, G + 40]], 9, { col: INK }); };
    wall(120, 430, 330, '#4d5a4a'); win(160, 372, 88, 74, 1); win(312, 372, 82, 74, 0); roof(60, 490, 330, 140, 34);
    wall(560, 760, 380, '#5a5a44'); win(612, 414, 92, 58, 2); roof(520, 800, 380, 262, 26, ['#5d6f63', '#8ea37d', '#33443f']);
    wall(900, 1250, 270, '#4d5a4a'); win(940, 306, 74, 70, 0); win(1040, 306, 74, 70, 1); win(1146, 306, 70, 70, 0); win(940, 426, 74, 60, 0); win(1146, 426, 70, 60, 2); roof(870, 1290, 400, 352, 16, ['#5d6f63', '#8ea37d', '#33443f']); win(1040, 426, 74, 60, 0); roof(840, 1320, 270, 70, 38);
    wall(1400, 1640, 370, '#5a5a44'); win(1440, 406, 78, 66, 1); win(1550, 406, 60, 66, 0); roof(1350, 1700, 370, 220, 28);
    // washing nobody took in, a ladder, a stork's nest without the stork
    pen(x, [[486, 330], [520, 352], [556, 356]], 4, { col: INK }); for (const [X, Y, s, col] of [[500, 340, 30, '#c8452e'], [530, 354, 34, '#e9dcb8']]) { const P = [[X, Y], [X + 22, Y + 4], [X + 20, Y + s], [X + 2, Y + s - 3]]; blob(x, P, col); pen(x, P, 4, { col: INK, closed: true, raw: 1 }); }
    for (const X of [1306, 1336]) pen(x, [[X, G + 30], [X + 14, 262]], 8, { col: INK }); for (let i = 0; i < 7; i++) pen(x, [[1310 + i * 1.8, 480 - i * 32], [1338 + i * 1.8, 478 - i * 32]], 6, { col: INK });
    // a rope of lanterns between the roofs; and on the ridges, some small ones with umbrellas of their own
    const rope = (a, b, sag, n) => { pen(x, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag], b], 4.5, { col: INK }); for (let i = 1; i < n; i++) { const t = i / n, X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t) * .55 + 3; pen(x, [[X, Y], [X, Y + 9]], 4, { col: INK }); x.fillStyle = INK; x.beginPath(); x.ellipse(X, Y + 28, 20, 23, 0, 0, TAU); x.fill(); x.fillStyle = '#e2492c'; x.beginPath(); x.ellipse(X, Y + 28, 15.5, 18.5, 0, 0, TAU); x.fill(); x.fillStyle = '#ffb347'; x.beginPath(); x.ellipse(X - 1, Y + 30, 9, 12, 0, 0, TAU); x.fill(); x.fillStyle = '#fff0b8'; x.beginPath(); x.ellipse(X - 1, Y + 32, 4.5, 7, 0, 0, TAU); x.fill(); for (let q = -1; q < 2; q++) pen(x, [[X - 14, Y + 28 + q * 9], [X + 14, Y + 28 + q * 9]], 2, { col: '#8c2418' }); } };
    rope([384, 168], [940, 116], 90, 6); rope([1222, 100], [1434, 240], 44, 3);
    const kid = (X, Y, f, col) => { x.save(); x.translate(X, Y); x.scale(f, 1); pen(x, [[14, -14], [18, -70]], 6, { col: INK }); const U = curve([[-26, -62], [-6, -84], [22, -92], [50, -80], [66, -56], [44, -62], [20, -66], [-4, -60]], true, 8); blob(x, U, '#7fae4a'); drag(x, [[-10, -72], [20, -84], [46, -74]], 9, '#c4d86e', .4); pen(x, U.filter((_, i) => i % 5 === 0), 5, { col: INK, closed: true }); const b = curve([[-20, 0], [-18, -20], [-4, -34], [12, -32], [20, -14], [18, 0]], true, 8); blob(x, b, col); pen(x, b.filter((_, i) => i % 5 === 0), 5, { col: INK, closed: true }); for (const q of [-4, 10]) { x.fillStyle = INK; x.beginPath(); x.arc(q, -34, 7, 0, TAU); x.fill(); x.fillStyle = '#ffd873'; x.beginPath(); x.arc(q, -34, 4, 0, TAU); x.fill(); } pen(x, [[-8, -20], [4, -17], [16, -21]], 3, { col: INK }); x.restore(); };
    kid(236, 138, 1, '#a9c94f'); kid(298, 140, -1, '#cf8a45'); kid(1120, 68, 1, '#a9c94f'); kid(1568, 216, -1, '#8fbf6a');
    return c;
  }
  // small things: a drop, two splashes, a ring, the goldfish twice, a bubble, a bead for the string
  function bits() {
    const [c, x] = sheet(1024, 768); seed(2); const cell = (i, f) => { x.save(); x.translate((i & 3) * 256 + 128, (i >> 2) * 256 + 128); f(); x.restore(); }, W = '#d9fff0', M = '#8fe0cc';
    cell(0, () => { const L = curve([[0, -104], [26, -30], [40, 30], [0, 70], [-40, 30], [-26, -30]], true, 8); blob(x, L, M); drag(x, [[-12, -20], [-20, 20], [-6, 44]], 14, W, .3); pen(x, L.filter((_, i) => i % 6 === 0), 7, { col: INK, closed: true }); });
    cell(1, () => { for (const [a, l, w] of [[-2.5, 92, 20], [-2.0, 112, 24], [-1.5, 96, 22], [-1.05, 116, 24], [-.6, 90, 18]]) { pen(x, [[Math.cos(a) * 20, 70 + Math.sin(a) * 10], [Math.cos(a) * l * .5, 60 + Math.sin(a) * l * .8], [Math.cos(a) * l, 74 + Math.sin(a) * l * 1.1]], w, { col: INK }); pen(x, [[Math.cos(a) * 20, 70 + Math.sin(a) * 10], [Math.cos(a) * l * .5, 60 + Math.sin(a) * l * .8], [Math.cos(a) * l, 74 + Math.sin(a) * l * 1.1]], w * .55, { col: W }); } });
    cell(2, () => { for (let i = 0; i < 9; i++) { const a = ra(-2.8, -.35), l = ra(60, 118), r = ra(5, 13); x.fillStyle = INK; x.beginPath(); x.arc(Math.cos(a) * l, 70 + Math.sin(a) * l, r + 4, 0, TAU); x.fill(); x.fillStyle = i & 1 ? W : M; x.beginPath(); x.arc(Math.cos(a) * l, 70 + Math.sin(a) * l, r, 0, TAU); x.fill(); } });
    cell(3, () => { x.scale(1, .36); for (const [r, w] of [[108, 15], [66, 9]]) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + ra(-.1, .1); pen(x, [0, .33, .66, 1].map(t => [Math.cos(a + t * 1.02) * r, Math.sin(a + t * 1.02) * r]), w, { col: W }); } });
    for (const q of [0, 1]) cell(4 + q, () => { const T = curve([[30, 0], [64, -44 + q * 16], [112, -58 + q * 30], [98, -10 + q * 10], [116, 40 + q * 20], [70, 34 + q * 14]], true, 8); blob(x, T, '#f7a07a'); for (let i = 0; i < 4; i++) pen(x, [[40, -4 + i * 3], [100, -44 + i * 26 + q * 18]], 3, { col: '#d8482c' }); pen(x, T.filter((_, i) => i % 6 === 0), 6, { col: '#5e1614', closed: true }); const B = curve([[-104, 4], [-76, -36], [-20, -52], [26, -26], [44, 2], [22, 28], [-24, 44], [-78, 32]], true, 8); blob(x, B, '#ea4a2c'); x.save(); trace(x, B, true); x.clip(); drag(x, [[-90, 22], [-30, 36], [30, 18]], 24, '#fbd9b0', .4); drag(x, [[-70, -22], [-20, -38], [20, -18]], 12, '#ff8a56', .4); x.restore(); pen(x, B.filter((_, i) => i % 6 === 0), 7, { col: '#5e1614', closed: true }); const D = curve([[-40, -48], [-10, -84 + q * 8], [22, -66], [18, -34]], false, 8); blob(x, D, '#f7a07a'); pen(x, D.filter((_, i) => i % 6 === 0), 6, { col: '#5e1614' }); const P = curve([[-24, 20], [-4, 48 + q * 10], [18, 46], [2, 20]], true, 6); blob(x, P, '#f7a07a'); pen(x, P.filter((_, i) => i % 5 === 0), 4, { col: '#5e1614', closed: true }); x.fillStyle = '#fff6da'; x.beginPath(); x.arc(-68, -8, 13, 0, TAU); x.fill(); x.fillStyle = '#1a0f12'; x.beginPath(); x.arc(-70, -8, 8, 0, TAU); x.fill(); });
    cell(6, () => { x.strokeStyle = W; x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 70, .3, 5.6); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-28, -30, 14, 9, -.7, 0, TAU); x.fill(); });
    cell(7, () => { // a loop of glass, with the red cord through it and tied
      const ring = w => { x.lineWidth = w; x.beginPath(); x.ellipse(0, 34, 40, 52, 0, 0, TAU); x.stroke(); }; x.strokeStyle = INK; ring(40); x.strokeStyle = '#c4e6dc'; ring(22); x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.beginPath(); x.arc(-4, 26, 44, 2.6, 4.0); x.stroke();
      for (const [w, col] of [[30, INK], [17, '#d8482c']]) { limb(x, [[0, -124], [0, -60], [-16, -22], [2, 2], [18, -22], [2, -58]], w, col); limb(x, [[0, -56], [-34, -40], [-46, -12]], w * .8, col); limb(x, [[0, -56], [30, -44], [44, -8]], w * .8, col); } x.fillStyle = INK; x.beginPath(); x.ellipse(0, -58, 23, 19, 0, 0, TAU); x.fill(); x.fillStyle = '#ee6a45'; x.beginPath(); x.ellipse(-1, -59, 15, 11, 0, 0, TAU); x.fill(); });
    cell(8, () => { const P = [[-40, -64], [40, -64], [30, 60], [-30, 60]]; blob(x, P, '#b98a55'); drag(x, [[-22, -56], [-16, 50]], 22, '#dcb27a', .3); for (let i = 0; i < 6; i++) { x.fillStyle = '#7d5533'; x.fillRect(ra(-26, 20), ra(-50, 44), ra(4, 10), 4); } pen(x, P, 15, { col: INK, closed: true, raw: 1 }); });
    cell(10, () => { // the same fish, looking straight at you
      for (const s of [-1, 1]) { const P = curve([[s * 40, 10], [s * 92, -6], [s * 100, 30], [s * 74, 50], [s * 38, 36]], true, 8); blob(x, P, '#f7a07a'); pen(x, P.filter((_, i) => i % 6 === 0), 6, { col: '#5e1614', closed: true }); }
      const D = curve([[-14, -50], [4, -104], [18, -52]], false, 8); blob(x, D, '#f7a07a'); pen(x, D.filter((_, i) => i % 6 === 0), 6, { col: '#5e1614' });
      const B = curve([[0, -62], [44, -42], [56, 4], [36, 48], [0, 60], [-36, 48], [-56, 4], [-44, -42]], true, 8); blob(x, B, '#ea4a2c'); x.save(); trace(x, B, true); x.clip(); drag(x, [[-34, 42], [0, 52], [34, 42]], 34, '#fbd9b0', .4); drag(x, [[-28, -40], [0, -50], [20, -42]], 12, '#ff8a56', .4); x.restore(); pen(x, B.filter((_, i) => i % 6 === 0), 7, { col: '#5e1614', closed: true });
      for (const s of [-1, 1]) { x.fillStyle = '#5e1614'; x.beginPath(); x.arc(s * 46, -10, 18, 0, TAU); x.fill(); x.fillStyle = '#fff6da'; x.beginPath(); x.arc(s * 46, -10, 13, 0, TAU); x.fill(); x.fillStyle = '#1a0f12'; x.beginPath(); x.arc(s * 47, -9, 8, 0, TAU); x.fill(); } x.fillStyle = '#5e1614'; x.beginPath(); x.ellipse(0, 18, 10, 7, 0, 0, TAU); x.fill(); });
    cell(9, () => { x.fillStyle = '#fff'; x.fillRect(-90, -90, 180, 180); });
    return c;
  }
  // the day's list hangs from the leaf too: a wet cloth, stitched, with the damp creeping up it
  function noren() {
    const W = 860, Hh = 1100, [c, x] = sheet(W, Hh); seed(51); const L = [[14, 0], [20, 300], [10, 700], [22, 1040], [150, 1062], [290, 1046], [420, 1070], [560, 1050], [700, 1072], [880, 1056], [880, 0]]; blob(x, L, '#12333a'); x.save(); trace(x, L, true); x.clip();
    for (let i = 0; i < 56; i++) { const X = i / 56 * W; drag(x, [[X, -10], [X + ra(-6, 6), 500], [X + ra(-4, 4), 1080]], ra(18, 36), ['#143a40', '#102d35', '#12333a'][i % 3], .5); } for (let i = 0; i < 40; i++) { const X = i / 40 * W; drag(x, [[X, 1080], [X + ra(-6, 6), 1080 - ra(60, 190)]], ra(20, 34), '#0c242c', .8); }
    for (let i = 0; i < 8; i++) { const y = 1000 - (i >> 2) * 34, X = 60 + (i & 3) * 210 + (i >> 2) * 105; for (const r of [70, 50, 30]) pen(x, [[X - r, y], [X - r * .7, y - r * .55], [X, y - r * .8], [X + r * .7, y - r * .55], [X + r, y]], 4, { col: '#1f5157' }); }
    x.restore(); for (let y = 20; y < 1040; y += 21) pen(x, [[34 + 5 * Math.sin(y * .012), y], [33 + 5 * Math.sin(y * .012), y + 11]], 4, { col: '#5f9a90' }); pen(x, L.slice(0, 10), 9, { col: INK }); return c;
  }
  /* ---------- the weather ---------- */
  const BACK = `
out vec4 o;uniform vec3 s0,s1,s2,h1_,h2_,w0,w1,rain,warm;uniform float uWl,uEdge;uniform vec4 uVil;
float ridge(float x,float s){return noise(vec2(x*2.1+s,s))*.6+noise(vec2(x*6.+s,2.))*.22+noise(vec2(x*31.,s))*.03;}
/* cedars in clumps: tiers of ragged skirts, no two the same height, one here and there leaning */
float cedar(vec2 p,float n,float s){float o=0.;for(int j=-1;j<2;j++){float id=floor(p.x*n)+float(j),r=h1(id*1.7+s),q=noise(vec2(id*.23,s));if(q<.50||r<.22)continue;float H=(.034+.062*r*(q+.2)),t=p.y/H;if(t<0.||t>1.)continue;float cx=(id+.5+.7*(h1(id*5.+s)-.5))/n,le=(h1(id*9.+s)-.5);le=le*abs(le)*.9;float tier=fract(-t*(4.+2.*r)+r),w=H*(.20+.08*q)*(1.-t)*(.50+.62*tier)+.0011+.003*(noise(vec2(p.y*420.,id))-.5)*(1.-t);o=max(o,step(abs(p.x-cx-le*p.y),w));}return o;}
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float hair=noise(p*vec2(6.,150.)),n=p.y+.16*(noise(p*vec2(1.6,4.)+vec2(uT*.012,0.))-.5)+.05*(hair-.5);
  vec3 c=mix(s2,s1,smoothstep(.40,.415,n));n+=.09*(noise(p*vec2(9.,46.)+vec2(uT*.02,0.))-.5)+.07*(noise(p*vec2(4.,85.)+7.)-.5);c=mix(c,s0,smoothstep(.72,.735,n));
  float a=ridge(p.x,3.)*.34+uWl+.12+.012*(hair-.5),b=ridge(p.x*1.3,11.)*.22+uWl+.04;float wood=max(cedar(vec2(p.x,p.y-a+.012),21.,3.),cedar(vec2(p.x+.013,p.y-a+.010),33.,8.));c=mix(c,h1_,wood);c=mix(c,h1_,smoothstep(.0015,-.0015,p.y-a));c=mix(c,mix(h1_,s2,.5),smoothstep(.004,-.004,p.y-a)*step(.56,noise(p*vec2(3.,24.)+vec2(uT*.02,0.)))*.6);{float gr=max(0.,noise(vec2(p.x*7.,8.))-.45)*(.06+.05*noise(vec2(p.x*60.,5.)));b+=gr*.6;}c=mix(c,h2_,max(cedar(vec2(p.x+.21,p.y-b+.010),15.,21.),smoothstep(.0015,-.0015,p.y-b)));for(int k=0;k<3;k++){float fk=float(k),yk=uWl+.010+(k==1?.020:k==2?.058:0.)+.005*sin(p.x*2.6+fk*2.),L=noise(vec2(p.x*1.5-uT*(.012+.006*fk)+fk*9.,fk*3.+1.)),th=(k==1?.007:k==0?.019:.012)*(L-(k==2?.52:.40))*2.2-.0045*noise(vec2(p.x*7.,p.y*260.));c=mix(c,mix(h1_,s2,.50-.10*fk),step(abs(p.y-yk),th)*.80);}
  o=vec4(c,1.);}`;
  const RAIN = `
out vec4 o;uniform sampler2D uP;uniform vec3 s2,w0,w1,rain,warm;uniform float uWl,uEdge;uniform vec4 uVil;
float fall(vec2 p,float n,float len,float sp,float wd){vec2 q=vec2(p.x+p.y*.10,p.y)*vec2(n,1.);float id=floor(q.x),f=fract(q.x)-.5;float y=(q.y+uT*sp*(.8+.4*h1(id))+h1(id*3.1)*7.)/len,k=floor(y);float on=step(.62,h1(id*1.3+k*7.7));float g=fract(y);return on*step(abs(f+(h1(k+id)-.5)*.6),wd*n*(.4+.6*sin(g*3.1)))*step(g,.55);}
void main(){vec2 p=gl_FragCoord.xy/uRes.y;vec3 c=texture(uP,gl_FragCoord.xy/uRes).rgb;
  float out_=smoothstep(uEdge-.02,uEdge+.05,p.x+p.y*.10);vec2 vd=(p-uVil.xy)/vec2(uVil.z*.62,.20);float lampy=uVil.w*exp(-dot(vd,vd));vec3 wet=mix(rain,warm*1.25,min(.85,lampy));c=mix(c,warm,.10*lampy);float sky=step(uWl,p.y);c=mix(c,wet,(.13+.10*lampy)*fall(p+7.,92.,.075,1.0,.0008)*sky);c=mix(c,wet,mix(.21,.34,out_)*(1.+.9*lampy)*fall(p,52.,.13,1.5,.0011)*sky);c=mix(c,wet,mix(.26,.46,out_)*(1.+.7*lampy)*fall(p+3.,27.,.24,2.2,.0016)*sky);
  if(p.y<uWl){float z=(uWl-p.y)/uWl;vec2 q=vec2(p.x*(3.2-1.6*z),pow(z,.6)*9.);float m=noise(q*vec2(1.4,1.6)+vec2(uT*.05,0.))*.7+noise(vec2(p.x*9.,p.y*140.))*.3;c=mix(w0,w1,smoothstep(.55,.565,m));c=mix(c,s2,smoothstep(.70,.71,m)*.7*(1.-z*.6));
    /* every drop that lands on the flood */
    vec2 g=vec2(p.x*(16.-8.*z),pow(z,.62)*13.),i=floor(g);float r=hash(i),ph=fract(uT*(.6+.5*r)+r*9.),d=length((fract(g)-.5-.2*(hash2(i)-.5))*vec2(1.,1.25))*2.2;vec2 rf=vec2((p.x-uVil.x)/(uVil.z*.60),z*1.1);float gl=uVil.w*exp(-dot(rf,rf));c=mix(c,mix(rain,warm*1.2,gl*.8),.60*step(.30,hash(i+floor(uT*(.6+.5*r)+r*9.)))*smoothstep(.09,.05,abs(d-ph*.85))*(1.-ph));
    vec2 g2=vec2(p.x*(27.-13.*z)+4.,pow(z,.62)*22.),i2=floor(g2);float r2=hash(i2+3.),p2=fract(uT*(.8+.6*r2)+r2*7.),d2=length((fract(g2)-.5)*vec2(1.,1.25))*2.4;c=mix(c,mix(rain,warm,gl*.7),.38*step(.45,hash(i2+floor(uT*(.8+.6*r2)+r2*7.)))*smoothstep(.12,.05,abs(d2-p2*.8))*(1.-p2));}
  o=vec4(c+dither(gl_FragCoord.xy),1.);}`;
  const SV = `#version 300 es
precision highp float;in vec2 a;in vec2 b;out vec2 v;out vec2 w;uniform vec2 uRes;void main(){v=b;w=a;gl_Position=vec4(a*uRes.y/uRes*2.-1.,0.,1.);}`;
  const SF = `
in vec2 v;in vec2 w;out vec4 o;uniform sampler2D uP;uniform vec4 uCut,uToad;uniform vec3 mul,sea;uniform float uFlat,uFade,uMix,uWave,uSway;uniform vec2 uLook;
void main(){vec2 q=v;
  if(uWave>0.){q.x+=uWave*(1.-v.y+.25)*sin(w.y*170.+uT*2.2+3.*noise(vec2(w.x*6.,uT*.4)));}
  if(uSway!=0.){q.x+=uSway*q.y*(sin(uT*.8+q.y*2.4)+.4*sin(uT*1.7+q.y*5.));}
  if(uToad.w>0.){float up=1.-q.y;if(uToad.z>0.&&q.y>uToad.z)q.x+=.006*sin(q.y*46.+uT*1.6);q.y=1.-up*(1.-.016*uToad.x);q.x-=.018*uToad.x*sin(up*3.1)*(q.x-.4)*2.;}
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 t=textureGrad(uP,uCut.xy+q*uCut.zw,dFdx(v)*uCut.zw,dFdy(v)*uCut.zw);if(t.a<.01)discard;vec3 c=t.rgb/t.a;
  if(uToad.w>0.){vec2 z=q*vec2(1000.,920.);for(int i=0;i<2;i++){vec3 e=i==0?vec3(470.,238.,50.):vec3(716.,236.,47.);vec2 d=(z-e.xy)/e.z;float r=length(d);if(r<1.){
      vec2 k=d-uLook*vec2(.26,.20);if(length(k*vec2(1.,2.5))<.60)c=vec3(.05,.08,.09);if(length(k-vec2(-.26,-.13))<.085)c=vec3(1.,.97,.86);
      float lid=-1.+2.*uToad.y,ed=d.y-lid-.16*(d.x*d.x-.4);if(ed<0.)c=mix(vec3(.65,.37,.23),vec3(.84,.55,.29),step(.5,noise(d*vec2(3.,9.)+4.)));if(abs(ed)<.06)c=vec3(.05,.10,.11);if(1.-uToad.y<.12&&abs(d.y-.55+.3*d.x*d.x)<.05)c=vec3(.05,.10,.11);}}}
  float gone=1.,belly=1.;if(uToad.z>0.){float wy=uToad.z+.012*cos(q.x*6.6+.5)+.003*sin(q.x*21.+uT*1.3);{vec2 e=(q-vec2(.655,wy-.14))/vec2(.142,.21);float r=length(e);if(e.x>0.&&e.y>0.){belly=smoothstep(1.,.985,r);c=mix(c,vec3(.05,.10,.11),smoothstep(.905,.925,r+.012*sin(e.y*19.)));}}float un=smoothstep(-.003,.003,q.y-wy),dp=clamp((q.y-wy)*8.,0.,1.);c=mix(c,mix(sea,c,.42-.25*dp),un);
    float bar=noise(vec2(q.x*3.+sin(uT*.5+q.y*40.)*.3,q.y*62.-uT*.22));float fr=smoothstep(.56,.80,q.x)*.55*(.4+dp);gone=1.-un*smoothstep(.74-.62*dp-fr,.78-.62*dp-fr,bar);
    float br_=noise(vec2(q.x*5.+uT*.10,2.)),th=.0105*smoothstep(.36,.75,br_)*smoothstep(.02,.55,q.x)*smoothstep(.80,.755,q.x);c=mix(c,vec3(.66,.86,.80),smoothstep(th+.0015,th-.0015,abs(q.y-wy))*step(.36,br_)*step(.001,th)*.9);}
  c=mix(c*mul,sea,uMix);float a=t.a*uFade*gone*belly;if(uFlat>0.){c=sea;a*=uFlat;}o=vec4(c*a,a);}`;
  // the glass. Each figure hangs from its own point and swings; the water in it stays level with the world, not with the glass
  const GLASS = `
out vec4 o;uniform vec4 uXs,uAng,uUp,uLev,uNew;uniform vec4 uPin,uWob;uniform float uPinC,uAir;uniform vec3 wl,wd,ink,air,warm;
void main(){vec2 p=(gl_FragCoord.xy-uBox.xy)/uBox.z;int k=-1;float d=9.,ang=0.,up=0.,nw=1.,lev=0.;vec2 q=p,uv=vec2(0.),pin=vec2(0.);
  /* every figure is looked for where it has swung to, so a neighbour never cuts it */
  for(int i=0;i<5;i++){bool dot_=i==4;float a=dot_?.3*(uAng.y+uAng.z):uAng[i],u=dot_?0.:uUp[i],w=dot_?1.:uNew[i];vec2 n=vec2(dot_?0.:uPin[i],.72),r=p-n-vec2(0.,u);float c=cos(a),s=sin(a);vec2 z=vec2(c*r.x+s*r.y,-s*r.x+c*r.y)+n;
    float mine=dot_?abs(z.x):abs(z.x-uXs[i]);bool ok=dot_?mine<.105:abs(z.x)>.105;if(!dot_)for(int m=0;m<4;m++)if(m!=i&&abs(z.x-uXs[m])<mine)ok=false;
    vec2 v=vec2(z.x,-z.y)/uSpan+.5;if(!ok||v.x<0.||v.x>1.||v.y<0.||v.y>1.)continue;float e=w>.5?textureLod(uB,v,0.).r:textureLod(uA,v,0.).r;if(e<d){d=e;k=i;q=z;uv=v;pin=n;ang=a;up=u;nw=w;lev=dot_?(uLev.y+uLev.z)*.5:uLev[i];}}
  if(k<0)discard;d+=.004*(noise(q*9.)-.5);if(d>.024)discard;
  vec2 un=uv+vec2(-.030,-.026)/uSpan;float d2=nw>.5?texture(uB,un).r:texture(uA,un).r;             /* which side the light is on */
  float surf=-.5+lev+(k<4?uWob[k]:0.)*(q.x-pin.x)*1.6+.004*sin(p.x*34.+uT*2.6);float y=p.y-up;
  float under=smoothstep(.004,-.004,y-surf)*step(.002,lev);
  float n=noise(q*vec2(7.,22.)+vec2(0.,uT*.15)),lum=smoothstep(-.02,.02,d2-d+.012*(n-.5));
  float dp=surf-y;vec3 wat=mix(wl,wd,smoothstep(.30,.34,dp*.8+.34*(n-.5))*.55);wat=mix(wat,wd,smoothstep(.62,.66,dp*.8+.34*(n-.5))*.6);wat=mix(wat,mix(wl,vec3(1.),.35),smoothstep(.0,.03,lum*.10-.5*dp+.06*(n-.5))*.7);wat=mix(wat,wd*.82,smoothstep(.02,.05,d2*-1.+d-.004)*0.);
  vec4 a=vec4(mix(air,wd*.72,.62*smoothstep(.40,.62,uAir)),uAir);a=mix(a,vec4(air,uAir+.2),step(.60,noise(q*vec2(13.,3.)+9.))*.6);
  a=mix(a,vec4(wat,.96),under);a=mix(a,vec4(1.,1.,.96,1.),under*smoothstep(-.016,-.012,y-surf));a=mix(a,vec4(wd*.8,.96),under*smoothstep(-.030,-.026,y-surf)*smoothstep(-.016,-.020,y-surf));
  float wall=smoothstep(-.022,-.017,d);a=mix(a,vec4(mix(air,vec3(1.),.5*lum),.98),wall);
  a=mix(a,vec4(1.),smoothstep(.006,.002,abs(d+.043)-.004*noise(q*5.))*step(.02,d2-d)*step(.40,noise(q*vec2(3.4,2.8)+3.)));        /* one long gleam, broken */
  a=mix(a,vec4(warm,.9),smoothstep(.005,.001,abs(d+.030))*step(.014,d-d2)*step(q.y,-.1)*.8);                                   /* and the lanterns, from below */
  a=mix(a,vec4(ink,1.),smoothstep(-.002,.003,d));a.a*=smoothstep(.019,.014,d);a.a*=uK;o=vec4(a.rgb*a.a,a.a);}`;
  const NEAR = `
out vec4 o;uniform vec3 rain;uniform vec2 uDry;
float fall(vec2 p,float n,float len,float sp,float wd){vec2 q=vec2(p.x+p.y*.10,p.y)*vec2(n,1.);float id=floor(q.x),f=fract(q.x)-.5;float y=(q.y+uT*sp*(.8+.4*h1(id))+h1(id*3.1)*7.)/len,k=floor(y);float on=step(.55,h1(id*1.3+k*7.7));float g=fract(y);return on*step(abs(f+(h1(k+id)-.5)*.6),wd*n*(.4+.6*sin(g*3.1)))*step(g,.6);}
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float x=p.x+p.y*.10;if(x>uDry.x&&x<uDry.y||p.y<.03)discard;float a=.62*fall(p,20.,.34,2.9,.0024)*(1.-panel(gl_FragCoord.xy));if(a<=0.)discard;o=vec4(rain*a,a);}`;
  const VEIL = `
out vec4 o;uniform vec3 cV,cW;void main(){float a=.955*smoothstep(0.,1.,uDim),b=.93*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy)+.30*(noise(gl_FragCoord.xy/uRes.y*vec2(5.,42.))-.5)*step(1.,uCalm.z));o=vec4(cV*a+cW*b*(1.-a),a+b*(1.-a));}`;
  const DAY = paints({
    isha: { s0: '#071418', s1: '#0c2126', s2: '#173737', h1: '#0f292c', h2: '#091b1f', w0: '#07171c', w1: '#0d282d', rain: '#9cc4bd', mul: [.86, .88, .92], td: [.50, .56, .66], leaf: [.40, .50, .54], wl: '#8fe0c6', wd: '#2c8a84', air: '#a9cfc6', sh: '#040e12', cl: [.62, .68, .72], vil: [1] },
    fajr: { s0: '#23415a', s1: '#41657a', s2: '#c79a8a', h1: '#3d5b70', h2: '#28445a', w0: '#233f55', w1: '#3f6478', rain: '#f0d3c4', mul: [.96, .93, 1], leaf: [.92, .95, 1], wl: '#bff5e6', wd: '#4aa3a8', air: '#d9ebee', sh: '#132738', cl: [1.05, 1.05, 1.2] },
    sunrise: { s0: '#3f7f7c', s1: '#7fae8c', s2: '#f0cf86', h1: '#5f9a82', h2: '#3f7a70', w0: '#3a7674', w1: '#6aa48c', rain: '#fff1c4', mul: [1.05, 1, .92], leaf: [1.1, 1.06, .85], wl: '#d6ffe0', wd: '#46b39a', air: '#f3fbe6', sh: '#1b4a4a', cl: [1.35, 1.35, 1.2] },
    dhuhr: { s0: '#4f8f94', s1: '#7db5ac', s2: '#b9dcc2', h1: '#6ea79a', h2: '#4d8a82', w0: '#4a8a8c', w1: '#79b3a6', rain: '#f2fff4', mul: [1.06, 1.05, 1.02], leaf: [1.14, 1.12, .95], wl: '#d9fff0', wd: '#3fb5a8', air: '#f6fff9', sh: '#225456', cl: [1.4, 1.4, 1.35] },
    asr: { s0: '#4d8a7a', s1: '#8eb27e', s2: '#e6d48c', h1: '#74a077', h2: '#4f8268', w0: '#4a8272', w1: '#80a87c', rain: '#fdf6cf', mul: [1.07, 1.02, .92], leaf: [1.15, 1.08, .82], wl: '#dcffe0', wd: '#4ab596', air: '#fbfbe4', sh: '#234f45', cl: [1.35, 1.3, 1.1] },
    maghrib: { s0: '#3a2a4a', s1: '#7a4560', s2: '#e08a5e', h1: '#6a4260', h2: '#452e50', w0: '#3a2948', w1: '#75465f', rain: '#ffd0a8', mul: [1.02, .92, .95], leaf: [1, .90, .85], wl: '#ffe6c0', wd: '#c9788a', air: '#f3dcd8', sh: '#1f152e', cl: [1.2, .95, 1.1] },
  }), tint = mixer(DAY);
  for (const n in DAY) if (n !== 'isha') { const D = DAY[n], by = (q, v) => D[q].map(c => c * v), q_ = n === 'maghrib' || n === 'fajr' ? .60 : .66; for (const q of ['s0', 's1', 's2', 'h1', 'h2', 'w0', 'w1', 'sh']) D[q] = by(q, q_); D.td = by('mul', .72); D.leaf = by('leaf', .66); D.cl = by('cl', .7); D.vil = [n === 'maghrib' || n === 'fajr' ? .9 : .45]; }
  let RA, still, stillAt = -9, stillW = 0, T, BK, SP, GL_, NR, VE, mesh, A = 2.2, field_ = null, tops = [0, 0, 0, 0], low = [[0, -.5], [0, -.5], [0, -.5], [0, -.5]], was = null, drops = [], splash = [], fish = [null, null, null, null], maze = [null, null, null, null], ang = [0, 0, 0, 0], spinv = [0, 0, 0, 0], wob = [0, 0, 0, 0], wobv = [0, 0, 0, 0], shake = 0, shakev = 0, did = -99, changed = [0, 0, 0, 0], drip = [], next_ = [0, 0, 0, 0], tapSeen = -99, look = [0, 0], old = null;
  const rnd = (a, b) => a + (b - a) * Math.random();
  // the inside of each figure as rooms a fish can go through: cells of a coarse net that lie well within the glass
  const ST = .036, MW = 26, MH = 32;
  function rooms(d, X) {
    const D = (x, y) => d[Math.max(0, Math.min(383, Math.round(192 - y * 226))) * 1024 + Math.max(0, Math.min(1023, Math.round(512 + x * 226)))], ok = new Uint8Array(MW * MH); let hi = null, lo = null;
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const x = X + (i - MW / 2 + .5) * ST, y = (j - MH / 2 + .5) * ST; if (Math.abs(x - X) < .46 && D(x, y) < (lo && j > (lo / MW | 0) + 1 ? -.058 : -.050)) { ok[j * MW + i] = 1; const o = j * MW + i; if (!lo) lo = o; hi = o; } }
    const top = (() => { const j = hi / MW | 0; let s = 0, n = 0; for (let i = 0; i < MW; i++) if (ok[j * MW + i]) { s += i; n++; } return Math.round(s / n) + j * MW; })();
    return { ok, X, hi: ok[top] ? top : hi, lo, xy: o => [X + ((o % MW) - MW / 2 + .5) * ST, ((o / MW | 0) - MH / 2 + .5) * ST],
      way(a, b, lid) { const from = new Int16Array(MW * MH).fill(-1), Q = [a]; from[a] = a; for (let h = 0; h < Q.length; h++) { const c = Q[h]; if (c === b) break; for (const s of [-1, 1, -MW, MW, MW - 1, MW + 1, -MW - 1, -MW + 1]) { const n = c + s; if (n >= 0 && n < MW * MH && ok[n] && from[n] < 0 && Math.abs((n % MW) - (c % MW)) < 2 && ((n / MW | 0) <= lid || n < c)) { from[n] = c; Q.push(n); } } } if (from[b] < 0) return null; const P = [b]; while (P[0] !== a) P.unshift(from[P[0]]); return P; } };
  }
  return {
    font: '400 $px "Yuji Syuku"', gap: .13, colonGap: .46, morphTime: .01, stagger: 0, sharp: 1.75,
    glyph(x, d, slot, cx, cy, h) { x.save(); x.translate(cx, cy); x.fillStyle = '#fff'; for (const S of Myth.hand.figures()[d]) for (const [a, b] of curve(S, false, 22)) { x.beginPath(); x.arc(a * h * 1.06, b * h * .90, h * .080, 0, TAU); x.fill(); } x.restore(); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-.17, .15]) { x.beginPath(); x.arc(cx, cy + s * h, h * .075, 0, TAU); x.fill(); } },
    digits(k, d, s, o, clock) { const M = k.xs.map(X => rooms(d, X)); old = o === null || !maze[0] ? null : maze; changed = o === null ? [0, 0, 0, 0] : clock.changed.slice(); maze = M; tops = [tops, M]; if (!old) fish = [null, null, null, null]; },
    async init(k) {
      BK = k.quad(BACK); RA = k.quad(RAIN); still = k.target(1); SP = k.program(SV, SF, ['a', 'b']); GL_ = k.quad(GLASS); NR = k.quad(NEAR); VE = k.quad(VEIL); if (!BK || !RA || !SP || !GL_ || !NR || !VE) throw new Error('tsuyu');
      mesh = k.mesh([['a', 2], ['b', 2]], new Float32Array(16), true); T = await pictures(k, 'tsuyu', ['toad', 'hand', 'sac', 'leaf', 'stalk', 'village', 'bits', 'noren']);
    },
    paint: () => ({ toad: toad(), hand: hand(), sac: sac(), leaf: leaf(), stalk: stalk(), village: village(), bits: bits(), noren: noren() }),
    enter() { tint.reset(); drops = []; splash = []; fish = [null, null, null, null]; did = -99; old = null; shake = shakev = 0; },
    frame(k, f) {
      const g = k.gl, h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], C = tint.at(k, f), since = f.turn; A = f.W / h;
      const now = new Date(), sec = now.getSeconds() + now.getMilliseconds() / 1000, left = 60 - sec, tall = A < 1;
      const wl = k.mix(.165, .175, pk), S = tall ? .34 : k.mix(.46, .34, pk), right = tall ? A : k.mix(A - .10, (f.panel[0] - f.panel[2]) / h - .10, pk);
      const tx = k.mix(.045, .035, pk), ty = k.mix(-.05, -.035, pk), slotX = i => F[0] + k.xs[i] * F[2];
      /* ---------- the leaf ---------- */
      shakev += (-60 * shake - 5 * shakev) * dt; shake += shakev * dt; const lx = -.10, lw = (tall ? right + .46 : k.mix(right + .16, A + .62, pk)) - lx, lh = k.mix(.40, .36, pk), ly = 1.0 + .006 * Math.sin(t * .7) + .05 * shake + (tall ? -.0 : 0), sag = .02;
      const E = RIM, rimAt = x => { const u = (x - lx) / lw * 2048; let i = 0; while (i < E.length - 2 && u > E[i + 1][0]) i++; const a = E[i], b = E[i + 1], q = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))), w = q * q * (3 - 2 * q); return ly + sag - (a[1] + (b[1] - a[1]) * w) / 620 * lh; };
      /* ---------- the minute ---------- */
      if (left < .05 || since >= 0 && since < .3) { if (t - did > 5) { did = t; shakev += 5.5; for (let i = 0; i < 34; i++) { const x = rnd(lx + .15, Math.min(lx + lw - .05, right)); drops.push({ x, y: rimAt(x) - .01, v: rnd(-.1, .15), s: rnd(.010, .020), i: -1, d: rnd(0, .5) }); } for (let i = 0; i < 4; i++) { spinv[i] += rnd(-.35, .35); wobv[i] += rnd(-1, 1); } } }
      const up = [0, 0, 0, 0], nw = [1, 1, 1, 1], lev = [0, 0, 0, 0], late = i => (3 - i) * .22, fill = Math.min(1, sec / 57);
      for (let i = 0; i < 4; i++) { const u = since - late(i); lev[i] = since >= 0 && since < 10 && u < 1.5 ? (u < 0 ? 1 : Math.pow(1 - u / 1.5, 1.4)) : since >= 0 && since < 4 ? 0 : fill; if (since >= 0 && since < 10 && changed[i] && old) { const a = k.smooth(1.35, 2.05, u), b = Math.max(0, u - 2.1); if (u < 2.08) { nw[i] = 0; up[i] = 1.55 * a * a; } else { const z = Math.min(1, b / .55); up[i] = b < .55 ? 1.55 * (1 - z * z) : .055 * Math.exp(-(b - .55) * 3) * Math.abs(Math.sin((b - .55) * 9)); if (b > .5 && b < .56) { spinv[i] += .02; } } }
        lev[i] = .015 + .93 * lev[i] * .90; }
      const M = i => nw[i] ? maze[i] : old[i], pins = [0, 1, 2, 3].map(i => { const m = M(i); return m.xy(m.hi)[0]; });
      const world = (i, x, y) => { const r = [x - pins[i], y - .72], c = Math.cos(ang[i]), s = Math.sin(ang[i]); return [F[0] + (pins[i] + c * r[0] - s * r[1]) * F[2], F[1] + (.72 + s * r[0] + c * r[1] + up[i]) * F[2]]; };
      for (let i = 0; i < 4; i++) { const wind = .10 * Math.sin(t * .6 + i * .5) * Math.sin(t * .23 + 1); spinv[i] += (-7 * ang[i] - .55 * spinv[i] + wind * 2.6) * dt; ang[i] += spinv[i] * dt; wobv[i] += (-46 * wob[i] - 2.2 * wobv[i] - spinv[i] * 9) * dt; wob[i] = Math.max(-.3, Math.min(.3, wob[i] + wobv[i] * dt)); }
      for (const i of [0, 2]) { const o = ang[i] - ang[i + 1] - .09; if (o > 0 && up[i] < .1 && up[i + 1] < .1) { ang[i] -= o / 2; ang[i + 1] += o / 2; const a = spinv[i], b = spinv[i + 1]; if (a > b) { spinv[i] = b * .7; spinv[i + 1] = a * .7; wobv[i] -= 1.2; wobv[i + 1] += 1.2; } } }
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const x = f.tap[0] / h, y = f.tap[1] / h; let hit = false; for (let i = 0; i < 4; i++) if (Math.abs(x - slotX(i)) < .4 * F[2] && Math.abs(y - F[1]) < .55 * F[2]) { spinv[i] += (x < slotX(i) ? 1 : -1) * .55; wobv[i] += 2.4; hit = true; } if (!hit) { if (y > .8) { shakev += 4; for (let q = 0; q < 16; q++) { const X = x + rnd(-.25, .25); drops.push({ x: X, y: rimAt(X) - .01, v: 0, s: rnd(.010, .018), i: -1, d: rnd(0, .3) }); } } else splash.push({ x, y: Math.min(y, wl - .02), t, s: .09 }); } }
      /* ---------- what drips ---------- */
      const vw_ = tall ? A * .9 : k.mix(.80, .53, pk), vx_ = tall ? A * .1 : k.mix(A - vw_ - .005, right - .215, pk);
      const mouth = i => world(i, ...M(i).xy(M(i).hi));
      for (let i = 0; i < 4; i++) if (t > next_[i]) { next_[i] = t + rnd(.5, 1.5); if (!up[i] && !(since >= 0 && since < 4)) { const x = mouth(i)[0]; drops.push({ x, y: rimAt(x) - .008, v: 0, s: .014, i, d: 0 }); } }
      while (drip.length < 13) drip.push({ u: [.03, .13, .285, .47, .58, .70, .80, .915, .985, .08, .355, .52, .86][drip.length], n: 0 });
      for (const q of drip) if (t > q.n) { const edge = q.u < .06 || q.u > .9; const x = q.x ?? lx + q.u * lw; q.n = t + (edge ? rnd(.07, .20) : rnd(.45, 1.7)); q.x = lx + q.u * lw + rnd(-.006, .006); if (x < A + .05 && !(pk > .3 && x > right)) drops.push({ x, y: rimAt(x) - .008, v: 0, s: edge ? rnd(.009, .015) : .012, i: -1, d: 0 }); }
      for (const q of drops) { if (q.d > 0) { q.d -= dt; continue; } if (q.i >= 0) { const i = q.i, m = M(i), y0 = -.5 + lev[i]; if (up[i] || since >= 0 && since < 3) { q.dead = 1; continue; }
          if (!q.in) { const w = mouth(i); q.v = Math.min(.34, q.v + .9 * dt); q.y -= q.v * dt; q.x = w[0]; if (q.y < w[1] + .02 * F[2]) { q.in = m.way(m.hi, m.lo, 99) || [m.hi]; q.u = 0; } }
          else { q.u += dt * (16 + 26 * q.u / 10); const p = m.xy(q.in[Math.min(q.in.length - 1, Math.floor(q.u))]), w = world(i, p[0], p[1]); q.x += (w[0] - q.x) * Math.min(1, dt * 30); q.y += (w[1] - q.y) * Math.min(1, dt * 30); q.v = .25; if (p[1] <= y0 || q.u >= q.in.length) { q.dead = 1; wobv[i] += rnd(-.5, .5); splash.push({ x: q.x, y: world(i, p[0], y0)[1], t, s: .034, small: 2 }); const z = fish[i]; if (z && z.st === 'swim' && Math.random() < .45 && lev[i] > .2) { const c_ = q.in[Math.min(q.in.length - 1, Math.floor(q.u) + 2)], to = m.way(z.c, c_, Math.floor((y0 - .05) / ST + MH / 2 - .5)); if (to) { z.p = to; z.u = 0; z.rest = t + rnd(1.5, 3); z.dash = 1.4; } } } } }
        else { q.v += 2.3 * dt; q.y -= q.v * dt; if (q.end === undefined) { const u = (q.x - tx - .5 * S) / (.42 * S); const ho = [[62, 226, .50], [290, 398, .36], [468, 655, .62], [730, 860, .42]].find(([a, b]) => q.x > vx_ + (a - 26) / 898 * vw_ && q.x < vx_ + (b + 26) / 898 * vw_); q.end = Math.abs(u) < 1 ? (q.bump = 1, ty + S * (.70 - .30 * u * u)) : ho && !q.ran ? (q.bump = 1, q.roof = ho, wl + .33 * vw_ * ho[2] * (1 - .35 * Math.abs((q.x - vx_) / vw_ * 898 * 2 - ho[0] - ho[1]) / (ho[1] - ho[0] + 52))) : rnd(.02, wl - .03); } if (q.y < q.end) { q.dead = 1; if (q.roof && drops.length < 90) { const [a, b] = q.roof, s = q.x > vx_ + (a + b) / 1796 * vw_ ? b + 24 : a - 24; drops.push({ x: vx_ + s / 898 * vw_, y: wl + .33 * vw_ * q.roof[2] * .56, v: 0, s: .010, i: -1, d: .5, ran: 1 }); } splash.push(q.bump ? { x: q.x, y: q.end, t, s: .03, small: 1 } : { x: q.x, y: q.end, t, s: .035 + .03 * (1 - q.end / wl) + q.s }); } } }
      drops = drops.filter(q => !q.dead && q.y > -.1); splash = splash.filter(q => t - q.t < .9);
      /* ---------- the goldfish ---------- */
      for (let i = 0; i < 4; i++) {
        let q = fish[i]; const m = M(i), y0 = -.5 + lev[i], lid = Math.floor((y0 - .05) / ST + MH / 2 - .5), drain = since >= late(i) && since < late(i) + 1.6 && since < 10;
        if (!q) { if (since < 0 || since > 4.5) { if (sec > 9 + i * 1.7) q = fish[i] = sec < 11.5 + i * 1.7 && did > 0 ? { m, c: m.hi, p: m.way(m.hi, m.lo, 99), u: 0, st: 'slide', face: 1, a: 0, ph: 0 } : (() => { const all = []; for (let o = 0; o < MW * MH; o++) if (m.ok[o] && (o / MW | 0) <= lid) all.push(o); const want = lid * [.15, .80, .45, .95][i]; let c = all[Math.random() * all.length | 0] ?? m.lo; for (let z = 0; z < 6; z++) { const o = all[Math.random() * all.length | 0]; if (Math.abs((o / MW | 0) - want) < Math.abs((c / MW | 0) - want)) c = o; } return { m, c, p: [c], u: 0, st: 'swim', face: 1, a: 0, ph: 0, rest: t + rnd(0, 2) }; })(); if (q) { const p = m.xy(q.c); q.x = p[0]; q.y = p[1]; } } if (!q) continue; }
        if (q.st !== 'fall' && q.st !== 'gone' && drain && q.st !== 'out') { q.st = 'out'; q.p = m.way(q.c, m.lo, 99) || [m.lo]; q.u = 0; }
        if (q.st === 'gone') { if (since > 5) fish[i] = null; continue; }
        if (q.st === 'fall') { q.vy -= 2.6 * dt; q.wx += q.vx * dt; q.wy += q.vy * dt; q.a += (-1.5 + .35 * Math.sin(t * 16) - q.a) * Math.min(1, dt * 14); if (q.wy < q.end) { q.st = 'gone'; splash.push({ x: q.wx, y: q.end, t, s: .11, big: 1 }); } continue; }
        const speed = q.st === 'slide' ? 40 : q.st === 'out' ? 24 : 3.4 + 3 * (q.dash || 0); q.dash = (q.dash || 0) * Math.exp(-dt * 1.5);
        if (q.u < q.p.length - 1) { q.u = Math.min(q.p.length - 1, q.u + speed * dt); } else if (q.st === 'slide') { q.st = 'swim'; q.rest = t + 1; wobv[i] += 1.5; } else if (q.st === 'out') { const w = world(i, ...m.xy(m.lo)); Object.assign(q, { st: 'fall', wx: w[0], wy: w[1] - .06 * F[2], vx: rnd(-.03, .03), vy: -.12, end: Math.min(wl, .165) * .50, a: -1.5 }); continue; } else if (t > (q.rest || 0)) { const all = []; for (let o = 0; o < MW * MH; o++) if (m.ok[o] && (o / MW | 0) <= lid) all.push(o); const want = lid * [.15, .80, .45, .95][i]; let to = all[Math.random() * all.length | 0]; for (let z = 0; z < 4; z++) { const o = all[Math.random() * all.length | 0]; if (Math.abs((o / MW | 0) - want) < Math.abs((to / MW | 0) - want)) to = o; } q.p = to !== undefined && m.way(q.c, to, lid) || [q.c]; q.u = 0; q.rest = t + rnd(1.5, 5); q.dash = Math.random() < .3 ? 1.5 : 0; }
        const a = Math.floor(q.u), b = Math.min(q.p.length - 1, a + 1), P = m.xy(q.p[a]), Q = m.xy(q.p[b]), z = q.u - a, nx = P[0] + (Q[0] - P[0]) * z, ny = P[1] + (Q[1] - P[1]) * z; q.c = q.p[a]; const e = Math.min(1, dt * (q.st === 'swim' ? 4 : 14)), dx = (nx - q.x) * e, dy = (ny - q.y) * e; q.x += dx; q.y += dy; const v = Math.hypot(dx, dy) / Math.max(dt, .001); q.v = v; if (Math.abs(dx) > .0008) { const n = dx < 0 ? 1 : -1; if (n !== q.face) { q.face = n; q.turn = t; } } const tilt = v > .02 ? Math.max(-1.1, Math.min(1.1, Math.atan2(dy, Math.abs(dx) + .0001))) : 0; q.a += ((q.st === 'slide' ? -1.45 + .3 * Math.sin(t * 17) : q.st === 'out' && q.p.length - 1 - q.u < 5 ? -1.5 : tilt) - q.a) * Math.min(1, dt * (q.st === 'out' ? 14 : 5)); q.ph += dt * (5 + v * 40);
        if (q.st === 'swim' && Math.random() < dt * .12) q.bub = { x: q.x, y: q.y, t };
        const w = world(i, q.x, q.y); q.wx = w[0]; q.wy = w[1];
      }
      /* ---------- drawing, from the back ---------- */
      const ONE = [0, 0, 1, 1], buf = new Float32Array(16), quad = (x, y, w, hh, a = 0, px = .5, py = .5, fx = 1) => { const c = Math.cos(a), s = Math.sin(a); let o = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = (u - px) * w * fx, Y = (py - v) * hh; buf[o++] = x + c * X - s * Y; buf[o++] = y + s * X + c * Y; buf[o++] = u; buf[o++] = v; } return buf; };
      const put = (tex, q, o = {}) => { k.use(SP, { uP: tex, uCut: o.cut || ONE, uToad: o.toad || [0, 0, 0, 0], uLook: look, mul: o.mul || C.mul, sea: o.sea || C.sh, uFlat: o.flat || 0, uFade: o.fade ?? 1, uMix: o.mix || 0, uWave: o.wave || 0, uSway: o.sway || 0 }); mesh.set(q, 4); mesh.draw(g.TRIANGLE_STRIP); };
      const bit = i => [(i & 3) * .25 + .002, (i >> 2) / 3 + .003, .246, .327];
      const vw = tall ? A * .9 : k.mix(.80, .53, pk), vh = vw * 610 / 1800, vx = tall ? A * .1 : k.mix(A - vw + .022, right - .215, pk), vb = wl - vh * .075;
      k.blend(null); if (t - stillAt > .12 || still.w !== f.W || still.h !== f.H || Math.abs(wl - stillW) > 1e-4) { stillAt = t; stillW = wl; k.into(still); k.use(BK, { s0: C.s0, s1: C.s1, s2: C.s2, h1_: C.h1, h2_: C.h2, uWl: wl }); k.fill(); }
      k.into(null); k.use(RA, { uP: still.t, s2: C.s2, w0: C.w0, w1: C.w1, rain: C.rain, uWl: wl, uEdge: right + .06 + (tall ? 9 : 9 * pk), warm: [.96, .64, .33], uVil: [vx + vw * .50, wl + vh * .42, vw * .50, C.vil[0]] }); k.fill(); k.blend('over');
      if (f.dim < .995) {
      put(T.village, quad(vx, vb, vw, -vh * .80, 0, 0, 1), { wave: .010, fade: .62, mix: .30, sea: C.w0 });
      put(T.village, quad(vx, vb, vw, vh, 0, 0, 1));
      // the flood climbs the walls: a dark line where it has been, a pale one where it is
      for (const [a, b] of [[62, 226], [290, 398], [468, 655], [730, 860], [681, 703]]) { const x0 = vx + a / 898 * vw, x1 = vx + b / 898 * vw, m = (x0 + x1) / 2, w = (x1 - x0) * 1.16 + .012; put(T.bits, quad(m, vb + .001, w * (1 + .03 * Math.sin(t * 1.1 + a)), .034 + w * .06), { cut: bit(3), fade: .8 }); }
      put(T.stalk, quad(.055 + .015 * shake, .50, .058, 1.12), { mul: C.td });
      // the toad breathes; before the minute it swells; at the minute it says the one thing it has to say
      const croak = left < 1.1 ? k.smooth(1.1, .05, left) : since >= 0 && since < 1.6 ? Math.max(0, 1 - since / 1.6) * (.75 + .25 * Math.cos(since * 21)) : Math.max(0, Math.sin(t * 1.9)) * .10, br = Math.sin(t * .95) + croak * 2.2;
      const eye = fish.reduce((a, q, i) => q && q.wx !== undefined && q.st !== 'gone' && (!a || (q.v || 0) > (a.v || 0) + .05 || q.st === 'fall') ? q : a, null), _ = 0;
      const ex = tx + .59 * S, ey = ty + .68 * S, dx = eye ? eye.wx - ex : .3, dy = eye ? eye.wy - ey : 0, dl = Math.hypot(dx, dy) || 1; look = look.map((v, i) => v + ([dx / dl, -dy / dl][i] - v) * Math.min(1, dt * 2.5));
      const bl = (t * .17) % 1, haul = up.some(v => v > .02) ? 1 : 0, lid = since >= 0 && since < 1 ? .06 : Math.max(.27 + .05 * Math.sin(t * .4), bl > .86 ? Math.min(1, 1.5 * Math.sin((bl - .86) / .14 * Math.PI)) : 0); T.grip = (T.grip || 0) + (haul - (T.grip || 0)) * Math.min(1, dt * 6);
      put(T.sac, quad(tx + (.650 + .04 * Math.min(1, croak * 5)) * S, ty + (.92 - .585) * S, (.24 + .30 * croak) * S, (.10 + .26 * croak) * S, 0, .5, .32), { mul: C.td });
      put(T.toad, quad(tx, ty, S, .92 * S, 0, 0, 1), { mul: C.td, toad: [br, lid, 1 - (.052 - ty) / (.92 * S), 1], sea: C.w0 });
      if (croak > .12) put(T.sac, quad(tx + .690 * S, ty + (.92 - .56) * S, (.18 + .36 * croak) * S, (.03 + .33 * croak) * S, 0, .5, .12), { mul: C.td, fade: Math.min(1, (croak - .12) * 9), toad: (() => { const hh = (.03 + .33 * croak) * S, top = ty + .36 * S + .12 * hh; return [0, 0, Math.min(.999, (top - .052) / hh), 0]; })(), sea: C.w0 }); if (croak > .5 && t > (T.ring_ || 0)) { T.ring_ = t + .22; splash.push({ x: tx + .70 * S, y: .050, t, s: .16, big: 2 }); }
      put(T.hand, quad(.056 + .012 * shake, ty + (.52 - .022 * T.grip + .004 * br) * S, (.40 + .012 * T.grip) * S, (.40 - .030 * T.grip) * S, .05 * T.grip * Math.sin(t * 9), .80, .40, -1), { mul: C.td });
      for (const [o, z, p] of [[-.02, .12, 0], [.86, .12, 1.7]]) put(T.bits, quad(tx + o * S, .050 + .003 * Math.sin(t * 1.2 + p), z * S * (2 + .2 * Math.sin(t * .8 + p)), .10 * S), { cut: bit(3), fade: .5 });
      /* strings, streams, glass */
      const line = (x0, y0, x1, y1, w, col, fade = 1) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; buf.set([x0 - nx, y0 - ny, 0, 0, x0 + nx, y0 + ny, 1, 0, x1 - nx, y1 - ny, 0, 1, x1 + nx, y1 + ny, 1, 1]); put(T.bits, buf, { cut: [.37, .83, .001, .001], flat: fade, sea: col }); };
      for (let i = 0; i < 4; i++) { const m = mouth(i), top = [m[0], m[1] + .118 * F[2]]; line(slotX(i) + (pins[i] - k.xs[i]) * F[2], rimAt(slotX(i)) + .05, top[0], top[1], .0062, C.sh); line(slotX(i) + (pins[i] - k.xs[i]) * F[2] , rimAt(slotX(i)) + .05, top[0], top[1], .0034, [.82, .36, .22]); }
      line(F[0], rimAt(F[0]) + .05, F[0], F[1] - .16 * F[2], .0062, C.sh); line(F[0], rimAt(F[0]) + .05, F[0], F[1] - .16 * F[2], .0034, [.82, .36, .22]);
      { const on = since > -.2 && since < 2.4; if (on !== T.hush) { T.hush = on; document.documentElement.classList.toggle('pour', on); } }
      for (let i = 0; i < 4; i++) {
        const m = M(i), a = world(i, ...m.xy(m.lo)), z = a[1] - .055 * F[2], u = since - late(i), end = Math.min(wl, .165) * .50;
        if (u >= .04 && u < 1.55 && since < 10) {
          const e = Math.min(1, u / .24), y1 = z + (end - z) * e * e, dry = k.smooth(.80, 1.52, u), top = dry * dry * 1.02, N = 18, X = s => a[0] + s * s * .008 * Math.sin(s * 4 - t * 8 + i), Y = s => z + (y1 - z) * s, wd = s => .033 * F[2] / .42 * (1 - .60 * Math.sqrt(s)) * (1 - .35 * dry) * (1 + .14 * Math.sin(s * 15 - t * 22)) * (dry > 0 ? Math.min(1, .25 + (s - top) * 7) : 1);
          for (const [grow_, col] of [[.0075, C.sh], [0, C.wl], [-.62, [1, 1, .97]]]) for (let q = 0; q < N; q++) { const s0 = Math.max(q / N, top), s1 = (q + 1) / N; if (s1 <= s0) continue; const w = wd(s0); if (grow_ < 0) { if (q % 7 < 4 && s0 > top + .06) line(X(s0) - w * .22, Y(s0), X(s1) - w * .22, Y(s1), w * .20, col); } else line(X(s0), Y(s0) + .0015, X(s1), Y(s1) - .0015, w + grow_, col); }
          if (dry > .02) for (const [o, s] of [[.055, 1], [.125, .55], [.235, .82], [.40, .45]]) { const p = top - o; if (p > .01 && p < 1) { const r = .030 * s * F[2] / .42; put(T.bits, quad(X(p), Y(p), r, r * 1.35), { cut: bit(0) }); } }
          if (e >= 1 && Math.random() < dt * 15) splash.push({ x: X(1) + rnd(-.02, .02), y: end + rnd(-.012, .006), t, s: rnd(.050, .090) * (1 - .5 * dry), big: 1 });
        } else if (u >= 1.5 && u < 2.0 && since < 10 && Math.random() < dt * 9) drops.push({ x: a[0], y: z, v: 0, s: .012, i: -1, d: 0, end });
      }
      k.use(GL_, { uXs: { n: 4, v: k.xs }, uAng: ang, uUp: up, uLev: lev, uNew: nw, uPin: pins, uWob: wob, wl: C.wl, wd: C.wd, ink: C.sh, air: C.air, uAir: k.mix(.36, .66, k.smooth(.35, .7, C.s1[1])), warm: [1, .62, .28] });
      g.enable(g.SCISSOR_TEST); { const x0 = Math.max(0, Math.floor(f.box[0] - f.box[2] * 2.1)), y0 = Math.max(0, Math.floor(f.box[1] - f.box[2] * .75)); g.scissor(x0, y0, Math.ceil(f.box[2] * 4.2), Math.ceil(h - y0)); } k.fill(); g.disable(g.SCISSOR_TEST);
      for (let i = 0; i < 4; i++) { const q = fish[i]; if (!q || q.st === 'gone' || q.wx === undefined) continue; const z = [.128, .110, .120, .104][i] * F[2], fr = Math.sin(q.ph) > 0 ? 0 : 1, front = q.st === 'swim' && (t - (q.turn || -9) < .30 || (q.v || 0) < .012 && (t / 5 | 0) % 5 === i), hue = [[1, 1, 1], [1.02, 1.25, 1.0], [.95, .80, .85], [1.04, 1.5, 1.35]][i]; put(T.bits, front ? quad(q.wx, q.wy, z * .9, z * .9, .08 * Math.sin(t * 2.3 + i), .5, .5, q.face) : quad(q.wx, q.wy, z, z, (q.face > 0 ? -1 : 1) * q.a + .06 * Math.sin(q.ph), .45, .5, q.face), { cut: bit(front ? 10 : 4 + fr),  mul: hue.map((v, n) => v * C.mul[n]), fade: f.alpha }); if (q.bub) { const u = t - q.bub.t, y = q.bub.y + u * .16; if (y > -.5 + lev[i] - .03) q.bub = null; else { const w = world(i, q.bub.x + .01 * Math.sin(u * 7), y); put(T.bits, quad(w[0], w[1], .028 * F[2], .028 * F[2]), { cut: bit(6) }); } } }
      // the beads the strings are tied to, the leaf over all of it, and the drops
      for (let i = 0; i < 4; i++) { const m = mouth(i), z = .125 * F[2]; put(T.bits, quad(m[0], m[1] + .092 * F[2], z, z, ang[i]), { cut: bit(7), fade: f.alpha }); const lo = M(i).xy(M(i).lo), c = world(i, ...lo), u = since >= 0 && since < 10 ? since - late(i) : -1, open = up[i] > .9 ? 0 : u >= 0 && u < 3.4 ? Math.min(k.smooth(0, .22, u), 1 - k.smooth(2.9, 3.3, u)) : 0, n = .092 * F[2], sw = open * (.5 * Math.exp(-Math.max(0, u) * .9) * Math.sin(u * 8) + .05 * Math.sin(t * 2 + i)), hx = c[0] + open * (.095 + .10 * sw) * F[2], hy = c[1] - (.082 + .125 * open) * F[2]; if (open > .02) { line(c[0] + .055 * F[2], c[1] - .045 * F[2], hx, hy + .3 * n, .0050, C.sh); line(c[0] + .055 * F[2], c[1] - .045 * F[2], hx, hy + .3 * n, .0018, [.82, .36, .22]); } if (up[i] < .9) put(T.bits, quad(hx, hy, n, n, ang[i] + open * .35 + sw), { cut: bit(8), fade: f.alpha }); }
      if (pk > .002 && !tall) put(T.noren, quad((f.panel[0] - f.panel[2]) / h - .085 + (1 - pk) * .9, 1.06 + .01 * shake, .92, 1.10, 0, 0, 0), { sway: .010, mul: C.cl });
      put(T.leaf, quad(lx, ly + sag, lw, lh, .006 * shake, 0, 0), { mul: C.leaf });
      for (let i = 0; i < 4; i++) { const X = slotX(i) + (pins[i] - k.xs[i]) * F[2]; line(X - .009, rimAt(X) + .010, X + .009, rimAt(X) + .006, .010, C.sh); line(X - .007, rimAt(X) + .010, X + .007, rimAt(X) + .0065, .0052, [.85, .30, .18]); }
      for (const q of drip) { const z = q.n - t; if (z < .8 && q.x < A + .05 && !(pk > .3 && q.x > right)) { const s = .016 * (1 - z / .8); put(T.bits, quad(q.x, rimAt(q.x) - .004 - s * .5, s * 1.5, s * 1.9), { cut: bit(0) }); } }
      for (const q of drops) if (!(q.d > 0)) { const st = 1 + Math.min(1.3, q.v * 1.1); put(T.bits, quad(q.x, q.y, q.s * 1.5, q.s * 1.9 * st), { cut: bit(0) }); }
      for (const q of splash) { const u = (t - q.t) / (q.small ? .35 : .85); if (u >= 1) continue; if (q.small !== 1) put(T.bits, quad(q.x, q.big === 1 ? Math.min(q.y, wl - .010 - q.s * .35 * u) : q.y, q.s * (.6 + 2.2 * u), q.s * (.6 + 2.2 * u)), { cut: bit(3), fade: (1 - u) * .85 }); if (u < .5 && q.big !== 2 && q.small !== 2) { const e = u * 2, z = q.s * (q.big ? 1.1 : .9); put(T.bits, quad(q.x, q.y + z * .18, z, z * (.35 + .9 * Math.sin(e * 3.1)), 0, .5, .62), { cut: bit(e < .55 ? 1 : 2) }); } }
      k.use(NR, { rain: C.rain, uDry: [-9, right + .07 + (tall ? 9 : 9 * pk)] }); k.fill();
      }
      k.veil(VE, { cV: [.012, .035, .04], cW: C.h2 }); k.blend(null);
    },
  };
})();

/* ================= Lullaby: a lake with the stars in it =================
   Honest pixel art, two hundred dots high, drawn a dozen times a second and only then made large. A still lake, late, and
   somebody fishing from a small boat with a lantern. The time hangs over the water in plain blocks of light, and the
   water has it too. At the minute the blocks that are done with come loose and fall into the lake like stars; where they
   go in there is a ring, and out of the lake come the ones that are wanted. */
Myth.themes.lullaby = (() => {
  const FIG = ['01110 10001 10001 10001 10001 10001 01110', '00100 01100 00100 00100 00100 00100 01110', '01110 10001 00001 00110 01000 10000 11111', '11110 00001 00001 01110 00001 00001 11110', '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110', '01110 10000 10000 11110 10001 10001 01110', '11111 00001 00010 00010 00100 00100 00100', '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00001 01110'].map(s => s.split(' '));
  const COLS = 25, AT = [0, 6, 14, 20], HGT = 200, WL = 150;
  const DAY = {
    isha: { sky: ['#05071a', '#080c24', '#0c1230', '#121a3d', '#1b254b', '#283259', '#3b4166', '#565073'], far: '#141b38', mid: '#0c1129', near: '#070a1b', fig: '#f3ead6', dim: '#c9c6d6', star: 1, wat: '#070b20', gl: ['#4a5580', '#8088a8'] },
    fajr: { sky: ['#10183c', '#18244f', '#243461', '#374872', '#546080', '#7d7a8c', '#b0938f', '#e0ae92'], far: '#34406a', mid: '#222c52', near: '#141b38', fig: '#fff0da', dim: '#e2cfc8', star: .45, wat: '#131c40', gl: ['#8a86a0', '#e0ae92'] },
    sunrise: { sky: ['#1d3f5c', '#28536c', '#39697a', '#548286', '#7a9a8c', '#a9b18f', '#d9c58f', '#f6d692'], far: '#3f6a74', mid: '#2a4f60', near: '#18344a', fig: '#fff6de', dim: '#e8e2c4', star: 0, wat: '#1a3b54', gl: ['#8fae9c', '#f6d692'] },
    dhuhr: { sky: ['#1c4a66', '#25597373', '#336b82', '#457f91', '#5c949e', '#79a9aa', '#9bbeb5', '#c0d2c0'].map(s => s.slice(0, 7)), far: '#46808c', mid: '#2f6476', near: '#1b4458', fig: '#fbfaf0', dim: '#dfeae0', star: 0, wat: '#1c4a62', gl: ['#8fbcb8', '#d8e8d4'] },
    asr: { sky: ['#23405c', '#33536a', '#4a6874', '#697f7b', '#8f957c', '#b8a97a', '#dcb975', '#f2c273'], far: '#5a6e74', mid: '#3d5260', near: '#233746', fig: '#fff4d8', dim: '#ecdcb8', star: 0, wat: '#233f56', gl: ['#a9a582', '#f2c273'] },
    maghrib: { sky: ['#120f30', '#1d1540', '#2f1d50', '#4a285c', '#6d3562', '#964763', '#c26260', '#e88a5f'], far: '#3a2350', mid: '#24173c', near: '#130e28', fig: '#ffeed4', dim: '#e6bfb6', star: .4, wat: '#170f34', gl: ['#8a4a68', '#e88a5f'] },
  };
  const SHOW = `
out vec4 o;uniform sampler2D uP;uniform vec2 uN;uniform vec3 cV,cW;
void main(){vec2 q=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y)*uN,w=clamp(fract(q)*uRes.y/uN.y,0.,.5)+clamp((fract(q)-1.)*uRes.y/uN.y+.5,0.,.5);
  vec3 c=texture(uP,(floor(q)+w)/uN).rgb;vec2 b=floor(q);float dith=mod(b.x+2.*mod(b.y,2.),4.)/4.;
  float a=.955*smoothstep(0.,1.,uDim),h=.92*step(.32+.3*dith,1.-hush(vec2((b.x+.5)/uN.x,1.-(b.y+.5)/uN.y)*uRes))*step(1.,uCalm.z);c=mix(c,cW,h);c=mix(c,cV,a);o=vec4(c,1.);}`;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const BOAT = ['..............hhh.............', '............hhHHhhh...........', '..........hhHHHHHhhhh.........', '.............sskk.............', '............cCccck............', '...........cCCcccc............', '...........cCCccccss..........', '...........cCCcccc............', 'b..........cCCccccc..........b', 'bbB........................Bbb', '.bbBBBBBBBBBBBBBBBBBBBBBBBBbb.', '..bbbbbbbbbbbbbbbbbbbbbbbbbb..', '....dddddddddddddddddddddd....'], INKS = { h: '#8a6a44', H: '#c49a5c', s: '#c99a78', k: '#1a1624', c: '#1f2a4a', C: '#34466e', b: '#4a3038', B: '#7a4c40', d: '#241a28' };
  // small pictures kept in plain memory: the page adds them up itself, and nothing has to be fetched back from the graphics chip
  const soft = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  let mir, mirx, show, tex, cv, x, NW = 0, NH = 0, pal, key = '', back, hills, boatC, goalS = '', cells = null, P = 0, rings = [], drops = [], shoot = null, nextShoot = 20, drawnAt = -9, tapSeen = -99, tug = -99, bite = 30, starsAt = [], goalS_ = '', lostC, nightC, glowC, shownAs = '';
  const rnd = (a, b) => a + (b - a) * Math.random(), R4 = (X, Y, w, h, c) => { x.fillStyle = c; x.fillRect(X, Y, w, h); }, ease = u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  const wants = s => { const m = new Map(); [...s].forEach((c, i) => FIG[+c].forEach((row, r) => [...row].forEach((v, q) => { if (v === '1') m.set((AT[i] + q) + ',' + r, [AT[i] + q, r]); }))); for (const r of [2, 4]) m.set('12,' + r, [12, r]); return m; };
  // the sky: eight paints, one laid into the next dot by dot; a river of faint stars across it
  function heaven(wl) {
    const [c, g] = soft(NW, NH), im = g.createImageData(NW, NH), d = im.data, S = pal.sky.map(s => hex(s).map(v => v * 255)), nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, h = (p, q) => { const s = Math.sin(p * 127.1 + q * 311.7) * 43758.5453; return s - Math.floor(s); }, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return (h(i, j) * (1 - U) + h(i + 1, j) * U) * (1 - V) + (h(i, j + 1) * (1 - U) + h(i + 1, j + 1) * U) * V; };
    for (let y = 0; y < NH; y++) for (let X = 0; X < NW; X++) {
      const u = Math.max(0, Math.min(1, y / wl)), th = BAY[(y & 3) * 4 + (X & 3)], v = Math.pow(u, 1.55) * 7 + (nz(X / 46, y / 15) - .5) * .7; let i = Math.max(0, Math.min(7, Math.floor(v + th * .999)));
      if (pal.star > .3) { const e = (y - wl * .20 - (X - NW * .1) * .22) / (wl * .22), milk = Math.exp(-e * e) * (.35 + .9 * nz(X / 21, y / 13)) * pal.star; if (milk * .9 > th && i < 5) i = Math.min(7, i + 1); if (milk > .55 && nz(X * 3.7, y * 3.3) > .86) i = Math.min(7, i + 2); }
      const o = (y * NW + X) * 4; d[o] = S[i][0]; d[o + 1] = S[i][1]; d[o + 2] = S[i][2]; d[o + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  // hills on the far shore, and the pines on them
  function shore(wl) {
    const [c, g] = soft(NW, NH), r4 = (X, Y, w, h, q) => { g.fillStyle = q; g.fillRect(X, Y, w, h); }; seed(12);
    const line = (base, hh, a, b, col, pines) => { const top = []; for (let X = 0; X < NW; X++) { const y = Math.round(wl - base - hh * (.5 + .32 * Math.sin(X * a + b) + .18 * Math.sin(X * a * 2.7 + b * 3))); top.push(y); r4(X, y, 1, wl - y, col); } for (let X = 3; pines && X < NW; X += 3 + Math.floor(ra(0, 7))) { const h = Math.floor(ra(5, 12)), y = top[X]; for (let i = 0; i < h; i++) { const w = Math.floor((i % 4) * .45 + i * .22); r4(X - w, y - h + i + 1, 2 * w + 1, 1, col); } } };
    line(7, 17, .012, 1.2, pal.far, false); line(3, 11, .021, 4.1, pal.mid, true); line(0, 4, .034, .4, pal.near, true);
    return c;
  }
  function build(want, w, h) { pal = DAY[want]; key = want; const sized = NW !== w || NH !== h; NW = w; NH = h; if (sized || !cv) { cv = document.createElement('canvas'); cv.width = NW; cv.height = NH; x = cv.getContext('2d', { willReadFrequently: true, alpha: false }); x.imageSmoothingEnabled = false; [mir, mirx] = soft(NW, NH); cells = null; } }
  // which dots of the reflection are lost, and the night that closes in behind the day's list: worked out once
  function masks(wl, tall) {
    const wet = NH - wl, dots = (w, h, col, on) => { const [c, g] = soft(w, h), im = g.createImageData(w, h), d = im.data, q = hex(col).map(v => v * 255); for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) if (on(X, y)) { const o = (y * w + X) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; } g.putImageData(im, 0, 0); return c; };
    lostC = [0, 1].map(home => dots(NW, wet, pal.wat, (X, y) => y >= 6 && .10 + .55 * y / wet + (home && !tall && y > 32 ? .22 : 0) > BAY[(y & 3) * 4 + ((X + (y >> 2)) & 3)]));
    nightC = dots(24, NH, pal.near, (X, y) => X / 24 > BAY[(y & 3) * 4 + (X & 3)]); glowC = [0, 1].map(fl => { const a = dots(27, 23, '#8a5a48', (X, y) => { const d = Math.hypot(X - 13, (y - 11) * 1.1); return d >= 2 && d < 6 && (1 - d / 13) * .62 > BAY[(y & 3) * 4 + (X & 3)]; }), b = dots(27, 23, '#3f2f4a', (X, y) => { const d = Math.hypot(X - 13, (y - 11) * 1.1); return d >= 6 && d <= 12 + fl && (1 - d / 13) * .62 > BAY[(y & 3) * 4 + (X & 3)]; }); a.getContext('2d').drawImage(b, 0, 0); return a; });
  }
  const ring = (X, Y, big = 1) => rings.push({ x: X, y: Y, t: drawnNow, big }); let drawnNow = 0;
  return {
    font: '400 $px "Pixelify Sans"', gap: .1, colonGap: .5, morphTime: .01, stagger: 0, sharp: 2,
    init(k) { show = k.quad(SHOW); if (!show) throw new Error('lullaby'); tex = k.tex(); },
    digits(k, d, s, old) { goalS = s; if (old === null) cells = null; },
    enter() { cells = null; key = ''; drawnAt = -9; rings = []; drops = []; shoot = null; back = null; },
    frame(k, f) {
      const g = k.gl, t = f.t, A = f.W / f.H, pk = k.smooth(0, 1, f.pk);
      let fresh = false; if (t - drawnAt > .078 || !back) { fresh = true; this.paintFrame(k, f, t, Math.min(.2, t - drawnAt), A, pk); drawnAt = t; g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); }
      const as = [f.W, f.H, f.dim, ...f.calm.map(Math.round)].join(); if (!fresh && as === shownAs) return; shownAs = as;      // the screen keeps the last picture by itself
      k.into(null); k.blend(null); k.use(show, { uP: tex, uN: [NW, NH], cV: [.018, .024, .07], cW: hex(pal.wat) }); k.fill();
    },
    paintFrame(k, f, t, dt, A, pk) {
      const tall = A < 1, w_ = tall ? 200 : Math.ceil(HGT * A), h_ = tall ? Math.round(200 / A) : HGT, want = DAY[f.day.key] ? f.day.key : 'isha', wl = tall ? Math.round(h_ * .52) : WL, s0 = h_ / f.H; drawnNow = t;
      if (w_ !== NW || h_ !== NH || key !== want || !back) { build(want, w_, h_); back = heaven(wl); hills = shore(wl); masks(wl, tall); starsAt = Array.from({ length: tall ? 90 : 120 }, (_, i) => [Math.floor(((i * .618034 + .11) % 1) * NW), Math.floor(Math.pow((i * .7548 + .3) % 1, 1.25) * (wl - 34)), i]); }
      const top = NH - (f.box[1] + 0) * s0, cw = f.box[2] * k.span(), pitch = Math.max(5, Math.round(cw * s0 / COLS)); if (pitch !== P) { P = pitch; }
      const ox = Math.round(f.box[0] * s0 - COLS * P / 2), oy = Math.round(top - 3.5 * P), sz = P - 1;
      /* ---------- sky and far shore ---------- */
      x.globalAlpha = 1; x.drawImage(back, 0, 0);
      if (pal.star) for (const [X, Y, i] of starsAt) { if (i % 10 / 10 >= pal.star) continue; const b = Math.sin(t * (.35 + (i % 7) * .13) + i * 2.4); if (b < -.75) continue; const c = i % 9 === 0 ? '#ffffff' : i % 3 ? pal.gl[1] : pal.dim; R4(X, Y, 1, 1, c); if (i % 29 === 0 && b > .3) { R4(X - 1, Y, 3, 1, pal.gl[1]); R4(X, Y - 1, 1, 3, pal.gl[1]); R4(X, Y, 1, 1, '#ffffff'); } }
      if (!shoot && pal.star && t > nextShoot) { shoot = { x: rnd(NW * .25, NW * .95), y: rnd(4, 26), t }; } if (shoot) { const u = (t - shoot.t) / .9; if (u > 1) { shoot = null; nextShoot = t + rnd(45, 140); } else for (let i = 0; i < 16; i++) { const z = u * 60 - i * 1.6; if (z < 0) break; if (i > 8 && i & 1) continue; R4(Math.round(shoot.x - z), Math.round(shoot.y + z * .42), i < 3 ? 2 : 1, 1, i < 3 ? '#ffffff' : i < 8 ? pal.dim : pal.gl[0]); } }
      x.drawImage(hills, 0, 0);
      /* ---------- the time ---------- */
      const goal = wants(goalS);
      if (!cells) { cells = new Map(); for (const [id, [q, r]] of goal) cells.set(id, { q, r, st: 'on', t: -9 }); goalS_ = goalS; }
      else if (goalS_ !== goalS) { goalS_ = goalS; tug = t;                                        // a tug on the line, and then it all comes down
        for (const [id, c] of cells) if (!goal.has(id) && c.st !== 'fall') { c.st = 'wait'; c.t = t + .35 + c.q * .022 + rnd(0, .55) + (6 - c.r) * .05; }
        for (const [id, [q, r]] of goal) { const c = cells.get(id); if (!c || c.st === 'wait') { if (c) { c.st = 'on'; continue; } cells.set(id, { q, r, st: 'rise', t: t + 1.7 + q * .020 + rnd(0, .7) + (6 - r) * .06, x0: 0, y0: 0 }); } } }
      const cellAt = c => [ox + c.q * P, oy + c.r * P], mid = P >> 1, wet = NH - wl;
      const spark = (X, Y, n, col, col2) => { R4(X - n, Y, 2 * n + 1, 1, col2); R4(X, Y - n, 1, 2 * n + 1, col2); R4(X - (n >> 1), Y - (n >> 1), 2 * (n >> 1) + 1, 2 * (n >> 1) + 1, col); };
      const flying = [];
      for (const [id, c] of [...cells]) { const [X, Y] = cellAt(c);
        if (c.st === 'on' || c.st === 'wait' && t < c.t) { const late = c.st === 'wait' && t > c.t - .22 ? 1 : 0, since = t - c.t, pop = c.up && since < .30; if (pop) { const n = since < .1 ? 3 : since < .2 ? Math.round(sz * .6) : sz; R4(X + ((sz - n) >> 1), Y + ((sz - n) >> 1), n, n, pal.fig); } else R4(X, Y + late, sz, sz, late ? pal.dim : pal.fig); }
        else if (c.st === 'wait') { c.st = 'fall'; c.v = 6; c.y = Y; c.end = wl + 5 + Math.floor(rnd(0, 1) * (wet - 14)); }
        if (c.st === 'fall') { c.v += 190 * dt; c.y += c.v * dt; const u = (c.y - Y) / 16, n = Math.max(2, Math.round(sz * (1 - Math.min(1, u)))); if (c.y >= c.end) { ring(X + mid, c.end); cells.delete(id); } else flying.push(() => { const cx = X + mid, cy = Math.round(c.y) + mid; if (n > 3) R4(cx - (n >> 1), cy - (n >> 1), n, n, pal.fig); else { for (let i = 1; i < 7; i++) if (i < 4 || i & 1) R4(cx, cy - i * 2, 1, 2, i < 3 ? pal.fig : i < 5 ? pal.dim : pal.gl[0]); spark(cx, cy, 2, '#ffffff', pal.dim); } }); }
        if (c.st === 'rise' && t >= c.t) { if (!c.y0) { c.y0 = wl + 5 + Math.floor(rnd(0, 1) * (wet - 14)); c.x0 = X + mid + Math.round(rnd(-14, 14)); ring(c.x0, c.y0, .7); } const u = (t - c.t) / 1.25; if (u >= 1) { c.st = 'on'; c.up = true; c.t = t; R4(X + 2, Y + 2, 3, 3, pal.fig); } else flying.push(() => { const at = q => { const e = ease(Math.max(0, q)); return [Math.round(c.x0 + (X + mid - c.x0) * e + 3 * Math.sin(q * 7 + c.q) * (1 - e)), Math.round(c.y0 + (Y + mid - c.y0) * e)]; }; for (let i = 5; i > 0; i--) { const [a, b] = at(u - i * .035); R4(a, b, 1, 1, i < 3 ? pal.dim : pal.gl[0]); } const [a, b] = at(u); spark(a, b, 1 + (Math.floor(t * 8 + c.q) & 1), '#ffffff', pal.dim); }); } }
      /* ---------- the lake has it all again, longer and less sure ---------- */
      const fold = tall ? 1.15 : 2.35; mirx.drawImage(cv, 0, 0); for (let y = 0; y < wet; y++) { const sy = wl - 1 - Math.floor(y * fold); if (sy < 0) break; const o = Math.round((.4 + y * .055) * Math.sin(y * .95 - t * 1.25) + .7 * Math.sin(y * .33 + t * .6)); x.drawImage(mir, 0, sy, NW, 1, o, wl + y, NW, 1); }
      x.globalCompositeOperation = 'multiply'; R4(0, wl, NW, wet, pal.gl[0]); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .18; R4(0, wl, NW, wet, pal.wat); x.globalAlpha = 1;
      x.drawImage(lostC[pk > .5 ? 1 : 0], 0, wl);      // the deeper towards us, the less of it comes back
      { x.fillStyle = pal.wat; for (let y = 1; y < wet; y += 1) if ((y * 7) % 5 < 2) { const s = Math.floor(NW * .5 + (y * 91 + Math.sin(t * .22 + y) * 14) % NW); for (let q = -NW; q < NW * 2; q += 97 + (y * 13) % 60) x.fillRect(s + q, wl + y, 22 + (y * 17) % 40, 1); } }      // still strips, where the wind has laid the water dark
      R4(0, wl, NW, 1, pal.near); for (let i = 0; i < 20; i++) { const y = wl + 3 + (i * 11) % Math.max(4, wet - 5), X = Math.floor((i * 73.3 + t * (1 + i % 3 * .6)) % (NW + 24)) - 12; if (Math.sin(t * .6 + i * 1.9) > .25) R4(X, y, 3 + (i % 4) * 2 + ((y - wl) >> 4), 1, pal.gl[0]); }
      for (const r of rings) { const u = (t - r.t) / 2.6; if (u > 1) continue; const w = Math.round((3 + 21 * Math.pow(u, .7)) * r.big), h = Math.max(1, Math.round(w * .22)); for (const q of [1, .55]) { const a = Math.round(w * q), b = Math.max(1, Math.round(h * q)); if (q < 1 && u < .2) continue; const c = u < .25 ? pal.fig : u < .55 ? pal.gl[1] : pal.gl[0]; for (let i = -a; i <= a; i++) { if (u > .45 && (i + a * 3) % 7 < (u - .3) * 7) continue; const e = Math.round(b * Math.sqrt(Math.max(0, 1 - i * i / (a * a + 1)))); if (r.y - e > wl) R4(r.x + i, r.y - e, 1, 1, c); R4(r.x + i, r.y + e, 1, 1, c); } } if (u < .10) { R4(r.x - 2, r.y - 3, 1, 2, pal.fig); R4(r.x + 2, r.y - 4, 1, 2, pal.fig); R4(r.x, r.y - 6, 1, 2, '#ffffff'); } } rings = rings.filter(r => t - r.t < 2.6);
      /* ---------- the boat ---------- */
      const home = tall ? .5 : k.mix(.73, .47, pk), bx = Math.round(NW * home + 9 * Math.sin(t * .05)), by = wl + (tall ? 58 : 13) + (Math.sin(t * .8) > .2 ? 1 : 0), lift = t - tug < 1.6 && t > tug ? Math.round(5 * Math.sin(Math.min(1, (t - tug) / 1.6) * Math.PI)) : 0, lx = bx - 13, ly = by - 9, fl = Math.floor(t * 5) % 7 === 0 ? 1 : 0;
      const line = (Y, w, c) => { x.fillStyle = c; x.fillRect(bx - 15, Y, w, 1); };
      const put = (flip) => BOAT.forEach((row, r) => { for (let i = 0; i < 30; i++) { const c = row[i]; if (c === '.') continue; let j = i; while (j < 30 && row[j] === c) j++; if (flip) { const Y = by + 6 + Math.round((12 - r) * .8), o = Math.round(1.2 * Math.sin(Y * 1.1 - t * 1.3)); x.fillStyle = INKS[c]; x.fillRect(bx - 15 + i + o, Y, j - i, 1); } else { x.fillStyle = INKS[c]; x.fillRect(bx - 15 + i, by - 7 + r, j - i, 1); } i = j - 1; } });
      x.globalAlpha = .34; put(true); x.globalAlpha = 1;
      for (let i = 0; i < wet - 14; i++) { const Y = by + 7 + i, w = Math.max(1, Math.round((5 - i * .10) * (.55 + .45 * Math.sin(i * 1.7 - t * 2.1)))); if (Y >= NH || (i * 5) % 7 > 4 - i * .06) continue; R4(Math.round(lx - w / 2 + 1.4 * Math.sin(i * .9 - t * 1.4)), Y, w, 1, i < 7 ? '#ffd58a' : i < 17 ? '#d08a4a' : '#7a4c48'); }      // the lantern's road on the water
      x.drawImage(glowC[fl], lx - 13, ly - 11);
      put(false); R4(bx - 13, by - 5, 1, 7, '#2a1c26'); R4(lx - 1, ly - 1, 4, 5, '#2a1c26'); R4(lx - 1, ly, 4, 3, fl ? '#ffc873' : '#ffd98f'); R4(lx, ly, 2, 3, '#fff3cc');
      { const hx = bx + 5, hy = by - 1, tx = bx + 26, ty = by - 13 - lift; for (let i = 0; i <= 21; i++) { const u = i / 21; R4(hx + i, Math.round(hy + (ty - hy) * Math.pow(u, .8)), 1, 1, '#6a4a40'); } const fx = bx + 33, fy = by + 9 - (lift > 2 ? 2 : 0) + (Math.sin(t * 1.3) > .5 ? 1 : 0); for (let i = 0; i <= 12; i++) { const u = i / 12; if (i % 3 === 2) continue; R4(Math.round(tx + (fx - tx) * u * u), Math.round(ty + (fy - ty) * u), 1, 1, pal.gl[0]); } R4(fx, fy - 1, 1, 1, '#e2604a'); R4(fx, fy, 1, 1, pal.fig); if (t > bite) { bite = t + rnd(9, 24); ring(fx, fy + 1, .42); } }
      for (const fn of flying) fn();
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const X = Math.round(f.tap[0] * s0), Y = NH - Math.round(f.tap[1] * s0); if (Y > wl + 2) ring(X, Y); else if (!shoot && pal.star) shoot = { x: X, y: Y, t }; }
      // behind the day's list the night closes in, dot by dot
      if (pk > .01 && !tall) { const l = Math.round((f.panel[0] - f.panel[2]) * s0 - 26 + (1 - pk) * 130); x.drawImage(nightC, l, 0); x.fillStyle = pal.near; x.fillRect(l + 24, 0, NW, NH); }
    },
  };
})();

/* ---------- what the next two share: flat painted pieces, bent and moved as smoothly as the screen can show ---------- */
const PIECEV = `#version 300 es
precision highp float;in vec2 a;in vec2 b;out vec2 v;uniform vec2 uRes;void main(){v=b;gl_Position=vec4(a*uRes.y/uRes*2.-1.,0.,1.);}`;
const PIECE = `
in vec2 v;out vec4 o;uniform sampler2D uP;uniform vec3 mul,sea;uniform float uMix,uFade,uFlat;uniform vec4 uCut;
void main(){vec4 t=texture(uP,uCut.xy+v*uCut.zw);if(t.a<.004)discard;vec3 c=mix(t.rgb/t.a*mul,sea,uMix);c=mix(c,sea,uFlat);float p=panel(gl_FragCoord.xy);c=mix(c,sea,.62*p);c*=1.-.62*uPk*smoothstep(.17,.07,gl_FragCoord.y/uRes.y);float a=t.a*uFade;o=vec4(c*a,a);}`;
// a sky in three paints, a round moon, a few stars; it hardly changes, so it is kept and redrawn now and then
const SKY = `
out vec4 o;uniform vec3 s0,s1,s2,moonc,crat,halo;uniform vec4 uMoon;uniform float uStar;
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float A=uRes.x/uRes.y;
  float hair=noise(p*vec2(7.,190.)),big=noise(p*vec2(1.3,3.4)+vec2(uT*.006,2.))*.7+noise(p*vec2(4.,15.)+vec2(uT*.010,7.))*.3,y=p.y+(big-.5)*.34+(hair-.5)*.05;
  vec3 c=mix(s2,s1,smoothstep(.36,.40,y));c=mix(c,mix(s1,s0,.5),smoothstep(.58,.62,y));c=mix(c,s0,smoothstep(.80,.84,y));
  vec2 g=p*13.,id=floor(g),h=hash2(id+3.);float st=step(.80,hash(id+9.))*smoothstep(.075,.03,length(fract(g)-.2-.6*h)*(1.+h.x))*smoothstep(.30,.55,p.y)*(.55+.45*sin(uT*(.4+h.y)+h.x*20.));c=mix(c,moonc,st*uStar);
  if(uMoon.z>0.){vec2 m=(p-uMoon.xy)/uMoon.z;float r=length(m)+.008*(noise(m*4.)-.5);c=mix(c,halo,.30*smoothstep(1.62,1.56,r+.05*hair));c=mix(c,halo,.38*smoothstep(1.30,1.25,r+.04*hair));
    vec3 mc=mix(moonc,crat,smoothstep(.52,.56,noise(m*1.7+uMoon.w)*.86+.14*noise(m*vec2(6.,40.))));c=mix(c,mc,smoothstep(1.,.985,r));}
  o=vec4(c+dither(gl_FragCoord.xy),1.);}`;
const KEEP = `
out vec4 o;uniform sampler2D uP;void main(){o=vec4(texture(uP,gl_FragCoord.xy/uRes).rgb,1.);}`;
const SHROUD = `
out vec4 o;uniform vec3 cW;void main(){float a=.955*smoothstep(0.,1.,uDim),b=.93*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy))*step(1.,uCalm.z);o=vec4(cW*.25*a+cW*b*(1.-a),a+b*(1.-a));}`;
/* the figures: one flat colour with a clean edge and a soft step of shade under it, because they are read from across the room.
   uSq squashes a figure onto its foot, uHop lifts it, uNew says which of the two minutes it shows, uFront is a line of water going up through it */
const PLAIN = `
out vec4 o;uniform vec4 uXs,uSq,uHop,uNew,uFront,uOnly;uniform vec3 face,low,shadow,foam;uniform float uFat;
float pick(vec4 v,float x){return x<0.?(x<-uBox.w?v.x:v.y):(x<uBox.w?v.z:v.w);}
float at(sampler2D s,vec2 q){vec2 u=vec2(q.x,-q.y)/uSpan+.5,e=vec2(.007,.0035)/uSpan;return .25*(texture(s,u+e).r+texture(s,u-e).r+texture(s,u+vec2(-e.y,e.x)).r+texture(s,u+vec2(e.y,-e.x)).r)+length(max(abs(q)-uSpan*.49,0.));}
float D(vec2 q,float x,out float f){float mid=step(abs(x),.20),c=pick(uXs,x),sy=mix(pick(uSq,x),1.,mid),sx=min(1.16,1./sqrt(sy));q.y-=mix(pick(uHop,x),0.,mid);
  float w=pick(uFront,x),y0=q.y;q=vec2((q.x-c*(1.-mid))/sx+c*(1.-mid),(q.y+.5)/sy-.5);f=mid>.5||w<-8.?9.:y0-w;
  if(f<8.){float u=smoothstep(.34,-.34,f+.03*sin(q.x*9.+2.)),K=uRes.y/620.,P=8.5*K/uBox.z,l=abs(fract((y0+.010*sin(q.x*6.+1.))/P)-.5)*P;   /* l: how far from the middle of a cut */
    float o_=clamp(1.-u*1.75,0.,1.)*P*.56,n_=clamp(u*1.75-.75,0.,1.)*P*.56;float A_=max(at(uA,q)-uFat,l-o_+(o_<=0.?1.:0.)),B_=max(at(uB,q)-uFat,l-n_+(n_<=0.?1.:0.));return min(A_,B_);}
  return (mid>.5||pick(uNew,x)>.5?at(uB,q):at(uA,q))*min(1.,sy*1.2)-uFat;}
void main(){vec2 q=(gl_FragCoord.xy-uBox.xy)/uBox.z;if(abs(q.x)>uSpan.x*.5||abs(q.y)>1.||pick(uOnly,q.x)<.5)discard;float aa=.75/uBox.z,f,f2,d=D(q,q.x,f);if(d>.09){o=vec4(0.);return;}float s=D(q+vec2(-.020,.030),q.x,f2);
  float a=smoothstep(aa,-aa,d),sh=smoothstep(aa*2.,-aa*2.,s)*.80;vec3 c=face;float f3,e_=D(q+vec2(.026,-.030),q.x,f3),K0=uBox.z/217.,u_=(q.y*.94+q.x*.34)*uBox.z/(5.6*K0),wd=smoothstep(-.046,.006,e_)*(.45+.75*noise(vec2(q.x*7.,floor(u_)*1.7)))*.60*smoothstep(-.007,-.016,d);c=mix(c,shadow*1.7,smoothstep(wd+.16,wd-.10,abs(fract(u_)-.5)*2.)*step(.04,wd)*.88);
  
  float K=uRes.y/620.;sh*=mix(1.,smoothstep(.26,.42,abs(fract((q.x+q.y)*uBox.z/(5.2*K))-.5)*2.),.75);vec4 r=vec4(shadow*sh,sh);r=vec4(c*a,a)+r*(1.-a);o=r*uK;}`;
function stage(k) {
  const g = k.gl, SK = k.quad(SKY), KE = k.quad(KEEP), SH = k.quad(SHROUD), DI = k.quad(PLAIN), PI = k.program(PIECEV, PIECE, ['a', 'b']), still = k.target(1), N = 56, buf = new Float32Array(N * 8 + 16), mesh = k.mesh([['a', 2], ['b', 2]], buf, true), ONE = [0, 0, 1, 1]; let at = -9, C = null;
  if (!SK || !KE || !SH || !DI || !PI) throw new Error('stage');
  const S = {
    sky(f, c, o) { C = c; k.blend(null); if (f.t - at > .12 || still.w !== f.W || still.h !== f.H) { at = f.t; k.into(still); k.use(SK, { s0: C.s0, s1: C.s1, s2: C.s2, moonc: C.moonc, crat: C.crat, halo: C.halo, uStar: C.star[0], uMoon: o.moon }); k.fill(); } k.into(null); k.use(KE, { uP: still.t }); k.fill(); k.blend('over'); },
    draw(tex, n, o = {}) { k.use(PI, { uP: tex, uCut: o.cut || ONE, mul: o.mul || C.mul, sea: o.sea || C.s2, uMix: o.mix || 0, uFade: o.fade ?? 1, uFlat: o.flat || 0 }); mesh.set(buf.subarray(0, n * 4), n); mesh.draw(g.TRIANGLE_STRIP); },
    // a picture turned about a point of its own (px, py from its top left)
    quad(tex, x, y, w, h, o = {}) { const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a), px = o.px ?? .5, py = o.py ?? .5, fx = o.flip ? -1 : 1, sk = o.skew || 0; let i = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const Y = (py - v) * h, X = (u - px) * w * fx + sk * Y; buf[i++] = x + c * X - s * Y; buf[i++] = y + s * X + c * Y; buf[i++] = u; buf[i++] = v; } S.draw(tex, 4, o); },
    // a long picture bent along a line: line(s) gives a point and its upward normal
    ribbon(tex, line, o = {}) { let i = 0; const n = o.n || N; for (let j = 0; j < n; j++) { const s = j / (n - 1), [x, y, nx, ny, up, dn] = line(s), u = (o.u0 || 0) + s * (o.u ?? 1); buf[i++] = x + nx * up; buf[i++] = y + ny * up; buf[i++] = u; buf[i++] = 0; buf[i++] = x - nx * dn; buf[i++] = y - ny * dn; buf[i++] = u; buf[i++] = 1; } S.draw(tex, n * 2, o); },
    // one row of the sea: it rolls, and it goes by
    sea(tex, f, A, y, h, wide, drift, amp, ph, o = {}) { const t = f.t; S.ribbon(tex, s => { const x = -.05 + s * (A + .1); return [x, y + swell(x, t, amp, ph), 0, 1, h * .30, h * .70]; }, { ...o, u0: (t * drift + ph) % 1 - .05 / wide, u: (A + .1) / wide }); },
    colours(c) { C = c; },
    figures(f, v) { k.use(DI, { uXs: k.xs, face: C.face, low: C.low, shadow: C.shadow, foam: C.foam, uFat: 0, uOnly: [1, 1, 1, 1], ...v }); k.fillIn(0, f.box[1] - f.box[2], f.W, f.box[2] * 2); },
    end() { k.veil(SH, { cW: C.s0 }); k.blend(null); },
  }; return S;
}
const swell = (x, t, amp, ph) => amp * (Math.sin(x * 3.1 - t * .55 + ph) * .6 + Math.sin(x * 5.3 - t * .38 + ph * 2.3) * .3 + Math.sin(x * 1.3 + t * .21 + ph) * .4);
const repeatX = (g, t) => { g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); };
const nowIn = () => { const d = new Date(); return 60 - d.getSeconds() - d.getMilliseconds() / 1000; }, hhmm = n => { const d = new Date(Date.now() + n); return String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0'); };
const rnd = (a, b) => a + (b - a) * Math.random();
// little things: a drop, a puff, a ring, a spark of light (white; the page colours them)
function bits() {
  const [c, x] = sheet(512, 512); seed(5); const cell = (i, f) => { x.save(); x.translate((i & 1) * 256 + 128, (i >> 1) * 256 + 128); f(); x.restore(); };
  cell(0, () => { const L = curve([[0, -96], [46, -10], [54, 40], [0, 88], [-54, 40], [-46, -10]], true, 10); blob(x, L, '#fff'); });
  cell(1, () => { for (const [a, b, r] of [[-34, 14, 54], [30, 22, 50], [4, -26, 60], [-4, 34, 50]]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } });
  cell(2, () => { x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.ellipse(0, 0, 108, 34, 0, 0, TAU); x.stroke(); });
  cell(3, () => { const G = x.createRadialGradient(0, 0, 4, 0, 0, 122); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(.35, 'rgba(255,255,255,.34)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(-128, -128, 256, 256); });
  return c;
}
const BIT = i => [(i & 1) * .5 + .004, (i >> 1) * .5 + .004, .492, .492];

/* ================= Urushi: the gold screen =================
   A folding screen in gold leaf, by lamplight, in the manner of Korin: a sea of ribbed waves, an old silver moon, a bank of
   black lacquer with autumn grass on it, and one hare who lives there. The hare is not a set of pictures. It is a skeleton,
   posed afresh every frame: its feet are put down on the bank and stay where they are put, and the legs follow from that.
   Shortly before the minute it pricks its ears, bounds over to the figure that is due, stands up on its hind legs and
   touches it. The figures are lacquer that never quite dried: the touch runs up through the stroke and it flows into the next.
   Everything the hare does is a function of the clock, so it can be met at any second of the minute, half way through. */
Myth.themes.urushi = (() => {
  const SHELL = '#f1e7d3', VERM = '#c2412a', SUMI = '#1d1411', GOLD = '#d9a441', LAPIS = ['#1f4f86', '#1a3f70', '#2f7a72', '#24588c'];
  /* ---------- paint and relief ---------- */
  function trio(w, h) {
    const [col, c] = sheet(w, h), [hgt, g] = sheet(w, h), [met, m] = sheet(w, h); g.fillStyle = m.fillStyle = '#000'; g.fillRect(0, 0, w, h); m.fillRect(0, 0, w, h);
    const grey = v => { const q = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${q},${q},${q})`; }, path = P => { if (P instanceof Path2D) return P; const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
    const X = [c, g, m];
    return { col, hgt, met, c, g, m, all: f => X.forEach(f),
      // a form that swells from its edge: dome is how far in the swelling reaches
      form(P, color, dome, o = {}) { const p = path(P); c.fillStyle = color; c.fill(p); m.fillStyle = grey(o.metal || 0); m.fill(p); const [t, x] = sheet(w, h), T = g.getTransform(); g.save(); g.clip(p); g.fillStyle = grey(o.lift ?? .06); g.fill(p); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; for (const [k, a] of [[1, .42], [.5, .22], [.22, .16]]) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.filter = `blur(${dome * k}px)`; x.setTransform(T); x.fillStyle = grey(1); x.fill(p); x.filter = 'none'; g.globalAlpha = a * (o.amp ?? 1); g.drawImage(t, 0, 0); } g.restore(); return p; },
      // one body: its outline rounds over, and soft masses inside it run into each other. M is [x, y, rx, ry, tilt, height]
      model(P, color, round, M, o = {}) { const p = path(P); c.fillStyle = color; c.fill(p); m.fillStyle = '#000'; m.fill(p); const [t, x] = sheet(w, h), T = g.getTransform(), z = T.a; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const [s, y] = sheet(w, h); for (const [k, a] of [[1, .34], [.45, .20], [.18, .10]]) { y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, w, h); y.filter = `blur(${round * k}px)`; y.setTransform(T); y.fillStyle = '#fff'; y.fill(p); y.filter = 'none'; x.globalAlpha = a; x.drawImage(s, 0, 0); } x.globalAlpha = 1; x.setTransform(T);
        for (const [a, b, rx, ry, tl, v] of M) { x.save(); x.translate(a, b); x.rotate(tl); x.scale(rx, ry); const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 8; i++) { const u = i / 8; q.addColorStop(u, grey(v * (.5 + .5 * Math.cos(Math.PI * u)))); } x.fillStyle = q; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); }
        g.save(); g.clip(p); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); g.restore(); c.save(); c.clip(p); for (const [a, b, rx, ry, tl, col, al] of o.wash || []) { c.save(); c.translate(a, b); c.rotate(tl); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, 'rgba(150,104,70,0)'); c.globalAlpha = al; c.fillStyle = q; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); } c.restore(); return p; },
      hair(P, wd, col, al = .8) { const L = curve(P, false, 14); c.save(); c.globalAlpha = al; c.fillStyle = col; c.beginPath(); const A = [], B = []; L.forEach(([x, y], i) => { const [a, b] = L[Math.max(0, i - 1)], [d, f] = L[Math.min(L.length - 1, i + 1)], n = Math.hypot(d - a, f - b) || 1, t = i / (L.length - 1), k = wd * .5 * Math.pow(Math.sin(Math.PI * Math.min(1, .10 + t * .90)), .8); A.push([x - (f - b) / n * k, y + (d - a) / n * k]); B.unshift([x + (f - b) / n * k, y - (d - a) / n * k]); }); [...A, ...B].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.restore(); },
      // a raised line that swells and thins: L is [x, y, width]
      rib(L, color, o = {}) { const run = (x, k, s) => { x.strokeStyle = s; x.lineCap = 'round'; for (let i = 1; i < L.length; i++) { const w_ = L[i][2] * k; if (w_ < .5) continue; x.lineWidth = w_; x.beginPath(); x.moveTo(L[i - 1][0], L[i - 1][1]); x.lineTo(L[i][0], L[i][1]); x.stroke(); } }; run(c, 1, color); run(m, 1, grey(o.metal ?? 1)); const b = o.base ?? .30; [[1, 0], [.78, .10], [.52, .19], [.26, .25]].forEach(([k, d]) => run(g, k, grey(b + d * (o.amp ?? 1)))); },
      // a groove, or a fine line of ink with no height
      cut(d, w_, color = SUMI, deep = 0) { const p = d instanceof Path2D ? d : new Path2D(d); c.strokeStyle = color; c.lineWidth = w_; c.lineCap = c.lineJoin = 'round'; c.stroke(p); if (deep) { g.save(); g.globalAlpha = deep; g.strokeStyle = '#000'; g.lineWidth = w_ * 1.6; g.lineCap = 'round'; g.stroke(p); g.restore(); } },
      relief(k = 9) { const [o, x] = sheet(w, h), [s, sx] = sheet(w, h); sx.filter = 'blur(1.6px)'; sx.drawImage(hgt, 0, 0); const H = sx.getImageData(0, 0, w, h).data, M = m.getImageData(0, 0, w, h).data, I = x.createImageData(w, h), D = I.data, F = new Float32Array(w * h); for (let i = 0; i < w * h; i++) F[i] = H[i * 4] / 255;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, a = (F[j * w + Math.min(w - 1, i + 2)] - F[j * w + Math.max(0, i - 2)]) * k, b = (F[Math.min(h - 1, j + 2) * w + i] - F[Math.max(0, j - 2) * w + i]) * k, l = Math.hypot(a, b, 1); D[n * 4] = 127.5 - 127.5 * a / l; D[n * 4 + 1] = 127.5 + 127.5 * b / l; D[n * 4 + 2] = M[n * 4]; D[n * 4 + 3] = 255; } x.putImageData(I, 0, 0); return o; } };
  }
  function drops_() {   // spray: a bead, and two little claws like the great wave's
    const T = trio(384, 128), P = d => new Path2D(d); [P('M64 26 C88 26 100 48 98 72 C96 94 80 106 62 104 C42 102 30 86 32 64 C34 42 46 26 64 26Z'), P('M184 112 C164 88 164 48 190 26 C206 14 232 20 236 40 C238 56 222 64 212 54 C220 46 206 38 198 50 C188 66 190 92 184 112Z'), P('M330 112 C300 96 296 44 322 20 C336 40 348 84 330 112Z')].forEach(p => T.model(p, SHELL, 14, [])); return T;
  }
  /* ---------- the sea ---------- */
  const arcs = (cx, cy, r, sy, a0, a1, w) => Array.from({ length: 40 }, (_, j) => { const t = j / 39, a = a0 + (a1 - a0) * t, k = r * (1 + .018 * Math.sin(a * 3 + cx)); return [cx + Math.cos(a) * k, cy + Math.sin(a) * k * sy, w * (.25 + .95 * Math.pow(Math.sin(Math.PI * (.05 + .9 * t)), .7)) * (1 + .18 * Math.sin(t * 9 + cx))]; });
  function sea() {
    const W = 2048, H = 640, T = trio(W, H); seed(44); T.c.fillStyle = LAPIS[1]; T.c.fillRect(0, 330, W, H - 330); T.g.fillStyle = '#111'; T.g.fillRect(0, 330, W, H);
    [[112, 210, 7, 0], [262, 180, 8, .5], [392, 200, 7, .2], [520, 210, 7, .7]].forEach(([top, r0, n, off], row) => { for (let i = 0; i < n; i++) { const cx = (i + off) * W / n + ra(-26, 26), r = r0 * ra(.76, 1.12), cy = top + r * .92 + ra(-16, 26), m = R() < .22 ? 1 : 2 + (R() * 3 | 0), col = LAPIS[(i * 2 + row + (R() < .3 ? 1 : 0)) % 4], s0 = Math.floor(R() * 1e9) + 1;
      for (const o of [-W, 0, W]) { if (cx + o + r < -9 || cx + o - r > W + 9) continue; seed(s0); const p = new Path2D(); p.ellipse(cx + o, cy, r, r * .92, 0, 0, TAU); T.form(p, col, r * .5, { lift: .04, amp: .55 }); T.c.save(); T.c.clip(p); for (let q = 0; q < 5; q++) drag(T.c, arcs(cx + o, cy, r * ra(.3, .95), .92, Math.PI * 1.1, Math.PI * 1.9, 1).filter((_, z) => z % 8 === 0), r * .12, q & 1 ? '#3a78a6' : '#16355f', .6); T.c.restore();
        for (let q = 0; q < m; q++) T.rib(arcs(cx + o, cy, r * (.93 - q * .20), .92, Math.PI * (1.02 + .035 * q), Math.PI * (1.98 - .035 * q), [17, 10, 8, 6][q]), GOLD, { base: .34 }); } } });
    return T;
  }
  function breaker() {   // the great wave, after Korin: strands from the foot over the back to the lip, and the lip breaking into claws
    const Z = 2, T = trio(1280, 1024), A_ = [[700, 530], [640, 370], [574, 214], [474, 100], [352, 50], [232, 78], [150, 176]], B = [[10, 512], [176, 474], [312, 398], [378, 290], [362, 214], [312, 186], [250, 214]], z = L => L.map(([a, b, w]) => [a * Z, b * Z, w * Z]); seed(8);
    const strand = k => curve(A_.map((a, i) => { const e = Math.pow(k, 1 + .25 * Math.sin(i * 1.7)); return [a[0] + (B[i][0] - a[0]) * e, a[1] + (B[i][1] - a[1]) * e]; }), false, 16);
    const back = T.form(z([...strand(0).map(p => [...p, 0]), ...strand(1).reverse().map(p => [...p, 0])]), LAPIS[0], 150, { lift: .05, amp: .7 }); T.c.save(); T.c.clip(back); for (let i = 0; i < 12; i++) drag(T.c, z(strand((i + .5) / 12).map(p => [...p, 0])).filter((_, q) => q % 12 === 0), 44, [LAPIS[1], '#2c6aa0', LAPIS[2], '#15325c'][i % 4], .5); T.c.restore();
    const pull = (k, w, s0, s1) => { const o = strand(k), L = []; for (let i = Math.max(0, s0 * o.length | 0); i < o.length * s1; i++) { const t = (i / o.length - s0) / (s1 - s0); L.push([o[i][0], o[i][1], Math.max(.8, w * (.18 + Math.pow(Math.sin(Math.PI * Math.min(1, t * .9 + .06)), .8)) * (1 + .16 * Math.sin(i * .16 + w)))]); } T.rib(z(L), GOLD, { base: .42 }); };
    [[.0, 26, 0, 1], [.13, 6, .22, .97], [.25, 14, .16, .97], [.37, 5, .10, .9], [.48, 11, .24, .97], [.58, 4, .2, .8], [.68, 8, .06, .97], [.79, 4, .30, .9], [.89, 6, .12, .95], [1, 13, .04, 1]].forEach(q => pull(...q));
    const foam = (k, at, tw, l, w, roll) => { const o = strand(k), e = Math.min(o.length - 2, at * o.length | 0), N = 60, L = [[...o[e], w * .22]]; let a = Math.atan2(o[e + 1][1] - o[e - 2][1], o[e + 1][0] - o[e - 2][0]) + tw, [m, n] = o[e]; for (let s = 1; s <= N; s++) { const t = s / N; a -= (.35 + roll * Math.pow(Math.max(0, t - .28), .85) * 1.9) / N; const st = l / N * (1.25 - .80 * t); m += Math.cos(a) * st; n += Math.sin(a) * st; L.push([m, n, w * (.22 + .78 * Math.pow(Math.min(1, t / .46), 1.3)) * (t > .62 ? 1 - .72 * (t - .62) / .38 : 1)]); } T.rib(z(L), SHELL, { metal: 0, base: .5, amp: 1.5 }); };
    for (const q of [[.80, .985, .10, 62, 9, 6.6], [1, .95, -.1, 40, 7, 6.6], [.56, .985, .30, 132, 24, 6.2], [.0, .84, .30, 96, 12, 6.4], [.22, .985, .62, 236, 42, 5.9], [.40, .985, .15, 56, 9, 6.6], [.66, .985, .05, 44, 7, 6.7], [.04, .985, .85, 172, 29, 6.1], [.12, .985, .20, 52, 8, 6.6]]) foam(...q);
    return T;
  }
  /* ---------- the figures: written with a flat brush held at a slant, so a stroke is broad one way and lean the other ---------- */
  const DIGIT = [
    [[[0.018, -0.403], [-0.072, -0.374], [-0.144, -0.290], [-0.193, -0.162], [-0.215, -0.000], [-0.207, 0.162], [-0.169, 0.290], [-0.105, 0.374], [-0.018, 0.403], [0.072, 0.374], [0.144, 0.290], [0.193, 0.162], [0.215, 0.000], [0.207, -0.162], [0.169, -0.290], [0.105, -0.374], [0.018, -0.403]]],
    [[[-.13, -.25], [-.03, -.32], [.045, -.40]], [[.045, -.40], [.045, 0], [.045, .40]]],
    [[[-.19, -.23], [-.12, -.37], [.03, -.405], [.175, -.30], [.16, -.10], [.02, .12], [-.20, .385]], [[-.20, .385], [0, .385], [.215, .385]]],
    [[[-.18, -.30], [-.05, -.40], [.12, -.36], [.165, -.21], [.09, -.07], [-.05, -.03]], [[-.05, -.03], [.12, .02], [.205, .18], [.12, .35], [-.05, .405], [-.20, .30]]],
    [[[.07, -.40], [-.07, -.14], [-.24, .15]], [[-.24, .15], [0, .15], [.24, .15]], [[.09, -.14], [.09, .12], [.09, .40]]],
    [[[.185, -.385], [0, -.385], [-.14, -.385]], [[-.14, -.385], [-.155, -.22], [-.175, -.055]], [[-.175, -.055], [-.02, -.115], [.14, -.06], [.205, .13], [.13, .33], [-.04, .405], [-.20, .31]]],
    [[[.14, -.39], [-.04, -.27], [-.18, -.02], [-.205, .18], [-.12, .36], [.03, .405], [.17, .31], [.20, .14], [.11, .01], [-.03, -.01], [-.17, .10]]],
    [[[-.205, -.385], [0, -.385], [.205, -.385]], [[.205, -.385], [.06, -.08], [-.04, .18], [-.07, .40]]],
    [[[.02, -.405], [-.13, -.33], [-.12, -.16], [.03, -.03], [.18, .12], [.16, .33], [0, .405], [-.17, .33], [-.18, .13], [-.02, -.03], [.13, -.17], [.14, -.33], [.02, -.405]]],
    [[[-.14, .39], [.04, .27], [.18, .02], [.205, -.18], [.12, -.36], [-.03, -.405], [-.17, -.31], [-.20, -.14], [-.11, -.01], [.03, .01], [.17, -.10]]]];
  const write = (x, P, cx, cy, h) => { for (const L of P) { const shut = L[0][0] === L[L.length - 1][0] && L[0][1] === L[L.length - 1][1], C = shut ? curve(L.slice(0, -1), true, 26) : curve(L, false, 26); if (shut) C.push(C[0]); x.fillStyle = '#fff'; for (let i = 0; i < C.length; i++) { const [a, b] = C[i], [c, d] = C[Math.min(C.length - 1, i + 1)], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) * h / 1.2)); for (let j = 0; j < n; j++) { x.beginPath(); x.ellipse(cx + (a + (c - a) * j / n) * h, cy + (b + (d - b) * j / n) * h, h * .092, h * .060, -.42, 0, TAU); x.fill(); } } } };

  /* ---------- the hare: a skeleton ----------
     Lengths are in hares: 1 is from the ground to the top of its skull when it sits. x is forward, y is up.
     A shape is { p: hips, m: how far the back is arched, c: chest, h: head, a: where the nose points, e: how the ears are laid } */
  const mixN = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => mixN(v, b[i], k)), mixS = (a, b, k) => { const o = {}; for (const n in a) o[n] = mixN(a[n], b[n], k); return o; };
  const ss = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, s5 = v => { v = Math.max(0, Math.min(1, v)); return v * v * v * (v * (v * 6 - 15) + 10); };
  const SIT = { p: [-.02, .232], m: .150, c: [.35, .42], h: [.52, .67], a: -.14, e: [1.62, 2.02] };
  const LOAF = { p: [-.02, .222], m: .135, c: [.37, .33], h: [.56, .52], a: -.22, e: [2.42, 2.72] };
  const GRAZE = { p: [-.02, .240], m: .125, c: [.37, .30], h: [.63, .225], a: -.90, e: [1.90, 2.30] };
  const GAZE = { p: [-.02, .232], m: .10, c: [.33, .48], h: [.45, .755], a: .24, e: [1.95, 2.30] };
  const REAR = { p: [.09, .37], m: .035, c: [.19, .74], h: [.21, .97], a: .40, e: [2.30, 2.68] };
  // one bound, from fore feet down to fore feet down
  const RUN = [
    [0, { p: [-.34, .60], m: -.01, c: [.30, .46], h: [.66, .62], a: -.12, e: [2.75, 2.88] }],
    [.14, { p: [-.26, .62], m: .04, c: [.25, .385], h: [.62, .57], a: -.10, e: [2.65, 2.8] }],
    [.28, { p: [-.12, .47], m: .13, c: [.25, .44], h: [.60, .66], a: -.16, e: [2.35, 2.52] }],
    [.42, { p: [-.12, .35], m: .11, c: [.27, .53], h: [.60, .78], a: -.10, e: [2.30, 2.48] }],
    [.58, { p: [-.24, .45], m: .01, c: [.32, .69], h: [.69, .88], a: .02, e: [2.62, 2.78] }],
    [.78, { p: [-.33, .64], m: -.02, c: [.33, .67], h: [.70, .82], a: -.04, e: [2.85, 2.98] }]];
  function gallop(u) {
    const n = RUN.length, w = Math.floor(u); u -= w; let i = 0; while (i < n - 1 && u >= RUN[i + 1][0]) i++;
    const K = j => { const q = RUN[(j + n) % n]; return [q[1], q[0] + Math.floor(j / n)]; }, a = K(i - 1), b = K(i), c = K(i + 1), d = K(i + 2), h = c[1] - b[1], t = (u - b[1]) / h, t2 = t * t, t3 = t2 * t;
    const f = (q0, q1, q2, q3) => typeof q1 === 'number' ? (2 * t3 - 3 * t2 + 1) * q1 + (t3 - 2 * t2 + t) * (q2 - q0) / (c[1] - a[1]) * h + (-2 * t3 + 3 * t2) * q2 + (t3 - t2) * (q3 - q1) / (d[1] - b[1]) * h : q1.map((_, z) => f(q0[z], q1[z], q2[z], q3[z]));
    const o = {}; for (const k in b[0]) o[k] = f(a[0][k], b[0][k], c[0][k], d[0][k]); return o;
  }
  /* a run is a number of bounds from one seat to another. It starts and ends on the hind feet (PH of the way through a bound).
     Every foot has a list of places where it stands: [from, until, where], in bounds; in between it swings. */
  const PH = .38, FORE = .58, HIND = .43;
  function journey(x0, x1, n, off) {
    const X = u => { const k = Math.max(0, Math.min(1, (u - PH) / n)); return x0 + (x1 - x0) * k; }, S = (x1 - x0) / n, feet = [];
    for (let f = 0; f < 4; f++) { const hind = f > 1, far = f & 1, lag = hind ? far * .025 : far * -.055, L = [[-99, hind ? .60 + lag : .43 + lag, x0 + (hind ? HIND : FORE)]];
      for (let k = 1; k <= n; k++) { const end = k === n, a = hind ? k + .28 + lag : k + lag; L.push(hind ? [a, end ? 99 : k + .60 + lag, end ? x1 + HIND : X(a) + .16 * S + .02] : [a, end ? 99 : k + .24 + lag, end ? x1 + FORE - .02 : X(a) + .72 + far * -.10]); }
      feet.push(L); }
    return { X, n, feet, S };
  }
  function stepAt(L, u, hind) { let i = 0; while (i < L.length - 1 && u >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1]; if (!b || u <= a[1]) return [a[2], 0, 0]; const k = (u - a[1]) / (b[0] - a[1]), q = s5(k); return [a[2] + (b[2] - a[2]) * (.35 * q + .65 * ss(0, 1, k)), Math.pow(Math.sin(Math.PI * Math.pow(k, hind ? .8 : .9)), 1.3) * (hind ? .30 : .27), Math.sin(Math.PI * k)]; }
  // two bones and where they bend: side is which way the joint goes
  function bend(a, b, l1, l2, side) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-4; const m = (l1 + l2) * .995; if (d > m) { b = [a[0] + dx / d * m, a[1] + dy / d * m]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = m; } d = Math.max(d, Math.abs(l1 - l2) + .01); const c = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); return [[a[0] + dx / d * c - dy / d * h * side, a[1] + dy / d * c + dx / d * h * side], b]; }
  /* the skeleton with flesh on it: a list of tapered pieces, [x, y, r, x, y, r], from the far side to the near.
     o.feet is where the four feet are ([x, lift, swing] for near fore, far fore, near hind, far hind), o.ground how high the bank is at x */
  function flesh(q, o) {
    const out = [], put = (a, ra, b, rb) => out.push([a[0], a[1], ra, b[0], b[1], rb]), G = o.ground, P = q.p, C = q.c, br = o.breath || 0;
    const dx = C[0] - P[0], dy = C[1] - P[1], dl = Math.hypot(dx, dy) || 1, M = [(P[0] + C[0]) / 2 - dy / dl * q.m, (P[1] + C[1]) / 2 + dx / dl * q.m];
    const H = q.h, ca = Math.cos(q.a), sa = Math.sin(q.a), hd = (x, y) => [H[0] + ca * x - sa * y, H[1] + sa * x + ca * y];
    const hind = (f, far) => { const [x, up, sw] = o.feet[f], hip = [P[0] + .05 + far * .05, P[1] + .015], g = G(x), stand = 1 - Math.min(1, sw * 1.4), toe = [x, g + .030 + up], back = Math.max(0, Math.min(1, (P[0] + .16 - x) / .5)), an = Math.PI + (-.10 - 1.05 * back) * stand + (sw ? (-.95 * sw) : 0) + (o.tip || 0), hk = [toe[0] + Math.cos(an) * .33, toe[1] - Math.sin(an) * .33 + .004]; const st = o.stand || 0, fold = .70 + .30 * ss(.26, .46, Math.hypot(hk[0] - hip[0], hk[1] - hip[1])), [kn, h2] = bend(hip, hk, (.335 - .06 * st) * fold, (.315 - .02 * st) * fold, 1);   /* folded, the thigh comes toward us and looks shorter: the knee stays behind the toes */ return [hip, kn, h2, [h2[0] + toe[0] - hk[0], h2[1] + toe[1] - hk[1]]]; };
    const fore = (f, far) => { const sh = [C[0] + .045 + far * .035, C[1] - .055], [x, up] = o.feet[f], w = o.paw?.[f], t = w || [x - .015, G(x) + .032 + up]; const [el, w2] = bend(sh, t, .245 + .05 * (o.stretch || 0), .255 + .04 * (o.stretch || 0), -1); return [sh, el, w2]; };
    const ear = (an, far) => { const b = hd(-.045 + far * .045, .085), l = .26, w = o.earBend?.[far] || 0, a1 = an + q.a * .7, a2 = a1 + .24 + w * 1.1, m = [b[0] + Math.cos(a1) * l, b[1] + Math.sin(a1) * l]; return [b, m, [m[0] + Math.cos(a2) * .27, m[1] + Math.sin(a2) * .27]]; };
    const lobe = (an, far, k) => { const [b0, m, e] = ear(an, far), at = u => [(1 - u) * (1 - u) * b0[0] + 2 * u * (1 - u) * m[0] + u * u * e[0], (1 - u) * (1 - u) * b0[1] + 2 * u * (1 - u) * m[1] + u * u * e[1]], P = [0, .36, .68, 1].map(at); put(P[0], .034 * k, P[1], .060 * k); put(P[1], .060 * k, P[2], .053 * k); put(P[2], .053 * k, P[3], .010); }; lobe(q.e[1], 1, .92);
    const palm = (b, c, f) => { const k = o.paw?.[f] ? Math.min(1, Math.max(0, (c[1] - .10) / .25)) : 0, l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; return [c[0] + .058 * (1 - k) + (c[0] - b[0]) / l * .05 * k, c[1] - .004 + (c[1] - b[1]) / l * .05 * k]; };
    let a, b, c, d;
    [a, b, c, d] = hind(3, 1); put(a, .150, b, .085); put(b, .074, c, .036); put(c, .034, d, .040);
    [a, b, c] = fore(1, 1); put(a, .085, b, .056); put(b, .052, c, .036); put(c, .036, palm(b, c, 1), .032);
    const st = o.stand || 0; put(P, .238 + .022 * st, M, .222 - .018 * st + br * .008); put(M, .222 - .018 * st + br * .012, C, .188 - .022 * st + br * .010); put(C, .182 - .034 * st, [H[0] - ca * .045, H[1] - sa * .045 - .03], .118 - .016 * st); put(hd(-.02, .012), .138, hd(.128, -.030), .074); put(hd(.012, -.050), .104, hd(.112, -.055), .062); { const t = [P[0] - .240, P[1] + .050 + (o.tail || 0)]; put(t, .066, [t[0] - .040, t[1] + .052], .060); }
    [a, b, c] = fore(0, 0); put(a, .112, b, .070); put(b, .058, c, .032); put(c, .034, palm(b, c, 0), .041);
    [a, b, c, d] = hind(2, 0); put(a, .196 + .012 * st, b, .102 + .022 * st); put(b, .080 + .016 * st, c, .036 + .006 * st); put(c, .034, d, .041);
    lobe(q.e[0], 0, 1);
    return { cones: out, eye: hd(.048, .036), nose: hd(.195, -.020), dir: [ca, sa], head: hd };
  }
  /* ---------- the lamp ---------- */
  const LAMP = `
uniform vec3 uLamp,tint;
vec3 lit(vec3 c,vec3 N,float metal,vec2 p){vec3 L=normalize(vec3(uLamp.xy-p,uLamp.z)),H=normalize(L+vec3(0.,0.,1.));float d=max(dot(N,L),0.),s=max(dot(N,H),0.);
  vec3 a=c*(.66+.60*d)+vec3(.05,.045,.035)*pow(s,14.),b=c*(.26+.66*d)+vec3(1.,.76,.42)*(.46*pow(s,26.)+.17*pow(s,5.));return mix(a,b,metal)*tint;}`;
  // the leaf: squares laid by hand, one over the edge of the next, rubbed through here and there to the red clay
  const LEAFS = LAMP + `
out vec4 o;uniform vec4 uMoon;
void main(){vec2 p=gl_FragCoord.xy/uRes.y,q=p*rot(.012);float s=.168;q.y+=.004*sin(q.x*9.);vec2 g=q/s+vec2(.31,.17);g.x+=.5*step(1.,mod(g.y,2.))*0.;vec2 id=floor(g),f=fract(g),h=hash2(id+5.);
  float tone=.885+.18*h.x+.030*(noise(p*vec2(3.,5.))-.5)+.05*(noise(p*vec2(60.,210.))-.5)+.05*(noise(p*vec2(190.,44.)+9.)-.5);
  vec2 e=f*s+.0035*(vec2(noise(p*38.),noise(p*38.+7.))-.5);float seam=max(smoothstep(.0085,.0070,e.x),smoothstep(.0085,.0070,e.y)),edge=max(smoothstep(.0014,.0004,abs(e.x-.0078)),smoothstep(.0014,.0004,abs(e.y-.0078)));
  vec3 c=vec3(.86,.655,.29)*tone;c*=1.+.085*seam;c=mix(c,vec3(.52,.33,.12),.34*edge*smoothstep(.25,.6,noise(p*vec2(17.,23.))));
  /* creases, where the leaf was let fall: fine, few, no two squares alike */
  {vec2 r_=(f-.5)*rot(h.y*6.28);float k_=2.+floor(h.x*3.),y_=r_.y*k_+.10*noise(vec2(r_.x*7.,h.x*40.)),n_=floor(y_),cr=abs(fract(y_)-.5)/k_,on=smoothstep(.45,.70,noise(vec2(r_.x*4.+n_*5.,h.y*50.+n_)))*step(.35,h.y);c*=1.-.10*smoothstep(.0075,.001,cr)*on;c*=1.+.05*smoothstep(.02,.0,abs(cr-.016))*on;}
  float near_=smoothstep(.040,.0,min(min(e.x,s-e.x),min(e.y,s-e.y))),tn=noise(p*vec2(3.1,4.3)+31.)*.50+noise(p*vec2(34.,41.))*.20+noise(p*vec2(120.,96.))*.12+.20*near_,far_=smoothstep(.0,.16,length(max(abs(p-vec2(uRes.x/uRes.y*.5,.64))-vec2(.66,.24),0.))),rub=smoothstep(.700,.712,tn)*far_;c=mix(c,vec3(.62,.37,.16)*(.88+.24*noise(p*vec2(80.,300.))),rub*.60);
  /* an old silver moon, gone dark at the rim as silver does */
  if(uMoon.z>0.){vec2 m=(p-uMoon.xy)/uMoon.z;float r=length(m);vec3 S=mix(vec3(1.10,1.16,1.20),vec3(.44,.42,.43),smoothstep(.62,1.12,r+.55*(noise(m*2.6+3.)-.5)+.18*(noise(m*9.)-.5)))*(.93+.12*noise(m*vec2(30.,9.)));S=vec3(1.02,1.05,1.07)*(.93+.12*h.y)*(1.-.16*edge)*(1.+.05*seam);{float ta=noise(m*2.7+3.)*.62+noise(m*8.+1.)*.26+noise(m*31.)*.12+.20*dot(m,vec2(-.62,-.62))+.26*r*r;S=mix(S,vec3(.60,.57,.56),smoothstep(.70,.715,ta));S=mix(S,vec3(.36,.32,.32),smoothstep(.83,.84,ta));for(int i=0;i<4;i++){float fi=float(i);vec2 z=(m-.9*(hash2(vec2(fi,3.))-.5))*rot(.5+fi*1.9);S*=1.-.22*smoothstep(.010,.004,abs(z.y+.12*z.x*z.x))*step(abs(z.x),.16+.12*h1(fi));}}c=mix(c,vec3(.30,.18,.08),.55*smoothstep(1.022,1.0,r));c=mix(c,S,smoothstep(1.,.994,r));}
  o=vec4(c,1.);}`;
  const GROUND = LAMP + `
out vec4 o;uniform sampler2D uP;
void main(){vec2 px=gl_FragCoord.xy,p=px/uRes.y;vec3 c=texture(uP,px/uRes).rgb;vec2 w=vec2(noise(p*vec2(8.,6.))-.5,noise(p*vec2(7.,9.)+4.)-.5)*.022+vec2(noise(p*vec2(46.,38.))-.5,noise(p*vec2(41.,52.)+9.)-.5)*.10;vec2 id=floor((p*rot(.012))/.168+vec2(.31,.17));w+=(hash2(id+11.)-.5)*.09;
  float d=length((p-uLamp.xy)*vec2(.62,.9));c=lit(c,normalize(vec3(w,1.)),.72,p)*(.98-.20*smoothstep(.25,1.45,d));float mx=max(c.r,max(c.g,c.b));c=mix(c,vec3(1.,.93,.74),smoothstep(.80,1.6,mx)*.40);c=min(c,vec3(.98,.90,.70));o=vec4(c+dither(px),1.);}`;
  const RAISEDV = `#version 300 es
precision highp float;in vec2 a;in vec2 b;in vec2 r;out vec2 v,q,t;uniform vec2 uRes;void main(){v=b;q=a;t=r;gl_Position=vec4(a*uRes.y/uRes*2.-1.,0.,1.);}`;
  const RAISED = LAMP + `
in vec2 v,q,t;out vec4 o;uniform sampler2D uP,uN;uniform vec4 uCut;uniform float uFlat,uFade,uFar;uniform vec3 far;
void main(){vec2 uv=uCut.xy+v*uCut.zw;vec4 c=texture(uP,uv);if(c.a<.01)discard;if(uFlat>0.){float a=c.a*uFlat;o=vec4(vec3(.10,.045,.02)*a,a);return;}vec4 n=texture(uN,uv);vec2 m=n.xy*2.-1.;m=vec2(m.x*t.x-m.y*t.y,m.x*t.y+m.y*t.x);float z=sqrt(max(.04,1.-dot(m,m)));vec3 k=c.rgb/c.a;
  k*=.95+.10*noise(uv*vec2(620.,410.));k=lit(k,normalize(vec3(m,z)),n.b,q);k=mix(k,far*tint,uFar);k*=1.-.60*uPk*smoothstep(.17,.07,q.y);float a=c.a*uFade;o=vec4(k*a,a);}`;
  /* black lacquer: a flat, still face with a narrow shoulder, the lamp running along the shoulder, and the gold of the screen in it.
     uHit is how long ago each figure was touched, and uAtX where: the new figure flows out from that point */
  const LACQUER = LAMP + `
out vec4 o;uniform vec4 uXs,uHit,uPull,uRun;uniform vec3 uDip;                                                           /* uPull: where the paw is, how thick the thread to it, how long it has held */
float pick(vec4 v,float x){return x<0.?(x<-uBox.w?v.x:v.y):(x<uBox.w?v.z:v.w);}
float at(sampler2D s,vec2 q){return texture(s,vec2(q.x,-q.y)/uSpan+.5).r+length(max(abs(q)-uSpan*.49,0.));}
float D(vec2 q,float x){float mid=step(abs(x),.20);if(mid>.5)return at(uB,q);float e=pick(uHit,x);if(e<0.)return at(uA,q);if(e>3.2)return at(uB,q);
  #define SOFT(s,v) (.25*(at(s,v+vec2(ro,ro))+at(s,v+vec2(-ro,ro))+at(s,v+vec2(ro,-ro))+at(s,v-vec2(ro,ro))))
  float c=pick(uXs,x),r=length(q-vec2(c,-.52)),w=e-r*.62,m=smoothstep(0.,.62,w),go=smoothstep(0.,.10,w)*exp(-max(w,0.)*2.6);          /* the touch climbs; behind it the stroke swells, runs, and settles */
  vec2 k=vec2(sin(q.y*11.-e*7.),.6*cos(q.x*9.+e*5.))*.020*go;
  float ro=.040*sin(m*3.14159);float a_=SOFT(uA,q+k)+.13*m*m,b_=SOFT(uB,q+k)+.13*(1.-m)*(1.-m),j=max(.17*sin(m*3.14159),1e-4),h=clamp(.5+.5*(b_-a_)/j,0.,1.);     /* one drains away while the other fills, and where they meet they are one pool */
  return mix(mix(b_,a_,h)-j*h*(1.-h),b_,smoothstep(.8,1.,m))-.010*go*sin(w*13.);}
/* where the paw holds it the lacquer swells to meet it, and when the paw goes it draws a thread after it, thinner and thinner, until that lets go */
float DD(vec2 q){float d=D(q,q.x);
  if(uDip.z>.002){float r=uDip.z*smoothstep(.07,-.01,D(uDip.xy,uDip.x));if(r>.002){float t=length(q-uDip.xy)-r,j=.10,h=clamp(.5+.5*(t-d)/j,0.,1.);d=mix(t,d,h)-j*h*(1.-h)*smoothstep(0.,.05,r);}}
  if(uRun.w>.5){float x=clamp(q.x,uRun.x,uRun.y),t=length(q-vec2(x,-.445-.008*sin(q.x*7.)))-uRun.z*(.72+.28*sin(q.x*9.+2.))-.022*exp(-pow((q.x-uRun.y)/.07,2.)),j=.09,h=clamp(.5+.5*(t-d)/j,0.,1.);d=mix(t,d,h)-j*h*(1.-h);}      /* the run from one figure to the next, with a bead at the head of it */
  if(uPull.z<=0.)return d;vec2 a=vec2(uPull.x,-.47),b=uPull.xy,e=b-a,v=q-a;float h=clamp(dot(v,e)/max(dot(e,e),1e-4),0.,1.),w=uPull.z*(1.-uPull.w*.75*sin(3.14159*clamp(h*1.1,0.,1.)))*mix(1.,.8,h),t=length(v-e*h)-w,j=.07;h=clamp(.5+.5*(t-d)/j,0.,1.);return mix(t,d,h)-j*h*(1.-h);}
void main(){vec2 q=(gl_FragCoord.xy-uBox.xy)/uBox.z,p=gl_FragCoord.xy/uRes.y;if(abs(q.x)>uSpan.x*.5||abs(q.y)>1.)discard;float aa=.75/uBox.z,d=DD(q);if(d>.08){o=vec4(0.);return;}d/=clamp(length(vec2(dFdx(d),dFdy(d)))*uBox.z,.12,1.);
  vec2 sh=normalize(uLamp.xy-uBox.xy/uRes.y+vec2(0.,.5));float s=DD(q+sh*.020);s/=clamp(length(vec2(dFdx(s),dFdy(s)))*uBox.z,.25,1.);float S=smoothstep(.016,-.012,s)*.46;vec4 r=vec4(vec3(.20,.09,.02)*S,S);
  float a=smoothstep(aa,-aa,d);if(a>0.){float e=.009;vec2 g=vec2(DD(q+vec2(e,0.))-DD(q-vec2(e,0.)),DD(q+vec2(0.,e))-DD(q-vec2(0.,e)))/(2.*e);
    float k=clamp(1.+d/.020,0.,1.);vec3 N=normalize(vec3(g*k*k*1.5+.022*(vec2(noise(q*3.),noise(q*3.+8.))-.5),1.-.5*k));
    vec3 L=normalize(vec3(uLamp.xy-p,uLamp.z)),H=normalize(L+vec3(0.,0.,1.));float up=dot(normalize(g+1e-5),normalize(uLamp.xy-p));
    vec3 c=vec3(.052,.022,.018)+vec3(.050,.020,.014)*smoothstep(-.5,.5,q.y);                                       /* roiro: black with the red still in it */
    c+=vec3(.60,.38,.15)*k*k*smoothstep(-.2,-1.,up)*.55;                                                       /* the leaf, seen in the lower shoulder */
    c+=vec3(1.,.88,.66)*smoothstep(.35,1.,up)*smoothstep(.0045,.0015,abs(d+.0105))*(.35+.65*noise(q*vec2(9.,7.)))*.85;
    c+=vec3(.42,.27,.15)*pow(max(dot(N,H),0.),22.)*.22;
    r=vec4(c*mix(vec3(1.),tint,.5)*a,a)+r*(1.-a);}
  o=r*uK;}`;
  /* the hare, painted: shell white laid on thick, a warm wash where it turns away from the lamp, and a brush line that swells
     and gives out. Every piece carries its own paint, so nothing slides over it when it moves */
  const HARE = LAMP + `
out vec4 o;uniform vec4 uH[48];uniform vec4 uAt;uniform vec2 uEye,uNose,uDir;uniform float uLid,uInk,uMir;                    /* uAt: where it stands, how big a hare is, how lifted */
vec2 fr;
/* the pieces i0..i1 as one skin: distance, and which way it faces */
float skin(vec2 q,int i0,int i1,float soft,out vec2 N){float w=0.,best=9.,d=0.;N=vec2(0.);vec2 F_=vec2(0.);for(int i=i0;i<i1;i++){vec4 A=uH[i*2],B=uH[i*2+1];vec2 e=B.xy-A.xy,v=q-A.xy;float h=clamp(dot(v,e)/max(dot(e,e),1e-5),0.,1.),r=mix(A.z,B.z,h);vec2 n=v-e*h;float l=length(n),k=l-r,g=exp(-k*soft);w+=g;N+=n/r*g;vec2 t=normalize(e+1e-5);F_+=g*vec2(dot(v,t),dot(n,vec2(-t.y,t.x)));}
  N/=w;fr=F_/w+float(i0);return -log(w)/soft;}
vec3 paint(vec2 q,float d,vec2 n,vec3 base,float px,float far,float inner){
  float l=min(length(n),1.);vec3 N=vec3(n,sqrt(max(.05,1.-l*l)));vec3 L=normalize(vec3(-.42,.80,.52));float t=dot(normalize(N),L);
  float hair=noise(fr*vec2(9.,95.))*.6+noise(fr*vec2(21.,210.)+4.)*.4,wash=smoothstep(.52,-.28,t+.16*(hair-.5));
  vec3 c=mix(base,base*vec3(.755,.65,.53),wash*.75);c=mix(c,vec3(1.,.985,.94),smoothstep(.70,.98,t+.18*(hair-.5))*.55*(1.-far));c*=.978+.045*hair;
  c=mix(c,base*vec3(.66,.52,.38),.30*smoothstep(.74,.82,noise(fr*vec2(7.,60.)+31.))*smoothstep(.25,.75,l));                                /* a few longer hairs */
  float turn=.5+.5*dot(normalize(n+1e-5),normalize(vec2(.55,-.83))),wd=(.0030+.0165*turn*turn*turn)*(.45+1.1*noise(q*6.+3.)),ln=smoothstep(-wd-px,-wd+px*.6,d);
  return mix(c,vec3(.17,.095,.06),ln*inner*(.62+.38*turn));}
float tipOf(vec2 q,int i){vec2 a=uH[i*2].xy,m=uH[i*2+4].xy,e=uH[i*2+5].xy;vec2 v=e-m;return smoothstep(.10,.42,dot(q-m,v)/dot(v,v)+.10*(noise(fr*vec2(20.,120.))-.5));}
void lay(inout vec4 r,vec3 c,float a){r=vec4(c*a,a)+r*(1.-a);}
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float deep=uAt.y+.004-p.y;if(uMir>.5){if(deep<0.)discard;p.x+=.0016*sin(p.y*420.);p.y+=2.7*deep;}vec2 q=(p-uAt.xy)/uAt.z;float px=1./(uRes.y*uAt.z);vec2 n;vec4 r=vec4(0.);vec3 W=vec3(.955,.915,.835),F=vec3(.80,.735,.635);
  float d=skin(q,0,3,190.,n);if(d<px){vec3 c=paint(q,d,n,F,px,1.,1.);c=mix(c,vec3(.13,.07,.05),tipOf(q,0)*.92);lay(r,c,smoothstep(px,-px,d));}
  d=skin(q,3,6,34.,n);if(d<px)lay(r,paint(q,d,n,F,px,1.,1.),smoothstep(px,-px,d));
  d=skin(q,6,9,40.,n);if(d<px)lay(r,paint(q,d,n,F,px,1.,1.),smoothstep(px,-px,d));
  d=skin(q,9,15,22.,n);vec2 nb=n;float db=d;
  if(d<px){vec3 c=paint(q,d,n,W,px,0.,1.);vec2 e=q-uEye;e=vec2(dot(e,uDir),dot(e,vec2(-uDir.y,uDir.x)));
    c=mix(c,vec3(.62,.40,.27),.42*exp(-dot(e*vec2(9.,12.),e*vec2(9.,12.))));                                                          /* the warm ring of fur round the eye */
    float op=1.-uLid,lx=e.x/.036,al_=max(1.-lx*lx,0.),rt=sqrt(al_),up=mix(-.013*rt+.004,.030*rt-.004,op),lo=mix(-.020*rt+.003,-.024*rt,op);float ey=max(e.y-up,lo-e.y);float in_=smoothstep(px,-px,ey)*step(abs(lx),1.);
    c=mix(c,vec3(.085,.040,.028),in_);c=mix(c,vec3(.42,.20,.10),in_*smoothstep(.2,-.9,e.y/.026)*.75);c=mix(c,vec3(1.,.95,.84),smoothstep(.0062+px,.0062-px,length(e-vec2(.010,.0105)))*op);
    c=mix(c,vec3(.10,.05,.03),smoothstep(.0042+px,.0042-px,abs(e.y-up-.001))*step(abs(lx),1.02)*.8);
    vec2 m=q-uNose;m=vec2(dot(m,uDir),dot(m,vec2(-uDir.y,uDir.x)));c=mix(c,vec3(.56,.33,.26),smoothstep(.017+px,.017-px,length((m+vec2(.008,-.004))*vec2(1.,1.25))));
    float mo=abs(m.y+.034+.35*(m.x+.05)*(m.x+.05)*6.);c=mix(c,vec3(.36,.19,.13),smoothstep(.0045+px,.0045-px,mo)*smoothstep(-.056,-.040,m.x)*smoothstep(.0,-.012,m.x)*.85);
    lay(r,c,smoothstep(px,-px,d));}
  d=skin(q,15,18,40.,n);if(d<px){float root=smoothstep(.07,.21,length(q-uH[30].xy));float k=mix(.0,1.,root);vec3 c=paint(q,d,n,W,px,0.,k);c=mix(c,vec3(.10,.045,.035),uInk*smoothstep(.062,.030,length(q-uH[35].xy-vec2(.008,.012))+.030*(noise(q*46.)-.5)));float a=smoothstep(px,-px,d)*mix(1.,smoothstep(.0,.055,-d+root*.06),smoothstep(.0,-.035,db));lay(r,c,a);}
  d=skin(q,18,21,34.,n);if(d<px){float back=smoothstep(-.15,.55,dot(normalize(n+1e-5),normalize(vec2(.9,.12)))),low=smoothstep(.22,.36,length(q-uH[36].xy));vec3 c=paint(q,d,n,W,px,0.,max(back,low));vec2 tf=normalize(uH[41].xy-uH[40].xy),tq=q-uH[41].xy;tq=vec2(dot(tq,tf),dot(tq,vec2(-tf.y,tf.x)));float tl=min(abs(tq.y-.013+.10*tq.x),abs(tq.y+.011+.06*tq.x));c=mix(c,vec3(.36,.22,.15),smoothstep(.0036+px,.0036-px,tl)*smoothstep(-.020,.004,tq.x)*.8);   /* toes */
    float a=smoothstep(px,-px,d)*mix(1.,mix(smoothstep(.0,.10,-d),1.,max(back,low)),smoothstep(.0,-.035,db));lay(r,c,a);}
  d=skin(q,21,24,190.,n);if(d<px){vec3 c=paint(q,d,n,W,px,0.,1.);float ax=dot(q-uH[42].xy,normalize(uH[47].xy-uH[42].xy));c=mix(c,vec3(.80,.53,.42),smoothstep(.80,.35,length(n-vec2(.12,-.05)))*smoothstep(.02,.12,ax)*smoothstep(.48,.34,ax)*.72);c=mix(c,vec3(.13,.07,.05),tipOf(q,21));lay(r,c,smoothstep(px,-px,d));}
  if(r.a<.004)discard;r.rgb=lit(r.rgb/r.a,vec3(0.,0.,1.),0.,p)*r.a*1.06;float pn=1.-.60*uPk*smoothstep(.17,.07,p.y);r.rgb*=pn;if(uMir>.5){float k_=max(0.,1.-deep/(.26*uAt.z));r*=.46*k_*k_*k_;}o=r;}`;
  /* the bank: black lacquer with gold dusted into it while it was wet, thick along the top and thinning out below */
  const BANKF = `
float bank(float x){return uBankY+.020*sin(x*1.9+.6)+.010*sin(x*4.3+2.)+.0035*sin(x*11.);}`;
  const BANK = LAMP + `
out vec4 o;uniform float uBankY;uniform vec4 uStand;` + BANKF + `
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float d=bank(p.x)-p.y,px=1./uRes.y;if(d<-.004)discard;
  vec3 c=vec3(.062,.026,.021)+vec3(.030,.013,.009)*noise(p*vec2(3.,60.));float dens=exp(-d*24.)*(.35+1.1*noise(p*vec2(6.,14.)+3.))*(.75+.5*noise(p*vec2(31.,37.)))+.012;float gold=0.;
  for(int i=0;i<3;i++){float k=135.+95.*float(i);vec2 g=rot(.5+.9*float(i))*p*k+float(i)*17.,id=floor(g),h=hash2(id);float on=step(hash(id+3.),dens*(.95-.18*float(i)));gold=max(gold,on*smoothstep(.34,.20,length((fract(g)-.30-.4*h)*(1.+vec2(h.y,h.x)*.7)))*(.55+.45*h.x));}
  c=mix(c,vec3(.80,.56,.22)*(.72+.5*exp(-dot(p-uLamp.xy,p-uLamp.xy)*1.2)),gold*.92);
  c=mix(c,vec3(.86,.62,.26),smoothstep(.0042+px,.0042-px,abs(d-.0035)+.0022*noise(vec2(p.x*23.,2.)))*.9);
  float s=length((p-vec2(uStand.x,bank(uStand.x)-.012))*vec2(1.,5.5));c*=1.-.62*uStand.z*smoothstep(uStand.y,uStand.y*.25,s);
  c*=mix(vec3(1.),tint,.6);c*=1.-.45*uPk*smoothstep(.17,.07,p.y);float a=smoothstep(-px,px,d);o=vec4(c*a,a);}`;
  // the grass: gold drawn with a fine brush. A blade is bent by the wind and by whoever goes through it
  const BLADEV = `#version 300 es
precision highp float;in vec2 a;in vec3 b;out vec3 v;uniform vec2 uRes;void main(){v=b;gl_Position=vec4(a*uRes.y/uRes*2.-1.,0.,1.);}`;
  const BLADE = `
in vec3 v;out vec4 o;uniform vec3 tint;void main(){float k=smoothstep(1.,.45,abs(v.x));vec3 g=mix(vec3(.085,.165,.13),vec3(.44,.47,.22),v.y),s=vec3(.95,.90,.79)*(.70+.30*v.y);vec3 c=mix(g,s,min(v.z,1.))*tint;if(v.z>1.5)c=vec3(.98,.74,.34)*(.75+.35*v.y);c*=1.-.6*uPk*smoothstep(.17,.07,gl_FragCoord.y/uRes.y);float a=k*mix(1.,.86,v.z);o=vec4(c*a,a);}`;
  // where the page writes its list the screen has a door of plain lacquer, with a gold edge
  const DOOR = LAMP + `
out vec4 o;uniform vec2 uEdge;
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float d=uEdge.y>.5?uEdge.x-p.y:p.x-uEdge.x,a=smoothstep(-.001,.001,d),sh=smoothstep(-.05,0.,d)*.45*(1.-a);if(a+sh<.004)discard;float g=smoothstep(.0085,.0075,d);
  vec3 c=vec3(.070,.030,.026)+vec3(.10,.045,.028)*exp(-dot((p-uLamp.xy)*vec2(1.4,.9),(p-uLamp.xy)*vec2(1.4,.9))*1.6)+.006*noise(p*vec2(4.,120.));c=mix(c,lit(vec3(.86,.655,.29),normalize(vec3(.5*sin(d*700.),.0,1.)),1.,p),g*step(d,.0085));c*=mix(vec3(1.),tint,.5);o=vec4(c*a+vec3(.05,.02,.01)*sh,a+sh);}`;
  const NIGHT = `
out vec4 o;void main(){vec3 cW=vec3(.075,.030,.026);float a=.955*smoothstep(0.,1.,uDim),b=.95*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy))*step(1.,uCalm.z);o=vec4(cW*.25*a+cW*b*(1.-a),a+b*(1.-a));}`;
  const DAY = paints({ isha: { tint: [1.02, .93, .84] }, fajr: { tint: [.90, .86, .86] }, sunrise: { tint: [1.06, .97, .88] }, dhuhr: { tint: [1.08, 1.05, 1.0] }, asr: { tint: [1.08, .99, .86] }, maghrib: { tint: [1.0, .84, .72] } }), tint = mixer(DAY);
  let T, LE, GR, RA, LQ, DO, NI, HA, BK, GB, litUp, litAt = -9, still, stillK = '', mesh, blades, buf = new Float32Array(3600), gbuf = new Float32Array(60000), drops = [], tapSeen = -99, startle = -99, dent = [0, -9], pet = -99, pets = 0, shook = -99, look = [0, 0, -99], dip = [0, 0, -99], petK = 0, lookK = 0, seen = [0, 0], landed = '', dust = [], stood = [0, 0, 0, 0], plan = null, planK = '', plants = null, plantK = '';
  const bank = (x, y) => y + .020 * Math.sin(x * 1.9 + .6) + .010 * Math.sin(x * 4.3 + 2) + .0035 * Math.sin(x * 11);
  const splash = (x, y, n, p, t, dir = 0) => { for (let i = 0; i < n; i++) drops.push({ k: Math.random() * 3 | 0, sp: rnd(-3, 3), x: x + rnd(-.03, .03), y: y + rnd(-.02, .02), vx: rnd(-.20, .20) * p + dir, vy: rnd(.10, .50) * p, s: rnd(.006, .017) * (.6 + .4 * p), t }); };
  /* ---------- the hare's minute ----------
     Seconds are counted from the turn: -20 is twenty seconds before it. due is the figures that change, left to right */
  const TB = .50;
  function schedule(home, stands, end, z) {
    const legs = [], taps = [], hop = (x0, x1, t0) => { const n = Math.max(1, Math.round(Math.abs(x1 - x0) / (2.15 * z))), d = n * TB + .22; const L = { j: journey(x0 / z, x1 / z, n), t0, t1: t0 + d, x0, x1 }; legs.push(L); return L; };
    const first = hop(home, stands[0], 0), go = -first.t1 - .50; first.t0 += go; first.t1 += go; let t = 0;
    stands.forEach((x, i) => { if (i) { const L = hop(stands[i - 1], x, t + 1.08); t = L.t1 + .48; } taps.push(t); });
    const last = stands[stands.length - 1], out = hop(last, end, t + 9.5), back = hop(-.32, home, out.t1 + 1.6); return { legs, taps, home, ready: first.t0, done: back.t1, gone: out.t1, last };
  }
  // at speed almost at once, and easing off only as it sits: u is how many bounds have gone by
  const along = (L, t) => { const d = L.t1 - L.t0, r = .24, v = 1 / (d - r), s = Math.max(0, Math.min(d, t - L.t0)); const q = s < r ? s * s / (2 * r) : s > d - r ? d - r - (d - s) * (d - s) / (2 * r) : s - r / 2; return PH + L.j.n * q * v; };
  const win = (t, a, b, e = .7) => ss(a, a + e, t) * (1 - ss(b - e, b, t));
  /* What it does with its day: small things, each with a beginning, a middle and an end, and never the same few in a row.
     e is the seconds into it, w how much of it there is; what is not in the pose (eyes, paws, feet) goes into own */
  const ACTS = ['graze', 'listen', 'wash', 'rest', 'gaze', 'shake', 'doze', 'graze', 'stretch', 'rest', 'scratch'];
  const WASH = { p: [.0, .235], m: .10, c: [.27, .53], h: [.37, .79], a: -.42, e: [2.15, 2.55] }, HARK = { p: [-.02, .232], m: .13, c: [.34, .47], h: [.48, .735], a: .02, e: [1.45, 1.82] };
  const LONG = { p: [-.03, .35], m: .045, c: [.40, .315], h: [.66, .43], a: .20, e: [2.70, 2.86] }, ITCH = { p: [-.02, .225], m: .15, c: [.33, .37], h: [.47, .53], a: -.40, e: [1.62, 2.30] };
  function act(name, e, w, len, q, t, own) {
    const eye = v => { own.lid = Math.max(own.lid || 0, v * w); };
    if (name === 'graze') { const n = Math.sin(t * 9) * .012; return mixS(q, { ...GRAZE, h: [GRAZE.h[0] + .05 * Math.sin(t * .9), GRAZE.h[1] + n + .02 * Math.sin(t * 1.7)] }, w); }
    if (name === 'gaze') return mixS(q, { ...GAZE, a: GAZE.a + .05 * Math.sin(e * .8) }, w);
    if (name === 'listen') { const far = ss(1.6, 1.8, e) * (1 - ss(3.0, 3.25, e)), near = ss(3.3, 3.5, e) * (1 - ss(4.7, 5.0, e)); return mixS(q, { ...HARK, a: HARK.a + .10 * near, e: [HARK.e[0] + .95 * near, HARK.e[1] + .85 * far] }, w); }   /* up go both ears; then one turns to it, and the other */
    if (name === 'doze') { const down = ss(.8, 4.2, e), nod = ss(4.3, 4.75, e), up = ss(4.78, 4.92, e), sleep = (down + .35 * nod) * (1 - up), br = .012 * Math.sin(e * 1.9); eye(Math.min(1, down * 1.15) * (1 - up)); return mixS(q, mixS({ ...LOAF, h: [LOAF.h[0] + .02 * sleep, LOAF.h[1] - .13 * sleep + br], a: LOAF.a - .26 * sleep, e: [LOAF.e[0] + .30 * sleep, LOAF.e[1] + .18 * sleep] }, HARK, up), w); }   /* it sinks, nods, and catches itself */
    if (name === 'stretch') { const go = ss(.3, 1.3, e) * (1 - ss(3.7, 4.6, e)), yawn = ss(1.5, 2.1, e) * (1 - ss(3.1, 3.6, e)), st = d => ss(.3 + d, 1.0 + d, e) * (1 - ss(3.8 + d, 4.5 + d, e)) * Math.min(1, w * 2); own.reach = [st(0), st(.18)]; eye(yawn); return mixS(q, { ...LONG, a: LONG.a + .16 * yawn, h: [LONG.h[0] + .02 * yawn, LONG.h[1] + .03 * yawn] }, w * go); }
    if (name === 'shake') { const on = ss(1.0, 1.2, e) * (1 - ss(1.9, 2.7, e)) * w, o = Math.sin(e * 44), l = Math.sin(e * 44 - 1.3); own.shake = Math.max(own.shake || 0, on); eye(on); return { ...q, h: [q.h[0] + .010 * o * on, q.h[1] - .035 * on], a: q.a - .10 * on + .15 * o * on, c: [q.c[0], q.c[1] + .008 * l * on], e: [q.e[0] + .42 * l * on, q.e[1] - .42 * l * on] }; }
    if (name === 'scratch') { const on = ss(.7, 1.2, e) * (1 - ss(3.3, 3.9, e)) * w, k = Math.sin(e * 40) * ss(1.2, 1.4, e) * (1 - ss(3.0, 3.3, e)); eye(ss(1.2, 1.5, e) * (1 - ss(3.0, 3.4, e)) * .8); q = mixS(q, { ...ITCH, a: ITCH.a + .035 * k, h: [ITCH.h[0], ITCH.h[1] + .008 * k] }, on); const [x, y] = q.h; own.scratch = f => [f[0] + (x - .10 - f[0]) * on, (y - .06 + .035 * k) * on, 1.1 * on]; return q; }
    if (name === 'wash') { /* both paws over the nose, four strokes; then an ear is fetched down and drawn through them */
      const face = ss(.7, 1.0, e) * (1 - ss(3.2, 3.5, e)), ear = ss(3.4, 3.8, e) * (1 - ss(len - 1.5, len - 1.0, e)), u = .5 - .5 * Math.cos((e - .9) * 8.6), v = .5 - .5 * Math.cos((e - 3.7) * 5.2);
      eye(face * (.35 + .6 * u) + .5 * ear); q = mixS(q, { ...WASH, a: WASH.a - .12 * u * face - .16 * ear, h: [WASH.h[0], WASH.h[1] - .02 * u * face - .05 * ear], e: [2.15 - 1.55 * ear, 2.55] }, w);
      const ca = Math.cos(q.a), sa = Math.sin(q.a), hd = (x, y) => [q.h[0] + ca * x - sa * y, q.h[1] + sa * x + ca * y], b = hd(-.045, .085), an = q.e[0] + q.a * .7, r = .10 + .20 * v; own.hands = [0, 1].map(f => { const A = hd(.07 + .11 * u + f * .03, .07 - .15 * u), E = [b[0] + Math.cos(an) * (r + f * .05), b[1] + Math.sin(an) * (r + f * .05) - .04]; return [A[0] + (E[0] - A[0]) * ear, A[1] + (E[1] - A[1]) * ear]; }); own.held = ss(.35, .8, e) * (1 - ss(len - 1.1, len - .6, e)) * Math.min(1, w * 1.4); return q; }
    return q;
  }
  function being(S, s, t, z, reach, calm = 0, shook = 9) {   // s: seconds from the turn. What the skeleton does then
    let x = S.home, q, feet = [[FORE, 0, 0], [FORE - .05, 0, 0], [HIND, 0, 0], [HIND + .05, 0, 0]], L = null, run = 0;
    for (const l of S.legs) { if (s >= l.t0) { x = l.x1; L = l; } }
    // what it does when it has nothing to do. Nothing starts or stops at once: each is a share of the whole
    const home = s > S.done || s < S.ready, sit = mixS(SIT, LOAF, .55 + .30 * Math.sin(s * .21)); q = sit;
    let lid = 0, shake = 0; const own = {};
    for (const [t0, name, len] of S.acts) { const e = s - t0; if (e <= 0 || e >= len) continue; const w = ss(0, .9, e) * (1 - ss(len - .9, len, e)) * (1 - calm); if (w > 0) q = act(name, e, w, len, q, t, own); }
    if (shook < 2.4) q = act('shake', shook + 1, 1 - ss(1.9, 2.4, shook), 3.4, q, t, own);
    lid = own.lid || 0; shake = own.shake || 0; if (own.reach) feet = feet.map((f, i) => i > 1 ? f : [f[0] + .25 * own.reach[i], .035 * Math.sin(Math.PI * own.reach[i]), 0]); if (own.scratch) feet[2] = own.scratch(feet[2]);
    // before a bound it gathers itself: lower, further back, ears flat
    for (const l of S.legs) { const g = ss(l.t0 - .34, l.t0 - .06, s) * (1 - ss(l.t0, l.t0 + .20, s)); if (g > 0) q = mixS(q, { p: [-.07, .23], m: .13, c: [.25, .31], h: [.50, .53], a: -.10, e: [2.45, 2.6] }, g * .85); }
    if (L && s < L.t1 + .001) { const u = along(L, s), n = L.j.n; run = ss(0, .20, u - PH) * (1 - ss(-.16, 0, u - PH - n)); const X = L.j.X(u); x = X * z; q = mixS(q, gallop(u), run); const st = L.j.feet.map((F, i) => stepAt(F, u, i > 1)); feet = st.map(([a, b, c], i) => [a - X, b, c]); }
    for (const l of S.legs) { const e = s - l.t1; if (e > 0 && e < 1.4) { const k = Math.exp(-e * 5) * Math.sin(e * 11) * .150, late = Math.exp(-Math.max(0, e - .09) * 4.5) * Math.sin(Math.max(0, e - .09) * 10) * .30; q = { ...q, p: [q.p[0] + k * .35, q.p[1] - k * .35], c: [q.c[0] + k * .25, q.c[1] - k], h: [q.h[0] + k * .7, q.h[1] - k * 1.25], a: q.a - k * 1.6, e: [q.e[0] - late, q.e[1] - late * 1.2] }; } }   // the weight arrives after the feet
    let paw = null, up = 0, stretch = 0, ink = 0, stand = 0, blink = 0;
    for (const at of S.taps) { const e = s - at, last = at === S.taps[S.taps.length - 1], go = last ? 1.78 : .74, k = ss(-.46, -.10, e) * (1 - ss(go, go + (last ? .50 : .32), e)); if (e > 0) ink = s < S.gone ? 1 : 0; if (k <= 0) continue;
      /* it stands, looks, and stretches the last bit on its toes. The paw stays on the lacquer while that begins to run, and it stays up to watch */
      const crouch = ss(-.60, -.44, e) * (1 - ss(-.44, -.24, e)), hit = ss(-.24, -.02, e) * (1 - ss(.30, .74, e)), to = [.60, reach(x) + .030], C = [to[0] - .368, to[1] - .430], more = Math.max(0, C[1] - .74), R = mixS(REAR, { p: [.13, .37 + more * .55], m: .02, c: C, h: [C[0] - .045, C[1] + .215], a: .56, e: [2.42, 2.84] }, hit);
      /* the thread parts: it starts, blinks, one ear springs up and then the other. Then it looks at the black on its paw, and shakes it */
      const s0 = e - .60, spr = (d, w) => d <= 0 ? 0 : 1 - Math.exp(-d * 5.5) * Math.cos(d * w), look = last ? ss(.98, 1.16, e) * (1 - ss(1.62, 1.86, e)) : 0; if (s0 > 0) { const j = Math.exp(-s0 * 7) * Math.sin(Math.min(3, s0 * 16)); R.a += .15 * j; R.h = [R.h[0] - .025 * j, R.h[1] + .012 * j]; R.e = [mixN(R.e[0], 1.78, spr(s0, 15)), mixN(R.e[1], 2.16, spr(s0 - .08, 14))]; blink = s0 < .13 ? 1 : 0; }
      if (look > 0) { R.a = mixN(R.a, -.56, look); R.h = [R.h[0] + .125 * look, R.h[1] - .015 * look]; R.e = [R.e[0] + .62 * look, R.e[1] + .56 * look]; }
      stand = k; q = mixS(mixS(q, LOAF, crouch * .6), R, k); { const d = e - go - .34; if (d > 0) { const c = Math.exp(-d * 6) * Math.sin(d * 13) * .06; q = { ...q, p: [q.p[0], q.p[1] - c], c: [q.c[0], q.c[1] - c] }; } }
      const pk = ss(-.42, -.24, e) * (1 - ss(go, go + .34, e)), hang = [q.c[0] + .20, q.c[1] - .20]; paw = [0, 1].map(f => { const shake = look * ss(1.22, 1.26, e) * (1 - ss(1.44, 1.52, e)) * Math.sin(e * 46), arc = .10 * Math.sin(Math.PI * hit) * (e > 0 ? 1 : .2), p = f ? [hang[0] - .03, hang[1] - .03 + .02 * hit] : [hang[0] + .07 * look + .018 * shake + (to[0] - hang[0]) * hit + arc, hang[1] + .06 * look + .030 * shake + (to[1] - hang[1]) * hit], g = [feet[f][0] - .015, .032]; return [g[0] + (p[0] - g[0]) * pk, g[1] + (p[1] - g[1]) * pk]; }); if (pk <= .001) paw = null; stretch = hit; up = Math.min(.06, .018 + more * .25) * hit; if (up > 0) feet = feet.map((f, i) => i > 1 ? [f[0], up, 0] : f); }
    if (!paw && own.held > 0 && run < .01) paw = own.hands.map((p, f) => { const g = [feet[f][0] - .015, .032]; return [g[0] + (p[0] - g[0]) * own.held, g[1] + (p[1] - g[1]) * own.held]; });
    return { x, q, feet, paw, run, home, up, stretch, ink, stand, blink, lid, shake };
  }
  return {
    font: '400 $px "Zen Antique"', gap: .13, colonGap: .40, morphTime: .01, stagger: 0, sharp: 1.75,
    glyph(x, d, slot, cx, cy, h) { write(x, DIGIT[d], cx, cy, h); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx, cy + s * h * .18, h * .078, h * .066, -.42, 0, TAU); x.fill(); } },
    async init(k) { LE = k.quad(LEAFS); GR = k.quad(GROUND); litUp = k.target(1); RA = k.program(RAISEDV, RAISED, ['a', 'b', 'r']); LQ = k.quad(LACQUER); DO = k.quad(DOOR); NI = k.quad(NIGHT); HA = k.quad(HARE); BK = k.quad(BANK); GB = k.program(BLADEV, BLADE, ['a', 'b']); still = k.target(1); if (!LE || !GR || !RA || !LQ || !DO || !NI || !HA || !BK || !GB) throw new Error('urushi'); mesh = k.mesh([['a', 2], ['b', 2], ['r', 2]], buf, true); blades = k.mesh([['a', 2], ['b', 3]], gbuf, true); const N = ['sea', 'wave', 'drop']; T = await pictures(k, 'urushi', [...N, ...N.map(n => n + 'N')]); for (const n of ['sea', 'seaN']) repeatX(k.gl, T[n]); },
    paint: () => { const o = {}; for (const [n, f] of [['sea', sea], ['wave', breaker], ['drop', drops_]]) { const t = f(); o[n] = t.col; o[n + 'N'] = t.relief(n === 'drop' ? 11 : 7); } return o; },
    enter() { tint.reset(); drops = []; stillK = ''; planK = ''; startle = -99; },
    holds(x, y) { if (!this.stands) return false; const [z, b] = this.stands, X = (x - this.me.x) / z, Y = (y - b) / z; return X > -.42 && X < .85 && Y > -.10 && Y < 1.2; },   // is this place on the hare
    frame(k, f) {
      const g = k.gl, h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], C = tint.at(k, f), A = f.W / h, tall = A < 1, slot = i => F[0] + k.xs[i] * F[2], foot = F[1] - .5 * F[2], BY = tall ? .135 : .150;
      const lamp = [A * (.46 + .20 * Math.sin(t * .09)), 1.0 + .08 * Math.sin(t * .13 + 1), .70], K = { uLamp: lamp, tint: C.tint, uBankY: BY }, moon = tall ? [A * .76, k.mix(.875, .935, pk), k.mix(.075, .040, pk), 1] : [A - .285, .40, .185, 1], B = x => bank(x, BY);
      const send = (n, name, o) => { const V = { ...K, uP: T[name], uN: T[name + 'N'], uCut: o.cut || [0, 0, 1, 1], uFade: o.fade ?? 1, uFar: o.far || 0, far: [.80, .60, .27], uFlat: o.cast || 0 }; mesh.set(buf.subarray(0, n * 6), n); k.use(RA, V); mesh.draw(g.TRIANGLE_STRIP); };
      const quad = (name, x, y, w, hh, o = {}) => { const a = o.rot || 0, c = Math.cos(a), s = Math.sin(a); let i = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const Y = (.5 - v) * hh, X = (u - .5) * w; buf[i++] = x + c * X - s * Y; buf[i++] = y + s * X + c * Y; buf[i++] = u; buf[i++] = v; buf[i++] = c; buf[i++] = s; } send(4, name, o); };
      // the leaf is laid once for a size of screen
      const key = f.W + 'x' + f.H + moon.join(); k.blend(null); if (key !== stillK || still.w !== f.W) { stillK = key; k.into(still); k.use(LE, { ...K, uMoon: moon }); k.fill(); litAt = -9; } if (t - litAt > .12 || litUp.w !== f.W || litUp.h !== f.H) { litAt = t; k.into(litUp); k.use(GR, { ...K, uP: still.t }); k.fill(); } k.into(null); k.show(litUp);   /* the lamp hardly moves */ k.blend('over'); if (f.dim < .995) {
      /* ---------- the sea: the way it is done on a stage. Each row is one long piece, rocked in a circle, each a little after the one behind ---------- */
      const W0 = .62, rock = i => [.026 * Math.sin(t * W0 - i * 1.15) * (1 + .25 * i), .0095 * Math.cos(t * W0 - i * 1.15) * (1 + .2 * i)], rows = [[.262, .30, 1.60, .10, .30], [.200, .35, 1.95, .62, .08]];
      const sea = i => { const [y, hh, w, ph, mx] = rows[i], N = 40, [ox, oy] = rock(i), lay = (dy, o) => { let q = 0; for (let j = 0; j < N; j++) { const s = j / (N - 1), x = -.05 + s * (A + .1), e = t - dent[1], d = (x - dent[0]) / .1, Y = y * (tall ? .9 : 1) + oy + .006 * Math.sin(x * 2.2 - t * W0 + i) + (e < 2 ? -.03 * Math.exp(-d * d - e * 2.4) * Math.cos(e * 8) : 0) + dy, u = ph + (x - ox) / w; for (const v of [0, 1]) { buf[q++] = x; buf[q++] = Y + (v ? -.70 : .30) * hh; buf[q++] = u; buf[q++] = v; buf[q++] = 1; buf[q++] = 0; } } send(N * 2, 'sea', o); }; lay(.010, { cast: .34 }); lay(0, { far: mx }); };
      sea(0);
      /* the great wave draws itself up, hangs, and drops its head; the claws let go of a little spray when it does */
      if (!tall) { const z = k.mix(.60, .50, pk), w = z * 1.25, ph = t * W0 - .8, sw = Math.sin(ph) + .22 * Math.sin(2 * ph + .6), lean = .5 + .5 * sw, X0 = A - .25 * z - w / 2 + .55 * rock(0)[0], Y0 = -.022 + 1.1 * rock(0)[1], NX = 14, NY = 12;
        const at_ = (u, v) => { const x = (u - 1) * w, y = v * z, up = v * v; let X = x - .075 * z * sw * up, Y = y * (1 + .030 * Math.cos(ph) * v); const lip = k.smooth(.62, .10, u) * k.smooth(.30, .70, v), a = -.17 * (lean - .35) * lip, px = -.62 * w, py = .86 * z, c = Math.cos(a), s = Math.sin(a), dx = X - px, dy = Y - py; X = px + c * dx + s * dy; Y = py - s * dx + c * dy; return [X0 + w + X, Y0 + Y, a]; };
        for (const cast of [1, 0]) { let q = 0; for (let j = 0; j < NY; j++) for (let i = 0; i <= NX; i++) for (const e of [0, 1]) { const u = i / NX, v = (j + e) / NY, [X, Y, a] = at_(u, v), put = () => { buf[q++] = X - (cast ? .010 : 0); buf[q++] = Y - (cast ? .014 : 0); buf[q++] = u; buf[q++] = 1 - v; buf[q++] = Math.cos(a); buf[q++] = -Math.sin(a); }; if (i === 0 && e === 0 && j) put(); put(); if (i === NX && e === 1 && j < NY - 1) put(); } send(q / 6, 'wave', cast ? { cast: .36 } : {}); }
        const n = Math.floor((ph - 1.7) / TAU); if (this.n !== n) { if (this.n !== undefined) { const [x, y] = at_(.13, .34); this.spray = [x, y, t]; } this.n = n; } if (this.spray && t - this.spray[2] < .7 && Math.random() < dt * 26) { const [x, y] = at_(rnd(.06, .30), rnd(.26, .46)); splash(x, y, 1, .5, t, -.06); } }
      sea(1);
      for (const q of drops) { q.vy -= .85 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } drops = drops.filter(q => t - q.t < 1.8 && q.y > .16);
      for (const q of drops) quad('drop', q.x, q.y, q.s, q.s, { cut: [q.k / 3, 0, 1 / 3, 1], rot: q.sp * (t - q.t), fade: Math.min(1, (1.8 - (t - q.t)) * 3) });

      /* ---------- where the hare is in its minute ---------- */
      const left = nowIn(), before = left < 38, s = before ? -left : 60 - left, z = (tall ? .140 : .272) * k.mix(1, .80, pk), a = hhmm(before ? 0 : -60000), b = hhmm(before ? 60000 : 0), due = [0, 1, 2, 3].filter(i => a[i] !== b[i]), home = tall ? .07 : k.mix(.165, .10, pk), pK = a + b + [home, z, F[0], F[2], A].map(v => v.toFixed(3)).join();
      if (pK !== planK) { planK = pK; plan = schedule(home, due.slice(0, 1).map(i => Math.max(home + .06, slot(i) - .62 * z)), A + .40, z);
        const m = Math.floor(Date.now() / 60000), pick = i => ACTS[((m * 4 + i) * 4) % ACTS.length], from = plan.done + 1, tap_ = plan.taps[0]; plan.acts = before ? [[-37, pick(1), 6.8], [-28.5, pick(2), 6.8], [-20, pick(3), 6.8]] : [[tap_ + 1.70, 'gaze', 2.3], [tap_ + 4.1, ['graze', 'listen', 'graze', 'shake'][m % 4], 5.2], ...(from < 17 ? [[from, pick(0), Math.min(6.8, 21.8 - from)]] : [])]; }
      if (this.me) this.stands = tall && pk > .5 ? null : [z, B(this.me.x)]; const petted = petK += ((t - pet < 1.6 ? 1 : 0) - petK) * Math.min(1, dt * 7), looks = lookK += ((t - look[2] < 2.2 && t - look[2] > .08 ? 1 : 0) - lookK) * Math.min(1, dt * 8), calm = Math.max(petted, looks); { const g_ = lookK < .03 ? 1 : Math.min(1, dt * 9); seen[0] += (look[0] - seen[0]) * g_; seen[1] += (look[1] - seen[1]) * g_; }
      const reach = x => (foot + .004 - B(x)) / z, me = this.me = being(plan, s, t, z, reach, calm, t - shook), was = being(plan, s - .07, t - .07, z, reach, calm, t - .07 - shook), vy = (me.q.h[1] - was.q.h[1]) / .07, vx = (me.x - was.x) / z / .07;
      const gust = (x, t) => { const v = Math.sin(t * .47 - x * 1.7) + .6 * Math.sin(t * .29 - x * .9 + 2); return .22 + .55 * Math.max(0, v) + .10 * Math.sin(t * 2.3 - x * 6) * Math.max(0, v); }, wind = gust(me.x, t);
      const hits = [0, 1, 2, 3].map(i => { const n = due.indexOf(i); return before || n < 0 || f.turn < 0 || f.turn > 30 ? 9 : s - plan.taps[0] - (n ? .10 + .24 * n : 0); });

      let pull = [0, 0, 0, 0]; if (me.paw) for (const at of plan.taps) { const e = s - at; if (e > -.03 && e < .78) { const gone = k.smooth(.32, .60, e); pull = [(me.x + me.paw[0][0] * z - F[0]) / F[2], (B(me.x) + (me.paw[0][1] + .02) * z - F[1]) / F[2], .052 * k.smooth(-.03, .10, e) * (1 - .74 * gone) * (e < .77 ? 1 : 0), gone]; if (e > .60) { const u = k.smooth(.58, .77, e); pull[0] = k.mix(pull[0], pull[0] + .05, u); pull[1] = k.mix(Math.max(pull[1], -.80), -.50, u); pull[2] *= 1 + .9 * u; } } }
      const e_ = before ? -1 : s - plan.taps[0], end = due.length > 1 ? .10 + .24 * (due.length - 1) : 0, x0 = k.xs[due[0]] || 0, xn = k.xs[due[due.length - 1]] || 0, run = end && e_ > .06 && e_ < end + .75 ? [x0 + (xn - x0) * k.smooth(end + .15, end + .72, e_), x0 + (xn - x0) * k.clamp((e_ - .06) / end, 0, 1), .036 * k.smooth(.06, .16, e_) * (1 - .7 * k.smooth(end, end + .7, e_)), 1] : [0, 0, 0, 0];
      const e_d = t - dip[2]; k.use(LQ, { ...K, uXs: k.xs, uHit: hits, uPull: pull, uRun: run, uDip: [dip[0], dip[1], e_d < 2.6 ? .150 * k.smooth(0, .10, e_d) * Math.exp(-1.9 * Math.max(0, e_d - .10)) * (1 + .30 * Math.sin(e_d * 15)) * k.smooth(2.6, 1.6, e_d) : 0] }); k.fillIn(0, f.box[1] - f.box[2] * .98, f.W, f.box[2] * 1.73);

      /* ---------- the bank and what grows on it ---------- */
      const gk = A.toFixed(2) + (pk > .5); if (gk !== plantK) { plantK = gk; plants = []; seed(33); const put = (x, n, len, sp, plume, front) => { for (let i = 0; i < n; i++) plants.push({ x: x + ra(-sp, sp), l: len * ra(.6, 1.15), a: ra(-.30, .42) + (plume ? .06 : 0), w: ra(.0026, .0044), c: ra(.10, .34), s: R(), p: plume && i < plume, f: front, r: ra(0, 6) }); };
        const U = tall ? .6 : 1; put(.045, 15, .30 * U, .035, 4, 0); put(.10 * U, 7, .12 * U, .05, 0, 1); if (!tall) { put(A * .34, 6, .055, .03, 0, 0); put(A * .50, 9, .085, .035, 0, 0); put(A * .515, 4, .045, .03, 0, 1); put(A - .13, 12, .17, .06, 3, 1); } }
      const grass = front => { let n = 0; const v = (x, y, e, l, p) => { gbuf[n++] = x; gbuf[n++] = y; gbuf[n++] = e; gbuf[n++] = l; gbuf[n++] = p; }, strip = (P, w, l, plume) => { for (let i = 0; i < P.length - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, W = q => w * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + .84 * q)), .7) + .0007, a_ = W(i / (P.length - 1)), b_ = W((i + 1) / (P.length - 1)), l0 = l + .5 * i / P.length; v(x0 - nx * a_, y0 - ny * a_, -1, l0, plume); v(x0 + nx * a_, y0 + ny * a_, 1, l0, plume); v(x1 - nx * b_, y1 - ny * b_, -1, l0, plume); v(x0 + nx * a_, y0 + ny * a_, 1, l0, plume); v(x1 - nx * b_, y1 - ny * b_, -1, l0, plume); v(x1 + nx * b_, y1 + ny * b_, 1, l0, plume); } };
        for (const p of plants) { if (p.f !== front) continue; const d = (p.x - me.x - .08) / .11, by = Math.exp(-d * d) * Math.min(1, Math.abs(vx) * .25) * (vx > 0 ? 1 : -1), pushed = by * 1.15, w = (p.v = ((p.v || 0) + ((pushed - (p.b || 0)) * 85 - (p.v || 0) * 4.6) * dt), p.b = (p.b || 0) + p.v * dt, 0) + gust(p.x, t - .15) * (p.p ? .62 : .8) + .035 * Math.sin(t * (2.1 + p.s) + p.r) + (p.b || 0); let x = p.x, y = B(p.x) - .008, an = Math.PI / 2 - p.a; const N = 8, P = [[x, y]]; for (let i = 1; i <= N; i++) { const q = i / N; an -= (p.c * 1.1 * q + w * .62 * q) / N * 2; x += Math.cos(an) * p.l / N; y += Math.sin(an) * p.l / N; P.push([x, y]); } strip(P, p.w * (p.p ? .55 : 1), .15 + .5 * p.s, 0);
          if (p.p) { const U = p.l * .40; for (let j = 0; j < 26; j++) { const q = j / 26, i0 = N * (.70 + .30 * q), i = Math.min(N - 1, i0 | 0), c = i0 - i, bx = P[i][0] + (P[i + 1][0] - P[i][0]) * c, by_ = P[i][1] + (P[i + 1][1] - P[i][1]) * c, sd = j & 1 ? 1 : -1, l = U * (.42 + .30 * Math.sin(j * 2.4)) * (1 - .35 * q), a0 = an + sd * (.42 - .20 * q) - w * .35, Q = [[bx, by_]]; let X = bx, Y = by_, a1 = a0; for (let m = 0; m < 4; m++) { a1 -= .10 + w * .24 + .03 * Math.sin(t * 3 + j + p.r); X += Math.cos(a1) * l / 4; Y += Math.sin(a1) * l / 4; Q.push([X, Y]); } strip(Q, .0021, .3 + .4 * ((j * 7 % 5) / 5), 1); } } }
        if (front) for (const q of dust) { const a = t * q.sp, r = q.r; for (const [u, w, e] of [[-1, 0, 0], [0, 1.3, 0], [0, -1.3, 0], [0, 1.3, 0], [0, -1.3, 0], [1, 0, 0]]) v(q.x + (u * Math.cos(a) - w * Math.sin(a)) * r, q.y + (u * Math.sin(a) + w * Math.cos(a)) * r, e, .5 + .5 * Math.sin(a * 2), 2); }
        blades.set(gbuf.subarray(0, n), n / 5); k.use(GB, K); blades.draw(g.TRIANGLES); };
      /* every foot that is put down or thrown off lifts a few grains of the gold it stands in */
      me.feet.forEach((q, i) => { const on = q[1] > .012 ? 0 : 1; if (on !== stood[i]) { stood[i] = on; if (me.run > .05) for (let n = i > 1 ? 5 : 3; n--;) { const x = me.x + q[0] * z + rnd(-.012, .012); dust.push({ x, y: B(x) + .002, vx: rnd(-.07, .05) - (on ? 0 : .06) * Math.sign(vx || 1), vy: rnd(.10, .34) * (on ? .7 : 1), r: rnd(.0009, .0021), sp: rnd(4, 14), t }); } } });
      if (me.shake > .25 && Math.random() < dt * 48) { const u = rnd(-.20, .60), x = me.x + u * z; dust.push({ x, y: B(x) + (u > .38 ? .80 : .50) * z, vx: rnd(-.10, .10), vy: rnd(.02, .20), r: rnd(.0009, .0020), sp: rnd(4, 14), t }); }
      for (const q of dust) { q.vy -= 1.1 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } dust = dust.filter(q => t - q.t < 1.5 && q.y > B(q.x) - .004);
      grass(0);
      const lift = me.up + (me.run > .3 ? .25 : 0); k.use(BK, { ...K, uStand: [me.x + .16 * z, .60 * z, 1 - .5 * me.run, 0] }); k.fillIn(0, 0, f.W, (BY + .05) * h);

      /* ---------- the hare ---------- */
      if (me.x < A + .3 && me.x > -.31) {
        const q = me.q, up = k.clamp(vy * .055, -.5, .5), jump = t - startle < 1.6 ? Math.exp(-(t - startle) * 3) * Math.sin((t - startle) * 12) : 0, still_ = 1 - me.run, turn = s => Math.max(0, Math.sin(t * .43 + s) - .45) / .55;
        q.e = [q.e[0] + (.20 * turn(0) - .04 * wind) * still_ - .3 * jump, q.e[1] + (.34 * turn(2.4) - .03 * wind) * still_ - .3 * jump]; q.a += .010 * Math.sin(t * 17) * Math.max(0, Math.sin(t * .9)) * still_; q.h = [q.h[0], q.h[1] + (.010 * Math.sin(t * 2.1 + .5) + .05 * jump) * still_];
        const free = still_ * (1 - me.stand); let kind = 0;
        if (looks * free > 0) { const dx = seen[0] - me.x - q.h[0] * z, dy = seen[1] - B(me.x) - q.h[1] * z, an = Math.atan2(dy, Math.abs(dx) + .02), w = looks * free, behind = k.smooth(.03, -.05, dx); q.a = mixN(q.a, mixN(k.clamp(an * .75, -.62, .60), .26, behind), w); q.h = [q.h[0] - .05 * behind * w, q.h[1] + .07 * k.clamp(an, 0, 1.2) * w]; q.e = [mixN(q.e[0], 1.62 + 1.13 * behind, w), mixN(q.e[1], 1.95 + .25 * behind, w)]; }   /* what is behind it, it follows with an ear */
        if (petted * free > 0) { const w = petted * free, b_ = Math.sin((t - pet) * 5) * .5 + .5; q.a = mixN(q.a, .10 + .05 * b_, w); q.h = [q.h[0] - .02 * w, q.h[1] - (.035 - .030 * b_) * w]; q.c = [q.c[0], q.c[1] - .02 * w]; q.e = [mixN(q.e[0], 2.74 + .05 * b_, w), mixN(q.e[1], 2.90, w)]; kind = w * .96; }   /* under a finger it shuts its eyes and leans up into it */
        const body = flesh(q, { feet: me.feet, paw: me.paw, stretch: me.stretch, ground: x => (B(me.x + x * z) - B(me.x)) / z, breath: Math.sin(t * 2.1) * still_ + .3 * Math.sin(t * 7.3) * me.run, earBend: [up + .16 * wind + .10 * me.run * Math.sin(t * 9), up * 1.15 + .13 * wind], stand: me.stand, tail: .015 * Math.sin(t * 1.1) + .05 * me.run, tip: 0 }), U = new Float32Array(192); U.n = 4; body.cones.slice(0, 24).forEach((c, i) => { U.set([c[0], c[1], c[2], 0, c[3], c[4], c[5], 0], i * 8); });
        const bl = t % 5.3 > 5.14 || t % 8.9 > 8.76 ? 1 : 0, y0 = B(me.x), x0 = (me.x - .95 * z) * h, y1 = (y0 - .1 * z) * h; k.use(HA, { ...K, uH: { n: 4, v: U }, uAt: [me.x, y0, z, 0], uEye: body.eye, uNose: body.nose, uDir: body.dir, uLid: Math.max(bl, me.blink, me.run * .15, me.lid, kind), uInk: me.ink, uMir: 1 }); k.fillIn(x0, (y0 - .44 * z) * h, 2.4 * z * h, .46 * z * h);
        k.use(HA, { uMir: 0 }); k.fillIn(x0, y1, 2.4 * z * h, 2.6 * z * h);
      }
      grass(1);
      if (pk > .002) { k.use(DO, { ...K, uEdge: tall ? [(f.panel[1] + f.panel[3]) / h + .05 - (1 - pk) * .9, 1] : [(f.panel[0] - f.panel[2]) / h - .07 + (1 - pk) * .9, 0] }); k.fill(); }
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const x = f.tap[0] / h, y = f.tap[1] / h, hx = (x - me.x) / z, hy = (y - B(me.x)) / z, on = this.holds(x, y) && me.run < .05 && me.stand < .05, near = plants.filter(p => Math.abs(p.x - x) < .055 && y < B(x) + p.l * 1.15 && y > B(x) - .03);
        if (on) { pets = t - pet < 1.8 ? pets + 1 : 1; if (pets === 3) { pets = 0; pet = -99; shook = t; } else pet = t; }                       /* the third time running is once too many: it shakes itself */
        else if (near.length) { for (const p of near) p.v = (p.v || 0) + (p.x < x ? -1 : 1) * rnd(4, 7); look = [x, y, t]; }
        else if (y < .30 && y > .16) { startle = t; dent = [x, t]; splash(x, y, 7, .8, t); }
        else { look = [x, y, t]; dip = [(x - F[0]) / F[2], (y - F[1]) / F[2], t]; } }
      } k.veil(NI); k.blend(null);
    },
  };
})();

/* ================= Leviathan: the plate =================
   The old bestiaries tell of a beast so large that sailors moor to it and light their fires, taking it for an island. This
   is that page: an engraving, bone white on deep blue, made of nothing but cuts. The whale is a solid thing that turns, and
   its lines run round it like the hoops of a barrel, wide where the moon is on it and thin where it goes under. Nothing is
   cut twice: the lines belong to the beast and to the waves, and travel with them. At the minute it draws breath and blows,
   and the water goes up through the figure that is due. */
Myth.themes.leviathan = (() => {
  const CUT = `
uniform vec2 uAt,uBow;uniform vec4 uSea;uniform vec2 uSwell;uniform vec3 deep,mid,pale,bone,lamp;                                              /* uAt.x: how far we have swum */
#define BONE bone
#define LAMP lamp
/* one cut per whole step of ph, as wide as the tone asks; the hand is never quite steady */
float cut(float ph,float tone,float along){
  float id=floor(ph),aa=fwidth(ph)*1.1;float w=tone*(.86+.28*noise(vec2(along,id*7.3)))+.07*(noise(vec2(along*2.1,id*3.7))-.5)*step(.03,tone);
  float d=abs(fract(ph)-.5)*2.;return mix(smoothstep(w+aa,w-aa,d)*smoothstep(.02,.07,w),tone,smoothstep(.55,1.1,aa));}
float lift(float ph,float tone,float along,float often){float id=floor(ph);return cut(ph,tone*smoothstep(often-.13,often+.16,noise(vec2(along*.16+id*7.7,id*3.1))),along);}
vec3 fade(vec3 c,vec2 px){float p=max(panel(px),uPk*smoothstep(.15*uRes.y,.05*uRes.y,px.y));return mix(c,deep*.55,.80*p);}
/* a row of the sea. Its shape and its lines are one thing, sliding by; only the swell under it lifts and drops them together */
float back_(float x,float i){float a=x*(2.3+.3*i)+i*2.1,b=x*(5.3-.3*i)+i*4.;float u=sin(a+.4*sin(b*.5)+.45*cos(a)),v=sin(b);return (1.-sqrt(u*u+.03))*.72+(1.-sqrt(v*v+.05))*.24;}
vec4 row(vec2 p,float i,float y0,float amp,float gap,float lit_){
  if(p.y>y0+amp+.02)return vec4(0.);
  float x=p.x+uAt.x*(1.+.55*i),y=y0+amp*back_(x,i)+.010*sin(p.x*1.7-uT*.42+i*1.9),d0=i>2.5&&i<3.5?1.:0.,bw=d0*(.030*exp(-pow((p.x-uBow.x)/.050,2.))+.012*exp(-pow((p.x-uBow.x-.13)/.05,2.))-.030*exp(-pow((p.x-uBow.x+.17)/.10,2.)));y+=bw*(d0>.5?1.+uSwell.x:1.);
  /* where the tail goes in or out: the water humps or caves there, and the rings go off along the rows */
  float near_=i>2.5?1.-.35*(i-3.):0.,tx=p.x-uSea.x,tr_=abs(tx)-uSwell.y*.13;if(near_>0.)y+=near_*(uSea.z*exp(-tx*tx*(uSea.z<0.?34.:150.))+uSea.w*.030*(exp(-pow((tx-.085+.050*uSea.w)/.046,2.))*1.0+exp(-pow((tx+.095-.055*uSea.w)/.050,2.))*.8)+step(0.,uSwell.y)*smoothstep(.0,.07,abs(tx))*.009*exp(-uSwell.y*.75)*sin(tr_*42.)*exp(-tr_*tr_*90.));float d=y-p.y;if(d<-.004)return vec4(0.);
  float e=.006,sl=(back_(x+e,i)-back_(x-e,i))/(2.*e)*amp,K=uRes.y/620.;
  float yy=d+amp*back_(x,i)*(1.-exp(-max(d,0.)*7.))*.75,n=yy*uRes.y/(gap*K)/(1.+yy*2.2);                         /* under the crest the lines follow it; lower down they lie level */
  float id=floor(n),t=clamp(.42+1.15*sl,0.,1.)*exp(-d*5.5);t*=.55+.9*h1(id+i*13.);t*=smoothstep(.30,.56,noise(vec2(x*2.6+id*.37,id*1.7+i*5.)));
  float ln=cut(n,clamp(t*1.15,0.,.88),x*18.);ln=max(ln,smoothstep(2.3*K/uRes.y,1.0*K/uRes.y,abs(d-.0016)-.0016*noise(vec2(x*22.,i))));
  if(d0>.5){float in_=smoothstep(uBow.y-.12,uBow.y+.05,p.x)*smoothstep(uBow.x+.16,uBow.x,p.x),gx=p.x+uAt.x*1.7,m=d*uRes.y/(5.2*K)+.30*sin(gx*37.)+.22*sin(gx*61.+1.),im=floor(m),u=gx*15.+im*3.7;if(in_>0.&&m<4.){float on=noise(vec2(u,im*5.1)),fall=in_*smoothstep(4.,2.4,m),wd=1.05*smoothstep(.28+.10*im,.62+.10*im,on)*fall,ax=2./(5.2*K);ln=max(ln,smoothstep(wd+ax*.6,wd-ax*.6,abs(fract(m)-.5)*2.)*step(.10,wd));}}
  if(d0>.5&&uSea.y>.01){float fx=exp(-tx*tx*70.)*uSea.y,q_=noise(vec2(p.x*34.+uT*.9,d*60.-uT*1.4))*.6+noise(vec2(p.x*80.-uT*1.3,d*110.))*.4;ln=max(ln,smoothstep(.0,.0022,fx*.030*(.35+q_)-d)*smoothstep(.30,.36,q_+.30*fx));}   /* a collar of foam */
  vec3 c=mix(mix(mid,pale,.30*lit_),deep,smoothstep(.0,.16,d));return vec4(mix(c,BONE,ln*(.62+.33*lit_)),smoothstep(-.0012,.0,d)+step(.006,d));}                       /* 2: nothing behind it can show */
`;
  // the whale's outline: how far its back and belly are from its spine, and how wide it is, from snout to tail
  const PROF = [[0, .001, -.004, .002], [.010, .027, -.036, .026], [.035, .042, -.064, .050], [.075, .049, -.086, .066], [.12, .054, -.101, .080], [.24, .070, -.126, .100], [.38, .080, -.120, .104], [.54, .074, -.106, .086], [.70, .054, -.078, .054], [.80, .038, -.064, .038], [.88, .026, -.036, .028], [.93, .015, -.015, .016], [.97, .004, -.002, .004], [1, .002, -.002, .003]];
  const prof = s => { let i = 0; while (i < PROF.length - 2 && s > PROF[i + 1][0]) i++; const a = PROF[Math.max(0, i - 1)], b = PROF[i], c = PROF[i + 1], d = PROF[Math.min(PROF.length - 1, i + 2)], t = (s - b[0]) / (c[0] - b[0]);
    return [1, 2, 3].map(k => { const m0 = (c[k] - a[k]) / (c[0] - a[0]) * (c[0] - b[0]), m1 = (d[k] - b[k]) / (d[0] - b[0]) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m1; }); };
  let PF, WG, puffs, wings; const cb = new Float32Array(120 * 42), wb = new Float32Array(9000), r_ = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  /* a gull: two wings that bend at the wrist, a dash for the body. f is the beat, lean how it banks. */
  function gull(n, x, y, z, f, lean, dir = 1) {
    const put = (px, py, e, l) => { wb[n++] = px; wb[n++] = py; wb[n++] = e; wb[n++] = l; wb[n++] = 0; }, c = Math.cos(lean), s = Math.sin(lean), line = (P, W, l) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1], L = Math.hypot(d - a, e - b) || 1, nx = -(e - b) / L, ny = (d - a) / L, q = [[a, b, W[i], -1], [a, b, W[i], 1], [d, e, W[i + 1], -1], [a, b, W[i], 1], [d, e, W[i + 1], -1], [d, e, W[i + 1], 1]]; for (const [u, v, w, g] of q) { const X = (u + nx * w * g) * z * dir, Y = (v + ny * w * g) * z; put(x + X * c - Y * s, y + X * s + Y * c, g, l); } } };
    const wing = (sd, sc) => { const a = f * .56 + .16, b = a - .42 - .5 * Math.max(0, f) + .35 * Math.min(0, f); return Array.from({ length: 6 }, (_, i) => { const t = i / 5, m = Math.min(t, .45) / .45 * .62, k = Math.max(0, t - .45) / .55 * .92; return [sd * (Math.cos(a) * m + Math.cos(b) * k) * sc - .10 * t * t, (Math.sin(a) * m + Math.sin(b) * k) * sc]; }); };
    line(wing(-1, .86), [.17, .20, .17, .12, .07, .02], .72); line([[-.42, -.03], [-.12, .02], [.20, .03], [.46, .05]], [.05, .14, .13, .03], 1); line(wing(1, 1), [.17, .20, .17, .12, .07, .02], 1); return n;
  }
  let ground, waves, night, nightAt = -9, nightK = '', fore, skin, stamp, isle, plate, sm, swum = 0, spots = { mill: [1628, 414], smoke: [955, 400] }, S, due = [0, 0, 0, 0], fresh = [1, 1, 1, 1], front = [-9, -9, -9, -9], hop = [0, 0, 0, 0], hv = [0, 0, 0, 0], water = [], tapSeen = -99, puffAt = -99, sink = 0, sinkv = 0;
  const SW = 2048, SH = 614, ISLE = [.155, .655];         // the painted strips, and the stretch of its back they stand on

  // the flukes, along the span: where the front edge runs, and the back one with its notch and the nicks of a long life
  const LEAD = a => .866 + .040 * (1 - Math.exp(-a * 9)) + .178 * Math.pow(a, 1.55), TRAIL = a => a > .995 ? LEAD(a) + .001 : Math.max(LEAD(a) + .001, 1.004 + .042 - .018 * Math.min(1, a * 3) - .016 * Math.exp(-a * 16) + .050 * Math.sin(Math.PI * Math.pow(a, .85)) + .049 * a * a - .010 * Math.exp(-(((a - .43) / .022) ** 2)) - .007 * Math.exp(-(((a - .72) / .016) ** 2)));

  function build(k) {
    const out = [], tri = (a, b, c) => out.push(...a, ...b, ...c);
    const seg = {}, mark = n => { seg[n] = [out.length / 10, 0]; return () => { seg[n][1] = out.length / 10 - seg[n][0]; }; };
    // vertex: x y z (body lengths), normal, s, around, part, edge
    const NS = 92, NA = 40;
    let end = mark('body');
    const slim = s => { const q = Math.max(0, Math.min(1, (s - .59) / .28)); const cap = s > .862 ? Math.sqrt(Math.max(.01, 1 - ((s - .862) / .022) ** 2)) : 1; return prof(s).map((v, i) => v * cap * (1 - q * q * (3 - 2 * q) * (i ? .42 : .29))); };   /* it narrows into the root of the flukes */
    const ring = i => { const s = Math.pow(i / NS, 1.7), [t, b, w] = slim(s), row = []; const e = .004, A = slim(Math.max(0, s - e)), B = slim(Math.min(1, s + e)), dx = Math.min(1, s + e) - Math.max(0, s - e);
      for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), h = c > 0 ? t : -b, pw = v => Math.sign(v) * Math.pow(Math.abs(v), .92);
        const y = pw(c) * h, z = pw(d) * w, hs = c > 0 ? (B[0] - A[0]) / dx : -(B[1] - A[1]) / dx, ws = (B[2] - A[2]) / dx;
        let ny = c / h, nz = d / w, l = Math.hypot(ny, nz); ny /= l; nz /= l; const nx = -(ny * c * hs + nz * d * ws); l = Math.hypot(nx, ny, nz);
        row.push([s, y, z, nx / l, ny / l, nz / l, s, a / (Math.PI * 2), 0, 0]); } return row; };
    let prev = ring(0);
    for (let i = 1; i <= NS; i++) { const r = ring(i); for (let j = 0; j < NA; j++) { tri(prev[j], r[j], prev[j + 1]); tri(prev[j + 1], r[j], r[j + 1]); } prev = r; }
    end();
    // the flukes: a wide flat crescent with a notch
    end = mark('fluke');
    const fl = (t, e) => { const a = Math.abs(t), lead = LEAD(a), ch = TRAIL(a) - lead; return [lead + ch * e, .010 * (1 - a) - .012 * a * a, t * .140, 0, 1, 0, 1, a, 1, e]; };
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
    const all = ['far', 'isle0', 'isle1', 'body', 'fluke', 'isle2', 'near'].flatMap(n => out.slice(seg[n][0] * 10, (seg[n][0] + seg[n][1]) * 10));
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
      shape([...p, ...Array.from({ length: 91 }, (_, i) => { const u = 1 - i / 90; return [u * SW, y0 - 2 + Math.min(1, env(u) * 1.05) * (26 + 14 * Math.sin(u * 61 + ph) * Math.sin(u * 23))]; })], 0); line(p.filter((_, i) => i > 3 && i < 87), 8);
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
    strip(2, () => { const g = land(92, 4, 26), at = u => g(u) + 8; for (const [u, h, q] of [[.07, 74, 1], [.115, 104, 0], [.205, 96, 1], [.90, 92, 1], [.855, 118, 0], [.94, 66, 0]]) (q ? round : pine)(u * SW, at(u), h);
      // a fence, a gate left open, somebody walking home with a lantern
      for (let u = .30; u < .47; u += .017) { const a = u * SW; line([[a, at(u) + 4], [a + rr(-3, 3), at(u) - 42]], 6.5); } for (const q of [32, 16]) line([.30, .34, .38, .42, .464].map(u => [u * SW, at(u) - q]), 5.5);
      for (let u = .60; u < .80; u += .022) { const c = u * SW, d = at(u); for (const q of [-9, 0, 9]) line([[c, d + 4], [c + q * 1.4, d - rr(20, 34)]], 5); } });
    return B.c;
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
    x.restore(); return B.c;
  }
  // where a point of the whale is on the screen; the same sums as the vertex shader, for the breath
  const DAY = paints({
    isha: { deep: '#0f2f5c', mid: '#1b4a80', pale: '#3f7fae', bone: '#f3ead2', lamp: '#ffc95c' }, fajr: { deep: '#2a3566', mid: '#4a5690', pale: '#9a8fb4', bone: '#f8ecdc', lamp: '#ffcf70' },
    sunrise: { deep: '#1d5470', mid: '#357f94', pale: '#8fb9ac', bone: '#fff3da', lamp: '#ffd98a' }, dhuhr: { deep: '#185a86', mid: '#2a7fac', pale: '#7fbccf', bone: '#fbf6e6', lamp: '#ffe09a' },
    asr: { deep: '#1f5566', mid: '#3d8088', pale: '#a5b98f', bone: '#fff1d0', lamp: '#ffd57c' }, maghrib: { deep: '#2c2f63', mid: '#5a4583', pale: '#c07a86', bone: '#ffeedb', lamp: '#ffc266' },
  }), tint = mixer(Object.fromEntries(Object.entries(DAY).map(([n, c]) => [n, { ...c, s0: c.deep.map(v => v * .8), s2: c.deep, face: c.bone.map(v => Math.min(1, v * 1.03)), low: c.bone.map(v => Math.min(1, v * 1.03)), shadow: c.deep.map(v => v * .52), foam: c.pale.map(v => .45 + .55 * v), mul: [1, 1, 1] }])));
  let pose = null;
  const POSE = `
uniform vec4 uW,uV,uFl;                                /* where it is and how long in px;  yaw, pitch, roll, stroke */
vec3 swim(vec3 p,float s,out float sl){float a=.0015+.0075*s*s,ph=uV.w-s*3.6,k=max(0.,(s-.50)/.50);sl=.015*s*sin(ph)-a*3.6*cos(ph)+uW.w*4.*k;p.y+=a*sin(ph)+uW.w*k*k;p.y+=(s-.45)*uFl.w;return p;}
/* the flukes hang on a hinge at the end of the spine: x lifts them, z turns them to us, y is how the tips trail */
vec3 hinge(vec3 p,float al,out float sl){vec3 b=swim(vec3(.885,0.,0.),.885,sl),d=vec3(p.x-.885,p.y-al*al*uFl.y,p.z);float c=cos(uFl.z),s=sin(uFl.z);d=vec3(d.x*c+d.z*s,d.y,-d.x*s+d.z*c);float a=atan(sl)+uFl.x;c=cos(a);s=sin(a);return b+vec3(d.x*c-d.y*s,d.x*s+d.y*c,d.z);}
vec3 turnW(vec3 p){float c=cos(uV.z),s=sin(uV.z);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(uV.x);s=sin(uV.x);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);c=cos(uV.y);s=sin(uV.y);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
`;
  const where = (x, y, z, al = -1) => { const { W, V, fl } = pose, a = .0015 + .0075 * Math.min(x, .885) ** 2; let c0, s0;
    if (al >= 0) { const X = .885, k = (X - .5) / .5, by = a * Math.sin(V[3] - X * 3.6) + W[3] * k * k + (X - .45) * fl[3], an = Math.atan(.015 * X * Math.sin(V[3] - X * 3.6) - a * 3.6 * Math.cos(V[3] - X * 3.6) + W[3] * 4 * k) + fl[0]; let dx = x - X; const dy = y - al * al * fl[1]; c0 = Math.cos(fl[2]); s0 = Math.sin(fl[2]); [dx, z] = [dx * c0 + z * s0, -dx * s0 + z * c0]; c0 = Math.cos(an); s0 = Math.sin(an); x = X + dx * c0 - dy * s0; y = by + dx * s0 + dy * c0; }
    else { const k_ = Math.max(0, (x - .5) / .5); y += a * Math.sin(V[3] - x * 3.6) + W[3] * k_ * k_ + (x - .45) * fl[3]; }
    let px = x - .45, c = Math.cos(V[2]), s = Math.sin(V[2]); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(V[0]); s = Math.sin(V[0]); [px, z] = [px * c + z * s, -px * s + z * c]; c = Math.cos(V[1]); s = Math.sin(V[1]); [y, z] = [y * c - z * s, y * s + z * c]; const k = 1 / (1 - z * .55); return [W[0] - px * W[2] * k, W[1] + y * W[2] * k]; };

  return {
    font: '700 $px "Aref Ruqaa"', gap: .10, colonGap: .42, morphTime: .01, stagger: 0, sharp: 1.75,
    colon(x, cx, cy, h) { for (const s of [-1, 1]) { x.save(); x.translate(cx, cy + s * h * .18); x.rotate(.70); const r = h * .062; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); } },   // a broad nib's dots
    digits(k, d, s, old, clock) { due = old === null ? [0, 0, 0, 0] : clock.changed.slice(); fresh = due.map(c => c ? 0 : 1); front = [-9, -9, -9, -9]; },
    init(k) {
      S = stage(k);
      ground = k.quad(CUT + `out vec4 o;uniform vec3 uMoon;
void main(){
  vec2 px=gl_FragCoord.xy,p=px/uRes.y,q=(px-uBox.xy)/uBox.z;float K=uRes.y/620.,H=uRes.y;
  /* the night: level cuts, closer and wider toward the sea, with long clouds left in them; round the moon they turn to rings */
  float x=p.x+uAt.x*.10,cl=noise(vec2(x*1.3,p.y*5.5))*.62+noise(vec2(x*3.4+5.,p.y*13.))*.38,glow_=smoothstep(.95,.26,p.y);
  vec3 c=mix(deep,mid,smoothstep(1.,.25,p.y));c=mix(c,pale,.34*smoothstep(.60,.20,p.y));
  float n=px.y/(7.2*K)+.55*sin(x*2.1)+.30*noise(vec2(x*3.,p.y*2.))+3.4*sign(q.y)*(1.-exp(-abs(q.y)*5.))*exp(-q.x*q.x*.13);
  /* every cut stops where the hand stopped, some close to the figures, some far off, and each runs out to a point */
  float id0=floor(n),sd=h1(id0*1.7+step(0.,q.x)*31.);vec2 dl=max(abs(q)-vec2(uSpan.x*(.415+.20*sd*sd),.52),0.);float calm=smoothstep(.0,.30+.5*h1(id0+4.),length(dl));
  float t=(.10+.44*glow_*glow_+.55*smoothstep(.50,.72,cl))*calm;float ink=lift(n,min(t,.60)*.82,x*9.,.30);
  float r=length(p-uMoon.xy)/uMoon.z,mr=smoothstep(3.6,1.3,r);float ring=cut(r*uMoon.z*H/(7.2*K),.62*mr*mr*(.4+.6*mix(.25,1.,calm)),atan(p.y-uMoon.y,p.x-uMoon.x)*7.);ink=max(ink*smoothstep(3.1,4.3,r),ring*smoothstep(3.5,3.1,r));ink*=smoothstep(1.16,1.24,r);
  /* stars: a few, each three strokes of the point */
  vec2 g=p*9.,id=floor(g),h=hash2(id+31.);if(hash(id+8.)>.70){vec2 f=(fract(g)-.25-.5*h)/9.*H;f=rot(h.x*3.)*f;float l=length(f),R=(4.+6.*h.y*h.y)*K*(.88+.12*sin(uT*(.5+h.x)+h.y*20.)),a=mod(atan(f.y,f.x),1.0472)-.5236,w=1.25*K*(1.-l/R);float st=smoothstep(w+.6,w-.4,l*abs(sin(a)))*step(l,R);vec2 sc=(id+.25+.5*h)/9.;float keep=step(.16,length(max(abs((sc*uRes.y-uBox.xy)/uBox.z)-vec2(uSpan.x*.43,.52),0.)))*step(4.,length(sc-uMoon.xy)/uMoon.z)*step(.47,sc.y);ink=mix(ink,st,smoothstep(R+4.*K,R+1.*K,l)*keep);}
  c=mix(c,mix(pale,BONE,.72),ink*.92);
  o=vec4(c,1.);}`); night = k.target(1);
      waves = k.quad(CUT + `out vec4 o;uniform sampler2D uP;
void main(){vec2 px=gl_FragCoord.xy,p=px/uRes.y;vec4 c=vec4(0.);                                             /* the nearest row first, and no more of them than can be seen */
  if(p.y<.37)for(int i=2;i>=0;i--){float fi=float(i);vec4 w=row(p,fi,.292-.050*fi,.050,(6.4+.7*fi),.7-.15*fi);float a=min(w.a,1.)*(1.-c.a);c+=vec4(w.rgb*a,a);if(w.a>1.5)break;}
  o=vec4(fade(c.rgb+texelFetch(uP,ivec2(px),0).rgb*(1.-c.a),px),1.);}`);
      fore = k.quad(CUT + `out vec4 o;void main(){vec2 px=gl_FragCoord.xy,p=px/uRes.y;if(p.y>.22)discard;vec4 c=vec4(0.);
  for(int i=2;i>=0;i--){float fi=float(i);vec4 w=row(p,fi+3.,.088-.052*fi,.052,(8.+1.1*fi),1.);float a=min(w.a,1.)*(1.-c.a);c+=vec4(w.rgb*a,a);if(w.a>1.5)break;}
  if(c.a<=0.)discard;o=vec4(fade(c.rgb/c.a,px)*c.a,c.a);}`);
      stamp = k.program(`#version 300 es
precision highp float;in vec2 a;uniform vec2 uRes;uniform vec4 uAtR;uniform vec4 uCut;uniform float uTilt,uTurnX;out vec2 v;
void main(){vec2 q=a*uAtR.zw;float c=cos(uTilt),s=sin(uTilt);v=uCut.xy+(vec2(a.x*uTurnX,-a.y)*.5+.5)*uCut.zw;gl_Position=vec4((uAtR.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c))/uRes*2.-1.,0.,1.);}`,
        CUT + `in vec2 v;out vec4 o;uniform sampler2D uP;uniform float uWl;void main(){vec2 fp=gl_FragCoord.xy;float K=uRes.y/620.;float wl=uWl+2.2*K*sin(fp.x/K*.11+uT*.9)+1.2*K*sin(fp.x/K*.27-uT);if(fp.y<wl)discard;vec4 t=texture(uP,v);if(t.a<.02)discard;
  vec3 c=mix(deep*.62,BONE,clamp(t.r,0.,1.));c=mix(c,LAMP*(.93+.07*sin(uT*2.1)),clamp(t.g-t.r,0.,1.));c=mix(c,BONE*.94,smoothstep(2.6*K,1.7*K,fp.y-wl)*step(0.,uWl));float a=smoothstep(.2,.7,t.a)*step(uRes.y,uRes.x*2.6);o=vec4(fade(c,fp)*a,a);}`);
      skin = k.program(`#version 300 es
precision highp float;in vec3 p;in vec3 n;in vec4 m;uniform vec2 uRes;uniform float uT,uIsl,uTip;out vec3 vN;out vec4 vM;out vec3 vP;` + POSE + `
void main(){vec3 q=p,N=n;float sl;float s=clamp(p.x,0.,1.3);
  if(m.z>1.5&&m.z<3.5){float t=m.x,f=(sin(uV.w*.5+.6)*.30-.42)*smoothstep(0.,.5,t);float c=cos(f),d=sin(f);vec2 r=vec2(q.y+.066,abs(q.z)-.066);r=vec2(r.x*c-r.y*d,r.x*d+r.y*c);q.y=r.x-.066;q.z=sign(q.z)*(r.y+.066);s=.24;}
  if(m.z>.5&&m.z<1.5)q=hinge(q,m.y,sl);else q=swim(q,s,sl);if(m.z>3.5)q.y+=(p.x-.38)*uTip;
  N.x-=sl*N.y;N=normalize(N);
  vP=p;q.x-=.45;q=turnW(q);vN=turnW(N);float k=1./(1.-q.z*.55);
  vM=m;vec2 xy=uW.xy+vec2(-q.x,q.y)*uW.z*k;gl_Position=vec4(xy/uRes*2.-1.,0.,1.);if(m.z>3.5&&uIsl<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
        CUT + `in vec3 vN;in vec4 vM;in vec3 vP;out vec4 o;uniform vec4 uW;uniform sampler2D uP;uniform float uSing;uniform vec4 uSpot;
void main(){
  vec2 px=gl_FragCoord.xy;float part=vM.z,K=uRes.y/620.,ink=0.;
  if(part>3.5){                                                                     /* the village */
    float row=floor(vM.y*3.-.0001);vec2 s=vec2(vM.x*${SW}.,(vM.y*3.-row)*${SH}.);
    vec4 t=texture(uP,vM.xy);t.a*=smoothstep(.995,.97,vM.w);float fl=.92+.08*sin(uT*4.+floor(vM.x*24.)*9.)*sin(uT*2.3+vM.x*20.);vec3 c=mix(mix(deep*.62,BONE,clamp(t.r,0.,1.)),LAMP*fl,clamp(t.g-t.r,0.,1.));
    if(row<.5){vec2 d=rot(uT*.45)*(s-uSpot.xy);float w=0.,cv=0.;for(int i=0;i<4;i++){d=vec2(-d.y,d.x);float in_=step(20.,d.x)*step(d.x,98.);w=max(w,smoothstep(5.5,3.,abs(d.y))*step(0.,d.x)*step(d.x,102.));
        w=max(w,in_*step(0.,d.y)*max(smoothstep(4.5,2.5,abs(d.y-25.)),step(d.y,25.)*smoothstep(4.5,2.5,abs(mod(d.x,19.5)-9.7))));cv=max(cv,step(14.,d.x)*step(d.x,102.)*step(-6.,d.y)*step(d.y,29.));}
      float hub=length(s-uSpot.xy);w=max(w,smoothstep(12.,9.,hub));cv=max(cv,step(hub,13.));c=mix(c,mix(deep*.62,BONE,w),cv);t.a=max(t.a,cv);}
    else if(row<1.5){float h=uSpot.w-s.y;if(h>0.&&h<190.){float g=h/190.,u=s.x-uSpot.z-h*.32-sin(h*.055-uT*1.3)*(4.+24.*g);float l=smoothstep(6.*(1.-g)+3.,3.*(1.-g)+1.,abs(u))*step(.10,fract(h*.009-uT*.07))*smoothstep(1.,.75,g);c=mix(c,BONE,l);t.a=max(t.a,l);}}
    else{float tr=abs(fract(uT/300.+.18)*2.-1.),dirx=fract(uT/300.+.18)<.5?-1.:1.,u=.20+.62*tr,g=614.-30.-92.*pow(sin(3.14159*u),.6)*(.62+.25*sin(u*9.+4.)+.13*sin(u*23.+8.));
      vec2 q=(s-vec2(u*2048.,g+12.))*vec2(dirx,-1.)/1.4;if(abs(q.x)<60.&&q.y>-8.&&q.y<100.){q.x-=q.y*.10;float st=sin(uT*4.6),b;
        vec2 h0=vec2(0.,30.),f1=vec2(13.*st,0.),f2=vec2(-13.*st,0.);
        #define SEG(p,a,b) length((p)-(a)-((b)-(a))*clamp(dot((p)-(a),(b)-(a))/dot((b)-(a),(b)-(a)),0.,1.))
        float legs=min(SEG(q,h0,f1),SEG(q,h0,f2))-3.6,coat=max(SEG(q,vec2(0.,30.),vec2(0.,56.))-9.+(q.y-30.)*.12,24.-q.y),head=length(q-vec2(3.,71.))-7.5,hat=SEG(q,vec2(-8.,77.),vec2(14.,78.))-2.6,arm=SEG(q,vec2(2.,54.),vec2(25.,46.))-3.,lan=max(abs(q.x-27.)-5.5,abs(q.y-34.)-7.5);
        b=min(min(min(legs,coat),min(head,hat)),arm);float w=smoothstep(1.2,-1.2,b)*(1.-smoothstep(.5,2.,q.x-1.)*step(coat,-1.5)*.0),y=smoothstep(1.2,-1.2,lan);float cv=smoothstep(15.,12.,min(b,lan));
        c=mix(c,max(mix(deep*.62,BONE,w),LAMP*y),cv);t.a=max(t.a,cv);}}
    if(t.a<.02)discard;float a=smoothstep(.15,.75,t.a);o=vec4(fade(c,px)*a,a);return;}
  vec3 N=normalize(vN);float s=vM.x,ar=vM.y,face=abs(N.z),N0=uW.z/(6.3*K);                                 /* cuts keep the same spacing whatever the beast's size */
  float lit=max(0.,dot(N,normalize(vec3(-.52,.74,.42))));
  float ph=fract(uT*.085)*1.9-.35,wave=exp(-pow((s-ph)*7.,2.))+1.6*exp(-pow((s-uSing*.42+.1)*6.,2.))*step(0.,uSing)*step(uSing,4.);
  if(part<.5){if(gl_FrontFacing||s>.888)discard;
    float th=abs(ar*2.-1.);                                                         /* 1 along the back, 0 under the belly */
    /* cuts run round the body like the hoops of a barrel, and swell where the moon is on them */
    float mot=noise(vec2(s*26.,ar*20.)),tone=1.02*pow(lit,.95)*(.84+.28*mot)-.06*smoothstep(.35,.0,th)+.10;tone*=smoothstep(.02,.14,tone);
    float worn=smoothstep(.62,.80,noise(vec2(s*13.+4.,ar*11.)));tone*=1.-.28*worn;tone=min(tone*(.80+.36*noise(vec2(s*70.,8.))),.90);
    vec2 ey=vec2(s-.126,vP.y+.015);float bend=.9*(N0/150.)*4.*exp(-dot(ey,ey)*2600.)*sign(ey.x)*step(vP.z,1.);
    ink=cut(s*N0*.92+bend+1.1*noise(vec2(ar*7.,s*5.))+1.5*noise(vec2(s*34.,6.))+.6*cos(ar*TAU)*.6,tone,ar*46.);
    ink*=mix(1.,.55+.45*smoothstep(.30,.42,noise(vec2(s*19.,3.))),step(.16,s));                                       /* the hand works in runs, and rests */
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
    for(int i=0;i<9;i++){float fi=float(i),g3=h1(fi*3.1+2.);vec2 c=i<6?vec2(.040+.0075*fi+.004*h1(fi+1.),.026+.013*h1(fi+5.)-.0009*fi):vec2(.082+.011*(fi-6.),.004+.012*h1(fi+4.)),z=vec2(s,vP.y)-c;float l=length(z*vec2(1.,.80+.45*h1(fi+2.)))*(1.+.16*sin(atan(z.y,z.x)*3.+fi)),R=.0019+.0042*g3*g3,gp=max(step(.30,noise(vec2(atan(z.y,z.x)*1.6+fi*3.,2.))),.0);ink=mix(ink,max(smoothstep(ea*1.6,ea*.5,abs(l-R))*gp,smoothstep(ea*1.3,ea*.2,l-R*.26)),smoothstep(R+ea*4.,R+ea*2.6,l)*big);}      /* an old crust of barnacles */
    {float hv=1.9+1.5*noise(vec2(s*9.,3.))*(1.-und);ink=max(ink,smoothstep(hv*ga+.05,(hv-1.5)*ga+.05,face)*(1.-smoothstep(.80,.855,s))*.98*mix(1.,.80+.20*noise(vec2(s*31.,9.)),und));}                                    /* its outline */
  }else{
    float e=vM.w,t=part<1.5?ar:s,ed=min(e,1.-e),de=fwidth(e),n=part<1.5?15.*t/(e+.26):e*9.+1.5*t;
    float tone=part<1.5?.66*smoothstep(.16+.30*h1(floor(n)+2.),.85,e)*smoothstep(.95,.40,t+.25*(h1(floor(n))-.5))*(.45+.75*h1(floor(n)+5.)):(part>2.5?.16+.55*smoothstep(.2,1.,e):.10);
    ink=cut(n+.4*noise(vec2(t*9.,e*4.)),tone,(part<1.5?e:t)*22.)*step(part<1.5?fwidth(n):de*11.,.75);
    if(part<1.5){float fn=(t+.10)*24./(1.+1.3*e)+.7*noise(vec2(t*6.,e*3.));fn/=exp2(ceil(max(0.,log2(fwidth(fn)/.26))));float far_=step(vP.z,0.);ink=cut(fn,(.10+.74*smoothstep(.10,.95,e)*(.62+.5*h1(floor(fn)+3.)))*(1.-.34*far_)*smoothstep(.0,.12,t+.10*e),e*20.);ink=max(ink,smoothstep(de*2.3,de*1.1,e));ink=max(ink,smoothstep(de*(2.9-1.7*t),de*(1.7-1.2*t),1.-e));}else{ink=max(ink,smoothstep(de*2.1,de*1.1,ed));ink=max(ink,smoothstep(fwidth(t)*2.,fwidth(t),1.-t));}
    if(part<1.5){ink*=smoothstep(.03,.13,t+.07*e);}
  }
  if(part>.5&&part<1.5)lit=.12;
  vec3 body_=mix(deep*.70,mix(mid,pale,.62),smoothstep(.0,.95,lit+.12*smoothstep(.35,.9,face)*step(part,.5)));vec3 c=mix(body_,BONE,ink*(part>.5&&part<1.5?.96:.72+.28*smoothstep(.1,.6,lit)));o=vec4(fade(c,px),1.);}`, ['p', 'n', 'm']);

      PF = k.program(`#version 300 es
precision highp float;in vec2 a;in vec2 b;in vec3 c;out vec2 v;out vec3 w;uniform vec2 uRes;void main(){v=b;w=c;gl_Position=vec4(a*uRes.y/uRes*2.-1.,0.,1.);}`, CUT + `in vec2 v;in vec3 w;out vec4 o;
void main(){float K=uRes.y/620.,sd=w.x,u=w.y,px=1./(w.z*uRes.y),an=atan(v.y,v.x),r=length(v);
  float R=.74+.16*abs(sin(an*2.5+sd))+.07*abs(sin(an*5.5+sd*3.))+.05*noise(v*3.+sd)-.30*smoothstep(.72,1.,u);float d=r-R;if(d>px)discard;
  float gone=smoothstep(.36,1.,u);
  vec2 q=v-vec2(-.34,.46);float lit=smoothstep(1.55,.10,length(q)),ph=(length((v-vec2(.62+.35*h1(sd),-.70-.3*h1(sd+3.)))*vec2(1.,1.10))+.05*noise(v*4.+sd))/((5.2+2.2*h1(sd+7.))*K*px);   /* the cuts lie along the lit rim, never round a middle */
  /* it thins as an engraver would thin it: the dark between the cuts opens first, then each cut goes fine and breaks up */
  float id=floor(ph),on=smoothstep(gone*1.15-.16,gone*1.15+.02,noise(vec2(an*2.2+id*1.7,id*2.3+sd))),tone=(.14+.62*lit+.75*smoothstep(.50,.92,lit))*(1.-.86*gone)*(.75+.5*noise(v*3.7+sd*2.))*on,ink=cut(ph,tone,an*5.),cover=cut(ph,mix(1.6,tone*1.5,smoothstep(0.,.42,gone)),an*5.);
  float ed=smoothstep(2.3*K*px,1.1*K*px,-d)*step(.25,noise(vec2(an*2.6+sd,3.)));ed*=smoothstep(.45,.10,gone);ink=max(ink,ed);cover=max(cover,ed);
  vec3 c=mix(mix(mid,pale,.18+.42*lit),BONE,ink*.96);float a=smoothstep(px,-px,d)*cover;o=vec4(fade(c,gl_FragCoord.xy)*a,a);}`, ['a', 'b', 'c']); puffs = k.mesh([['a', 2], ['b', 2], ['c', 3]], cb, true);
      WG = k.program(`#version 300 es
precision highp float;in vec2 a;in vec3 b;out vec3 v;uniform vec2 uRes;void main(){v=b;gl_Position=vec4(a*uRes.y/uRes*2.-1.,0.,1.);}`, `in vec3 v;out vec4 o;uniform vec3 bone,deep;void main(){float a=smoothstep(1.,.55,abs(v.x))*(1.-.8*panel(gl_FragCoord.xy));o=vec4(mix(deep*.5,bone,v.y)*a,a);}`, ['a', 'b']); wings = k.mesh([['a', 2], ['b', 3]], wb, true); if (!PF || !WG) throw new Error('breath');
      this.whale = build(k); sm = k.mesh([['a', 2]], new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
      // { const t = k.tex(0, 0, { mip: true }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); return t; };
      if (!ground || !waves || !fore || !stamp || !skin) throw new Error('leviathan'); return pictures(k, 'leviathan', ['isle', 'plate', 'bits']).then(T => { isle = T.isle; plate = T.plate; this.bits = T.bits; });
    },
    paint: () => ({ isle: paint(), plate: stamps(), bits: bits() }),
    enter() { tint.reset(); water = []; fresh = [1, 1, 1, 1]; front = [-9, -9, -9, -9]; hop = [0, 0, 0, 0]; hv = [0, 0, 0, 0]; },
    frame(k, f) {
      const h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), C = tint.at(k, f), A = f.W / h, tall = A < 1, F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], slot = i => F[0] + k.xs[i] * F[2], left = nowIn(), since = f.turn, U = tall ? .62 : 1;
      const want = left < 3 ? -.014 * k.smooth(3, 1.8, left) + .042 * k.smooth(1.2, .25, left) : since >= 0 && since < 1.1 ? -.026 : 0;   /* it settles, gathers, lifts its head, blows, and drops back */
      sinkv += ((want - sink) * 26 - sinkv * 6.5) * dt; sink += sinkv * dt;
      const stroke = t * .50 + .22 * Math.sin(t * .17); swum += dt * .040; const sec = left < 36 ? -left : 60 - left;
      /* the tail stays under. Twice a minute it comes up, slowly, hangs there running with water, and slides back */
      const rise = 3.5, top = 4.4, fall = 2.7, ev = [4.6, -24], up = s => { for (const a of ev) { const e = s - a; if (e <= 0 || e > 17) continue; if (e < rise) { const x = Math.pow(e / rise, 1.35); return x * x * (3 - 2 * x); } if (e < top) return 1; const x = (e - top) / fall; if (x < 1) return 1 - 1.15 * x * x; const q = e - top - fall; return (-.15 - 1.15 * q * Math.exp(-q * 2.2)) * (1 - k.smooth(3, 9, q)); } return 0; };
      const heave = Math.sin(t * .46), tail = s => { const l = up(s), m = up(s - .35), n = up(s - .7); return { l, B: -.150 + .262 * l, fl: [-.10 + .78 * Math.max(0, n) - 1.0 * (l - m) + 1.5 * Math.max(0, m - l), .018 + .24 * Math.max(-.35, l - m) + .035 * Math.max(0, n), .86 * Math.max(0, m), .045 * l] }; }, T0 = tail(sec), nod = since >= 0 && since < 5 ? -.058 * Math.exp(-Math.max(0, since - .25) * 2.1) * Math.cos(Math.max(0, since - .25) * 4.2) : left < 2.2 ? .022 * k.smooth(2.1, 1.3, left) * (1 - k.smooth(1.1, .6, left)) - .058 * k.smooth(1.0, .05, left) : 0, lift = T0.l, lv = (lift - up(sec - .12)) / .12, B_ = T0.B; T0.fl[3] += nod;
      const L = (tall ? A * 1.75 : Math.min(f.W / h * .74, 1.64) * (1 - .18 * pk)) * h, me = { W: [0, h * ((tall ? .235 : .185) + .008 * heave + sink), L, B_], V: [.34 + .05 * Math.sin(t * .061), .20 + .018 * Math.sin(t * .46 - 1.1), .010 * Math.sin(t * .46 - .7) - .022 * lift - sink * .5, stroke], fl: T0.fl };
      pose = me; me.W[0] = slot(3) * h - where(.142, .058, 0)[0]; { const top = where(.435, .165, 0)[1], cap = f.box[1] - f.box[2] * .565; if (top > cap) me.W[1] -= top - cap; }
      const hole = where(.142, .056, 0).map(v => v / h), at_ = [swum, 0], moon = tall ? [A * .80, k.mix(.895, .945, pk), k.mix(.050, .030, pk)] : [k.mix(.20, .085, pk), k.mix(.80, .87, pk), k.mix(.098, .062, pk)], bow = [where(.004, -.03, 0)[0] / h, where(.90, 0, 0)[0] / h];
      /* where the beast breaks the water behind: the last of its belly that is still under */
      const WL = .112; let brk = .93; if (!tall) for (let s = .93; s > .40; s -= .01) { if (where(s, prof(s)[1] * .8, 0)[1] / h < WL) { brk = s; break; } }
      let hit = 0, ring = -1, lip = 0; if (!tall) for (const a of ev) { const q = sec - a - top - fall * .84; lip = Math.max(lip, k.smooth(0, .75, q) * (1 - k.smooth(.9, 2.6, q))); } for (const a of ev) { const e = sec - a, q = e - top - fall * .86; if (q > 0 && q < 5) ring = q; if (e > .3 && e < 11) hit = Math.max(hit, k.smooth(.3, 1.1, e) * (1 - k.smooth(top + fall + .8, top + fall + 3.4, e))); }
      const sea = tall ? [0, 0, 0, 0] : [where(brk, 0, 0)[0] / h, hit, k.clamp(lv * .040, -.034, .020) * (lift > -.3 ? 1 : 0), lip], swell = [since >= 0 && since < 4 ? 1.1 * k.smooth(0, .5, since) * Math.exp(-since * .9) : .45 * Math.max(0, lift), ring], use = (p, v) => k.use(p, { ...C, uSea: sea, uSwell: swell, uAt: at_, uBow: [Math.max(...bow), Math.min(...bow)], ...v });
      k.blend(null); const nk = [f.W, f.H, ...moon.map(v => v.toFixed(4)), ...f.box.map(v => v.toFixed(1))].join(); if (t - nightAt > .10 || nk !== nightK) { nightAt = t; nightK = nk; k.into(night); use(ground, { uMoon: moon }); k.fill(); }
      k.into(null); use(waves, { uP: night.t }); k.fill(); k.blend('over'); if (f.dim < .995) {
      const print = (r, cut, tilt, turn, wl = -99) => { use(stamp, { uP: plate, uAtR: r, uCut: cut, uTilt: tilt, uTurnX: turn, uWl: wl }); sm.draw(); };
      print([moon[0] * h, moon[1] * h, moon[2] * 1.32 * h, moon[2] * 1.32 * h], [0, 0, .5, 1], .05 * Math.sin(t * .09) - .10, 1);
      if (!tall && pk < .98) { const bs = h * .072, by = .285 + .008 * Math.sin(t * .8); print([(A - .115 + pk * .4 + .010 * Math.sin(t * .05)) * h, by * h, bs, bs], [.5, 0, .5, 1], .06 * Math.sin(t * .8 + .9), -1, by * h - .56 * bs); }
      use(skin, { uTip: .030 * (up(sec - .3) - .25 * lv), uFl: me.fl, uW: me.W, uV: me.V, uP: isle, uSing: since >= 0 && since < 8 ? since : -1, uSpot: [...spots.mill, ...spots.smoke], uIsl: 1 }); this.whale.draw();
      /* ---------- the breath: it goes up as one, breaks against the cold, and is a cloud. The figure that is due is lost in it, and when it thins it is the next ---------- */
      const G = 1.35, full = since >= 0 && since < 9, B = this.bits, list = [3, 2, 1, 0].filter(i => due[i]), clouds = [];
      const breathe = (e, n, size, spots) => { if (e < 0 || e > 6) return; for (let i = 0; i < n; i++) { const r1 = r_(i * 3.1), r2 = r_(i * 7.7 + 1), r3 = r_(i * 5.3 + 2), stem = spots.length > 0 && i % 5 === 4, b = (stem ? .36 + .50 * r1 : r1 * .42) * size, a = e - b - (spots.length ? .10 : 0); if (a < 0) continue; const m = spots.length ? i % spots.length : 0, one = spots.length === 1, goal = spots.length ? slot(spots[m]) + (r2 - .5 + (one ? .05 : 0)) * .62 * F[2] : hole[0] + (r2 - .5) * .10 * size, gy = stem ? hole[1] + (F[1] - .2 * F[2] - hole[1]) * (.35 + .5 * r3) : spots.length ? F[1] + (r3 - .52) * .98 * F[2] : hole[1] + (.10 + .10 * r3) * size, x1 = spots.length ? slot(3) + (r2 - .5) * .45 * F[2] : goal, go = 1 - Math.exp(-a * (4.2 + r1 * 1.4)), life = stem ? .85 + .3 * r2 : spots.length ? 1.6 + .58 * m + 1.3 * r1 : 1.1 + r1 * .9, u = a / life; if (u >= 1) continue;
          if (stem && b > .62 * size) continue; const sl = k.smooth(.40, .75 + .55 * m, a), wind = one ? -.016 * a * a : -.030 * a * a - .02 * a, x = hole[0] + (x1 - hole[0]) * go * (.35 + .65 * go) + (goal - x1) * sl + wind, y = hole[1] + (gy - hole[1]) * go + .016 * a, rad = (.030 + (.085 + .050 * r3) * (1 - Math.exp(-a * 2.6))) * size * (stem ? .52 : spots.length ? F[2] / .37 : .62) * (1 + .10 * a); clouds.push([x, y, rad, i * 1.37 % 6.28, u, r2]); } };
      if (full) { breathe(since, 26 + 12 * (list.length - 1), 1, list); list.forEach((i, n) => { front[i] = -9; fresh[i] = since - .90 - n * .52 >= 0 ? 1 : 0; }); }
      else for (let i = 0; i < 4; i++) { front[i] = -9; fresh[i] = 1; }
      for (const a of [-39.5, -14, 19]) breathe(sec - a - (a < -30 && sec > 0 ? 60 : 0), 7, .42, []);
      breathe(t - puffAt, 9, .5, []);
      if (sec > 0 && sec < 1) for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) water.push({ x: hole[0], y: hole[1], vx: rnd(-.14, .10), vy: rnd(.5, .95), s: rnd(.005, .010) * U, t });
      for (let i = 0; i < 4; i++) { hv[i] += (-70 * hop[i] - 7.5 * hv[i]) * dt; hop[i] += hv[i] * dt; }
      /* ---------- water running off the tail. A thread of it is every drop that left one point of the edge, each fallen for as long as it has been gone ---------- */
      let wn = 0; const nicks = [], thread = (P, W, lit) => { for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l; if (W[i] + W[i + 1] < .0004 || wn > wb.length - 1600) continue; for (const [x, y, w, g] of [[ax, ay, W[i], -1], [ax, ay, W[i], 1], [bx, by, W[i + 1], -1], [ax, ay, W[i], 1], [bx, by, W[i + 1], -1], [bx, by, W[i + 1], 1]]) { wb[wn++] = x + nx * w * g; wb[wn++] = y + ny * w * g; wb[wn++] = g; wb[wn++] = lit; wb[wn++] = 0; } } };
      if (!tall) for (const a of ev) { const e = sec - a; if (e < .3 || e > 9) continue; const sheet_ = 1 + 1.7 * Math.exp(-Math.max(0, e - 1.9) * 1.6);   /* first it comes off in tongues, then it is threads */
        const N = 12, dT = .036, poses = Array.from({ length: N }, (_, i) => { const T = tail(sec - i * dT); return { ...me, W: [me.W[0], me.W[1], me.W[2], T.B], fl: T.fl }; });
        for (let j = 0; j < 13; j++) { const r1 = r_(j * 2.3 + 1), r2 = r_(j * 5.1 + 3), belly = j > 8, z = belly ? 0 : [-.93, -.62, -.40, -.10, .16, .38, .47, .74, .97][j], az = Math.abs(z), s = belly ? .64 + (j - 9) * .068 : TRAIL(az), P = [], W = [];
          for (let i = 0; i < N; i++) { const q = i * dT, e0 = e - q, flow = k.smooth(1.1 + .5 * r1, 1.7 + .5 * r1, e0) * (Math.exp(-Math.max(0, e0 - 2.6) * (belly ? 1.5 : .95)) * (1.1 + r2)), broken = k.smooth(.42, .56, k.clamp(flow, 0, 1) * .72 + .5 * (Math.sin(e0 * (17 + 9 * r1) + j * 2.1) * .5 + .5) * Math.min(1, flow * 3)); pose = poses[i]; const [x, y] = belly ? where(s, prof(s)[1] * .96, 0) : where(s, 0, z * .140, az); let Y = y / h - .5 * G * q * q; if (Y < WL && P.length && P[P.length - 1][1] > WL && W[W.length - 1] > .0008) nicks.push([x / h, WL]); P.push([x / h - .02 * q, Y]); W.push(y / h > WL && Y > WL - .01 ? k.smooth(WL - .01, WL + .035, Y) * (belly ? .0056 : .0062) * Math.min(1, flow) * broken * (.22 + 1.25 * r2 * r2) * (belly ? 1 : sheet_) * Math.pow(Math.max(0, 1 - q / (N * dT * (.40 + .62 * r_(j * 9.7)))), .6) * Math.min(1, .5 + q * 7) : 0); }
          thread(P, W, 1); }
        pose = me; }
      /* the blow itself: tight, fast strokes from the hole, that only billow once they are up */
      const jet = (e, len, size) => { if (e < 0 || e > len + .5) return; for (let j = 0; j < 9; j++) { const a = (j / 8 - .5) * .34 + .05 * (r_(j) - .5), v = (1.05 + .5 * r_(j + 5)) * (1 - 1.1 * Math.abs(j / 8 - .5)), P = [], W = []; for (let i = 0; i < 10; i++) { const q = i * .034, e0 = e - q, d = v * size * (1 - Math.exp(-q * 5)) / 2.6; P.push([hole[0] + (j / 8 - .5) * .012 * size + Math.sin(a) * d * (1 + q * 2), hole[1] - .006 + Math.cos(a) * d]); W.push(e0 > 0 && e0 < len ? size * (.0026 + .012 * q) * k.smooth(0, .06, e0) * k.smooth(len, len - .12, e0) * (i === 9 ? 0 : 1) : 0); } thread(P, W, j % 3 === 1 ? .45 : 1); } };
      if (full) jet(since, .55, 1); for (const a of [-39.5, -14, 19]) jet(sec - a, .34, .45); jet(t - puffAt, .34, .5);
      if (lv < -.35 && lift < .35 && lift > -.32) if (Math.random() < dt * 14) water.push({ x: sea[0] + rnd(-.06, .06), y: WL, vx: rnd(-.12, .12), vy: rnd(.18, .46), s: rnd(.005, .015) * U, t });
      for (const [x, y] of nicks) thread([[x - .012, y - .002], [x, y + .001], [x + .012, y - .002]], [0, .0022, 0], 1);
      S.colours(C); if (wn) { wings.set(wb.subarray(0, wn), wn / 5); k.use(WG, { ...C }); wings.draw(k.gl.TRIANGLES); }
      /* ---------- the gulls live in the church tower. The breath puts them up; they go round once, wide, and come home one at a time ---------- */
      { let n = 0; const seat = i => where(.155 + .5 * (.556 + .004 * (i % 3 - 1)), .128, 0).map(v => v / h), sB = left < 36 ? sec + 60 : sec; for (let i = 0; i < 6; i++) { const t0 = .14 + i * .09 + .05 * r_(i), D = 14 + i * 1.6 + 2 * r_(i + 4), u = (sB - t0) / D, [sx, sy] = seat(i); if (u <= 0 || u >= 1) continue;
          /* off behind the figures to the open sky over the ship, twice round, and home */
          const path = u => { const w = Math.pow(Math.sin(Math.PI * k.clamp(u, 0, 1)), .55), a = 2.4 + u * TAU * 2 + i * 1.05, sp = 1 + .16 * i; return [k.mix(sx, A * (.885 + .012 * (i % 3)) + .15 * sp * Math.cos(a), w), k.mix(sy, .60 + .05 * r_(i + 9) + .060 * sp * Math.sin(a), Math.pow(w, 6)) + .03 * w * (1 - w)]; };
          const [x, y] = path(u), [x2, y2] = path(u + .004), vx = x2 - x, climb = (y2 - y) / (Math.abs(vx) + .004), beat = k.clamp(climb * 1.6 + .35, .05, 1) * (.55 + .45 * Math.sin(t * .9 + i * 2)) + (u < .12 ? .6 : 0) + (u > .93 ? .7 : 0), fl = Math.sin(t * (11 + i * .7) + i * 2); n = gull(n, x, y, .027 * (.25 + .75 * k.smooth(0, .05, u) * k.smooth(1, .95, u)) * (1 + .18 * Math.sin(u * 12 + i)), k.clamp(beat, 0, 1) * fl, (k.clamp(climb * .35, -.5, .5) + .7 * k.smooth(.95, .995, u)) * Math.sign(vx), Math.sign(vx)); }
        if (n) { S.colours(C); wings.set(wb.subarray(0, n), n / 5); k.use(WG, { ...C }); wings.draw(k.gl.TRIANGLES); } }
      S.colours(C); S.figures(f, { uSq: [1, 1, 1, 1], uHop: hop, uNew: fresh, uFront: front, uFat: .013 });
      for (const q of water) { q.vy -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; } water = water.filter(q => t - q.t < 2.2 && q.y > .10); if (water.length > 110) water.splice(0, water.length - 110);
      for (const q of water) { const v = Math.hypot(q.vx, q.vy); S.quad(B, q.x, q.y, q.s * .62, q.s * (1.3 + v * 1.4), { cut: BIT(0), rot: Math.atan2(q.vy, q.vx) + (q.vy > 0 ? -1.57 : 1.57), mul: C.bone, sea: C.bone, fade: Math.min(1, (2.2 - (t - q.t)) * 2.5) }); }
      if (clouds.length) { let n = 0; clouds.sort((a, b) => b[4] - a[4]); for (const [x, y, r, sd, u, q] of clouds) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { const g_ = k.smooth(.30, 1, u), up_ = .75 * k.smooth(.16, .02, u); cb[n++] = x + (a - .55 * g_ * 1.7 / (1 + 1.7 * g_)) * r * 1.15 * (1 + 1.7 * g_); cb[n++] = y + b * r * 1.15 * (1 - .62 * g_ + up_); cb[n++] = a * 1.15; cb[n++] = b * 1.15; cb[n++] = sd; cb[n++] = u; cb[n++] = r; } puffs.set(cb.subarray(0, n), n / 7); use(PF, {}); puffs.draw(k.gl.TRIANGLES); if (full && list.length && list.length < 4) S.figures(f, { uSq: [1, 1, 1, 1], uHop: hop, uNew: fresh, uFront: front, uFat: .013, uOnly: due.map(c => c ? 0 : 1) }); }
      use(fore, {}); k.fillIn(0, 0, f.W, .225 * h);
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const x = f.tap[0] / h, y = f.tap[1] / h, i = [0, 1, 2, 3].find(i => Math.abs(x - slot(i)) < .36 * F[2] && Math.abs(y - F[1]) < .6 * F[2]); if (i !== undefined) hv[i] += .7; else { puffAt = t; sinkv += .10; } }
      } S.end();
    },
  };
})();
})();
