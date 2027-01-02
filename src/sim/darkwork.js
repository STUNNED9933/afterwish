// (2.82.0) The Assassin, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). One idea: make the opening, then take it.
//
//   Q  Shadowstrike   a stab, both blades through everything in front, and the step behind it (it was the same stab twice)
//   W  Black Needles  three at once, and they stay in: far off one finds somebody, up close all three do. Press again and they are all torn out, and everybody they were in is open (it was one thin line that nine paths had)
//   A  Death Lotus    thrown where she aims: it opens, and closes, and draws what it cut to its middle (two of her skills were a spin on the spot)
//   D  Hush           the dark, where she aims: whatever was being done there is cut short, and for as long as it lasts everything in it is open, and blows find her less (it was one more thrown knife)
// E, R, S, F, Z, X, C, T stay.
import { dCos, dSin, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const DARKS = {
  needle: { len: 14, n: 3, spread: 0.14, width: 0.8, each: 0.42, tear: 0.42, lasts: 6, most: 3, open: 3, reach: 22 },
  lotus: { reach: 9, draw: 2.6 },
  hush: { reach: 12, r: 5, secs: 4.5, stun: 1, less: 0.4, slow: 0.3 },
};
export const BLADES = {
  names: { type: 'strike', names: ['Shadowstrike', 'Both Blades', 'Through the Shadow'], says: ['a stab', 'both blades, right round you, through everything near', 'you step through the shadow behind your target and strike its back'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, become: 'cone', range: 4.8, angle: 6.28, castFx: 'night_cross' /* (2.127.0) all round: he leaps into the middle of them, and half of them stood behind him */ }, { mult: 1.58, gap: true, behind: true, rangeMult: 1.9, heavy: true }],
};
export const darkworkMethods = {
  // ---- W
  castNeedles(slot, x, z, a, dmg, say) {
    const p = this.player, S = DARKS.needle, in3 = new Map(); p.facing = a; p.castLock = 0.1;
    for (let i = 0; i < S.n; i++) for (const e of this.sigLaneFoes(p.x, p.z, a + (i - 1) * S.spread, S.len, S.width)) in3.set(e, (in3.get(e) || 0) + 1);
    for (const [e, n] of in3) { this.hitEnemy(e, dmg * S.each * n, { source: slot }); if (e.dead) continue; const had = e.ndl && e.ndl.pid === this.cur.pid && e.ndl.until > this.time ? e.ndl.n : 0; e.ndl = { pid: this.cur.pid, n: Math.min(S.most, had + n), until: this.time + S.lasts }; }
    if (in3.size) p.sigRe = { slot, until: this.time + S.lasts, needles: true, dmg, at: this.time };
    say('cast', { dir: a, len: S.len, spread: S.spread, n: in3.size, ids: [...in3].slice(0, 16).map(([e, n]) => [e.id, n]) });
  },
  needlesOut(re) {
    const p = this.player, S = DARKS.needle; if (this.time - re.at < 0.12) return true; p.sigRe = null; const pts = [];
    for (const e of this.enemies) {
      const N = e.ndl; if (!N || N.pid !== this.cur.pid) continue; e.ndl = null; if (e.dead || N.until < this.time || dist(e.x, e.z, p.x, p.z) > S.reach) continue;
      pts.push([r2(e.x), r2(e.z), N.n]); this.hitEnemy(e, re.dmg * S.tear * N.n, { source: re.slot, heavy: N.n > 2 }); if (!e.dead) this.openUp(e, S.open);
    }
    this.emit('sig', { k: 'tear', slot: re.slot, sig: 'needles', x: p.x, z: p.z, pts: pts.slice(0, 24), n: pts.length }); return true;
  },
  /** Exposed, by her hand, for so long. */
  openUp(e, secs) { e.exposedT = Math.max(e.exposedT || 0, secs); e.exposedPid = this.cur.pid; },
  // ---- A: what the lotus cut, drawn to its middle as it closes
  lotusClose(x, z, r) { for (const e of this.sigRingFoes(x, z, r)) { if (e.def.boss || e.def.heavy || e.def.dummy) continue; const g = dist(e.x, e.z, x, z); if (g > 0.8) { const v = Math.min(g - 0.5, DARKS.lotus.draw) * 9; e.kx = ((x - e.x) / g) * v; e.kz = ((z - e.z) / g) * v; } } },
  // ---- D
  castDark(slot, x, z, a, dmg, say) {
    const p = this.player, S = DARKS.hush, L = Math.min(S.reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, 0.5); p.facing = a; p.castLock = 0.1;
    for (const e of this.sigRingFoes(at.x, at.z, S.r)) { this.hitEnemy(e, dmg, { source: slot }); if (e.dead) continue; this.openUp(e, 1); if (!e.def.boss) this.stun(e, S.stun); }
    p.dark = { x: r2(at.x), z: r2(at.z), until: this.time + S.secs, next: this.time + 0.2 };
    say('cast', { dir: a, tx: p.dark.x, tz: p.dark.z, radius: S.r, secs: S.secs });
  },
  darkStep() {
    const p = this.player, D = p.dark, S = DARKS.hush; if (p.dead || this.time > D.until) { p.dark = null; p.inDark = false; return; }
    p.inDark = dist(p.x, p.z, D.x, D.z) <= S.r + 0.3; if (this.time < D.next) return; D.next = this.time + 0.2;
    for (const e of this.sigRingFoes(D.x, D.z, S.r)) { this.openUp(e, 0.6); if (!e.def.boss) { e.slowT = Math.max(e.slowT || 0, 0.4); e.slow = Math.max(e.slow || 0, S.slow); } }
  },
};

