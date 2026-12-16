// (1.78) The parry, made worth it, and Techniques. Ko Ko, 11 December 2026: "parrying is not a key combat mechanic yet
// as it is not very satisfying or fun right now, and is usually ignored by players often (understandably)". From the
// list he agreed on: "Techniques: one per Nightmare rank cleared, on a tree that can't be filled" (the parry first).
//
// The parry (for everyone, from the start):
//   Riposte   a blow parried is answered at once: the one who struck takes 150% of your Q (250% on a perfect parry,
//             which always crits). A shot parried flies back as before.
//   Momentum  every parry gives a stack (a perfect one, two), up to 3, for 6 seconds: each makes your skills strike
//             8% harder. A parry renews it. It is shown beside the parry key.
//   Posture   a boss's guard breaks one parry sooner (a parry counts 2, a perfect one 3).
//
// Techniques: a point for every Nightmare rank you clear (beat a Nightmare boss at a rank you have not beaten one at
// before; each rank counts once). Eight tiers of two; one technique from each tier, so no tree is ever full (P4). Tier
// N needs N points. A pick can be changed out of a fight, for nothing.
import { dHypot, dLog2 } from './dmath.js';
import { CONFIG } from '../config.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
export const PARRY2 = { riposte: 1.5, perfect: 2.5, momentumMax: 3, momentumPer: 0.08, momentumSecs: 6, posture: 1 };

/** A Nightmare boss's rank (as its crest shows it: ui/nmrank.js). */
export const nmRankOf = (mult) => Math.max(1, Math.round(dLog2(Math.max(1, mult)) * 3.0102999566398120));

export const TECH_TIERS = [
  [{ id: 'chain', name: 'Riposte Chain', text: 'Your riposte leaps on to up to 2 more enemies within 6 m (50%).' },
   { id: 'iron', name: 'Iron Riposte', text: 'Your riposte stuns its target for a second (a boss is slowed) and breaks a boss\'s guard one parry sooner still.' }],
  [{ id: 'mastery', name: 'Momentum Mastery', text: 'Momentum holds up to 5 stacks.' },
   { id: 'long', name: 'Long Momentum', text: 'Momentum lasts 12 seconds.' }],
  [{ id: 'deflect', name: 'Deflection', text: 'Parrying a shot turns back every enemy shot within 6 m of you too.' },
   { id: 'catch', name: 'Arrow Catch', text: 'A shot you parry flies back twice as hard.' }],
  [{ id: 'shadow', name: 'Shadow Step', text: 'Rolling through a blow counts as a parry for Momentum.' },
   { id: 'tempo', name: 'Tempo', text: 'Every parry, not only a perfect one, brings your skills a second closer.' }],
  [{ id: 'breaker', name: 'Breaker', text: "A boss's guard breaks one parry sooner." },
   { id: 'exploit', name: 'Exploit', text: 'An enemy whose guard you broke (stunned) takes 25% more from you.' }],
  [{ id: 'wide', name: 'Wide Guard', text: 'Your parry stays up 25% longer.' },
   { id: 'precise', name: 'Precise Guard', text: 'The perfect window is 40% wider.' }],
  [{ id: 'retaliate', name: 'Retaliation', text: 'Your riposte strikes everything within 4 m of you.' },
   { id: 'execute', name: 'Executioner', text: 'Your riposte deals twice as much to an enemy below 30% of its health.' }],
  [{ id: 'release', name: 'Release', text: 'At full Momentum, your next skill spends all of it to strike 60% harder (instead of the stacks).' },
   { id: 'secondwind', name: 'Second Wind', text: 'A perfect parry heals 6% more of your health and shakes off slows.' }],
];
export const TECH_BY_ID = Object.fromEntries(TECH_TIERS.flat().map((t, i) => [t.id, { ...t, tier: Math.floor(i / 2) }]));
/** Points: one for every Nightmare rank cleared. */
// (2.5.0) none while Nightmare is off (CONFIG.NIGHTMARE_ON): the ranks cleared stay in the save
export const techPoints = (p) => (CONFIG.NIGHTMARE_ON && p && Array.isArray(p.nmRanks) ? p.nmRanks.length : 0);
/** Is this technique taken (and its tier open)? */
export const hasTech = (p, id) => { const T = TECH_BY_ID[id]; return !!T && !!p && !!p.tech && p.tech[T.tier] === id && techPoints(p) >= T.tier + 1; };
export function cleanTech(t) {
  const out = {};
  if (!t || typeof t !== 'object') return out;
  for (let i = 0; i < TECH_TIERS.length; i++) if (t[i] && TECH_TIERS[i].some((x) => x.id === t[i])) out[i] = t[i];
  return out;
}
export const cleanRanks = (r) => (Array.isArray(r) ? [...new Set(r.map((n) => Math.floor(Number(n) || 0)).filter((n) => n > 0 && n < 1000))].sort((a, b) => a - b).slice(0, 200) : []);

