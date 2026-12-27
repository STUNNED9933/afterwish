// (2.72.0) Damage in lines: a skill's blow is several numbers, one after another, stacked over what it struck. Ko Ko, 27 December 2026: "I also want skills to do more lines of damage (total dmg can be
// the same) ... Lines of dmg greatly improve the combat experience and makes it way more satisfying."
// The world still deals one blow (nothing about balance, crits or healing changes: sim untouched); what it dealt is shown in parts that add up to it (hitstyle.js splitLines). Everything is painted on
// one canvas from the number atlas, so ten enemies with eight lines each cost about what one enemy did as elements.
import { paintNumber, numbersReady } from './dmgnum.js';
const HOLD = 0.62, FADE = 0.34, MAX = 220, ROW = 0.7;
export function createDmgLines(parent) {
  const cv = document.createElement('canvas'); cv.id = 'dmg-lines'; cv.setAttribute('aria-hidden', 'true');
  parent.appendChild(cv);
  const g = cv.getContext('2d'), stacks = new Map(), beats = []; // stacks: by enemy; beats: what each line sets off as it shows (a sound, a spark)
  let count = 0, drawn = false, W = 0, H = 0, D = 1, clock = 0;
  const fit = () => { const d = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight; if (w !== W || h !== H || d !== D) { W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; } };
  return {
    get count() { return count; },
    ready: () => numbersReady(),
    /** o: { id, x, y, z, texts: [string], gap, px, skin, kind, crit, onLine(i, n), at() -> where the enemy is now } */
    add(o) {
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
    clear() { stacks.clear(); beats.length = 0; count = 0; },
    tick(dt, project) {
      clock += dt;
      for (let i = beats.length - 1; i >= 0; i--) if (beats[i].t <= clock) { const b = beats[i]; beats.splice(i, 1); if (clock - b.t < 0.25) b.f(b.i, b.n); }
      if (!count) { if (drawn) { g.clearRect(0, 0, cv.width, cv.height); drawn = false; } return; }
      fit(); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); drawn = true;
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
        S.L.length = k; if (!k) stacks.delete(id);
      }
      g.globalAlpha = 1;
    },
  };
}
