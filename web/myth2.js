/* Three more mythic ambients, painted by the same hand as Nimbus (see Myth.hand in myth.js):
   Hanaikada, Tsuyu and Lullaby. Their pictures are painted once by paint() and kept as web/<theme>/*.webp;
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

/* ================= Hanaikada: petals on the water =================
   Hanaikada, "flower raft", is the word for fallen blossom that has gathered on a pond. Here it gathers into the time.
   Someone in a straw hat rows a boat about with a lantern, over carp the size of whales. The water is a real sheet of
   water, small and coarse: whatever touches it makes rings, and the rings push the petals. At the minute the oldest
   carp comes up through the figure and breaks it, and the current brings the petals back as the next. */
Myth.themes.hanaikada = (() => {
  const INK = '#10162f';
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
    { const V = curve([[X(.56), Y(-.075)], [X(.66), Y(-.080)], [X(.75), Y(-.150)], [X(.85), Y(-.300)], [X(.94), Y(-.420)], [X(.992), Y(-.440)], [X(.975), Y(-.330)], [X(.930), Y(-.190)], [X(.885), Y(-.080)], [X(.862), Y(.010)], [X(.890), Y(.095)], [X(.925), Y(.205)], [X(.955), Y(.330)], [X(.960), Y(.420)], [X(.900), Y(.385)], [X(.82), Y(.255)], [X(.74), Y(.135)], [X(.66), Y(.076)], [X(.56), Y(.075)]], true, 12), ray = q => { const a = Math.abs(q), s = Math.sign(q) || 1; return [[X(.60), Y(.045 * q)], [X(.70), Y((.010 + .070 * a) * s)], [X(.80), Y((.020 + .195 * a) * s)], [X(.875 + .075 * a), Y((.030 + .355 * a) * s)]]; };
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
  // eight things that fell from the tree
  function petals() {
    const [c, x] = sheet(512, 256), P = ['#fbe3e4', '#f7c9d2', '#fff4ef', '#f3b2c2']; seed(77);
    const one = (r, sq, col, deep) => { const L = curve([[0, r], [-r * .52, r * .42], [-r * .74 * sq, -r * .28], [-r * .40 * sq, -r * .86], [-r * .06, -r * .66], [r * .10, -r * .70], [r * .44 * sq, -r * .90], [r * .76 * sq, -r * .24], [r * .50, r * .46]], true, 8); blob(x, L, col); x.save(); trace(x, L, true); x.clip(); for (let i = 0; i < 5; i++) drag(x, [[ra(-3, 3), r], [(i - 2) * r * .22, r * .1], [(i - 2) * r * .30, -r * .3]], r * .20, deep, .85); drag(x, [[-r * .55, -r * .4], [-r * .2, -r * .62], [r * .4, -r * .6]], r * .28, '#ffffff', .7); x.restore(); pen(x, L.filter((_, i) => i % 6 === 0), r * .075, { col: '#8d3557', closed: true }); };
    for (let i = 0; i < 8; i++) { x.save(); x.translate((i & 3) * 128 + 64, (i >> 2) * 128 + 64);
      if (i < 5) { x.scale([1, .80, 1, .62, .9][i], 1); x.rotate(ra(-.2, .2)); one(50, [1, .9, 1.05, .8, 1][i], P[i % 4], ['#ee9db3', '#e58aa6', '#f3b2c2', '#d9708f', '#ee9db3'][i]); }
      else if (i === 5) { x.scale(.95, .62); one(50, 1, '#f7c9d2', '#e07c9b'); x.scale(1, 1 / .62); const L = curve([[-34, -26], [0, -10], [38, -24], [30, 6], [0, 16], [-28, 4]], true, 8); blob(x, L, '#fff4ef'); pen(x, L.filter((_, q) => q % 6 === 0), 3.4, { col: '#8d3557', closed: true }); }
      else { for (let q = 0; q < 5; q++) { x.save(); x.rotate(q / 5 * TAU + (i === 6 ? .1 : .5)); x.translate(0, -31); one(28, 1.05, P[(q + i) % 3], '#ee9db3'); x.restore(); } x.fillStyle = '#c94a6c'; x.beginPath(); x.arc(0, 0, 7, 0, TAU); x.fill(); for (let q = 0; q < 9; q++) { const a = q / 9 * TAU + ra(-.2, .2), l = ra(13, 21); pen(x, [[0, 0], [Math.cos(a) * l, Math.sin(a) * l]], 2.2, { col: '#c94a6c' }); x.fillStyle = '#f0b83e'; x.beginPath(); x.arc(Math.cos(a) * l, Math.sin(a) * l, 3.2, 0, TAU); x.fill(); } }
      x.restore(); }
    return c;
  }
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
    const [c, x] = sheet(1024, 512); seed(21);
    const cell = (i, f) => { x.save(); x.translate((i & 1) * 512 + 256, 256); f(); x.restore(); };
    cell(0, () => { pad(x, 232, .7);
      // the frog: haunches, back, head turned a little; it sits on the leaf, so the leaf darkens under it
      x.save(); x.translate(34, 20); x.rotate(-.5); x.globalAlpha = .55; blob(x, patch(8, 16, 104, 92, 11, .08), INK); x.globalAlpha = 1; const G = '#a8c94a', g2 = '#6f9a3a';
      for (const s of [-1, 1]) { const leg = curve([[30, 30 * s], [70, 66 * s], [20, 96 * s], [-24, 84 * s], [6, 60 * s]], true, 8); blob(x, leg, g2); pen(x, leg.filter((_, i) => i % 6 === 0), 6, { col: INK, closed: true }); for (let q = 0; q < 3; q++) pen(x, [[-18, 88 * s], [-40 - q * 6, (98 - q * 11) * s]], 9, { col: g2 }); const arm = curve([[-44, 34 * s], [-66, 62 * s], [-92, 66 * s]], false, 8); pen(x, arm.filter((_, i) => i % 4 === 0), 19, { col: INK }); pen(x, arm.filter((_, i) => i % 4 === 0), 11, { col: g2 }); for (let q = -1; q < 2; q++) pen(x, [[-90, 66 * s], [-108, (66 + q * 12) * s]], 7, { col: INK }); }
      const B = curve([[78, 0], [60, 40], [10, 54], [-50, 48], [-92, 26], [-104, 0], [-92, -26], [-50, -48], [10, -54], [60, -40]], true, 10); blob(x, B, G); x.save(); trace(x, B, true); x.clip(); drag(x, [[70, 34], [0, 48], [-80, 36]], 26, g2, .4); for (const y of [-20, 20]) drag(x, [[62, y * .7], [0, y], [-52, y * .9]], 9, '#e6ee9a', .3); for (let i = 0; i < 9; i++) { x.fillStyle = g2; x.beginPath(); x.ellipse(ra(-30, 60), ra(-36, 36), ra(4, 9), ra(3, 7), 0, 0, TAU); x.fill(); } x.restore(); pen(x, B.filter((_, i) => i % 5 === 0), 7, { col: INK, closed: true });
      for (const s of [-1, 1]) { x.fillStyle = INK; x.beginPath(); x.arc(-66, 37 * s, 19, 0, TAU); x.fill(); x.fillStyle = G; x.beginPath(); x.arc(-66, 36 * s, 14.5, 0, TAU); x.fill(); x.fillStyle = '#f3d27a'; x.beginPath(); x.ellipse(-69, 39 * s, 9.5, 8, 0, 0, TAU); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(-70, 40 * s, 7, 3.2, 0, 0, TAU); x.fill(); }
      x.restore(); });
    cell(1, () => { pad(x, 226, 2.6, { c: ['#256e66', '#3f957a', '#174e55', '#7dbb7c'] });
      x.save(); x.translate(-40, -34); x.globalAlpha = .5; blob(x, patch(14, 20, 122, 112, 11, .1), INK); x.globalAlpha = 1;
      for (const [n, r, w, a0, c1, c2] of [[9, 118, 38, 0, '#f2a9bd', '#cf5f86'], [8, 88, 34, .3, '#f9cdd6', '#e07c9b'], [6, 56, 27, .1, '#fff0ee', '#f2a9bd']]) for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU + a0 + ra(-.06, .06)); const L = curve([[0, 0], [w * .75, -r * .42], [w * .62, -r * .78], [0, -r], [-w * .62, -r * .78], [-w * .75, -r * .42]], true, 8); blob(x, L, c1); x.save(); trace(x, L, true); x.clip(); for (let q = -2; q < 3; q++) drag(x, [[q * 2, -r * .96], [q * w * .24, -r * .62], [q * w * .1, -r * .2]], 8, q & 1 ? c2 : '#fff6f2', .8); x.restore(); pen(x, L.filter((_, q) => q % 6 === 0), 4.2, { col: '#6b2148', closed: true }); x.restore(); }
      x.fillStyle = '#efc046'; x.beginPath(); x.arc(0, 0, 21, 0, TAU); x.fill(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; pen(x, [[Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a) * 29, Math.sin(a) * 29]], 4, { col: i & 1 ? '#d8902c' : '#efc046' }); } x.fillStyle = '#7f9a3a'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.cos(i) * 9, Math.sin(i) * 9, 3, 0, TAU); x.fill(); } x.restore(); });
    return c;
  }
  // the boat, bow to the left: planks, a mat, a coil of rope, a basket of petals, and a hat with somebody under it
  function boat() {
    const [c, x] = sheet(512, 256); seed(5); x.translate(256, 128);
    const L = curve([[-236, 0], [-170, -36], [-60, -58], [80, -58], [190, -42], [216, -20], [216, 20], [190, 42], [80, 58], [-60, 58], [-170, 36]], true, 10); blob(x, L, '#8a5232'); const I = L.map(([a, b]) => [a * .88 + 4, b * .74]); blob(x, I, '#4a2a2c'); x.save(); trace(x, I, true); x.clip(); for (let i = -4; i < 5; i++) { drag(x, [[-210, i * 10], [0, i * 11 + ra(-1, 1)], [210, i * 10]], 9, i & 1 ? '#a4683e' : '#b97c48', .15); } for (const X of [-120, -20, 130]) { x.fillStyle = '#6b3c2c'; x.fillRect(X, -60, 17, 120); pen(x, [[X, -50], [X + 1, 50]], 4, { col: INK }); pen(x, [[X + 17, -50], [X + 18, 50]], 5.5, { col: INK }); } x.globalAlpha = .4; drag(x, [[-200, 34], [0, 50], [200, 38]], 24, INK, .2); x.globalAlpha = 1; x.restore();
    pen(x, I.filter((_, i) => i % 6 === 0), 4, { col: INK, closed: true }); pen(x, L.filter((_, i) => i % 6 === 0), 7, { col: INK, closed: true }); drag(x, [[-180, -36], [-60, -53], [90, -53]], 6, '#d9a066', .5);
    // basket
    x.fillStyle = '#c99a55'; x.beginPath(); x.arc(172, 2, 27, 0, TAU); x.fill(); for (let i = 0; i < 9; i++) { x.fillStyle = i & 1 ? '#f7c9d2' : '#fff4ef'; x.beginPath(); x.ellipse(172 + ra(-15, 15), 2 + ra(-15, 15), 8, 5.5, ra(0, 3), 0, TAU); x.fill(); } x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(172, 2, 27, 0, TAU); x.stroke();
    // shoulders, knees, then the hat
    blob(x, patch(66, 0, 34, 50, 10, .06), '#27406f'); pen(x, patch(66, 0, 34, 50, 10, .05).filter((_, i) => i % 6 === 0), 6, { col: INK, closed: true }); x.fillStyle = '#31507f'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(24, 16 * s, 24, 11, 0, 0, TAU); x.fill(); x.lineWidth = 4.5; x.stroke(); }
    const H = patch(62, 0, 45, 45, 14, .03); x.globalAlpha = .45; blob(x, H.map(([a, b]) => [a + 6, b + 9]), INK); x.globalAlpha = 1; blob(x, H, '#e3bd70'); x.save(); trace(x, H, true); x.clip(); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; drag(x, [[62 + Math.cos(a) * 5, Math.sin(a) * 5], [62 + Math.cos(a) * 26, Math.sin(a) * 26], [62 + Math.cos(a) * 46, Math.sin(a) * 46]], 6, Math.cos(a + 2.3) > 0 ? '#f6dc9a' : '#bd8d48', .4); } x.strokeStyle = '#a87738'; for (const r of [15, 27, 38]) { x.lineWidth = 2; x.beginPath(); x.arc(62, 0, r, 0, TAU); x.stroke(); } x.restore(); pen(x, H.filter((_, i) => i % 6 === 0), 6, { col: INK, closed: true }); x.fillStyle = INK; x.beginPath(); x.arc(62, 0, 4.5, 0, TAU); x.fill();
    // the lantern on its pole over the bow
    pen(x, [[-120, 0], [-180, -4], [-226, -2]], 8, { col: INK }); x.fillStyle = '#ffdf8e'; x.beginPath(); x.ellipse(-222, 0, 20, 20, 0, 0, TAU); x.fill(); x.fillStyle = '#fff8dc'; x.beginPath(); x.arc(-225, -3, 11, 0, TAU); x.fill(); x.strokeStyle = '#c2572e'; x.lineWidth = 3; for (const r of [8, 14]) { x.beginPath(); x.arc(-222, 0, r, 0, TAU); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(-222, 0, 20, 0, TAU); x.stroke();
    return c;
  }
  function oar() { const [c, x] = sheet(256, 64); seed(3); pen(x, [[8, 32], [120, 31], [180, 32]], 15, { col: INK }); pen(x, [[10, 32], [120, 31], [180, 32]], 8, { col: '#c08a4e' }); const L = curve([[164, 24], [240, 12], [250, 32], [240, 50], [164, 40]], true, 8); blob(x, L, '#c08a4e'); drag(x, [[176, 28], [240, 24]], 9, '#e2b476', .4); pen(x, L.filter((_, i) => i % 6 === 0), 5, { col: INK, closed: true }); return c; }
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
uniform vec3 uLamp;                               /* the lantern: where, and how bright */
float glow(vec2 p){float d=length(p-uLamp.xy)/uLamp.z;d+=.16*(noise(p*vec2(22.,60.))-.5);return .34*smoothstep(1.,.93,d)+.33*smoothstep(.62,.56,d)+.33*smoothstep(.32,.27,d);}
`;
  // what lies under the surface: flat tones laid with a wide dry brush, and the round stones of the bed showing through where it is shallow
  const FLOOR = WATER + `
out vec4 o;uniform sampler2D uP;uniform vec3 deep,mid,low,weed;
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=gl_FragCoord.xy/uRes.y;p+=slope(uv)*.05;
  vec2 b=mat2(.94,.34,-.34,.94)*p;float hair=noise(b*vec2(9.,170.)),big=noise(b*vec2(1.5,2.6)+vec2(uT*.008,3.))*.72+noise(b*vec2(5.,13.)+7.)*.28;
  float n=big+(hair-.5)*.16;
  vec3 c=mix(deep,mid,smoothstep(.52,.535,n));c=mix(c,low,smoothstep(.375,.36,n));
  vec4 s=texture(uP,p*vec2(.62,1.24)+vec2(.13,.21));float show=smoothstep(.40,.60,big+.10*(hair-.5));
  c=mix(c,low,show*.75*smoothstep(.3,.7,s.b));c=mix(c,weed,show*.42*smoothstep(.4,.7,s.g));c=mix(c,weed*1.22,show*.60*smoothstep(.4,.7,s.r));
  o=vec4(c+dither(gl_FragCoord.xy),1.);}`;
  // the surface: the moon lying on it, the pale lines a painter puts for light, and every ring that anything has made
  const SURF = WATER + `
out vec4 o;uniform sampler2D uL;uniform vec3 line,moonc,crat,ringl,ringd,warm,glowc;uniform vec3 uMoon;uniform vec3 uNear[4];uniform vec4 uText;uniform vec2 uHull;
void main(){vec2 uv=gl_FragCoord.xy/uRes,p=gl_FragCoord.xy/uRes.y,g=slope(uv);vec4 c=vec4(0.);
  vec2 q=p+clamp(g*.16,-.012,.012);float onMoon=0.;
  if(uLamp.z>.002){vec2 r=p+clamp(g*.2,-.010,.010)-uLamp.xy;vec2 e=vec2(.95*r.x-.31*r.y,.31*r.x+.95*r.y);float far=length(e*vec2(.80,1.22))/uLamp.z+.34*(noise(p*vec2(9.,16.)+3.)-.5);c=mix(c,vec4(mix(glowc,warm,.30),1.),.36*smoothstep(1.05,.0,far));
    float back=-dot(r,uHull),side=abs(r.x*uHull.y-r.y*uHull.x);float vee=step(.02,back)*smoothstep(.013,.006,abs(side-.012-back*.30))*smoothstep(.30,.12,back);
    /* dabs of a loaded brush: long and close by the hull, small and few further out; the hull parts them */
    for(int k=0;k<2;k++){float hh=k==0?.0135:.0215;vec2 u=vec2(e.x+.006*sin(p.y*60.+uT*1.3),e.y+.004*sin(p.x*38.+uT*1.7))/vec2(hh*4.6,hh);u.y+=float(k)*.5;float row=floor(u.y);u.x+=h1(row+float(k)*31.)*7.+.25*sin(uT*.8+row);vec2 id=vec2(floor(u.x),row),f=fract(u)-.5;float rn=hash(id+float(k)*17.),live=.5+.5*sin(uT*(1.+rn*1.6)+rn*40.);
      float reach=(.98-far)*(.45+.85*rn)-.13*live;float z=clamp(reach*2.3,0.,1.),w=.49*z,lens=(1.-pow(abs(f.x-.12*(rn-.5))/max(w,.001),2.))*(.15+.27*rn)*(.45+.55*z);float a=smoothstep(-.03,.05,lens-abs(f.y+.22*f.x*(rn-.5)))*step(.02,reach);
      vec3 gold=mix(mix(warm,vec3(1.,.96,.78),.70),mix(warm,vec3(.66,.31,.16),.75),smoothstep(.10,.80,far+.5*(rn-.5)));c=mix(c,vec4(gold,1.),a*mix(.97,.42,smoothstep(.2,.95,far))*(1.-vee));}
    c=mix(c,vec4(glowc,1.),vee*.5*smoothstep(1.2,.5,far));}
  if(uMoon.z>0.){vec2 m0=p+clamp(g*.30,-.022,.022)-uMoon.xy;vec2 m=vec2(.96*m0.x-.27*m0.y,.27*m0.x+.96*m0.y);float r0=length(m)/uMoon.z;if(r0<2.){
    m+=uMoon.z*.022*vec2(sin(m.y*31.+uT*.8),sin(m.x*23.+uT*.6));float wob=.028*(noise(m*16.+uT*.10)-.5);m.x+=uMoon.z*(.05*step(m.y,-.52*uMoon.z)-.045*step(.13*uMoon.z,m.y));float a=smoothstep(1.,.97,length(m)/uMoon.z+wob);
    /* the rim comes away in dabs, big ones and crumbs, more to one side than the other; and a few troughs lie open in the middle */
    float trough=0.;for(int k=0;k<2;k++){float hh=uMoon.z*(k==0?.21:.13);vec2 u=m/vec2(hh*4.2,hh)+float(k)*.5;float row=floor(u.y);u.x+=h1(row*3.7+float(k)*9.)*5.+.16*sin(uT*.55+row*2.);vec2 id=vec2(floor(u.x),row),f=fract(u)-.5;float rn=hash(id+float(k)*23.),r2=hash(id.yx+7.);
      float w=.16+.32*rn,l=(1.-pow(abs(f.x)/w,2.))*(.16+.26*r2);float dab=smoothstep(-.02,.05,l-abs(f.y+.25*f.x*(r2-.5)));vec2 at=(vec2(id.x+.5-(h1(row*3.7+float(k)*9.)*5.+.16*sin(uT*.55+row*2.)),row+.5)-float(k)*.5)*vec2(hh*4.2,hh);float ra=length(at)/uMoon.z;
      float side=.5+.5*dot(normalize(at+.0001),vec2(.55,-.83));if(ra>.92&&ra<1.10+.36*side&&at.x<uMoon.z*1.12)a=max(a,dab*step(.72+.40*(ra-.92),rn));if(k==1&&ra<.86&&ra>.30&&rn>.86)trough=max(trough,dab);}
    for(int k=0;k<4;k++){float fk=float(k),y0=(k==0?-.52:k==1?-.17:k==2?.13:.55)*uMoon.z,s=mod(fk,2.)<.5?1.:-1.,X=m.x/uMoon.z*s,tip=-.55+.30*h1(fk*3.+1.)+.10*sin(uT*.35+fk*2.),u=clamp((X-tip)/(1.15-tip),0.,1.),yy=m.y-y0-uMoon.z*(.05*sin(m.x*26.+uT*.7+fk*2.)+.10*(X-.4)*(X-.4)*s);float th=uMoon.z*(k==0?.13:k==3?.075:.034)*pow(u,1.3)*(.7+.6*noise(vec2(m.x*30.,fk*7.)));if(k==3)th*=smoothstep(.36,.50,noise(vec2(X*7.+uT*.08,3.)));a*=1.-step(tip,X)*smoothstep(th+.0015,th-.0015,abs(yy))*.96;}
    vec3 mc=mix(moonc,crat,smoothstep(.56,.60,noise(m/uMoon.z*1.9+4.)*.9+.10*noise(m*vec2(30.,60.)))*.8);mc=mix(mc,crat,smoothstep(1.,1.25,r0)*.7);mc=mix(mc,crat,trough*.8);a*=.965;c=mix(c,vec4(mc,1.),a);onMoon=a;}}
  /* lines of light: they run with the current, and gather where something makes the water steep; the deep middle has none */
  vec2 l=mat2(.94,.34,-.34,.94)*q+.012*vec2(sin(q.y*21.+uT*.7),sin(q.x*13.+uT*.9));float by=smoothstep(.36,.68,noise(q*vec2(1.5,2.2)+vec2(uT*.03,5.)));for(int i=0;i<4;i++)by=max(by,smoothstep(uNear[i].z*1.9,uNear[i].z*1.1,length(p-uNear[i].xy)));
  vec2 lu=l*vec2(.72,1.44)+vec2(uT*.008,0.);float ln=texture(uL,lu).a*smoothstep(.0,.10,by-1.+textureLod(uL,lu,2.5).a*1.25);
  c=mix(c,vec4(line,1.),ln*.50*(1.-onMoon));
  float s=dot(g,vec2(-.55,.83));
  c=mix(c,vec4(ringd,1.),smoothstep(.02,.09,-s)*.40*(1.-onMoon));
  /* the date is read here: keep it quiet under the words */
  vec2 w=abs(p-uText.xy)-uText.zw;c=mix(c,vec4(ringd,1.),.36*smoothstep(.07,-.02,length(max(vec2(w.x*.22,w.y)+.02,0.))-.02));
  o=c;}`;
  const FISHV = `#version 300 es
