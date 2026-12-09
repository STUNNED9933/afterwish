// (1.55) Chain reactions.
//
// Ko Ko, 9 December 2026: "i am heavily invested in chain effect skills as it makes the combat experience so much more
// fun and interesting", and his own example: "when enemy has circling wyrm around them, hitting with another ability
// makes chain reaction, with bigger effects when the skill is deadeye".
//
// The grammar (docs/design/skills-6-chain-reactions.md; studied from games built on it): one skill of a kit leaves a
// PRIMER on an enemy (a wyrm circling it, a burn, a frost, a wound), and each OTHER skill of that kit, striking a primed
// enemy, sets off its own REACTION: a different one for every skill, so the order you press them in is a choice. A
// reaction is its own event with its own name on the screen. Rules that keep it honest:
//   - a reaction's damage is a share of the hit that set it off (it grows with the build, and never by itself);
//   - one reaction per skill each `icd` seconds (a skill that hits many times, or many enemies, sets off one);
//   - what a reaction strikes cannot set off another (no loops), and a wyrm's own bites set off nothing;
//   - the kit's biggest skill has the biggest reaction.
//
// This file holds the table and the rails; each subclass's reactions are added to REACTIONS as they are built. The
// Sharpshooter's are the first.
import { dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const CHAIN = { icd: 1.0 };
/**
 * (1.57) A mark laid by one skill, for the others to set off (the Ley Mage's Ley Lance): `amp` is how much harder
 * her other skills strike what bears it. Ko Ko, 9 December 2026: "if a skill has lesser scalings on damage, let it
 * buff players or debuff enemies or some other cool effect (e.g laylance can mark enemies for chain effect as it does
 * less raw damage compared to q ...)".
 */
export const LEY_MARK = { slot: 'z', lasts: 8, amp: 0.15 };
/**
 * (1.58) Three more passives with a rule of their own, from the Skill Atlas (docs/design/skills-7-atlas-picks.md):
 *   Windrunner, Running Draw [129, movement that charges the next action]: every `run` metres run loads a charge (up to
 *     `max`); the next skill to land spends them, `per` harder for each, and takes `roll` seconds a charge off Evasive Roll.
 *   Samurai, Flowing Water [9, the third different skill is the strong one]: three different skills landed in a row
 *     (each within `window` seconds of the last) and the third strikes again a beat later for `share`.
 *   Bulwark, Oathline [15, the first target is where the second is dragged to]: a skill striking a taunted enemy
 *     drags the nearest other enemy within `reach` to it and taunts that one too (every `icd` seconds).
 */
export const RULES = {
  // (1.59) three more:
  //   Grovekeeper, Fallen Bloom [67, a defeat leaves a zone for the next fight]: an enemy she kills leaves a bloom:
  //     everything within `radius` is slowed by `slow` for `secs`, and she is mended `heal` of her health.
  //   Assassin, Debt [171, a mark that banks your damage]: a skill opens a Debt on what it strikes; for `secs` a
  //     `share` of everything he deals to it is written down, and paid in one blow when the time is up.
  //   Shadowdancer, Ring of Blades [56, hits earn a ring that pays per enemy]: every `hits` skill hits, blades sweep
  //     `radius` round her: slowed by `slow` for `secs`, and `back` seconds of Hanging Blades for each caught (to `most`).
  // (1.60) the last five subclasses' first:
  //   Corsair, Loaded [157, 144: a shot that carries on]: every `every`th skill hit is Loaded: `more` harder, and it
  //     skips on to the nearest other enemy within `reach` for `skip` of the hit; both are slowed.
  //   Pyromancer, Living Ember [17, 68: a burn that outlives its host]: when a burning enemy dies, `share` of its
  //     burns pass to the nearest enemy within `reach`.
  //   Frostbinder, Brittle [20: hits on the marked stagger]: a skill striking an enemy held in ice or with `frost`
  //     Hoarfrost staggers it for `stun` (once each `icd` seconds an enemy; bosses lose posture instead).
  //   Ley Mage, Twin Quarry [3: linked targets share]: a skill striking a marked enemy copies `share` of the hit to
  //     every other marked enemy within `reach` (once a skill each second).
  //   Sharpshooter, Patient Needles [105: accuracy on one quarry]: each skill hit in a row on the same enemy is `per`
  //     harder than the last, up to `max` times; another target starts the count over.
  corsair: { every: 4, more: 0.25, skip: 0.5, reach: 7, slow: 0.3, secs: 2 },
  pyromancer: { share: 0.5, reach: 7 },
  frostbinder: { frost: 3, stun: 0.3, icd: 2 },
  leymage: { share: 0.25, reach: 12 },
  sharpshooter: { per: 0.06, max: 5 },
  grovekeeper: { radius: 3.5, slow: 0.4, secs: 3, heal: 0.03 },
  assassin: { secs: 3, share: 0.2 },
  shadowdancer: { hits: 6, radius: 4.5, slow: 0.4, secs: 2, back: 1, most: 3 },
  windrunner: { run: 8, max: 3, per: 0.15, roll: 0.5 },
  samurai: { window: 4, share: 0.35 }, // (at 0.5 he rose from 4.49M to 6.07M on the bench: past everyone but the two outliers)
  bulwark: { reach: 7, icd: 3, taunt: 4 },
};
/** (1.57) The Berserker's Bloodlust: what a kill gives, and how far its blood leaps. */
export const LUST = { as: 0.08, max: 5, lasts: 6, leap: 0.3, reach: 7 };

/**
 * REACTIONS[subclass] = {
 *   primer: its name; primerSlot: the skill that sets it up (its tooltip lists the reactions); when: how an enemy comes
 *   to be primed, in words; primed(world, e, pid): what primes this enemy for that hero, or null;
 *   by: { slot: { name, text, and what it does:
 *     leap: { most, reach }  the nearest other enemies, struck for `share` of the hit;
 *     radius                 everything within it, for `share` (spare: true leaves out the one that set it off);
 *     stun                   seconds, on what the burst strikes (never a boss);
 *     then(world, ctx)       anything else (ctx: e, d, struck, rx, prime) } } }
 * A kit that is already strong on one target spares the enemy that set the reaction off: its reactions spread the
 * fight and add its marks, and leave its damage on a lone boss as it was. The Sharpshooter, the weakest, does not.
 */
const hound = (w, e, pid) => { for (const pr of w.projectiles) if (!pr.dead && pr.kind === 'sig' && pr.sig === 'hound' && pr.pid === pid && pr.targetId === e.id && dist(pr.x, pr.z, e.x, e.z) <= e.radius + 2.5) return pr; return null; }; // the one it circles, once it is there
export const REACTIONS = {
  sharpshooter: {
    primer: 'Circling Wyrm', primerSlot: 'b1', when: 'an enemy your wyrm is circling', primed: hound,
    by: {
      q: { name: 'Wyrmfire', share: 0.5, leap: { most: 3, reach: 9 }, text: 'the wyrm spits fire at up to 3 other enemies within 9 m, for 50% of the hit each.' },
      b2: { name: 'Dragonfall', share: 0.6, radius: 4, stun: 0.6, text: 'the wyrm dives with the arrow: everything within 4 m takes 60% of the hit and is stunned for 0.6 seconds.' },
      b3: { name: 'Wyrmbrand', marks: 2, more: 2, text: 'the wyrm brands it: 2 Wyrmmarks at once, and the wyrm stays 2 seconds longer.',
        then: (w, { e, rx, prime }) => { if (e && !e.dead) w.addWyrmmark(e, rx.marks); if (prime && !prime.dead) prime.life += rx.more; } },
      r: { name: "Wyrm's Roar", share: 0.7, radius: 6, brood: 4, big: true, text: 'the wyrm rides the shot and roars: everything within 6 m takes 70% of the hit, and each enemy it strikes gets a wyrm of its own for 4 seconds. The biggest of them.',
        // a wyrm of its own for each (not the one already circled), biting as the first does, for a little while
        then: (w, { d, struck, rx, prime }) => { if (!prime || prime.dead) return; let n = 0; for (const o of struck) { if (o.dead || o.id === d.id || ++n > 6) continue; w.sigShot({ sig: 'hound', fx: 'wyrm', slot: prime.slot, dmg: prime.dmg * (rx.brood / (prime.n * 0.5)), x: o.x, z: o.z, px: o.x, pz: o.z, targetId: o.id, life: rx.brood, tick: 0.25, n: Math.round(rx.brood / 0.5), radius: prime.radius, brood: true, fixed: true }); } } },
    },
  },
  // (1.56) The Pyromancer: an enemy well alight (3 burns or more). Fire spreads: each reaction carries it to others.
  pyromancer: {
    primer: 'Burning', primerSlot: 'q', when: 'an enemy with 3 or more burns', primed: (w, e) => (e.burnT > 0 && e.burnStacks >= 3 ? e : null),
    by: {
      b1: { name: 'Flashover', share: 0.4, leap: { most: 3, reach: 7 }, burns: 2, text: 'the fire jumps to up to 3 other enemies within 7 m: 40% of the hit and 2 burns each.',
        then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); } },
      b2: { name: 'Firestorm', share: 0.5, radius: 4.5, spare: true, burns: 2, text: 'the blast feeds on it: every other enemy within 4.5 m takes 50% of the hit, and all of them 2 more burns.',
        then: (w, { e, struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); if (e && !e.dead) w.addBurn(e, rx.burns); } },
      b3: { name: 'Second Sun', share: 0.5, radius: 3.5, spare: true, text: 'a second sun flares where it burns: every other enemy within 3.5 m takes 50% of the hit.' },
      r: { name: 'Pyre', share: 0.7, radius: 6, spare: true, burns: 4, big: true, text: 'it goes up like a pyre: every other enemy within 6 m takes 70% of the hit, and everything caught, the one that lit it too, 4 more burns. The biggest of them.',
        then: (w, { e, struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); if (e && !e.dead) w.addBurn(e, rx.burns); } },
    },
  },
  // (1.56) The Frostbinder: an enemy with 2 Hoarfrost or more, or held in ice. Ice breaks: each reaction throws it wide.
  frostbinder: {
    primer: 'Hoarfrost', primerSlot: 'q', when: 'an enemy with 2 or more Hoarfrost, or held in ice', primed: (w, e) => ((e.frostT > 0 && e.frostStacks >= 2) || e.iceT > 0 ? e : null),
    by: {
      b1: { name: 'Flash Freeze', share: 0.4, leap: { most: 3, reach: 7 }, frost: 2, text: 'the cold leaps to up to 3 other enemies within 7 m: 40% of the hit and 2 Hoarfrost each.',
        then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); } },
      b2: { name: 'Shardburst', share: 0.5, radius: 5, spare: true, frost: 1, text: 'its frost bursts into shards: every other enemy within 5 m takes 50% of the hit and 1 Hoarfrost.',
        then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); } },
      b3: { name: 'Avalanche', share: 0.5, radius: 4, spare: true, stun: 0.8, text: 'the glacier breaks on it: every other enemy within 4 m takes 50% of the hit and is stunned for 0.8 seconds.' },
      r: { name: 'Shatterpoint', share: 0.7, radius: 6, spare: true, frost: 3, big: true, text: 'everything cold breaks at once: every other enemy within 6 m takes 70% of the hit, and everything caught, the one that broke too, 3 Hoarfrost. The biggest of them.',
        then: (w, { e, struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); if (e && !e.dead) w.addFrost(e, rx.frost); } },
    },
  },
  // (1.60) The Grovekeeper: an enemy her spirits have shot in the last 4 seconds is Thorned (their arrows lay the mark:
  // they are her Q). She is the weakest of twelve on a lone boss, so nothing is spared: her own skills on a Thorned
  // enemy are where her damage comes from now.
  grovekeeper: {
    primer: 'Thorned', primerSlot: 'q', when: 'an enemy your spirits have shot in the last 4 seconds', mark: { slot: 'q', lasts: 4 },
    primed: (w, e, pid) => (e.cmT > w.time && e.cmPid === pid && e.cmSpec === 'grovekeeper' ? e : null),
    by: {
      b1: { name: 'Splinter', share: 0.6, radius: 4, text: 'the heartwood splinters in it: everything within 4 m takes 60% of the hit.' },
      b2: { name: 'Sapbloom', share: 0.6, radius: 5, heal: 0.04, text: 'the briars bloom on it: everything within 5 m takes 60% of the hit, and you are mended 4% of your health.',
        then: (w, { rx }) => { const p = w.player; if (p && !p.dead) w.healPlayer(p.stats.maxHp * rx.heal, true); } },
      r: { name: 'Overgrowth', share: 0.8, radius: 6, stun: 0.5, big: true, text: 'the roots take the whole grove: everything within 6 m takes 80% of the hit and is held for half a second. The biggest of them.' },
    },
  },
  // (1.57) The Ley Mage: an enemy that bears her Ley Mark (Ley Lance lays it). The mark is the point of the Lance: her
  // other skills strike it 15% harder (that is her gain on a lone boss), and each sets off its own reaction onto the
  // others near it. (Unspared, Convergence fed Cataclysm's own resonance and more than doubled her: measured.)
  leymage: {
    primer: 'Ley Mark', primerSlot: 'z', when: 'an enemy that bears your Ley Mark', primed: (w, e, pid) => (e.leyMarkT > w.time && e.leyMarkPid === pid ? e : null),
    by: {
      x: { name: 'Prism', share: 0.4, leap: { most: 3, reach: 7 }, text: 'the mark splits the light: up to 3 other enemies within 7 m take 40% of the hit and are marked too.',
        then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { o.leyMarkT = w.time + LEY_MARK.lasts; o.leyMarkPid = d.pid; } } },
      b1: { name: 'Resonance', share: 0.5, radius: 4, spare: true, text: 'the circle rings on it: every other enemy within 4 m of the marked one takes 50% of the hit.' },
      b2: { name: 'Crosscurrent', share: 0.5, leap: { most: 2, reach: 9 }, text: 'the tether runs on through the mark: up to 2 other enemies within 9 m take 50% of the hit and are marked too.',
        then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { o.leyMarkT = w.time + LEY_MARK.lasts; o.leyMarkPid = d.pid; } } },
      r: { name: 'Convergence', share: 0.7, radius: 7, spare: true, big: true, text: 'every line meets at the mark: every other enemy within 7 m takes 70% of the hit and is marked. The biggest of them.',
        then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { o.leyMarkT = w.time + LEY_MARK.lasts; o.leyMarkPid = d.pid; } } },
    },
  },
};

