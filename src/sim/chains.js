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
import { DRAGON } from './dragonkit.js';
import { on, M_REACTIONS, M_ENL_BY, M_PR, M_PR_STRENGTH } from './menderpaths.js';
import { dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const CHAIN = { icd: 1.0 };
/** (1.71.10) The Assassin's Black Needle leaves each enemy it passes through Exposed for `expose` seconds (set on the bench). */
export const NEEDLE = { expose: 1 };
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
  //     `radius` round her: slowed by `slow` for `secs` and drawn in to her. (2.106.0: it gave seconds of Hanging Blades back.)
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
  shadowdancer: { hits: 6, radius: 5.5, slow: 0.4, secs: 2 }, // (2.106.0) no seconds of Hanging Blades back any more (Ko Ko: "removing the cooldown refund which sometimes led to near zero cd for this skill": 50 casts in a 113-second run where 9 were due); it draws them in instead
  windrunner: { run: 8, max: 3, per: 0.15, roll: 0.5 },
  samurai: { window: 4, share: 0.35 }, // (at 0.5 he rose from 4.49M to 6.07M on the bench: past everyone but the two outliers)
  bulwark: { reach: 7, icd: 3, taunt: 4 },
};
/**
 * (1.62) The other twenty-four passives: each a rule of its own in place of "+6% damage" or "+10 haste". Ko Ko,
 * 9 December 2026: "every non-ultimate skill (active or passive) should feel equally valuable but unique at the same
 * time. No fluff skills just to occupy a active or passive skill slot." Each one leans on its own kit's primer, mark
 * or signature state (docs/design/skills-7-atlas-picks.md), and each was set on the bench so that nobody was lowered.
 * A subclass's mods carry `pr[name]` for each of these it has learned (sim/skillbook.js RULE_PASSIVES).
 */
