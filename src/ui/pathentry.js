// (2.68.0) How each path comes onto the creation page: a moment of its own for each of the twelve, drawn over the painting. Ko Ko, 26 Dec 2026, of the one burst of streaks they all had:
// "just having this slight particle explosion is too repetitive and boring".
// A path's entry is drawn anew each frame from how far through it is (k, 0 to 1), so nothing is kept between frames: { secs, draw(g, k, S) }, S: { W, H, x, y (the hero in the painting), c, d (its
// colour and its second), u (a pixel at 1280 wide), rnd(i) (the same numbers all through one entry) }.
const TAU = Math.PI * 2;
const out = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), part = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), fade = (k, a = 0.6) => 1 - part(k, a, 1) ** 1.4;
/** A cut: a long thin leaf from one place to another, bent, drawn from `from` to `to` of its length. */
function cut(g, x0, y0, x1, y1, w, bend, from, to, col, a) {
  if (to <= from || a <= 0) return;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, N = 26, at = (t, s) => { const q = from + (to - from) * t, b = Math.sin(q * Math.PI) * bend, th = Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.8 * w * s; return [x0 + dx * q + nx * (b + th), y0 + dy * q + ny * (b + th)]; };
  g.globalAlpha = a; g.fillStyle = col; g.beginPath();
  for (let i = 0; i <= N; i++) g.lineTo(...at(i / N, 1)); for (let i = N; i >= 0; i--) g.lineTo(...at(i / N, -0.35)); g.closePath(); g.fill();
}
const lit = (g, col, n) => { g.shadowColor = col; g.shadowBlur = n; };
const ring = (g, x, y, r, w, col, a, from = 0, len = TAU, sq = 1) => { if (a <= 0 || r <= 0) return; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * sq, 0, from, from + len); g.stroke(); };
const glowAt = (g, x, y, r, col, a) => { if (a <= 0) return; const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, col); G.addColorStop(1, 'transparent'); g.globalAlpha = a; g.fillStyle = G; g.fillRect(x - r, y - r, r * 2, r * 2); };

