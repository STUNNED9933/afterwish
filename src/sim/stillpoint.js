// (2.54.0) Dimension Step (V), as a tool for clearing the land. Ko Ko, 25 December 2026: "V skill should not be a cheat button to cut short boss fights by 30 seconds
// or so, and ignore the boss mechanics. it should be a farming tool, perhaps it can have 2 modes, 1 that spawns attacks on enemies automatically or a summon that damages
// all nearby enemies".
//
// You take one step out of time, and the moment you left stays behind: a still point, where the strings meet. It fights by itself for as long as it lasts, and time goes
// on for everyone, you included. Pressed again, it changes how:
//   Follow   it keeps at your shoulder and strikes the nearest few, again and again
//   Hold     it is tied down where you aim and strikes everything round it there: one camp is its, while you clear the next
// Two strikes fell anything ordinary, on any tier. A boss hardly feels it (a second of your damage in its whole life), is never held by it, and nothing of a boss's fight
// can be skipped with it. The gauge fills as it did, but not while the point is out; the Loom's Skeins make it last longer (loom.js STEP).
//
// It is kept on the hero (player.still: { x, z, hold, left, next, swap, r }), so it comes along from map to map. Methods of the World, mixed in at the end of world.js.
import { dCos, dSin, dHypot } from './dmath.js';
import { STEP, stepSecs, stepHas } from './loom.js';

export const STILL = {
  every: 1.5, // seconds between its strikes
  follow: { r: 9, n: 6 }, hold: { r: 10, n: 14, reach: 16 }, // how far it strikes from itself, and how many; how far off it can be set down
  mob: 0.55, elite: 0.15, // of an ordinary enemy's health, or an elite's or a Storied one's, a strike
  boss: 0.03, // seconds of your measured boss damage, a strike
  more: { reach: 2, all: 3, allN: 8 }, // the Loom's levels: metres further at 20, further still at 50 and as many more struck
  slow: 0.3, twice: 0.4, twiceIn: 0.3, swap: 0.5,
};
/** How far it reaches and how many it strikes, by the Step's level. */
export function stillReach(lv, hold) {
  const W = hold ? STILL.hold : STILL.follow;
  return { r: W.r + (stepHas(lv, 'reach') ? STILL.more.reach : 0) + (stepHas(lv, 'all') ? STILL.more.all : 0), n: W.n + (stepHas(lv, 'all') ? STILL.more.allN : 0) };
}
/** One carried from another map (the server moves a hero between copies): only its time. */
export function cleanStill(raw) {
  const left = raw && Number(raw.left);
  return left > 0 ? { x: null, z: null, hold: false, left: Math.min(STEP.cap * 1.25, left), next: 1, swap: 0, r: STILL.follow.r } : null;
}

/** Every still point in the world: as the server tells it (net/sync.js), or this world's own heroes'. */
export const stillPoints = (world) => world.stillPoints || (world.heroes || []).filter((h) => h.player.still && h.player.still.x != null).map((h) => ({ pid: h.pid, ...h.player.still }));

export const stillMethods = {
  stillCall() {
    const p = this.player, pat = (this.mods && this.mods.patterns) || {};
    p.still = { x: p.x, z: p.z, hold: false, left: stepSecs(p.stepLv) * (pat.kindle === 4 ? 1.25 : 1), next: 0.4, swap: STILL.swap, r: stillReach(p.stepLv, false).r };
    if (stepHas(p.stepLv, 'after')) p.afterT = 4; // (1.11) Afterstep
    // (Act IV) Shared: a quarter of a gauge to every ally near
    if (stepHas(p.stepLv, 'shared')) for (const h of this.mates()) if (h.player !== p && !h.player.dead && dHypot(h.player.x - p.x, h.player.z - p.z) <= 20) h.player.limit = Math.min(100, (h.player.limit || 0) + 25);
    this.emit('stillCall', { x: p.x, z: p.z, secs: Math.round(p.still.left), hero: this.cur.pid });
  },
  /** V again while it is out: set down where you aim, or taken along again. */
  stillSwap(x, z) {
    const p = this.player, S = p.still;
    if (S.swap > 0 || p.dead) return;
    S.swap = STILL.swap;
    S.hold = !S.hold;
    if (S.hold) {
      const tx = Number.isFinite(x) ? x : p.x, tz = Number.isFinite(z) ? z : p.z, d = dHypot(tx - p.x, tz - p.z) || 1, k = Math.min(1, STILL.hold.reach / d), at = this.clampToArena(p.x + (tx - p.x) * k, p.z + (tz - p.z) * k, 0.5);
      S.x = at.x; S.z = at.z;
    }
    S.r = stillReach(p.stepLv, S.hold).r;
    this.emit('stillSwap', { x: S.hold ? S.x : p.x, z: S.hold ? S.z : p.z, hold: S.hold, r: S.r, hero: this.cur.pid });
  },
  stepStillPoint(dt) {
    const p = this.player, S = p.still;
    if (this.map && this.map.safe) { S.x = null; return; } // (its time waits for you in a town)
    if (S.x == null) { S.x = p.x; S.z = p.z; S.hold = false; S.r = stillReach(p.stepLv, false).r; }
    if ((S.left -= dt) <= 0) {
      this.emit('stillGone', { x: S.x, z: S.z, hero: this.cur.pid });
      p.still = null;
      if (stepHas(p.stepLv, 'breath')) p.limit = Math.max(p.limit || 0, 25); // (Act IV) Held Breath
      return;
    }
    if (S.swap > 0) S.swap -= dt;
    if (!S.hold) { // at your shoulder, a little behind
      const k = Math.min(1, dt * 5), f = p.facing || 0;
      S.x += (p.x - dCos(f) * 1.7 - S.x) * k; S.z += (p.z - dSin(f) * 1.7 - S.z) * k;
    }
    if (S.again > 0 && (S.again -= dt) <= 0) this.stillStrike(STILL.twice);
    if ((S.next -= dt) > 0 || p.dead) return;
    S.next = this.stillStrike(1) ? STILL.every : 0.25; // (nothing in reach: it looks again soon)
    if (S.next > 1 && stepHas(p.stepLv, 'twice')) S.again = STILL.twiceIn; // (1.11) Twice
  },
  stillStrike(share) {
    const p = this.player, S = p.still, W = stillReach(p.stepLv, S.hold), near = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally || e.tide || e.lairHold || e.offerT > 0) continue;
      const d = dHypot(e.x - S.x, e.z - S.z) - (e.radius || 0);
      if (d <= W.r) near.push([d, e]);
    }
    if (!near.length) return false;
    near.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    const pts = [], rate = Math.max(p.bossDps || 0, p.dps || 0, this.nmDpsGuess(p)), held = stepHas(p.stepLv, 'held');
    for (const [, e] of near.slice(0, W.n)) {
      pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
      const boss = e.def.boss || e.def.dummy;
      if (held && !boss) { e.slowT = Math.max(e.slowT || 0, 1.6); e.slow = Math.max(e.slow || 0, STILL.slow); }
      this.hitEnemy(e, Math.max(1, (boss ? rate * STILL.boss : e.maxHp * (e.elite || e.rare || e.remnant ? STILL.elite : STILL.mob)) * share), { source: 'limit', limit: true, canCrit: false, raw: true });
    }
    this.emit('stillStrike', { x: S.x, z: S.z, pts, hold: S.hold, again: share < 1 || undefined, hero: this.cur.pid });
    return true;
  },
};