export const PR = {
  redMist: { max: 0.11 }, // Berserker: at full Rage, a tenth a step (2.85.0; it was by the health he had lost)
  noMercy: { amp: 0.1 }, // Berserker: a Gashed enemy takes more; one that dies gives Rend back
  resolve: { per: 0.015, max: 6, lasts: 6 }, // Bulwark: skills on a taunted enemy stack Resolve (harder hits, lighter blows)
  bastion: { keep: 0.5, cap: 0.3, most: 0.6, crit: 0.15 }, // Bulwark: what armour turns aside is stored for the next skill
  stillness: { wounds: 5, crit: 0.3 }, // Samurai: crits on five Open Wounds
  oneCut: { per: 0.02, max: 5 }, // Samurai: harder for each skill still coming back
  tailwind: { back: 1, most: 3 }, // Windrunner: Headwind gives time back for each enemy it blows through
  galeHeart: { every: 5, more: 1.6 }, // Windrunner: every sixth arrow is a gale arrow and leaves its target Windswept
  keenEdge: { alone: 5, base: 0.15, crit: 0.2 }, // Assassin: crits, and more on an enemy with nobody near it
  coup: { below: 0.4, amp: 0.2, back: 3 }, // Assassin: the wounded take more; a kill gives his three signature skills time back
  twinShadows: { reach: 4, amp: 0.08 }, // Shadowdancer: an enemy near her shadow (a talent, Shadowweave, already pays for a shadow standing)
  moonlit: { crit: 0.3 }, // Shadowdancer: crits on a Bladed enemy
  barrels: { amp: 0.08 }, // Corsair: while the dice's luck is on him
  nerve: { per: 0.06, max: 5 }, // Corsair: each crit in a row is worth more
  kindling: { per: 0.012, max: 6 }, // Pyromancer: harder for each burn on it
  phoenix: { per: 0.03, max: 3, lasts: 6 }, // Pyromancer: each chain reaction stokes her
  coldFocus: { frost: 2, icd: 2, more: 0.8 }, // Frostbinder: a sure, heavier crit on the cold, every few seconds
  winter: { every: 2, reach: 5, amp: 0.2 }, // Frostbinder: the cold round her lays Hoarfrost; the frosted take more
  clearSight: { per: 0.01, max: 0.1 }, // Ley Mage: the mark gives more the longer it has stood
  leyHeart: { amp: 0.1 }, // Ley Mage: an enemy in her circle takes more
  huntersEye: { crit: 0.75 }, // Sharpshooter: crits on the one her wyrm circles
  dragonBlood: { per: 0.07, max: 4, lasts: 5 }, // Sharpshooter: each bite of the wyrm warms her
  deepRoots: { reach: 9, amp: 0.1 }, // Grovekeeper: near one of her spirits
  oldGrowth: { every: 4, per: 0.03, max: 6, rest: 5 }, // Grovekeeper: grows with the length of the fight
  ...on(M_PR), // (the Mender: menderpaths.js, only while it is open)
};
/** (1.62) The Ley Mark, laid or renewed on an enemy (and when it began, for Clear Sight). */
const leyMarkOn = (w, o, pid) => { if (!(o.leyMarkT > w.time && o.leyMarkPid === pid)) o.leySince = w.time; o.leyMarkT = w.time + LEY_MARK.lasts; o.leyMarkPid = pid; };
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
/** (1.62) An enemy bearing this kit's mark (laid by `mark.slot` or any of `mark.slots`). */
const marked = (spec) => (w, e, pid) => (e.cmT > w.time && e.cmPid === pid && e.cmSpec === spec ? e : null);
const hound = (w, e, pid) => { for (const pr of w.projectiles) if (!pr.dead && pr.kind === 'sig' && pr.sig === 'hound' && pr.pid === pid && !pr.run && !pr.home && dist(pr.x, pr.z, e.x, e.z) <= e.radius + (pr.keep ? pr.radius : 2.5) && (pr.keep || pr.targetId === e.id)) return pr; return null; }; // (28 Dec) anything within her dragon's reach, not only the one it circles: in a pack her skills struck the others, and it did nothing
export const REACTIONS = {
  sharpshooter: {
    primer: 'Your dragon', primerSlot: 'b1', when: 'an enemy within your dragon\'s reach', primed: hound,
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      z: { name: 'Wyrm-guided', share: 0.35, leap: { most: 2, reach: 9 }, text: 'the dragon goes on through: up to 2 other enemies within 9 m take 35% of the hit.' },
      x: { name: 'Pinned for the Wyrm', hold: 0.6, feed: 5, text: 'the chain holds it for the dragon: stunned for 0.6 seconds (a boss keeps its feet), and the dragon eats well (5 more Hunger).', then: (w, { rx }) => w.dragonFeed(w.player, rx.feed) },
      c: { name: 'Wyrm Swarm', share: 0.4, radius: 4.5, slow: [0.4, 2], text: 'the dragon dives into the scatter: everything within 4.5 m takes 40% of the hit and is slowed by 40% for 2 seconds.' },
      q: { name: 'Wyrmfire', share: 0.5, leap: { most: 3, reach: 9 }, text: 'the dragon spits fire at up to 3 other enemies within 9 m, for 50% of the hit each.' },
      b2: { name: 'Dragonfall', share: 0.6, radius: 4, stun: 0.6, text: 'the dragon dives with the arrow: everything within 4 m takes 60% of the hit and is stunned for 0.6 seconds.' },
      b3: { name: 'Wyrmbrand', marks: 2, feed: 8, text: 'the dragon brands it: 2 Wyrmmarks at once, and 8 more Hunger.',
        then: (w, { e, rx }) => { if (e && !e.dead) w.addWyrmmark(e, rx.marks); w.dragonFeed(w.player, rx.feed); } },
      r: { name: "Wyrm's Roar", share: 0.7, radius: 6, brood: 4, big: true, text: 'the dragon rides the shot and roars: everything within 6 m takes 70% of the hit, and up to 6 of the enemies it strikes catch dragonfire, which burns them and anything within 3 m of them twice a second for 4 seconds. The biggest of them.',
        // (28 Dec) dragonfire on each (not on the one already circled). It was a small dragon for each, and Ko Ko: "it looks like the dragon cloned itself. can dragons in our world do that?" There is one dragon: what it leaves on them is its fire. The same blows as before
        then: (w, { d, struck, rx, prime }) => { if (!prime || prime.dead) return; let n = 0; for (const o of struck) { if (o.dead || o.id === d.id || ++n > 6) continue; w.sigShot({ sig: 'hound', fx: 'dragonfire', slot: prime.slot, dmg: prime.dmg * (rx.brood / (prime.n * 0.5)), x: o.x, z: o.z, px: o.x, pz: o.z, targetId: o.id, life: rx.brood, tick: 0.25, n: Math.round(rx.brood / 0.5), radius: Math.min(4, prime.radius), brood: true, fixed: true }); } } },
    },
  },
  // (1.56) The Pyromancer: an enemy well alight (3 burns or more). Fire spreads: each reaction carries it to others.
  pyromancer: {
    primer: 'Burning', primerSlot: 'q', when: 'an enemy with 3 or more burns', primed: (w, e) => (e.burnT > 0 && e.burnStacks >= 3 ? e : null),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      w: { name: 'Wildfire', share: 0.35, leap: { most: 3, reach: 7 }, burns: 1, text: 'the lava catches the fire on it: up to 3 other enemies within 7 m take 35% of the hit and a burn each.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); } },
      e: { name: 'Ember Wake', share: 0.3, radius: 3.5, spare: true, burns: 1, text: 'your trail flares on it: every other enemy within 3.5 m takes 30% of the hit and a burn.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); } },
      z: { name: 'Flying Embers', share: 0.35, leap: { most: 2, reach: 8 }, text: 'the whirl throws embers off it: up to 2 other enemies within 8 m take 35% of the hit.' },
      x: { name: 'Spreading Fire', share: 0.3, radius: 3.5, spare: true, burns: 1, text: 'the torrent spreads the fire round it: every other enemy within 3.5 m takes 30% of the hit and a burn.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); } },
      c: { name: 'Sympathetic Fire', share: 0.35, radius: 5.5, spare: true, stun: 0.3, text: 'it takes its neighbours with it: every other enemy within 5.5 m takes 35% of the hit and is stunned for 0.3 seconds.' },
      b1: { name: 'Flashover', share: 0.4, leap: { most: 3, reach: 7 }, burns: 2, text: 'the blast throws the fire on, to up to 3 other enemies within 7 m: 40% of the hit and 2 burns each.',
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
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      w: { name: 'Orbit of Shards', share: 0.35, radius: 4, spare: true, frost: 1, text: 'its shards go on through the cold: every other enemy within 4 m takes 35% of the hit and 1 Hoarfrost.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); } },
      e: { name: 'Fissure', hold: 0.5, share: 0.3, radius: 3, spare: true, text: 'the fissure opens under the cold: it is held for half a second (a boss keeps its feet), and every other enemy within 3 m takes 30% of the hit.' },
      z: { name: 'Splintering Cold', share: 0.35, leap: { most: 2, reach: 8 }, frost: 1, text: 'the freeze splinters on the frost: up to 2 other enemies within 8 m take 35% of the hit and 1 Hoarfrost.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); } },
      x: { name: 'Cut Ice', share: 0.3, radius: 3.5, spare: true, frost: 1, text: 'her blades throw ice off it: every other enemy within 3.5 m takes 30% of the hit and 1 Hoarfrost.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); } },
      c: { name: 'Hard Frost', share: 0.35, radius: 5.5, spare: true, stun: 0.4, text: 'the icicle rings on the cold: every other enemy within 5.5 m takes 35% of the hit and is stunned for 0.4 seconds.' },
      b1: { name: 'Leaping Cold', share: 0.4, leap: { most: 3, reach: 7 }, frost: 2, text: 'the cold leaps to up to 3 other enemies within 7 m: 40% of the hit and 2 Hoarfrost each.',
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
    primer: 'Thorned', primerSlot: 'q', when: 'an enemy your Q or your Sentinels have struck in the last 4 seconds', mark: { slot: 'q', lasts: 4 },
    primed: (w, e, pid) => (e.cmT > w.time && e.cmPid === pid && e.cmSpec === 'grovekeeper' ? e : null),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      z: { name: 'Bramble', share: 0.5, radius: 3.5, text: 'the hedge catches in the thorns: everything within 3.5 m takes 50% of the hit.' },
      x: { name: 'Root Bind', hold: 0.6, share: 0.4, radius: 3.5, text: 'roots rise round the arrow: it is held for 0.6 seconds (a boss keeps its feet), and everything within 3.5 m takes 40% of the hit.' },
      c: { name: 'Thornburst', share: 0.5, radius: 4.5, slow: [0.4, 2], text: 'the thorns burst with the scatter: everything within 4.5 m takes 50% of the hit and is slowed by 40% for 2 seconds.' },
      b3: { name: 'Root Crash', share: 0.6, radius: 4, stun: 0.4, text: 'a Sentinel lands on the thorns: everything within 4 m takes 60% of the hit and is stunned for 0.4 seconds.' },
      b1: { name: 'Splinter', share: 0.6, radius: 4, text: 'the heartwood splinters in it: everything within 4 m takes 60% of the hit.' },
      b2: { name: 'Sapbloom', share: 0.6, radius: 5, heal: 0.04, text: 'the maw blooms on it: everything within 5 m takes 60% of the hit, and you are mended 4% of your health.',
        then: (w, { rx }) => { const p = w.player; if (p && !p.dead) w.healPlayer(p.stats.maxHp * rx.heal, true); } },
      r: { name: 'Overgrowth', share: 0.8, radius: 6, stun: 0.5, big: true, text: 'the roots take the whole grove: everything within 6 m takes 80% of the hit and is held for half a second. The biggest of them.' },
    },
  },
  // (1.62) The seven kits that had none. Ko Ko, 9 December 2026: "every non-ultimate skill (active or passive) should
  // feel equally valuable but unique ... if a skill has lesser scalings on damage, let it buff players or debuff
  // enemies or some other cool effect". So in each of these the kit's plainest skill becomes its key: the one that
  // lays the mark, or the one whose reaction is control and not damage. What a reaction may do besides strike:
  //   hold: seconds the primed enemy itself is stunned;   pull: metres within which the others are dragged to it;
  //   slow: [by, seconds] on what it strikes;   remark: what it strikes is marked too;   mend: your health back
  //   (mendEach: for each enemy struck, to five);   back: [slot, seconds] off that skill's cooldown;   self: the share
  //   the primed enemy itself takes, where the others take less.
  // Four of these kits are at or above the middle on a lone boss (and two far above), so their reactions spare the
  // enemy that set them off: they spread the fight. The Assassin and the Corsair, below the middle, are not spared.
  berserker: {
    primer: 'Gashed', primerSlot: 'z', when: 'an enemy your Rend has Gashed (5 seconds)', mark: { slot: 'z', lasts: 5, show: true }, primed: marked('berserker'),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      e: { name: 'Bloodtrail', share: 0.3, leap: { most: 2, reach: 6 }, mend: 0.02, text: 'you cut through the gash: up to 2 other enemies within 6 m take 30% of the hit, and you get 2% of your health back.' },
      x: { name: 'Hamstring', hold: 0.5, share: 0.3, radius: 3.5, spare: true, slow: [0.5, 2], text: 'the cut opens the gash upward: it is stunned for half a second (a boss keeps its feet), and every other enemy within 3.5 m takes 30% of the hit and is slowed by 50% for 2 seconds.' },
      c: { name: 'Faultline', share: 0.35, radius: 5.5, spare: true, stun: 0.4, remark: true, text: 'the ground splits along the blood: every other enemy within 5.5 m takes 35% of the hit, is stunned for 0.4 seconds and is Gashed.' },
      b1: { name: 'Gore', share: 0.35, radius: 4, spare: true, pull: 4, text: 'the gashed one is driven through the rest: every other enemy within 4 m is dragged in and takes 35% of the hit.' },
      q: { name: 'Bloodspray', share: 0.4, leap: { most: 3, reach: 7 }, remark: true, text: 'the gash sprays: up to 3 other enemies within 7 m take 40% of the hit and are Gashed too.' },
      w: { name: 'Undertow', share: 0.3, radius: 5, spare: true, pull: 5, text: 'the spin drags on it: every other enemy within 5 m is hauled to it and takes 30% of the beat (once a second while you spin).' },
      b2: { name: 'Fever', mend: 0.045, text: 'the frenzy drinks from the gash: 4.5% of your health back when its roar or its fall strikes a Gashed enemy.' },
      b3: { name: 'Red Harvest', share: 0.7, radius: 6, spare: true, stun: 0.8, mend: 0.02, mendEach: true, big: true, text: 'the kick bursts every gash: every other enemy within 6 m takes 70% of the hit and is stunned for 0.8 seconds, and you take back 2% of your health for each (up to 5). The biggest of them.' },
    },
  },
  bulwark: {
    primer: 'Taunted', primerSlot: 'b1', when: 'an enemy you have taunted', primed: (w, e, pid) => (e.tauntT > 0 && e.tauntPid === pid ? e : null),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      e: { name: 'Shoulder Through', share: 0.3, leap: { most: 2, reach: 6 }, taunt: 3, text: 'you barge through the one you hold: up to 2 other enemies within 6 m take 30% of the hit and must fight you for 3 seconds.', then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.sigTaunt(o, rx.taunt); } },
      x: { name: 'Lift the Guard', hold: 0.5, mend: 0.02, text: 'the ram lifts its guard: stunned for half a second (a boss keeps its feet), and you get 2% of your health back.' },
      c: { name: 'Shake the Ground', share: 0.35, radius: 5.5, spare: true, stun: 0.4, text: 'the ground shakes under the one you hold: every other enemy within 5.5 m takes 35% of the hit and is stunned for 0.4 seconds.' },
      b2: { name: 'Sun on the Shield', mend: 0.04, back: ['b1', 3], text: 'the light catches your shield: 4% of your health back, and Shield Toss comes 3 seconds sooner.' },
      q: { name: 'Rebuke', share: 0.4, leap: { most: 2, reach: 6 }, taunt: 3, text: 'the blow carries: up to 2 other enemies within 6 m take 40% of the hit and must fight you for 3 seconds.',
        then: (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.sigTaunt(o, rx.taunt); } },
      w: { name: 'Steadfast', share: 0.4, radius: 4.5, spare: true, mend: 0.03, text: 'you turn on the one you hold: every other enemy within 4.5 m takes 40% of the hit, and you are mended 3% of your health.' },
      z: { name: 'Pin', hold: 0.6, more: 2, text: 'the thrust pins it: stunned for 0.6 seconds (a boss keeps its feet), and it must fight you 2 seconds longer.',
        then: (w, { e, rx }) => { if (e && !e.dead) w.sigTaunt(e, (e.tauntT || 0) + rx.more); } },
      r: { name: 'Sunder the Line', share: 0.7, radius: 7, spare: true, stun: 1, big: true, text: 'the line breaks on your shield: every other enemy within 7 m takes 70% of the hit and is stunned for 1 second. The biggest of them.' },
    },
  },
  samurai: {
    // (2.15.4) Quiet Sheath is on F (b2) now
    primer: 'Open Wounds', primerSlot: 'b2', when: 'an enemy with 3 or more Open Wounds', primed: (w, e, pid) => (e.woundT > 0 && e.woundN >= 3 && e.woundPid === pid ? e : null),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      e: { name: 'Passing Wind', share: 0.35, leap: { most: 2, reach: 6 }, wounds: 1, text: 'the step passes on through the wounds: up to 2 other enemies within 6 m take 35% of the hit and an Open Wound.', then: (w, { struck, rx, d }) => { for (const o of struck) if (!o.dead) { o.woundN = Math.min(5, (o.woundN || 0) + rx.wounds); o.woundT = 8; o.woundPid = d.pid; } } },
      x: { name: 'Rising Petals', hold: 0.5, share: 0.3, radius: 3, spare: true, text: 'the wounds lift it: stunned for half a second (a boss keeps its feet), and every other enemy within 3 m takes 30% of the hit.' },
      c: { name: 'Broken Earth', share: 0.4, radius: 5, spare: true, wounds: 1, text: 'the earth opens under the wounded: every other enemy within 5 m takes 40% of the hit and an Open Wound.', then: (w, { struck, rx, d }) => { for (const o of struck) if (!o.dead) { o.woundN = Math.min(5, (o.woundN || 0) + rx.wounds); o.woundT = 8; o.woundPid = d.pid; } } },
      b1: { name: 'Blade in the Wound', self: 0.4, text: 'the blade finds a wound: the one it lands by takes 40% of the hit over again.' },
      q: { name: 'Passing Rain', share: 0.4, leap: { most: 2, reach: 7 }, text: 'the cut passes on: up to 2 other enemies within 7 m take 40% of the hit, and a wound each.' },
      w: { name: 'Moonshadow', share: 0.45, radius: 4.5, spare: true, slow: [0.4, 2], text: 'the crescent throws its shadow: every other enemy within 4.5 m takes 45% of the hit, a wound, and is slowed by 40% for 2 seconds.' },
      z: { name: 'Needle', wounds: 2, text: 'the point finds the wound: 2 more Open Wounds on it at once. Five, and Quiet Sheath stuns it.',
        then: (w, { e, rx, d }) => { if (e && !e.dead) { e.woundN = Math.min(5, (e.woundN || 0) + rx.wounds); e.woundT = 8; e.woundPid = d.pid; } } },
      // (2.15.4) Sheathed Cut is gone from F: Second Opening is Hundred Moons' (Z) now, a crossing that finds a wound
      b3: { name: 'Second Opening', share: 0.5, radius: 3.5, spare: true, hold: 0.6, text: 'the wound opens twice: it is stunned for 0.6 seconds (a boss keeps its feet), and every other enemy within 3.5 m takes 50% of the hit.' },
      r: { name: 'Falling Leaves', share: 0.7, radius: 7, spare: true, wounds: 2, big: true, text: 'every wound answers the sword: every other enemy within 7 m takes 70% of the hit and 2 more Open Wounds. The biggest of them.',
        then: (w, { struck, rx, d }) => { for (const o of struck) if (!o.dead) { o.woundN = Math.min(5, (o.woundN || 0) + rx.wounds); o.woundT = 8; o.woundPid = d.pid; } } },
    },
  },
  windrunner: {
    primer: 'Windswept', primerSlot: 'q', when: 'an enemy Headwind has left Windswept (5 seconds)', mark: { slot: 'q', lasts: 5, show: true }, primed: marked('windrunner'),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      c: { name: 'Squall', share: 0.4, radius: 4.5, spare: true, slow: [0.4, 2], text: 'the arrow whips up a squall as it passes: every other enemy within 4.5 m takes 40% of the hit and is slowed by 40% for 2 seconds.' },
      z: { name: 'Cutting Gust', share: 0.4, leap: { most: 3, reach: 8 }, remark: true, text: 'the wind carries the arrow on: up to 3 other enemies within 8 m take 40% of the hit and are Windswept too.' },
      x: { name: 'Nailed Down', share: 0.4, radius: 3, spare: true, hold: 0.8, text: 'the wind drops and the arrow pins it: stunned for 0.8 seconds (a boss keeps its feet), and every other enemy within 3 m takes 40% of the hit.' },
      b2: { name: 'Updraft', share: 0.45, radius: 5, spare: true, pull: 5, text: 'the lane lifts round it: every other enemy within 5 m is drawn to it and takes 45% of the hit.' },
      b3: { name: 'Eye of the Storm', share: 0.6, radius: 6, spare: true, slow: [0.5, 3], remark: true, big: true, text: 'the storm finds its eye: every other enemy within 6 m takes 60% of the hit, is slowed by 50% for 3 seconds and is Windswept. The biggest of them.' },
    },
  },
  assassin: {
    primer: 'Exposed', primerSlot: 'b1', when: 'an Exposed enemy', primed: (w, e, pid) => (e.exposedT > 0 && (e.exposedPid == null || e.exposedPid === pid) ? e : null),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      c: { name: 'Through the Opening', share: 0.35, radius: 3.5, spare: true, text: 'you come through the opening: every other enemy within 3.5 m takes 35% of the hit.' }, // (2.10.0) Shadow Swap's (it was Twin Fangs')
      q: { name: 'Open Vein', share: 0.35, radius: 3, text: 'the stab finds the opening: everything within 3 m, the one you stabbed too, takes 35% of the hit.' },
      // (1.71.10) Ko Ko: "assassin's w needs more power budget ... extra unique chain interactions": the needle in an opening
      // now cuts too, and the whirl (his R) has a reaction of its own that hands the needle back
      z: { name: 'Needlework', share: 0.3, radius: 2.5, more: 2, back: ['b1', 1.5], text: 'the needle tears the opening wider: it and everything within 2.5 m take 30% of the hit, it stays Exposed 2 seconds longer, and Hush comes back 1.5 seconds sooner.',
        then: (w, { e, rx }) => { if (e && !e.dead) e.exposedT += rx.more; } },
      x: { name: 'Bloodwheel', share: 0.35, radius: 4.5, pull: 4.5, back: ['z', 3], text: 'the blades catch in the opening: everything within 4.5 m, it too, is drawn in and takes 35% of the hit, and Black Needle is ready again.' },
      b2: { name: 'Twice Cut', share: 0.4, leap: { most: 3, reach: 7 }, expose: 3, text: 'the phantom does not stop at it: up to 3 other enemies within 7 m take 40% of the hit and are Exposed for 3 seconds.',
        then: (w, { struck, rx, d }) => { for (const o of struck) if (!o.dead) { o.exposedT = Math.max(o.exposedT || 0, rx.expose); o.exposedPid = d.pid; } } },
      b3: { name: 'Last Word', share: 0.5, radius: 5, text: 'the cross lands on an opening: everything within 5 m, the one it found too, takes 50% of the hit.' },
      r: { name: 'Dirge', share: 0.7, radius: 6, spare: true, expose: 3, big: true, text: 'the last rite is sung for all of them: every other enemy within 6 m takes 70% of the hit and is Exposed for 3 seconds (once a second). The biggest of them.',
        then: (w, { struck, rx, d }) => { for (const o of struck) if (!o.dead) { o.exposedT = Math.max(o.exposedT || 0, rx.expose); o.exposedPid = d.pid; } } },
    },
  },
  shadowdancer: {
    primer: 'Bladed', primerSlot: 'b1', when: 'an enemy Hanging Blades has cut in the last 5 seconds', mark: { slot: 'b1', lasts: 5, show: true }, primed: marked('shadowdancer'),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      z: { name: 'Crossing Blades', share: 0.25, leap: { most: 2, reach: 6 }, slow: [0.4, 2], remark: true, text: 'the fangs cross on the blades in it: up to 2 other enemies within 6 m take 25% of the hit, are slowed by 40% for 2 seconds and are Bladed too.' },
      c: { name: 'Shadow Ring', share: 0.3, radius: 4, spare: true, slow: [0.3, 2], text: 'the blades in it ring as you trade places: every other enemy within 4 m takes 30% of the hit and is slowed by 30% for 2 seconds.' }, // (2.10.0) Shadow Swap's
      q: { name: 'Glint', share: 0.3, leap: { most: 2, reach: 7 }, remark: true, text: 'the kunai glances off the blades in it: up to 2 other enemies within 7 m take 30% of the hit and are Bladed too.' },
      x: { name: 'Light Fingers', share: 0.4, radius: 4, spare: true, slow: [0.4, 2], text: 'you lift it off the blades in it: every other enemy within 4 m takes 40% of the hit and is slowed by 40% for 2 seconds.' }, // (2.10.0) Pickpocket's (it was Whirl of Blades')
      b2: { name: 'Moonfall', share: 0.45, radius: 4.5, spare: true, stun: 0.5, text: 'the crescent rings on the blades: every other enemy within 4.5 m takes 45% of the hit and is stunned for half a second.' },
      b3: { name: 'Total Eclipse', share: 0.6, radius: 6, spare: true, remark: true, big: true, text: 'the dark closes over it: every other enemy within 6 m takes 60% of the hit and is Bladed too. The biggest of them.' },
    },
  },
  corsair: {
    primer: 'Rigged', primerSlot: 'b1', when: 'an enemy your coin rang off to or your Chain Shot caught in the last 6 seconds', mark: { slots: ['b1', 'b2'], lasts: 6, show: true }, primed: marked('corsair'),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      z: { name: 'Burning Rigging', self: 0.4, share: 0.3, leap: { most: 2, reach: 7 }, text: 'the fire climbs the rigging: the one it is tied to takes 40% of the hit over again, and up to 2 other enemies within 7 m take 30%.' },
      x: { name: 'Tangled Rigging', self: 0.3, share: 0.4, radius: 3.5, spare: true, slow: [0.4, 2], text: 'your hand catches the ropes as you pass: the one tied takes 30% of the hit over again, and every other enemy within 3.5 m takes 40% and is slowed by 40% for 2 seconds.' },
      q: { name: 'Powder Flash', self: 1, share: 0.4, radius: 3.5, spare: true, text: 'the shot sets off the powder on the rope: the one you shot takes the hit over again, and every other enemy within 3.5 m takes 40% of it (once a second).' },
      e: { name: 'Keelhaul', hold: 0.6, pull: 5, text: 'you haul on the rigging as you land: it is stunned for 0.6 seconds (a boss keeps its feet), and every other enemy within 5 m is dragged to it.' },
      c: { name: 'Cut the Line', share: 0.4, leap: { most: 3, reach: 7 }, slow: [0.3, 2], text: 'the line whips out as you trade places: up to 3 other enemies within 7 m take 40% of the hit and are slowed by 30% for 2 seconds.' },
      r: { name: 'Broadside', self: 0.8, share: 0.5, radius: 6, spare: true, remark: true, big: true, text: 'the cannons follow the rope: the one it is tied to takes 80% of the hit over again, and every other enemy within 6 m takes 50% and is Rigged (once a second). The biggest of them.' },
    },
  },
  // (1.57) The Ley Mage: an enemy that bears her Ley Mark (Ley Well lays it). The mark is the point of the Well: her
  // other skills strike it 15% harder (that is her gain on a lone boss), and each sets off its own reaction onto the
  // others near it. (Unspared, Convergence more than doubled her: measured.)
  leymage: {
    primer: 'Ley Mark', primerSlot: 'z', when: 'an enemy that bears your Ley Mark', primed: (w, e, pid) => (e.leyMarkT > w.time && e.leyMarkPid === pid ? e : null),
    by: {
      // (1.72) every skill of the kit that strikes reacts now. Ko Ko, 10 December 2026: "Every skill in each subclass should feel well inter-twined and important with unique twists"
      q: { name: 'Bolt Along the Line', share: 0.3, leap: { most: 2, reach: 9 }, text: 'the bolt runs on along the mark: up to 2 other enemies within 9 m take 30% of the hit.' },
      w: { name: 'Charged Circle', share: 0.35, radius: 4.5, spare: true, text: 'the circle charges round the mark: every other enemy within 4.5 m takes 35% of the hit.' },
      e: { name: 'Ley Flare', share: 0.3, radius: 3, spare: true, text: 'the step flares on the mark: every other enemy within 3 m takes 30% of the hit.' },
      c: { name: 'Falling Together', share: 0.35, radius: 5.5, spare: true, stun: 0.3, text: 'what falls on the mark falls on its neighbours: every other enemy within 5.5 m takes 35% of the hit and is stunned for 0.3 seconds.' },
      b3: { name: 'Eruption Line', share: 0.4, radius: 4.8, spare: true, text: 'the ground breaks along the mark: every other enemy within 4.8 m takes 40% of the hit.' },
      x: { name: 'Split Light', share: 0.4, leap: { most: 3, reach: 7 }, text: 'the mark splits the star: up to 3 other enemies within 7 m take 40% of the hit and are marked too.',
        then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { leyMarkOn(w, o, d.pid); } } },
      b1: { name: 'Ringing Orbit', share: 0.5, radius: 4, spare: true, text: 'the orbit rings on it: every other enemy within 4 m of the marked one takes 50% of the hit.' },
      b2: { name: 'Crosscurrent', share: 0.5, leap: { most: 2, reach: 9 }, text: 'the tether runs on through the mark: up to 2 other enemies within 9 m take 50% of the hit and are marked too.',
        then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { leyMarkOn(w, o, d.pid); } } },
      r: { name: 'Convergence', share: 0.7, radius: 7, spare: true, big: true, text: 'every line meets at the mark: every other enemy within 7 m takes 70% of the hit and is marked. The biggest of them.',
        then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { leyMarkOn(w, o, d.pid); } } },
    },
  },
  ...on(M_REACTIONS), // (the Mender: menderpaths.js, only while it is open)
};

