// THE FERRET INCIDENT - frame renderer. Loaded into a page with a 1280x720 canvas.
// window.TL must hold build/timeline.json before init() is called.
'use strict';
const W = 1280, H = 720;
let TL, cv, ctx, buf, bctx, grain = [], scan;
const MONO = '"JetBrains Mono", "DejaVu Sans Mono", monospace';
const DISPLAY = '"Inter Display", "Inter", sans-serif';

// ------------------------------------------------------------- utilities
function hash(a, b = 0, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = u => u * u * (3 - 2 * u);
const g = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
function ell(x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
function poly(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function fill(c) { ctx.fillStyle = c; ctx.fill(); }
function keyInterp(keys, t) { // [[t,v],...] linear
  if (!keys) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) return lerp(a[1], b[1], (t - a[0]) / Math.max(1e-6, b[0] - a[0]));
  }
  return keys[keys.length - 1][1];
}
// envelope of timeline events of a kind near t
function eventEnv(kind, t, attack = 0.03, release = 0.25, filt) {
  let v = 0;
  for (const e of TL.events) {
    if (e.kind !== kind) continue;
    if (filt && !filt(e)) continue;
    const d = e.dur || 0;
    if (t < e.t - attack || t > e.t + d + release) continue;
    let a;
    if (t < e.t) a = 1 - (e.t - t) / attack;
    else if (t <= e.t + d) a = 1;
    else a = 1 - (t - e.t - d) / release;
    v = Math.max(v, a * (e.vol == null ? 1 : e.vol));
  }
  return v;
}
const persp = y => 0.55 + (y - 330) / 390 * 0.75;

// ------------------------------------------------------------- tracks
function trackPos(track, t) {
  const k = track;
  if (t <= k[0][0]) return { x: k[0][1], y: k[0][2], e: k[0][3], m: k[0][4], hop: 0 };
  const n = k.length;
  if (t >= k[n - 1][0]) return { x: k[n - 1][1], y: k[n - 1][2], e: k[n - 1][3], m: k[n - 1][4], hop: 0 };
  let i = 0;
  while (i < n - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1];
  const u = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
  if (a[3] !== b[3]) { // hop
    const us = u;
    return { x: lerp(a[1], b[1], us), y: lerp(a[2], b[2], us), e: lerp(a[3], b[3], smooth(us)), m: 0, hop: Math.sin(Math.PI * us) * 38 };
  }
  if (a[4] || b[4]) return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), e: a[3], m: a[4] && b[4] ? 1 : (u < 0.5 ? a[4] : b[4]), hop: 0 };
  const p0 = k[Math.max(0, i - 1)], p3 = k[Math.min(n - 1, i + 2)];
  const cr = (q0, q1, q2, q3) => 0.5 * ((2 * q1) + (-q0 + q2) * u + (2 * q0 - 5 * q1 + 4 * q2 - q3) * u * u + (-q0 + 3 * q1 - 3 * q2 + q3) * u * u * u);
  return { x: cr(p0[1], a[1], b[1], p3[1]), y: cr(p0[2], a[2], b[2], p3[2]), e: a[3], m: 0, hop: 0 };
}
function manState(track, t) {
  const k = track;
  let i = 0;
  if (t <= k[0][0]) return { x: k[0][1], y: k[0][2], pose: k[0][3], carry: k[0][4], moving: false };
  while (i < k.length - 1 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[Math.min(k.length - 1, i + 1)];
  const u = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
  const moving = (a[1] !== b[1] || a[2] !== b[2]) && t < b[0];
  return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), pose: a[3], carry: a[4], moving };
}

// ------------------------------------------------------------- ferret looks
const FERRETS = {
  s01: { body: 200, face: 215, mask: 175, ear: 190, muzzle: 232, tail: 190, size: 1.0 },  // yellow
  s02: { body: 70, face: 196, mask: 58, ear: 85, muzzle: 226, tail: 55, size: 1.02 },     // sable
  s03: { body: 165, face: 190, mask: 135, ear: 150, muzzle: 220, tail: 150, size: 0.85 },  // female
};

function eyeShine(x, y, r, strength = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
  gr.addColorStop(0, g(255, 0.55 * strength));
  gr.addColorStop(1, g(255, 0));
  ctx.fillStyle = gr; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  ctx.restore();
  ell(x, y, r, r); fill(g(255, 0.95));
}

// ferret walking/running from a body trail
function drawFerretTrail(f, track, t, s) {
  const look = FERRETS[f];
  const L = 150 * look.size * s;
  const pts = [];
  for (let j = 0; j <= 110; j++) {
    const p = trackPos(track, t - j * 0.012);
    pts.push([p.x, p.y - p.e - p.hop]);
  }
  const cur = trackPos(track, t);
  if (cur.m === 1) return { hidden: true, cur };
  // nodes at fixed arc spacing
  const N = 16, nodes = [pts[0]];
  let need = L / N, acc = 0, idx = 0, last = pts[0];
  let dir = [1, 0];
  while (nodes.length <= N && idx < pts.length - 1) {
    const a = pts[idx], b = pts[idx + 1];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > 0.01) dir = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    if (acc + d >= need) {
      const u = (need - acc) / d;
      const q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      nodes.push(q); pts[idx] = q; acc = 0; continue;
    }
    acc += d; idx++;
  }
  while (nodes.length <= N) {
    const p = nodes[nodes.length - 1];
    nodes.push([p[0] + dir[0] * L / N, p[1] + dir[1] * L / N * 0.6]);
  }
  const speed = Math.hypot(pts[0][0] - pts[4][0], pts[0][1] - pts[4][1]) / 0.048;
  // shadow
  const gy = cur.y - cur.e;
  ell((nodes[0][0] + nodes[N][0]) / 2, gy + 6 * s, L * 0.55, 9 * s); fill(g(0, 0.35));
  // legs
  const ph = t * (speed > 40 ? 22 : 0);
  ctx.strokeStyle = g(look.body * 0.6); ctx.lineCap = 'round'; ctx.lineWidth = 6 * s;
  for (const [fi, off] of [[3, 0], [11, Math.PI]]) {
    const nd = nodes[fi];
    for (const sd of [-1, 1]) {
      const sw = Math.sin(ph + off + (sd > 0 ? 0.6 : 0)) * 6 * s;
      ctx.beginPath(); ctx.moveTo(nd[0], nd[1]); ctx.lineTo(nd[0] + sw + sd * 2 * s, nd[1] + 13 * s); ctx.stroke();
    }
  }
  // body tube
  const radius = fr => {
    if (fr < 0.1) return 0.075;
    if (fr < 0.25) return lerp(0.075, 0.1, (fr - 0.1) / 0.15);
    if (fr < 0.62) return 0.105;
    if (fr < 0.72) return lerp(0.105, 0.06, (fr - 0.62) / 0.1);
    return lerp(0.05, 0.022, (fr - 0.72) / 0.28);
  };
  for (let i = N; i >= 1; i--) {
    for (let sub = 0; sub < 3; sub++) {
      const u = sub / 3;
      const a = nodes[i], b = nodes[i - 1];
      const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u);
      const fr = (i - u) / N;
      const r = radius(fr) * L;
      const lum = fr > 0.72 ? look.tail : look.body;
      ell(x, y, r, r * 0.92); fill(g(lum));
    }
  }
  // highlight along back
  ctx.strokeStyle = g(Math.min(255, look.body + 40), 0.35); ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(nodes[2][0], nodes[2][1] - 0.07 * L);
  for (let i = 3; i < 11; i++) ctx.lineTo(nodes[i][0], nodes[i][1] - 0.075 * L);
  ctx.stroke();
  // head
  const hd = [nodes[0][0] - nodes[2][0], nodes[0][1] - nodes[2][1]];
  const hl = Math.hypot(hd[0], hd[1]) || 1;
  const ux = hd[0] / hl, uy = hd[1] / hl;
  const hx = nodes[0][0] + ux * 0.05 * L, hy = nodes[0][1] + uy * 0.05 * L - 0.02 * L;
  const ang = Math.atan2(uy, ux);
  // ears
  for (const sd of [-1, 1]) {
    ell(hx - ux * 0.06 * L - uy * sd * 0.07 * L, hy - 0.06 * L, 0.035 * L, 0.03 * L); fill(g(look.ear));
  }
  ell(hx, hy, 0.12 * L, 0.078 * L, ang); fill(g(look.face));
  // mask
  ell(hx + ux * 0.015 * L, hy - 0.01 * L, 0.07 * L, 0.04 * L, ang); fill(g(look.mask, 0.85));
  ell(hx + ux * 0.09 * L, hy + 0.01 * L, 0.04 * L, 0.03 * L, ang); fill(g(look.muzzle));
  // eye shine
  for (const sd of [-1, 1]) {
    eyeShine(hx + ux * 0.03 * L - uy * sd * 0.035 * L, hy - 0.015 * L + ux * sd * 0.01 * L, 2.2 * s, 0.9);
  }
  return { hidden: false, cur, head: [hx, hy] };
}

