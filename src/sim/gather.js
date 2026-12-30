/**
 * (2.106.0) Bringing scattered enemies together. Ko Ko, 30 December 2026: "can you make sure all classes have at least a
 * decent grouping skill or some other skill so they can clear sword comfortably? with how the mobs are scattered it will
 * be annoying to clear each map without such help."
 *
 * Every path has one skill, back within 14 seconds, that brings most of a scattered crowd to one spot, each in its own
 * way. How far it DRAWS is wider than how far it STRIKES: nobody's damage went up for this. What is too heavy to lift
 * (a boss, a brute) stays where it is. tools/gather.mjs measures them; test/gather.test.mjs keeps them.
 */
import { dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const GATHER = {
  shadowdancer: { slot: 'b1', haul: 1.7, keep: 1.5 }, //  Hanging Blades: coming home, each blade brings what it cut (metres to either side; how near her it lets go)
  corsair: { slot: 'b2' }, //                             Chain Shot: the chain snaps tight, and they are pulled to the first
  grovekeeper: { slot: 'z', near: 6.5 }, //               Briar Wall: it closes on its middle
  sharpshooter: { slot: 'x' }, //                         Dragonline: the chain is flung wider (wyrmwork.js, line.width)
  samurai: { slot: 'b1', r: 7.5 }, //                     Waiting Blade: the ground leans toward the blade
  berserker: { slot: 'x', r: 7.5 }, //                    Chain Axe: the chain goes round them as it lands
  frostbinder: { slot: 'b2', r: 7.5 }, //                 Icejaw: the jaws open wider than they bite
  whalesinger: { slot: 'b1', r: 7.5, speed: 6 }, //       Deep Call: the pool pulls from further off
  soulstitcher: { slot: 'x', r: 7.5 }, //                 Cat's Cradle: closing, its threads reach out
  dawnwing: { slot: 'b2', r: 8 }, //                      Lark's Rise: her wings beat inward first
  assassin: { slot: 'x', r: 8.5 }, //                     Whirl of Blades: the turn drags them in
  windrunner: { slot: 'b2' }, bulwark: { slot: 'c' }, pyromancer: { slot: 'b2' }, leymage: { slot: 'z' }, // (as they were: Crosswind, Vault, Backdraft, Ley Well)
};

export const gatherMethods = {
  /** Everything within `r` of a spot is dragged to it, and set down in a loose knot. Returns how many came. */
  drawIn(x, z, r, slot, { stop = 0.15, but = null, speed = 0, look = true } = {}) {
    const pts = []; let i = 0;
    for (const e of this.sigRingFoes(x, z, r)) {
      if (e === but || e.dead || unliftable(e)) continue;
      const q = i * 2.4, w = 0.5 + Math.min(1.3, 0.16 * i); i++;
      if (pts.length < 16) pts.push([r2(e.x), r2(e.z)]);
      this.dragTo(e, x + dCos(q) * w, z + dSin(q) * w, stop, slot, speed);
    }
    if (look && pts.length) this.emit('sig', { k: 'draw', slot, sig: 'gather2', x: r2(x), z: r2(z), r, pts });
    return i;
  },
  /** One enemy dragged to a spot (signature.js stepSigPulled carries it there). */
  dragTo(e, tx, tz, stop, slot, speed = 0) {
    this.stun(e, 0.2 + dist(e.x, e.z, tx, tz) / 26); e.kx = e.kz = 0;
    this.sigPulled = (this.sigPulled || []).filter((T) => T.id !== e.id); // (the last hand on it is the one that has it)
    this.sigPulled.push({ id: e.id, pid: this.cur.pid, slot, tx, tz, stop, ...(speed ? { speed } : {}) });
  },
  /** (signature.js, 'returning') a blade on its way home: what it has cut, or passes close by, comes with it. */
  bladeHaul(pr, hp, dx, dz) {
    const G = GATHER.shadowdancer;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally || unliftable(e)) continue;
      if (e.haulT > this.time ? e.haulBy !== pr.id : dist(e.x, e.z, pr.x, pr.z) > G.haul + e.radius) continue;
      if (dist(e.x, e.z, hp.x, hp.z) <= G.keep + e.radius) continue;
      if (!(e.haulT > this.time)) this.emit('sig', { k: 'hook', slot: pr.slot, sig: 'returning', x: r2(e.x), z: r2(e.z) });
      e.haulT = this.time + 0.06; e.haulBy = pr.id; this.stun(e, 0.3); e.kx = e.kz = 0;
      const to = this.clampToArena(e.x + dx, e.z + dz, e.radius); e.x = to.x; e.z = to.z;
    }
  },
};
