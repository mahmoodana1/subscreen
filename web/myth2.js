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
in vec2 v;in vec2 w;out vec4 o;uniform sampler2D uP;uniform vec3 sea,mul;uniform float uDeep,uFlat,uFade;uniform vec4 uCut;uniform float uBlink,uPulse;
void main(){vec2 g=slope(gl_FragCoord.xy/uRes);vec2 q=v+g*vec2(.03,.07);if(uPulse!=0.){vec2 z=v*512.-vec2(262.,285.);q-=z/512.*uPulse*exp(-dot(z,z)/5200.);}if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 t=textureGrad(uP,uCut.xy+q*uCut.zw,dFdx(v)*uCut.zw,dFdy(v)*uCut.zw);if(t.a<.01)discard;vec3 c=t.rgb/t.a;if(uBlink>.5){vec2 z=v*512.;float e=min(length(z-vec2(248.,343.)),length(z-vec2(210.7,275.)));c=mix(c,vec3(.62,.74,.27),step(e,12.5));}c*=mul;
  c=mix(c,sea,uDeep);float a=t.a*uFade;if(uFlat>0.){c=sea;a*=uFlat;}o=vec4(c*a,a);}`;
  const VEIL = `
out vec4 o;uniform vec3 cV,cW;void main(){float a=.955*smoothstep(0.,1.,uDim),b=.93*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy)+.30*(noise(gl_FragCoord.xy/uRes.y*vec2(5.,42.))-.5)*step(1.,uCalm.z));o=vec4(cV*a+cW*b*(1.-a),a+b*(1.-a));}`;
  const DAY = paints({
    isha: { deep: '#0a1626', mid: '#0e1e31', low: '#070f1c', weed: '#15303a', line: '#5f8ea0', moonc: '#f6edd0', crat: '#e2d3a4', ringl: '#9fc3c4', ringd: '#050b16', mul: [.92, .93, .98], leaf: [.55, .66, .72], moon: [1], sh: '#040914' },
    fajr: { deep: '#13263f', mid: '#1c3550', low: '#0d1b30', weed: '#234450', line: '#d9a994', moonc: '#fbe6cf', crat: '#eccbab', ringl: '#e8cdbb', ringd: '#0a1526', mul: [.94, .92, .98], leaf: [.68, .74, .82], moon: [.85], sh: '#081222' },
    sunrise: { deep: '#123c44', mid: '#1a4d50', low: '#0c2c36', weed: '#245a50', line: '#e8cf98', moonc: '#ffe7b0', crat: '#f7d087', ringl: '#efe0b4', ringd: '#08222b', mul: [1, .97, .92], leaf: [.85, .88, .78], moon: [0], sh: '#071d25' },
    dhuhr: { deep: '#11444c', mid: '#18585c', low: '#0b323b', weed: '#236658', line: '#bfe3d0', moonc: '#f8f6e2', crat: '#e4e6c4', ringl: '#d4eedf', ringd: '#07272f', mul: [1, 1, .97], leaf: [.92, .97, .86], moon: [0], sh: '#06212a' },
    asr: { deep: '#1c4640', mid: '#285a4a', low: '#123331', weed: '#3a6847', line: '#e9d79a', moonc: '#fbebbb', crat: '#f0d38f', ringl: '#efe2b2', ringd: '#0c2725', mul: [1.02, .97, .88], leaf: [.93, .90, .74], moon: [0], sh: '#0a211f' },
    maghrib: { deep: '#2a2146', mid: '#3b2a55', low: '#1b1633', weed: '#47345a', line: '#e79a7c', moonc: '#ffdcb4', crat: '#f3b98a', ringl: '#f0b9a0', ringd: '#130f26', mul: [1, .90, .92], leaf: [.72, .68, .78], moon: [.7], sh: '#100c20' },
  }), tint = mixer(DAY);

  const GW = 128, NS = 32, STEP = .007;
  let TH, still, stillAt = -9, T, wtex, GH = 58, hgt, vel, tmp, fishMesh, FL, SU, FI, VE, A = 2.2, fish = [], xs = [0, 0, 0, 0], tapSeen = -99, rain = 3, food = [], struck = [9, 9, 9, 9], caller = null, called = '';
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
    const lim = Math.max(.20, f.sp / (L * (goal ? .30 : .40))) * (1 + Math.min(.9, out * .7)); f.tr += (clampA(turn, -lim, lim) - f.tr) * Math.min(1, dt * (goal ? 2.4 : 1.3)); f.h += f.tr * dt;   // a big fish needs room to come about
    // a few beats, then a glide; a turn or an errand wants the tail as well
    if (t > f.push) { f.on = !f.on; f.push = t + (f.on ? rnd(1.4, 2.8) : rnd(1.8, 4.2)); }
    const work = Math.min(1.35, (f.on ? .80 : .08) + Math.abs(f.tr) * .5 + (hurry - 1) * .5); f.power += (work - f.power) * Math.min(1, dt * (work > f.power ? 2.4 : 1.1));
    f.sp += (f.v * (.50 + .95 * f.power) * Math.max(1, hurry * .85) - f.sp) * Math.min(1, dt * (f.power > .6 ? 1.3 : .45)); f.beat += dt * (.7 + 3.4 * f.power + Math.min(1, f.sp / L) * 5);
    f.x += Math.cos(f.h) * f.sp * dt; f.y += Math.sin(f.h) * f.sp * dt; const last = f.trail[0]; if (Math.hypot(f.x - last[0], f.y - last[1]) > STEP) { f.trail.unshift([f.x, f.y]); if (f.trail.length > 130) f.trail.length = 130; }
    f.dep += ((goal ? 0 : .40 + .34 * wav(t * .22, f.seed + 11)) - f.dep) * Math.min(1, dt * (goal ? .9 : .4));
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
    font: '400 $px "Yuji Syuku"', gap: .02, colonGap: .36, morphTime: 3.4, stagger: 0, sharp: 2,
    glyph(x, d, slot, cx, cy, h) { x.save(); x.translate(cx, cy); x.fillStyle = '#fff'; for (const S of Myth.hand.figures()[d]) for (const [a, b, w] of curve(S, false, 22)) { x.beginPath(); x.arc(a * h * 1.02, b * h * .94, h * (.026 + w * .40), 0, TAU); x.fill(); } x.restore(); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * h * .008, cy + s * h * .16, h * .046, h * .040, 0, 0, TAU); x.fill(); } },
    digits(k, d, s, old, clock) { xs = k.xs; if (old !== null) struck = clock.changed.map(c => c ? 1e-4 : 9); },
    async init(k) {
      const g = k.gl; FL = k.quad(FLOOR); TH = k.quad(THRU); still = k.target(1); SU = k.quad(SURF); FI = k.program(FISHV, FISH, ['a', 'b']); VE = k.quad(VEIL); if (!FL || !TH || !SU || !FI || !VE) throw new Error('suigetsu');
      fishMesh = k.mesh([['a', 2], ['b', 2]], new Float32Array(NS * 8), true); wtex = k.tex();
      T = await pictures(k, 'suigetsu', ['koi0', 'koi1', 'koi2', 'koi3', 'fins', 'pads', 'shade', 'bed', 'glints']); for (const n of ['bed', 'glints']) { g.bindTexture(g.TEXTURE_2D, T[n]); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT); }
    },
    paint: () => ({ koi0: carp(0), koi1: carp(1), koi2: carp(2), koi3: carp(3), bed: bed(), glints: glints(), fins: (() => { const [c, x] = sheet(384, 384); for (let i = 0; i < 4; i++) x.drawImage(fin(i), (i & 1) * 192, (i >> 1) * 192); return c; })(), pads: pads(), shade: shade() }),
    enter() { tint.reset(); fish = []; food = []; struck = [9, 9, 9, 9]; caller = null; called = ''; },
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
      if (t > rain) { rain = t + rnd(6, 14); touch(rnd(0, A), rnd(0, 1), .06, 1); }                              // a gnat, a bubble
      ripple(); if (dt > .02) ripple();
      g.bindTexture(g.TEXTURE_2D, wtex); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, GW, GH, 0, g.RED, g.FLOAT, hgt);
      /* ---------- drawing ---------- */
      const PADS = [[k.mix(A - .13, A * (A > 1 ? .9 : .86), pk), k.mix(.085, A > 1 ? -.18 : .05, pk), .27, 0, .3], [.085, k.mix(.06, .05, pk), .23, 1, -.4], [k.mix(A - .33, A * .66, pk), k.mix(.0, -.12, pk), .15, 2, 2.0], [.02, .27, .13, 2, 2.4]];
      const W = { uW: wtex }; k.blend(null); if (t - stillAt > .1 || still.w !== f.W || still.h !== f.H) { stillAt = t; k.into(still); k.use(FL, { uP: T.bed, deep: C.deep, mid: C.mid, low: C.low, weed: C.weed }); k.fill(); }
      k.into(null); k.use(TH, { ...W, uP: still.t }); k.fill(); k.blend('over');
      if (f.dim < .995) {
        const ONE = [0, 0, 1, 1], strip = (tex, data, n, md, o) => { k.use(FI, { ...W, uP: tex, sea: o.sea || C.deep, mul: o.mul || C.mul, uDeep: o.deep || 0, uFlat: o.flat || 0, uFade: o.fade ?? 1, uCut: o.cut || ONE, uBlink: o.blink || 0, uPulse: o.pulse || 0, uOff: o.off || [0, 0] }); fishMesh.set(data, n); fishMesh.draw(md); };
        for (const c of [...fish].sort((a, b) => b.dep - a.dep)) { const s = .016 + .034 * c.dep, cut = [(c.k & 1) * .5, (c.k >> 1) * .5, .5, .5], all = o => { strip(T.fins, c.fin, 12, g.TRIANGLES, { ...o, cut }); strip(T['koi' + c.k], c.rib, NS * 2, g.TRIANGLE_STRIP, o); }; all({ flat: .42, sea: C.sh, off: [s * .6, -s] }); all({ deep: .04 + .44 * c.dep }); }
        k.use(SU, { ...W, uL: T.glints, line: C.line, moonc: C.moonc, crat: C.crat, ringl: C.ringl, ringd: C.ringd, uHit: struck.map((s, i) => s < 8 ? s - (3 - i) * .16 : 9), uXs: xs, uText: [F[0], F[1] - .665 * F[2], 1.12 * F[2], .085 * F[2]], uMoon: [A < 1 ? A * .76 : k.mix(A - .20, .085, pk), A < 1 ? .905 : k.mix(.80, .905, pk), A < 1 ? .038 : k.mix(.082, .050, pk) * (C.moon[0] > .1 ? 1 : 0)] }); k.fill();
        const quadOf = (x, y, w, hh, a) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => { const X = (u - .5) * w, Y = (.5 - v) * hh; return [x + c * X - s * Y, y + s * X + c * Y, u, v]; }; return new Float32Array([...P(0, 0), ...P(1, 0), ...P(0, 1), ...P(1, 1)]); }, put = (tex, q, o) => strip(tex, q, 4, g.TRIANGLE_STRIP, o);
        for (const [x, y, z, c, a] of PADS) { const [gx, gy] = lean(x, y), r = a + .05 * Math.sin(t * .23 + x * 3) + gx * .35, Q = quadOf(x - gx * .12, y - gy * .12, z, z, r), cut = [(c & 1) * .5, (c >> 1) * .5, .5, .5]; put(T.pads, Q, { cut, flat: .5, sea: C.sh, off: [.008, -.014] }); put(T.pads, Q, { cut, mul: C.leaf, blink: !c && (t * .17 + x) % 1 > .96 ? 1 : 0, pulse: c ? 0 : .035 + .035 * Math.sin(t * 5.2 + x) * (.6 + .4 * Math.sin(t * .5)) }); }
        if (pk > .002 && A > 1) { const l = (f.panel[0] - f.panel[2]) / h - .30 + (1 - pk) * 1.1, Q = new Float32Array([l, 1.15, 0, 0, l + 1.30, 1.15, 1, 0, l, -.15, 0, 1, l + 1.30, -.15, 1, 1]); put(T.shade, Q, { flat: .5, sea: C.sh, off: [-.022, -.02] }); put(T.shade, Q, { mul: C.leaf }); }
      }
      k.use(VE, { cV: [.012, .022, .04], cW: C.low }); k.fill(); k.blend(null);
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
    font: '400 $px "Yuji Syuku"', gap: .13, colonGap: .46, morphTime: .01, stagger: 0, sharp: 2,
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
      k.use(VE, { cV: [.012, .035, .04], cW: C.h2 }); k.fill(); k.blend(null);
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
out vec4 o;uniform vec4 uXs,uSq,uHop,uNew,uFront;uniform vec3 face,low,shadow,foam;uniform float uFat;
float pick(vec4 v,float x){return x<0.?(x<-uBox.w?v.x:v.y):(x<uBox.w?v.z:v.w);}
float at(sampler2D s,vec2 q){vec2 u=vec2(q.x,-q.y)/uSpan+.5,e=vec2(.007,.0035)/uSpan;return .25*(texture(s,u+e).r+texture(s,u-e).r+texture(s,u+vec2(-e.y,e.x)).r+texture(s,u+vec2(e.y,-e.x)).r)+length(max(abs(q)-uSpan*.49,0.));}
float D(vec2 q,float x,out float f){float mid=step(abs(x),.20),c=pick(uXs,x),sy=mix(pick(uSq,x),1.,mid),sx=min(1.16,1./sqrt(sy));q.y-=mix(pick(uHop,x),0.,mid);
  q=vec2((q.x-c*(1.-mid))/sx+c*(1.-mid),(q.y+.5)/sy-.5);float w=pick(uFront,x);f=q.y-w-.022*sin(q.x*19.+uT*7.)-.016*sin(q.x*33.-uT*9.);f=mix(f,9.,mid);
  float n=mid>.5?1.:w>-8.?step(f,0.):pick(uNew,x);return (n>.5?at(uB,q):at(uA,q))*min(1.,sy*1.2)-uFat;}
void main(){vec2 q=(gl_FragCoord.xy-uBox.xy)/uBox.z;if(abs(q.x)>uSpan.x*.5||abs(q.y)>1.)discard;float aa=.75/uBox.z,f,f2,d=D(q,q.x,f),s=D(q+vec2(-.020,.030),q.x,f2);
  float a=smoothstep(aa,-aa,d),sh=smoothstep(aa*2.,-aa*2.,s)*.80;vec3 c=mix(face,low,smoothstep(-.30,-.34,q.y+.020*sin(q.x*7.+.6)));
  float w=smoothstep(.040,.032,abs(f))*step(d,.010);c=mix(c,foam,w);a=max(a,w);
  vec4 r=vec4(shadow*sh,sh);r=vec4(c*a,a)+r*(1.-a);o=r*uK;}`;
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
    figures(f, v) { k.use(DI, { uXs: k.xs, face: C.face, low: C.low, shadow: C.shadow, foam: C.foam, uFat: 0, ...v }); g.enable(g.SCISSOR_TEST); g.scissor(0, Math.max(0, Math.floor(f.box[1] - f.box[2])), f.W, Math.ceil(f.box[2] * 2)); k.fill(); g.disable(g.SCISSOR_TEST); },
    end() { k.use(SH, { cW: C.s0 }); k.fill(); k.blend(null); },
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