function drawFerretPose(f, pose, x, y, s, t, elev = 0) {
  const look = FERRETS[f];
  const L = 112 * look.size * s;
  y -= elev;
  if (pose === 'curl') {
    const br = 1 + Math.sin(t * 1.6) * 0.025;
    ell(x, y + 8 * s, L * 0.42, 10 * s); fill(g(0, 0.3));
    ell(x, y - 0.06 * L, 0.36 * L * br, 0.2 * L * br); fill(g(look.body));
    ell(x - 0.05 * L, y - 0.09 * L, 0.24 * L * br, 0.12 * L * br); fill(g(Math.min(255, look.body + 18)));
    // tail wrapped
    ctx.strokeStyle = g(look.tail); ctx.lineWidth = 0.07 * L; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y - 0.06 * L, 0.3 * L, 0.2, 1.9); ctx.stroke();
    // tucked head
    ell(x + 0.2 * L, y - 0.03 * L, 0.11 * L, 0.075 * L, -0.3); fill(g(look.face));
    ell(x + 0.2 * L, y - 0.04 * L, 0.07 * L, 0.03 * L, -0.3); fill(g(look.mask, 0.8));
    ell(x + 0.27 * L, y - 0.0 * L, 0.04 * L, 0.025 * L, -0.3); fill(g(look.muzzle));
    ctx.strokeStyle = g(40); ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(x + 0.17 * L, y - 0.05 * L); ctx.lineTo(x + 0.21 * L, y - 0.045 * L); ctx.stroke();
    return;
  }
  // 'sit': upright, facing camera, staring
  const br = Math.sin(t * 3) * 0.015;
  const tilt = Math.sin(t * 0.7) * 0.08 + (hash(Math.floor(t * 0.5), 7) - 0.5) * 0.1;
  ell(x, y + 6 * s, L * 0.3, 8 * s); fill(g(0, 0.35));
  ctx.strokeStyle = g(look.tail); ctx.lineWidth = 0.06 * L; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 0.1 * L, y); ctx.quadraticCurveTo(x + 0.35 * L, y, x + 0.38 * L, y - 0.12 * L); ctx.stroke();
  ell(x, y - 0.12 * L, 0.15 * L, 0.14 * L); fill(g(look.body));
  ell(x, y - 0.3 * L * (1 + br), 0.105 * L, 0.2 * L); fill(g(look.body));
  ell(x, y - 0.27 * L, 0.07 * L, 0.14 * L); fill(g(Math.min(255, look.body + 25), 0.6));
  ctx.save(); ctx.translate(x, y - 0.5 * L); ctx.rotate(tilt);
  for (const sd of [-1, 1]) { ell(sd * 0.075 * L, -0.06 * L, 0.04 * L, 0.035 * L); fill(g(look.ear)); }
  ell(0, 0, 0.1 * L, 0.09 * L); fill(g(look.face));
  ell(0, -0.005 * L, 0.095 * L, 0.035 * L); fill(g(look.mask, 0.85));
  ell(0, 0.045 * L, 0.045 * L, 0.035 * L); fill(g(look.muzzle));
  ell(0, 0.055 * L, 0.014 * L, 0.01 * L); fill(g(120));
  for (const sd of [-1, 1]) eyeShine(sd * 0.038 * L, -0.008 * L, 2.4 * s, 1);
  ctx.restore();
}

function drawCarried(f, x, y, s, t) { // limp scruffed ferret
  const look = FERRETS[f];
  const L = 112 * look.size * s;
  const sw = Math.sin(t * 5) * 0.08;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  ctx.strokeStyle = g(look.tail); ctx.lineWidth = 0.05 * L; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0.55 * L); ctx.quadraticCurveTo(0.05 * L, 0.75 * L, -0.02 * L, 0.85 * L); ctx.stroke();
  ell(0, 0.3 * L, 0.1 * L, 0.3 * L); fill(g(look.body));
  for (const sd of [-1, 1]) { ctx.strokeStyle = g(look.body * 0.7); ctx.lineWidth = 0.035 * L; ctx.beginPath(); ctx.moveTo(sd * 0.07 * L, 0.15 * L); ctx.lineTo(sd * 0.1 * L, 0.3 * L); ctx.stroke(); }
  ell(0, 0, 0.09 * L, 0.085 * L); fill(g(look.face));
  ell(0, -0.005 * L, 0.085 * L, 0.03 * L); fill(g(look.mask, 0.85));
  for (const sd of [-1, 1]) eyeShine(sd * 0.033 * L, -0.008 * L, 2 * s);
  ctx.restore();
}

// ------------------------------------------------------------- humans
function drawMan(m, t, holdFerret) {
  if (m.pose === 'gone') return;
  const s = persp(m.y);
  const Hm = 360 * s;
  const x = m.x, y = m.y;
  const skin = 150, cloth = 78, pants = 55;
  const bob = m.moving ? Math.abs(Math.sin(t * 9)) * 6 * s : 0;
  ell(x, y + 4 * s, 55 * s, 12 * s); fill(g(0, 0.35));
  if (m.pose === 'stand' || m.pose === 'walk') {
    const sw = m.moving ? Math.sin(t * 9) * 16 * s : 0;
    ctx.strokeStyle = g(pants); ctx.lineCap = 'round'; ctx.lineWidth = 26 * s;
    ctx.beginPath(); ctx.moveTo(x - 12 * s, y - Hm * 0.5); ctx.lineTo(x - 12 * s + sw, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 12 * s, y - Hm * 0.5); ctx.lineTo(x + 12 * s - sw, y); ctx.stroke();
    const ty = y - Hm * 0.5 - bob;
    rrect(x - 32 * s, ty - Hm * 0.36, 64 * s, Hm * 0.4, 18 * s); fill(g(cloth));
    ctx.strokeStyle = g(cloth); ctx.lineWidth = 18 * s;
    if (holdFerret) {
      ctx.beginPath(); ctx.moveTo(x - 28 * s, ty - Hm * 0.3); ctx.lineTo(x - 8 * s, ty - Hm * 0.12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 28 * s, ty - Hm * 0.3); ctx.lineTo(x + 8 * s, ty - Hm * 0.14); ctx.stroke();
      drawCarried(holdFerret, x, ty - Hm * 0.16, s * 0.9, t);
    } else {
      ctx.beginPath(); ctx.moveTo(x - 30 * s, ty - Hm * 0.3); ctx.lineTo(x - 36 * s - sw * 0.4, ty + Hm * 0.02); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 30 * s, ty - Hm * 0.3); ctx.lineTo(x + 36 * s + sw * 0.4, ty + Hm * 0.02); ctx.stroke();
    }
    ell(x, ty - Hm * 0.43, 25 * s, 29 * s); fill(g(skin));
    ell(x, ty - Hm * 0.47, 26 * s, 17 * s); fill(g(45));
    for (const sd of [-1, 1]) { ell(x + sd * 9 * s, ty - Hm * 0.42, 3 * s, 2 * s); fill(g(40)); }
  } else if (m.pose === 'crouch') {
    const ty = y - Hm * 0.32;
    ctx.strokeStyle = g(pants); ctx.lineCap = 'round'; ctx.lineWidth = 26 * s;
    ctx.beginPath(); ctx.moveTo(x - 10 * s, ty + 20 * s); ctx.lineTo(x - 34 * s, y - 40 * s); ctx.lineTo(x - 26 * s, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 10 * s, ty + 20 * s); ctx.lineTo(x + 34 * s, y - 40 * s); ctx.lineTo(x + 26 * s, y); ctx.stroke();
    rrect(x - 32 * s, ty - Hm * 0.3, 64 * s, Hm * 0.34, 18 * s); fill(g(cloth));
    ctx.strokeStyle = g(cloth); ctx.lineWidth = 18 * s;
    ctx.beginPath(); ctx.moveTo(x - 26 * s, ty - Hm * 0.22); ctx.lineTo(x - 14 * s, y - 14 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 26 * s, ty - Hm * 0.22); ctx.lineTo(x + 14 * s, y - 14 * s); ctx.stroke();
    if (holdFerret) drawCarried(holdFerret, x, y - 60 * s, s * 0.9, t);
    ell(x, ty - Hm * 0.37, 25 * s, 29 * s); fill(g(skin));
    ell(x, ty - Hm * 0.41, 26 * s, 17 * s); fill(g(45));
  } else if (m.pose === 'sit') { // on floor, head in hands, rocking
    const rock = Math.sin(t * 1.3) * 4 * s;
    ctx.strokeStyle = g(pants); ctx.lineCap = 'round'; ctx.lineWidth = 28 * s;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * 14 * s, y - 20 * s); ctx.lineTo(x + sd * 30 * s + 40 * s, y - 80 * s); ctx.lineTo(x + sd * 20 * s + 80 * s, y); ctx.stroke(); }
    ctx.save(); ctx.translate(rock, 0);
    rrect(x - 34 * s, y - 175 * s, 68 * s, 150 * s, 20 * s); fill(g(cloth));
    ctx.strokeStyle = g(cloth); ctx.lineWidth = 18 * s;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * 30 * s, y - 160 * s); ctx.lineTo(x + sd * 10 * s + 52 * s, y - 92 * s); ctx.lineTo(x + sd * 18 * s + 22 * s, y - 175 * s); ctx.stroke(); }
    ell(x + 22 * s, y - 182 * s, 27 * s, 29 * s); fill(g(skin));
    ell(x + 18 * s, y - 196 * s, 27 * s, 18 * s); fill(g(45));
    ctx.restore();
  } else if (m.pose === 'sit_bed') { // slumped on bed edge, dead stare
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.1); ctx.translate(-x, -y + 30 * s);
    ctx.strokeStyle = g(pants); ctx.lineCap = 'round'; ctx.lineWidth = 28 * s;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * 16 * s, y - 70 * s); ctx.lineTo(x + sd * 22 * s, y - 20 * s); ctx.lineTo(x + sd * 24 * s, y + 70 * s); ctx.stroke(); }
    const br = Math.sin(t * 0.9) * 2 * s;
    rrect(x - 36 * s, y - 220 * s + br, 72 * s, 160 * s, 22 * s); fill(g(cloth));
    ctx.strokeStyle = g(cloth); ctx.lineWidth = 18 * s;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * 32 * s, y - 200 * s); ctx.lineTo(x + sd * 30 * s, y - 120 * s); ctx.lineTo(x + sd * 8 * s, y - 70 * s); ctx.stroke(); }
    const hy = y - 248 * s + br + 10 * s;
    ell(x, hy, 26 * s, 30 * s); fill(g(skin));
    ell(x, hy - 16 * s, 27 * s, 17 * s); fill(g(45));
    // hollow eyes
    for (const sd of [-1, 1]) {
      ell(x + sd * 10 * s, hy + 3 * s, 6 * s, 5 * s); fill(g(70));
      ell(x + sd * 10 * s, hy + 2 * s, 2 * s, 2 * s); fill(g(230));
    }
    ctx.strokeStyle = g(80); ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x - 8 * s, hy + 17 * s); ctx.lineTo(x + 8 * s, hy + 17 * s); ctx.stroke();
    ctx.restore();
  }
}