// (1.75) X and C react too (sim/enlight.js): Ko Ko wanted them "extra special with even more unique effects and chaining".
// Each subclass's X spreads its primer or its hit; its C is one of its biggest reactions.
const burnsOn = (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addBurn(o, rx.burns); };
const frostOn = (w, { struck, rx }) => { for (const o of struck) if (!o.dead) w.addFrost(o, rx.frost); };
const woundsOn = (w, { struck, rx, d }) => { for (const o of struck) if (!o.dead) { o.woundN = Math.min(5, (o.woundN || 0) + rx.wounds); o.woundT = 8; o.woundPid = d.pid; } };
const leyOn = (w, { struck, d }) => { for (const o of struck) if (!o.dead) leyMarkOn(w, o, d.pid); };
const ENL_REACT = {
  berserker: {
    en1: { name: 'Blood Price', share: 0.3, leap: { most: 3, reach: 9 }, remark: true, text: 'the tether pulls the gash along: up to 3 other enemies within 9 m take 30% of the hit and are Gashed.' },
    en2: { name: 'Red Wave', share: 0.5, radius: 6, spare: true, stun: 0.5, text: 'the gash breaks like a wave: every other enemy within 6 m takes 50% of the hit and is stunned for half a second.' },
  },
  bulwark: {
    en1: { name: "Dawn's Rebuke", share: 0.3, radius: 4, spare: true, mend: 0.02, text: 'the light rebukes the one you hold: every other enemy within 4 m takes 30% of the hit, and you get 2% of your health back.' },
    en2: { name: 'Sanctus', share: 0.6, radius: 7, spare: true, stun: 0.8, text: 'the bell rings true on the one you hold: every other enemy within 7 m takes 60% of the toll and is stunned for 0.8 seconds.' },
  },
  samurai: {
    en1: { name: 'Answered Blade', share: 0.35, leap: { most: 2, reach: 6 }, wounds: 1, text: 'the answer cuts on through the wounds: up to 2 other enemies within 6 m take 35% of the hit and an Open Wound.', then: woundsOn },
    en2: { name: 'Petal Storm', share: 0.5, radius: 5, spare: true, wounds: 1, text: 'the blossoms scatter off the wounds: every other enemy within 5 m takes 50% of the hit and an Open Wound.', then: woundsOn },
  },
  sharpshooter: {
    en1: { name: 'Bone Splinters', share: 0.3, leap: { most: 3, reach: 8 }, text: 'the snare splinters off the dragon\'s bite: up to 3 other enemies within 8 m take 30% of the hit.' },
    en2: { name: "Wyrm's Roar", share: 0.6, radius: 6, spare: true, text: 'the dragonfire roars off the dragon: every other enemy within 6 m takes 60% of the lance.' },
  },
  windrunner: {
    en1: { name: 'Crosswind', share: 0.3, leap: { most: 3, reach: 8 }, remark: true, text: 'the road blows on through it: up to 3 other enemies within 8 m take 30% of the hit and are Windswept.' },
    en2: { name: 'Downburst', share: 0.5, radius: 6, spare: true, pull: 4, text: 'the storm comes down on it: every other enemy within 6 m takes 50% of the strike and is drawn in.' },
  },
  grovekeeper: {
    en1: { name: 'Sprouting', share: 0.3, radius: 4, hold: 0.4, text: 'the seed bursts in the thorns: it is held for 0.4 seconds, and everything within 4 m takes 30% of the hit.' },
    en2: { name: 'Deep Roots', share: 0.6, radius: 7, text: 'the root drinks from the thorns: everything within 7 m takes 60% of the hit.' },
  },
  assassin: {
    en1: { name: 'Mark Spreads', share: 0.35, leap: { most: 2, reach: 7 }, text: 'the brand finds the next opening: up to 2 other enemies within 7 m take 35% of the hit.',
      then: (w, { struck, d }) => { for (const o of struck) if (!o.dead) { o.exposedT = Math.max(o.exposedT || 0, 3); o.exposedPid = d.pid; } } },
    en2: { name: 'Last Dance', share: 0.6, radius: 5, text: 'the waltz ends in the opening: everything within 5 m takes 60% of the hit.' },
  },
  shadowdancer: {
    en1: { name: 'Puppet Strings', share: 0.3, leap: { most: 3, reach: 8 }, remark: true, text: 'the puppet pulls its strings on the cut: up to 3 other enemies within 8 m take 30% of the hit and are Bladed.' },
    en2: { name: 'Through the Dark', share: 0.5, radius: 6, spare: true, text: 'the gate opens on the cut: every other enemy within 6 m takes 50% of the hit.' },
  },
  corsair: {
    en1: { name: 'Black Powder', share: 0.35, radius: 4, text: 'the powder catches on the rigging: everything within 4 m takes 35% of the hit.' },
    en2: { name: 'Drowned Deck', share: 0.6, radius: 6, stun: 0.5, text: 'the kraken drags the rigging under: everything within 6 m takes 60% of the slam and is stunned for half a second.' },
  },
  pyromancer: {
    en1: { name: 'Kindling', share: 0.3, leap: { most: 3, reach: 8 }, burns: 2, text: 'what you run through throws sparks off the fire: up to 3 other enemies within 8 m take 30% of the hit and 2 burns.', then: burnsOn },
    en2: { name: 'Solar Flare', share: 0.6, radius: 6, spare: true, burns: 3, text: 'the sun flares off the fire: every other enemy within 6 m takes 60% of the fall and 3 burns.', then: burnsOn },
  },
  frostbinder: {
    en1: { name: 'Rime Echo', share: 0.3, radius: 4, spare: true, frost: 1, text: 'the dome rings off the frost: every other enemy within 4 m takes 30% of the hit and a Hoarfrost.', then: frostOn },
    en2: { name: 'Glacial Heart', share: 0.6, radius: 7, spare: true, frost: 2, text: 'the cold reaches the heart of the frost: every other enemy within 7 m takes 60% of the hit and 2 Hoarfrost.', then: frostOn },
  },
  leymage: {
    en1: { name: 'Ley Echo', share: 0.3, leap: { most: 3, reach: 8 }, text: 'the hole pulls through the mark: up to 3 other enemies within 8 m take 30% of the hit and are Ley Marked.', then: leyOn },
    en2: { name: 'Convergent Lines', share: 0.6, radius: 6, spare: true, text: 'the beams meet at the mark: every other enemy within 6 m takes 60% of the hit and is Ley Marked.', then: leyOn },
  },
  ...on(M_ENL_BY), // (the Mender: menderpaths.js, only while it is open)
};
for (const [spec, by] of Object.entries(ENL_REACT)) if (REACTIONS[spec]) Object.assign(REACTIONS[spec].by, by);

