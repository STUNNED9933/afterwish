// (2.72.0) Damage in lines: a skill's blow is several numbers, one after another, stacked over what it struck. Ko Ko, 27 December 2026: "I also want skills to do more lines of damage (total dmg can be
// the same) ... Lines of dmg greatly improve the combat experience and makes it way more satisfying."
// The world still deals one blow (nothing about balance, crits or healing changes: sim untouched); what it dealt is shown in parts that add up to it (hitstyle.js splitLines). Everything is painted on
// one canvas from the number atlas, so ten enemies with eight lines each cost about what one enemy did as elements.
import { paintNumber, numbersReady } from './dmgnum.js';
const HOLD = 0.62, FADE = 0.34, MAX = 220, ROW = 0.7;
// (2.121.0) In a crowd (CROWD or more struck within a second) only the enemy you are aiming at keeps its column of lines. Every other has one number, which goes on adding up while the blows keep coming, and one that would lie on
// another is not drawn: the biggest first, SHOW at most. Seen in the films of the battles: the columns of thirty enemies together hid the enemies, whoever fought beside you and every warning on the ground.
const CROWD = 4, SHOW = 7, JOIN = 0.7;
export function createDmgLines(parent, { tidy = () => true, lead = () => 0 } = {}) {
  const cv = document.createElement('canvas'); cv.id = 'dmg-lines'; cv.setAttribute('aria-hidden', 'true');
  parent.appendChild(cv);
  const g = cv.getContext('2d'), stacks = new Map(), beats = []; // stacks: by enemy; beats: what each line sets off as it shows (a sound, a spark)
  const hitAt = new Map(), sums = new Map(); let crowd = 0; // when each was last struck; the running numbers
  const beat = (o) => { if (o.onLine) o.texts.forEach((_, i) => beats.push({ t: clock + i * o.gap, f: o.onLine, i, n: o.texts.length })); };
  let count = 0, drawn = false, W = 0, H = 0, D = 1, clock = 0;
  const fit = () => { const d = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight; if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; } };
  return {
    get count() { return count; },
    ready: () => numbersReady(),
    /** o: { id, x, y, z, texts: [string], gap, px, skin, kind, crit, onLine(i, n), at() -> where the enemy is now } */
    add(o) {
      hitAt.set(o.id, clock); crowd = 0; for (const [id, t] of hitAt) if (clock - t < 1) crowd++; else if (clock - t > 3) hitAt.delete(id);
      if (o.sum || (tidy() && crowd >= CROWD && o.amount > 0 && o.id !== lead())) {
        beat(o); if (!o.texts.some((t) => t)) return; let M = sums.get(o.id);
        if (!M || clock - M.at > JOIN) sums.set(o.id, (M = { v: 0, from: clock, at: clock, pop: clock })); else if (clock - M.pop > 0.12) M.pop = clock - 0.03;
        M.v += o.amount; M.at = clock; M.x = o.x; M.y = o.y; M.z = o.z; M.where = o.at || null; M.crit = M.crit || o.crit; M.skin = o.skin; M.kind = o.kind; M.fmt = o.fmt || String; M.px = o.sumPx || 38; return;
      }
      let S = stacks.get(o.id);
      if (!S) stacks.set(o.id, (S = { x: o.x, y: o.y, z: o.z, L: [], row: 0, at: null, side: 0 }));
      // a new blow: from the bottom again, and the last one's numbers let go at once (so two blows are never read as one heap); a blow that goes on (a storm, a flurry) keeps climbing
      if ((S.L.length && clock - S.lastAt > 0.14) || S.row > 13) { S.row = 0; S.side = S.side ? -S.side : 1; for (const L of S.L) if (clock - L.t0 > 0.12) L.t0 = Math.min(L.t0, clock - HOLD - FADE * 0.3); }
      S.at = o.at || null; S.x = o.x; S.y = o.y; S.z = o.z;
      const n = o.texts.length;
      o.texts.forEach((text, i) => {
        const t0 = clock + i * o.gap;
        S.L.push({ text, t0, row: S.row++, px: o.px * (i === n - 1 && n > 1 ? 1.16 : 1), skin: o.skin, kind: o.kind, crit: o.crit, dx: S.side * 9 + (Math.random() - 0.5) * 8 });
        S.lastAt = t0; count++;
        if (o.onLine) beats.push({ t: t0, f: o.onLine, i, n });
      });
      if (count > MAX) for (const s of stacks.values()) { while (count > MAX && s.L.length) { s.L.shift(); count--; } if (count <= MAX) break; }
    },
    clear() { sums.clear(); hitAt.clear(); stacks.clear(); beats.length = 0; count = 0; },
    tick(dt, project) {
      clock += dt;
      for (let i = beats.length - 1; i >= 0; i--) if (beats[i].t <= clock) { const b = beats[i]; beats.splice(i, 1); if (clock - b.t < 0.25) b.f(b.i, b.n); }
      if (!count && !sums.size) { if (drawn) { g.clearRect(0, 0, cv.width, cv.height); drawn = false; } return; }
      fit(); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); drawn = true;
      const taken = [], spot = (x, y, w, h) => { if (taken.some((q) => Math.abs(q.x - x) < (q.w + w) * 0.46 && Math.abs(q.y - y) < (q.h + h) * 0.46)) return false; taken.push({ x, y, w, h }); return true; };
      for (const [id, S] of stacks) {
        const a = S.at && S.at(); if (a) { S.x = a.x; S.z = a.z; }
        const p = project(S.x, S.y, S.z); let k = 0;
        for (const L of S.L) {
          const t = clock - L.t0;
          if (t > HOLD + FADE) { count--; continue; }
          S.L[k++] = L;
          if (t < 0 || !p.visible) continue;
          const pop = t < 0.09 ? 1.55 - (0.55 * t) / 0.09 : 1, out = Math.max(0, (t - HOLD) / FADE), px = L.px * pop;
          g.globalAlpha = 1 - out * out;
          paintNumber(g, L.text, p.x + L.dx, p.y - L.row * 27 * ROW * (L.px / 40) - 8 * Math.min(1, t * 4) - out * 22, px, L);
        }
        S.L.length = k; if (!k) stacks.delete(id); else if (sums.size && p.visible) taken.push({ x: p.x, y: p.y - k * 9, w: 120, h: 30 + k * 18 });
      }
      if (sums.size) { // the biggest first
        let shown = 0; for (const [id, M] of [...sums].sort((a, b) => (b[1].held || 0) - (a[1].held || 0) || b[1].v - a[1].v)) {
          const t = clock - M.at; if (t > HOLD + FADE) { sums.delete(id); continue; } const a = M.where && M.where(); if (a) { M.x = a.x; M.z = a.z; }
          const p = project(M.x, M.y, M.z); M.held = 0; if (!p.visible || shown >= SHOW) continue; const text = M.fmt(M.v), born = clock - M.pop, pop = born < 0.1 ? 1.28 - 2.8 * born : 1, px = M.px * (M.crit ? 1.14 : 1), y = p.y - 8 * Math.min(1, (clock - M.from) * 4);
          if (!spot(p.x, y, text.length * px * 0.5, px)) continue; shown++; M.held = 1; const out = Math.max(0, (t - HOLD) / FADE); g.globalAlpha = 1 - out * out; paintNumber(g, text, p.x, y - out * 16, px * pop, M);
        }
      }
      g.globalAlpha = 1;
    },
  };
}