function sobAmount(t, mode) {
  let base = mode === 'cry' ? 0.25 : mode === 'cry_hard' ? 0.55 : 0;
  const ev = eventEnv('sob', t, 0.1, 0.4);
  return clamp(base + ev * 1.2, 0, 1.5);
}

function drawWoman(mode, t, sunrise) {
  if (mode === 'sit') {
    const br = Math.sin(t * 1.1) * 1.5;
    rrect(250, 270 + br, 95, 150, 30); fill(g(120));
    ell(297, 262 + br, 30, 34); fill(g(158));
    ell(297, 248 + br, 34, 26); fill(g(40));
    ctx.beginPath(); ctx.moveTo(268, 245 + br); ctx.quadraticCurveTo(255, 290, 262, 320); ctx.lineTo(272, 320); ctx.quadraticCurveTo(268, 285, 282, 252); fill(g(40));
    // swollen cheek + ice pack
    ell(316, 272 + br, 13, 14); fill(g(170));
    ctx.strokeStyle = g(140); ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(330, 340); ctx.lineTo(338, 298 + br); ctx.stroke();
    rrect(320, 260 + br, 30, 26, 8); fill(g(235));
    // eyes: open, empty, dark circles
    for (const dx of [-11, 9]) { ell(296 + dx, 262 + br, 7, 5); fill(g(80)); ell(296 + dx, 261 + br, 2.5, 2.5); fill(g(235)); }
    ctx.strokeStyle = g(90); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(289, 281 + br); ctx.lineTo(303, 282 + br); ctx.stroke();
    // blanket over legs
    ctx.beginPath(); ctx.moveTo(185, 420); ctx.bezierCurveTo(260, 380, 420, 390, 520, 420); ctx.lineTo(560, 600); ctx.lineTo(110, 600); ctx.closePath(); fill(g(128));
    ctx.strokeStyle = g(105); ctx.lineWidth = 3;
    for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo(200 + k * 90, 430 + k * 8); ctx.quadraticCurveTo(250 + k * 90, 500, 230 + k * 100, 590); ctx.stroke(); }
    return;
  }
  const sob = sobAmount(t, mode);
  const sh = sob * (Math.sin(t * 23) * 0.6 + Math.sin(t * 37) * 0.4) * 2.2;
  const heave = sob * Math.max(0, Math.sin(t * 5.5)) * 3;
  // head on pillow
  const hx = 292, hy = 342 + sh * 0.4 - heave * 0.5;
  ell(hx - 8, hy - 6, 36, 28); fill(g(40)); // hair
  ell(hx, hy, 30, 29); fill(g(165));
  ell(hx + 16, hy + 6, 11, 11); fill(g(168)); // swollen cheek
  ctx.strokeStyle = g(70); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const dx of [-11, 6]) { ctx.beginPath(); ctx.moveTo(hx + dx - 5, hy - 2); ctx.quadraticCurveTo(hx + dx, hy + 2, hx + dx + 5, hy - 2); ctx.stroke(); }
  if (sob > 0.2) { // tears glint
    ctx.strokeStyle = g(255, clamp(sob)); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(hx - 9, hy + 1); ctx.lineTo(hx - 11, hy + 13 + (t * 9 % 6)); ctx.stroke();
  }
  ctx.strokeStyle = g(90); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(hx - 7, hy + 14); ctx.quadraticCurveTo(hx - 2, hy + 10 - sob * 3, hx + 4, hy + 14); ctx.stroke();
  // blanket mound
  ctx.save(); ctx.translate(sh * 0.6, -heave);
  ctx.beginPath(); ctx.moveTo(195, 372);
  ctx.bezierCurveTo(240, 350, 330, 352, 380, 365);
  ctx.bezierCurveTo(470, 372, 500, 392, 520, 420);
  ctx.lineTo(560, 600); ctx.lineTo(110, 600); ctx.closePath(); fill(g(128));
  ell(310, 430, 95, 48); fill(g(140, 0.7)); // shoulder/hip bump
  ell(330, 520, 110, 45); fill(g(136, 0.6));
  ctx.strokeStyle = g(105); ctx.lineWidth = 3;
  for (const k of [0, 1, 2, 3]) { ctx.beginPath(); ctx.moveTo(200 + k * 80, 385 + k * 4); ctx.quadraticCurveTo(250 + k * 85, 480, 220 + k * 95, 595); ctx.stroke(); }
  ctx.restore();
  // arm & ice pack
  ctx.strokeStyle = g(148); ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(350, 392 - heave); ctx.quadraticCurveTo(342, 370, hx + 25, hy + 12); ctx.stroke();
  ctx.save(); ctx.translate(hx + 22, hy + 2); ctx.rotate(-0.3 + sh * 0.02);
  rrect(-19, -16, 38, 32, 9); fill(g(240));
  ctx.strokeStyle = g(200); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(10, -4); ctx.moveTo(-10, 4); ctx.lineTo(10, 4); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------- room
const OBJ = {
  lamp: { from: [532, 268], to: [575, 418], draw: (x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); rrect(-4, -30, 8, 30, 2); fill(g(150)); poly([[-18, -30], [18, -30], [12, -55], [-12, -55]]); fill(g(205)); rrect(-12, -3, 24, 6, 2); fill(g(120)); ctx.restore(); } },
  cup: { from: [578, 296], to: [640, 430], draw: (x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); rrect(-8, -18, 16, 18, 3); fill(g(215)); ctx.strokeStyle = g(215); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(10, -10, 5, -1.4, 1.4); ctx.stroke(); ctx.restore(); } },
  books: { from: [640, 196], to: [690, 395], draw: (x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); rrect(-22, -10, 44, 10, 1); fill(g(140)); rrect(-18, -20, 38, 10, 1); fill(g(95)); rrect(-20, -29, 40, 9, 1); fill(g(175)); ctx.restore(); } },
  bottle: { from: [712, 196], to: [770, 405], draw: (x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); rrect(-7, -30, 14, 30, 4); fill(g(180, 0.9)); rrect(-3, -40, 6, 12, 2); fill(g(160)); ctx.restore(); } },
  frame: { from: [770, 196], to: [820, 412], draw: (x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); rrect(-16, -38, 32, 38, 2); fill(g(110)); rrect(-11, -33, 22, 28, 1); fill(g(185)); ctx.restore(); } },
};
function objState(id, t) {
  const e = TL.events.find(e => e.kind === 'fall' && e.obj === id);
  const o = OBJ[id];
  if (!e || t < e.t) return { x: o.from[0], y: o.from[1], r: 0 };
  const u = clamp((t - e.t) / 0.38);
  const ux = smooth(u);
  const bounce = t > e.t + 0.38 ? Math.max(0, Math.sin((t - e.t - 0.38) * 25) * 6 * Math.exp(-(t - e.t - 0.38) * 8)) : 0;
  return { x: lerp(o.from[0], o.to[0], ux), y: lerp(o.from[1], o.to[1], u * u) - bounce, r: ux * (id === 'cup' ? 1.6 : 1.45) };
}