export const ENTRY = {
  // three rents torn down across the painting, one after another, embers falling out of them
  berserker: { secs: 1.0, draw(g, k, { x, y, u, c, d, H, rnd }) {
    lit(g, c, 26 * u);
    for (let i = 0; i < 3; i++) { const q = part(k, i * 0.09, i * 0.09 + 0.24), a = fade(k, 0.42), ox = (i - 1) * 96 * u; cut(g, x + ox + 190 * u, y - H * 0.42, x + ox - 170 * u, y + H * 0.40, 21 * u, -46 * u, 0, out(q), c, a); cut(g, x + ox + 190 * u, y - H * 0.42, x + ox - 170 * u, y + H * 0.40, 8 * u, -46 * u, 0, out(q), '#fff2dc', a); }
    for (let i = 0; i < 34; i++) { const t = part(k, 0.18 + rnd(i) * 0.2, 1), px = x + (rnd(i + 50) - 0.5) * 460 * u, py = y + (rnd(i + 90) - 0.6) * H * 0.7; if (t > 0) { g.globalAlpha = (1 - t) * 0.95; g.fillStyle = i % 3 ? d : '#fff2dc'; g.beginPath(); g.arc(px - 60 * u * t, py + 190 * u * t * t, (1.4 + rnd(i + 7) * 2.6) * u, 0, TAU); g.fill(); } }
  } },
  // a great shield of light set down before them, and the ground answering
  bulwark: { secs: 1.05, draw(g, k, { x, y, u, c, d, H }) {
    const q = out(part(k, 0, 0.14)), s = (1.5 - 0.5 * q) * 215 * u, a = fade(k, 0.5), py = y + 70 * u - (1 - q) * 120 * u; lit(g, c, 22 * u);
    const kite = (m) => { g.beginPath(); g.moveTo(x, py - s * 1.02 * m); g.quadraticCurveTo(x + s * 0.5 * m, py - s * 0.92 * m, x + s * 0.78 * m, py - s * 0.72 * m); g.quadraticCurveTo(x + s * 0.80 * m, py + s * 0.35 * m, x, py + s * 1.18 * m); g.quadraticCurveTo(x - s * 0.80 * m, py + s * 0.35 * m, x - s * 0.78 * m, py - s * 0.72 * m); g.quadraticCurveTo(x - s * 0.5 * m, py - s * 0.92 * m, x, py - s * 1.02 * m); g.closePath(); };
    g.globalAlpha = 0.16 * a; g.fillStyle = c; kite(1); g.fill(); g.globalAlpha = a; g.strokeStyle = d; g.lineWidth = 7 * u; kite(1); g.stroke(); g.globalAlpha = a * 0.65; g.lineWidth = 2 * u; kite(0.86); g.stroke();
    const w = part(k, 0.11, 0.75); if (w > 0) for (let i = 0; i < 2; i++) ring(g, x, y + H * 0.40, (60 + 520 * out(w - i * 0.13)) * u, (9 - 7 * w) * u, d, (1 - w) * 0.9, 0, TAU, 0.2);
  } },
  // one line, drawn slowly, then everything on it lets go
  samurai: { secs: 1.0, draw(g, k, { x, y, u, c, d, W, H, rnd }) {
    const q = part(k, 0.02, 0.12), a = fade(k, 0.3), w = (k < 0.3 ? 2.2 : 2.2 + 9 * Math.sin(part(k, 0.3, 0.6) * Math.PI)) * u; lit(g, '#ffffff', 18 * u);
    cut(g, x - W * 0.46, y + H * 0.30, x + W * 0.40, y - H * 0.34, w, 0, 0, out(q), '#ffffff', a);
    if (k > 0.3) for (let i = 0; i < 46; i++) { const t = part(k, 0.3, 1), r = rnd(i) - 0.5, bx = x + r * W * 0.8, by = y - r * H * 0.6, s = (5 + rnd(i + 30) * 7) * u, sp = rnd(i + 60) - 0.5; g.globalAlpha = (1 - t) * 0.95; g.fillStyle = i % 3 ? d : c; g.save(); g.translate(bx + sp * 260 * u * out(t), by + (sp * 210 + 70 * t) * u * out(t)); g.rotate(rnd(i + 80) * 6 + t * 5 * sp); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s, s * 1.2, 0); g.quadraticCurveTo(0, s * 0.6, -s, 0); g.fill(); g.restore(); }
  } },
  // the world drawn down to one point, a breath held, and the shot
  sharpshooter: { secs: 1.05, draw(g, k, { x, y, u, c, d, W }) {
    const q = out(part(k, 0, 0.42)), r = (330 - 250 * q) * u, ty = y - 40 * u, a = k < 0.5 ? 1 : fade(k, 0.5); lit(g, c, 12 * u);
    for (let i = 0; i < 4; i++) ring(g, x, ty, r, 4 * u, d, a, i * Math.PI / 2 + 0.24 + (1 - q) * 1.6, 1.09); ring(g, x, ty, r * 0.55, 1.6 * u, c, a * 0.8);
    g.globalAlpha = a * q; g.fillStyle = d; for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; g.save(); g.translate(x, ty); g.rotate(an); g.fillRect(r * 0.72, -1.2 * u, r * 0.5, 2.4 * u); g.restore(); }
    const s = part(k, 0.5, 0.62); if (k > 0.5) { cut(g, x - W * 0.75, ty + 30 * u, x + W * 0.36, ty - 14 * u, 6 * u, 0, Math.max(0, out(s) - 0.7 + 0.7 * part(k, 0.62, 0.95)), out(s), '#fffaf0', fade(k, 0.66)); glowAt(g, x, ty, 200 * u * (0.6 + s), d, (1 - part(k, 0.52, 0.8)) * 0.85); ring(g, x, ty, (40 + 260 * out(part(k, 0.52, 1))) * u, 3 * u, c, 1 - part(k, 0.52, 0.95)); }
  } },
  // ribbons of wind that come in from the side, turn once about them, and go
  windrunner: { secs: 1.25, draw(g, k, { x, y, u, c, d, W, rnd }) {
    lit(g, c, 9 * u); g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const s0 = part(k, i * 0.03, 0.72 + i * 0.03), rr = (70 + i * 27) * u, py = y + (i - 4) * 34 * u, N = 44, head = s0 * 1.5, tail = head - 0.42; g.strokeStyle = i % 3 ? d : c;
      const at = (t) => { if (t < 0.5) { const m = t / 0.5; return [x - W * 0.55 * (1 - m), py + Math.sin(m * 3 + i) * 26 * u * (1 - m)]; } const m = (t - 0.5) / 0.5, an = -Math.PI / 2 + m * TAU * 1.05; if (m <= 1) return [x + Math.cos(an) * rr, py + (Math.sin(an) + 1) * rr * 0.26]; return [x + (t - 1) * W * 1.4, py - (t - 1) * 120 * u]; };
      for (let j = 0; j < N; j++) { const a0 = tail + (head - tail) * (j / N), a1 = tail + (head - tail) * ((j + 1) / N); if (a1 < 0 || a0 > 1.5) continue; const m = j / N; g.globalAlpha = Math.sin(m * Math.PI) * 0.85 * (0.5 + 0.5 * rnd(i)); g.lineWidth = (0.6 + 3.6 * Math.sin(m * Math.PI)) * u; const p = at(a0), q = at(a1); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    }
  } },
  // two stems that climb round them and open into leaf
  grovekeeper: { secs: 1.35, draw(g, k, { x, y, u, c, d, H, rnd }) {
    const grow = out(part(k, 0, 0.62)), a = fade(k, 0.72); g.lineCap = 'round'; lit(g, c, 8 * u);
    for (const s of [-1, 1]) {
      const at = (t) => [x + s * Math.cos(t * 7.2) * (235 - 90 * t) * u, y + H * 0.46 - t * H * 0.86 + Math.sin(t * 7.2) * 26 * u]; g.strokeStyle = c; g.globalAlpha = a;
      for (let j = 0; j < 60; j++) { const t0 = j / 60, t1 = (j + 1) / 60; if (t0 > grow) break; const p = at(t0), q = at(Math.min(t1, grow)); g.lineWidth = (7.5 - 6 * t0) * u; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
      for (let j = 1; j < 17; j++) { const t = j / 17, o = out(part(grow, t, t + 0.16)); if (!o) continue; const p = at(t), L = (17 + 17 * rnd(j + (s > 0 ? 20 : 0))) * u * o; g.save(); g.translate(...p); g.rotate((j % 2 ? 0.7 : -0.9) * s + rnd(j) - 0.5 - Math.PI / 2); g.fillStyle = j % 3 ? c : d; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * 0.52, L * 1.25, 0); g.quadraticCurveTo(L * 0.5, L * 0.52, 0, 0); g.fill(); g.restore(); }
    }
  } },
  // the page goes dark round them, and two edges are all that shows
  assassin: { secs: 1.1, draw(g, k, { x, y, u, c, d, W, H, rnd }) {
    const dk = Math.sin(part(k, 0, 0.9) * Math.PI) ** 0.7, G = g.createRadialGradient(x, y, 40 * u, x, y, 620 * u); G.addColorStop(0, 'rgba(6,3,14,0.35)'); G.addColorStop(0.5, 'rgba(6,3,14,0.9)'); G.addColorStop(1, 'rgba(6,3,14,0)'); g.globalAlpha = dk * 0.92; g.fillStyle = G; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { const t = part(k, rnd(i) * 0.2, 0.95), an = rnd(i + 20) * TAU, r = (330 - 210 * out(t)) * u; glowAt(g, x + Math.cos(an + t) * r, y + Math.sin(an + t) * r * 0.8, (80 + 60 * rnd(i + 40)) * u, '#160a2c', Math.sin(t * Math.PI) * 0.7); }
    lit(g, d, 20 * u); for (const [s, at] of [[1, 0.40], [-1, 0.50]]) { const q = part(k, at, at + 0.07); cut(g, x - s * 250 * u, y - 210 * u, x + s * 250 * u, y + 210 * u, 7 * u, s * 34 * u, part(k, at + 0.09, at + 0.3), out(q), '#f6f0ff', q > 0 ? fade(k, 0.62) : 0); }
  } },
  // a fan of blades opened behind them, one after another, and shut
  shadowdancer: { secs: 1.2, draw(g, k, { x, y, u, c, d }) {
    const shut = out(part(k, 0.66, 0.92)), cy = y + 250 * u; lit(g, c, 14 * u);
    for (let i = 0; i < 9; i++) { const o = out(part(k, 0.02 + i * 0.035, 0.24 + i * 0.035)), an = -Math.PI / 2 + (i - 4) * 0.27 * (1 - shut), r = 385 * u * o, a = o * (1 - part(k, 0.8, 1)), ca = Math.cos(an), sa = Math.sin(an); cut(g, x + ca * r * 0.34, cy + sa * r * 0.34, x + ca * r, cy + sa * r, 17 * u, 0, 0, 1, i % 2 ? c : d, a * 0.9); cut(g, x + ca * r * 0.45, cy + sa * r * 0.45, x + ca * r * 0.97, cy + sa * r * 0.97, 4 * u, 0, 0, 1, '#ffffff', a); }
    ring(g, x, cy, 388 * u, 2.4 * u, d, (1 - shut) * part(k, 0.3, 0.45) * 0.8, Math.PI * 1.13, Math.PI * 0.74);
  } },
  // a coin tossed; it turns at the top; the shot takes it
  corsair: { secs: 1.2, draw(g, k, { x, y, u, c, d, H, W, rnd }) {
    const t = part(k, 0, 0.52), py = y + H * 0.30 - Math.sin(t * Math.PI * 0.62) * H * 0.50, px = x - 60 * u + 60 * u * t, tx = x, ty = y - H * 0.165;
    if (k < 0.52) { const w = Math.abs(Math.cos(t * 17)); lit(g, '#ffd24a', 16 * u); g.globalAlpha = 1; g.fillStyle = '#ffcf4a'; g.beginPath(); g.ellipse(px, py, (4 + 23 * w) * u, 25 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#b87a14'; g.beginPath(); g.ellipse(px, py, 15 * w * u, 17 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe69a'; g.beginPath(); g.ellipse(px, py, 11 * w * u, 13 * u, 0, 0, TAU); g.fill(); }
    else { const b = part(k, 0.52, 1); lit(g, c, 14 * u); cut(g, x - W * 0.62, y + H * 0.16, tx, ty, 5 * u, 0, part(k, 0.6, 0.9), 1, '#ffffff', 1 - part(k, 0.6, 0.9)); glowAt(g, tx, ty, 190 * u, '#ffe6a0', (1 - b) ** 2); ring(g, tx, ty, (24 + 190 * out(b)) * u, (5 - 4 * b) * u, d, 1 - b);
      for (let i = 0; i < 26; i++) { const an = rnd(i) * TAU, v = (110 + 260 * rnd(i + 30)) * u; const w = Math.abs(Math.cos(k * 20 + i)); g.globalAlpha = 1 - b; g.fillStyle = i % 3 ? '#ffcf4a' : c; g.beginPath(); g.ellipse(tx + Math.cos(an) * v * out(b), ty + Math.sin(an) * v * out(b) + 230 * u * b * b, (1 + 6 * w) * u, 6.4 * u, 0, 0, TAU); g.fill(); } }
  } },
  // a wall of fire that runs up the painting
  pyromancer: { secs: 1.15, draw(g, k, { x, y, u, c, d, H, rnd }) {
    g.shadowBlur = 0; g.globalCompositeOperation = 'lighter';
    // (each tongue: soft balls of fire that climb, narrow and cool from white to its own colour; lower ones are hotter)
    for (let i = 0; i < 22; i++) for (let j = 0; j < 6; j++) { const st = rnd(i) * 0.24 + j * 0.035, t = part(k, st, st + 0.6); if (!t || t >= 1) continue; const px = x + ((i * 7 % 22) / 21 - 0.5 + (rnd(i + 50) - 0.5) * 0.08) * 500 * u, rise = (380 + 330 * rnd(i + 90)) * u, r = (74 + 34 * rnd(i + 130)) * u * Math.sin(Math.min(1, t * 3) * Math.PI / 2) * (1 - t * 0.85); glowAt(g, px + Math.sin(t * 6 + i * 2) * 34 * u * t, y + H * 0.46 - rise * t ** 0.85, r, t < 0.2 ? '#ffb850' : t < 0.5 ? '#ff7a20' : c, (1 - t) * 0.5); }
    for (let i = 0; i < 40; i++) { const t = part(k, rnd(i + 7) * 0.4, 1); if (!t) continue; g.globalAlpha = 1 - t; g.fillStyle = i % 2 ? d : '#fff2dc'; g.beginPath(); g.arc(x + (rnd(i + 200) - 0.5) * 560 * u + Math.sin(t * 8 + i) * 16 * u, y + H * 0.42 - (240 + 420 * rnd(i + 240)) * u * t, (1.2 + 2.2 * rnd(i)) * u * (1 - t * 0.6), 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  } },
  // frost that grows in from the corners of the air, holds, and breaks
  frostbinder: { secs: 1.3, draw(g, k, { x, y, u, c, d, rnd }) {
    const grow = part(k, 0, 0.5), brk = part(k, 0.66, 1), a = 1 - brk; lit(g, c, 10 * u); g.lineCap = 'round'; let n = 0;
    const arm = (px, py, an, L, dep, t0) => { const o = out(part(grow, t0, t0 + 0.36)); if (!o || dep > 3) return; const i = n++, bx = brk ? (rnd(i) - 0.5) * 130 * u * brk : 0, by = brk ? 170 * u * brk * brk * (0.4 + rnd(i + 9)) : 0, ex = px + Math.cos(an) * L * o, ey = py + Math.sin(an) * L * o; g.globalAlpha = a; g.strokeStyle = dep ? c : d; g.lineWidth = (5.2 - 1.3 * dep) * u; g.beginPath(); g.moveTo(px + bx, py + by); g.lineTo(ex + bx, ey + by); g.stroke(); if (dep < 3) for (const m of dep ? [0.62] : [0.34, 0.58, 0.8]) for (const s of [-1, 1]) arm(px + Math.cos(an) * L * m, py + Math.sin(an) * L * m, an + s * Math.PI / 3, L * (dep ? 0.42 : 0.44 * (1.25 - m)), dep + 1, t0 + 0.16 + m * 0.22); };
    for (let i = 0; i < 6; i++) arm(x, y - 20 * u, i * Math.PI / 3 + Math.PI / 6, 330 * u, 0, 0);
  } },
  // a circle of the ley written round them, line by line, that wakes
  leymage: { secs: 1.35, draw(g, k, { x, y, u, c, d, rnd }) {
    const cy = y - 10 * u, R = 300 * u, q = part(k, 0, 0.5), wake = part(k, 0.5, 0.66), a = fade(k, 0.74); lit(g, c, (10 + 22 * wake) * u); g.save(); g.translate(x, cy); g.rotate(k * 0.7);
    ring(g, 0, 0, R, 3.4 * u, d, a, -1.57, TAU * out(q)); ring(g, 0, 0, R * 0.86, 1.6 * u, c, a, 1.57, -TAU * out(part(q, 0.15, 1)) + 0.0001); ring(g, 0, 0, R * 0.46, 2 * u, c, a, 0, TAU * out(part(q, 0.3, 1)));
    g.strokeStyle = d; g.lineWidth = 2.2 * u; g.globalAlpha = a; for (let t = 0; t < 2; t++) { const s = out(part(q, 0.25 + t * 0.2, 0.8 + t * 0.2)) * 3; g.beginPath(); for (let i = 0; i <= Math.min(3, Math.ceil(s)); i++) { const m = Math.min(i, s), i0 = Math.floor(m), f = m - i0, P = (j) => { const an = j * TAU / 3 + t * Math.PI / 3 - Math.PI / 2; return [Math.cos(an) * R * 0.86, Math.sin(an) * R * 0.86]; }, A = P(i0), B = P(i0 + 1); g.lineTo(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f); } g.stroke(); }
    for (let i = 0; i < 12; i++) { const o = part(q, i / 14, i / 14 + 0.14), an = i * TAU / 12; if (!o) continue; g.save(); g.rotate(an); g.translate(R * 0.93, 0); g.globalAlpha = a * o; g.lineWidth = 2 * u; g.beginPath(); const m = Math.floor(rnd(i) * 3); g.moveTo(-6 * u, -6 * u); g.lineTo(6 * u, m ? -6 * u : 6 * u); if (m) g.lineTo(m > 1 ? 6 * u : -6 * u, 6 * u); g.moveTo(-6 * u, 6 * u); g.lineTo(0, 0); g.stroke(); g.restore(); } g.restore();
    if (wake > 0) { glowAt(g, x, cy, R * 1.25, c, (1 - part(k, 0.6, 1)) * 0.55 * wake); ring(g, x, cy, R * (1 + 0.6 * out(part(k, 0.55, 1))), 3 * u, d, 1 - part(k, 0.55, 0.95)); }
  } },
  // water rises through the painting, and the flukes of something great go down in it
  whalesinger: { secs: 1.5, draw(g, k, { x, y, u, c, d, W, H, rnd }) {
    const a = fade(k, 0.62), rise = out(part(k, 0, 0.45)), lv = y + H * 0.42 - rise * H * 0.30; lit(g, c, 14 * u);
    for (let j = 0; j < 3; j++) { g.globalAlpha = a * (0.8 - j * 0.22); g.strokeStyle = j ? c : d; g.lineWidth = (5 - j) * u; g.beginPath(); for (let i = 0; i <= 40; i++) { const px = x + (i / 40 - 0.5) * 900 * u, py = lv + j * 26 * u + Math.sin(i * 0.5 + k * 9 + j) * 9 * u; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
    const up = Math.sin(part(k, 0.1, 0.85) * Math.PI), fy = lv + 60 * u - up * 250 * u, sp = 150 * u; if (up > 0.02) { g.globalAlpha = a * 0.9; g.fillStyle = c; g.beginPath(); g.moveTo(x - 14 * u, lv + 30 * u); g.quadraticCurveTo(x - 10 * u, fy + 60 * u, x - 20 * u, fy + 30 * u); g.quadraticCurveTo(x - sp * 0.6, fy + 26 * u, x - sp, fy - 30 * u); g.quadraticCurveTo(x - sp * 0.5, fy - 34 * u, x, fy); g.quadraticCurveTo(x + sp * 0.5, fy - 34 * u, x + sp, fy - 30 * u); g.quadraticCurveTo(x + sp * 0.6, fy + 26 * u, x + 20 * u, fy + 30 * u); g.quadraticCurveTo(x + 10 * u, fy + 60 * u, x + 14 * u, lv + 30 * u); g.closePath(); g.fill(); }
    for (let i = 0; i < 30; i++) { const t = part(k, 0.12 + rnd(i) * 0.25, 0.9); if (t <= 0 || t >= 1) continue; g.globalAlpha = (1 - t) * a; g.fillStyle = d; g.beginPath(); g.arc(x + (rnd(i + 40) - 0.5) * 380 * u * (0.4 + t), lv - Math.sin(t * Math.PI) * (90 + rnd(i + 80) * 190) * u, (1.6 + rnd(i + 9) * 3) * u, 0, TAU); g.fill(); }
  } },
  // red threads shot across from edge to edge, crossing on them, and pulled tight
  soulstitcher: { secs: 1.2, draw(g, k, { x, y, u, c, d, W, H, rnd }) {
    const a = fade(k, 0.6), tight = out(part(k, 0.42, 0.56)), go = part(k, 0, 0.36); lit(g, c, 10 * u); g.lineCap = 'round';
    for (let i = 0; i < 11; i++) { const t = out(part(go, i / 16, i / 16 + 0.36)), an = i * 2.399 + 0.4, R = 560 * u, off = (rnd(i) - 0.5) * 260 * u * (1 - tight), x0 = x + Math.cos(an) * R, y0 = y + Math.sin(an) * R * 0.8, x1 = x - Math.cos(an) * R, y1 = y - Math.sin(an) * R * 0.8, mx = x + Math.sin(an) * off, my = y - Math.cos(an) * off; if (t <= 0) continue; g.globalAlpha = a; g.strokeStyle = i % 3 ? c : d; g.lineWidth = (2.4 + (i % 2)) * u; g.beginPath(); for (let j = 0; j <= 24 * t; j++) { const q = j / 24, px = (1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * mx + q * q * x1, py = (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * my + q * q * y1; if (j) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
    const b = part(k, 0.5, 1); if (b > 0) { glowAt(g, x, y, 260 * u, c, (1 - b) * 0.6); ring(g, x, y, (30 + 330 * out(b)) * u, 3 * u, d, 1 - b); }
  } },
  // the sun behind them, and wings opened across it
  dawnwing: { secs: 1.25, draw(g, k, { x, y, u, c, d, H, rnd }) {
    const a = fade(k, 0.62), open = out(part(k, 0.06, 0.42)), cy = y - 40 * u; glowAt(g, x, cy, (200 + 260 * open) * u, c, 0.55 * a); lit(g, c, 16 * u);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const t = out(part(open, i * 0.06, 0.5 + i * 0.055)), an = -0.2 - i * 0.17, L = (150 + 235 * Math.sin((i + 2) / 10 * Math.PI)) * u * t; if (t <= 0) continue; const ex = x + s * (30 * u + Math.cos(an + 0.35) * L), ey = cy + 60 * u + Math.sin(an + 0.05) * L * 0.95; cut(g, x + s * 26 * u, cy + 50 * u, ex, ey, (17 - i * 0.7) * u, -s * 36 * u, 0, 1, i % 2 ? d : c, a * 0.9); }
    for (let i = 0; i < 16; i++) { const t = part(k, 0.3 + rnd(i) * 0.2, 1); if (t > 0) { g.globalAlpha = (1 - t) * 0.9; g.fillStyle = d; g.save(); g.translate(x + (rnd(i + 20) - 0.5) * 620 * u, cy - 90 * u + t * 260 * u + rnd(i + 60) * 60 * u); g.rotate(rnd(i) * 6 + t * 3); g.beginPath(); g.ellipse(0, 0, 9 * u, 2.6 * u, 0, 0, TAU); g.fill(); g.restore(); } }
  } },
};