/* ================= Urushi: the hares =================
   Red lacquer, a gold moon, and the hares that run over the waves toward it. The figures are rice cakes, as the hare in the
   moon makes them: plump and plain. At the minute a hare comes up out of the sea, lands on the one that is due and flattens it;
   it springs back as the next, and throws the hare into the air. A big old hare sits in front and watches all this. */
Myth.themes.urushi = (() => {
  const INK = '#2a1220', FUR = '#fbf1de', SHADE = '#dcc3ae', DEEP = '#b9958c', EAR = '#d98f78';
  /* the runner, as a bound: four poses, and a smooth closed curve through them, so nothing ever stops or snaps */
  const POSE = {
    push: { sp: [[102, 134, 40], [148, 112, 35], [198, 100, 32], [224, 80, 20], [243, 68, 22], [267, 76, 12]], ear: [[234, 54], [214, 28], [186, 14]], hind: [[102, 144, 26], [120, 178, 15], [92, 196, 9], [66, 212, 7]], fore: [[204, 112, 18], [232, 130, 10], [220, 154, 7]] },
    fly: { sp: [[96, 128, 40], [146, 114, 35], [200, 114, 32], [230, 98, 20], [250, 88, 22], [274, 97, 12]], ear: [[242, 76], [214, 56], [180, 56]], hind: [[92, 134, 25], [58, 148, 14], [34, 160, 9], [6, 160, 7]], fore: [[204, 130, 17], [240, 142, 10], [280, 140, 7]] },
    land: { sp: [[92, 108, 40], [144, 104, 35], [198, 120, 32], [226, 112, 20], [246, 106, 22], [269, 116, 12]], ear: [[238, 92], [214, 64], [184, 50]], hind: [[88, 116, 25], [62, 142, 14], [44, 134, 9], [20, 142, 7]], fore: [[202, 136, 17], [222, 170, 10], [240, 206, 7]] },
    fold: { sp: [[122, 114, 41], [156, 100, 36], [196, 112, 32], [222, 102, 20], [242, 92, 22], [265, 101, 12]], ear: [[234, 80], [220, 46], [198, 22]], hind: [[124, 128, 26], [158, 154, 15], [172, 178, 9], [214, 196, 7]], fore: [[196, 132, 17], [188, 166, 10], [160, 190, 7]] },
  };
  const KEYS = [['push', 0], ['fly', .34], ['land', .62], ['fold', .84]], FR = 48, FC = 8, FW = 320, FH = 256;
  function pose(t) {
    const n = KEYS.length; let i = 0; while (i < n - 1 && t >= KEYS[i + 1][1]) i++; const K = j => { const w = Math.floor(j / n), q = KEYS[(j % n + n) % n]; return [POSE[q[0]], q[1] + w]; }, a = K(i - 1), b = K(i), c = K(i + 1), d = K(i + 2), h = c[1] - b[1], u = (t - b[1]) / h, u2 = u * u, u3 = u2 * u, out = {};
    for (const p in b[0]) out[p] = b[0][p].map((q, m) => q.map((_, z) => { const m0 = (c[0][p][m][z] - a[0][p][m][z]) / (c[1] - a[1]) * h, m1 = (d[0][p][m][z] - b[0][p][m][z]) / (d[1] - b[1]) * h; return (2 * u3 - 3 * u2 + 1) * b[0][p][m][z] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[0][p][m][z] + (u3 - u2) * m1; })); return out;
  }
  function runner() {
    const [c, x] = sheet(FW * FC, FH * FR / FC), tube = (P, col, grow = 0) => { x.fillStyle = col; for (const [a, b, r] of curve(P, false, 14)) { x.beginPath(); x.arc(a, b, Math.max(.5, r + grow), 0, TAU); x.fill(); } };
    for (let i = 0; i < FR; i++) {
      const P = pose(i / FR), { sp, ear, hind, fore } = P; x.save(); x.beginPath(); x.rect((i % FC) * FW, (i / FC | 0) * FH, FW, FH); x.clip(); x.translate((i % FC) * FW + 16, (i / FC | 0) * FH + 30); x.scale(.89, .89); x.lineCap = x.lineJoin = 'round';
      const far = (L, dx, dy) => L.map(([a, b, r], j) => [a + dx * (j / (L.length - 1) + .25), b + dy * j / (L.length - 1), r * .94]), e = (dx, dy, k) => [[ear[0][0] + dx, ear[0][1], 7 * k], [ear[1][0] + dx * 2.6, ear[1][1] + dy, 11.5 * k], [ear[2][0] + dx * 3.6, ear[2][1] + dy, 4 * k]], W = 4.6;
      const [tx, ty, tr] = sp[0], tail = [[tx - tr * .85, ty - tr * .30, 12], [tx - tr * 1.16, ty - tr * .46, 12]];
      for (const L of [far(hind, 24, -8), far(fore, 22, -7), e(6, -3, .94)]) { tube(L, INK, W); tube(L, SHADE); }
      for (const L of [tail, sp, e(0, 0, 1), hind, fore]) tube(L, INK, W);
      tube(tail, FUR); tube(sp, FUR); tube(hind, FUR); tube(fore, FUR);
      // shade along the belly, kept inside the body
      x.save(); x.beginPath(); for (const [a, b, r] of curve(sp, false, 10)) { x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU); } x.clip(); x.fillStyle = SHADE; for (const [a, b, r] of curve(sp.slice(0, 4), false, 14)) { x.beginPath(); x.ellipse(a + 3, b + r * 1.02, r * .9, r * .50, 0, 0, TAU); x.fill(); } x.restore();
      const H = curve(hind.slice(0, 2), false, 10); tube(hind, FUR); tube(fore, FUR); x.strokeStyle = INK; x.lineWidth = 3.4; const [hx, hy, hr] = hind[0]; x.beginPath(); x.arc(hx + 2, hy - 4, hr * 1.12, -1.9, .5); x.stroke();
      tube(e(0, 0, 1), INK, W); tube(e(0, 0, 1), FUR); tube(e(0, 0, 1).map(([a, b, r], j) => [a - 1, b + 2, r * [.2, .5, .3][j]]), EAR);
      const [hx2, hy2] = sp[4], [nx, ny] = sp[5]; tube([[hx2 - 2, hy2 + 2, 20], [hx2 + 4, hy2 + 2, 19]], FUR);
      x.fillStyle = INK; x.beginPath(); x.ellipse(hx2 + 5, hy2 - 4, 5.4, 6, .2, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(hx2 + 6.6, hy2 - 6, 1.9, 0, TAU); x.fill(); x.fillStyle = EAR; x.beginPath(); x.ellipse(nx + 9, ny - 3, 4, 3, .4, 0, TAU); x.fill(); x.restore();
    } return c;
  }
  /* the one that sits, in pieces, each with room to move: body, near ear, far ear, head */
  function sitter() {
    const Z = 4, [c, x] = sheet(1024, 1536), P = d => new Path2D(d), ink = (p, w = 5) => { x.strokeStyle = INK; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.stroke(p); }, fill = (p, col) => { x.fillStyle = col; x.fill(p); }, line = (d, w = 2.6, col = INK) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.stroke(P(d)); };
    seed(71); x.save(); x.scale(Z, Z);                                                                  // body: 256 x 224 of its own units
    const tail = P('M40 196 C24 194 12 184 14 172 C18 160 36 166 48 182Z'), leg = P('M196 128 C204 152 212 178 220 202 C230 206 240 209 240 216 L212 217 C202 196 190 170 180 146Z');
    fill(tail, FUR); ink(tail); fill(leg, SHADE); ink(leg);
    const body = P('M190 66 C172 78 146 88 116 98 C72 112 34 142 32 184 C32 200 38 212 50 217 C92 221 134 220 172 218 C182 217 184 208 174 204 C166 201 158 201 152 201 C164 192 174 180 181 168 C186 184 191 200 194 212 C200 219 214 219 223 217 C224 209 216 205 209 203 C205 184 206 162 214 142 C224 122 228 104 222 84Z');
    fill(body, FUR); x.save(); x.clip(body); const u = v => v;
    drag(x, [[36, 210], [90, 214], [150, 210], [176, 200]].map(u), 26, SHADE, .3); drag(x, [[182, 150], [192, 180], [200, 210]], 14, SHADE, .3); drag(x, [[60, 204], [110, 212], [160, 214]], 10, DEEP, .6);
    for (let i = 0; i < 22; i++) { const t = i / 22, a = 176 - 130 * t, b = 86 + 78 * t * t + 8 * t; line(`M${a} ${b + 8} q-7 3 -12 ${8 + 4 * R()}`, 1.5, SHADE); }
    x.restore(); ink(body); line('M158 201 C132 196 112 178 110 156 C109 140 120 128 136 128', 3.4); line('M181 168 C186 156 189 146 189 136', 3.2); line('M205 212 l0 4 M212 212 l0 4 M160 212 l1 5 M168 212 l1 5', 2.2);
    // a red cord round its neck, with a bell: somebody ties it there every new year
    const cord = P('M184 88 C196 102 212 106 228 100 L226 110 C210 116 192 112 180 98Z'); fill(cord, '#c93a26'); ink(cord, 3.4); const bell = P('M208 106 a9.5 9.5 0 1 0 .1 0Z'); fill(bell, '#e9b54a'); ink(bell, 3.2); line('M201 117 l14 0 M208 118 l0 6', 2);
    x.restore();
    const ear = (X, col, ins) => { x.save(); x.translate(X, 896); x.scale(Z, Z); const e = P('M52 150 C30 128 22 78 40 20 C43 10 50 10 54 18 C76 62 88 112 78 146 C72 156 60 158 52 150Z'); fill(e, col); x.save(); x.clip(e); const n = P('M58 140 C40 118 38 78 47 36 C62 70 72 112 67 134 C66 141 62 144 58 140Z'); fill(n, ins); x.restore(); ink(e); x.restore(); };
    ear(0, FUR, EAR); ear(512, SHADE, '#b56c60');
    return c;
  }
  function head() {
    const Z = 5, [c, x] = sheet(1024, 512), P = d => new Path2D(d), put = (d, col, w = 4.4) => { const p = P(d); if (col) { x.fillStyle = col; x.fill(p); } if (w) { x.strokeStyle = INK; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.stroke(p); } return p; };
    for (const shut of [0, 1]) { x.save(); x.translate(shut * 512, 0); x.scale(Z, Z); seed(12);          // 102 x 102
      const h = put('M8 50 C8 27 25 13 47 14 C63 15 74 24 80 35 C89 39 96 47 95 57 C94 68 85 74 76 76 C68 83 58 88 46 87 C28 88 13 80 9 66 C7 60 8 55 8 50Z', FUR); x.save(); x.clip(h); drag(x, [[10, 76], [36, 86], [66, 80], [86, 70]], 13, SHADE, .3); x.restore();
      put('M82 45 C88 42 95 46 95 51 C92 55 85 53 82 45Z', EAR, 2.4); put('M88 54 C89 61 84 66 77 64', null, 2.6);
      if (shut) put('M50 44 C54 49 62 49 66 44', null, 3.6); else { put('M58 34 a8 9.4 0 1 0 .1 0Z', INK, 1); x.fillStyle = '#fff'; x.beginPath(); x.arc(61, 39.5, 2.9, 0, TAU); x.arc(55.5, 47.5, 1.4, 0, TAU); x.fill(); }
      x.strokeStyle = DEEP; x.lineWidth = 1.2; for (const [a, b, d, e] of [[76, 60, 60, 66], [76, 63, 62, 73]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + d) / 2, b, d, e); x.stroke(); } x.restore(); }
    return c;
  }
  /* the waves: round backs one behind the other, dark lacquer with the ribs laid on in gold. The row repeats */
  function waves() {
    const W = 2048, H = 640, [c, x] = sheet(W, H); seed(44); const G = ['#e7b65a', '#d89a3e', '#f3cf85'], B = ['#27375c', '#22304f', '#2d4168'];
    x.fillStyle = B[1]; x.fillRect(0, 330, W, H - 330);
    [[118, 190, 8, 0], [250, 168, 9, .5], [372, 190, 8, .2], [500, 200, 8, .7]].forEach(([top, r0, n, off], row) => { for (let i = 0; i < n; i++) { const cx = (i + off) * W / n + ra(-16, 16), r = r0 * ra(.86, 1.08), cy = top + r * .94 + (row ? ra(-12, 12) : ra(0, 34)), s0 = Math.floor(R() * 1e9) + 1, col = B[(i + row) % 3];
      for (const o of [-W, 0, W]) { if (cx + o + r < -9 || cx + o - r > W + 9) continue; seed(s0); const arc = (q, a0 = Math.PI * 1.02, a1 = Math.PI * 1.98) => Array.from({ length: 9 }, (_, j) => { const a = a0 + (a1 - a0) * j / 8; return [cx + o + Math.cos(a) * r * q, cy + Math.sin(a) * r * q * .94]; });
        x.fillStyle = INK; x.beginPath(); x.ellipse(cx + o, cy, r + 6, r * .94 + 6, 0, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(cx + o, cy, r, r * .94, 0, 0, TAU); x.fill();
        const m = 2 + (R() * 3 | 0); for (let q = 0; q < m; q++) pen(x, arc(.90 - q * .205, Math.PI * (1.03 + .03 * q)), [13, 8, 6, 5][q], { col: G[(q + i) % 3] }); if (R() < .3) { x.fillStyle = G[1]; x.beginPath(); x.ellipse(cx + o, cy - r * .10, r * .15, r * .14, 0, 0, TAU); x.fill(); } } } });
    return c;
  }
  const DIGIT = [[1, [[0, -.40], [.21, -.20], [.21, .20], [0, .40], [-.21, .20], [-.21, -.20]]], [0, [[-.13, -.27], [-.05, -.34], [.03, -.40]], [[.03, -.40], [.03, .40]]], [0, [[-.20, -.22], [-.12, -.37], [.05, -.40], [.20, -.26], [.14, -.03], [-.05, .19], [-.20, .39]], [[-.20, .39], [.21, .39]]], [0, [[-.19, -.29], [-.04, -.41], [.15, -.33], [.16, -.13], [-.03, -.04]], [[-.03, -.04], [.17, .05], [.21, .23], [.06, .40], [-.12, .38], [-.22, .25]]], [0, [[.06, -.40], [-.24, .14]], [[-.24, .14], [.24, .14]], [[.10, -.10], [.10, .40]]], [0, [[.18, -.39], [-.15, -.39]], [[-.15, -.39], [-.18, -.06]], [[-.18, -.06], [.02, -.12], [.20, .01], [.20, .24], [.03, .40], [-.14, .37], [-.22, .27]]], [0, [[.13, -.41], [-.09, -.22], [-.21, .06], [-.18, .30], [0, .40], [.18, .30], [.20, .12], [.04, -.02], [-.13, .04], [-.21, .17]]], [0, [[-.21, -.39], [.21, -.39]], [[.21, -.39], [.04, -.02], [-.06, .40]]], [2], [0, [[-.13, .41], [.09, .22], [.21, -.06], [.18, -.30], [0, -.40], [-.18, -.30], [-.20, -.12], [-.04, .02], [.13, -.04], [.21, -.17]]]];
  const RING = (cx, cy, rx, ry) => Array.from({ length: 12 }, (_, i) => [cx + Math.cos(i / 12 * TAU) * rx, cy + Math.sin(i / 12 * TAU) * ry]);
  const DAY = paints({
    isha: { s0: '#5a1a2a', s1: '#7d2430', s2: '#a63a34', moonc: '#f6cf7c', crat: '#e9b45a', halo: '#c9593c', star: [.8], mul: [.94, .92, .98], face: '#fff4de', low: '#f7dfc0', shadow: '#471222', foam: '#fff4de', fur: [1, .97, .96], moon: [1] },
    fajr: { s0: '#4c2747', s1: '#7a3450', s2: '#b7545a', moonc: '#fbdcae', crat: '#eebf8b', halo: '#cf7468', star: [.45], mul: [1, .95, 1.02], face: '#fff4e4', low: '#fadfd0', shadow: '#3a1838', foam: '#fff4de', fur: [1, .97, .98], moon: [1] },
    sunrise: { s0: '#81324a', s1: '#a84a48', s2: '#d0835a', moonc: '#ffe2a0', crat: '#fbd084', halo: '#dd9a62', star: [0], mul: [1.12, 1.05, 1], face: '#fff8e8', low: '#fde8c8', shadow: '#6d1f2c', foam: '#fff4de', fur: [1, 1, .98], moon: [1] },
    dhuhr: { s0: '#86343a', s1: '#a0453f', s2: '#c07452', moonc: '#ffe6b0', crat: '#f8d490', halo: '#d08a5c', star: [0], mul: [1.22, 1.18, 1.14], face: '#fffaec', low: '#fdebd0', shadow: '#74201f', foam: '#fff4de', fur: [1, 1, 1], moon: [1] },
    asr: { s0: '#7f3834', s1: '#a04f3a', s2: '#c57e4a', moonc: '#ffe0a0', crat: '#f8c97c', halo: '#d89550', star: [0], mul: [1.16, 1.08, .98], face: '#fff6e0', low: '#fce3bd', shadow: '#661f1a', foam: '#fff4de', fur: [1, .98, .93], moon: [1] },
    maghrib: { s0: '#6b2038', s1: '#9c2f38', s2: '#d1573a', moonc: '#ffd388', crat: '#f6b765', halo: '#e2743f', star: [.25], mul: [1.02, .96, .98], face: '#fff3dc', low: '#fbdcb8', shadow: '#4d142a', foam: '#fff4de', fur: [1, .95, .92], moon: [1] },
  }), tint = mixer(DAY);
  let S, T, sq = [1, 1, 1, 1], sv = [0, 0, 0, 0], fresh = [1, 1, 1, 1], hits = [], plan = null, planned = '', drops = [], tapSeen = -99, perk = 0, perkv = 0, look = 0, runs = [], nextRun = 5;
  const splash = (x, y, n, p, t) => { for (let i = 0; i < n; i++) drops.push({ x: x + rnd(-.03, .03), y, vx: rnd(-.32, .32) * p, vy: rnd(.35, .85) * p, s: rnd(.010, .024) * (.5 + .5 * p), t }); };
  return {
    font: '400 $px "Zen Antique"', gap: .13, colonGap: .40, morphTime: .01, stagger: 0, sharp: 2,
    glyph(x, d, slot, cx, cy, h) { const [kind, ...L] = DIGIT[d]; x.save(); x.translate(cx, cy); x.strokeStyle = '#fff'; x.lineWidth = h * .175; x.lineCap = x.lineJoin = 'round'; const go = (P, shut) => { trace(x, P.map(([a, b]) => [a * h, b * h * 1.02]), shut); x.stroke(); };
      if (kind === 1) go(curve(RING(0, 0, .215, .405), true, 10), true); else if (kind === 2) { go(curve(RING(0, -.205, .155, .20), true, 10), true); go(curve(RING(0, .195, .205, .212), true, 10), true); } else for (const P of L) go(P.length > 2 ? curve(P, false, 18) : P); x.restore(); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx, cy + s * h * .19, h * .085, 0, TAU); x.fill(); } },
    digits(k, d, s, old, clock) { fresh = old === null ? [1, 1, 1, 1] : clock.changed.map(c => c ? 0 : 1); hits = []; },
    async init(k) { S = stage(k); T = await pictures(k, 'urushi', ['run', 'sit', 'head', 'waves', 'bits']); repeatX(k.gl, T.waves); },
    paint: () => ({ run: runner(), sit: sitter(), head: head(), waves: waves(), bits: bits() }),
    enter() { tint.reset(); drops = []; runs = []; plan = null; planned = ''; sq = [1, 1, 1, 1]; sv = [0, 0, 0, 0]; fresh = [1, 1, 1, 1]; },
    frame(k, f) {
      const h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], C = tint.at(k, f), A = f.W / h, tall = A < 1, U = tall ? .62 : 1, slot = i => F[0] + k.xs[i] * F[2], foot = F[1] - .5 * F[2], top = i => foot + F[2] * Math.min(1.15, sq[i]);
      S.sky(f, C, { moon: tall ? [A * .76, k.mix(.86, .925, pk), k.mix(.085, .042, pk), 3] : [k.mix(A - .30, A * .47, pk), k.mix(.35, .215, pk), k.mix(.205, .13, pk), 3] });
      const rows = [[.255, .30, 1.45, .0050, .010, 1.0, .52], [.185, .34, 1.70, .0090, .013, 3.1, .22], [.085, .40, 2.05, .0150, .016, 5.0, 0]], hush_ = { sea: C.s2 }, sea = i => { const [y, hh, w, dr, am, ph, mx] = rows[i]; S.sea(T.waves, f, A, y * (tall ? .8 : 1), hh, w, dr, am, ph, { ...hush_, mix: mx }); }, crest = (i, x) => rows[i][0] * (tall ? .8 : 1) + swell(x, t, rows[i][4], rows[i][5]) + .055 * rows[i][1];
      const hare = (x, y, z, ph, o = {}) => { const i = Math.floor((ph % 1 + 1) % 1 * FR) % FR; S.quad(T.run, x, y, z * FW / FH, z, { cut: [(i % FC) / FC, (i / FC | 0) / (FR / FC), 1 / FC, FC / FR], px: .52, py: .90, mul: C.fur, ...o }); };
      sea(0);
      /* now and then a hare or two go by, far out, over the tops of the waves */
      if (t > nextRun) { nextRun = t + rnd(17, 32); const n = Math.random() < .5 ? 2 : 1; for (let i = 0; i < n; i++) runs.push({ t0: t + i * .75, z: rnd(.105, .125), v: .27 }); }
      runs = runs.filter(r => (t - r.t0) * r.v < A + .5);
      for (const r of runs) { const go = (t - r.t0) * r.v; if (go < 0) continue; const x = -.2 + go, L = r.v * .66, n = Math.floor(x / L), u = x / L - n, air = u < .70 ? u / .70 : -1, X0 = n * L, X1 = X0 + L * .70, y = air >= 0 ? k.mix(crest(0, X0), crest(0, X1), air) + .30 * air * (1 - air) : crest(0, x), sl = air >= 0 ? .55 * (1 - 2 * air) : 0; if (r.n !== n && r.n !== undefined && x > 0 && x < A) splash(x, y, 3, .35, t); r.n = n; hare(x, y - .010, r.z, air >= 0 ? .04 + .62 * air : .66 + .38 * (u - .70) / .30, { rot: sl * .55 }); }
      sea(1);
      /* the figures, soft as rice cake: a spring each */
      for (let i = 0; i < 4; i++) { const p = plan && plan.stops.find(q => q.i === i && plan.at >= q.t0 && plan.at < q.t0 + .15); if (p) { const u = (plan.at - p.t0) / .15; sq[i] = k.mix(1, .24, 1 - (1 - u) * (1 - u)); sv[i] = 0; } else for (let z = 0; z < 2; z++) { sv[i] += ((1 - sq[i]) * 210 - sv[i] * 15) * dt / 2; sq[i] += sv[i] * dt / 2; } sq[i] = k.clamp(sq[i], .2, 1.18); }
      S.figures(f, { uSq: sq, uHop: [0, 0, 0, 0], uNew: fresh, uFront: [-9, -9, -9, -9], uFat: 0 });
      /* ---------- the minute: up out of the sea, onto each figure that is due, and away ---------- */
      const left = nowIn(), GO = .85, HOP = .62, HOLD = .15, a0 = hhmm(0), a1 = hhmm(60000);
      if (left < GO + .3 && planned !== a1) { planned = a1; const L = [0, 1, 2, 3].filter(i => a0[i] !== a1[i]); plan = { stops: L.map((i, n) => ({ i, t0: n * HOP })), at: -left }; }
      if (plan) {
        plan.at = f.turn >= 0 && f.turn < 20 && left > 30 ? f.turn : Math.min(0, -left); const P = plan.stops, a = plan.at, last = P[P.length - 1];
        for (const p of P) if (!p.done && a >= p.t0 + HOLD * .8 && f.turn < 20 && f.turn >= 0) { p.done = 1; fresh[p.i] = 1; perkv += 5; }
        const leg = (x0, y0, x1, y1, u, ap) => { const y = y0 + (y1 - y0) * u + 4 * ap * u * (1 - u), dy = (y1 - y0) + 4 * ap * (1 - 2 * u); return [x0 + (x1 - x0) * u, y, Math.atan2(dy, Math.abs(x1 - x0) * 2.4 + .3)]; }, z = .20 * U * (F[2] / .40);
        let q = null; const x0 = slot(P[0].i) - .62 * U, y0 = crest(2, x0) - .06, full = foot + F[2];
        if (a < 0 && a > -GO) { const u = 1 + a / GO; if (!plan.up && u > .02) { plan.up = 1; splash(x0, y0 + .05, 12, .8, t); } q = [...leg(x0, y0, slot(P[0].i), full, u, .07), .04 + .60 * u]; }
        else for (let n = 0; n < P.length; n++) { const p = P[n], e = a - p.t0; if (e < 0) break; if (e < HOLD) q = [slot(p.i), top(p.i), 0, .64 + .34 * e / HOLD]; else if (P[n + 1] && e < HOP) { const u = (e - HOLD) / (HOP - HOLD); q = [...leg(slot(p.i), foot + F[2] * .35, slot(P[n + 1].i), full, u, .05), .98 + .66 * u]; } }
        if (a > last.t0 + HOLD) { const u = (a - last.t0 - HOLD) / 1.05, x1 = Math.min(A - .16, slot(last.i) + .52 * U); if (u < 1) q = [...leg(slot(last.i), foot + F[2] * .35, x1, crest(2, x1) - .10, u, .16), .98 + .66 * u]; else { splash(x1, crest(2, x1), 16, 1, t); plan = null; } }
        if (q) hare(q[0], q[1] - .012, z, q[3], { rot: q[2] * .55 }); look += ((q ? 1 : 0) - look) * Math.min(1, dt * 5); if (plan && a > 9) plan = null;
      } else look += (0 - look) * Math.min(1, dt * 1.5);
      sea(2);
      /* ---------- the one that sits and watches ---------- */
      perkv += (-90 * perk - 7 * perkv) * dt; perk += perkv * dt;
      const z = .40 * U * k.mix(1, .70, pk), X = k.mix(.06, .03, pk) * U, br = .5 + .5 * Math.sin(t * 1.25), roll = swell(X + .15, t, .016, 5) * .7, Y = k.mix(.045, .02, pk) + roll, w = z * 256 / 224, B = (u, v) => [X + u / 256 * w, Y + (217 - v) / 224 * z * (1 + .010 * br)];
      const tw = s => Math.max(0, Math.sin(t * .37 + s) - .86) / .14 * Math.sin(t * 13 + s) * .12, nod = .05 * Math.sin(t * .31) + .03 * Math.sin(t * .73 + 1) + .15 * look + .05 * perk, hp = B(202, 84), ear = (px, py, rot, cut) => { const c = Math.cos(nod), s = Math.sin(nod), dx = px * w / 256, dy = py * w / 256; S.quad(T.sit, hp[0] + c * dx - s * dy, hp[1] + s * dx + c * dy, 128 / 256 * w, 160 / 256 * w, { cut, px: .46, py: .93, rot: nod + rot, mul: C.fur }); };
      S.quad(T.sit, X, Y, w, z * (1 + .010 * br), { cut: [0, 0, 1, 896 / 1536], px: 0, py: 217 / 224, mul: C.fur });
      ear(4, 26, -.10 + .06 * Math.sin(t * .5 + 1) - .10 * look + tw(2) - .10 * perk, [.5, 896 / 1536, .5, 640 / 1536]); ear(-6, 24, .42 + .07 * Math.sin(t * .43) - .28 * look + tw(0) + .14 * perk, [0, 896 / 1536, .5, 640 / 1536]);
      const bl = (t * .21) % 1 > .965 || (t * .083) % 1 > .985; S.quad(T.head, hp[0], hp[1], 102.4 / 256 * w, 102.4 / 256 * w, { cut: [bl ? .5 : 0, 0, .5, 1], px: .32, py: .60, rot: nod, mul: C.fur });
      /* spray */
      for (const q of drops) { q.vy -= 1.9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } drops = drops.filter(q => t - q.t < 1.4 && q.y > .02);
      for (const q of drops) S.quad(T.bits, q.x, q.y, q.s, q.s * 1.15, { cut: BIT(0), rot: Math.atan2(q.vy, q.vx) + 1.57, mul: C.moonc, fade: Math.min(1, (1.4 - (t - q.t)) * 3) });
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const x = f.tap[0] / h, y = f.tap[1] / h, i = [0, 1, 2, 3].find(i => Math.abs(x - slot(i)) < .36 * F[2] && Math.abs(y - F[1]) < .6 * F[2]); if (i !== undefined) sv[i] -= 9; else { perkv += 6; if (y < .3) splash(x, Math.max(y, .06), 10, .7, t); } }
      S.end();
    },
  };
})();