function drawRoom(sc, t) {
  const sun = sc.sunrise ? clamp((t - sc.sunrise[0]) / (sc.sunrise[1] - sc.sunrise[0])) : 0;
  // walls
  ctx.fillStyle = g(30); ctx.fillRect(0, 0, W, H);
  poly([[160, 30], [1120, 30], [1120, 330], [160, 330]]); fill(g(74));
  poly([[0, -120], [160, 30], [160, 330], [0, 560]]); fill(g(58));
  poly([[1120, 30], [1280, -120], [1280, 560], [1120, 330]]); fill(g(62));
  poly([[160, 330], [1120, 330], [1500, 720], [-220, 720]]); fill(g(56));
  // floor boards
  ctx.strokeStyle = g(48); ctx.lineWidth = 2;
  for (let i = 0; i <= 14; i++) { const u = i / 14; ctx.beginPath(); ctx.moveTo(lerp(160, 1120, u), 330); ctx.lineTo(lerp(-220, 1500, u), 720); ctx.stroke(); }
  // skirting
  ctx.strokeStyle = g(95); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(160, 326); ctx.lineTo(1120, 326); ctx.stroke();
  // rug
  ell(800, 565, 330, 95); fill(g(66));
  ell(800, 565, 300, 80); fill(g(70));
  // window
  rrect(250, 70, 180, 170, 4); fill(g(95));
  const sky = lerp(28, 245, sun);
  rrect(262, 82, 156, 146, 2); fill(g(sky));
  if (sun > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(340, 160, 10, 340, 200, 600);
    gr.addColorStop(0, g(255, 0.45 * sun)); gr.addColorStop(1, g(255, 0));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  ctx.strokeStyle = g(95); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(340, 82); ctx.lineTo(340, 228); ctx.moveTo(262, 155); ctx.lineTo(418, 155); ctx.stroke();
  // curtains
  for (const [x0, x1] of [[225, 275], [405, 455]]) { ctx.beginPath(); ctx.moveTo(x0, 55); ctx.lineTo(x1, 55); ctx.quadraticCurveTo(x1 - 8, 160, x1 + 6, 275); ctx.lineTo(x0 - 4, 275); ctx.quadraticCurveTo(x0 + 10, 160, x0, 55); fill(g(88)); }
  // shelf
  rrect(610, 196, 220, 9, 2); fill(g(105));
  // door
  const open = keyInterp(sc.door, t);
  rrect(892, 104, 126, 230, 3); fill(g(98));
  poly([[900, 110], [1010, 110], [1010, 330], [900, 330]]); fill(g(open > 0.02 ? 10 : 80));
  if (open > 0.02) {
    const a = open * 1.25;
    const fx = 1010 - 110 * Math.cos(a) + 40 * Math.sin(a);
    poly([[1010, 110], [1010, 330], [fx, 330 + 55 * Math.sin(a)], [fx, 110 - 28 * Math.sin(a)]]); fill(g(84));
    ell(fx + 10 * Math.sin(a) - 8, 225 + 12 * Math.sin(a), 4, 4); fill(g(160));
  } else {
    ell(912, 225, 4, 4); fill(g(160));
    rrect(915, 130, 80, 70, 2); ctx.strokeStyle = g(72); ctx.lineWidth = 3; ctx.stroke();
    rrect(915, 225, 80, 85, 2); ctx.stroke();
  }
  // nightstand
  poly([[500, 300], [600, 300], [610, 312], [494, 312]]); fill(g(118));
  rrect(494, 312, 116, 78, 3); fill(g(92));
  ctx.strokeStyle = g(70); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(498, 350); ctx.lineTo(606, 350); ctx.stroke();
  ell(552, 332, 8, 3); fill(g(150)); ell(552, 370, 8, 3); fill(g(150));
  // bed
  rrect(186, 205, 310, 132, 10); fill(g(62));
  rrect(196, 215, 290, 30, 6); fill(g(70));
  poly([[195, 330], [485, 330], [560, 608], [110, 608]]); fill(g(150));
  poly([[110, 608], [560, 608], [560, 652], [110, 652]]); fill(g(95));
  ell(400, 348, 62, 20); fill(g(185));
  ell(290, 346, 66, 22); fill(g(190));
  drawWoman(sc.woman || 'cry', t, sun);
  // armchair
  drawChair();
  // objects (nightstand + shelf + floor)
  for (const id of Object.keys(OBJ)) { const s = objState(id, t); OBJ[id].draw(s.x, s.y, s.r); }
  // bag
  drawBag(sc, t);
  // dynamic: ferret & man sorted by depth
  const actors = [];
  const f = sc.ferret;
  let manTrack = sc.man ? TL.man_tracks[sc.man] : null;
  let ms = manTrack ? manState(manTrack, t) : null;
  let hold = null;
  if (ms && f) {
    if (ms.carry === 1) hold = f.id; else if (ms.carry === 2) hold = f.id2 || f.id;
  }
  if (ms) actors.push({ y: ms.y, draw: () => drawMan(ms, t, hold) });
  if (f) {
    let carriedOut = false, visible = true;
    if (manTrack) carriedOut = manTrack.some(k => k[4] === 1 && k[0] <= t);
    if (f.appear != null && t < f.appear) visible = false;
    if (visible && !carriedOut) {
      if (f.track) {
        const tr = TL.ferret_tracks[f.track];
        const p = trackPos(tr, t);
        actors.push({ y: p.y, draw: () => drawFerretTrail(f.id, tr, t, persp(p.y)) });
      } else {
        actors.push({ y: f.y, draw: () => drawFerretPose(f.id, f.pose, f.x, f.y, persp(f.y + (f.elev ? 90 : 0)), t, f.elev || 0) });
      }
    }
  }
  actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
}

function drawChair() {
  const cx = 960;
  rrect(870, 318, 180, 128, 26); fill(g(112));                 // back
  rrect(884, 330, 152, 100, 20); fill(g(120));
  ctx.strokeStyle = g(100); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(960, 335); ctx.lineTo(960, 425); ctx.stroke();
  rrect(890, 412, 140, 40, 12); fill(g(132));                  // seat cushion
  rrect(884, 448, 152, 66, 8); fill(g(98));                    // base front
  rrect(850, 380, 44, 138, 16); fill(g(106));                  // arms
  rrect(1026, 380, 44, 138, 16); fill(g(106));
  rrect(850, 380, 44, 22, 11); fill(g(122)); rrect(1026, 380, 44, 22, 11); fill(g(122));
  for (const lx of [862, 1052]) { rrect(lx - 5, 515, 10, 16, 2); fill(g(60)); }
  ell(cx, 532, 110, 10); fill(g(0, 0.25));
}

function drawBag(sc, t) {
  let sh = eventEnv('rustle', t, 0.05, 0.2);
  const f = sc.ferret;
  if (f && f.track) { const p = trackPos(TL.ferret_tracks[f.track], t); if (p.m === 1) sh = Math.max(sh, 1); }
  const jx = sh * (hash(Math.floor(t * 30), 3) - 0.5) * 10, jy = sh * (hash(Math.floor(t * 30), 4) - 0.5) * 6;
  const sq = 1 + sh * Math.sin(t * 40) * 0.05;
  const x = 735 + jx, y = 600 + jy;
  ell(735, 606, 62, 12); fill(g(0, 0.35));
  ctx.save(); ctx.translate(x, y); ctx.scale(1 / sq, sq);
  ctx.beginPath();
  ctx.moveTo(-55, 0); ctx.lineTo(-48, -62); ctx.lineTo(-30, -70); ctx.lineTo(-10, -60 - sh * 6 * Math.sin(t * 31)); ctx.lineTo(12, -72); ctx.lineTo(34, -64); ctx.lineTo(50, -66); ctx.lineTo(56, 0); ctx.closePath();
  fill(g(170));
  ctx.strokeStyle = g(130); ctx.lineWidth = 2;
  const r = mulberry(Math.floor(t * 18) * 7 + 3);
  for (let i = 0; i < 9; i++) { const a = r() * 90 - 45, b = -r() * 60; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + (r() - 0.5) * 28, b + r() * 22); ctx.stroke(); }
  ctx.fillStyle = g(205); ctx.fillRect(-28, -42, 40, 14);
  ctx.restore();
  // tail flick out of the bag
  if (sh > 0.5 && f && Math.sin(t * 3.1) > 0.2) {
    const look = FERRETS[f.id];
    ctx.strokeStyle = g(look.tail); ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 40, y - 52); ctx.quadraticCurveTo(x + 70, y - 70 + Math.sin(t * 14) * 12, x + 82, y - 48 + Math.sin(t * 11) * 14); ctx.stroke();
  }
}