/** The reaction a skill sets off for this subclass, or null. */
export const reactionOf = (spec, slot) => (REACTIONS[spec] && REACTIONS[spec].by[slot]) || null;

export const chainMethods = {
  /** (1.58) Each step: the Windrunner's Running Draw counts the ground she covers. */
  passiveTick(p) {
    if (this.mods.pRule !== 'windrunner') return;
    const K = RULES.windrunner;
    if (p.runAt) { const d = dist(p.x, p.z, p.runAt[0], p.runAt[1]); if (d < 3) p.runD = (p.runD || 0) + d; } // (a blink or a new map is not running)
    p.runAt = [p.x, p.z];
    while ((p.runD || 0) >= K.run) { p.runD -= K.run; if ((p.runN || 0) < K.max) { p.runN = (p.runN || 0) + 1; this.emit('runDraw', { n: p.runN, max: K.max, x: p.x, z: p.z }); } else p.runD = 0; }
  },
  /** (1.58) Before a hit's damage is settled: what a passive's rule multiplies it by. */
  passiveBefore(e, opts) {
    const p = this.player;
    const skill = opts.source && !opts.basic && !opts.dot && !opts.chainEcho && !opts.sigPet && !opts.sigEcho;
    if (skill && this.mods.pRule === 'sharpshooter') {
      const K = RULES.sharpshooter;
      p.needleN = p.needleId === e.id ? Math.min(K.max, (p.needleN || 0) + 1) : 0;
      p.needleId = e.id;
      return 1 + K.per * p.needleN;
    }
    if (skill && this.mods.pRule === 'corsair') {
      const K = RULES.corsair;
      p.loadN = (p.loadN || 0) + 1;
      if (p.loadN >= K.every) { p.loadN = 0; p.loadedHit = e.id; return 1 + K.more; }
      return 1;
    }
    if (this.mods.pRule === 'windrunner' && p.runN > 0 && opts.source && !opts.basic && !opts.dot && !opts.chainEcho && !opts.sigPet) {
      const K = RULES.windrunner, n = p.runN;
      p.runN = 0;
      if (p.cd && p.cd.e > 0) p.cd.e = Math.max(0, p.cd.e - K.roll * n);
      this.emit('chain', { spec: 'windrunner', slot: 'p1', name: 'Running Draw', x: e.x, z: e.z, n });
      return 1 + K.per * n;
    }
    return 1;
  },
  /** (1.58) After a hit: the Samurai's Flowing Water and the Bulwark's Oathline. */
  passiveStruck(e, dmg, opts) {
    const p = this.player, rule = this.mods.pRule;
    if (!opts.source || opts.basic || opts.dot || opts.chainEcho || opts.sigPet || opts.sigEcho) return;
    if (rule === 'corsair' && p.loadedHit === e.id) {
      const K = RULES.corsair; p.loadedHit = null;
      let near = null, best = K.reach;
      for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn') continue; const dd = dist(o.x, o.z, e.x, e.z) - o.radius; if (dd < best) { best = dd; near = o; } }
      for (const o of [e, near]) if (o && !o.dead && !o.def.boss) { o.slowT = K.secs; o.slow = Math.max(o.slow || 0, K.slow); }
      if (near) this.hitEnemy(near, dmg * K.skip / (1 + K.more), { source: opts.source, chainEcho: true, canCrit: false });
      this.emit('chain', { spec: 'corsair', slot: 'p1', name: 'Loaded', x: e.x, z: e.z, n: near ? 1 : 0, ...(near ? { to: [[near.x, near.z]] } : {}) });
    } else if (rule === 'frostbinder' && !e.dead && ((e.frostT > 0 && e.frostStacks >= RULES.frostbinder.frost) || e.iceT > 0) && !(e.brittleAt > this.time)) {
      const K = RULES.frostbinder; e.brittleAt = this.time + K.icd;
      if (e.def.boss) this.addPosture(e, 1, false); else this.stun(e, K.stun);
      this.emit('chain', { spec: 'frostbinder', slot: 'p2', name: 'Brittle', x: e.x, z: e.z, n: 1 });
    } else if (rule === 'leymage' && e.leyMarkT > this.time && e.leyMarkPid === this.cur.pid && opts.source !== LEY_MARK.slot) {
      const K = RULES.leymage, at = p.twinAt || (p.twinAt = {});
      if (!(at[opts.source] > this.time)) {
        const others = this.enemies.filter((o) => !o.dead && o !== e && o.state !== 'spawn' && o.leyMarkT > this.time && o.leyMarkPid === this.cur.pid && dist(o.x, o.z, e.x, e.z) <= K.reach + o.radius);
        if (others.length) { at[opts.source] = this.time + CHAIN.icd; for (const o of others) this.hitEnemy(o, dmg * K.share, { source: opts.source, chainEcho: true, canCrit: false }); this.emit('chain', { spec: 'leymage', slot: 'p1', name: 'Twin Quarry', x: e.x, z: e.z, n: others.length, to: others.slice(0, 4).map((o) => [o.x, o.z]) }); }
      }
    }
    if (rule === 'assassin' && !e.dead) {
      const K = RULES.assassin;
      if (e.debtT > this.time && e.debtPid === this.cur.pid) e.debtSum += dmg * K.share;
      else if (!(e.debtWait > this.time)) { e.debtT = this.time + K.secs; e.debtPid = this.cur.pid; e.debtSum = dmg * K.share; e.debtWait = this.time + K.secs + 0.2; this.delayed.push({ t: K.secs, kind: 'chain', debt: true, pid: this.cur.pid, id: e.id, x: e.x, z: e.z }); this.emit('debt', { id: e.id, x: e.x, z: e.z, secs: K.secs }); }
    } else if (rule === 'shadowdancer') {
      const K = RULES.shadowdancer;
      p.ringN = (p.ringN || 0) + 1;
      if (p.ringN >= K.hits) {
        p.ringN = 0;
        let n = 0;
        for (const o of this.enemies) { if (o.dead || o.state === 'spawn' || dist(o.x, o.z, p.x, p.z) > K.radius + o.radius) continue; n++; if (!o.def.boss) { o.slowT = K.secs; o.slow = Math.max(o.slow || 0, K.slow); } }
        if (n && p.cd && p.cd.b1 > 0) p.cd.b1 = Math.max(0, p.cd.b1 - K.back * Math.min(K.most, n));
        this.emit('chain', { spec: 'shadowdancer', slot: 'p2', name: 'Ring of Blades', x: p.x, z: p.z, n, radius: K.radius });
      }
    }
    if (rule === 'samurai') {
      const K = RULES.samurai, F = p.flow && this.time - p.flow.at <= K.window ? p.flow : { seq: [], at: 0 };
      if (F.seq[F.seq.length - 1] !== opts.source) {
        if (F.seq.includes(opts.source)) F.seq = [opts.source]; else F.seq.push(opts.source);
      } else if (this.time - F.at > 0.5) F.seq = [opts.source]; // the same skill again: the count starts over
      F.at = this.time; p.flow = F;
      if (F.seq.length >= 3) {
        p.flow = { seq: [], at: 0 };
        this.delayed.push({ t: 0.3, kind: 'chain', echo: true, pid: this.cur.pid, id: e.id, x: e.x, z: e.z, dmg: dmg * K.share, name: 'Flowing Water', spec: 'samurai', slot: opts.source });
      }
    } else if (rule === 'bulwark' && e.tauntT > 0 && e.tauntPid === this.cur.pid && !(p.oathlineAt > this.time)) {
      const K = RULES.bulwark;
      let near = null, best = K.reach;
      for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn' || o.def.boss || o.def.dummy) continue; const dd = dist(o.x, o.z, e.x, e.z) - o.radius; if (dd < best) { best = dd; near = o; } }
      if (!near) return;
      p.oathlineAt = this.time + K.icd;
      const gap = Math.max(0, dist(near.x, near.z, e.x, e.z) - (near.radius + e.radius + 0.3)), d1 = Math.max(0.01, dist(near.x, near.z, e.x, e.z));
      near.kx = ((e.x - near.x) / d1) * gap * 9; near.kz = ((e.z - near.z) / d1) * gap * 9; // (knockback slows at 9/s)
      this.sigTaunt(near, K.taunt);
      this.emit('chain', { spec: 'bulwark', slot: 'p2', name: 'Oathline', x: e.x, z: e.z, n: 1, to: [[near.x, near.z]] });
    }
  },
  /** (1.60) Living Ember (the Pyromancer's passive): a burning enemy's burns outlive it. */
  emberKill(e, stacks) {
    const K = RULES.pyromancer;
    if (!(stacks > 0)) return;
    let near = null, best = K.reach;
    for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn') continue; const dd = dist(o.x, o.z, e.x, e.z) - o.radius; if (dd < best) { best = dd; near = o; } }
    if (!near) return;
    this.addBurn(near, Math.max(1, Math.round(stacks * K.share)), true);
    this.emit('chain', { spec: 'pyromancer', slot: 'p2', name: 'Living Ember', x: e.x, z: e.z, n: 1, to: [[near.x, near.z]] });
  },
  /** (1.59) Fallen Bloom (the Grovekeeper's passive): where an enemy she kills falls, a bloom slows the rest and mends her. */
  bloomKill(e) {
    const p = this.player, K = RULES.grovekeeper;
    if (!p || p.dead) return;
    let n = 0;
    for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn' || dist(o.x, o.z, e.x, e.z) > K.radius + o.radius) continue; n++; if (!o.def.boss) { o.slowT = K.secs; o.slow = Math.max(o.slow || 0, K.slow); } }
    this.healPlayer(p.stats.maxHp * K.heal, true);
    this.emit('chain', { spec: 'grovekeeper', slot: 'p2', name: 'Fallen Bloom', x: e.x, z: e.z, n, radius: K.radius });
  },
  /** (1.57) Bloodlust (the Berserker's passive): a kill quickens the hands, and its blood leaps to the nearest enemy. */
  bloodlustKill(e, blow) {
    const p = this.player;
    if (!p || p.dead) return;
    p.lustN = Math.min(LUST.max, (p.lustT > 0 ? p.lustN || 0 : 0) + 1);
    p.lustT = LUST.lasts;
    this.recalcStats();
    let near = null, best = LUST.reach;
    for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn') continue; const dd = dist(o.x, o.z, e.x, e.z) - o.radius; if (dd < best) { best = dd; near = o; } }
    if (near && blow > 0) this.delayed.push({ t: 0.12, kind: 'chain', lust: true, pid: this.cur.pid, id: near.id, x: e.x, z: e.z, dmg: blow * LUST.leap });
    this.emit('chain', { spec: 'berserker', slot: 'p2', name: 'Bloodlust', x: e.x, z: e.z, n: p.lustN, ...(near ? { to: [[near.x, near.z]] } : {}) });
  },
  /** Is this enemy primed for this hero's kit (the hero whose turn it is)? Returns what primes it, or null. */
  chainPrimer(e, spec) {
    const R = REACTIONS[spec];
    return R && R.primed ? R.primed(this, e, this.cur.pid) : null;
  },
  /** Every hit passes here (world.js hitEnemy): a skill striking a primed enemy sets off its reaction. */
  chainStruck(e, dmg, opts) {
    const p = this.player, spec = p && p.spec, R = spec && REACTIONS[spec];
    if (!R || !opts || opts.chainEcho || opts.dot || opts.sigPet || opts.basic || !(dmg > 0)) return;
    if (R.mark && opts.source === R.mark.slot) { if (!e.dead) { e.cmT = this.time + R.mark.lasts; e.cmPid = this.cur.pid; e.cmSpec = spec; } return; } // (1.60) a mark laid by one skill, for the others
    if (spec === 'leymage' && opts.source === LEY_MARK.slot && !e.dead) { const fresh = !(e.leyMarkT > this.time); e.leyMarkT = this.time + LEY_MARK.lasts; e.leyMarkPid = this.cur.pid; if (fresh) this.emit('leyMark', { id: e.id, x: e.x, z: e.z, lasts: LEY_MARK.lasts }); return; } // (1.57) the Lance lays the mark
    const rx = R.by[opts.source];
    if (!rx || !this.abilityUnlocked(opts.source)) return;
    // (1.56) one reaction per skill each second, whoever it strikes: per enemy, a skill that caught five primed enemies
    // set off five bursts, each onto the other four
    const at = p.chainAt || (p.chainAt = {});
    if (at[opts.source] > this.time) return;
    const prime = this.chainPrimer(e, spec);
    if (!prime) return;
    at[opts.source] = this.time + CHAIN.icd;
    this.delayed.push({ t: 0.08, kind: 'chain', spec, slot: opts.source, pid: this.cur.pid, id: e.id, x: e.x, z: e.z, dmg, primeId: prime.id });
  },
  /** A reaction lands (a moment after the hit that set it off, so the two read as cause and effect). */
  chainDelayed(d) {
    if (d.debt) { const o = this.enemyById(d.id); if (o && !o.dead && o.debtSum > 0 && o.debtPid === d.pid) { const pay = o.debtSum; o.debtSum = 0; o.debtT = 0; this.hitEnemy(o, pay, { source: 'p2', chainEcho: true, canCrit: false, raw: true }); this.emit('chain', { spec: 'assassin', slot: 'p2', name: 'Debt', x: o.x, z: o.z, n: 1 }); } return; }
    if (d.lust) { const o = this.enemyById(d.id); if (o && !o.dead) this.hitEnemy(o, d.dmg, { source: 'p2', chainEcho: true, canCrit: false }); return; }
    if (d.echo) { const o = this.enemyById(d.id); if (o && !o.dead) { this.hitEnemy(o, d.dmg, { source: d.slot, chainEcho: true }); this.emit('chain', { spec: d.spec, slot: d.slot, name: d.name, x: o.x, z: o.z, n: 1 }); } return; }
    let rx = reactionOf(d.spec, d.slot);
    if (!rx) return;
    if (d.spec === 'sharpshooter' && this.wyrmFx) { // (1.61) the wyrm she has equipped changes her reactions (sim/wyrms.js)
      const fx = this.wyrmFx();
      if (fx.share || fx.leap || fx.reach || fx.roar || fx.brood || fx.marks || fx.slow) {
        rx = { ...rx, share: rx.share != null ? rx.share + (fx.share || 0) : rx.share, slowBy: fx.slow || 0 };
        if (rx.leap) rx.leap = { most: rx.leap.most + (fx.leap || 0), reach: rx.leap.reach + (fx.reach || 0) };
        if (d.slot === 'r') { rx.radius += fx.roar || 0; rx.brood += fx.brood || 0; }
        if (d.slot === 'b3') rx.marks += fx.marks || 0;
      }
    }
    const e = this.enemyById(d.id), x = e ? e.x : d.x, z = e ? e.z : d.z;
    const prime = this.projectiles.find((pr) => pr.id === d.primeId && !pr.dead) || null;
    const live = (o) => !o.dead && o.state !== 'spawn';
    const struck = [];
    let to;
    if (rx.leap) {
      const others = this.enemies.filter((o) => live(o) && o.id !== d.id && dist(o.x, o.z, x, z) <= rx.leap.reach + o.radius).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z)).slice(0, rx.leap.most);
      for (const o of others) { this.hitEnemy(o, d.dmg * rx.share, { source: d.slot, chainEcho: true, canCrit: false }); struck.push(o); }
      to = others.map((o) => [o.x, o.z]);
    }
    if (rx.radius) {
      for (const o of this.enemies) {
        if (!live(o) || (rx.spare && o.id === d.id) || dist(o.x, o.z, x, z) > rx.radius + o.radius) continue;
        this.hitEnemy(o, d.dmg * rx.share, { source: d.slot, chainEcho: true, canCrit: false });
        if (rx.stun && !o.dead && !o.def.boss) this.stun(o, rx.stun);
        struck.push(o);
      }
    }
    if (rx.slowBy) for (const o of struck) if (!o.dead && !o.def.boss) { o.slowT = 2; o.slow = Math.max(o.slow || 0, rx.slowBy); }
    if (rx.then) rx.then(this, { e, d, struck, rx, prime });
    this.emit('chain', { spec: d.spec, slot: d.slot, name: rx.name, big: !!rx.big, x, z, n: struck.length, ...(rx.radius ? { radius: rx.radius } : {}), ...(to ? { to } : {}) });
  },
};