/* ================= Leviathan: the whale =================
   Sailors tell of one so old that there are trees on it, and then houses, and nobody in them has ever noticed. It swims very
   slowly, and it keeps the time: at the minute it draws breath and blows, and the water goes up through the figure that is
   due, and where it has passed the next one stands. Somebody in a red scarf sits behind the lighthouse and sees it every time. */
Myth.themes.leviathan = (() => {
  const INK = '#12233f', WW = 2048, WH = 960, BACK = [[60, 560], [260, 520], [520, 452], [820, 396], [1120, 366], [1400, 362], [1620, 392], [1800, 462], [1906, 556], [1930, 640]], BELLY = [[1930, 640], [1896, 748], [1740, 850], [1460, 906], [1120, 890], [780, 812], [460, 700], [220, 624], [60, 596]], backAt = x => { let i = 0; while (i < BACK.length - 2 && x > BACK[i + 1][0]) i++; return at(BACK, x); };
  function whale() {
    const [c, x] = sheet(WW, WH); seed(17); const up = curve(BACK, false, 18), dn = curve(BELLY, false, 18), all = [...up, ...dn], C1 = '#4a78a8', C2 = '#35608f', C3 = '#6b9cc2', C4 = '#284b76';
    town(x);
    blob(x, all, C1); x.save(); trace(x, all, true); x.clip();
    for (let i = 0; i < 16; i++) { const a = ra(100, 1500), y = backAt(a) + ra(90, 300); drag(x, [[a, y], [a + 160, y - 14 + ra(-10, 10)], [a + ra(260, 420), y + ra(-8, 14)]], ra(26, 60), i % 3 ? C2 : C1, .5); }
    drag(x, [[90, 600], [420, 660], [820, 780], [1160, 850]], 90, C4, .3); drag(x, [[1180, 420], [1420, 408], [1640, 446], [1800, 520]], 40, C3, .5); drag(x, [[1500, 430], [1680, 470], [1820, 552]], 22, '#8fb9d4', .8);
    // the pale throat, and its long folds
    const TH = curve([[1960, 648], [1860, 664], [1720, 690], [1580, 690], [1480, 664], [1400, 700], [1240, 770], [1040, 820], [900, 860], [1100, 960], [1500, 980], [1960, 900]], true, 14); blob(x, TH, '#d8dfd2'); x.save(); trace(x, TH, true); x.clip(); drag(x, [[960, 870], [1300, 890], [1700, 860], [1920, 740]], 70, '#a9bfc2', .3); for (let i = 0; i < 9; i++) pen(x, [[1890 - i * 14, 690 + i * 22], [1640 - i * 10, 742 + i * 20], [1380 - i * 20, 772 + i * 16], [1080 + i * 6, 836 + i * 9]], 5, { col: '#6f91a8' }); x.restore();
    pen(x, TH.slice(0, 14 * 9).filter((_, i) => i % 6 === 0), 5, { col: INK });
    // the mouth: it is not smiling, but it could be
    pen(x, [[1926, 646], [1840, 664], [1720, 688], [1590, 690], [1500, 662], [1462, 620]], 11, { col: INK }); pen(x, [[1446, 640], [1458, 612], [1484, 602]], 7, { col: INK });
    // where the eye goes, and the old folds round it
    x.fillStyle = C2; x.beginPath(); x.ellipse(1530, 566, 62, 50, -.1, 0, TAU); x.fill(); pen(x, [[1470, 590], [1510, 620], [1560, 616], [1592, 594]], 5, { col: C4 }); pen(x, [[1462, 548], [1494, 512], [1544, 502], [1590, 522]], 6, { col: INK });
    for (const [a, b, r] of [[1770, 500, 15], [1808, 534, 11], [1742, 480, 9], [1700, 500, 12], [1846, 570, 10], [1190, 560, 13], [1160, 590, 9], [1224, 590, 8], [640, 610, 11], [674, 596, 7]]) { x.fillStyle = '#c5d6d2'; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke(); x.fillStyle = C4; x.beginPath(); x.arc(a, b, r * .36, 0, TAU); x.fill(); }
    for (const [a, b, l] of [[980, 600, 90], [1010, 630, 70], [760, 560, 80], [1300, 520, 60]]) pen(x, [[a, b], [a + l * .5, b - 9], [a + l, b - 2]], 5, { col: C3 });
    x.restore(); turf(x); pen(x, all.filter((_, i) => i % 7 === 0), 11, { col: INK, closed: true }); turfTop(x);
    x.fillStyle = INK; x.beginPath(); x.ellipse(1668, 404, 30, 9, .16, 0, TAU); x.fill(); pen(x, [[1628, 390], [1664, 378], [1706, 396]], 9, { col: INK });
    return c;
  }
  const G1 = '#7fae62', G2 = '#5a8a55', G3 = '#a9cc74', G4 = '#3d6a4e';
  function turf(x) {   // moss and grass, hanging over the side in tufts
    seed(23); const L = []; for (let u = 430; u <= 1470; u += 26) L.push([u, backAt(u) - 7]); const e = u => Math.min(1, (u - 420) / 120, (1480 - u) / 120), low = []; for (let u = 1470; u >= 430; u -= 20) low.push([u, backAt(u) + (22 + 40 * R() + (R() < .25 ? 34 : 0)) * Math.max(.1, e(u))]); const P = [...L, ...curve(low, false, 4)]; blob(x, P, G1); x.save(); trace(x, P, true); x.clip(); for (let i = 0; i < 34; i++) { const u = ra(440, 1450); drag(x, [[u, backAt(u) - 6], [u - 6, backAt(u) + 40], [u - 10, backAt(u) + 84]], ra(12, 26), i % 3 ? G2 : G3, .5); } x.restore(); pen(x, low, 6, { col: INK }); }
  function turfTop(x) { seed(29); for (let u = 440; u < 1460; u += ra(16, 44)) { const y = backAt(u) - 6; pen(x, [[u, y + 5], [u + ra(-5, 5), y - ra(9, 20)]], 6, { col: R() < .5 ? G2 : G1 }); } }
  let WIN = [];
  function town(x) {
    seed(31); const wall = (a, b, w, h, col, roof, rh, lean = 0) => { x.save(); x.translate(a, b); x.rotate(lean); const W = [[-w / 2, 24], [-w / 2, -h], [w / 2, -h], [w / 2, 24]]; blob(x, W, col); x.save(); trace(x, W, true); x.clip(); drag(x, [[-w * .36, -h], [-w * .38, 20]], w * .3, '#c9b89c', .3); x.restore(); pen(x, W, 6, { col: INK, closed: true, raw: true });
      const r = [[-w / 2 - 13, -h + 5], [-w * .20, -h - rh], [w * .24, -h - rh], [w / 2 + 13, -h + 5]]; blob(x, r, roof); x.save(); trace(x, r, true); x.clip(); for (let i = 0; i < 3; i++) drag(x, [[-w / 2, -h - rh * (.2 + i * .3)], [w / 2, -h - rh * (.2 + i * .3)]], 7, '#7c2f33', .6); x.restore(); pen(x, r, 6.5, { col: INK, closed: true, raw: true }); x.restore(); };
    const win = (a, b, w = 20, h = 26) => { x.fillStyle = INK; x.fillRect(a - w / 2 - 4, b - h / 2 - 4, w + 8, h + 8); x.fillStyle = '#ffd56e'; x.fillRect(a - w / 2, b - h / 2, w, h); x.fillStyle = INK; x.fillRect(a - 1.5, b - h / 2, 3, h); };
    const round = (a, r, col, hi) => { const b = backAt(a), cy = b - r * 1.75; pen(x, [[a, b + 14], [a + 3, cy]], 13, { col: INK }); const P = patch(a, cy, r, r * 1.02, 10, .09); blob(x, P, col); x.save(); trace(x, P, true); x.clip(); for (let i = 0; i < 5; i++) drag(x, [[a - r * .7, cy - r * (.1 + i * .16)], [a - r * .1, cy - r * (.4 + i * .13)], [a + r * (.5 - i * .1), cy - r * (.2 + i * .15)]], r * .24, hi, .6); x.restore(); pen(x, P.filter((_, i) => i % 6 === 0), 6, { col: INK, closed: true }); };
    const pine = (a, h) => { const b = backAt(a) + 8, P = [[a, b - h], [a + h * .16, b - h * .62], [a + h * .10, b - h * .62], [a + h * .24, b - h * .30], [a + h * .14, b - h * .30], [a + h * .30, b - 8], [a - h * .30, b - 8], [a - h * .14, b - h * .30], [a - h * .24, b - h * .30], [a - h * .10, b - h * .62], [a - h * .16, b - h * .62]]; pen(x, [[a, b + 12], [a, b - 12]], 11, { col: INK }); blob(x, P, G4); x.save(); trace(x, P, true); x.clip(); drag(x, [[a - h * .08, b - h * .9], [a - h * .20, b - 10]], h * .16, G2, .5); x.restore(); pen(x, P, 6, { col: INK, closed: true, raw: true }); };
    round(520, 34, G2, G1); pine(580, 124); pine(638, 160); round(1172, 40, G2, G1); pine(1010, 170); pine(1228, 120); round(716, 42, G4, G2);
    const h = (a, w, hh, col, roof, rh, n, lean) => { const b = backAt(a) + 4; wall(a, b, w, hh, col, roof, rh, lean); for (let i = 0; i < n; i++) win(a - w / 2 + (i + .5) * w / n + 2, b - hh * .52); };
    pen(x, [[812, backAt(812) - 96], [812, backAt(812) - 168]], 24, { col: INK, raw: true }); h(792, 104, 66, '#f0e4cc', '#b8463c', 54, 2, -.03); h(912, 126, 76, '#e6d8c2', '#a03a3c', 58, 3, .02); h(1096, 92, 60, '#f0e4cc', '#c25a40', 50, 2, .02);
    // the lighthouse
    const a = 1330, b = backAt(a) + 44, L = [[a - 40, b - 26], [a - 26, b - 180], [a + 26, b - 180], [a + 40, b - 26]]; blob(x, L, '#f4ead6'); x.save(); trace(x, L, true); x.clip(); x.fillStyle = '#c2473a'; for (const q of [0, 1]) { x.beginPath(); x.moveTo(a - 60, b - 130 + q * 78); x.lineTo(a + 60, b - 140 + q * 78); x.lineTo(a + 60, b - 100 + q * 78); x.lineTo(a - 60, b - 90 + q * 78); x.fill(); } drag(x, [[a + 24, b - 180], [a + 34, b + 10]], 20, '#b9a88f', .3); x.restore(); pen(x, L, 6.5, { col: INK, closed: true, raw: true });
    x.fillStyle = INK; x.fillRect(a - 37, b - 190, 74, 11); x.fillStyle = '#ffd56e'; x.fillRect(a - 19, b - 226, 38, 36); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(a - 19, b - 226, 38, 36); const cap = [[a - 28, b - 225], [a, b - 256], [a + 28, b - 225]]; blob(x, cap, '#a03a3c'); pen(x, cap, 6, { col: INK, closed: true, raw: true });
  }
  // the tail as it lies when it is raised: two broad blades; and the long arm
  function limbs() {
    const [c, x] = sheet(1024, 512); seed(37); const C1 = '#4a78a8', C2 = '#35608f', C3 = '#6b9cc2';
    const T = curve([[256, 470], [236, 380], [190, 300], [110, 240], [30, 214], [14, 170], [70, 128], [150, 128], [220, 170], [256, 222], [292, 170], [362, 128], [442, 128], [498, 170], [482, 214], [402, 240], [322, 300], [276, 380]], true, 12); blob(x, T, C1); x.save(); trace(x, T, true); x.clip(); for (const s of [-1, 1]) { drag(x, [[256 + s * 20, 400], [256 + s * 70, 280], [256 + s * 220, 190]], 52, C2, .4); drag(x, [[256 + s * 80, 180], [256 + s * 150, 146], [256 + s * 220, 158]], 20, C3, .6); for (let i = 0; i < 4; i++) pen(x, [[256 + s * 24, 350 - i * 12], [256 + s * (80 + i * 16), 262 - i * 18], [256 + s * (150 + i * 22), 208 - i * 14]], 4, { col: '#284b76' }); } x.restore(); pen(x, T.filter((_, i) => i % 6 === 0), 10, { col: INK, closed: true });
    const F = curve([[560, 60], [640, 70], [760, 160], [880, 300], [960, 430], [930, 462], [840, 420], [720, 320], [600, 190], [548, 110]], true, 12); blob(x, F, C1); x.save(); trace(x, F, true); x.clip(); drag(x, [[590, 150], [720, 280], [900, 440]], 46, '#d8dfd2', .4); drag(x, [[620, 80], [760, 190], [900, 350]], 24, C3, .6); x.restore(); pen(x, F.filter((_, i) => i % 6 === 0), 10, { col: INK, closed: true });
    return c;
  }
  // the eye open and the eye shut; and the one with the scarf
  function small() {
    const [c, x] = sheet(768, 256); seed(41); x.save(); x.translate(128, 128); x.fillStyle = INK; x.beginPath(); x.ellipse(0, 6, 78, 70, 0, 0, TAU); x.fill(); x.fillStyle = '#f7ecd2'; x.beginPath(); x.ellipse(0, 8, 66, 58, 0, 0, TAU); x.fill(); x.restore();
    x.save(); x.translate(384, 128); x.fillStyle = INK; x.beginPath(); x.arc(0, 0, 76, 0, TAU); x.fill(); x.fillStyle = '#2f6f86'; x.beginPath(); x.arc(0, 8, 56, .3, 2.84); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(28, -30, 21, 0, TAU); x.arc(-24, 26, 9, 0, TAU); x.fill(); x.restore();
    x.save(); x.translate(640, 128); const B = curve([[-46, 92], [-40, 20], [-16, -14], [18, -12], [40, 26], [46, 92]], true, 10); blob(x, B, '#2d3d63'); pen(x, B.filter((_, i) => i % 5 === 0), 8, { col: INK, closed: true }); for (const s of [0, 1]) pen(x, [[10 + s * 22, 84], [52 + s * 18, 92], [58 + s * 20, 116]], 20, { col: INK }); x.fillStyle = INK; x.beginPath(); x.arc(4, -48, 40, 0, TAU); x.fill(); x.fillStyle = '#f3d3b0'; x.beginPath(); x.arc(6, -46, 32, 0, TAU); x.fill(); x.fillStyle = '#5b3626'; x.beginPath(); x.arc(0, -56, 34, 2.6, 5.9); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(22, -44, 4.4, 0, TAU); x.fill(); const s = curve([[-30, -14], [4, -4], [36, -16], [34, 6], [2, 14], [-32, 4]], true, 8); blob(x, s, '#d2402f'); pen(x, s.filter((_, i) => i % 5 === 0), 6, { col: INK, closed: true }); x.restore();
    return c;
  }
  // a row of the sea that repeats: a rolling back, a light edge, and a few long strokes that follow it
  function sea() {
    const W = 2048, H = 640, [c, x] = sheet(W, H); seed(53); const y = a => 150 + 40 * Math.sin(a / W * TAU * 3) + 22 * Math.sin(a / W * TAU * 5 + 1) + 10 * Math.sin(a / W * TAU * 11 + 2), L = []; for (let a = -40; a <= W + 40; a += 16) L.push([a, y(a)]);
    blob(x, [...L, [W + 40, H], [-40, H]], '#2f7f96'); const run = (a, d, l) => [0, .25, .5, .75, 1].map(q => [a + l * q, y(a + l * q) + d]), all = (f) => { const s0 = Math.floor(R() * 1e9) + 1; for (const o of [-W, 0, W]) { x.save(); x.translate(o, 0); seed(s0); f(); x.restore(); } };
    x.save(); trace(x, [...L, [W + 40, H], [-40, H]], true); x.clip();
    for (let i = 0; i < 30; i++) { const a = i / 30 * W + ra(-40, 40), d = ra(50, 440), l = ra(180, 460), col = d > 230 ? '#1f5d78' : i % 2 ? '#276f88' : '#358ba0', w = ra(16, 44); all(() => drag(x, run(a, d, l), w, col, .5)); }
    for (let i = 0; i < 17; i++) { const a = i / 17 * W + ra(-30, 30), d = ra(26, 230), l = ra(90, 260); all(() => pen(x, run(a, d, l), 7, { col: i % 3 ? '#6fbcc2' : '#a9dcd4' })); } x.restore();
    for (let i = 0; i < 7; i++) { const a = i / 7 * W + ra(-20, 20), l = ra(170, 270); all(() => pen(x, run(a, 5, l), 15, { col: '#d9f0e4' })); }
    return c;
  }
  const DAY = paints({
    isha: { s0: '#1d3a63', s1: '#2a5680', s2: '#3d7c97', moonc: '#fff0c4', crat: '#ecd397', halo: '#5c93a4', star: [.95], mul: [.80, .86, .98], sea: [.70, .80, .94], face: '#fff5dd', low: '#eef0dc', shadow: '#142a4c', foam: '#c4ecec', moon: [1], lamp: [1] },
    fajr: { s0: '#33406f', s1: '#5a628f', s2: '#b98a94', moonc: '#fff0d6', crat: '#ecd0b4', halo: '#a08fa6', star: [.5], mul: [.90, .88, 1], sea: [.82, .82, .98], face: '#fff6e6', low: '#fbe9dc', shadow: '#262c54', foam: '#e4ecf0', moon: [.9], lamp: [.9] },
    sunrise: { s0: '#2f7285', s1: '#4f9296', s2: '#e0a878', moonc: '#ffe6a8', crat: '#ffd98e', halo: '#ecbf88', star: [0], mul: [1.02, .98, .96], sea: [1.02, .98, .94], face: '#fffaea', low: '#fff0d4', shadow: '#1e4a5c', foam: '#fff4e0', moon: [1], lamp: [.3] },
    dhuhr: { s0: '#23718f', s1: '#2f87a0', s2: '#63aeb4', moonc: '#fff6d2', crat: '#fff0bc', halo: '#8cc6c0', star: [0], mul: [1.06, 1.05, 1.03], sea: [1.02, 1.04, 1.04], face: '#fffcf0', low: '#f4f8ea', shadow: '#13485f', foam: '#f0fbf6', moon: [1], lamp: [0] },
    asr: { s0: '#336f7f', s1: '#56908a', s2: '#cdb27c', moonc: '#ffeab0', crat: '#ffdc92', halo: '#dcc48c', star: [0], mul: [1.06, 1, .92], sea: [1.06, 1.0, .90], face: '#fff9e6', low: '#fdf0d0', shadow: '#1f4651', foam: '#fff6de', moon: [1], lamp: [.2] },
    maghrib: { s0: '#3b3c6e', s1: '#7e4f78', s2: '#dd7f62', moonc: '#ffd99a', crat: '#ffc47c', halo: '#e69a72', star: [.3], mul: [.96, .86, .94], sea: [.94, .80, .90], face: '#fff5e0', low: '#ffe6cc', shadow: '#2a2850', foam: '#ffe9da', moon: [1], lamp: [1] },
  }), tint = mixer(DAY);
  let S, T, water = [], front = [-9, -9, -9, -9], fresh = [1, 1, 1, 1], hop = [0, 0, 0, 0], hv = [0, 0, 0, 0], due = [0, 0, 0, 0], tapSeen = -99, puffAt = -99, gaze = [0, 0], sink = 0, sinkv = 0, smoke = [], nextSmoke = 0, blew = -99;
  return {
    font: '700 $px "Aref Ruqaa"', gap: .10, colonGap: .40, morphTime: .01, stagger: 0, sharp: 2,
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx, cy + s * h * .18, h * .068, 0, TAU); x.fill(); } },
    digits(k, d, s, old, clock) { due = old === null ? [0, 0, 0, 0] : clock.changed.slice(); fresh = due.map(c => c ? 0 : 1); front = [-9, -9, -9, -9]; },
    async init(k) { S = stage(k); T = await pictures(k, 'leviathan', ['whale', 'limbs', 'small', 'sea', 'bits']); repeatX(k.gl, T.sea); },
    paint: () => ({ whale: whale(), limbs: limbs(), small: small(), sea: sea(), bits: bits() }),
    enter() { tint.reset(); water = []; smoke = []; fresh = [1, 1, 1, 1]; front = [-9, -9, -9, -9]; hop = [0, 0, 0, 0]; hv = [0, 0, 0, 0]; },
    frame(k, f) {
      const h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], C = tint.at(k, f), A = f.W / h, tall = A < 1, slot = i => F[0] + k.xs[i] * F[2], left = nowIn(), since = f.turn;
      const U = tall ? .50 : k.mix(1, .74, pk), P = .00082 * U, wl = tall ? .20 : k.mix(.145, .15, pk);                    // P: what one point of the painting is on the screen
      S.sky(f, C, { moon: tall ? [A * .78, k.mix(.87, .93, pk), k.mix(.055, .036, pk), 9] : [k.mix(.17, .10, pk), k.mix(.80, .86, pk), k.mix(.085, .055, pk), 9] });
      const far = { sea: C.s2, mul: C.sea }; S.sea(T.sea, f, A, wl + .125 * U, .30, 1.35, .0060, .008, 1, { ...far, mix: .50 }); S.sea(T.sea, f, A, wl + .065 * U, .32, 1.7, .0110, .010, 4, { ...far, mix: .22 });
      /* ---------- the whale: it breathes in before the minute, and sinks a little; it blows, and rises ---------- */
      const want = left < 1.6 ? -.022 * k.smooth(1.6, .3, left) : since >= 0 && since < 1.4 ? .016 : 0; sinkv += ((want - sink) * 26 - sinkv * 6.5) * dt; sink += sinkv * dt;
      const X0 = slot(3) - 1668 * P, Y0 = wl + .034 * U + sink * U + .009 * Math.sin(t * .47), pitch = .016 * Math.sin(t * .47 - 1.1) + sink * .5, bend = s => { const e = (1 - s) * (1 - s); return .046 * U * e * Math.sin(t * .80 + s * 2.6); };
      const spine = s => { const x = s * WW * P, dx = x - 1300 * P; return [X0 + x - Math.sin(pitch) * bend(s), Y0 + dx * Math.sin(pitch) + bend(s)]; }, on = (px, py) => { const s = px / WW, [x, y] = spine(s), a = spine(s - .02), b = spine(s + .02), an = Math.atan2(b[1] - a[1], b[0] - a[0]), d = (480 - py) * P; return [x - Math.sin(an) * d, y + Math.cos(an) * d, an]; };
      const W = { sea: C.s1 };
      { const r = on(92, 578), up = Math.sin(t * .80 - .7), z = 620 * P; S.quad(T.limbs, r[0] + .010 * U, r[1], z, z * (.72 + .20 * up), { ...W, cut: [0, 0, .5, 1], px: .5, py: .90, rot: r[2] + .62 + .16 * up, skew: -.10 }); }
      S.ribbon(T.whale, s => { const [x, y] = spine(s), a = spine(s - .01), b = spine(s + .01), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x, y, -(b[1] - a[1]) / l, (b[0] - a[0]) / l, WH * P / 2, WH * P / 2]; }, W);
      /* its eye follows what is going on */
      const go = since >= 0 && since < 3 ? [.2, 1] : [.55 * Math.sin(t * .23) + .3, .35 + .45 * Math.sin(t * .17 + 1)]; gaze = gaze.map((v, i) => v + (go[i] - v) * Math.min(1, dt * 3)); const bl = (t * .115) % 1, lid = Math.max(bl > .955 ? Math.sin((bl - .955) / .045 * Math.PI) : 0, left < 1.4 ? k.smooth(1.4, .5, left) * .8 : since >= 0 && since < .5 ? .8 * (1 - since * 2) : 0), E = on(1530, 562), ez = 92 * P, open = Math.max(.06, 1 - lid);
      S.quad(T.small, E[0], E[1], ez, ez * open, { ...W, cut: [0, 0, 1 / 3, 1], rot: E[2] }); S.quad(T.small, E[0] + gaze[0] * ez * .10, E[1] + (gaze[1] * .10 - .02) * ez * open, ez * .66, ez * .66 * open, { ...W, cut: [1 / 3, 0, 1 / 3, 1], rot: E[2] });
      { const a = on(1160, 800); S.quad(T.limbs, a[0], a[1], 512 * P, 512 * P, { ...W, cut: [.5, 0, .5, 1], px: .1, py: .14, rot: -1.05 + .22 * Math.sin(t * .62), flip: 1 }); }
      /* lamps, smoke, and the one with the scarf */
      const lamp = C.lamp[0]; if (lamp > .02) { for (const [a, b, z] of [[792, 366, 190], [912, 346, 230], [1096, 340, 170], [1330, 196, 380 + 26 * Math.sin(t * .9)]]) { const q = on(a, b); S.quad(T.bits, q[0], q[1], z * P, z * P, { cut: BIT(3), mul: [1, .80, .42], sea: C.s1, fade: .46 * lamp }); } }
      if (t > nextSmoke) { nextSmoke = t + 1.5; const q = on(812, 226); smoke.push({ x: q[0], y: q[1], t, s: rnd(.8, 1.2) }); } smoke = smoke.filter(q => t - q.t < 7); for (const q of smoke) { const u = (t - q.t) / 7, z = (.016 + .046 * u) * U * q.s; S.quad(T.bits, q.x - .10 * U * u * u - .012 * U * Math.sin(u * 7 + q.t), q.y + .105 * U * u, z, z, { cut: BIT(1), mul: C.halo, fade: .75 * Math.min(1, u * 8) * (1 - u) }); }
      { const q = on(1448, 372), z = 100 * P, gust = since >= 0 && since < 2.5 ? 1.6 - since * .5 : 1; S.quad(T.small, q[0], q[1] + .003, z, z, { ...W, cut: [2 / 3, 0, 1 / 3, 1], py: .88, rot: q[2] + .04 * Math.sin(t * .9) }); const nx = q[0] - z * .12, ny = q[1] + z * .40; S.ribbon(T.bits, s => { const x = nx - s * z * .95, y = ny + s * z * (.10 + .22 * (gust - 1)) + z * .13 * s * Math.sin(t * 3.1 * gust - s * 5); return [x, y, 0, 1, z * .075, z * .075]; }, { n: 14, cut: [.70, .70, .02, .02], flat: 1, sea: [.80, .24, .18] }); }
      /* ---------- the breath ---------- */
      const hole = on(1668, 398), G = 1.35; let blow = 0;
      if (since >= 0 && since < 4) { const L = [3, 2, 1, 0].filter(i => due[i]);
        L.forEach((i, n) => { const lag = n * .28, e = since - lag, top = F[1] + .62 * F[2], bot = F[1] - .60 * F[2]; if (e < 0) return; blow = Math.max(blow, 1 - k.smooth(.9, 1.7, e));
          const rise = k.smooth(.12, 1.05, e); front[i] = e < 1.15 ? -.64 + 1.30 * rise : -9; if (e >= 1.15) fresh[i] = 1; if (e > .12 && !(due[i] & 2)) { due[i] |= 2; hv[i] += .95; }
          if (e < 1.5 && Math.random() < dt * 90) { const x1 = slot(i) + rnd(-.17, .17) * F[2], y1 = k.mix(bot, top, Math.random() * Math.min(1, .3 + rise)), vy = Math.sqrt(2 * G * Math.max(.02, y1 - hole[1])), T1 = vy / G; water.push({ x: hole[0], y: hole[1], vx: (x1 - hole[0]) / T1, vy, s: rnd(.010, .026) * U, t }); water.push({ x: hole[0], y: hole[1], vx: (x1 - hole[0]) / T1 + rnd(-.03, .03), vy: vy * rnd(.7, .98), s: rnd(.008, .018) * U, t }); } }); blew = t; }
      else for (let i = 0; i < 4; i++) { front[i] = -9; fresh[i] = 1; }
      for (let i = 0; i < 4; i++) { hv[i] += (-70 * hop[i] - 7.5 * hv[i]) * dt; hop[i] += hv[i] * dt; }
      if (t - puffAt < .8) { blow = Math.max(blow, .55 * (1 - (t - puffAt) / .8)); if (Math.random() < dt * 70) water.push({ x: hole[0], y: hole[1], vx: rnd(-.10, .10), vy: rnd(.45, .85) * Math.sqrt(U), s: rnd(.010, .022) * U, t }); }
      if (blow > .01) { const full = since >= 0 && since < 4, ht = full ? Math.max(.05, F[1] - .30 * F[2] - hole[1]) * k.smooth(0, .22, since) : .20 * U * blow; for (const [wd, col, fa] of [[.034, C.foam, .55], [.018, [1, 1, 1], .9]]) S.ribbon(T.bits, s => [hole[0] + .008 * U * s * Math.sin(s * 5 - t * 9), hole[1] + ht * s, 1, 0, wd * U * blow * (.45 + 1.0 * s * s) * Math.sqrt(1 - s ** 5) * (1 + .10 * Math.sin(s * 11 - t * 16)), wd * U * blow * (.45 + 1.0 * s * s) * Math.sqrt(1 - s ** 5) * (1 + .10 * Math.sin(s * 9 - t * 14))], { n: 22, cut: [.70, .70, .02, .02], flat: 1, sea: col, fade: fa }); }
      S.figures(f, { uSq: [1, 1, 1, 1], uHop: hop, uNew: fresh, uFront: front, uFat: .013 });
      for (const q of water) { q.vy -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; } water = water.filter(q => t - q.t < 2.2 && q.y > wl - .03); if (water.length > 170) water.splice(0, water.length - 170);
      for (const q of water) { const v = Math.hypot(q.vx, q.vy); S.quad(T.bits, q.x, q.y, q.s, q.s * (1.1 + v * .6), { cut: BIT(0), rot: Math.atan2(q.vy, q.vx) + (q.vy > 0 ? -1.57 : 1.57), mul: q.s > .017 * U ? C.foam : [1, 1, 1], fade: Math.min(1, (2.2 - (t - q.t)) * 2.5) }); }
      /* the sea in front of it */
      S.sea(T.sea, f, A, wl - .138 * U, .30, 2.0, .0190, .012, 2.2, { sea: C.s1, mul: C.sea }); S.sea(T.sea, f, A, wl - .185 * U, .32, 2.5, .0290, .014, 5.4, { sea: C.s1, mul: C.sea.map(v => v * .88) });
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const x = f.tap[0] / h, y = f.tap[1] / h, i = [0, 1, 2, 3].find(i => Math.abs(x - slot(i)) < .36 * F[2] && Math.abs(y - F[1]) < .6 * F[2]); if (i !== undefined) hv[i] += .7; else { puffAt = t; sinkv += .10; } }
      S.end();
    },
  };
})();
})();