// ------------------------------------------------------------- face close-ups
const furCache = {};
function furFor(id) {
  if (furCache[id]) return furCache[id];
  const r = mulberry(id.charCodeAt(2) * 991);
  const strokes = [];
  for (let i = 0; i < 1400; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    strokes.push([Math.cos(a) * d, Math.sin(a) * d * 0.85, a + (r() - 0.5) * 0.6, 0.02 + r() * 0.03, r()]);
  }
  return (furCache[id] = strokes);
}
function drawFace(sc, t) {
  const id = sc.ferret, look = FERRETS[id];
  const lt = t - sc.t0, D = sc.t1 - sc.t0;
  const active = sc.mood === 'active';
  ctx.fillStyle = g(22); ctx.fillRect(0, 0, W, H);
  // blurry background shapes
  ell(240, 300, 260, 200); fill(g(40)); ell(1100, 520, 300, 240); fill(g(34));
  let zoom = active ? 1.15 + lt * 0.25 : 1 + lt / D * 0.12;
  let sx = 0, sy = 0;
  if (active) { sx = (hash(Math.floor(t * 30), 1) - 0.5) * 22 * Math.exp(-lt * 1.5); sy = (hash(Math.floor(t * 30), 2) - 0.5) * 16 * Math.exp(-lt * 1.5); }
  const S = 330 * look.size * zoom;
  const tilt = active ? Math.sin(lt * 9) * 0.04 : Math.sin(t * 0.8) * 0.08 + (lt > D * 0.55 ? 0.12 * smooth(clamp((lt - D * 0.55) * 2)) : 0);
  ctx.save(); ctx.translate(640 + sx, 380 + sy); ctx.rotate(tilt);
  // neck/body
  ell(0, S * 1.15, S * 0.62, S * 0.75); fill(g(look.body));
  ell(0, S * 0.8, S * 0.3, S * 0.3); fill(g(Math.min(255, look.body + 20), 0.5));
  // ears (small, round, set to the sides)
  for (const sd of [-1, 1]) {
    ell(sd * S * 0.5, -S * 0.46, S * 0.17, S * 0.16, sd * 0.5); fill(g(look.ear));
    ell(sd * S * 0.5, -S * 0.45, S * 0.1, S * 0.095, sd * 0.5); fill(g(Math.min(255, look.muzzle - 30)));
  }
  // head: wide cheeks, tapering to a narrow snout
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(0, -S * 0.66);
    ctx.bezierCurveTo(S * 0.42, -S * 0.66, S * 0.66, -S * 0.36, S * 0.64, -S * 0.04);
    ctx.bezierCurveTo(S * 0.62, S * 0.26, S * 0.32, S * 0.44, S * 0.2, S * 0.58);
    ctx.bezierCurveTo(S * 0.12, S * 0.68, -S * 0.12, S * 0.68, -S * 0.2, S * 0.58);
    ctx.bezierCurveTo(-S * 0.32, S * 0.44, -S * 0.62, S * 0.26, -S * 0.64, -S * 0.04);
    ctx.bezierCurveTo(-S * 0.66, -S * 0.36, -S * 0.42, -S * 0.66, 0, -S * 0.66);
  };
  head(); fill(g(look.face));
  ctx.save(); head(); ctx.clip();
  // mask: dark band through the eyes, running down the sides of the snout
  for (const sd of [-1, 1]) {
    ell(sd * S * 0.3, -S * 0.08, S * 0.27, S * 0.17, sd * -0.35); fill(g(look.mask, 0.9));
    ell(sd * S * 0.36, S * 0.14, S * 0.16, S * 0.2, sd * -0.5); fill(g(look.mask, 0.6));
  }
  // light blaze between the eyes
  ell(0, -S * 0.16, S * 0.09, S * 0.26); fill(g(look.face, 0.9));
  // fur strokes
  for (const [fx, fy, a, len, v] of furFor(id)) {
    const x = fx * S * 0.7, y = fy * S * 0.75 - S * 0.05;
    ctx.strokeStyle = g(v > 0.5 ? 255 : 0, 0.06 + v * 0.05); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len * S, y + Math.sin(a) * len * S); ctx.stroke();
  }
  // muzzle & chin
  ell(0, S * 0.36, S * 0.22, S * 0.24); fill(g(look.muzzle));
  ell(-S * 0.09, S * 0.4, S * 0.12, S * 0.12); fill(g(Math.min(255, look.muzzle + 10), 0.7));
  ell(S * 0.09, S * 0.4, S * 0.12, S * 0.12); fill(g(Math.min(255, look.muzzle + 10), 0.7));
  ctx.restore();
  // nose at the tip
  const sniff = 1 + (active ? Math.sin(lt * 40) * 0.07 : Math.max(0, Math.sin(t * 7)) * 0.05);
  ctx.beginPath(); ctx.moveTo(-S * 0.085 * sniff, S * 0.47); ctx.quadraticCurveTo(0, S * 0.42, S * 0.085 * sniff, S * 0.47);
  ctx.quadraticCurveTo(S * 0.05, S * 0.56, 0, S * 0.57); ctx.quadraticCurveTo(-S * 0.05, S * 0.56, -S * 0.085 * sniff, S * 0.47); fill(g(150));
  for (const sd of [-1, 1]) { ell(sd * S * 0.035, S * 0.5, S * 0.018, S * 0.013); fill(g(75)); }
  ctx.strokeStyle = g(130); ctx.lineWidth = S * 0.01; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, S * 0.57); ctx.lineTo(0, S * 0.61); ctx.moveTo(-S * 0.05, S * 0.625); ctx.quadraticCurveTo(-S * 0.025, S * 0.645, 0, S * 0.61); ctx.quadraticCurveTo(S * 0.025, S * 0.645, S * 0.05, S * 0.625); ctx.stroke();
  // whiskers
  ctx.strokeStyle = g(235, 0.55); ctx.lineWidth = 1.5;
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) {
    const wy = S * (0.44 + i * 0.03), tw = Math.sin(t * 6 + i) * 4;
    ctx.beginPath(); ctx.moveTo(sd * S * 0.14, wy); ctx.quadraticCurveTo(sd * S * 0.5, wy - S * 0.04 + tw, sd * S * (0.95 + i * 0.04), wy + S * (i - 2) * 0.04 + tw); ctx.stroke();
  }
  // eyes: small, dark, with night-vision eyeshine
  const blinkT = [0.35, 0.78].map(f => sc.t0 + D * f);
  let lid = 0;
  if (!active) for (const bt of blinkT) { const d = Math.abs(t - bt); if (d < 0.12) lid = Math.max(lid, 1 - d / 0.12); }
  for (const sd of [-1, 1]) {
    const ex = sd * S * 0.27, ey = -S * 0.1, er = S * 0.072;
    ell(ex, ey, er * 1.05, er * (1 - lid) * 0.95, sd * -0.15); fill(g(8));
    if (lid < 0.8) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const k = active ? 1 + Math.sin(lt * 30) * 0.2 : 0.7;
      const gr = ctx.createRadialGradient(ex, ey, 0, ex, ey, er * 2.4);
      gr.addColorStop(0, g(255, 0.95 * k)); gr.addColorStop(0.3, g(255, 0.45 * k)); gr.addColorStop(1, g(255, 0));
      ctx.fillStyle = gr; ctx.fillRect(ex - er * 3, ey - er * 3, er * 6, er * 6);
      ctx.restore();
      ell(ex, ey, er * 0.42, er * 0.42 * (1 - lid)); fill(g(255));
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------- hallway
function drawHall(sc, t) {
  const lt = t - sc.t0;
  ctx.fillStyle = g(18); ctx.fillRect(0, 0, W, H);
  poly([[0, 0], [470, 170], [470, 560], [0, 720]]); fill(g(52));
  poly([[1280, 0], [810, 170], [810, 560], [1280, 720]]); fill(g(48));
  poly([[0, 720], [470, 560], [810, 560], [1280, 720]]); fill(g(42));
  poly([[0, 0], [470, 170], [810, 170], [1280, 0]]); fill(g(30));
  poly([[470, 170], [810, 170], [810, 560], [470, 560]]); fill(g(60));
  // frames, coat hooks
  poly([[120, 170], [260, 210], [260, 340], [120, 330]]); fill(g(80)); poly([[135, 190], [245, 222], [245, 325], [135, 318]]); fill(g(62));
  poly([[1040, 250], [1120, 225], [1120, 470], [1040, 470]]); fill(g(70));
  // activity
  const act = Math.max(eventEnv('scratch', t, 0.05, 0.3), eventEnv('crash', t, 0.02, 0.5) , eventEnv('thud', t, 0.02, 0.3), eventEnv('dook', t, 0.05, 0.5), sc.rattle ? 0.6 : 0);
  const rx = act * (hash(Math.floor(t * 40), 9) - 0.5) * 9;
  // light strip & shadows under door
  const lx0 = 560, lx1 = 720;
  ctx.fillStyle = g(30); ctx.fillRect(lx0 - 8, 200, lx1 - lx0 + 16, 320);
  ctx.save(); ctx.translate(rx, 0);
  rrect(lx0, 206, lx1 - lx0, 308, 2); fill(g(92));
  rrect(lx0 + 16, 226, lx1 - lx0 - 32, 110, 2); ctx.strokeStyle = g(75); ctx.lineWidth = 4; ctx.stroke();
  rrect(lx0 + 16, 356, lx1 - lx0 - 32, 140, 2); ctx.stroke();
  ell(lx1 - 18, 370, 6, 6); fill(g(170));
  ctx.restore();
  const strip = 150 + act * 60 + Math.sin(t * 50) * 6 * act;
  ctx.fillStyle = g(strip); ctx.fillRect(lx0, 514, lx1 - lx0, 7);
  // shadows moving in the strip (paws)
  for (let i = 0; i < 3; i++) {
    const ph = (t * (0.9 + i * 0.37) + i * 0.4) % 1;
    if (act > 0.2) { ctx.fillStyle = g(15, 0.9); ctx.fillRect(lx0 + ph * (lx1 - lx0 - 30), 514, 22, 7); }
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createLinearGradient(0, 521, 0, 600);
  gr.addColorStop(0, g(255, 0.25 + act * 0.2)); gr.addColorStop(1, g(255, 0));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(lx0, 521); ctx.lineTo(lx1, 521); ctx.lineTo(lx1 + 60, 600); ctx.lineTo(lx0 - 60, 600); ctx.fill();
  ctx.restore();
  // nose under the door
  if (sc.nose && t > sc.nose[0] && t < sc.nose[1]) {
    const u = clamp((t - sc.nose[0]) / 0.6) * clamp((sc.nose[1] - t) / 0.4);
    const sn = Math.sin(t * 22) * 1.5;
    const nx = 655, ny = 521 + u * 12;
    ctx.fillStyle = g(215); ell(nx, ny - 3, 20, 9 * u); ctx.fill();
    ell(nx, ny + 3 + sn * 0.3, 7, 5 * u); fill(g(140));
    ctx.strokeStyle = g(235, 0.7); ctx.lineWidth = 1.2;
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(nx + sd * 8, ny + i * 2); ctx.lineTo(nx + sd * (40 + i * 6), ny + (i - 1) * 6 + sn); ctx.stroke(); }
  }
}

// ------------------------------------------------------------- living room (dawn split)
function drawLiving(t, sun) {
  ctx.fillStyle = g(66); ctx.fillRect(0, 0, W, H);
  poly([[0, 420], [1280, 420], [1280, 720], [0, 720]]); fill(g(52));
  rrect(900, 90, 220, 220, 4); fill(g(lerp(30, 240, sun)));
  rrect(260, 260, 760, 190, 50); fill(g(100));            // sofa back
  rrect(220, 400, 840, 160, 40); fill(g(112));
  rrect(180, 330, 110, 230, 40); fill(g(96)); rrect(990, 330, 110, 230, 40); fill(g(96));
  rrect(300, 405, 330, 70, 25); fill(g(124)); rrect(650, 405, 330, 70, 25); fill(g(124));
  // blanket heap on cushion with two curled ferrets
  ell(640, 440, 260, 50); fill(g(140));
  drawFerretPose('s02', 'curl', 560, 470, 2.0, t + 1.3);
  drawFerretPose('s03', 'curl', 760, 468, 2.0, t);
}

// ------------------------------------------------------------- floor plan
function drawPlan(sc, t) {
  const lt = t - sc.t0;
  ctx.fillStyle = '#04101e'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(80,160,255,0.08)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const ox = 60, oy = 120;
  ctx.strokeStyle = '#7fc4ff'; ctx.lineWidth = 4;
  const R = {
    bed: [ox, oy, 330, 420], hall: [ox + 330, oy + 150, 170, 120], bath: [ox + 330, oy, 170, 150],
    liv: [ox + 500, oy, 260, 420], hall2: [ox + 330, oy + 270, 170, 150],
  };
  ctx.strokeRect(...R.bed); ctx.strokeRect(...R.bath); ctx.strokeRect(...R.liv); ctx.strokeRect(ox + 330, oy + 150, 170, 270);
  // doors (gaps)
  ctx.fillStyle = '#04101e';
  const doors = { bed: [ox + 326, oy + 180, 8, 50], bath: [ox + 390, oy + 146, 50, 8], liv: [ox + 496, oy + 180, 8, 50] };
  // door state: closed lines drawn over gaps when closed
  const closedBath = lt > 4.3 && lt < 13.2;
  const closedLiv = lt > 11.2;
  for (const [k, d] of Object.entries(doors)) ctx.fillRect(...d);
  ctx.strokeStyle = '#ff5b4a'; ctx.lineWidth = 4;
  if (closedBath) { ctx.beginPath(); ctx.moveTo(ox + 390, oy + 150); ctx.lineTo(ox + 440, oy + 150); ctx.stroke(); }
  if (closedLiv) { ctx.beginPath(); ctx.moveTo(ox + 500, oy + 180); ctx.lineTo(ox + 500, oy + 230); ctx.stroke(); }
  ctx.fillStyle = '#7fc4ff'; ctx.font = `600 16px ${MONO}`; ctx.textAlign = 'center';
  ctx.fillText('BEDROOM', ox + 165, oy + 400); ctx.fillText('BATHROOM', ox + 415, oy + 30); ctx.fillText('HALLWAY', ox + 415, oy + 400); ctx.fillText('LIVING ROOM', ox + 630, oy + 400);
  // bed with occupant
  ctx.strokeStyle = '#7fc4ff'; ctx.lineWidth = 2; ctx.strokeRect(ox + 30, oy + 30, 150, 210);
  // paths
  const P = (keys) => { // keys [[lt,x,y],...]
    if (lt <= keys[0][0]) return keys[0].slice(1);
    for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (lt <= b[0]) { const u = smooth((lt - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } }
    return keys[keys.length - 1].slice(1);
  };
  const H1 = [ox + 415, oy + 205];
  const op = P([[0, ox + 250, oy + 300], [1.5, ox + 250, oy + 300], [2.5, ox + 360, oy + 205], [3.2, ox + 560, oy + 205], [3.8, ox + 640, oy + 260],
    [4.0, ox + 640, oy + 260], [4.6, H1[0], oy + 205], [5.0, ox + 415, oy + 100], [5.6, ox + 415, oy + 100], [6.2, ox + 415, oy + 200],
    [7.0, ox + 250, oy + 300], [7.4, ox + 250, oy + 300], [8.4, ox + 360, oy + 205], [9.4, ox + 600, oy + 205], [9.8, ox + 640, oy + 300], [10.4, ox + 640, oy + 300],
    [11.0, ox + 470, oy + 205], [12.4, ox + 415, oy + 205], [13.2, ox + 415, oy + 100], [13.6, ox + 415, oy + 100], [14.6, ox + 360, oy + 205], [15.6, ox + 250, oy + 280], [16.4, ox + 250, oy + 280], [17.4, ox + 360, oy + 205]]);
  const s02 = lt < 3.9 ? [ox + 660 + Math.sin(lt * 5) * 30, oy + 270 + Math.cos(lt * 4) * 40] : lt < 5.6 ? [op[0] + 12, op[1] - 12] : lt < 13.4 ? [ox + 415 + Math.sin(lt * 9) * 25, oy + 75 + Math.cos(lt * 7) * 20] : lt < 15.6 ? [op[0] + 12, op[1] - 12] : [ox + 230 + Math.sin(lt * 6) * 40, oy + 320 + Math.cos(lt * 5) * 30];
  const s01 = lt < 7.3 ? [ox + 240 + Math.sin(lt * 6) * 50, oy + 330 + Math.cos(lt * 7) * 30] : lt < 10.3 ? [op[0] + 12, op[1] - 12] : [ox + 620 + Math.sin(lt * 5) * 40, oy + 300 + Math.cos(lt * 6) * 40];
  const s03 = [ox + 700, oy + 80];
  // exclusion zones
  const dist = Math.hypot(s01[0] - s02[0], s01[1] - s02[1]);
  for (const p of [s01, s02]) {
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -lt * 30;
    ctx.strokeStyle = dist < 220 ? 'rgba(255,70,60,0.9)' : 'rgba(255,90,70,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p[0], p[1], 70, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  const dot = (p, col, label, r = 9) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
    ctx.font = `700 13px ${MONO}`; ctx.textAlign = 'left'; ctx.fillText(label, p[0] + 14, p[1] - 10);
  };
  dot([ox + 105, oy + 80], '#9fd0ff', 'OCCUPANT 01', 8);
  dot(s03, '#d8d8d8', 'S03');
  dot(s02, '#ff8a3d', 'S02');
  dot(s01, '#ffe066', 'S01');
  dot(op, '#ffffff', 'OPERATOR', 7);
  // steps panel
  const steps = [[0, 'STEP 1  CONTAIN SUBJECT 02 IN BATHROOM'], [6.2, 'STEP 2  EXTRACT SUBJECT 01'], [10.4, 'STEP 3  SEAL LIVING ROOM'], [13.2, 'STEP 4  RELEASE SUBJECT 02 INTO BEDROOM']];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fc4ff'; ctx.font = `700 18px ${MONO}`; ctx.fillText('TRANSFER PROTOCOL  /  REV. 1', 900, 160);
  ctx.fillRect(900, 172, 330, 2);
  steps.forEach(([st, s], i) => {
    const on = lt >= st, cur = on && (i === steps.length - 1 || lt < steps[i + 1][0]);
    ctx.fillStyle = cur ? '#ffffff' : on ? '#5f9fd8' : '#25466b';
    ctx.font = `${cur ? 700 : 500} 15px ${MONO}`;
    const words = s.split('  ');
    ctx.fillText(words[0], 900, 214 + i * 70);
    ctx.fillText(words[1].length > 26 ? words[1].slice(0, 22) : words[1], 900, 236 + i * 70);
    if (words[1].length > 26) ctx.fillText(words[1].slice(22).trim(), 900, 256 + i * 70);
    if (on && !cur) { ctx.fillStyle = '#52d273'; ctx.fillText('DONE', 1170, 214 + i * 70); }
    if (cur && Math.floor(lt * 3) % 2 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(880, 202 + i * 70, 8, 14); }
  });
  ctx.fillStyle = '#ff6a5a'; ctx.font = `700 14px ${MONO}`;
  ctx.fillText('MIN. SEPARATION BETWEEN S01 AND S02:', 900, 520);
  ctx.fillText('ONE (1) CLOSED DOOR', 900, 542);
  ctx.fillStyle = '#5f9fd8'; ctx.font = `500 13px ${MONO}`;
  ctx.fillText(`ELAPSED ${lt.toFixed(1).padStart(5, '0')}s     MARGIN FOR ERROR: NONE`, 60, 580);
  ctx.fillText('APARTMENT SCHEMATIC  //  NOT TO SCALE', 60, 90);
}

// ------------------------------------------------------------- overlays
function clockStr(sc, t) {
  if (!sc.clock) return null;
  let s = sc.clock[1] + (t - sc.clock[0]) * sc.clock[2];
  let day = 17;
  if (s >= 24 * 3600) { s -= 24 * 3600; day = 18; } else if (s < 12 * 3600) day = 18;
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, se = Math.floor(s) % 60;
  return `12/${day}/2026  ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(se).padStart(2, '0')}`;
}
function camHUD(sc, t, frame, region = [0, 0, W, H], small = false) {
  const [rx, ry, rw, rh] = region;
  const k = small ? 0.75 : 1;
  ctx.save();
  ctx.fillStyle = 'rgba(235,245,255,0.92)';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
  ctx.font = `600 ${22 * k}px ${MONO}`; ctx.textAlign = 'left';
  if (sc.cam) ctx.fillText(sc.cam, rx + 44 * k, ry + 56 * k);
  // REC
  ctx.textAlign = 'right';
  if (Math.floor(t * 1.6) % 2 === 0) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(rx + rw - 120 * k, ry + 49 * k, 9 * k, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(235,245,255,0.92)'; ctx.fillText('REC', rx + rw - 44 * k, ry + 56 * k);
  let cs = clockStr(sc, t);
  if (cs) {
    if (hash(frame, 77) < 0.05) cs = cs.replace(/\d(?=\d:)/, String(Math.floor(hash(frame, 78) * 10)));
    ctx.globalAlpha = hash(frame, 79) < 0.04 ? 0.3 : 1;
    ctx.fillText(cs, rx + rw - 44 * k, ry + rh - 40 * k);
    ctx.globalAlpha = 1;
  }
  if (sc.hud && !small) {
    ctx.font = `500 16px ${MONO}`;
    ctx.fillText(`TRANSFERS: ${sc.hud.transfers}`, rx + rw - 44, ry + 86);
    ctx.fillText(`SLEEP OBTAINED: ${sc.hud.sleep}`, rx + rw - 44, ry + 108);
  }
  // corner brackets
  ctx.strokeStyle = 'rgba(235,245,255,0.7)'; ctx.lineWidth = 2; ctx.shadowBlur = 0;
  const m = 22 * k, L = 40 * k;
  for (const [cx, cy, dx, dy] of [[rx + m, ry + m, 1, 1], [rx + rw - m, ry + m, -1, 1], [rx + m, ry + rh - m, 1, -1], [rx + rw - m, ry + rh - m, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx, cy + dy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * L, cy); ctx.stroke();
  }
  ctx.restore();
}

function drawTexts(t, frame) {
  for (const tx of TL.texts) {
    if (t < tx.t0 || t > tx.t1) continue;
    const lt = t - tx.t0, rem = tx.t1 - t;
    const lines = tx.text.split('\n');
    ctx.save();
    ctx.textBaseline = 'middle';
    if (tx.style === 'alert' || tx.style === 'alert_low') {
      if (lt < 0.25 && hash(frame, 31) < 0.45) { ctx.restore(); continue; }
      if (rem < 0.15) { ctx.restore(); continue; }
      const chars = Math.floor(lt * 55);
      ctx.font = `800 44px ${MONO}`; ctx.textAlign = 'center';
      const yc = tx.style === 'alert_low' ? 600 : sceneAt(t).kind === 'face' ? 615 : 360 - (lines.length - 1) * 28;
      const jx = (hash(frame, 32) - 0.5) * (lt < 0.4 ? 8 : 1.5);
      let used = 0;
      lines.forEach((ln, i) => {
        const shown = ln.slice(0, Math.max(0, chars - used)); used += ln.length;
        const wfull = ctx.measureText(ln).width;
        const y = yc + i * 58;
        ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(640 - wfull / 2 - 22, y - 32, wfull + 44, 64);
        ctx.fillStyle = tx.style === 'alert_low' ? '#ff3b30' : '#ff2d22'; ctx.fillRect(640 - wfull / 2 - 22, y - 32, 8, 64);
        // chromatic split
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,40,40,0.55)'; ctx.fillText(shown.padEnd(ln.length, ' '), 640 + jx - 2, y);
        ctx.fillStyle = 'rgba(40,200,255,0.45)'; ctx.fillText(shown.padEnd(ln.length, ' '), 640 + jx + 2, y);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = tx.style === 'alert_low' ? '#ff6155' : '#f4f7ff'; ctx.fillText(shown.padEnd(ln.length, ' '), 640 + jx, y);
      });
      if (chars < tx.text.length + 4 && Math.floor(lt * 8) % 2 === 0) { /* cursor blink handled by padding */ }
    } else if (tx.style === 'label' || tx.style === 'label_red') {
      const chars = Math.floor(lt * 45);
      ctx.font = `600 20px ${MONO}`; ctx.textAlign = 'left';
      let used = 0;
      const wmax = Math.max(...lines.map(l => ctx.measureText(l).width));
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(tx.x - 14, tx.y - 22, wmax + 28, lines.length * 30 + 14);
      ctx.fillStyle = tx.style === 'label_red' ? '#ff3b30' : '#9fd0ff'; ctx.fillRect(tx.x - 14, tx.y - 22, 4, lines.length * 30 + 14);
      lines.forEach((ln, i) => {
        const shown = ln.slice(0, Math.max(0, chars - used)); used += ln.length;
        ctx.fillStyle = tx.style === 'label_red' ? (Math.floor(lt * 3) % 2 ? '#ff5a4f' : '#ffb0aa') : '#e6f1ff';
        ctx.fillText(shown, tx.x, tx.y + i * 30);
      });
      if (chars < tx.text.length && Math.floor(lt * 8) % 2 === 0) { ctx.fillStyle = '#e6f1ff'; }
    } else if (tx.style === 'card') {
      const a = clamp(lt / 0.8) * clamp(rem / 0.8);
      ctx.globalAlpha = a; ctx.font = `500 30px ${MONO}`; ctx.textAlign = 'center'; ctx.fillStyle = '#d9e2ee';
      lines.forEach((ln, i) => ctx.fillText(ln, 640, 340 + i * 46));
    } else if (tx.style === 'card_big') {
      const a = clamp(rem / 0.8);
      const flash = lt < 0.08 ? 1 : 0;
      ctx.globalAlpha = a; ctx.font = `900 76px ${DISPLAY}`; ctx.textAlign = 'center';
      ctx.fillStyle = flash ? '#ffffff' : '#eef2f8';
      ctx.letterSpacing = '6px';
      ctx.fillText(tx.text, 640 + (lt < 0.2 ? (hash(frame, 5) - 0.5) * 10 : 0), tx.y);
    } else if (tx.style === 'card_small') {
      const a = clamp(lt / 1.2) * clamp(rem / 0.8);
      ctx.globalAlpha = a * 0.85; ctx.font = `500 22px ${MONO}`; ctx.textAlign = 'center'; ctx.fillStyle = '#b8c3d3';
      ctx.letterSpacing = '8px';
      ctx.fillText(tx.text, 640, tx.y);
    }
    ctx.restore();
  }
}

function drawTitle(sc, t, frame) {
  const lt = t - sc.t0, D = sc.t1 - sc.t0;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const a = clamp(lt / 0.15) * clamp((D - lt) / 0.6);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const jit = (lt < 0.6 || hash(frame, 11) < 0.06) ? (hash(frame, 12) - 0.5) * 30 : 0;
  ctx.font = `900 112px ${DISPLAY}`; ctx.letterSpacing = '4px';
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,30,30,0.8)'; ctx.fillText('THE FERRET', 640 + jit - 4, 270);
  ctx.fillStyle = 'rgba(30,180,255,0.7)'; ctx.fillText('THE FERRET', 640 + jit + 4, 270);
  ctx.fillStyle = 'rgba(30,180,255,0.7)'; ctx.fillText('INCIDENT', 640 - jit + 4, 385);
  ctx.fillStyle = 'rgba(255,30,30,0.8)'; ctx.fillText('INCIDENT', 640 - jit - 4, 385);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#f2f4f8'; ctx.fillText('THE FERRET', 640 + jit, 270); ctx.fillText('INCIDENT', 640 - jit, 385);
  ctx.fillStyle = '#ff2d22'; ctx.fillRect(330, 455, 620, 4);
  ctx.font = `600 30px ${MONO}`; ctx.letterSpacing = '10px'; ctx.fillStyle = '#c9d3e0';
  if (lt > 1.4) ctx.fillText('ONE NIGHT, NO ESCAPE.'.slice(0, Math.floor((lt - 1.4) * 22)), 640, 510);
  ctx.restore();
}

// ------------------------------------------------------------- post processing
const TINTS = { blue: [118, 168, 255], green: [120, 255, 150], warm: [255, 206, 170] };
function post(sc, t, frame, opts) {
  const { tint, dark = 0, region } = opts;
  ctx.save();
  if (region) { ctx.beginPath(); ctx.rect(...region); ctx.clip(); }
  const [rx, ry, rw, rh] = region || [0, 0, W, H];
  // tint
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`; ctx.fillRect(rx, ry, rw, rh);
  // IR illuminator falloff
  const gr = ctx.createRadialGradient(rx + rw * 0.55, ry + rh * 0.62, rh * 0.15, rx + rw * 0.5, ry + rh * 0.55, rw * 0.75);
  gr.addColorStop(0, g(255)); gr.addColorStop(1, g(lerp(70, 160, 1 - dark)));
  ctx.fillStyle = gr; ctx.fillRect(rx, ry, rw, rh);
  // bloom-ish lift
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = `rgba(${tint[0] * 0.12 | 0},${tint[1] * 0.12 | 0},${tint[2] * 0.12 | 0},1)`; ctx.fillRect(rx, ry, rw, rh);
  // grain
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.32;
  const gi = grain[Math.floor(hash(frame, 2) * grain.length)];
  ctx.drawImage(gi, Math.floor(hash(frame, 3) * 64), Math.floor(hash(frame, 4) * 64), 640, 360, rx, ry, rw, rh);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.12; ctx.drawImage(scan, 0, 0, W, H, rx, ry, rw, rh); ctx.globalAlpha = 1;
  // rolling bar
  const by = ((t * 90) % (rh + 200)) - 100;
  const bg2 = ctx.createLinearGradient(0, ry + by - 60, 0, ry + by + 60);
  bg2.addColorStop(0, 'rgba(255,255,255,0)'); bg2.addColorStop(0.5, 'rgba(255,255,255,0.04)'); bg2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = bg2; ctx.fillRect(rx, ry + by - 60, rw, 120);
  // flicker
  const fl = hash(frame, 6);
  if (fl < 0.06) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(rx, ry, rw, rh); }
  else if (fl > 0.97) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(rx, ry, rw, rh); }
  // vignette
  const vg = ctx.createRadialGradient(rx + rw / 2, ry + rh / 2, rh * 0.35, rx + rw / 2, ry + rh / 2, rw * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)');
  ctx.fillStyle = vg; ctx.fillRect(rx, ry, rw, rh);
  ctx.restore();
}

function glitch(amount, frame) {
  if (amount <= 0) return;
  bctx.drawImage(cv, 0, 0);
  const n = 3 + Math.floor(amount * 10);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(hash(frame, 100 + i) * H), h = 4 + Math.floor(hash(frame, 200 + i) * 50 * amount);
    const dx = (hash(frame, 300 + i) - 0.5) * 120 * amount;
    ctx.drawImage(buf, 0, y, W, h, dx, y, W, h);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 * amount;
  ctx.drawImage(buf, 6 * amount, 0); ctx.restore();
  if (hash(frame, 400) < amount * 0.5) { ctx.fillStyle = `rgba(255,255,255,${0.08 * amount})`; ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------- frame
function sceneAt(t) {
  for (const s of TL.scenes) if (t >= s.t0 && t < s.t1) return s;
  return TL.scenes[TL.scenes.length - 1];
}
function viewTransform(v, t, sc) {
  if (!v) return;
  let shake = eventEnv('thud', t, 0.01, 0.18) * 5 + eventEnv('crash', t, 0.01, 0.3) * 7 + eventEnv('dook_big', t, 0.01, 0.6) * 10;
  const sx = (hash(Math.floor(t * 30), 51) - 0.5) * shake, sy = (hash(Math.floor(t * 30), 52) - 0.5) * shake;
  // slow handheld/servo drift on zoomed shots
  const dz = v.z > 1.01 ? 1 + (t - sc.t0) * 0.015 : 1;
  ctx.translate(640 + sx, 360 + sy);
  if (v.rot) ctx.rotate(v.rot);
  ctx.scale(v.z * dz, v.z * dz);
  ctx.translate(-v.x, -v.y);
}

function renderFrame(frame) {
  const t = frame / TL.fps;
  const sc = sceneAt(t);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const sunU = sc.sunrise ? clamp((t - sc.sunrise[0]) / (sc.sunrise[1] - sc.sunrise[0])) : 0;
  const tintFor = (base) => base.map((c, i) => lerp(c, TINTS.warm[i], smooth(sunU)));
  if (sc.kind === 'room') {
    ctx.save(); viewTransform(sc.view, t, sc); drawRoom(sc, t); ctx.restore();
    post(sc, t, frame, { tint: tintFor(TINTS.blue), dark: sunU });
    camHUD(sc, t, frame);
  } else if (sc.kind === 'face') {
    ctx.save(); drawFace(sc, t); ctx.restore();
    post(sc, t, frame, { tint: sc.green ? TINTS.green : TINTS.blue });
    camHUD(sc, t, frame);
  } else if (sc.kind === 'hall') {
    ctx.save(); drawHall(sc, t); ctx.restore();
    post(sc, t, frame, { tint: TINTS.green });
    camHUD(sc, t, frame);
  } else if (sc.kind === 'split') {
    const L = [0, 0, 640, 720], R = [640, 0, 640, 720];
    ctx.save(); ctx.beginPath(); ctx.rect(...L); ctx.clip();
    ctx.translate(320, 360); ctx.scale(1.55, 1.55); ctx.translate(-960, -440);
    drawRoom({ ...sc, woman: 'sit', ferret: { id: 's01', pose: 'curl', x: 1000, y: 430, elev: 92 }, man: 'man_dawn', sunrise: [0, 1] }, t);
    ctx.restore();
    post(sc, t, frame, { tint: TINTS.warm, dark: 1, region: L });
    ctx.save(); ctx.beginPath(); ctx.rect(...R); ctx.clip();
    ctx.translate(960, 360); ctx.scale(0.62, 0.62); ctx.translate(-640, -420);
    drawLiving(t, 1);
    ctx.restore();
    post(sc, t, frame, { tint: TINTS.warm, dark: 1, region: R });
    ctx.fillStyle = '#000'; ctx.fillRect(637, 0, 6, 720);
    camHUD({ ...sc, cam: 'CAM 01  BEDROOM' }, t, frame, L, true);
    camHUD({ ...sc, cam: 'CAM 03  LIVING ROOM' }, t, frame, R, true);
  } else if (sc.kind === 'plan') {
    drawPlan(sc, t);
    post(sc, t, frame, { tint: [255, 255, 255], dark: 0.85 });
  } else if (sc.kind === 'title') {
    drawTitle(sc, t, frame);
  } else {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  }
  drawTexts(t, frame);
  // glitch around cuts & glitch events
  let gl = 0;
  if (t - sc.t0 < 0.12 && sc.kind !== 'black') gl = 0.6;
  gl = Math.max(gl, eventEnv('glitch', t, 0.02, 0.1));
  gl = Math.max(gl, eventEnv('dook_big', t, 0.01, 0.4) * 0.7);
  if (sc.kind !== 'black') glitch(gl, frame);
  if (sc.kind === 'black' || sc.kind === 'title') { // light grain on black
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.08;
    ctx.drawImage(grain[frame % grain.length], 0, 0, 640, 360, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function init(tl) {
  TL = tl;
  cv = document.getElementById('c');
  ctx = cv.getContext('2d');
  buf = document.createElement('canvas'); buf.width = W; buf.height = H; bctx = buf.getContext('2d');
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = 704; c.height = 424;
    const x = c.getContext('2d'); const im = x.createImageData(704, 424);
    const r = mulberry(1000 + k);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0); grain.push(c);
  }
  scan = document.createElement('canvas'); scan.width = W; scan.height = H;
  const sx = scan.getContext('2d'); sx.fillStyle = '#000';
  for (let y = 0; y < H; y += 3) sx.fillRect(0, y, W, 1);
}
window.init = init; window.renderFrame = renderFrame;
