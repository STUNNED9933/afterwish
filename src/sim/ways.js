// (2.77.4) Hidden ways: two rings of pale light on one map; step into one and you come out of the other. Ko Ko, 28 December 2026: "could we have a small local teleportal like hidden portals from maplestory that
// players can walk through, and is used during the tutorials in wishkeep that need a lot of walking (especially in wishkeep wish is planned to be a huge map)".
import { dHypot } from './dmath.js';
export const WAY_R = 0.95;
/** Per map: pairs of [x, z] ends. */
export const WAYS = {
  // by the road from Haven, and by the road to the Verge: both come out beside the Hearth
  wishkeep: [[[-54, 4.5], [3.2, 6.2]], [[37.6, -35.4], [6.4, -4.6]]],
};
/** Both ends of every way on a map: { id, x, z, tx, tz, to }. */
export function waysOf(mapId) {
  return (WAYS[mapId] || []).flatMap(([a, b], i) => [{ id: `${i}a`, to: `${i}b`, x: a[0], z: a[1], tx: b[0], tz: b[1] }, { id: `${i}b`, to: `${i}a`, x: b[0], z: b[1], tx: a[0], tz: a[1] }]);
}
export const wayMethods = {
  /** (stepPlayer) through, if this hero has stepped into one; the end they come out of waits until they have stepped off it. */
  wayTick() {
    const p = this.player, W = this.map && this.map.ways; if (!W || !W.length || p.dead) return;
    const at = W.find((w) => dHypot(w.x - p.x, w.z - p.z) < WAY_R);
    if (!at) { if (p.wayIn && !W.some((w) => w.id === p.wayIn && dHypot(w.x - p.x, w.z - p.z) < WAY_R + 0.5)) p.wayIn = null; return; }
    if (p.wayIn === at.id || (this.tide && this.tide.state === 'on')) return; // (not in the middle of a Night: her place is by the Hearth)
    const x = p.x, z = p.z; p.wayIn = at.to; p.x = p.px = at.tx; p.z = p.pz = at.tz; p.moveTarget = null; p.dash = null; p.leap = null;
    this.emit('way', { x: p.x, z: p.z, fx: x, fz: z, pid: this.cur ? this.cur.pid : 0 });
  },
};
