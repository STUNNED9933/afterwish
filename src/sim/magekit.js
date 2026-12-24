// (2.11.0) The Mage's S, remade (docs/design/kits-8-strings-evolve.md, section 3d), as the other classes' were. Her R (the
// fan of five) is already a thing of its own; her S was a ring round her in three elements (Frost, Cinder, Ley Ring).
//
//   Threefold Sigil (S, slot c). Each press sets a sigil where you aim (within 9 m), three in all, within 6 seconds of
//     the first. The first two are joined by a line of your element that strikes what crosses it. The third closes the
//     triangle: everything inside erupts (the skill's whole damage, and your element: burns, Hoarfrost, Ley), and the
//     three edges burn on for 3 seconds, striking what crosses them. She draws it on the field from where she stands:
//     the skill is to close a pack in (or to wall one off with the line). Three on one spot make no room inside: they
//     burst there instead. (2.11.0, first built at her feet: a caster who fights from 10 m never closed one; the bot
//     set 23 in three minutes and every one faded.)
//     Left with fewer than three when the time is up, they fade. Each sigil pulses where it lands, so every press lands
//     something.
// Its hits are the slot's (source 'c'), so its element feeds each subclass's rule as the ring did (world.js hitEnemy).
import { dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};
const r2 = (v) => Math.round(v * 100) / 100;
/** Is (x, z) inside triangle a b c (either winding)? */
export function inTriangle(x, z, [ax, az], [bx, bz], [cx, cz]) {
  const s = (px, pz, qx, qz, rx, rz) => (px - rx) * (qz - rz) - (qx - rx) * (pz - rz);
  const d1 = s(x, z, ax, az, bx, bz), d2 = s(x, z, bx, bz, cx, cz), d3 = s(x, z, cx, cz, ax, az);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
export const triArea = ([ax, az], [bx, bz], [cx, cz]) => Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2;

export const SIGIL = { reach: 9, lasts: 6, width: 0.9, lineShare: 0.3, every: 1, walls: 3, wallShare: 0.3, small: 2.5, burst: 3.2, gap: 0.25, pulse: 2.5, pulseShare: 0.2 }; // (pulse: each sigil pulses where it lands: every press lands something)

// (2.13.3) Spark Lance's spark, Meteor's fragments; the job upgrades (sim/evolve.js): Flame Fan's Wildfire (its fires
// spread to what burns) and Firestorm (the five tongues come twice); Threefold Sigil's Binding (the eruption holds what
// it strikes) and Living Glyph (the closed triangle stays, pulsing)
export const SPARK = { n: 2, r: 5, share: 0.6 };
export const FRAG = { n: 4, speed: 13, range: 8, radius: 1.2, share: 0.4 };
export const MAGE_UP = { bind: 1.5, glyph: 3, glyphEvery: 0.6, glyphShare: 0.15, twice: 0.45, creep: 2.2, creepR: 7 };

export const mageKitMethods = {
  /** (2.13.3) Spark Lance: from the first it struck, a spark leaps to the nearest it missed. */
  sparkLeap(slot, dmg, from, struck) {
    const near = this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && !struck.has(o.id) && dist(o.x, o.z, from.x, from.z) <= SPARK.r + o.radius)
      .sort((a, b) => dist(a.x, a.z, from.x, from.z) - dist(b.x, b.z, from.x, from.z)).slice(0, SPARK.n);
    for (const o of near) {
      this.hitEnemy(o, dmg * SPARK.share, { source: slot });
      this.emit('sig', { k: 'spark', slot, sig: 'lance', x: from.x, z: from.z, tx: o.x, tz: o.z, id: o.id });
    }
  },
  /** (2.13.3) Meteor: four burning fragments roll out from where it landed. */
  meteorFrags(d) {
    for (let i = 0; i < FRAG.n; i++) {
      const a = (i / FRAG.n) * Math.PI * 2 + Math.PI / 4;
      this.shot2({ x: d.x, z: d.z }, a, { speed: FRAG.speed, range: FRAG.range, radius: FRAG.radius, pierce: 999, fx: 'fragment' }, d.dmg * FRAG.share, d.slot || 'r');
    }
  },
  /** Where a sigil goes: where you aim, no further than its reach, on the map. */
  sigilAt(x, z) {
    const p = this.player, d = dist(x, z, p.x, p.z);
    const k = Number.isFinite(d) && d > SIGIL.reach ? SIGIL.reach / d : 1;
    const at = this.clampToArena(Number.isFinite(x) ? p.x + (x - p.x) * k : p.x, Number.isFinite(z) ? p.z + (z - p.z) * k : p.z, 0.5);
    return [r2(at.x), r2(at.z)];
  },
  castSigil(slot, def, x, z, a, dmg, range, say) {
    const p = this.player, at = this.sigilAt(x, z);
    this.sigilPulse(slot, dmg, at);
    p.sigil = { slot, dmg, pts: [at], until: this.time + SIGIL.lasts, hit: {}, el: def.element || 'arcane' };
    p.sigRe = { slot, until: this.time + SIGIL.lasts, sigil: true };
    say('mark', { tx: at[0], tz: at[1], n: 1, el: p.sigil.el });
  },
  /** The next press: another sigil where you aim; the third closes the triangle. */
  sigilNext(slot, x, z) {
    const p = this.player, S = p.sigil;
    if (!S) { p.sigRe = null; return false; }
    const at = this.sigilAt(x, z);
    S.pts.push(at);
    this.sigilPulse(slot, S.dmg, at);
    if (S.pts.length < 3) {
      p.sigRe = { slot, until: S.until, sigil: true };
      this.emit('sig', { k: 'mark', slot, sig: 'sigil', x: p.x, z: p.z, tx: at[0], tz: at[1], n: S.pts.length, pts: S.pts, el: S.el });
      return true;
    }
    // the third: closed
    p.sigil = null; p.sigRe = null;
    const [A, B, C] = S.pts, small = triArea(A, B, C) < SIGIL.small;
    const cx = (A[0] + B[0] + C[0]) / 3, cz = (A[1] + B[1] + C[1]) / 3;
    let n = 0;
    const more = this.pathClose(slot, S.pts, cx, cz, small); // (2.43.0) sim/pathkit.js
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const inside = small ? dist(e.x, e.z, cx, cz) <= SIGIL.burst + e.radius : inTriangle(e.x, e.z, A, B, C) || [[A, B], [B, C], [C, A]].some(([u, v]) => segDist(e.x, e.z, u[0], u[1], v[0], v[1]) <= e.radius);
      if (!inside) continue;
      this.hitEnemy(e, S.dmg * more, { source: slot, heavy: true });
      if (!e.dead && !e.def.boss && !e.def.dummy && this.evoOn(slot, 'binding')) { e.slowT = Math.max(e.slowT || 0, MAGE_UP.bind); e.slow = Math.max(e.slow || 0, 0.95); if (this.lightSlow) this.lightSlow(e); } // (2.13.3) Binding (2nd Job): held where it stands
      n++;
    }
    if (!small) p.sigilWalls = { slot, dmg: S.dmg, pts: S.pts, until: this.time + SIGIL.walls, hit: {}, el: S.el };
    if (!small && this.evoOn(slot, 'glyph')) p.sigilGlyph = { slot, dmg: S.dmg, pts: S.pts, until: this.time + MAGE_UP.glyph, next: this.time + MAGE_UP.glyphEvery, el: S.el }; // (2.13.3) Living Glyph (3rd Job)
    this.emit('sig', { k: 'close', slot, sig: 'sigil', x: cx, z: cz, pts: S.pts, small, radius: small ? SIGIL.burst : undefined, n, el: S.el });
    return true;
  },
  /** Each step: the line (two sigils) and the burning edges (a closed triangle) strike what crosses them, each enemy once a second; a sigil left open too long fades. */
  sigilTick() {
    const p = this.player;
    if (!p) return;
    const S = p.sigil;
    if (S) {
      if (p.dead || this.time > S.until) { p.sigil = null; if (p.sigRe && p.sigRe.sigil) p.sigRe = null; this.emit('sig', { k: 'fade', slot: S.slot, sig: 'sigil', x: p.x, z: p.z }); }
      else if (S.pts.length === 2) this.sigilStrike(S, [[S.pts[0], S.pts[1]]], SIGIL.lineShare);
    }
    const G = p.sigilGlyph;
    if (G) { // (2.13.3) Living Glyph: the triangle stays, pulsing through everything inside
      if (p.dead || this.time > G.until) p.sigilGlyph = undefined;
      else if (this.time >= G.next) {
        G.next = this.time + MAGE_UP.glyphEvery;
        const [A, B, C] = G.pts;
        for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && inTriangle(e.x, e.z, A, B, C)) this.hitEnemy(e, G.dmg * MAGE_UP.glyphShare, { source: G.slot });
        this.emit('sig', { k: 'glyph', slot: G.slot, sig: 'sigil', x: (A[0] + B[0] + C[0]) / 3, z: (A[1] + B[1] + C[1]) / 3, pts: G.pts, el: G.el });
      }
    }
    const W = p.sigilWalls;
    if (W) {
      if (this.time > W.until) p.sigilWalls = undefined;
      else { const [A, B, C] = W.pts; this.pathWalls(W); this.sigilStrike(W, [[A, B], [B, C], [C, A]], SIGIL.wallShare); }
    }
  },
  /** A sigil as it is set: a pulse round where it lands. */
  sigilPulse(slot, dmg, [x, z]) {
    if (!(SIGIL.pulseShare > 0)) return;
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, x, z) <= SIGIL.pulse + e.radius) this.hitEnemy(e, dmg * SIGIL.pulseShare, { source: slot });
  },
  sigilStrike(S, segs, share) {
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || (S.hit[e.id] ?? -99) + SIGIL.every > this.time) continue;
      if (!segs.some(([u, v]) => segDist(e.x, e.z, u[0], u[1], v[0], v[1]) <= SIGIL.width / 2 + e.radius)) continue;
      S.hit[e.id] = this.time;
      this.hitEnemy(e, S.dmg * share, { source: S.slot });
    }
  },
};
