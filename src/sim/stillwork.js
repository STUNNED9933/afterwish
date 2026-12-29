// (2.82.0) The Samurai, reworked. Ko Ko, 29 December 2026: "i am too lazy to go through the remaining subclasses but they likely need many of their skills reworked too ... you can look at the skills we reworked and replace all
// the unfun skills" (docs/design/berserker-and-bosses.md: the rules read out of the ones done). His one idea: a cut has its moment, and it need not be when the blade moves.
//
//   Q  Iai Slash      three draws: through them, back through them wider, and one line to the far side of the field (it was one dash over and over)
//   W  Hanging Cut    the cut goes out 14 m and stays in the air; dash through it (Q, E, D, C) and it falls on everything along it again: across it, harder than along it (it was a thin 9 m line, as nine other paths had)
//   S  Moon on Water  wait, open-handed: the blow that comes finds nobody there, and he is behind whoever threw it. Nothing comes, and the cut goes out by itself (it was the class's Flail Swing. He fell most of the twelve)
// E, R (One Breath), A, D, F, Z, X, C, T stay.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);
export const STILL = {
  past: 0.12, // (s) after Q has carried him through, before he can be touched again
  hang: { len: 14, width: 1.6, lasts: 5, most: 2, first: 0.6, along: 0.75, across: 1.5, burst: 3.4, air: 0.8, q: 0.5 },
  moon: { secs: 1.1, walk: 0.55, reach: 16, r: 4.2, wounds: 3, back: 0.5, miss: 0.6, len: 7, width: 3, free: 0.45, stun: 1 },
};
export const DRAWS = {
  names: { type: 'iaidash', names: ['Iai Slash', 'Turning Cut', 'One Line'], says: ['a dash through your enemy', 'back through it, twice as wide', 'one cut from where you stand, 14 m, all it meets thrown up'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, widthMult: 1.9 }, { mult: 1.58, become: 'line', range: 14, width: 3, launch: 0.8, castFx: 'still_line', heavy: true }],
};
/** Does the way from (ax, az) to (bx, bz) meet the cut L (or start on it)? How much along it he went (1: along, 0: straight across), or null. */
export function meets(L, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, D = dHypot(dx, dz); if (D < 1e-4) return null;
  const ux = dCos(L.a), uz = dSin(L.a), side = (x, z) => (z - L.z) * ux - (x - L.x) * uz, along = (x, z) => (x - L.x) * ux + (z - L.z) * uz;
  const s0 = side(ax, az), s1 = side(bx, bz), c = Math.min(1, Math.abs((dx * ux + dz * uz) / D));
  let at = null;
  if (s0 * s1 <= 0) { const q = Math.abs(s0) / Math.max(1e-6, Math.abs(s0) + Math.abs(s1)); at = along(ax + dx * q, az + dz * q); } else if (Math.min(Math.abs(s0), Math.abs(s1)) < 0.7) at = along(bx, bz);
  return at != null && at > -1 && at < L.len + 1 ? c : null;
}
export const stillworkMethods = {
  // ---- the Warrior's two upgrades of S (sim/evolve.js), for whichever S he has
  gatherIn(x, z, r = 7) { for (const e of this.sigRingFoes(x, z, r)) { if (heavy(e)) continue; const g = dist(e.x, e.z, x, z); if (g > 1.5) { const v = Math.min(g - 1.2, 4) * 8; e.kx = ((x - e.x) / g) * v; e.kz = ((z - e.z) / g) * v; } } },
  crashDown(slot, x, z, dmg) { for (const e of this.sigRingFoes(x, z, 3)) { this.hitEnemy(e, dmg * 0.6, { source: slot }); if (!e.dead && !heavy(e)) this.launch(e, 0.7); } this.emit('sig', { k: 'crashland', slot, sig: 'flail', x: r2(x), z: r2(z), r: 3 }); },
  // ---- W
  castHang(slot, x, z, a, dmg, say) {
    const p = this.player, S = STILL.hang; p.facing = a; p.castLock = 0.1;
    for (const e of this.sigLaneFoes(p.x, p.z, a, S.len, S.width)) this.hitEnemy(e, dmg * S.first, { source: slot });
    const L = { id: this.nextId++, x: r2(p.x), z: r2(p.z), a, len: S.len, until: this.time + S.lasts, born: this.time, slot, dmg };
    p.hang = [...(p.hang || []).filter((h) => h.until > this.time).slice(1 - S.most), L];
    say('cast', { dir: a, len: S.len, width: S.width, id: L.id, secs: S.lasts });
  },
  /** (stepPlayer, while he dashes) has he gone through one? */
  hangStep(ox, oz) {
    const p = this.player, S = STILL.hang; if (!p.hang) return;
    const keep = [], go = [];
    for (const L of p.hang) { if (L.until <= this.time) continue; const m = p.dash && p.dash.slot !== 'recoil' && this.time - L.born > 0.05 ? meets(L, ox, oz, p.x, p.z) : null; if (m == null) keep.push(L); else go.push([L, m]); }
    p.hang = keep.length ? keep : null;
    for (const [L, m] of go) this.hangFall(L, m < 0.8);
  },
  /** One of them falls (2.92.0: Crossed Moons lets go of its own: sim/warwork.js). */
  hangFall(L, cross) {
    const p = this.player, S = STILL.hang, foes = this.sigLaneFoes(L.x, L.z, L.a, L.len, S.burst);
    for (const e of foes) { this.hitEnemy(e, L.dmg * (cross ? S.across : S.along), { source: L.slot, heavy: cross }); if (e.dead) continue; this.openWounds(e, 1); if (cross && !heavy(e)) this.launch(e, S.air); }
    if (foes.length) p.cd.q = Math.max(0, (p.cd.q || 0) * (1 - S.q));
    this.emit('sig', { k: 'fall', slot: L.slot, sig: 'hang', id: L.id, x: L.x, z: L.z, dir: r2(L.a), len: L.len, width: S.burst, cross, n: foes.length });
  },
  // ---- S
  castMoon(slot, x, z, a, dmg, say) {
    const p = this.player, S = STILL.moon; p.facing = a; p.castLock = 0; p.moon = { slot, a, dmg, until: this.time + S.secs }; p.sigRe = { slot, until: p.moon.until, moon: true };
    if (this.evoOn(slot, 'gather')) this.gatherIn(p.x, p.z);
    say('cast', { secs: S.secs });
  },
  /** (takeDamage) a blow comes while he waits. True: it found nobody. */
  moonAnswer(src, far = false) {
    const p = this.player, M = p.moon, S = STILL.moon; if (!M || this.time > M.until) return false;
    p.moon = null; if (p.sigRe && p.sigRe.moon) p.sigRe = null;
    const ox = p.x, oz = p.z, t = src && !src.dead && src.hp > 0 && Number.isFinite(src.x) && this.enemies.includes(src) && dist(src.x, src.z, p.x, p.z) - src.radius < S.reach + (far ? 2 : 0) ? src : this.rkFoe(p.x, p.z, 7);
    if (t) { const b = dAtan2(t.z - p.z, t.x - p.x), d = t.radius + p.radius + 0.4, to = this.clampToArena(t.x + dCos(b) * d, t.z + dSin(b) * d, p.radius); p.x = p.px = to.x; p.z = p.pz = to.z; p.facing = dAtan2(t.z - p.z, t.x - p.x); }
    p.hideT = Math.max(p.hideT || 0, S.free); p.castLock = 0.12; p.moveTarget = null; p.dash = null;
    const cx = t ? t.x : p.x, cz = t ? t.z : p.z; let n = 0;
    for (const e of this.sigRingFoes(cx, cz, S.r)) { n++; this.hitEnemy(e, M.dmg, { source: M.slot, heavy: true, forceCrit: e === t || undefined }); if (!e.dead) { this.openWounds(e, e === t ? S.wounds : 1); if (!heavy(e)) this.stun(e, S.stun); } }
    if (this.evoOn(M.slot, 'crash')) this.crashDown(M.slot, cx, cz, M.dmg);
    p.cd.q = 0; p.cd[M.slot] = (p.cd[M.slot] || 0) * (1 - S.back);
    this.emit('sig', { k: 'answer', slot: M.slot, sig: 'moon', x: r2(ox), z: r2(oz), tx: r2(p.x), tz: r2(p.z), cx: r2(cx), cz: r2(cz), radius: S.r, n });
    return true;
  },
  /** Pressed again, or nothing came: the cut goes out by itself. */
  moonOut() {
    const p = this.player, M = p.moon, S = STILL.moon; p.moon = null; if (p.sigRe && p.sigRe.moon) p.sigRe = null; if (!M || p.dead) return true;
    const a = p.facing; for (const e of this.sigLaneFoes(p.x, p.z, a, S.len, S.width)) { this.hitEnemy(e, M.dmg * S.miss, { source: M.slot }); if (!e.dead) this.openWounds(e, 1); }
    p.castLock = 0.1; this.emit('sig', { k: 'out', slot: M.slot, sig: 'moon', x: p.x, z: p.z, dir: a, len: S.len, width: S.width });
    return true;
  },
  moonStep() { const p = this.player; if (p.moon) p.attackCd = Math.max(p.attackCd || 0, 0.12); /* his hand is on the hilt */ if (p.moon && (p.dead || this.time >= p.moon.until)) this.moonOut(); },
};