export const techMethods = {
  /** (recalcMods) what the techniques change on the mods. */
  techMods(m) {
    const p = this.player;
    if (hasTech(p, 'wide')) m.parryWindow *= 1.25;
    m.perfectWin = hasTech(p, 'precise') ? 1.4 : 1;
  },
  /** A Nightmare boss fell to this hero: its rank, cleared (a new one is a Technique point). */
  techCleared(e) {
    const p = this.player;
    if (!(e.nmMult > 0)) return;
    const r = nmRankOf(e.nmMult), L = p.nmRanks || (p.nmRanks = []);
    if (L.includes(r)) return;
    L.push(r); L.sort((a, b) => a - b);
    this.emit('techPoint', { rank: r, points: L.length, x: p.x, z: p.z });
  },
  /** (command) take a technique: one in each tier, the tier open. Out of a fight only. */
  techPick(tier, id) {
    const p = this.player, T = TECH_BY_ID[id];
    if (!T || T.tier !== tier || techPoints(p) < tier + 1) return;
    if (p.combatAt && this.time - p.combatAt < 3) { this.emit('techNo', { why: 'Not in a fight.' }); return; }
    p.tech = Object.assign({}, p.tech, { [tier]: id });
    this.recalcStats();
    this.emit('techPicked', { tier, id, name: T.name });
  },

  /** (hitPlayer) a blow parried. `src`: who struck (a melee blow), `proj`: the shot (or null). */
  parry2(src, proj, perfect) {
    const p = this.player;
    this.techMomentum(perfect ? 2 : 1);
    if (hasTech(p, 'tempo') && !perfect) for (const k in p.cd) this.cdShave(k, 1);
    if (hasTech(p, 'secondwind') && perfect) { this.healPlayer(p.stats.maxHp * 0.06, true); p.slowT = 0; }
    if (proj) {
      if (hasTech(p, 'catch')) proj.dmg *= 2;
      if (hasTech(p, 'deflect')) {
        for (const o of this.projectiles) {
          if (o === proj || o.owner !== 'enemy' || o.dead || o.reflected || dist(o.x, o.z, p.x, p.z) > 6) continue;
          o.vx = -o.vx * 1.5; o.vz = -o.vz * 1.5; o.owner = 'player'; o.reflected = true; o.pid = this.cur.pid; o.life = 3;
          o.dmg = o.dmg * 2.5 + p.stats.ad;
        }
        this.emit('reflect', { x: p.x, z: p.z });
      }
      return;
    }
    if (!src || src.dead) return;
    // the riposte
    let dmg = this.job3Dmg ? this.job3Dmg('q') : p.stats.ad * 2;
    dmg *= perfect ? PARRY2.perfect : PARRY2.riposte;
    const exec = (e) => (hasTech(p, 'execute') && e.hp < e.maxHp * 0.3 ? 2 : 1);
    this.hitEnemy(src, dmg * exec(src), { source: 'riposte', forceCrit: !!perfect, canCrit: true });
    if (hasTech(p, 'iron') && !src.dead) { if (!src.def.boss && !src.def.heavy) this.stun(src, 1); else this.addPosture(src, 1, false); }
    const others = [];
    if (hasTech(p, 'chain')) for (const o of this.job3Near(src.x, src.z, 6, src).slice(0, 2)) { this.hitEnemy(o, dmg * 0.5 * exec(o), { source: 'riposte' }); others.push([Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10]); }
    if (hasTech(p, 'retaliate')) for (const o of this.job3Near(p.x, p.z, 4, src)) this.hitEnemy(o, dmg * exec(o), { source: 'riposte' });
    if (src.dead) this.twistRiposte(src); // (1.80) a quest's "finish N with a riposte"
    this.emit('parryRiposte', { id: src.id, x: src.x, z: src.z, fx: p.x, fz: p.z, perfect: !!perfect, pts: others, wide: hasTech(p, 'retaliate') });
  },
  /** How much more a parry breaks a guard, now. */
  postureMore() {
    const p = this.player;
    return PARRY2.posture + (hasTech(p, 'breaker') ? 1 : 0) + (hasTech(p, 'iron') ? 0 : 0);
  },
  techMomentum(n) {
    const p = this.player, max = hasTech(p, 'mastery') ? 5 : PARRY2.momentumMax;
    p.momentum = Math.min(max, (p.momentumT > 0 ? p.momentum || 0 : 0) + n);
    p.momentumT = hasTech(p, 'long') ? 12 : PARRY2.momentumSecs;
    this.emit('momentum', { n: p.momentum, max, x: p.x, z: p.z });
  },
  /** (castAbility, before the cast) at full Momentum, with Release: the next skill spends it all. Returns what to give back if it doesn't go off. */
  techRelease() {
    const p = this.player;
    if (!hasTech(p, 'release') || !(p.momentumT > 0)) return null;
    const max = hasTech(p, 'mastery') ? 5 : PARRY2.momentumMax;
    if ((p.momentum || 0) < max) return null;
    return { m: p.momentum, t: p.momentumT };
  },
  /** (hitEnemy, before the crit roll) Momentum and Release, and Exploit. Returns a multiplier. */
  techBefore(e, opts) {
    const p = this.player;
    let k = 1;
    const skill = opts.source && opts.source !== 'basic' && opts.source !== 'riposte' && !opts.dot && !opts.chainEcho;
    if (skill && p.release != null && p.release === this.castSeq) k *= 1.6;
    else if (skill && p.momentumT > 0 && p.momentum > 0) k *= 1 + PARRY2.momentumPer * p.momentum;
    if (e.state === 'stunned' && hasTech(p, 'exploit')) k *= 1.25;
    return k;
  },
  techStep(dt) {
    const p = this.player;
    if (p.momentumT > 0) { p.momentumT -= dt; if (p.momentumT <= 0) { p.momentum = 0; this.emit('momentum', { n: 0, max: 0, x: p.x, z: p.z }); } }
  },
};