precision highp float;in vec2 a;in vec2 b;out vec2 v;out vec2 w;uniform vec2 uRes,uOff;void main(){v=b;w=(a+uOff);gl_Position=vec4(w*uRes.y/uRes*2.-1.,0.,1.);}`;
  const FISH = WATER + `
in vec2 v;in vec2 w;out vec4 o;uniform sampler2D uP;uniform vec3 sea,mul,warm;uniform float uDeep,uFlat,uFade;uniform vec4 uCut;uniform float uBlink,uPulse;
void main(){vec2 g=slope(gl_FragCoord.xy/uRes);vec2 q=v+g*vec2(.10,.22);if(uPulse!=0.){vec2 z=v*512.-vec2(262.,285.);q-=z/512.*uPulse*exp(-dot(z,z)/5200.);}if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 t=textureGrad(uP,uCut.xy+q*uCut.zw,dFdx(v)*uCut.zw,dFdy(v)*uCut.zw);if(t.a<.01)discard;vec3 c=t.rgb/t.a;if(uBlink>.5){vec2 z=v*512.;float e=min(length(z-vec2(248.,343.)),length(z-vec2(210.7,275.)));c=mix(c,vec3(.62,.74,.27),step(e,12.5));c=mix(c,vec3(.06,.09,.18),step(e,12.5)*step(abs(min(abs(dot(z-vec2(248.,343.),vec2(.48,-.88))),abs(dot(z-vec2(210.7,275.),vec2(.48,-.88))))),1.5));}c*=mul;c=mix(c,c*warm*1.7+warm*.08,min(1.,glow(w)*2.)*.6);
  c=mix(c,sea,uDeep);float a=t.a*uFade;if(uFlat>0.){c=sea;a*=uFlat;}o=vec4(c*a,a);}`;
  const PV = `#version 300 es
precision highp float;in vec4 a;in vec2 b;out vec4 k;out vec2 w;uniform vec2 uRes,uOff;uniform float uSc;void main(){w=a.xy+uOff;k=vec4(a.z,b,1.);gl_PointSize=a.w*uRes.y*uSc;gl_Position=vec4(w*uRes.y/uRes*2.-1.,0.,1.);}`;
  const PF = WATER + `
in vec4 k;in vec2 w;out vec4 o;uniform sampler2D uP;uniform vec3 mul,warm,sea;uniform float uFlat,uFade;
void main(){vec2 q=gl_PointCoord-.5;float c=cos(k.x),s=sin(k.x);q=mat2(c,s,-s,c)*q*1.12+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 t=texture(uP,(q+vec2(mod(k.y,4.),floor(k.y/4.)))/vec2(4.,2.),-.6);if(t.a<.02)discard;vec3 p=t.rgb/t.a*mul*(1.-.20*k.z);p=mix(p,p*warm*1.8+warm*.06,glow(w)*.75);float a=t.a*uFade*uK;if(uFlat>0.){p=sea;a*=uFlat;}o=vec4(p*a,a);}`;
  const VEIL = `
