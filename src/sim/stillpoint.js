// Dimension Step (V), a tool for clearing the land, in two modes (`stepMode` on the hero).
// (2.62.0) Ko Ko, 26 December 2026: "dimension step follow should not be a tool for afk farming, instead it should hit in a wide area when any attack is done with a longer
// cooldown, thus boosting farming speed. if the mode is in the first mode, the skill will not have a cooldown and just trigger every few seconds when an attack is done. if it
// is in another mode, it should be a normal cooldown skill, dealing a continuous damage in 1 area for a period. The selection of the mode can be done ... mid battle."
//
//   Echo    nothing to press. A blow of the hero's own that lands is answered, every few seconds: the moment it landed in strikes again, wide, round the enemy it found.
//           Nothing answers a hero who does nothing.
//   Still   V sets a still point down where you aim. It strikes everything round it, again and again, until it goes out; then the cooldown, counted from the press.
//
// (2.54.0: one still point that followed the hero and fought by itself for 45 to 120 seconds; before that, a stopped moment.) A boss feels little of either, and nothing of a
// boss's fight can be skipped with them. The Loom's Skeins make Echo answer sooner and Still stay longer (loom.js STEP). Methods of the World, mixed in at the end of world.js.
import { dHypot } from './dmath.js';
import { STEP, stepSecs, stepHas, echoSecs } from './loom.js';

export const STILL = {
  // (2.77.3) Ko Ko, 28 December 2026: "dimension step does %hp dmg for mobs. instead it be dealing normal dmg, which is what makes it good for mobbing (the other form can be for bossing or helping players finish
  // of mobs they can't barely can't 1 hit with their q yet to get more farming efficiency)". It took 60% and 40% of an ordinary enemy's health, whoever was behind it. Now a blow is worth so many seconds of the
  // hero's own damage (`foe`), the same to everything it finds: at its level Echo about fells an ordinary enemy (tools: 0.5 to 1.9 of one, the twelve paths), and it grows as the hero does. Still is the other
  // one: it finishes what is nearly down (`finish`), and it wears a boss.
  echo: { r: 8, n: 8, foe: 0.6, boss: 0.1 }, // how far round the enemy struck, how many; seconds of your damage to anything; to a boss
  set: { every: 1, r: 10, n: 14, reach: 16, foe: 0.35, boss: 0.08, finish: 0.15 }, // `reach`: how far off it can be set down
  more: { reach: 2, all: 3, allN: 8 }, // the Loom's levels: metres further at 20, further still at 50 and as many more struck
  slow: 0.3, twice: 0.4, twiceIn: 0.3,
};
export const STEP_MODES = ['echo', 'still'];
export const stepModeOf = (p) => (p && p.stepMode === 'still' ? 'still' : 'echo');
/** How far it reaches and how many it strikes, by the Step's level. `set`: Still (else Echo). */
export function stillReach(lv, set) {
  const W = set ? STILL.set : STILL.echo;
  return { r: W.r + (stepHas(lv, 'reach') ? STILL.more.reach : 0) + (stepHas(lv, 'all') ? STILL.more.all : 0), n: W.n + (stepHas(lv, 'all') ? STILL.more.allN : 0) };
}

/** Every still point in the world: as the server tells it (net/sync.js), or this world's own heroes'. */
export const stillPoints = (world) => world.stillPoints || (world.heroes || []).filter((h) => h.player.still && h.player.still.x != null).map((h) => ({ pid: h.pid, ...h.player.still }));