/** The reaction a skill sets off for this subclass, or null. */
export const reactionOf = (spec, slot) => (REACTIONS[spec] && REACTIONS[spec].by[slot]) || null;

/**
 * (skills rework, 14 December 2026) Passives are levelled now, with subclass points (Ko Ko: "I want the passive to be
 * leveled rather than spawning in with it, same for every passive"): a passive at level L of PASSIVE_MAX gives L/MAX of
 * its strength (what it gave before is its top level); its reach, its counts and its timings stay as they are. These say
 * which of each passive's numbers are its strength.
 */
export const PASSIVE_MAX = 5;
const PR_STRENGTH = {
  redMist: ['max'], noMercy: ['amp'], resolve: ['per'], bastion: ['most', 'crit'], stillness: ['crit'], oneCut: ['per'],
  tailwind: ['back'], galeHeart: ['more'], keenEdge: ['base', 'crit'], coup: ['amp', 'back'], twinShadows: ['amp'],
  moonlit: ['crit'], barrels: ['amp'], nerve: ['per'], kindling: ['per'], phoenix: ['per'], coldFocus: ['more'],
  winter: ['amp'], clearSight: ['per', 'max'], leyHeart: ['amp'], huntersEye: ['crit'], dragonBlood: ['per'],
  deepRoots: ['amp'], oldGrowth: ['per'],
  ...on(M_PR_STRENGTH), // (the Mender: menderpaths.js, only while it is open)
};
const RULE_STRENGTH = {
  corsair: ['more', 'skip', 'slow'], pyromancer: ['share'], frostbinder: ['stun'], leymage: ['share'], sharpshooter: ['per'],
  grovekeeper: ['slow', 'heal'], assassin: ['share'], shadowdancer: ['slow'], windrunner: ['per'], samurai: ['share'],
  bulwark: [],
};
const scaledCache = new Map();
/** A passive's numbers at a share `f` of its strength (cached: there are only five levels). */
function scaledOf(table, keys, name, f) {
  const base = table[name];
  if (!base || !(f < 1)) return base;
  const id = (table === PR ? 'p:' : 'r:') + name + ':' + f;
  let c = scaledCache.get(id);
  if (!c) { c = Object.assign({}, base); for (const key of keys[name] || []) { const inv = key[0] === '/', k = inv ? key.slice(1) : key; if (typeof c[k] === 'number') c[k] = inv ? c[k] / f : c[k] * f; } /* ('/per': a number the strength divides, as Red Mist's 1% for every `per`% missing) */ scaledCache.set(id, c); }
  return c;
}
export const prScaled = (name, f) => scaledOf(PR, PR_STRENGTH, name, f);
export const ruleScaled = (spec, f) => scaledOf(RULES, RULE_STRENGTH, spec, f);
export const chainMethods = {
  /** (skills rework) a levelled passive's numbers, by the level it has (mods.pr[name] is its share, 0 to 1) */
  prK(name) { const pr = this.mods.pr; return prScaled(name, pr && pr[name] > 0 ? pr[name] : 1); },
  /** (skills rework) the subclass's rule passive's numbers, by its level (mods.pRuleLv) */
  ruleK(spec) { return ruleScaled(spec, this.mods.pRuleLv > 0 ? this.mods.pRuleLv : 1); },
  /** (1.58) Each step: the Windrunner's Running Draw counts the ground she covers. */
  passiveTick(p) {
    if (this.mods.pRule !== 'windrunner') return;
    const K = this.ruleK('windrunner');
    if (p.runAt) { const d = dist(p.x, p.z, p.runAt[0], p.runAt[1]); if (d < 3) p.runD = (p.runD || 0) + d; } // (a blink or a new map is not running)
    p.runAt = [p.x, p.z];
    while ((p.runD || 0) >= K.run) { p.runD -= K.run; if ((p.runN || 0) < K.max) { p.runN = (p.runN || 0) + 1; this.emit('runDraw', { n: p.runN, max: K.max, x: p.x, z: p.z }); } else p.runD = 0; }
  },
  /** (1.58) Before a hit's damage is settled: what a passive's rule multiplies it by. */
  passiveBefore(e, opts) {
    const p = this.player;
    const skill = opts.source && !opts.basic && !opts.dot && !opts.chainEcho && !opts.sigPet && !opts.sigEcho;
    if (skill && this.mods.pRule === 'sharpshooter') {
      const K = this.ruleK('sharpshooter');
      p.needleN = p.needleId === e.id ? Math.min(K.max, (p.needleN || 0) + 1) : 0;
      p.needleId = e.id;
      return 1 + K.per * p.needleN;
    }
    if (skill && this.mods.pRule === 'corsair') {
      const K = this.ruleK('corsair');
      p.loadN = (p.loadN || 0) + 1;
      if (p.loadN >= K.every) { p.loadN = 0; p.loadedHit = e.id; return 1 + K.more; }
      return 1;
    }
    if (this.mods.pRule === 'windrunner' && p.runN > 0 && opts.source && !opts.basic && !opts.dot && !opts.chainEcho && !opts.sigPet) {
      const K = this.ruleK('windrunner'), n = p.runN;
      p.runN = 0;
      if (p.cd && p.cd.e > 0) this.cdShave('e', K.roll * n);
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
      const K = this.ruleK('corsair'); p.loadedHit = null;
      let near = null, best = K.reach;
      for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn') continue; const dd = dist(o.x, o.z, e.x, e.z) - o.radius; if (dd < best) { best = dd; near = o; } }
      for (const o of [e, near]) if (o && !o.dead && !o.def.boss) { o.slowT = K.secs; o.slow = Math.max(o.slow || 0, K.slow); }
      if (near) this.hitEnemy(near, dmg * K.skip / (1 + K.more), { source: opts.source, chainEcho: true, canCrit: false });
      this.emit('chain', { spec: 'corsair', slot: 'p1', name: 'Loaded', x: e.x, z: e.z, n: near ? 1 : 0, ...(near ? { to: [[near.x, near.z]] } : {}) });
    } else if (rule === 'frostbinder' && !e.dead && ((e.frostT > 0 && e.frostStacks >= this.ruleK('frostbinder').frost) || e.iceT > 0) && !(e.brittleAt > this.time)) {
      const K = this.ruleK('frostbinder'); e.brittleAt = this.time + K.icd;
      if (e.def.boss) this.addPosture(e, 1, false); else this.stun(e, K.stun);
      this.emit('chain', { spec: 'frostbinder', slot: 'p2', name: 'Brittle', x: e.x, z: e.z, n: 1 });
    } else if (rule === 'leymage' && e.leyMarkT > this.time && e.leyMarkPid === this.cur.pid && opts.source !== LEY_MARK.slot) {
      const K = this.ruleK('leymage'), at = p.twinAt || (p.twinAt = {});
      if (!(at[opts.source] > this.time)) {
        const others = this.enemies.filter((o) => !o.dead && o !== e && o.state !== 'spawn' && o.leyMarkT > this.time && o.leyMarkPid === this.cur.pid && dist(o.x, o.z, e.x, e.z) <= K.reach + o.radius);
        if (others.length) { at[opts.source] = this.time + CHAIN.icd; for (const o of others) this.hitEnemy(o, dmg * K.share, { source: opts.source, chainEcho: true, fielded: true, canCrit: false }); this.emit('chain', { spec: 'leymage', slot: 'p1', name: 'Twin Quarry', x: e.x, z: e.z, n: others.length, to: others.slice(0, 4).map((o) => [o.x, o.z]) }); }
      }
    }
    if (rule === 'assassin' && !e.dead) {
      const K = this.ruleK('assassin');
      if (e.debtT > this.time && e.debtPid === this.cur.pid) e.debtSum += dmg * K.share;
      else if (!(e.debtWait > this.time)) { e.debtT = this.time + K.secs; e.debtPid = this.cur.pid; e.debtSum = dmg * K.share; e.debtWait = this.time + K.secs + 0.2; this.delayed.push({ t: K.secs, kind: 'chain', debt: true, pid: this.cur.pid, id: e.id, x: e.x, z: e.z }); this.emit('debt', { id: e.id, x: e.x, z: e.z, secs: K.secs }); }
    } else if (rule === 'shadowdancer') {
      const K = this.ruleK('shadowdancer');
      p.ringN = (p.ringN || 0) + 1;
      if (p.ringN >= K.hits) {
        p.ringN = 0;
        let n = 0;
        for (const o of this.enemies) { if (o.dead || o.state === 'spawn' || dist(o.x, o.z, p.x, p.z) > K.radius + o.radius) continue; n++; if (!o.def.boss) { o.slowT = K.secs; o.slow = Math.max(o.slow || 0, K.slow); } }
        this.drawIn(p.x, p.z, K.radius, 'p2', { stop: 0.9 });
        this.emit('chain', { spec: 'shadowdancer', slot: 'p2', name: 'Ring of Blades', x: p.x, z: p.z, n, radius: K.radius });
      }
    }
    if (rule === 'samurai') {
      const K = this.ruleK('samurai'), F = p.flow && this.time - p.flow.at <= K.window ? p.flow : { seq: [], at: 0 };
      if (F.seq[F.seq.length - 1] !== opts.source) {
        if (F.seq.includes(opts.source)) F.seq = [opts.source]; else F.seq.push(opts.source);
      } else if (this.time - F.at > 0.5) F.seq = [opts.source]; // the same skill again: the count starts over
      F.at = this.time; p.flow = F;
      if (F.seq.length >= 3) {
        p.flow = { seq: [], at: 0 };
        this.delayed.push({ t: 0.3, kind: 'chain', echo: true, pid: this.cur.pid, id: e.id, x: e.x, z: e.z, dmg: dmg * K.share, name: 'Flowing Water', spec: 'samurai', slot: opts.source });
      }
    } else if (rule === 'bulwark' && e.tauntT > 0 && e.tauntPid === this.cur.pid && !(p.oathlineAt > this.time)) {
      const K = this.ruleK('bulwark');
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
    const K = this.ruleK('pyromancer');
    if (!(stacks > 0)) return;
    let near = null, best = K.reach;
    for (const o of this.enemies) { if (o.dead || o === e || o.state === 'spawn') continue; const dd = dist(o.x, o.z, e.x, e.z) - o.radius; if (dd < best) { best = dd; near = o; } }
    if (!near) return;
    this.addBurn(near, Math.max(1, Math.round(stacks * K.share)), true);
    this.emit('chain', { spec: 'pyromancer', slot: 'p2', name: 'Living Ember', x: e.x, z: e.z, n: 1, to: [[near.x, near.z]] });
  },
  /** (1.59) Fallen Bloom (the Grovekeeper's passive): where an enemy she kills falls, a bloom slows the rest and mends her. */
  bloomKill(e) {
    const p = this.player, K = this.ruleK('grovekeeper');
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
    if (near && blow > 0) this.delayed.push({ t: 0.12, kind: 'chain', lust: true, pid: this.cur.pid, id: near.id, x: e.x, z: e.z, dmg: blow * LUST.leap * (this.mods.pBloodlust || 1) });
    this.emit('chain', { spec: 'berserker', slot: 'p2', name: 'Bloodlust', x: e.x, z: e.z, n: p.lustN, ...(near ? { to: [[near.x, near.z]] } : {}) });
  },
  // ---- (1.62) the other twenty-four passives (PR above)
  /** Before a hit's damage is settled: what these passives multiply it by. */
  prBefore(e, opts) {
    const pr = this.mods.pr, p = this.player, pid = this.cur.pid, now = this.time;
    if (!pr || !p || opts.raw || opts.chainEcho) return 1;
    const skill = !!opts.source && !opts.basic && !opts.dot && !opts.sigPet && !opts.sigEcho;
    const mine = (spec) => e.cmT > now && e.cmPid === pid && e.cmSpec === spec;
    let k = 1;
    if (pr.redMist) k *= 1 + this.prK('redMist').max * this.rageOf(p);
    if (pr.noMercy && mine('berserker')) k *= 1 + this.prK('noMercy').amp;
    if (pr.resolve && p.resolveT > now) k *= 1 + this.prK('resolve').per * (p.resolveN || 0);
    if (pr.bastion && skill && p.bastion > 0.02) {
      k *= 1 + this.prK('bastion').most * Math.min(1, p.bastion);
      this.emit('chain', { spec: 'bulwark', slot: 'p3', name: "Dawn's Weight", x: e.x, z: e.z, n: 1, big: p.bastion >= 0.5 });
      p.bastion = 0;
    }
    if (pr.oneCut && skill) { let n = 0; for (const s in p.cd) if (p.cd[s] > 0 && s !== opts.source) n++; k *= 1 + this.prK('oneCut').per * Math.min(this.prK('oneCut').max, n); }
    if (pr.galeHeart && opts.basic && !opts.dot) {
      p.galeN = (p.galeN || 0) + 1;
      if (p.galeN >= this.prK('galeHeart').every) {
        p.galeN = 0; k *= 1 + this.prK('galeHeart').more;
        const M = REACTIONS.windrunner.mark, fresh = !mine('windrunner');
        e.cmT = now + M.lasts; e.cmPid = pid; e.cmSpec = 'windrunner';
        if (fresh) this.emit('primed', { spec: 'windrunner', name: 'Windswept', id: e.id, x: e.x, z: e.z, lasts: M.lasts });
      }
    }
    if (pr.coup && !e.def.dummy && e.hp < e.maxHp * this.prK('coup').below) k *= 1 + this.prK('coup').amp;
    if (pr.twinShadows && this.shadows.some((s) => s.pid === pid && dist(s.x, s.z, e.x, e.z) <= this.prK('twinShadows').reach + e.radius)) k *= 1 + this.prK('twinShadows').amp;
    if (pr.barrels && p.diceT > 0) k *= 1 + this.prK('barrels').amp;
    if (pr.kindling && e.burnT > 0 && !opts.dot) k *= 1 + this.prK('kindling').per * Math.min(this.prK('kindling').max, e.burnStacks || 0);
    if (pr.phoenix && p.stokeT > now) k *= 1 + this.prK('phoenix').per * (p.stokeN || 0);
    if (pr.coldFocus && skill && e.frostT > 0 && e.frostStacks >= this.prK('coldFocus').frost && !(p.coldAt > now)) {
      p.coldAt = now + this.prK('coldFocus').icd; opts.forceCrit = true; k *= 1 + this.prK('coldFocus').more;
      this.emit('chain', { spec: 'frostbinder', slot: 'p1', name: 'Cold Focus', x: e.x, z: e.z, n: 1 });
    }
    if (pr.winter && e.frostT > 0 && e.frostStacks > 0) k *= 1 + this.prK('winter').amp;
    if (pr.clearSight && e.leyMarkT > now && e.leyMarkPid === pid && e.leySince <= now) k *= 1 + Math.min(this.prK('clearSight').max, this.prK('clearSight').per * (now - e.leySince));
    if (pr.leyHeart && p.ley && dist(e.x, e.z, p.x, p.z) <= p.ley.r + e.radius) /* (2.90.0) her circle goes where she goes; it only ever counted in the Second Circle */ k *= 1 + this.prK('leyHeart').amp;
    if (pr.dragonBlood && p.dbT > now) k *= 1 + this.prK('dragonBlood').per * (p.dbN || 0);
    if (pr.deepRoots && this.turrets.some((t) => t.pid === pid && dist(t.x, t.z, p.x, p.z) <= this.prK('deepRoots').reach)) k *= 1 + this.prK('deepRoots').amp;
    if (pr.oldGrowth) k *= 1 + this.prK('oldGrowth').per * (p.growN || 0);
    return k;
  },
  /** A hit that crit: the points these passives add to its critical damage (2.0 + points). */
  prCrit(e, opts) {
    const pr = this.mods.pr, p = this.player, pid = this.cur.pid, now = this.time;
    if (!pr || opts.raw || opts.chainEcho) return 0;
    let add = pr.dwZenith ? this.menderCrit(e) : 0; // sim/menderkit.js
    if (pr.bastion) add += this.prK('bastion').crit;
    if (pr.stillness && e.woundT > 0 && e.woundN >= this.prK('stillness').wounds && e.woundPid === pid) add += this.prK('stillness').crit;
    if (pr.keenEdge) add += this.prK('keenEdge').base;
    if (pr.keenEdge && !this.enemies.some((o) => o !== e && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= this.prK('keenEdge').alone + o.radius)) add += this.prK('keenEdge').crit;
    if (pr.moonlit && e.cmT > now && e.cmPid === pid && e.cmSpec === 'shadowdancer') add += this.prK('moonlit').crit;
    if (pr.huntersEye && REACTIONS.sharpshooter.primed(this, e, pid)) add += this.prK('huntersEye').crit;
    if (pr.nerve && !opts.dot) { add += this.prK('nerve').per * (p.nerveN || 0); p.nerveN = Math.min(this.prK('nerve').max, (p.nerveN || 0) + 1); }
    return add;
  },
  /** A hit that could have crit and did not: the Corsair's streak ends. */
  prNoCrit(opts) { const p = this.player; if (this.mods.pr.nerve && !opts.dot && !opts.chainEcho && p.nerveN) p.nerveN = 0; },
  /** After a hit. */
  prStruck(e, dmg, opts) {
    const pr = this.mods.pr, p = this.player, pid = this.cur.pid, now = this.time;
    if (!pr || !p) return;
    if (pr.dragonBlood && opts.sigPet) { p.dbN = Math.min(this.prK('dragonBlood').max, (p.dbT > now ? p.dbN || 0 : 0) + 1); p.dbT = now + this.prK('dragonBlood').lasts; }
    if (pr.oldGrowth && !opts.dot) { if (!(p.growHitAt > now - this.prK('oldGrowth').rest)) p.growNext = now + this.prK('oldGrowth').every; p.growHitAt = now; }
    if (!opts.source || opts.basic || opts.dot || opts.chainEcho || opts.sigPet || opts.sigEcho) return;
    if (pr.resolve && e.tauntT > 0 && e.tauntPid === pid) {
      const was = p.resolveT > now ? p.resolveN || 0 : 0;
      p.resolveN = Math.min(this.prK('resolve').max, was + 1); p.resolveT = now + this.prK('resolve').lasts;
      if (p.resolveN > was) this.emit('chain', { spec: 'bulwark', slot: 'p1', name: `Resolve ${p.resolveN}`, x: p.x, z: p.z, n: p.resolveN });
    }
    if (pr.tailwind && opts.source === 'q') {
      if (!(p.twUntil > now)) { p.twUntil = now + 0.5; p.twN = 0; }
      if (p.twN < this.prK('tailwind').most) { p.twN++; for (const s in p.cd) if (s !== 'q' && p.cd[s] > 0) this.cdShave(s, this.prK('tailwind').back); if (p.twN === 1) this.emit('chain', { spec: 'windrunner', slot: 'p2', name: 'Tailwind', x: p.x, z: p.z, n: 1 }); }
    }
  },
  /** Each step. */
  prTick(p) {
    const pr = this.mods.pr, now = this.time, pid = this.cur.pid;
    if (pr.winter && !p.dead && !(p.winterAt > now)) {
      p.winterAt = now + this.prK('winter').every;
      if (!(this.map && this.map.safe)) for (const o of this.enemies) if (!o.dead && o.state !== 'spawn' && !o.wyrmId && dist(o.x, o.z, p.x, p.z) <= this.prK('winter').reach + o.radius) this.addFrost(o, 1);
    }
    if (pr.oldGrowth) {
      if (p.growN > 0 && !(p.growHitAt > now - this.prK('oldGrowth').rest)) { p.growN = 0; p.growNext = 0; }
      else if (p.growHitAt > now - this.prK('oldGrowth').rest && p.growNext > 0 && now >= p.growNext && (p.growN || 0) < this.prK('oldGrowth').max) {
        p.growN = (p.growN || 0) + 1; p.growNext = now + this.prK('oldGrowth').every;
        this.emit('chain', { spec: 'grovekeeper', slot: 'p3', name: `Old Growth ${p.growN}`, x: p.x, z: p.z, n: p.growN });
      }
    }
    if (pr.resolve && p.resolveN > 0 && !(p.resolveT > now)) p.resolveN = 0;
    void pid;
  },
  /** An enemy this hero killed. */
  prKill(e) {
    const pr = this.mods.pr, p = this.player;
    if (!pr || !p || p.dead || !p.cd) return;
    if (pr.noMercy && e.cmT > this.time && e.cmPid === this.cur.pid && e.cmSpec === 'berserker' && p.cd.z > 0) { p.cd.z = 0; this.emit('chain', { spec: 'berserker', slot: 'p3', name: 'No Mercy', x: e.x, z: e.z, n: 1 }); }
    if (pr.coup) for (const s of ['b1', 'b2', 'b3']) if (p.cd[s] > 0) this.cdShave(s, this.prK('coup').back); // (a kill already readies his Q, W and E)
  },
  /** A blow this hero takes: what these passives take off it (a share), and what the Bulwark's shield stores. */
  prGuard(p) { const pr = this.mods.pr; return pr && pr.resolve && p.resolveT > this.time ? this.prK('resolve').per * (p.resolveN || 0) : 0; },
  prStore(p, raw, dealt) {
    if (!this.mods.pr || !this.mods.pr.bastion || !(raw > dealt)) return;
    const was = p.bastion || 0;
    p.bastion = Math.min(1, was + ((raw - dealt) * this.prK('bastion').keep) / (this.prK('bastion').cap * p.stats.maxHp));
    if (was < 1 && p.bastion >= 1) this.emit('chain', { spec: 'bulwark', slot: 'p3', name: 'Shield full', x: p.x, z: p.z, n: 1 });
  },
  /** Is this enemy primed for this hero's kit (the hero whose turn it is)? Returns what primes it, or null. */
  chainPrimer(e, spec) {
    const R = REACTIONS[spec];
    return R && R.primed ? R.primed(this, e, this.cur.pid) : null;
  },
  /** Every hit passes here (world.js hitEnemy): a skill striking a primed enemy sets off its reaction. */
  chainStruck(e, dmg, opts) {
    const p = this.player, spec = p && p.spec, R = spec && REACTIONS[spec];
    if (!R || !opts || (opts.wave && p.spec !== 'samurai') /* (2.63.0) X's waves: it would set off what it has just laid */ || opts.chainEcho || opts.dot || opts.sigPet || opts.basic || !(dmg > 0)) return;
    if (R.mark && (R.mark.slots ? R.mark.slots.includes(opts.source) : opts.source === R.mark.slot)) { // (1.60) a mark laid by one skill (1.62: or two), for the others
      if (!e.dead && this.abilityUnlocked(opts.source)) { const fresh = !(e.cmT > this.time && e.cmSpec === spec && e.cmPid === this.cur.pid); e.cmT = this.time + R.mark.lasts; e.cmPid = this.cur.pid; e.cmSpec = spec; if (fresh && R.mark.show) this.emit('primed', { spec, name: R.primer, id: e.id, x: e.x, z: e.z, lasts: R.mark.lasts }); }
      return;
    }
    if (spec === 'leymage' && opts.source === LEY_MARK.slot && !e.dead) { const fresh = !(e.leyMarkT > this.time); leyMarkOn(this, e, this.cur.pid); if (fresh) this.emit('leyMark', { id: e.id, x: e.x, z: e.z, lasts: LEY_MARK.lasts }); return; } // (1.57) the Lance lays the mark
    if (spec === 'assassin' && opts.source === 'z' && !e.dead && NEEDLE.expose > 0) this.delayed.push({ t: 0.1, kind: 'chain', expose: NEEDLE.expose, id: e.id, pid: this.cur.pid }); // (1.71.10) the needle leaves an opening
    const rx = R.by[opts.source];
    if (!rx || !this.abilityUnlocked(opts.source)) return;
    // (1.56) one reaction per skill each second, whoever it strikes: per enemy, a skill that caught five primed enemies
    // set off five bursts, each onto the other four
    const at = p.chainAt || (p.chainAt = {});
    if (at[opts.source] > this.time) return;
    const prime = this.chainPrimer(e, spec);
    if (!prime) return;
    at[opts.source] = this.time + CHAIN.icd;
    if (this.mods.pr && this.mods.pr.phoenix) { p.stokeN = Math.min(this.prK('phoenix').max, (p.stokeT > this.time ? p.stokeN || 0 : 0) + 1); p.stokeT = this.time + this.prK('phoenix').lasts; } // (1.62) Phoenix Heart
    this.delayed.push({ t: 0.08, kind: 'chain', spec, slot: opts.source, pid: this.cur.pid, id: e.id, x: e.x, z: e.z, dmg, primeId: prime.id });
  },
  /** A reaction lands (a moment after the hit that set it off, so the two read as cause and effect). */
  chainDelayed(d) {
    if (d.follow) return this.followDelayed(d); // (1.72) a follow-up's burst, leap or second blow (sim/follows.js)
    if (d.expose) { const o = this.enemyById(d.id); if (o && !o.dead) { o.exposedT = Math.max(o.exposedT || 0, d.expose); o.exposedPid = d.pid; } return; } // (1.71.10) Black Needle's opening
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
        if (rx.share) this.hitEnemy(o, d.dmg * rx.share, { source: d.slot, chainEcho: true, canCrit: false });
        if (rx.stun && !o.dead && !o.def.boss) this.stun(o, rx.stun);
        struck.push(o);
      }
    }
    if (rx.slowBy) for (const o of struck) if (!o.dead && !o.def.boss) { o.slowT = 2; o.slow = Math.max(o.slow || 0, rx.slowBy); }
    // (1.62) what a reaction may do besides strike
    let moved = 0;
    if (rx.self && e && live(e)) this.hitEnemy(e, d.dmg * rx.self, { source: d.slot, chainEcho: true, canCrit: false }); // the one that set it off takes its own share
    if (rx.hold && e && !e.dead && !e.def.boss && !e.def.dummy) this.stun(e, rx.hold);
    if (rx.pull) for (const o of this.enemies) {
      if (!live(o) || o.id === d.id || o.def.boss || o.def.dummy) continue;
      const dd = dist(o.x, o.z, x, z);
      if (dd > rx.pull + o.radius) continue;
      const gap = Math.max(0, dd - (o.radius + (e ? e.radius : 0.6) + 0.3)), d1 = Math.max(0.01, dd);
      o.kx = ((x - o.x) / d1) * gap * 9; o.kz = ((z - o.z) / d1) * gap * 9; moved++; // (knockback slows at 9/s)
    }
    if (rx.slow) for (const o of struck) if (!o.dead && !o.def.boss) { o.slowT = Math.max(o.slowT || 0, rx.slow[1]); o.slow = Math.max(o.slow || 0, rx.slow[0]); }
    if (rx.remark) { const M = REACTIONS[d.spec].mark; for (const o of struck) if (!o.dead) { o.cmT = this.time + M.lasts; o.cmPid = d.pid; o.cmSpec = d.spec; } }
    if (rx.mend || rx.back) {
      const p = this.player;
      if (rx.mend && p && !p.dead) this.healPlayer(p.stats.maxHp * rx.mend * (rx.mendEach ? Math.min(5, struck.length) : 1), true);
      if (rx.back && p && p.cd && p.cd[rx.back[0]] > 0) p.cd[rx.back[0]] = Math.max(0, p.cd[rx.back[0]] - rx.back[1]);
    }
    if (rx.then) rx.then(this, { e, d, struck, rx, prime });
    if (d.spec === 'sharpshooter') this.dragonFeed(this.player, DRAGON.hunger.answer * Math.min(DRAGON.hunger.most, Math.max(1, struck.length))); // (28 Dec) it is her dragon that answers, and it eats
    this.emit('chain', { spec: d.spec, slot: d.slot, name: rx.name, big: !!rx.big, x, z, n: struck.length || moved, ...(rx.radius || rx.pull ? { radius: rx.radius || rx.pull } : {}), ...(to ? { to } : {}) });
  },
};