out vec4 o;uniform vec3 cV,cW;void main(){float a=.955*smoothstep(0.,1.,uDim),b=.93*smoothstep(.10,.62,1.-hush(gl_FragCoord.xy)+.30*(noise(gl_FragCoord.xy/uRes.y*vec2(5.,42.))-.5)*step(1.,uCalm.z));o=vec4(cV*a+cW*b*(1.-a),a+b*(1.-a));}`;
  const DAY = paints({
    isha: { deep: '#122a55', mid: '#17386a', low: '#0c1d43', weed: '#1b4a68', line: '#6fa6bd', moonc: '#fbeec0', crat: '#ecd596', ringl: '#cfe9dc', ringd: '#0a1636', mul: [.97, .95, 1], pet: [1, .97, 1], leaf: [.80, .90, 1], lamp: [1], moon: [1], sh: '#081230', gl: '#2c5f6e' },
    fajr: { deep: '#24487a', mid: '#3d6b94', low: '#1a3463', weed: '#2f6d82', line: '#f3bfa4', moonc: '#ffe9cf', crat: '#f5cfae', ringl: '#ffe3cc', ringd: '#152a56', mul: [.95, .92, 1], pet: [1, .97, .98], leaf: [.95, .93, 1], lamp: [.75], moon: [.8], sh: '#10224a', gl: '#5a7f8c' },
    sunrise: { deep: '#2a7f8f', mid: '#46a39c', low: '#1d6480', weed: '#2c8a7a', line: '#ffe6ae', moonc: '#ffd873', crat: '#ffc95c', ringl: '#fff3cf', ringd: '#17566e', mul: [1.04, 1, .92], pet: [1, .99, .96], leaf: [1.1, 1.05, .9], lamp: [.12], moon: [.7], sh: '#124a5e', gl: '#7fb58f' },
    dhuhr: { deep: '#1f8f9b', mid: '#37b0ac', low: '#167385', weed: '#2a9a80', line: '#d8f7e2', moonc: '#fff6c8', crat: '#ffeea0', ringl: '#f3fff2', ringd: '#116073', mul: [1.05, 1.04, 1], pet: [1, 1, 1], leaf: [1.12, 1.12, .98], lamp: [0], moon: [0], sh: '#0f5468', gl: '#5cc0b0' },
    asr: { deep: '#2c8a86', mid: '#5aa98b', low: '#1f6c78', weed: '#4a9068', line: '#fbeaa8', moonc: '#ffe49a', crat: '#ffd67a', ringl: '#fff4c9', ringd: '#175a66', mul: [1.07, 1.02, .90], pet: [1, .98, .93], leaf: [1.15, 1.05, .85], lamp: [.05], moon: [0], sh: '#134c58', gl: '#8dbb80' },
    maghrib: { deep: '#4a2f72', mid: '#7d4580', low: '#33225c', weed: '#5a4a7c', line: '#ffb27c', moonc: '#ffc27c', crat: '#f5a062', ringl: '#ffdcae', ringd: '#241649', mul: [1.02, .88, .94], pet: [1, .93, .92], leaf: [.98, .86, 1], lamp: [.9], moon: [.85], sh: '#1d1140', gl: '#9a4f6e' },
  }), tint = mixer(DAY);

  let half_ = 0; const GW = 128, NS = 40, PER = 236, FREE = 150, NP = PER * 4 + FREE + 8;
  let G = {}, T, wtex, GH = 58, hgt, vel, tmp, fishMesh, petMesh, quad, FL, SU, FI, PE, VE;
  const px = new Float32Array(NP), py = new Float32Array(NP), vx = new Float32Array(NP), vy = new Float32Array(NP), rot = new Float32Array(NP), spin = new Float32Array(NP), size = new Float32Array(NP), kind = new Float32Array(NP), dark = new Float32Array(NP), tx = new Float32Array(NP), ty = new Float32Array(NP), mode = new Uint8Array(NP), when = new Float32Array(NP), pdat = new Float32Array(NP * 6);
  let spots = [[], [], [], []], fresh = true, pend = [], carpS = [], boatS, last = null, turnSeen = -1, A = 2.2, elder, bigOne = null, nextBig = 14, tapSeen = -99, rain = 0, wasPk = false, line_ = [], nth = [], whirl = [], shownS = '0000', shownX = [0, 0, 0, 0], falls = [], fallAt = 3;
  const rnd = (a, b) => a + (b - a) * Math.random();
  // something touches the water at (x, y): v is how hard, r how wide in cells
  function touch(x, y, v, r = 1.4) { const cx = x / A * GW, cy = y * GH, R2 = Math.ceil(r * 2); for (let j = Math.max(1, Math.floor(cy - R2)); j <= Math.min(GH - 2, cy + R2); j++) for (let i = Math.max(1, Math.floor(cx - R2)); i <= Math.min(GW - 2, cx + R2); i++) { const d = ((i - cx) ** 2 + (j - cy) ** 2) / (r * r); vel[j * GW + i] += v * Math.exp(-d); } }
  function ripple() { for (let j = 1; j < GH - 1; j++) for (let i = 1, o = j * GW + 1; i < GW - 1; i++, o++) vel[o] = (vel[o] + (hgt[o - 1] + hgt[o + 1] + hgt[o - GW] + hgt[o + GW] - 4 * hgt[o]) * .21) * .984; for (let o = 0; o < hgt.length; o++) hgt[o] = (hgt[o] + vel[o]) * .996; }
  const LN = [0, 0], lean = (x, y) => { const i = Math.max(1, Math.min(GW - 2, x / A * GW | 0)), j = Math.max(1, Math.min(GH - 2, y * GH | 0)), o = j * GW + i; LN[0] = hgt[o + 1] - hgt[o - 1]; LN[1] = hgt[o + GW] - hgt[o - GW]; return LN; };
  function newCarp(tx_, L, sp) { const x = rnd(.2, A - .2), y = rnd(.1, .9), a = rnd(0, TAU), n = []; for (let i = 0; i < NS; i++) n.push([x - Math.cos(a) * L * i / (NS - 1), y - Math.sin(a) * L * i / (NS - 1)]); return { k: tx_, L, a, w: 0, v: sp, sp, n, ph: rnd(0, 9), go: [rnd(0, A), rnd(0, 1)], until: 0, deep: .30, kick: 0 }; }
  function swim(c, dt, t, grow, goal, push) {
    const h = c.n[0], L = c.L * grow; let gx = c.go[0] - h[0], gy = c.go[1] - h[1];
    if (!goal && (t > c.until || Math.hypot(gx, gy) < .16)) { c.go = [rnd(-.15, A + .15), rnd(-.1, 1.1)]; c.until = t + rnd(9, 20); }
    let want = Math.atan2(gy, gx) - c.a; want = Math.atan2(Math.sin(want), Math.cos(want));
    // carp beat their tails a few times, then glide
    if (t > (c.beatAt || 0)) { c.beatAt = t + rnd(1.6, 4.2); c.kickTo = rnd(.7, 1.5); } c.kick += ((c.kickTo || 1) * (t < c.beatAt - 1.2 ? 1 : .45) - c.kick) * Math.min(1, dt * 2);
    const rate = goal ? 2.6 : Math.min(.6, .02 + c.v / (L * .62));   /* it cannot turn on the spot */
    c.w += (Math.max(-rate, Math.min(rate, want * (goal ? 3 : 1.1))) - c.w) * Math.min(1, dt * 3); c.a += c.w * dt;
    const v = push || c.sp * (.55 + .75 * c.kick); if (!c.ride) c.v += (v - c.v) * Math.min(1, dt * 1.8); c.ph += dt * (2.2 + c.v * 13) * (push ? 1.2 : 1);
    if (c.ride) { [h[0], h[1], c.a] = c.ride; c.w = 0; } else { h[0] += Math.cos(c.a) * c.v * dt; h[1] += Math.sin(c.a) * c.v * dt; }
    const seg = L / (NS - 1); for (let i = 1; i < NS; i++) { const p = c.n[i - 1], q = c.n[i]; let dx = q[0] - p[0], dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1; q[0] = p[0] + dx / l * seg; q[1] = p[1] + dy / l * seg; }
    if (h[0] < -L * 1.6 || h[0] > A + L * 1.6 || h[1] < -L * 1.6 || h[1] > 1 + L * 1.6) c.go = [A / 2, .5];
  }
  const rib = new Float32Array(NS * 2 * 4), finv = new Float32Array(6 * 4 * 2);
  function shape(c, L) {
    const amp = L * (.030 + .05 * Math.min(1, c.v * 3)), H = L * KH / KW / 2, S2 = c.sp2 ||= Array.from({ length: NS }, () => [0, 0, 0, 0]);
    for (let i = 0; i < NS; i++) {
      const u = i / (NS - 1), p = c.n[i], q = c.n[Math.min(NS - 1, i + 1)], r = c.n[Math.max(0, i - 1)]; let dx = r[0] - q[0], dy = r[1] - q[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const s = amp * (.10 + Math.pow(u, 1.6) * 1.25) * Math.sin(c.ph - u * 5.2), X = p[0] - dy * s, Y = p[1] + dx * s; S2[i][0] = X; S2[i][1] = Y; S2[i][2] = dx; S2[i][3] = dy;
    }
    for (let z = 0; z < 3; z++) for (let i = 1; i < NS - 1; i++) { const a = c.sp2[i - 1], b = c.sp2[i + 1], p = c.sp2[i]; p[0] = (a[0] + 2 * p[0] + b[0]) / 4; p[1] = (a[1] + 2 * p[1] + b[1]) / 4; }
    for (let i = 0; i < NS; i++) { const a = c.sp2[Math.max(0, i - 3)], b = c.sp2[Math.min(NS - 1, i + 3)], p = c.sp2[i]; let dx = a[0] - b[0], dy = a[1] - b[1]; const l = Math.hypot(dx, dy) || 1, u = i / (NS - 1), o = i * 8; dx /= l; dy /= l; p[2] = dx; p[3] = dy; rib[o] = p[0] - dy * H; rib[o + 1] = p[1] + dx * H; rib[o + 2] = u; rib[o + 3] = 0; rib[o + 4] = p[0] + dy * H; rib[o + 5] = p[1] - dx * H; rib[o + 6] = u; rib[o + 7] = 1; }
    // the arms: out on the glide, folded on the beat
    const root = c.sp2[7]; for (const s of [1, -1]) {
      const slow = 1.1 - Math.min(1, c.v * 2.5), flap = -.12 + .55 * slow + .40 * Math.sin(c.ph * .5 + (s > 0 ? 0 : .9)) * slow - (s * c.w) * .45, z = L * .19 * (.80 + .22 * Math.cos(c.ph * .5 + (s > 0 ? .4 : 1.6))), bx = -root[2], by = -root[3], a = Math.atan2(by, bx) - s * (.25 + flap), ca = Math.cos(a), sa = Math.sin(a), ox = root[0] + -root[3] * s * L * .046, oy = root[1] + root[2] * s * L * .046, P = (u, v) => { const X = (u - .05) * z, Y = -(v - .10) * z * -s; return [ox + ca * X + sa * Y * 1, oy + sa * X - ca * Y * 1, u, v]; };
      finv.set([...P(0, 0), ...P(1, 0), ...P(0, 1), ...P(0, 1), ...P(1, 0), ...P(1, 1)], s > 0 ? 0 : 24); }
    (c.ribC ||= new Float32Array(rib.length)).set(rib); (c.finC ||= new Float32Array(finv.length)).set(finv); c.shL = L;   // it is drawn again this frame, twice
  }
  // the time, as places on the water
  function plot(d, s, xs, clock) {
    const TW = 1024, TH = 384, DH = 226, sp = .0415, D = (x, y) => d[Math.max(0, Math.min(TH - 1, Math.round(TH / 2 - y * DH))) * TW + Math.max(0, Math.min(TW - 1, Math.round(TW / 2 + x * DH)))];
    return xs.map((X, i) => { const L = []; for (let r = -14; r <= 14; r++) for (let q = -12; q <= 12; q++) { let x = X + (q + (r & 1 ? .5 : 0)) * sp + rnd(-.006, .006), y = r * sp * .87 + rnd(-.006, .006); if (Math.abs(x - X) > .5) continue; let v = D(x, y); if (v > .014) continue; for (let z = 0; z < 3 && v > -.022; z++) { const gx = D(x + .01, y) - D(x - .01, y), gy = D(x, y + .01) - D(x, y - .01), l = Math.hypot(gx, gy) || 1; x -= gx / l * (v + .024); y -= gy / l * (v + .024); v = D(x, y); } L.push([x, y]); }
      for (let a = L.length - 1; a > 0; a--) { const b = Math.random() * (a + 1) | 0; [L[a], L[b]] = [L[b], L[a]]; } return L.slice(0, PER); });
  }
  // the order they come home in: along the stroke, so that they arrive as threads and not as a crowd
  function stringed(L, i) { const Q = Myth.hand.figures(), S = Q[+(shownS[i] || 0)], way = S.flatMap(P => curve(P, false, 8)), X = L.length ? L.reduce((a, p) => a + p[0], 0) / L.length : 0, key = p => { let b = 0, d = 9; way.forEach((w, n) => { const e = (w[0] * 1.04 + shownX[i] - p[0]) ** 2 + (-w[1] * .94 - p[1]) ** 2; if (e < d) { d = e; b = n; } }); return b; }; const O = L.map(p => [key(p), p]).sort((a, b) => a[0] - b[0]).map(q => q[1]); for (let j = O.length; j < PER; j++) O.push(undefined); return O; }
  // loose ones lie in drifts, against the leaves and along the banks; a few are always on their own
  let heaps = [];
  const strewn = (F, pk) => { const right = A > 1 ? A - .62 * pk : A; if (heaps.pk !== (pk > .5)) { heaps = [[.32, .20, .10], [A * .30, .05, .09], [right - .42, .06, .10], [right - .12, .62, .10], [.06, .36, .07], [right - .3, .93, .09], [A * .42, .985, .08], [right - .06, .34, .05]]; heaps.pk = pk > .5; }
    for (let q = 0; q < 14; q++) { const H = heaps[Math.random() * heaps.length | 0], lone = Math.random() < .16, a = rnd(0, TAU), r = H[2] * Math.sqrt(-Math.log(1 - Math.random() * .98)), x = lone ? rnd(.02, right) : H[0] + Math.cos(a) * r * 1.7, y = lone ? rnd(.02, .98) : H[1] + Math.sin(a) * r * .8, dx = Math.abs(x - F[0]) / F[2], dy = (y - F[1]) / F[2]; if (dx < 1.7 && dy < .60 && dy > -.90 || x > right || pk > .5 && y < .12) continue; return [x, y]; } return [rnd(0, .2), rnd(.12, .3)]; };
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
    font: '400 $px "Yuji Syuku"', gap: .02, colonGap: .36, morphTime: 5, stagger: 0,
    glyph(x, d, slot, cx, cy, h) { x.save(); x.translate(cx, cy); x.fillStyle = '#fff'; for (const S of Myth.hand.figures()[d]) for (const [a, b, w] of curve(S, false, 22)) { x.beginPath(); x.arc(a * h * 1.04, b * h * .94, h * (.056 + w * .30), 0, TAU); x.fill(); } x.restore(); },
    digits(k, d, s, old, clock) { shownS = s; shownX = k.xs; const n = plot(d, s, k.xs, clock); if (old === null || fresh) { spots = n; fresh = true; } else [...s].forEach((c, i) => { if (clock.changed[i]) pend.push({ i, L: n[i], free: false, at: 0 }); else spots[i] = spots[i]; }); },
    async init(k) {
      const g = k.gl; FL = k.quad(FLOOR); SU = k.quad(SURF); FI = k.program(FISHV, FISH, ['a', 'b']); PE = k.program(PV, PF, ['a', 'b']); VE = k.quad(VEIL); if (!FL || !SU || !FI || !PE || !VE) throw new Error('hanaikada');
      fishMesh = k.mesh([['a', 2], ['b', 2]], rib, true); petMesh = k.mesh([['a', 4], ['b', 2]], pdat, true); wtex = k.tex();
      T = await pictures(k, 'hanaikada', ['koi0', 'koi1', 'koi2', 'koi3', 'fins', 'petals', 'pads', 'boat', 'oar', 'shade', 'bed', 'glints']); for (const n of ['bed', 'glints']) { g.bindTexture(g.TEXTURE_2D, T[n]); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT); }
    },
    paint: () => ({ koi0: carp(0), koi1: carp(1), koi2: carp(2), koi3: carp(3), bed: bed(), glints: glints(), fins: (() => { const [c, x] = sheet(384, 384); for (let i = 0; i < 4; i++) x.drawImage(fin(i), (i & 1) * 192, (i >> 1) * 192); return c; })(), petals: petals(), pads: pads(), boat: boat(), oar: oar(), shade: shade() }),
    enter() { tint.reset(); fresh = true; pend = []; last = null; carpS = []; bigOne = null; },
    frame(k, f) {
      const g = k.gl, h = f.H, t = f.t, dt = Math.min(.05, f.dt), pk = k.smooth(0, 1, f.pk), F = [f.box[0] / h, f.box[1] / h, f.box[2] / h], since = f.turn, C = tint.at(k, f), grow = k.mix(1, .72, pk);
      const A1 = f.W / h; if (Math.abs(A1 - A) > .01 || !hgt) { A = A1; GH = Math.max(24, Math.min(240, Math.round(GW / A))); hgt = new Float32Array(GW * GH); vel = new Float32Array(GW * GH); carpS = []; fresh = true; }
      if (!carpS.length) { elder = newCarp('koi0', .86, .10); carpS = [newCarp('koi3', .50, .075), newCarp('koi2', .44, .085), newCarp('koi1', .58, .07), newCarp('koi2', .30, .10), elder]; carpS.forEach((c, i) => { c.fin = +c.k[3]; c.deep = [.46, .30, .34, .50, .16][i]; }); boatS = { x: F[0] - 1.2 * F[2], y: (F[1] - .74 * F[2]) * .6, a: 0, v: .03, ph: 0, q: 3.6 }; }
      /* ---------- who swims where ---------- */
      const now = new Date(), left = 60 - now.getSeconds() - now.getMilliseconds() / 1000, nx = new Date(now.getTime() + 60000), four = d => String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0'), a0 = four(now), a1 = four(nx), will = [0, 1, 2, 3].filter(i => a0[i] !== a1[i]), slot = i => F[0] + k.xs[i] * F[2];
      // the old one's way is laid out when nine seconds are left: one long bend that ends at the figure just as the minute does
      if (elder.dive && t - elder.dive > 2) { elder.dive = 0; elder.up = t; elder.a = Math.PI; elder.w = 0; const y = Math.min(.92, F[1] + .1); elder.n.forEach((n, i) => { n[0] = A + .12 + elder.L * grow * i / (NS - 1); n[1] = y; }); }
      if (!elder.job && !elder.dive && left < 15 && left > 2 && will.length) {
        const n = elder.n[0], E = [slot(3) + .78 * F[2], F[1] - .30 * F[2]], d = Math.hypot(E[0] - n[0], E[1] - n[1]), r = Math.max(.35, d * .55), to = slot(will[0]);
        // of all the ways round, the one with the widest turn: an old fish does not fold itself in half
        let L = null, tight = 1e9, turn_ = 0; for (const ra_ of [.35, .7, 1.1, 1.6]) for (const rb of [.5, .9, 1.4]) for (const up_ of [-.7, -.35, 0, .3]) { const P = [n, [n[0] + Math.cos(elder.a) * ra_, n[1] + Math.sin(elder.a) * ra_], [E[0] + rb, E[1] + up_ * rb], E], W = []; for (let i = 0; i <= 50; i++) { const u = i / 50, v = 1 - u; W.push([0, 1].map(j => v * v * v * P[0][j] + 3 * v * v * u * P[1][j] + 3 * v * u * u * P[2][j] + u * u * u * P[3][j])); }
          let k_ = 0, len = 0; for (let i = 1; i < 50; i++) { const ax = W[i][0] - W[i - 1][0], ay = W[i][1] - W[i - 1][1], bx = W[i + 1][0] - W[i][0], by = W[i + 1][1] - W[i][1], l = Math.hypot(ax, ay) || 1e-4; len += l; k_ = Math.max(k_, Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / l); } const s = Math.max(k_, 3) + len * .5; if (s < tight) { tight = s; L = W; turn_ = k_; } }
        if (turn_ > 4 && left > 6 && !(t - (elder.up || -99) < 9)) elder.dive = t; else {
        const S = [E]; for (let i = 3; i >= will[0]; i--) S.push([slot(i), F[1] + (i & 1 ? .02 : -.10) * F[2]]); S.push([to - .7 * F[2], F[1] + .30 * F[2]], [to - 1.5 * F[2], F[1] + 1.0 * F[2]]); L.push(...curve(S, false, 12).slice(1));
        const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); elder.way = { L, D, at: 0, i: 0, in: D[50] }; elder.job = 1; }
      }
      const goal = false; let push = 0;
      if (elder.job) { const w = elder.way, last_ = w.D[w.D.length - 1], full = 1.55 * F[2]; if (elder.job === 1 && since >= 0 && since < 5 && left > 40) elder.job = 2;
        const v = elder.job === 2 ? full : Math.min(full, Math.max(.01, (w.in - w.at) / Math.max(.12, left) * (1 - .55 * k.smooth(1.5, 6, left)))); elder.v += (v - elder.v) * Math.min(1, dt * (elder.job === 2 ? 5 : 6)); w.at += elder.v * dt; while (w.i < w.D.length - 2 && w.D[w.i + 1] < w.at) w.i++;
        const u = Math.min(1, (w.at - w.D[w.i]) / (w.D[w.i + 1] - w.D[w.i] || 1)), a = w.L[w.i], b = w.L[w.i + 1], b2 = w.L[Math.min(w.L.length - 1, w.i + 3)]; elder.ride = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b2[1] - a[1], b2[0] - a[0])];
        if (w.at >= last_ - .02 || since > 9 && elder.job === 2) { elder.job = 0; elder.ride = null; elder.go = [rnd(0, A * .5), rnd(.1, .9)]; elder.until = t + 8; } }
      const near = elder.job ? 1 : 0; elder.deep += ((near ? .0 : .16) - elder.deep) * Math.min(1, dt * 1.2);
      for (const c of carpS) { if (c !== elder || !elder.job) { for (const o of carpS) if (o !== c) { const m = o.n[14], dx = c.n[0][0] - m[0], dy = c.n[0][1] - m[1], d = Math.hypot(dx, dy); if (d < .42 && (c.shy || 0) < t) { c.shy = t + 3; c.go = [c.n[0][0] + dx / d * .8, c.n[0][1] + dy / d * .8]; c.until = t + 6; } } } const mid = c.n[12], hid = Math.abs(mid[0] - F[0]) < 1.45 * F[2] && Math.abs(mid[1] - F[1] + .1 * F[2]) < .68 * F[2] && !(c === elder && elder.job) || [2, 8, 14, 20, 26].some(i => c.n[i] && Math.abs(c.n[i][0] - F[0]) < 1.2 * F[2] && Math.abs(c.n[i][1] - F[1] + .665 * F[2]) < .14 * F[2]) && !(c === elder && elder.job === 2); c.hid = (c.hid || 0) + ((hid ? .26 : 0) - (c.hid || 0)) * Math.min(1, dt * .9); swim(c, dt, t, grow, c === elder && goal, c === elder ? push : 0); shape(c, c.L * grow); c.shT = t; if (c.deep < .5) { const p = c.sp2[NS - 3], q = c.sp2[0], b_ = c.sp2[9]; touch(b_[0], b_[1], .006 * Math.min(1, c.v * 9), 3.4); const m = c === elder && near ? 1 : .22; touch(p[0], p[1], Math.sin(c.ph) * .009 * m * (1 + c.v * 3), 1.3); touch(q[0], q[1], .010 * m * Math.min(1.9, c.v * 7), 1.6); } }
      if (!bigOne && t > nextBig) { bigOne = newCarp('koi3', 2.7, .11); const s = Math.random() < .5 ? 1 : -1; bigOne.a = s > 0 ? .12 : Math.PI - .12; bigOne.n.forEach((n, i) => { n[0] = (s > 0 ? -.1 : A + .1) - s * 2.7 * i / (NS - 1); n[1] = .30; }); bigOne.s = s; bigOne.fin = 3; }
      if (bigOne) { bigOne.go = [bigOne.s > 0 ? A + 9 : -9, .20]; bigOne.until = t + 99; const n0 = bigOne.n[0].slice(); bigOne.kickTo = 1; swim(bigOne, dt, t, 1, false, .10); bigOne.w *= .9; shape(bigOne, 2.7); bigOne.shT = t; const tail = bigOne.n[NS - 1][0]; if (bigOne.s > 0 ? tail > A + .1 : tail < -.1) { bigOne = null; nextBig = t + rnd(40, 80); } }
      /* ---------- the boat goes round the figure ---------- */
      const B = boatS, stroke = B.ph % TAU, pull = Math.max(0, Math.sin(stroke)); B.ph += dt * 1.5; B.v += (.022 + .062 * pull - B.v) * Math.min(1, dt * 2);
      { // across the pond and out of sight, then back: it never turns where anyone can see
        const low = F[1] - .74 * F[2], cx_ = F[0], lane = x => Math.max(.165, low * (.54 + .30 * k.smooth(.50, .95, Math.abs(x - cx_)))) + .012 * Math.sin(x * 4 + t * .13); if (!B.d) { B.d = 1; B.x = F[0] - .95 * F[2]; } B.x += B.d * B.v * dt; if (B.d > 0 ? B.x > A + .30 : B.x < -.30) B.d = -B.d; B.y = lane(B.x); B.a = Math.atan2((lane(B.x + .03) - lane(B.x - .03)) * B.d, .06 * B.d); }
      const bl = .185 * k.mix(1, .8, pk), ca = Math.cos(B.a), sa = Math.sin(B.a), lamp = [B.x + ca * bl * .43, B.y + sa * bl * .43, .215 * (1 + .03 * Math.sin(t * 7) * Math.sin(t * 3.1)) * k.mix(1, .8, pk)], lit = C.lamp[0];
      touch(lamp[0], lamp[1], .006 + B.v * .16, .9); for (const s of [1, -1]) touch(B.x - ca * bl * .42 - sa * s * bl * .16, B.y - sa * bl * .42 + ca * s * bl * .16, -.006 - B.v * .16, .8); const sweep = .72 * Math.cos(stroke); if (Math.sin(stroke) > 0) for (const s of [1, -1]) { const a = B.a + s * (Math.PI / 2 + sweep * .9 - .1), X = B.x - ca * bl * .06 + Math.cos(a) * bl * .40, Y = B.y - sa * bl * .06 + Math.sin(a) * bl * .40; if (stroke < .35) touch(X, Y, .13, .9); touch(X, Y, .006, 1); }
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; touch(f.tap[0] / h, f.tap[1] / h, -.55, 1.8); carpS.forEach(c => { if (c !== elder || !elder.job) { c.go = [f.tap[0] / h, f.tap[1] / h]; c.until = t + 7; } }); }
      if (t > rain) { rain = t + rnd(.6, 2.6); touch(rnd(0, A), rnd(0, 1), .05, 1); }                              // a fly, a bubble, a leaf
      ripple(); if (dt > .02) ripple();
      g.bindTexture(g.TEXTURE_2D, wtex); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, GW, GH, 0, g.RED, g.FLOAT, hgt);
      /* ---------- petals ---------- */
      const PADS = [[k.mix(A - .20, A * .60, pk), k.mix(.13, -.03, pk), .40, 0, .3], [.10, k.mix(.10, .06, pk), .34, 1, -.4], [k.mix(A - .02, A * .50, pk), k.mix(.40, 1.02, pk), .26, 1, 2.0], [-.02, k.mix(.52, .50, pk), .22, 0, 2.4, 1]];
      const place = (i, s) => [F[0] + s[0] * F[2], F[1] + s[1] * F[2]], zs = .083 * F[2];
      if (fresh) { fresh = false; pend = []; let i = 0; for (let q = 0; q < 4; q++) for (let j = 0; j < PER; j++, i++) { kind[i] = Math.random() < .035 ? 6 + (Math.random() * 2 | 0) : Math.random() * 6 | 0; seat(i, spots[q][j]); [px[i], py[i]] = mode[i] === 1 ? place(i, [tx[i], ty[i]]) : [tx[i], ty[i]]; }
        for (; i < NP; i++) { const c = i - (NP - 8); kind[i] = c >= 0 ? (c & 3 ? 1 + (c & 3) : 6 + (c >> 2)) : Math.random() * 6 | 0; if (c >= 0) { mode[i] = 1; const e = c & 3; tx[i] = (e ? Math.cos(e * 2.1 + c) * .075 : 0) + (c >> 2 ? .012 : -.012); ty[i] = (c >> 2 ? -.17 : .16) + (e ? Math.sin(e * 2.1 + c) * .06 : 0); [px[i], py[i]] = place(i, [tx[i], ty[i]]); } else { mode[i] = 0; [px[i], py[i]] = [tx[i], ty[i]] = strewn(F, pk); } }
        for (i = 0; i < NP; i++) { rot[i] = rnd(0, TAU); spin[i] = 0; vx[i] = vy[i] = 0; when[i] = 0; dark[i] = Math.random() < .3 ? Math.random() : 0; size[i] = (kind[i] > 5 ? 1.35 : rnd(.82, 1.16)); if (i >= NP - 8 && kind[i] > 5) size[i] = 2.1; } }
      function seat(i, s) { if (s) { mode[i] = 1; tx[i] = s[0]; ty[i] = s[1]; } else { mode[i] = 0; [tx[i], ty[i]] = strewn(F, pk); } }
      if (last) { const m = F[2] / last[2], moved = Math.abs(m - 1) > 1e-4 || Math.abs(F[0] - last[0]) + Math.abs(F[1] - last[1]) > 1e-4; if (moved) for (let i = 0; i < NP; i++) if (mode[i] === 1) { px[i] = F[0] + (px[i] - last[0]) * m; py[i] = F[1] + (py[i] - last[1]) * m; } } last = F;
      if ((pk > .5) !== wasPk) { wasPk = pk > .5; for (let i = 0; i < NP; i++) if (mode[i] === 0) [tx[i], ty[i]] = strewn(F, pk); }
      for (const p of pend) if (!p.free && (elder.job === 2 && elder.n[0][0] < slot(p.i) + .55 * F[2] || since > 2.9)) { p.free = true; p.at = t; spots[p.i] = p.L; const strings = stringed(p.L, p.i); for (let j = 0, i = p.i * PER; j < PER; j++, i++) { if (mode[i] === 1) mode[i] = 2; const s = strings[j]; when[i] = t + .75 + 1.25 * j / PER + rnd(0, .10); if (s) { tx[i] = s[0]; ty[i] = s[1]; line_[i] = strings; nth[i] = j; } else { tx[i] = NaN; } } }
      pend = pend.filter(p => !p.free);
      if (elder.job === 2 && t > (elder.shed || 0) && elder.sp2) { elder.shed = t + .24; elder.side = -(elder.side || 1); const n = elder.sp2[NS - 6]; whirl.push({ x: n[0], y: n[1], s: elder.side, t }); } if (whirl.length) { whirl = whirl.filter(w => t - w.t < 3.2); for (const w of whirl) { w.x -= .03 * dt; w.q = w.s * 1.9 * Math.exp(-(t - w.t) * .8); } }
      const near2 = elder.job === 2 || elder.v > .3, body = elder.sp2, eL = elder.L * grow, evx = Math.cos(elder.a) * elder.v, evy = Math.sin(elder.a) * elder.v;
      // the petals take turns: half of them think this frame, for two, and the rest drift on as they were going
      const dtF = dt; half_ ^= 1;
      for (let i = 0; i < NP; i++) {
        if ((i ^ half_) & 1) { const o = i * 6; pdat[o] = px[i] += vx[i] * dtF; pdat[o + 1] = py[i] += vy[i] * dtF; pdat[o + 2] = rot[i] += spin[i] * dtF; continue; }
        const dt = dtF * 2, [gx, gy] = lean(px[i], py[i]); let ax = -gx * 1.5, ay = -gy * 1.5, drag_ = 2.4;
        if (mode[i] === 2 && t > when[i]) { if (tx[i] !== tx[i]) seat(i, null); else mode[i] = 1; }
        if (mode[i] === 1) { let X = F[0] + tx[i] * F[2], Y = F[1] + ty[i] * F[2], q = near2 ? 6 : 11; const L_ = line_[i]; if (L_) { const n = Math.floor((t - when[i]) * PER * 1.05) + Math.max(0, nth[i] - 70); if (n >= nth[i]) { if (t - when[i] > 2.5) line_[i] = null; } else { const s = L_[n]; if (s) { X = F[0] + s[0] * F[2]; Y = F[1] + s[1] * F[2]; } } q = 15; } const ex = X - px[i], ey = Y - py[i], far = Math.min(1, Math.hypot(ex, ey) / (.35 * F[2])); ax += ex * q - ey * q * .55 * far; ay += ey * q + ex * q * .55 * far; drag_ = L_ ? 5.5 : 4.2; if (!L_ && !near2) { ax += gx * 1.5; ay += gy * 1.5; const l = Math.hypot(gx, gy) * 6.5, z = l > .10 * F[2] ? .10 * F[2] / l : 1; ax -= gx * 6.5 * z; ay -= gy * 6.5 * z; } }
        else if (mode[i] === 0) { const wx = (px[i] - F[0]) / F[2], wy = (py[i] - F[1]) / F[2] + .665; const top_ = .10 + .34 * (i * .618 % 1); if (Math.abs(wx) < 1.3 && wy < top_ && wy > -.34 + top_ * .5) { const u = wy > 0 ? 1 - wy / top_ : 1; ax += (wx + .3 * Math.sin(i * 2.4) < 0 ? -.75 : .75) * u; ay += (wy > -.02 ? .42 : -.5) * u; } ax += (tx[i] + .02 * Math.sin(t * .11 + i) - px[i]) * .25; ay += (ty[i] + .02 * Math.cos(t * .13 + i * 2) - py[i]) * .25; drag_ = 1.2; }
        else { drag_ = 1.35; { const d0 = py[i] - F[1] + .05 * F[2], s_ = d0 > 0 ? 1 : -1, lump = Math.round(px[i] / (.15 * F[2]) + .5 * s_) * .15 * F[2] - .075 * F[2] * s_, off = s_ * (s_ > 0 ? .40 + .13 * Math.sin(lump * 31) : .39 + .06 * Math.sin(lump * 31)) * F[2]; ay += (off - d0) * 2.4; ax += (lump - px[i]) * 1.5; } for (const w of whirl) { const dx = px[i] - w.x, dy = py[i] - w.y, d2 = dx * dx + dy * dy; if (d2 < .05) { const g_ = Math.exp(-d2 / .012), q = w.q * g_, d = Math.sqrt(d2) || 1; ax += (-dy * q * 5 - dx * Math.abs(q) * 2.6) / (d + .03) * .32; ay += (dx * q * 5 - dy * Math.abs(q) * 2.6) / (d + .03) * .32; spin[i] += w.s * dt * 3 * g_; } } }
        if (near2 && mode[i] !== 1) for (let q = 0; q < 27; q += 3) { const n = body[q], dx = px[i] - n[0], dy = py[i] - n[1], r = eL * (.13 - q * .0024), d = Math.hypot(dx, dy); if (d < r) { const s = (1 - d / r) * 16 * r; ax += dx / (d || 1) * s * 3 + evx * 2.2; ay += dy / (d || 1) * s * 3 + evy * 2.2; spin[i] += (dx * evy - dy * evx > 0 ? 1 : -1) * dt * 14; } }
        if (mode[i] !== 1) for (const D of PADS) { const dx = px[i] - D[0], dy = py[i] - D[1], r = D[2] * grow * .475, d = Math.hypot(dx, dy); if (d < r && d > 0) { ax += dx / d * (r - d) * 60; ay += dy / d * (r - d) * 60; } }
        { const dx = px[i] - B.x, dy = py[i] - B.y, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, e = (u * u) / (bl * bl * .33) + (v * v) / (bl * bl * .040); if (e < 1) { const s = (1 - e) * 2.6; ax += -sa * Math.sign(v) * s; ay += ca * Math.sign(v) * s; } }
        vx[i] += ax * dt; vy[i] += ay * dt; const q = Math.exp(-drag_ * dt); vx[i] *= q; vy[i] *= q; px[i] += vx[i] * dtF; py[i] += vy[i] * dtF; spin[i] *= Math.exp(-1.6 * dt); rot[i] += spin[i] * dtF + (gx - gy) * 1.2 * dt;
        const o = i * 6; pdat[o] = px[i]; pdat[o + 1] = py[i]; pdat[o + 2] = rot[i]; pdat[o + 3] = size[i] * zs * (mode[i] === 0 && i < PER * 4 + FREE ? .92 : 1); pdat[o + 4] = kind[i]; pdat[o + 5] = dark[i];
      }
      /* ---------- drawing ---------- */
      k.into(null); k.blend(null);
      const W = { uW: wtex, uLamp: [lamp[0], lamp[1], Math.max(.001, lamp[2] * lit)], warm: [1, .70, .30] };
      k.use(FL, { ...W, uP: T.bed, deep: C.deep, mid: C.mid, low: C.low, weed: C.weed }); k.fill(); k.blend('over');
      if (f.dim < .995) {
      const ONE = [0, 0, 1, 1], strip = (tex, data, n, md, o) => { k.use(FI, { ...W, uP: tex, sea: o.sea || C.deep, mul: o.mul || C.mul, uDeep: o.deep || 0, uFlat: o.flat || 0, uFade: o.fade ?? 1, uCut: o.cut || ONE, uBlink: o.blink || 0, uPulse: o.pulse || 0, uOff: o.off || [0, 0] }); fishMesh.set(data, n); fishMesh.draw(md); };
      let shaped = null; const fishy = (c, o) => { if (shaped !== c) { const L = c.L * (c === bigOne ? 1 : grow); if (c.shT === t && c.shL === L) { rib.set(c.ribC); finv.set(c.finC); } else shape(c, L); shaped = c; } const cut = [(c.fin & 1) * .5, (c.fin >> 1) * .5, .5, .5]; strip(T.fins, finv, 12, g.TRIANGLES, { ...o, cut }); strip(T[c.k], rib, NS * 2, g.TRIANGLE_STRIP, o); };
      if (bigOne) fishy(bigOne, { deep: .74, fade: .9 });
      const order = [...carpS].sort((a, b) => b.deep - a.deep);
      for (const c of order) { const s = .035 + .05 * c.deep; const fade = c.dive ? Math.max(0, 1 - (t - c.dive) / 1.8) : 1; fishy(c, { flat: .34 * fade, sea: C.sh, off: [s * .6, -s] }); fishy(c, { deep: Math.min(.9, c.deep + (c.hid || 0) + (1 - fade) * .6), fade }); }
      k.use(SU, { ...W, uHull: [ca, sa], uL: T.glints, glowc: C.gl, line: C.line, moonc: C.moonc, crat: C.crat, ringl: C.ringl, ringd: C.ringd, uText: [F[0], F[1] - .665 * F[2], 1.12 * F[2], .085 * F[2]], uNear: { n: 3, v: new Float32Array([...PADS.slice(0, 3).flatMap(D => [D[0], D[1], D[2] * grow * .5]), B.x, B.y, bl * .55]) }, uMoon: [k.mix(.205, .19, pk), k.mix(.80, .84, pk), k.mix(.150, .135, pk) * C.moon[0] * (C.moon[0] > .05 ? 1 : 0)] }); k.fill();
      const quadOf = (x, y, w, hh, a, piv = [.5, .5]) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => { const X = (u - piv[0]) * w, Y = (piv[1] - v) * hh; return [x + c * X - s * Y, y + s * X + c * Y, u, v]; }; return new Float32Array([...P(0, 0), ...P(1, 0), ...P(0, 1), ...P(1, 1)]); };
      const put = (tex, q, o) => strip(tex, q, 4, g.TRIANGLE_STRIP, o);
      const petal = o => { k.use(PE, { ...W, uP: T.petals, mul: C.pet, sea: C.sh, uFlat: o.flat || 0, uFade: 1, uSc: o.sc || 1, uOff: o.off || [0, 0] }); petMesh.draw(g.POINTS); };
      // leaves at the corners, riding the swell
      { const D = PADS.find(D => !D[3]), n = elder.n[0], near = Math.hypot(n[0] - D[0], n[1] - D[1]) < .75 && !elder.dive; let w = near ? Math.atan2(n[1] - D[1], n[0] - D[0]) + 2.2 : 0; w = Math.atan2(Math.sin(w), Math.cos(w)); elder.look = (elder.look || 0) + (Math.max(-.22, Math.min(.22, w)) - (elder.look || 0)) * Math.min(1, dt * 1.1); }
      for (const [x, y, z, c, a, bare] of PADS) { const [gx, gy] = lean(Math.max(.05, Math.min(A - .05, x)), Math.max(.05, Math.min(.95, y))), X = x - gx * .12, Y = y - gy * .12, r = a + .05 * Math.sin(t * .23 + x * 3) + gx * .35 + (c ? 0 : elder.look), Q = quadOf(X, Y, z * grow, z * grow, r); put(T.pads, Q, { cut: [c * .5, 0, .5, 1], flat: .42, sea: C.sh, off: [.012, -.020] }); put(T.pads, Q, { cut: [c * .5, 0, .5, 1], mul: C.leaf, blink: !c && ((t * .17 + x) % 1 > .945 || (t * .17 + x) % 3 > 2.87) ? 1 : 0, pulse: c ? 0 : .035 + .035 * Math.sin(t * 5.2 + x) * (.6 + .4 * Math.sin(t * .5)) }); }
      if (t > fallAt) { fallAt = t + rnd(1.5, 5); const i = PER * 4 + (Math.random() * FREE | 0); if (mode[i] === 0) falls.push({ i, x: rnd(.15, A * .9), y: rnd(.15, .9), z: 1, r: rnd(0, 6), k: rnd(0, 6) | 0 }); }
      petMesh.set(pdat, NP); petal({ flat: .55, off: [.10 * zs, -.20 * zs], sc: 1.04 }); petal({});
      // the oars go in under the gunwale, the boat over them
      const Bq = quadOf(B.x, B.y, bl, bl * .5, B.a + Math.PI + .02 * Math.sin(t * 1.1)); put(T.boat, Bq, { flat: .5, sea: C.sh, off: [.007, -.012] });
      for (const s of [1, -1]) { const a = B.a + s * (Math.PI / 2 + sweep * .9 - .1), up = Math.sin(stroke) > 0 ? 1 : .92; put(T.oar, quadOf(B.x - ca * bl * .06 - sa * s * bl * .06, B.y - sa * bl * .06 + ca * s * bl * .06, bl * .46 * up, bl * .115, a, [.12, .5]), { deep: Math.sin(stroke) > 0 ? .12 : 0 }); }
      put(T.boat, Bq, {});
      // one more comes down, turning; its shadow runs to meet it, and where it lands there is a ring
      for (const q of falls) { q.z -= dt * .30; q.x += Math.sin(t * 2.2 + q.r) * .05 * dt * (1 + q.z); q.r += dt * 1.6; if (q.z <= 0) { const i = q.i; px[i] = tx[i] = q.x; py[i] = ty[i] = q.y; rot[i] = -q.r; kind[i] = q.k; vx[i] = vy[i] = 0; touch(q.x, q.y, .10, 1); continue; }
        const s = zs * (1 + .9 * q.z), cut = [(q.k & 3) * .25, (q.k >> 2) * .5, .25, .5], flat = .35 + .65 * Math.abs(Math.cos(t * 2.6 + q.r)); put(T.petals, quadOf(q.x + .10 * q.z * .4, q.y - .42 * q.z, s * .8, s * .8 * flat, q.r), { cut, flat: .40 * (1 - q.z * .7), sea: C.sh }); put(T.petals, quadOf(q.x, q.y + .30 * q.z, s, s * flat, q.r), { cut, mul: C.pet }); }
      falls = falls.filter(q => q.z > 0);
      if (pk > .002 && A > 1) { const l = (f.panel[0] - f.panel[2]) / h - .30 + (1 - pk) * 1.1, Q = new Float32Array([l, 1.15, 0, 0, l + 1.30, 1.15, 1, 0, l, -.15, 0, 1, l + 1.30, -.15, 1, 1]); put(T.shade, Q, { flat: .5, sea: C.sh, off: [-.022, -.02] }); put(T.shade, Q, { mul: C.leaf }); }
      }
      k.use(VE, { cV: [.012, .025, .055], cW: C.low }); k.fill(); k.blend(null);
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
/* rain as it is drawn: short straight strokes, all leaning one way, some missing */
float fall(vec2 p,float n,float len,float sp,float wd){vec2 q=vec2(p.x+p.y*.10,p.y)*vec2(n,1.);float id=floor(q.x),f=fract(q.x)-.5;float y=(q.y+uT*sp*(.8+.4*h1(id))+h1(id*3.1)*7.)/len,k=floor(y);float on=step(.62,h1(id*1.3+k*7.7));float g=fract(y);return on*step(abs(f+(h1(k+id)-.5)*.6),wd*n*(.4+.6*sin(g*3.1)))*step(g,.55);}
void main(){vec2 p=gl_FragCoord.xy/uRes.y;float hair=noise(p*vec2(6.,150.)),n=p.y+.16*(noise(p*vec2(1.6,4.)+vec2(uT*.012,0.))-.5)+.05*(hair-.5);
  vec3 c=mix(s2,s1,smoothstep(.40,.415,n));n+=.09*(noise(p*vec2(9.,46.)+vec2(uT*.02,0.))-.5)+.07*(noise(p*vec2(4.,85.)+7.)-.5);c=mix(c,s0,smoothstep(.72,.735,n));
  float a=ridge(p.x,3.)*.34+uWl+.12+.012*(hair-.5),b=ridge(p.x*1.3,11.)*.22+uWl+.04;float wood=max(cedar(vec2(p.x,p.y-a+.012),21.,3.),cedar(vec2(p.x+.013,p.y-a+.010),33.,8.));c=mix(c,h1_,wood);c=mix(c,h1_,smoothstep(.0015,-.0015,p.y-a));c=mix(c,mix(h1_,s2,.35),step(p.y,a)*step(a-.05-.03*noise(p*3.),p.y)*step(.57,noise(vec2(p.x*26.+p.y*16.,p.y*60.-p.x*14.))));c=mix(c,mix(h1_,s2,.5),smoothstep(.004,-.004,p.y-a)*step(.56,noise(p*vec2(3.,24.)+vec2(uT*.02,0.)))*.6);{float gr=max(0.,noise(vec2(p.x*7.,8.))-.45)*(.06+.05*noise(vec2(p.x*60.,5.)));b+=gr*.6;}c=mix(c,h2_,max(cedar(vec2(p.x+.21,p.y-b+.010),15.,21.),smoothstep(.0015,-.0015,p.y-b)));for(int k=0;k<3;k++){float fk=float(k),yk=uWl+.010+(k==1?.020:k==2?.058:0.)+.005*sin(p.x*2.6+fk*2.),L=noise(vec2(p.x*1.5-uT*(.012+.006*fk)+fk*9.,fk*3.+1.)),th=(k==1?.007:k==0?.019:.012)*(L-(k==2?.52:.40))*2.2-.0045*noise(vec2(p.x*7.,p.y*260.));c=mix(c,mix(h1_,s2,.50-.10*fk),step(abs(p.y-yk),th)*.80);}
  float out_=smoothstep(uEdge-.02,uEdge+.05,p.x+p.y*.10);c=mix(c,rain,mix(.055,.34,out_)*fall(p,64.,.11,1.3,.0010)*step(uWl,p.y));c=mix(c,rain,.45*out_*fall(p+3.,34.,.26,2.1,.0017)*step(uWl,p.y));
  if(p.y<uWl){float z=(uWl-p.y)/uWl;vec2 q=vec2(p.x*(3.2-1.6*z),pow(z,.6)*9.);float m=noise(q*vec2(1.4,1.6)+vec2(uT*.05,0.))*.7+noise(vec2(p.x*9.,p.y*140.))*.3;c=mix(w0,w1,smoothstep(.55,.565,m));c=mix(c,s2,smoothstep(.70,.71,m)*.7*(1.-z*.6));
    /* every drop that lands on the flood */
    vec2 g=vec2(p.x*(16.-8.*z),pow(z,.62)*13.),i=floor(g);float r=hash(i),ph=fract(uT*(.6+.5*r)+r*9.),d=length((fract(g)-.5-.2*(hash2(i)-.5))*vec2(1.,1.25))*2.2;c=mix(c,rain,.55*step(.45,hash(i+floor(uT*(.6+.5*r)+r*9.)))*smoothstep(.09,.05,abs(d-ph*.85))*(1.-ph));}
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
    isha: { s0: '#0f2b30', s1: '#17403f', s2: '#256056', h1: '#1b4a47', h2: '#12353a', w0: '#0e2a31', w1: '#17444a', rain: '#a9d8c8', mul: [.92, .94, .98], leaf: [.88, .95, .95], wl: '#86dcc0', wd: '#2f8f86', air: '#c4e6dc', sh: '#081a1f', cl: [1, 1, 1] },
    fajr: { s0: '#23415a', s1: '#41657a', s2: '#c79a8a', h1: '#3d5b70', h2: '#28445a', w0: '#233f55', w1: '#3f6478', rain: '#f0d3c4', mul: [.96, .93, 1], leaf: [.92, .95, 1], wl: '#bff5e6', wd: '#4aa3a8', air: '#d9ebee', sh: '#132738', cl: [1.05, 1.05, 1.2] },
    sunrise: { s0: '#3f7f7c', s1: '#7fae8c', s2: '#f0cf86', h1: '#5f9a82', h2: '#3f7a70', w0: '#3a7674', w1: '#6aa48c', rain: '#fff1c4', mul: [1.05, 1, .92], leaf: [1.1, 1.06, .85], wl: '#d6ffe0', wd: '#46b39a', air: '#f3fbe6', sh: '#1b4a4a', cl: [1.35, 1.35, 1.2] },
    dhuhr: { s0: '#4f8f94', s1: '#7db5ac', s2: '#b9dcc2', h1: '#6ea79a', h2: '#4d8a82', w0: '#4a8a8c', w1: '#79b3a6', rain: '#f2fff4', mul: [1.06, 1.05, 1.02], leaf: [1.14, 1.12, .95], wl: '#d9fff0', wd: '#3fb5a8', air: '#f6fff9', sh: '#225456', cl: [1.4, 1.4, 1.35] },
    asr: { s0: '#4d8a7a', s1: '#8eb27e', s2: '#e6d48c', h1: '#74a077', h2: '#4f8268', w0: '#4a8272', w1: '#80a87c', rain: '#fdf6cf', mul: [1.07, 1.02, .92], leaf: [1.15, 1.08, .82], wl: '#dcffe0', wd: '#4ab596', air: '#fbfbe4', sh: '#234f45', cl: [1.35, 1.3, 1.1] },
    maghrib: { s0: '#3a2a4a', s1: '#7a4560', s2: '#e08a5e', h1: '#6a4260', h2: '#452e50', w0: '#3a2948', w1: '#75465f', rain: '#ffd0a8', mul: [1.02, .92, .95], leaf: [1, .90, .85], wl: '#ffe6c0', wd: '#c9788a', air: '#f3dcd8', sh: '#1f152e', cl: [1.2, .95, 1.1] },
  }), tint = mixer(DAY);
  let T, BK, SP, GL_, NR, VE, mesh, A = 2.2, field_ = null, tops = [0, 0, 0, 0], low = [[0, -.5], [0, -.5], [0, -.5], [0, -.5]], was = null, drops = [], splash = [], fish = [null, null, null, null], maze = [null, null, null, null], ang = [0, 0, 0, 0], spinv = [0, 0, 0, 0], wob = [0, 0, 0, 0], wobv = [0, 0, 0, 0], shake = 0, shakev = 0, did = -99, changed = [0, 0, 0, 0], drip = [], next_ = [0, 0, 0, 0], tapSeen = -99, look = [0, 0], old = null;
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
    font: '400 $px "Yuji Syuku"', gap: .13, colonGap: .46, morphTime: .01, stagger: 0,
    glyph(x, d, slot, cx, cy, h) { x.save(); x.translate(cx, cy); x.fillStyle = '#fff'; for (const S of Myth.hand.figures()[d]) for (const [a, b] of curve(S, false, 22)) { x.beginPath(); x.arc(a * h * 1.06, b * h * .90, h * .080, 0, TAU); x.fill(); } x.restore(); },
    colon(x, cx, cy, h) { x.fillStyle = '#fff'; for (const s of [-.17, .15]) { x.beginPath(); x.arc(cx, cy + s * h, h * .075, 0, TAU); x.fill(); } },
    digits(k, d, s, o, clock) { const M = k.xs.map(X => rooms(d, X)); old = o === null || !maze[0] ? null : maze; changed = o === null ? [0, 0, 0, 0] : clock.changed.slice(); maze = M; tops = [tops, M]; if (!old) fish = [null, null, null, null]; },
    async init(k) {
      BK = k.quad(BACK); SP = k.program(SV, SF, ['a', 'b']); GL_ = k.quad(GLASS); NR = k.quad(NEAR); VE = k.quad(VEIL); if (!BK || !SP || !GL_ || !NR || !VE) throw new Error('tsuyu');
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
      while (drip.length < 9) drip.push({ u: [.03, .13, .285, .47, .58, .70, .80, .915, .985][drip.length], n: 0 });
      for (const q of drip) if (t > q.n) { const edge = q.u < .06 || q.u > .9; const x = q.x ?? lx + q.u * lw; q.n = t + (edge ? rnd(.07, .22) : rnd(.9, 3)); q.x = lx + q.u * lw + rnd(-.006, .006); if (x < A + .05 && !(pk > .3 && x > right)) drops.push({ x, y: rimAt(x) - .008, v: 0, s: edge ? rnd(.009, .015) : .012, i: -1, d: 0 }); }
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
      k.into(null); k.blend(null); k.use(BK, { s0: C.s0, s1: C.s1, s2: C.s2, h1_: C.h1, h2_: C.h2, w0: C.w0, w1: C.w1, rain: C.rain, uWl: wl, uEdge: right + .06 + (tall ? 9 : 9 * pk), warm: [.93, .62, .32], uVil: [vx + vw * .55, wl + vh * .30, vw * .50, C.cl[0] < 1.3 ? .8 : .2] }); k.fill(); k.blend('over');
      if (f.dim < .995) {
      put(T.village, quad(vx, vb, vw, -vh * .80, 0, 0, 1), { wave: .010, fade: .62, mix: .30, sea: C.w0 });
      put(T.village, quad(vx, vb, vw, vh, 0, 0, 1));
      // the flood climbs the walls: a dark line where it has been, a pale one where it is
      for (const [a, b] of [[62, 226], [290, 398], [468, 655], [730, 860], [681, 703]]) { const x0 = vx + a / 898 * vw, x1 = vx + b / 898 * vw, m = (x0 + x1) / 2, w = (x1 - x0) * 1.16 + .012; put(T.bits, quad(m, vb + .001, w * (1 + .03 * Math.sin(t * 1.1 + a)), .034 + w * .06), { cut: bit(3), fade: .8 }); }
      put(T.stalk, quad(.055 + .015 * shake, .50, .058, 1.12));
      // the toad breathes; before the minute it swells; at the minute it says the one thing it has to say
      const croak = left < 1.1 ? k.smooth(1.1, .05, left) : since >= 0 && since < 1.6 ? Math.max(0, 1 - since / 1.6) * (.75 + .25 * Math.cos(since * 21)) : Math.max(0, Math.sin(t * 1.9)) * .10, br = Math.sin(t * .95) + croak * 2.2;
      const eye = fish.reduce((a, q, i) => q && q.wx !== undefined && q.st !== 'gone' && (!a || (q.v || 0) > (a.v || 0) + .05 || q.st === 'fall') ? q : a, null), _ = 0;
      const ex = tx + .59 * S, ey = ty + .68 * S, dx = eye ? eye.wx - ex : .3, dy = eye ? eye.wy - ey : 0, dl = Math.hypot(dx, dy) || 1; look = look.map((v, i) => v + ([dx / dl, -dy / dl][i] - v) * Math.min(1, dt * 2.5));
      const bl = (t * .17) % 1, haul = up.some(v => v > .02) ? 1 : 0, lid = since >= 0 && since < 1 ? .06 : Math.max(.27 + .05 * Math.sin(t * .4), bl > .86 ? Math.min(1, 1.5 * Math.sin((bl - .86) / .14 * Math.PI)) : 0); T.grip = (T.grip || 0) + (haul - (T.grip || 0)) * Math.min(1, dt * 6);
      put(T.sac, quad(tx + (.650 + .04 * Math.min(1, croak * 5)) * S, ty + (.92 - .585) * S, (.24 + .30 * croak) * S, (.10 + .26 * croak) * S, 0, .5, .32), {});
      put(T.toad, quad(tx, ty, S, .92 * S, 0, 0, 1), { toad: [br, lid, 1 - (.052 - ty) / (.92 * S), 1], sea: C.w0 });
      if (croak > .12) put(T.sac, quad(tx + .690 * S, ty + (.92 - .56) * S, (.18 + .36 * croak) * S, (.03 + .33 * croak) * S, 0, .5, .12), { fade: Math.min(1, (croak - .12) * 9), toad: (() => { const hh = (.03 + .33 * croak) * S, top = ty + .36 * S + .12 * hh; return [0, 0, Math.min(.999, (top - .052) / hh), 0]; })(), sea: C.w0 }); if (croak > .5 && t > (T.ring_ || 0)) { T.ring_ = t + .22; splash.push({ x: tx + .70 * S, y: .050, t, s: .16, big: 2 }); }
      put(T.hand, quad(.056 + .012 * shake, ty + (.52 - .022 * T.grip + .004 * br) * S, (.40 + .012 * T.grip) * S, (.40 - .030 * T.grip) * S, .05 * T.grip * Math.sin(t * 9), .80, .40, -1), {});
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

/* ================= Lullaby: windows =================
   An old house on a canal, late. A fox made of night sky is asleep along its roof, and its tail hangs down the wall. The
   time is who is still awake: every lit window has somebody's evening in it. At the minute the lamplighter comes down
   under an umbrella, puts out the lights that are done with and wakes the ones that are wanted. It is honest pixel art:
   a picture two hundred dots high, drawn dot by dot a dozen times a second and only then made large. */
Myth.themes.lullaby = (() => {
  const FIG = ['01110 10001 10001 10001 10001 10001 01110', '00100 01100 00100 00100 00100 00100 01110', '01110 10001 00001 00110 01000 10000 11111', '11110 00001 00001 01110 00001 00001 11110', '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110', '01110 10000 10000 11110 10001 10001 01110', '11111 00001 00010 00010 00100 00100 00100', '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00001 01110'].map(s => s.split(' '));
  const COLS = 25, ROWS = 8, PX = 11, PY = 13, WW = 9, WH = 10, AT = [0, 6, 14, 20], BW = COLS * PX + 24, ROOF = 41, TOP = 45, HGT = 200;
  const DAY = {
    isha: { sky: ['#120b33', '#1a1046', '#2b1760', '#482378', '#743389', '#a8478f', '#dd6d90', '#f49a92'], moon: ['#fff0cf', '#f3cf9f', 1], cl: ['#8a4a9c', '#b9629f', '#5b3488'], far: ['#38205f', '#2a184f'], face: ['#33205a', '#3c2768', '#281848'], trim: ['#6b4a92', '#1b1036'], off: ['#170f33', '#2a1f55', '#41336f'], lit: ['#ffe08a', '#ffd071', '#ffeab0', '#ffc067', '#ffd9a0'], sky2: '#ffffff', wall: ['#1c1140', '#241750', '#150c30'], star: 1 },
    fajr: { sky: ['#1d1f56', '#2f3275', '#4f4a92', '#7f66a6', '#b586b0', '#e6a8ac', '#ffcba4', '#ffe0b0'], moon: ['#fff3dc', '#f5d6b8', 1], cl: ['#b58ab8', '#f0b5b5', '#7a68a8'], far: ['#5c5494', '#474181'], face: ['#3b3168', '#463b78', '#2d2554'], trim: ['#7d6aa6', '#201a42'], off: ['#201a44', '#3a3370', '#5a5291'], star: .5 },
    sunrise: { sky: ['#3f7fb0', '#5f9cbd', '#8abac4', '#b8d3c2', '#e2e0b4', '#fbdfa0', '#ffcd8f', '#ffb98a'], moon: ['#d7e2cf', '#c4d6cc', 0], cl: ['#f3c9b0', '#fff0d2', '#c9b0bc'], far: ['#8fa6b8', '#788fac'], face: ['#5a4376', '#674f85', '#473361'], trim: ['#a083b0', '#2f2148'], off: ['#2f2852', '#4d4a80', '#8a9ec0'], star: 0 },
    dhuhr: { sky: ['#3d8fd0', '#54a4d8', '#72b9de', '#94cce2', '#b6dce4', '#d4e8e0', '#ecefd8', '#fbeecb'], moon: ['#b9dbe8', '#a6cfe2', 0], cl: ['#d5e4ea', '#ffffff', '#a8c8dc'], far: ['#8fb2cc', '#7a9dbd'], face: ['#62487c', '#70558c', '#4d3766'], trim: ['#a98cb8', '#34254e'], off: ['#332c58', '#54568c', '#93b0cf'], star: 0 },
    asr: { sky: ['#4a86b8', '#6b9fbf', '#93b6bf', '#bccab4', '#e0d7a2', '#f6d48c', '#fcc07c', '#fba878'], moon: ['#d9d9bd', '#c9ceb8', 0], cl: ['#f0cfa8', '#fff2cc', '#c4a8b0'], far: ['#9a9fb0', '#8288a4'], face: ['#5f4274', '#6d4f82', '#4a325f'], trim: ['#a9829f', '#311f47'], off: ['#312850', '#544a7a', '#a094ac'], star: 0 },
    maghrib: { sky: ['#241352', '#3e1c6b', '#672a7e', '#983c86', '#cb5684', '#f07a76', '#fda56e', '#ffcf85'], moon: ['#ffe6b0', '#ffc27e', 1], cl: ['#c0588c', '#f58a80', '#7a357f'], far: ['#5a2a6c', '#46205e'], face: ['#3f2360', '#4b2c6e', '#30194c'], trim: ['#84508f', '#220f38'], off: ['#1f1238', '#3a2458', '#7a4070'], star: .35 },
  };
  for (const k in DAY) { DAY[k] = { ...DAY.isha, ...DAY[k] }; }
  const SHOW = `