export const stillMethods = {
  /** The other mode, or the one named. Any time, a fight included; a still point that is out goes out with it. */
  setStepMode(mode) {
    const p = this.player, to = STEP_MODES.includes(mode) ? mode : stepModeOf(p) === 'echo' ? 'still' : 'echo';
    if (!this.limitOpen() || to === stepModeOf(p)) return;
    p.stepMode = to;
    if (p.still) { this.emit('stillGone', { x: p.still.x, z: p.still.z, hero: this.cur.pid }); p.still = null; }
    p.echoT = Math.max(p.echoT || 0, 1);
    this.emit('stepMode', { mode: to, x: p.x, z: p.z, hero: this.cur.pid });
  },
  /** Still: set down where you aim. */
  stillCall(x, z) {
    const p = this.player, pat = (this.mods && this.mods.patterns) || {}, tx = Number.isFinite(x) ? x : p.x, tz = Number.isFinite(z) ? z : p.z, d = dHypot(tx - p.x, tz - p.z) || 1, k = Math.min(1, STILL.set.reach / d);
    const at = this.clampToArena(p.x + (tx - p.x) * k, p.z + (tz - p.z) * k, 0.5);
    p.still = { x: at.x, z: at.z, hold: true, left: stepSecs(p.stepLv) * (pat.kindle === 4 ? 1.25 : 1), next: 0.3, r: stillReach(p.stepLv, true).r };
    if (stepHas(p.stepLv, 'after')) p.afterT = 4; // (1.11) Afterstep
    // (Act IV) Shared: a quarter of its cooldown off every ally's near
    if (stepHas(p.stepLv, 'shared')) for (const h of this.mates()) if (h.player !== p && !h.player.dead && dHypot(h.player.x - p.x, h.player.z - p.z) <= 20) h.player.limit = Math.min(100, (h.player.limit || 0) + 25);
    this.emit('stillCall', { x: at.x, z: at.z, r: p.still.r, secs: Math.round(p.still.left), hero: this.cur.pid });
  },
  stepStillPoint(dt) {
    const p = this.player, S = p.still;
    if ((S.left -= dt) <= 0) {
      this.emit('stillGone', { x: S.x, z: S.z, hero: this.cur.pid });
      p.still = null;
      if (stepHas(p.stepLv, 'breath')) p.limit = Math.min(100, (p.limit || 0) + 25); // (Act IV) Held Breath
      return;
    }
    if (S.again > 0 && (S.again -= dt) <= 0) this.stepStrike(S.x, S.z, true, STILL.twice);
    if ((S.next -= dt) > 0) return;
    S.next = STILL.set.every;
    if (this.stepStrike(S.x, S.z, true, 1) && stepHas(p.stepLv, 'twice')) S.again = STILL.twiceIn; // (1.11) Twice
  },
  /** Echo: a blow of the hero's own has landed on `e` (hitEnemy). It is answered at the next step, not inside the blow. */
  echoHeard(e) {
    const p = this.player;
    p.echoT = echoSecs(p.stepLv); p.echoAt = { x: e.x, z: e.z, in: 0.12, share: 1 };
  },
  stepEcho(dt) {
    const p = this.player, E = p.echoAt;
    if (p.echoT > 0) p.echoT = Math.max(0, p.echoT - dt);
    if (!E || (E.in -= dt) > 0) return;
    p.echoAt = null;
    if (p.dead || stepModeOf(p) !== 'echo') return;
    this.stepStrike(E.x, E.z, false, E.share);
    if (E.share === 1 && stepHas(p.stepLv, 'twice')) p.echoAt = { x: E.x, z: E.z, in: STILL.twiceIn, share: STILL.twice };
  },
  stepStrike(x, z, set, share) {
    const p = this.player, W = stillReach(p.stepLv, set), K = set ? STILL.set : STILL.echo, near = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally || e.tide || e.lairHold || e.offerT > 0) continue;
      const d = dHypot(e.x - x, e.z - z) - (e.radius || 0);
      if (d <= W.r) near.push([d, e]);
    }
    if (!near.length) return false;
    near.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    const pts = [], rate = Math.max(p.bossDps || 0, p.dps || 0, this.nmDpsGuess(p)), held = stepHas(p.stepLv, 'held'), four = !set && this.mods && this.mods.patterns && this.mods.patterns.kindle === 4 ? 1.25 : 1;
    for (const [, e] of near.slice(0, W.n)) {
      pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
      const boss = e.def.boss || e.def.dummy;
      if (held && !boss) { e.slowT = Math.max(e.slowT || 0, 1.6); e.slow = Math.max(e.slow || 0, STILL.slow); }
      this.hitEnemy(e, Math.max(1, K.finish && !boss && !(e.elite || e.rare || e.remnant) && e.hp <= e.maxHp * K.finish ? e.hp + 1 : rate * (boss ? K.boss : K.foe) * share * four), { source: 'limit', limit: true, canCrit: false, raw: true });
    }
    this.emit('stillStrike', { x, z, r: W.r, pts, hold: set, again: share < 1 || undefined, hero: this.cur.pid });
    return true;
  },
};
