// (2.13.0) Launch and juggle: the Warrior's own. Ko Ko, 20 December 2026: "Please improve the remaining skills too",
// after "some skills should be able to cause unique effects" and "think outside the box". The Warrior's fantasy is
// weight (docs/design/kits-9-warrior.md): what he hits leaves the ground. A launched enemy hangs in the air, helpless
// (it cannot move or attack), and every blow that lands on it while it is up keeps it up a little longer and lands
// harder, up to a cap from the launch: hitting a foe as it falls is the combo (the side-on fighting games' juggle, and
// Dungeon Fighter's, done our way). A heavy blow (a Q finisher, an eruption) slams it back down, a thud round where it
// lands. Never a boss, a heavy foe or the dummy: those stagger as before.
//
// Launched by: Skyfall's landing, Q's Falling Slam (the Q string's third step, for a cone Q), Lunge's carried foe at
// the end of the thrust, and (3rd Job) Earthsplitter's eruption (sim/evolve.js).
//
// e.airT: seconds it stays up (the stun lasts as long); e.airCap: the latest it can be kept up to (time); the renderer
// lifts it while airT > 0 (sync.js sends airT).
import { dHypot } from './dmath.js';

export const AIR = { bonus: 0.15, keep: 0.18, cap: 2.4, thud: 2.6, thudShare: 0.4, thudStun: 0.35, rest: 3 };
// (2.15.4) rest: seconds after a launch's cap before the same foe can be launched afresh (was 1). With Q free for everyone
// a Falling Slam comes about every second, and a pack was kept in the air two thirds of the time: helpless but spread
// out and never walking into the cut (the Bulwark's farm fell from 103 to 60). Three seconds on the ground between
// juggles: a pack is up half the time, and she farms 103 again
/** Too heavy to lift. */
export const unliftable = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy || e.wyrmId || e.ally);

export const juggleMethods = {
  /** Throw `e` into the air for `secs`. Something too heavy staggers instead (half as long). Returns whether it flew. */
  launch(e, secs) {
    if (!e || e.dead || e.state === 'spawn') return false;
    if (unliftable(e)) { if (!e.def.boss && !e.def.dummy) this.stun(e, secs * 0.5); return false; }
    // a fresh launch sets how long it can be kept up; launched again inside that (a second Falling Slam), it stays up no
    // longer than the first allowed: no endless juggle
    const fresh = !(e.airCap != null && this.time < e.airCap + AIR.rest);
    if (fresh) e.airCap = this.time + AIR.cap;
    const t = Math.min(secs, Math.max(0.3, e.airCap - this.time));
    this.launching = true;
    try { this.stun(e, t); } finally { this.launching = false; }
    e.airT = Math.max(e.airT || 0, t);
    this.emit('air', { id: e.id, x: e.x, z: e.z, t: e.airT, launch: fresh || undefined });
    return true;
  },
  /** A blow on an enemy in the air (from hitEnemy): harder, and it stays up a little longer; a heavy blow slams it down. */
  juggleHit(e, opts) {
    if (!(e.airT > 0) || opts.dot || opts.thud) return 1;
    if (opts.heavy) {
      e.airT = 0; e.stunT = Math.min(e.stunT, AIR.thudStun);
      this.airThud = (this.airThud || []).concat([{ x: e.x, z: e.z, id: e.id }]);
      return 1 + AIR.bonus;
    }
    const add = Math.max(0, Math.min(AIR.keep, (e.airCap || 0) - this.time - e.airT));
    if (add > 0) { e.airT += add; e.stunT = Math.max(e.stunT, e.airT); }
    return 1 + AIR.bonus;
  },
  /** After a blow: a slammed enemy's thud strikes round where it lands (never itself again). */
  airThuds(source, dmg) {
    const list = this.airThud;
    if (!list || !list.length) return;
    this.airThud = null;
    for (const T of list) {
      for (const o of this.enemies) {
        if (o.dead || o.id === T.id || o.state === 'spawn') continue;
        if (dHypot(o.x - T.x, o.z - T.z) > AIR.thud + o.radius) continue;
        this.hitEnemy(o, dmg * AIR.thudShare, { source, thud: true });
        if (!o.dead && !unliftable(o)) this.stun(o, AIR.thudStun);
      }
      this.emit('air', { id: T.id, x: T.x, z: T.z, t: 0, thud: true });
    }
  },
};