out vec4 o;uniform sampler2D uP;uniform vec2 uN;uniform vec3 cV,cW;
void main(){vec2 q=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y)*uN,w=clamp(fract(q)*uRes.y/uN.y,0.,.5)+clamp((fract(q)-1.)*uRes.y/uN.y+.5,0.,.5);
  vec3 c=texture(uP,(floor(q)+w)/uN).rgb;vec2 b=floor(q);float dith=mod(b.x+2.*mod(b.y,2.),4.)/4.;
  float a=.955*smoothstep(0.,1.,uDim),h=.92*step(.32+.3*dith,1.-hush(vec2((b.x+.5)/uN.x,1.-(b.y+.5)/uN.y)*uRes))*step(1.,uCalm.z);c=mix(c,cW,h);c=mix(c,cV,a);o=vec4(c,1.);}`;
  let star = null, nextStar = 24, bob = -9, foxBack = null, show, tex, cv, x, NW = 0, NH = 0, pal = null, key = '', back, wall_, foxC, foxStars, side, cloudC, farC, lampC, lit = null, goalS = '', jobs = [], lamp = { x: 0, y: 0, st: 'sit', a: 0 }, drawnAt = -9, puffs = [], zs = [], people = [], train = -1, nextTrain = 12, tapSeen = -99, T0 = 0, cx = 0, wake = -99, duck = 40, act = null, nextAct = 3, moonC;
  const rnd = (a, b) => a + (b - a) * Math.random();
  // draw with paths at one dot to the dot, then take the softness out of the edges
  function crisp(w, h, f) { const [c, g] = sheet(w, h); f(g); const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 118 ? 255 : 0; g.putImageData(d, 0, 0); return c; }
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const R4 = (g, X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(X, Y, w, h); };
  function heaven() {
    const [c, g] = sheet(NW, NH), S = pal.sky, hz = NH * .74; seed(31);
    for (let y = 0; y < NH; y++) for (let X = 0; X < NW; X++) { const v = Math.min(.999, Math.pow(y / hz, .92)) * (S.length - 1), i = Math.floor(v), f = v - i, q = f < .30 ? 0 : f > .70 ? 1 : +((f - .30) / .4 > BAY[(y & 3) * 4 + (X & 3)]); g.fillStyle = S[Math.min(S.length - 1, i + q)]; g.fillRect(X, y, 1, 1); }
    return c;
  }
  // the town behind: roofs, water towers, a spire, a viaduct
  let nearC; function town() { nearC = null; const T_ = streets(); nearC = T_[1]; return T_[0]; }
  function streets() {
    const two = [sheet(560, 70), sheet(560, 70)]; let g = two[0][1]; seed(44);
    const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, u) => '#' + hx(a).map((v, i) => Math.round(v + (hx(b)[i] - v) * u).toString(16).padStart(2, '0')).join('');
    for (const [row, base] of [[0, 17], [1, 38]]) { g = two[row][1]; const col = row ? pal.far[1] : blend(pal.far[0], pal.sky[4], .34), edge = row ? blend(pal.far[1], pal.sky[4], .38) : blend(pal.far[0], pal.sky[5], .55), low = blend(col, '#000000', .18), glow = row ? pal.lit[1] : blend(pal.lit[1], pal.sky[5], .45); let X = -8; while (X < 560) {
      const w = Math.round(row ? ra(17, 30) : ra(9, 22)), h = Math.round(row ? ra(6, 20) : ra(10, 30)), y = base + 14 - h, k = R(), gable = k < (row ? .5 : .3); R4(g, X, y, w, 74 - y, col); R4(g, X + w - 2, y, 2, 74 - y, low);
      if (gable) { const n = Math.floor(w / 2); for (let i = 0; i < n; i++) { const u = Math.round(i * .72); R4(g, X + i, y - u, w - 2 * i, 1, col); R4(g, X + i, y - u, 2, 1, edge); } } else R4(g, X - 1, y - 1, w + 2, 1, edge);
      if (row) { const a = X + Math.round(w * (R() < .5 ? .22 : .68)); R4(g, a, y - 9, 4, 10, col); R4(g, a - 1, y - 10, 6, 1, edge); R4(g, a + 1, y - 12, 1, 2, edge); } else if (k > .86) { for (let i = 0; i < 15; i++) R4(g, X + 4 + (i >> 2), y - i, Math.max(1, 7 - (i >> 1)), 1, col); } else if (k > .7) { R4(g, X + 4, y - 9, 6, 5, col); for (const a of [4, 6, 9]) R4(g, X + a, y - 4, 1, 4, col); R4(g, X + 5, y - 10, 4, 1, edge); }
      const step = row ? 7 : 5; for (let yy = y + 4; yy < 66; yy += step) for (let q = X + 3; q < X + w - 5; q += 7) { const on = R() < (row ? .22 : .16); for (const a of [0, 2]) R4(g, q + a, yy, 1, row ? 3 : 2, on ? glow : low); } X += w + (R() < .15 ? 3 : 0); } }
    { const g = two[0][1], y = 12, c = blend(pal.far[0], pal.far[1], .5); R4(g, 0, y + 7, 560, 3, c); R4(g, 0, y + 7, 560, 1, blend(pal.trim[0], c, .35)); for (let q = 6; q < 560; q += 26) { R4(g, q, y + 10, 4, 48, c); for (let i = 1; i < 6; i++) { R4(g, q + 4, y + 9, 6 - i, i, c); R4(g, q - 6 + i, y + 9, 6 - i, i, c); } } }
    return two.map(q => q[0]);
  }
  function clouds() { seed(18); return [0, 1, 2, 3].map(i => { const W = 120, [c, g] = sheet(W, 34), top = [], n = 3 + (i & 1); const hump = Array.from({ length: n }, (_, q) => [ra(26, 86), ra(9, 19), ra(6, 13)]);
    for (let X = 0; X < W; X++) { let h = 0; for (const [a, w, z] of hump) { const u = (X - a) / w; if (Math.abs(u) < 1) h = Math.max(h, z * Math.pow(1 - Math.abs(u) ** 2.4, .62)); } h += 5 * Math.sin(Math.min(1, X / 30) * 1.57) * Math.min(1, (W - X) / 40) + ra(-.8, .8); top.push(Math.round(h)); }
    for (let X = 0; X < W; X++) { const h = top[X], b = 24; for (let y = b - h; y < b; y++) { const d = y - (b - h), lit_ = d < 2 + (h > 9 ? 1 : 0) || d < 4 && (X + y) & 1; R4(g, X, y, 1, 1, lit_ ? pal.cl[1] : y > b - 4 - ((X >> 2) % 3) ? pal.cl[2] : pal.cl[0]); } }
    for (let q = 0; q < 9; q++) { const X = Math.round(ra(2, 84)), l = Math.round(ra(8, 34)), y = 23 + (q % 4) * 2; R4(g, X, y, l, 1, q & 1 ? pal.cl[2] : pal.cl[0]); g.clearRect(Math.round(ra(8, 100)), 21 + (q % 3), Math.round(ra(3, 9)), 1); } return c; }); }
  // the house: brick, plaster that has come away, sills, pipes, a stair of iron, a shop shut for the night
  function house() {
    const [c, g] = sheet(BW + 8, HGT); seed(73); const [F, L, D] = pal.face, [T, K] = pal.trim, x0 = 4, W = BW, foot = 174;
    R4(g, x0, ROOF, W, foot - ROOF, F);
    for (let y = ROOF + 3; y < 146; y += 3) for (let X = x0 + ((y / 3 | 0) & 1 ? 3 : 0); X < x0 + W; X += 6) { const r = R(); if (r < .16) R4(g, X, y, 5, 2, L); else if (r < .27) R4(g, X, y, 5, 2, D); else if (r < .5) R4(g, X, y + 2, 5, 1, D); }
    for (let q = 0; q < 6; q++) { const X = x0 + ra(8, W - 30), y = ra(50, 130); for (let i = 0; i < 16; i++) R4(g, Math.round(X + ra(-9, 9)), Math.round(y + ra(-5, 5)), Math.round(ra(3, 9)), Math.round(ra(1, 4)), L); }
    // cornice and roof edge, uneven tiles
    R4(g, x0 - 4, ROOF - 1, W + 8, 3, T); R4(g, x0 - 4, ROOF + 2, W + 8, 1, K); for (let X = x0 - 3; X < x0 + W + 3; X += 5) R4(g, X, ROOF - 2 - (R() < .3 ? 1 : 0), 4, 1, T); for (let X = x0 + 4; X < x0 + W; X += 12) { R4(g, X, ROOF + 3, 3, 2, T); R4(g, X, ROOF + 5, 2, 1, K); }
    // windows that nobody has lit: a frame, a sill with snow-light on it, glass with the sky in one corner
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const [X, Y] = spot(q, r); R4(g, X - 1, Y - 1, WW + 2, WH + 2, K); R4(g, X, Y, WW, WH, pal.off[0]); const k = R(); R4(g, X + 1, Y + 1, 2, 3, pal.off[1]); if (k < .4) R4(g, X + 1, Y + 1, 1, 2, pal.off[2]); if (k > .8) { R4(g, X, Y, WW, 4, pal.off[1]); R4(g, X, Y + 4, WW, 1, K); } if (k > .6 && k < .8) { R4(g, X, Y, 2, WH, pal.off[1]); R4(g, X + WW - 2, Y, 2, WH, pal.off[1]); } const v = R(); if (v < .10) { for (let i = 0; i < WW; i++) R4(g, X + i, Y, 1, 3 + Math.round(i * .45), pal.off[1]); } R4(g, X + 4, Y, 1, WH, K); R4(g, X, Y + 4, WW, 1, K); R4(g, X - 1, Y + WH + 1, WW + 2, 1, T); if (v > .95 && !g.pot) { g.pot = 1; R4(g, X + 2, Y + WH - 1, 5, 2, '#7a4a5a'); R4(g, X + 1, Y + WH - 4, 2, 3, '#3f6a5c'); R4(g, X + 4, Y + WH - 5, 2, 4, '#4f8068'); R4(g, X + 6, Y + WH - 3, 2, 2, '#3f6a5c'); } else if (v > .88) { R4(g, X, Y, 3, WH, pal.off[1]); R4(g, X, Y, 1, WH, pal.off[2]); } else if (v > .74 && !g.eyes && r > 1) { g.eyes = 1; R4(g, X + 3, Y + 6, 4, 4, K); R4(g, X + 3, Y + 5, 1, 1, K); R4(g, X + 6, Y + 5, 1, 1, K); R4(g, X + 4, Y + 7, 1, 1, '#ffd071'); R4(g, X + 6, Y + 7, 1, 1, '#ffd071'); } }
    // where the plaster was made good, and a crack nobody has got round to
    { let X = x0 + BW - 9, y = 48; for (let i = 0; i < 26; i++) { R4(g, X, y, 1, 2, K); y += 2; X += R() < .35 ? (R() < .5 ? 1 : -1) : 0; } }
    // two balconies: iron, a pot, a line with the washing on it
    for (const [q, r] of [[11, 1], [11, 6]]) { const [X, Y] = spot(q, r), w = 33; R4(g, X - 2, Y + WH, w, 2, T); R4(g, X - 2, Y + WH + 2, w, 1, K); for (let i = 0; i <= w - 1; i += 3) R4(g, X - 2 + i, Y + 5, 1, 5, T); R4(g, X - 2, Y + 4, w, 1, T); for (const s of [1, w - 5]) { R4(g, X - 2 + s, Y + WH + 3, 1, 2, K); } }
    { const [X, Y] = spot(11, 1); for (let i = 0; i < 31; i++) R4(g, X - 1 + i, Y - 1 + Math.round(2 * Math.sin(i / 30 * Math.PI)), 1, 1, '#c9a9c9'); for (const [a, w, h, col] of [[4, 5, 6, '#d9718a'], [10, 4, 5, '#f3e2c4'], [15, 6, 4, '#6fa6bd'], [23, 3, 6, '#f3e2c4']]) { const y = Y + Math.round(2 * Math.sin(a / 30 * Math.PI)); R4(g, X + a, y, w, h, col); R4(g, X + a + 1, y + h, w - 2, 1, col); R4(g, X + a + w - 1, y + 1, 1, h - 1, K); } }
    // the gutter has come down a little at one end; the pipes; the ivy, stem first
    for (const X of [x0 + 3, x0 + W - 5]) { R4(g, X, ROOF + 3, 2, 131, T); R4(g, X + 2, ROOF + 3, 1, 131, K); for (let y = 56; y < 172; y += 26) R4(g, X - 1, y, 4, 2, T); }
    const iv = ['#3a5f58', '#5a8f70', '#274248']; for (const [sx, top, sw] of [[7, 62, 3], [2, 104, 2], [11, 118, 3]]) { let X = x0 + sx, y = 173; const leafs = []; while (y > top) { R4(g, Math.round(X), y, 1, 1, '#2a2238'); X += .45 * Math.sin(y * .11 + sx) + ra(-.3, .3); y--; if (y % 4 === 0) leafs.push([Math.round(X), y]); } for (const [a, b] of leafs) { const s = R() < .5 ? -1 : 1, big = (b - top) / 60 + R(); R4(g, a + s, b, 3, 2, iv[0]); R4(g, a + s + 1, b - 1, 1, 1, iv[1]); R4(g, a + s, b + 2, 2, 1, iv[2]); if (big > .9) { R4(g, a - s * 2, b + 1, 3, 2, iv[0]); R4(g, a - s * 2 + 1, b + 1, 1, 1, iv[1]); R4(g, a - s * 2 + 1, b + 3, 1, 1, iv[2]); } } }
    // up on the roof: a stepped gable with a round window, and the chimneys
    { const gx = x0 + 6, st = [[0, 62, 5], [5, 52, 5], [11, 40, 5], [17, 28, 4], [22, 18, 4]]; let y = ROOF - 1; for (const [a, w, h] of st) { y -= h; R4(g, gx + a, y, w, h + 1, F); R4(g, gx + a - 1, y - 1, w + 2, 1, T); R4(g, gx + a + w - 2, y, 2, h, D); } for (let i = 0; i < 46; i++) { const u = R(), yy = ROOF - 3 - Math.floor(u * 20), hw = 28 - u * 20; R4(g, Math.round(gx + 31 + ra(-hw, hw - 4)), yy, 4, 1, R() < .5 ? L : D); } R4(g, gx + 27, ROOF - 16, 8, 8, K); R4(g, gx + 28, ROOF - 17, 6, 10, K); R4(g, gx + 28, ROOF - 15, 6, 6, '#c9804f'); R4(g, gx + 28, ROOF - 15, 6, 2, '#e6a765'); R4(g, gx + 31, ROOF - 16, 1, 8, K); R4(g, gx + 27, ROOF - 12, 8, 1, K); }
    for (const [a, w, h] of [[82, 9, 15], [94, 6, 9]]) { R4(g, x0 + a, ROOF - 1 - h, w, h, F); R4(g, x0 + a + w - 2, ROOF - 1 - h, 2, h, D); R4(g, x0 + a - 1, ROOF - 2 - h, w + 2, 2, T); for (let q = 1; q < w - 1; q += 3) R4(g, x0 + a + q, ROOF - 5 - h, 2, 3, '#a4553f'); for (let q = 2; q < h - 1; q += 3) R4(g, x0 + a + 1 + (q % 2) * 2, ROOF - 1 - h + q, 3, 1, L); }
    // the long signboard the date is written on
    R4(g, x0 + 10, 147, W - 20, 14, K); R4(g, x0 + 11, 148, W - 22, 12, '#4a2350'); R4(g, x0 + 11, 148, W - 22, 1, '#7a3f6e'); R4(g, x0 + 11, 159, W - 22, 1, '#321539'); for (const X of [x0 + 14, x0 + W - 16]) for (const y of [150, 157]) R4(g, X, y, 1, 1, '#c98a7a');
    // the street floor: shutters, a door with a lamp, a flower box, an awning nobody wound in
    R4(g, x0, 161, W, 13, D); for (const [a, w] of [[232, 40]]) { R4(g, x0 + a, 163, w, 11, K); for (let y = 164; y < 174; y += 2) R4(g, x0 + a + 1, y, w - 2, 1, F); R4(g, x0 + a + 14, 166, 9, 5, '#e9dcb8'); R4(g, x0 + a + 15, 167, 5, 1, K); R4(g, x0 + a + 15, 169, 7, 1, K); }
    // the baker's is never quite shut: loaves, a cake under glass, somebody's elbow
    R4(g, x0 + 149, 164, 62, 10, K); R4(g, x0 + 150, 165, 60, 8, '#ffcf78'); R4(g, x0 + 150, 165, 60, 1, '#fff0c0'); R4(g, x0 + 150, 170, 60, 1, '#a8643f'); for (const [a, w, h, col] of [[153, 5, 2, '#a85a32'], [160, 5, 2, '#c97a3f'], [167, 6, 2, '#a85a32'], [177, 5, 3, '#f3e2e8'], [178, 3, 1, '#d9718a'], [186, 3, 3, '#c97a3f'], [198, 4, 5, '#7a4038'], [199, 3, 2, '#7a4038']]) R4(g, x0 + a, 170 - h, w, h, col); for (const a of [170, 190]) R4(g, x0 + a, 165, 1, 8, '#7a4038');
    R4(g, x0 + 20, 163, 26, 11, K); R4(g, x0 + 21, 164, 24, 9, pal.off[1]); for (let i = 0; i < 24; i += 6) R4(g, x0 + 21 + i, 164, 1, 9, K); R4(g, x0 + 21, 168, 24, 1, K); R4(g, x0 + 23, 165, 3, 2, pal.off[2]);
    // a bicycle against the wall
    for (const a of [56, 68]) for (const [q, r] of [[1, 0], [2, 0], [3, 0], [0, 1], [0, 2], [0, 3], [4, 1], [4, 2], [4, 3], [1, 4], [2, 4], [3, 4]]) R4(g, x0 + a + q, 169 + r, 1, 1, '#8fb0c0'); for (const [a, b] of [[58, 170], [59, 169], [60, 168], [61, 167], [62, 168], [63, 169], [64, 170], [65, 169], [66, 168], [67, 167], [62, 167], [63, 167], [64, 167], [65, 167], [66, 167], [68, 168], [69, 169], [70, 170], [67, 165], [68, 165], [67, 166], [60, 166], [61, 166]]) R4(g, x0 + a, b, 1, 1, '#d9718a');
    R4(g, x0 + 86, 161, 18, 1, T); R4(g, x0 + 88, 162, 14, 12, K); R4(g, x0 + 89, 163, 12, 11, '#6a3350'); R4(g, x0 + 94, 163, 1, 11, K); R4(g, x0 + 98, 168, 1, 1, pal.lit[0]); R4(g, x0 + 91, 164, 3, 4, pal.lit[3]); R4(g, x0 + 96, 164, 3, 4, pal.lit[3]); R4(g, x0 + 85, 172, 20, 2, T);
    for (let i = 0; i < 64; i += 4) R4(g, x0 + 148 + i, 161, 4, 4 + ((i >> 2) & 1), (i >> 2) & 1 ? '#e8b9a8' : '#c05a78'); for (let i = 0; i < 16; i++) { R4(g, x0 + 112 + i, 170 - Math.floor(R() * 3), 1, 2, ['#4f8068', '#f27a9a', '#ffd071', '#3a5f58'][Math.floor(R() * 4)]); } R4(g, x0 + 111, 171, 18, 3, '#7a4a4a');
    R4(g, x0 - 4, 174, W + 8, 2, T); R4(g, x0 - 4, 176, W + 8, 1, K); for (let i = 0; i < 4; i++) { R4(g, x0 + 84 - i * 2, 177 + i * 3, 22 + i * 4, 2, T); R4(g, x0 + 84 - i * 2, 179 + i * 3, 22 + i * 4, 1, K); } for (const a of [30, 140, 262]) { R4(g, x0 + a, 171, 3, 4, K); R4(g, x0 + a - 1, 170, 5, 1, T); }
    return c;
  }
  const SEAS = [[-14, -20, 15, .8], [2, -11, 13, .9], [-24, -3, 9, 1.1], [15, 9, 12, .8]];
  const spot = (q, r) => [4 + 13 + q * PX, TOP + r * PY];
  // the fox: curled on the ridge, nose on paws. Its coat is the sky at two in the morning
  const FC = { d: '#1c1550', m: '#2b2170', l: '#4a3aa0', r: '#9c8bf0', w: '#e6ddff', k: '#0e0a2c' };
  // one line round all of it: a pale one where the moon reaches, none where it does not
  const BACKL = [[59, 41], [66, 35], [73, 33], [82, 25], [94, 22], [106, 21], [117, 22], [130, 21], [144, 21], [155, 26], [162, 33], [165, 45], [165, 60]];
  function fox() {
    foxStars = []; const c = crisp(190, 80, g => {
      const L = curve(BACKL, false, 8), body = [...L, [40, 60], [52, 48]]; blob(g, body, FC.m); g.save(); trace(g, body, true); g.clip();
      // the turn of the body away from the light: blocks of shade, dotted together where they meet
      for (let y = 20; y < 60; y++) for (let X = 50; X < 166; X++) { const l = L.reduce((a, p) => Math.abs(p[0] - X) < 1.6 ? Math.min(a, p[1]) : a, 60), d = y - l; if (d > 24 || d > 19 && (X + y) & 1) { g.fillStyle = FC.d; g.fillRect(X, y, 1, 1); } else if (d < 6 || d < 9 && (X + y) & 1) { g.fillStyle = FC.l; g.fillRect(X, y, 1, 1); } }
      // the haunch is a round of light with its shadow under it; the shoulder the same, smaller
      const hump = (P, S) => { g.save(); trace(g, S, true); g.clip(); for (let y = 30; y < 60; y++) for (let X = 108; X < 146; X++) if (y > 42 + (X - 112) * .55 || (X + y) & 1 && y > 37 + (X - 112) * .5) { g.fillStyle = FC.d; g.fillRect(X, y, 1, 1); } g.restore(); blob(g, P, FC.m); for (const [a, b] of [[116, 50], [117, 46], [119, 42], [115, 54], [122, 39]]) { g.fillStyle = FC.m; g.fillRect(a - 2, b, 3, 1); g.fillRect(a - 1, b + 1, 2, 1); } g.save(); trace(g, P, true); g.clip(); for (let y = 34; y < 60; y++) for (let X = 114; X < 156; X++) { const r = Math.hypot((X - 139) / 1.15, y - 57); if (r > 19.5 && X < 132 || r > 16.5 && X < 130 && (X + y) & 1) { g.fillStyle = FC.d; g.fillRect(X, y, 1, 1); } } g.restore(); blob(g, curve([[108, 60], [106, 56], [111, 53], [124, 53], [136, 55], [140, 60]], true, 6), FC.m); g.fillStyle = FC.l; for (const [a, b, w] of [[109, 53, 14], [107, 54, 6], [122, 54, 6]]) g.fillRect(a, b, w, 1); g.fillStyle = FC.w; for (const [a, b, w] of [[106, 56, 5], [105, 57, 7], [105, 58, 8], [106, 59, 7]]) g.fillRect(a, b, w, 1); g.fillStyle = FC.k; g.fillRect(107, 58, 1, 2); g.fillRect(110, 58, 1, 2); }; hump(curve([[116, 60], [117, 46], [124, 37], [136, 34], [148, 39], [154, 50], [154, 60]], false, 8), curve([[112, 60], [113, 47], [120, 37], [133, 32], [142, 34], [124, 42], [119, 60]], false, 8)); for (let y = 33; y < 52; y++) for (let X = 118; X < 154; X++) { const r = Math.hypot((X - 137) / 1.12, y - 50), a = Math.atan2(50 - y, X - 137), u = 1 - Math.abs(a - 1.75) / 1.25; if (u > 0 && r < 15.5 && r > 15.5 - 6.5 * u && (r > 15.5 - 3 * u || (X + y) & 1)) { g.fillStyle = FC.l; g.fillRect(X, y, 1, 1); } }
      for (const [a, b] of [[88, 34], [89, 36], [90, 38], [90, 40], [89, 42], [87, 44]]) { g.fillStyle = FC.d; g.fillRect(a, b, 2, 2); } g.restore();
      // fur where it stands up
      for (const [a, b] of [[74, 32], [75, 31], [83, 24], [84, 23], [96, 19], [131, 16], [132, 15], [145, 16], [157, 24], [159, 25], [163, 34], [165, 36]]) { g.fillStyle = FC.r; g.fillRect(a, b, 1, 2); } g.strokeStyle = FC.r; g.lineWidth = 1.5; trace(g, L.filter(p => p[1] < 44), false); g.stroke();
      // the head, chin squashed on the paws, which hang over
      const H = curve([[11, 57], [14, 53], [20, 50], [25, 48], [28, 43], [33, 38], [41, 36], [50, 37], [58, 42], [61, 50], [57, 59], [44, 62], [28, 63], [16, 61]], true, 8); blob(g, [[28, 39], [29, 22], [42, 35]], FC.m); blob(g, [[45, 36], [54, 20], [59, 41]], FC.m); for (const P of [[[52, 42], [63, 40], [68, 45], [64, 46], [71, 51], [65, 51], [70, 57], [63, 56], [64, 61], [50, 62]]]) { blob(g, P.map(([a, b]) => [a + 2, b + 1]), FC.d); blob(g, P, FC.m); }
      blob(g, H, FC.m); g.save(); trace(g, H, true); g.clip(); for (let X = 10; X < 66; X++) { const top = H.reduce((a, p) => Math.abs(p[0] - X) < 1.5 ? Math.min(a, p[1]) : a, 62); for (let y = Math.floor(top); y < 62; y++) { const d = y - top; const ear = X > 27 && X < 43 || X > 46 && X < 60; if (d < 2 && !ear) { g.fillStyle = X < 46 ? FC.r : FC.l; g.fillRect(X, y, 1, 1); } else if (X < 52 && (d < 5 || d < 9 && (X + y) & 1)) { g.fillStyle = FC.l; g.fillRect(X, y, 1, 1); } } } g.restore();
      for (const [a, b, w] of [[63, 40, 3], [66, 44, 3], [68, 50, 3], [67, 56, 3], [58, 47, 4], [60, 52, 3], [57, 56, 4]]) { g.fillStyle = FC.l; g.fillRect(a, b, w, 1); g.fillRect(a + 1, b + 1, w - 1, 1); }
      blob(g, [[31, 36], [32, 27], [39, 34]], '#c06a9a'); blob(g, [[49, 36], [53, 26], [56, 38]], '#8a4f98'); for (const [a, b, n] of [[28, 40, 5], [32, 38, 4], [36, 37, 5], [40, 36, 4], [46, 37, 4], [50, 38, 5], [54, 39, 4], [57, 42, 4]]) for (let i = 0; i < n; i++) { g.fillStyle = i < n - 1 ? FC.l : FC.r; g.fillRect(a + (i >> 1), b - i, i < 2 ? 3 : i < 4 ? 2 : 1, 1); }
      blob(g, curve([[12, 56], [20, 53], [30, 54], [40, 58], [48, 62], [22, 61], [14, 60]], true, 6), FC.w); for (const [a, b, w] of [[46, 60, 4], [50, 58, 3], [54, 57, 2], [49, 61, 7]]) { g.fillStyle = FC.w; g.fillRect(a, b, w, 1); } for (const [a, b] of [[60, 53], [62, 55], [61, 58], [58, 60]]) { g.fillStyle = FC.m; g.fillRect(a, b, 4, 2); g.fillStyle = FC.l; g.fillRect(a, b, 4, 1); }
      g.fillStyle = FC.k; g.fillRect(11, 55, 3, 2); g.fillRect(12, 57, 1, 1); for (const [a, b, w] of [[27, 49, 1], [28, 50, 5], [33, 49, 1], [15, 59, 7], [22, 58, 2]]) g.fillRect(a, b, w, 1); g.fillStyle = FC.r; for (const [a, b] of [[28, 23], [28, 24], [28, 26], [29, 21], [53, 21], [54, 19], [52, 23], [24, 42], [25, 41], [27, 40], [28, 39], [19, 49], [21, 47]]) g.fillRect(a, b, 1, 1);
      // two arms from under the chest, over the edge: one laid down, one let go
      const arm = (P, r, toe) => { const L = curve(P, false, 14), put = (q, col, ox = 0) => { for (const [a, b] of L) { g.fillStyle = col; for (let y = -q; y <= q; y++) { const w = Math.round(Math.sqrt(q * q - y * y)); g.fillRect(Math.round(a) - w + ox, Math.round(b) + y, 2 * w + 1, 1); } } }; put(r, FC.d, 1); put(r, FC.m); for (const [a, b] of L) { g.fillStyle = FC.l; g.fillRect(Math.round(a) - r, Math.round(b), 2, 1); }
        const [a, b] = L[L.length - 1].map(Math.round); g.fillStyle = FC.w; for (const [y, l, w] of toe) g.fillRect(a + l, b + y, w, 1); };
      arm([[62, 58], [55, 60], [51, 64], [51, 70]], 4, [[1, -3, 5], [2, -4, 8], [3, -5, 10], [4, -5, 10], [5, -4, 9], [6, -3, 6]]); g.fillStyle = '#8f7fd0'; g.fillRect(49, 74, 1, 2); g.fillRect(53, 74, 1, 2);
      arm([[56, 59], [48, 61], [41, 63], [35, 65]], 4, [[0, -5, 8], [1, -6, 10], [2, -6, 11], [3, -5, 10], [4, -4, 7]]); g.fillStyle = '#8f7fd0'; g.fillRect(31, 67, 1, 2); g.fillRect(35, 67, 1, 2);
      g.fillStyle = FC.w; for (const [a, b, w] of [[14, 60, 26], [15, 61, 27], [17, 62, 24], [21, 63, 15]]) g.fillRect(a, b, w, 1); g.fillStyle = '#b9aee8'; for (const [a, b, w] of [[19, 63, 6], [30, 63, 8], [36, 62, 6], [40, 61, 4]]) g.fillRect(a, b, w, 1); g.fillStyle = FC.k; g.fillRect(17, 59, 6, 1); g.fillRect(23, 58, 3, 1); g.fillRect(26, 57, 1, 1); for (const [a, b, n] of [[21, 53, 2], [26, 53, 3], [31, 54, 3], [35, 55, 4], [39, 57, 3], [43, 58, 3]]) for (let i = 0; i < n; i++) { g.fillStyle = FC.l; g.fillRect(a + i, b + i, Math.max(1, 3 - i), 1); } g.fillStyle = '#cfc4f4'; for (const [a, b, w] of [[22, 61, 12], [30, 60, 9], [36, 59, 6]]) g.fillRect(a, b, w, 1);
    });
    const d = c.getContext('2d').getImageData(0, 0, 190, 60).data; seed(5); for (let i = 0; i < 900 && foxStars.length < 40; i++) { const X = Math.floor(ra(66, 160)), Y = Math.floor(ra(22, 57)), o = (Y * 190 + X) * 4; if (d[o + 3] && d[o] < 60) foxStars.push([X, Y, R() * 9, R() < .16]); }
    return c;
  }
  const LAMP = ['....rrrrr....', '..rrrRRRrrr..', '.rrRRRRRRRrr.', 'rrRRrRRRrRRrr', 'r..r..k..r..r', '......k......', '......k......', '.....kkk.....', '....kkkkk....', '.....sss.....', '.....sks.....', '....bbbbkk...', '...bbbbb.k...', '...bBbbb.....', '...bBbb......', '...bbbbb.....', '....k.k......', '....k.k......'];
  // what can be seen in a lit window, nine dots by ten: the bars first, then whoever is in front of them
  const LIFE = [
    ['..ww.....', '.wwww....', '..kk.....', '......kk.', '......kk.', '.....kkkk', '...rrkkkk', '...rr.kkk', '.kkkkkkkk', '.k.....k.'],     // reading under a lamp
    ['.........', '..kk.....', '..kk.....', '.kkkk....', '.kkkk..bb', '.kkkkbbbb', '.kkk.wwww', '.kkk.bbbb', '.kk...b.b', '.kk...b.b'],     // at the piano
    ['.........', '.........', '.........', '...kkk...', '..kkkkk..', '..ksssk..', '..sssss..', '.s.rrr.s.', '.krrrrrk.', '..rrrrr..'],     // a child at the glass
    ['.........', '.........', '.........', '.........', '.....k...', '..k.kk...', '..kkkkkk.', '...kkkk.k', '...kkkk..', 'bbbbbbbbb'],     // the kettle
    ['.........', '.........', '.........', '.k..k....', '.kkkk....', '.kkkkk...', '..kkkkk..', '..kkkkkk.', '..kkkkkk.', '.kkkkkk..'],     // the cat
    ['.........', '....g....', '..g.gg...', '..gggg.g.', '...gg.gg.', '....ggg..', '....g....', '..rrrrr..', '..rrrrr..', '...rrr...'],     // something growing
    ['.........', '.kk......', '.ks.kk...', '.kk.kkk..', '.kkk.ss..', '.kkkrrrr.', '.kkkrrrr.', '.kkk.rr..', '.k.k.rrr.', '.k.k.k.k.'],     // two of them, dancing
    ['.........', '..kk.....', '..kk...k.', '...k..kk.', '.kkkkkk..', '.kkkkk...', '.kkkk.rr.', '.kkkk.rr.', '.kkkk.rrr', 'bbbbbbbbb'],     // cooking late
    ['rr.....rr', 'rr.....rr', 'rrr...rrr', 'rr.....rr', 'rr.....rr', 'r.......r', 'r.......r', 'r.......r', 'rr.....rr', 'rr.....rr'],     // curtains
    ['.........', '.........', '.........', '.........', '.b.r.b...', '.brrbb.k.', '.brrbbgk.', '.brrbbgkk', 'kkkkkkkkk', '.........'],     // books
  ], HUE = { k: '#4a2436', r: '#b5533f', w: '#fff8e0', b: '#7a4038', g: '#4f7a58', s: '#c98a5a' };
  function evening(g, X, Y, w, t, act) {
    const c = pal.lit[w.c]; R4(g, X, Y, WW, WH, c); R4(g, X, Y, WW, 2, '#fff3cc'); for (let i = 1; i < WW; i += 2) R4(g, X + i, Y + WH - 2, 1, 1, '#eda862'); R4(g, X, Y + WH - 1, WW, 1, '#eda862'); R4(g, X + 4, Y, 1, WH, '#c07a48'); R4(g, X, Y + 4, WW, 1, '#c07a48');
    if (w.k > 9) { if (w.r < .3) R4(g, X, Y, WW, 3 + (w.r * 10 | 0), '#f0a868'); return; }
    const s = act ? Math.floor(t * 2.5) & 1 : 0; LIFE[w.k].forEach((r, y) => { for (let i = 0; i < 9; i++) { const h = HUE[r[w.r > .5 ? 8 - i : i]]; if (h) { const o = s && (w.k === 6 || w.k === 1 && y < 5 || w.k === 2 && y > 6) ? (w.k === 6 ? (y < 8 ? 1 : 0) : 0) : 0, u = s && (w.k === 1 && y < 4 || w.k === 7 && y < 4) ? 1 : 0; if (i + o < 9) R4(g, X + i + o, Y + Math.min(9, y + u), 1, 1, h); } } });
    if (w.k === 3) for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1; R4(g, X + 5 + Math.round(Math.sin(u * 7 + i)), Y + 4 - Math.round(u * 4), 1, 1, '#ffffff'); } if (w.k === 4 && act) R4(g, X + 7, Y + 5 + s, 1, 2, HUE.k); if (w.k === 2 && act && s) { R4(g, X + 1, Y + 5, 1, 2, HUE.k); }
  }
  const wants = s => { const m = new Uint8Array(COLS * ROWS); [...s].forEach((c, i) => FIG[+c].forEach((row, r) => [...row].forEach((v, q) => { if (v === '1') m[(r + 1) * COLS + AT[i] + q] = 1; }))); m[3 * COLS + 12] = m[5 * COLS + 12] = 1; return m; };
  const room = o => ({ c: Math.random() * 5 | 0, k: (() => { if (Math.random() < .55) return 10; const n = Array(10).fill(0); if (lit && o !== undefined && lit.filter((w, q) => w && w.on && w.k < 10 && q !== o && (q / COLS | 0) === (o / COLS | 0)).length > 1) return 10; if (lit && o !== undefined) lit.forEach((w, q) => { if (w && w.on && w.k < 10 && q !== o) { n[w.k]++; if (Math.abs(q % COLS - o % COLS) < 4 && Math.abs((q / COLS | 0) - (o / COLS | 0)) < 2) n[w.k] = 9; } }); const free = n.map((v, q) => v < 1 ? q : -1).filter(q => q >= 0); return free.length ? free[Math.random() * free.length | 0] : 10; })(), r: Math.random(), at: -9, off: 0 });
  // the picture is made a piece to a frame, out of sight, so that nothing stands still while it is painted
  let made = null; const lamper = (() => { const [c, g] = sheet(13, 18), P = { r: '#c8452e', R: '#f0705a', k: '#1a0f2e', s: '#ffd9b0', b: '#3f6f8f', B: '#6fa6bd' }; LAMP.forEach((r, y) => [...r].forEach((v, X) => { if (P[v]) R4(g, X, y, 1, 1, P[v]); })); return c; }), brick = (() => { const [c, g] = sheet(300, HGT + 40), [a, b, d] = pal.wall; seed(8); R4(g, 0, 0, 300, 240, a); for (let y = 0; y < 240; y += 5) for (let X = (y / 5 & 1) * 5; X < 300; X += 10) { const r = R(); if (r < .14) R4(g, X, y, 9, 4, b); else if (r < .24) R4(g, X, y, 9, 4, d); else if (r < .4) R4(g, X, y + 4, 9, 1, d); } R4(g, 0, 0, 2, 240, pal.trim[0]); R4(g, 2, 0, 1, 240, d); for (let i = 0; i < 300; i++) { const y = Math.round(240 - R() * R() * 230), X = Math.round(1 + ra(-2, 9) * (y / 240) + 3 * Math.sin(y * .09)); R4(g, Math.max(0, X), y, 2, 1 + (R() < .4), ['#2f4f52', '#3f6a5c', '#243c48'][Math.floor(R() * 3)]); } return c; });
  const moonly = () => { const [c, x] = sheet(96, 96), mx = 48, my = 48, mr = 46; for (let y = -mr; y <= mr; y++) { const w = Math.round(Math.sqrt(mr * mr - y * y)); R4(x, mx - w, my + y, 2 * w, 1, pal.moon[0]); }
      x.fillStyle = pal.moon[1]; for (let y = -mr + 2; y < mr - 1; y++) { const w = Math.floor(Math.sqrt(mr * mr - y * y)) - 1; for (let q = -w; q < w; q++) { let v = 0; for (const [a, b, r, s] of SEAS) v = Math.max(v, 1.35 - Math.hypot((q - a) / r, (y - b) / (r * s))); v += .05 * Math.sin(q * .7 + y * .3) + .05 * Math.sin(y * .8 - q * .2); if (v > .46 || v > .35 && (q + y) & 1 || v > .26 && !(q & 1) && !(y & 1)) x.fillRect(mx + q, my + y, 1, 1); } }
      const ball = (a, b, r, col) => { x.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); x.fillRect(mx + a - w, my + b + y, 2 * w + 1, 1); } }; for (const [a, b, rows] of [[-31, 14, [[1, 3], [0, 5], [0, 5], [1, 4]]], [2, 27, [[2, 4], [1, 6], [0, 8], [0, 8], [1, 6], [3, 3]]], [-36, -8, [[1, 2], [0, 4], [1, 3]]]]) { x.fillStyle = pal.moon[1]; rows.forEach(([o, w], y) => x.fillRect(mx + a + o, my + b + y, w, 1)); } return c; };
  const PIECES = [['moonC', moonly], ['back', heaven], ['farC', town], ['cloudC', clouds], ['wall_', house], ['foxC', fox], ['lampC', lamper], ['side', brick]];
  function build(want, w, h) {
    const id = want + w + 'x' + h; if (!made || made.id !== id) made = { id, n: 0, got: {} }; const was = [pal, NW, NH, foxStars], was_near = nearC; pal = DAY[want]; NW = w; NH = h;
    const [name, make] = PIECES[made.n++]; made.got[name] = make(); if (name === 'foxC') made.stars = foxStars; if (name === 'farC') { made.got.nearC = nearC; nearC = was_near; }
    if (made.n < PIECES.length) { [pal, NW, NH, foxStars] = was; return false; }
    ({ moonC, nearC, back, farC, cloudC, wall_, foxC, lampC, side } = made.got); foxStars = made.stars; made = null; key = want; [cv, x] = sheet(NW, NH); x.imageSmoothingEnabled = false; return true;
  }
  return {
    font: '400 $px "Pixelify Sans"', gap: .1, colonGap: .5, morphTime: .01, stagger: 0,
    init(k) { show = k.quad(SHOW); if (!show) throw new Error('lullaby'); tex = k.tex(); },
    digits(k, d, s, old) { goalS = s; if (old === null) lit = null; },
    enter() { lit = null; act = null; nextAct = 0; key = ''; drawnAt = -9; jobs = []; puffs = []; zs = []; lamp = { x: 0, y: 0, st: 'sit', a: 0 }; train = -1; },
    frame(k, f) {
      const g = k.gl, t = f.t, A = f.W / f.H, pk = k.smooth(0, 1, f.pk);
      if (t - drawnAt > .078 || !key) { const dt = Math.min(.2, t - drawnAt); if (this.paintFrame(k, f, t, dt, A, pk) === false) { k.into(null); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return; } drawnAt = t; g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); }
      k.into(null); k.blend(null); k.use(show, { uP: tex, uN: [NW, NH], cV: [.03, .018, .08], cW: hex(pal.wall[0]) }); k.fill();
    },
    paintFrame(k, f, t, dt, A, pk) {
      const tall = A < 1, h_ = tall ? Math.round(316 / A) : HGT, w_ = tall ? 316 : Math.ceil(HGT * A), want = DAY[f.day.key] ? f.day.key : 'isha';
      if (w_ !== NW || h_ !== NH || key !== want) { if (!build(want, w_, h_) && !key) return false; if (!key) return false; }
      const oy = tall ? Math.round(NH * .5 - HGT * .5) : 0, s0 = NH / f.H, bx = Math.round(f.box[0] * s0) - (BW >> 1) - 4, wl = oy + 177;
      if (!lit) { const m = wants(goalS); lit = Array.from(m, () => null); m.map((v, o) => o).sort(() => Math.random() - .5).forEach(o => { lit[o] = { on: m[o], ...room(o) }; }); }
      /* ---------- sky ---------- */
      x.drawImage(back, 0, 0);
      if (pal.star) for (let i = 0; i < 70; i++) { const X = Math.floor(((i * 97.31) % 1 + i * .137) * NW) % NW, Y = Math.floor((i * 53.7) % 74) + (tall ? (i * 37) % oy : 0), b = Math.sin(t * (.5 + (i % 5) * .2) + i * 2.1); if (b < -.4 || i / 70 > pal.star) continue; R4(x, X, Y, 1, 1, b > .75 ? '#fff6e0' : pal.cl[1]); if (i % 17 === 0 && b > .8) { R4(x, X - 1, Y, 3, 1, '#fff6e0'); R4(x, X, Y - 1, 1, 3, '#fff6e0'); } }
      // the moon, low and much too big
      const mx = Math.round(bx + (pk > .5 ? 16 : -14)), my = oy + 66; x.drawImage(moonC, mx - 48, my - 48);
      for (let i = 0; i < 6; i++) { const sp = 1.1 + (i % 3) * .7, X = Math.round((i * 131 + t * sp) % (NW + 140)) - 125, y = oy + [22, 62, 84, 40, 100, 8][i]; x.drawImage(cloudC[i % 4], X, y); }
      const fo = -Math.round(20 + pk * 14); x.drawImage(farC, fo, wl - 70); 
      // the last train, going home over the roofs
      if (train < 0 && t > nextTrain) train = 0; if (train >= 0) { train += dt * 34; const X = NW + 10 - Math.floor(train), y = wl - 58;  for (let c = 0; c < 5; c++) { const Q = X + c * 27; R4(x, Q, y, 25, 7, '#1a1036'); R4(x, Q + 25, y + 4, 2, 1, '#1a1036'); for (let q = 0; q < 5; q++) R4(x, Q + 2 + q * 5, y + 2, 3, 3, pal.lit[(c + q) % 3]); } if (X < -150) { train = -1; nextTrain = t + rnd(35, 80); } } x.drawImage(nearC, fo, wl - 70);
      /* ---------- the house, and who is up ---------- */
      x.drawImage(wall_, bx, oy);
      const now = new Date(), sec = now.getSeconds() + now.getMilliseconds() / 1000, left = 60 - sec;
      for (let o = 0; o < lit.length; o++) { const w = lit[o], [X, Y] = spot(o % COLS, o / COLS | 0), sx = bx + X, sy = oy + Y, a = t - w.at; if (w.on) { if (a < .42) { const e = a < .10 ? ['#7a3a3a', 3] : a < .20 ? ['#c4683f', 5] : a < .30 ? ['#f0a050', 8] : ['#ffc873', 10]; R4(x, sx, sy, WW, WH, a < .2 ? '#3a1f3c' : e[0]); R4(x, sx + ((WW - e[1]) >> 1), sy + ((WH - e[1]) >> 1), Math.min(WW, e[1]), e[1], e[0]); R4(x, sx + 4, sy, 1, WH, '#5e2f3a'); R4(x, sx, sy + 4, WW, 1, '#5e2f3a'); continue; } evening(x, sx, sy, w, t, (Math.floor(t / 3.5) * 37 + 11) % lit.length % 23 === o % 23); R4(x, sx - 1, sy + WH + 1, WW + 2, 1, '#ffd9a0'); } else if (a < .3) { R4(x, sx, sy, WW, WH, a < .15 ? '#a8643f' : '#4a2a44'); R4(x, sx + 4, sy, 1, WH, pal.trim[1]); R4(x, sx, sy + 4, WW, 1, pal.trim[1]); } }
      // somebody goes from one room to the next
      if (Math.random() < dt * .25 && people.length < 2) { const r = 1 + (Math.random() * 7 | 0); people.push({ r, x: Math.random() * 230 | 0, d: Math.random() < .5 ? 1 : -1, t }); }
      for (const p of people) { p.x += p.d * dt * 9; const X = Math.round(p.x); for (let q = 0; q < COLS; q++) { const o = p.r * COLS + q, [a, b] = spot(q, p.r); if (!lit[o].on || lit[o].at > t - 1) continue; const lo = Math.max(a, X + 17), hi = Math.min(a + WW, X + 20); if (hi > lo) R4(x, bx + lo, oy + b + 5, hi - lo, 5, '#8a4a3a'); const l2 = Math.max(a, X + 17), h2 = Math.min(a + WW, X + 19); if (h2 > l2) R4(x, bx + l2, oy + b + 3, h2 - l2, 2, '#8a4a3a'); } } people = people.filter(p => t - p.t < 9);
      /* ---------- the fox ---------- */
      const br = Math.sin(t * .9), fx = bx + 140, fy = oy + ROOF - 60, lift = br > .3 ? 1 : 0;
      x.fillStyle = 'rgba(12,5,32,.5)'; for (const [a, b, w] of [[33, 64, 12], [31, 66, 13], [30, 68, 13], [31, 70, 10], [34, 71, 5], [49, 64, 11], [50, 68, 11], [49, 72, 12], [48, 75, 13], [49, 77, 11], [52, 79, 6]]) { const X = fx + a + 2, Y = fy + b + 1; if (!lit || !lit.some((v, o) => { if (!v || !v.on) return false; const [p, q] = spot(o % COLS, o / COLS | 0); return X < bx + p + WW && X + w > bx + p && Y < oy + q + WH && Y + 2 > oy + q; })) x.fillRect(X, Y, w, 2); } x.fillRect(fx + 20, fy + 62, 142, 2);      // its weight on the cornice
      x.drawImage(foxC, 66, 0, 124, 60, fx + 66, fy - lift, 124, 60); if (lift) R4(x, fx + 70, fy + 59, 95, 1, FC.d); x.drawImage(foxC, 0, 0, 72, 80, fx, fy, 72, 80);
      if (t - wake < 3 || (t * .11) % 1 > .97 || lamp.st !== 'sit' && Math.abs(lamp.x - fx - 50) < 40 && lamp.y < fy + 90) { const e = Math.floor(t * 8) & 1; R4(x, fx + 52, fy + 19, 4, 3, FC.m); R4(x, fx + 55 + e, fy + 20, 2, 2, FC.r); }
      if (t - wake < 2.6) { R4(x, fx + 27, fy + 48, 7, 3, '#ffd071'); R4(x, fx + 29, fy + 48, 2, 3, FC.k); R4(x, fx + 27, fy + 47, 7, 1, FC.k); }
      for (const [a, b, r, big] of foxStars) { const v = Math.sin(t * (.6 + r * .13) + r * 5); if (v < -.2) continue; const X = fx + a, Y = fy + b - (a > 60 ? lift : 0); R4(x, X, Y, 1, 1, v > .6 ? '#fff6e0' : FC.r); if (big && v > .7) { R4(x, X - 1, Y, 3, 1, '#cfc4ff'); R4(x, X, Y - 1, 1, 3, '#cfc4ff'); R4(x, X, Y, 1, 1, '#ffffff'); } }
      // the tail comes over the edge and swings, slowest at the root
      { const sw = .22 * Math.sin(t * .7) + (t - wake < 3 ? .25 * Math.sin((t - wake) * 6) : 0); let X = fx + 146, Y = fy + 47 - lift * .5, a = -.12; const P = []; for (let i = 0; i < 34; i++) { const u = i / 33; a += i < 9 ? .185 : sw * .085 * u + (u > .8 ? .03 : 0); P.push([X, Y, i < 10 ? 8.4 - i * .16 : u > .97 ? 1 : 6.8 * Math.pow(Math.max(.02, 1 - Math.pow((u - .32) / .70, 3)), .7), u]); X += Math.cos(a) * 2.05; Y += Math.sin(a) * 2.05; }
        const disc = (a, b, q, col) => { x.fillStyle = col; for (let y = -Math.ceil(q); y <= q; y++) { const w = Math.floor(Math.sqrt(Math.max(0, q * q - y * y))); if (w || q < 2) x.fillRect(Math.round(a) - w, Math.round(b) + y, 2 * w + 1, 1); } };
        for (const [a, b, r, u] of P) if (u > .34 && a - r - 3 < bx + BW + 2) { const l = Math.round(a - r - 3); x.fillStyle = 'rgba(12,5,32,.16)'; x.fillRect(l, Math.round(b), Math.max(0, Math.min(bx + BW + 3, Math.round(a)) - l), 2); }
        for (const [a, b, r, u] of P) if (u > .06) disc(a + 1, b - (u < .3 ? 1 : 0), r, FC.r); for (const [a, b, r, u] of P) disc(a, b, r, u > .80 + .03 * Math.sin(b * 2) ? FC.w : FC.m); for (const [a, b, r, u] of P) if (u < .8 && u > .24) { const n = Math.round(u * 33), z = Math.min(1, (u - .22) * 2.2), w = Math.round((r * (.55 + .35 * ((n * 7) % 3) / 2) + 1) * z); if (!w) continue; x.fillStyle = FC.d; x.fillRect(Math.round(a - r * (.95 - .2 * z)), Math.round(b), w, 2); if (n % 3 === 0) x.fillRect(Math.round(a - r * .75) + w, Math.round(b) - 1, 2, 1); }
        for (const [a, b, r, u] of P) { const n = Math.round(u * 33); if (u > .3 && n % 4 === 1) { R4(x, Math.round(a - r - 1), Math.round(b), 2, 1, u > .8 ? FC.w : FC.m); R4(x, Math.round(a + r), Math.round(b) + 1, 2, 1, FC.r); } if (u < .78 && n % 5 === 2 && Math.sin(t + u * 40) > 0) R4(x, Math.round(a - 2 + u * 3), Math.round(b), 1, 1, '#fff6e0'); if (u > .8 && n % 3 === 0) R4(x, Math.round(a + 1), Math.round(b), 2, 1, '#b9aee8'); }
        if (!foxBack) foxBack = curve(BACKL, false, 8).filter(q => q[0] > 74 && q[0] < 150 && q[1] < 50).sort((a, b) => a[0] - b[0]).map(q => [q[0], q[1] + 5]);
        if (!star && t > nextStar && br > 0) star = { t }; if (star && !star.fall) { const W = [...foxBack.map(q => [fx + q[0], fy + q[1] - lift]), ...P.slice(4, 33)], len = [0]; for (let i = 1; i < W.length; i++) len.push(len[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1])); const u = (t - star.t) / 5.4, at = s => { let i = 1; while (i < len.length - 1 && len[i] < s) i++; return W[i]; }, d = len[len.length - 1] * Math.min(1, u < .15 ? 0 : Math.pow((u - .15) / .85, 1.7));
          for (let i = 14; i > 0; i--) if (d - i * 2 > 0 && (i < 7 || i & 1)) { const q = at(d - i * 2); R4(x, Math.round(q[0]), Math.round(q[1]), i < 5 ? 2 : 1, i < 5 ? 2 : 1, i < 4 ? '#fff6e0' : i < 9 ? '#cfc4ff' : FC.r); } const q = at(d), X = Math.round(q[0]), Y = Math.round(q[1]), s = u < .15 ? 1 + Math.round(u * 13) : 2 + (Math.floor(t * 7) & 1); R4(x, X - s, Y, 2 * s + 1, 1, '#cfc4ff'); R4(x, X, Y - s, 1, 2 * s + 1, '#cfc4ff'); R4(x, X, Y, 1, 1, '#ffffff'); if (u >= 1) star.fall = { x: q[0], y: q[1], t }; } }
      if (Math.random() < dt * .9 && br > 0 && !zs.some(z => t - z.t < 1.9)) zs.push({ x: fx + 12, y: fy + 46, t, k: Math.random() < .3 }); for (const z of zs) { const u = (t - z.t) / 5, X = Math.round(z.x + u * 7 + 3 * Math.sin(u * 9)), Y = Math.round(z.y - u * 34); if (Y < 5) continue; const c = u < .45 ? '#fff6e0' : u < .75 ? FC.r : FC.l; if (z.k) { R4(x, X - 1, Y, 3, 1, c); R4(x, X, Y - 1, 1, 3, c); } else { const b_ = u < .5 ? 4 : 5; R4(x, X, Y, b_, 1, c); for (let i = 1; i < b_ - 1; i++) R4(x, X + b_ - 1 - i, Y + i, 1, 1, c); R4(x, X, Y + b_ - 1, b_, 1, c); } } zs = zs.filter(z => t - z.t < 5);
      if (f.tap[3] && f.tap[2] !== tapSeen && t - f.tap[2] < .3) { tapSeen = f.tap[2]; const X = Math.round(f.tap[0] * s0), Y = NH - Math.round(f.tap[1] * s0); if (X > fx && X < fx + 180 && Y > fy && Y < fy + 70) wake = t; else { const q = Math.floor((X - bx - 16) / PX), r = Math.floor((Y - oy - TOP) / PY), w = q >= 0 && q < COLS && r >= 0 && r < ROWS && lit[r * COLS + q]; if (w && w.on) { Object.assign(w, room(), { on: 1, at: t }); if (w.k === 9) w.k = 7; } } }
      /* ---------- one small thing at a time ---------- */
      if (!act && t > nextAct) { const r = 1 + (Math.random() * 6 | 0); if (Math.random() < .6) act = { k: 'cat', r, d: Math.random() < .5 ? 1 : -1, t, p: 0, stop: rnd(.25, .75) }; else { const L = lit.map((w, o) => w.on && t - w.at > 3 ? o : -1).filter(o => o >= 0); act = L.length ? { k: 'blind', o: L[Math.random() * L.length | 0], t } : null; if (!act) nextAct = t + 3; } }
      if (act) { const u = t - act.t; if (act.k === 'cat') { const span = COLS * PX - 6, rest_ = act.p > act.stop * span && !act.sat ? (act.sat = t) : act.sat, sit = rest_ && t - rest_ < 3.2; if (!sit) act.p += dt * 26; const X = Math.round(bx + 18 + (act.d > 0 ? act.p : span - act.p)), Y = oy + TOP + act.r * PY + WH - (Math.floor(act.p / PX) !== Math.floor((act.p + 4) / PX) && !sit ? 1 : 0), c = '#0d0722', e = '#4a2f6e', D = (a, b, w, h_, col) => R4(x, act.d > 0 ? X + a : X - a - w, Y + b, w, h_, col);
          if (sit) { D(-1, -5, 4, 6, c); D(0, -8, 4, 3, c); D(0, -9, 1, 1, c); D(3, -9, 1, 1, c); D(-3, 0, 3, 1, c); D(-2, -4, 1, 4, e); if (Math.sin(t * 2.4) > -.8) { D(1, -7, 1, 1, '#ffd071'); D(3, -7, 1, 1, '#ffd071'); } }
          else { const s = Math.floor(t * 9) & 1; D(-4, -4, 8, 3, c); D(-3, -5, 6, 1, e); D(3, -7, 4, 3, c); D(3, -8, 1, 1, c); D(6, -8, 1, 1, c); D(-3 - s, -1, 1, 2, c); D(-1 + s, -1, 1, 2, c); D(1 - s, -1, 1, 2, c); D(3 + s, -1, 1, 2, c); D(-5, -6, 1, 3, c); D(-6, -8, 1, 3, c); D(5, -6, 1, 1, '#ffd071'); }
          if (act.p > span) { act = null; nextAct = t + rnd(4, 11); } }
        else { const w = lit[act.o], [a, b] = spot(act.o % COLS, act.o / COLS | 0), n = Math.round(WH * .62 * (u < 1.6 ? k.smooth(0, 1.6, u) : u < 7 ? 1 : 1 - k.smooth(7, 8.2, u))), X = bx + a, Y = oy + b; if (!w.on || u > 8.2) { act = null; nextAct = t + rnd(4, 11); } else if (n) { R4(x, X, Y, WW, n, '#e8a35c'); for (let i = 1; i < n; i += 2) R4(x, X, Y + i, WW, 1, '#cf8548'); R4(x, X, Y + n, WW, 1, '#7a4038'); R4(x, X + 6, Y + n + 1, 1, 2, '#7a4038'); } } }
      /* ---------- the lamplighter ---------- */
      const seat = [bx + 84, oy + ROOF - 32];                                            // on the edge of the roof, legs over it
      const aim = wants(goalS), todo = []; for (let o = 0; o < lit.length; o++) if (+!!lit[o].on !== aim[o]) todo.push(o);
      if (lamp.st === 'sit') { lamp.x = seat[0]; lamp.y = seat[1]; if (todo.length) { lamp.st = 'work'; lamp.n = todo.length; } else if (left < 3 && [...(k.f.next || '')].length === 0) { lamp.y = seat[1] - Math.round(4 * Math.sin(Math.min(1, (3 - left) / 2) * 1.57)); } }
      if (lamp.st === 'work') { const hop = lamp.n > 34 ? 2 : 1; lamp.wait = (lamp.wait || 0) - dt; if (!todo.length) lamp.st = 'home'; else { const tip = [lamp.x + 14, lamp.y + 9]; let best = null, bd = 1e9; for (const o of todo) { const [a, b] = spot(o % COLS, o / COLS | 0), d = (Math.abs(bx + a + 4 - tip[0]) + .6 * Math.abs(oy + b + 5 - tip[1])) - (o % COLS) * .25; if (d < bd) { bd = d; best = o; } } const [a, b] = spot(best % COLS, best / COLS | 0), gx = bx + a + 4 - 14, gy = oy + b + 5 - 9, d = Math.hypot(gx - lamp.x, gy - lamp.y), v = Math.max(120, lamp.n * 9) * dt; lamp.dx = gx - lamp.x; if (lamp.wait > 0) ; else if (d <= v + 3) { lamp.wait = lamp.n < 16 ? .16 : 0; lamp.x = gx; lamp.y = gy; for (const o of todo.sort((p, q) => { const P = spot(p % COLS, p / COLS | 0), Q = spot(q % COLS, q / COLS | 0); return Math.hypot(P[0] - a, P[1] - b) - Math.hypot(Q[0] - a, Q[1] - b); }).slice(0, hop)) { const w = lit[o], [X, Y] = spot(o % COLS, o / COLS | 0); if (aim[o]) Object.assign(w, room(o), { on: 1, at: t }); else { w.on = 0; w.at = t; puffs.push({ x: bx + X + 4, y: oy + Y + 3, t }); } } lamp.hit = t; } else { lamp.x += (gx - lamp.x) / d * v; lamp.y += (gy - lamp.y) / d * v; } } }
      if (lamp.st === 'home') { const dx = seat[0] - lamp.x, dy = seat[1] - lamp.y, d = Math.hypot(dx, dy), v = 34 * dt; if (d <= v) lamp.st = 'sit'; else { lamp.x += dx / d * v; lamp.y += dy / d * v; } }
      const LX = Math.round(lamp.x + (lamp.st === 'sit' ? 0 : 1.5 * Math.sin(t * 5))), LY = Math.round(lamp.y + (lamp.st === 'home' ? Math.sin(t * 3) : 0)); const fly = lamp.st !== 'sit', lean_ = !fly ? 0 : lamp.st === 'home' ? -1 : Math.sign(Math.round((lamp.dx || 0) / 6)); x.drawImage(lampC, 0, 0, 13, 5, LX + lean_, LY, 13, 5); x.drawImage(lampC, 0, 5, 13, 11, LX, LY + 5, 13, 11);
      { const s = fly ? Math.round(Math.sin(t * 7)) : Math.sin(t * 2) > 0 ? 1 : 0, k = '#1a0f2e'; R4(x, LX + 4 - lean_, LY + 16, 1, 2, k); R4(x, LX + 6 - lean_ + (fly ? s : 0), LY + 16, 1, 2, k); if (!fly && s) { R4(x, LX + 4, LY + 17, 1, 1, '#1a0f2e'); R4(x, LX + 3, LY + 17, 1, 1, k); } }
      R4(x, LX + 9, LY + 11, 3, 1, '#c98a5a'); R4(x, LX + 11, LY + 10, 3, 1, '#c98a5a'); { const h = t - (lamp.hit || -9) < .16; R4(x, LX + 13, LY + 9, 2, 2, '#ffd071'); if (h || Math.floor(t * 6) & 1) R4(x, LX + 14, LY + 8, 1, 1, '#fff3cc'); if (h) { R4(x, LX + 12, LY + 9, 4, 1, '#ffb35c'); R4(x, LX + 13, LY + 8, 2, 4, '#ffb35c'); R4(x, LX + 13, LY + 9, 2, 2, '#fff3cc'); } }
      if (star && star.fall) { const F_ = star.fall, u = t - F_.t, Y = F_.y + 6 * u + 46 * u * u, W = wl + 7; if (!F_.hit) { const X = Math.round(F_.x + u * 3); for (let i = 1; i < 5; i++) R4(x, X, Math.round(Y) - i * 2, 1, 1, i < 3 ? '#fff6e0' : '#cfc4ff'); R4(x, X - 1, Math.round(Y), 3, 1, '#cfc4ff'); R4(x, X, Math.round(Y) - 1, 1, 3, '#ffffff'); if (Y >= W) { F_.hit = t; F_.X = X; } } }
      for (const p of puffs) { const u = (t - p.t) / 1.1; R4(x, Math.round(p.x + Math.sin(u * 6) * 2), Math.round(p.y - u * 11), u < .5 ? 2 : 1, u < .5 ? 2 : 1, u < .6 ? pal.trim[0] : pal.face[1]); } puffs = puffs.filter(p => t - p.t < 1.1);
      /* ---------- the canal gives it all back, a little late ---------- */
      const deep = NH - wl; for (let y = 0; y < deep; y++) { const sy = wl - 1 - Math.floor(y * (tall ? 1.2 : 4.6)) - 2; if (sy < 0) break; const o = Math.round((1 + y * .16) * Math.sin(y * 1.15 - t * 1.6) + .8 * Math.sin(y * .37 + t * .7)); x.drawImage(cv, 0, sy, NW, 1, o, wl + y, NW, 1); }
      x.globalAlpha = .42 + .22 * pk; R4(x, 0, wl, NW, deep, pal.sky[1]); x.globalAlpha = 1; R4(x, 0, wl, NW, 1, pal.trim[1]); for (let i = 0; i < 26; i++) { const y = wl + 2 + (i * 7) % Math.max(4, deep - 2), X = Math.floor((i * 61.7 + t * (2 + i % 3)) % (NW + 20)) - 10; if (Math.sin(t * .9 + i * 1.7) > .1) R4(x, X, y, 3 + (i % 4) * 2, 1, i & 1 ? pal.sky[5] : pal.sky[4]); }
      // where the star went in
      if (star && star.fall && star.fall.hit) { const F_ = star.fall, W = wl + 7; const v = (t - F_.hit) / 4; if (v > 1) { star = null; nextStar = t + rnd(110, 260); } else { for (const g_ of [0, .22]) { const q = v - g_; if (q < 0 || q > .74) continue; const r = 4 + Math.floor(q * 7) * 4, h = Math.max(1, Math.round(r * .20)), c = q < .2 ? '#fff6e0' : q < .45 ? '#cfc4ff' : FC.r;
          for (let i = -r; i <= r; i++) { const y = Math.round(h * Math.sqrt(1 - i * i / (r * r + 1))), e_ = Math.abs(i) / r; if (e_ > .93 || (i + r * 3) % 11 < (q > .45 ? 5 : 2) || q > .5 && e_ < .35) continue; R4(x, F_.X + i, W - y, 1, 1, c); if ((i + r) % 13 > 2) R4(x, F_.X + i, W + y, 1, 1, c); } const D = Math.round(NW + 12 - duck) + 6; if (Math.abs(Math.abs(D - F_.X) - r) < 9) bob = t; }
        if (v < .75 && Math.sin(t * 9) > -.5) R4(x, F_.X, W + Math.round(v * 5), 1, 1, '#ffffff'); if (v < .12) { R4(x, F_.X - 3, W - 4, 1, 2, '#fff6e0'); R4(x, F_.X + 3, W - 5, 1, 2, '#fff6e0'); } } }
      // a duck, asleep and drifting
      duck = (duck + dt * 1.3) % (NW + 40); { const X = Math.round(NW + 12 - duck), look_ = t - bob < 1.5 && star && star.fall && star.fall.X > X + 6, Y = wl + 7 + (t - bob < 1.6 ? Math.sin((t - bob) * 8) > 0 ? -1 : 1 : Math.sin(t * 1.1) > 0 ? 1 : 0); for (const [a, b, w, c] of [[2, -1, 8, '#f6ead6'], [1, 0, 11, '#f6ead6'], [0, 1, 13, '#e8dcc8'], [0, 2, 12, '#e8dcc8'], [1, 3, 10, '#c4b4ae'], [4, 0, 6, '#c9b6a4'], [5, 1, 5, '#b39d92'], [11, -1, 3, '#e8dcc8'], [12, -2, 2, '#4a3a4a'], [1, -6, 3, '#3f7a60'], [0, -5, 5, '#4f8f70'], [0, -4, 5, '#4f8f70'], [1, -3, 4, '#3f7a60'], [2, -2, 3, '#f6ead6'], [2, -1, 3, '#8a5a48'], [-3, -4, 3, '#f0a03c'], [-2, -3, 2, '#d9842c'], [1, -5, 1, '#1a0f2e']]) R4(x, look_ && b <= -2 && a < 7 ? X + 6 - a - w : X + a, Y + b - (t - bob < 1.5 && !look_ && b < -2 && a < 7 ? 1 : 0), w, 1, c); for (let i = 1; i < 4; i++) { R4(x, X + 13 + i * 5, Y + 3 + (i & 1), 4 - i, 1, pal.sky[5]); } R4(x, X - 2, Y + 4, 15, 1, pal.sky[5]); }
      if (pk > .01 && !tall) { const l = Math.round((f.panel[0] - f.panel[2]) * s0 - 15 + (1 - pk) * 130); x.drawImage(side, l, 0); }
    },
  };
})();
})();
