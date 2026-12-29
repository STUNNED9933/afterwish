// (2.12.3) Job upgrades. Ko Ko, 20 December 2026: "i think skill evolutions are too confusing, and players will likely
// want to optimize their kits. For variety, can we have something else preferrably more simple but new." He chose job
// upgrades: no choices. With each Job Advancement (the 2nd, the 3rd, the 4th) a signature skill gains its next trick, on
// its own, for good. Nothing to pick or optimise, and each advancement visibly changes how the skills play. What a skill
// gains at a job is kept a surprise until then (Ko Ko, 1.74.31: no spoilers before the advancement).
//
// The tricks were written as 2.8.0's Evolutions (two a tier, to pick between); each job now brings the one that suits the
// class best (the reasons by each), and the rest wait in OPTS for a later job or another skill.
//
// (2.8.0) Evolutions (docs/design/kits-8-strings-evolve.md, section 4). Ko Ko, 19 December 2026: "Job advancements should
// lead to better skills and skill evolutions ... must have diversity in skills that lets players experience new things";
// and "some skills should be able to cause unique effects" (not more damage, not faster). Lost Ark's tiers, as he chose:
// each skill has a tier that opens with each Job Advancement (I with the 2nd Job, II with the 3rd, III with the 4th); in
// each tier you pick one of two, and change your picks freely outside a fight. Every option changes what the skill does
// (test/kits8.test.mjs fails one that only changes numbers); the two of a tier are sideways, each better somewhere.
//
// A hero's picks: player.evo = { slot: [tier I id, tier II id, tier III id] } (saved; an old save has none). An option
// works only while its tier is open and the skill is the one it was made for (`skill`: a subclass's own skill on that
// key has its own evolutions, or none yet).
//
// The Archer's are first (her Tripline and Bank Shot: sim/archerkit.js reads them with `this.evoOn(slot, id)`).

import { CONFIG } from '../config.js';
export const EVO_TABS = ['j2', 'j3', 'j4'];
export const EVO_TIER_JOB = ['2nd Job', '3rd Job', '4th Job'];

/** Every trick written, by class and key slot (2.8.0's tiers, kept as they were written). */
export const OPTS = {
  archer: {
    x: {
      skill: 'Tripline',
      tiers: [
        [
          { id: 'stakes', name: 'Two Stakes', text: 'Press again while the rope is out to loose a second arrow: the rope is strung between the two arrows instead, a trap line that stands for 6 seconds and trips any enemy that crosses it (each once every 1.5 seconds). No snap back.', behaviour: ['second arrow', 'standing trap line'] },
          { id: 'through', name: 'Through and Into', text: 'The arrow goes through every enemy on its line, tripping each as it passes, and sticks only in wood or stone (or the ground at 20 m). The snap back always pulls you to it. A Dragonline or a Windfall reaches 5 m further; the Elder charges 5 m further.', behaviour: ['pierces', 'sticks only in terrain'] },
        ],
        [
          { id: 'drag', name: 'Drag Line', text: 'The snap back drags every enemy the rope tripped to your feet as well (a boss holds its ground).', behaviour: ['drags the tripped'] },
          { id: 'volley', name: 'Snap Volley', text: 'As the rope snaps back, an arrow flies at every enemy it tripped that still stands within 20 m, for 60% of Tripline. (A Dragonline or a Windfall: at everyone it has moved. The Elder: at everyone his charge has thrown up.)', behaviour: ['arrow at each tripped'] },
        ],
      ],
    },
    c: {
      skill: 'Bank Shot', skills: ['Bank Shot', 'Homeward Arrow', 'Seed Pod'], // (2.84.0) each path's own S
      tiers: [
        [
          { id: 'splinter', name: 'Splinters', text: 'Wood and stone it strikes burst into splinters: everything within 3 m of each rebound is struck for half (the map\'s edge does not splinter). A Homeward Arrow bursts where it turns; a Seed Pod where each thorn of it lands, 3 m further out.', behaviour: ['bursts at each rebound'] },
          { id: 'home', name: 'Homecoming', text: 'At the end of its path the arrow flies home to you in a straight line, through everything between, as hard as its last leg. Catching it gives 2.5 seconds back.', behaviour: ['returns to you'] },
        ],
        [
          { id: 'armour', name: 'Off the Armour', text: 'It rebounds off bosses and heavy enemies as off a wall (striking them as it turns): in a big fight there is always something to bank off. A Homeward Arrow and a Seed Pod strike them 30% harder.', behaviour: ['rebounds off big enemies'] },
          { id: 'echo', name: 'Echo Path', text: 'A moment later a second arrow runs the whole path backwards, from its end to you, for half: what stepped into it since is caught too. (A Homeward Arrow is followed by another; a Seed Pod bursts again.)', behaviour: ['retraces in reverse'] },
        ],
      ],
    },
  },
  // (2.13.3) the Mage's (Flame Fan in each element: sim/signature2.js; Threefold Sigil: sim/magekit.js)
  mage: {
    x: {
      skill: 'Flame Fan', skills: ['Flame Fan', 'Fire Torrent'], // (2.88.0) each path's own R
      tiers: [
        [{ id: 'wildfire', name: 'Wildfire', text: 'A Fire Torrent burns 0.8 seconds longer. (A Flame Fan\'s small fires creep toward the nearest enemy within 7 m.)', behaviour: ['burns longer'] }],
        [{ id: 'firestorm', name: 'Firestorm', text: 'A Fire Torrent\'s last blast goes out all round you. (A Flame Fan sweeps back the other way a moment later.)', behaviour: ['blasts all round you'] }],
      ],
    },
    c: {
      skill: 'Threefold Sigil', skills: ['Threefold Sigil', 'Combustion', 'Great Icicle', 'Upfall'],
      tiers: [
        [{ id: 'binding', name: 'Binding', text: 'What it erupts under is held where it stands for 1.5 seconds (a boss is not). (An Upfall hangs half a second longer.)', behaviour: ['holds what it strikes'] }],
        [{ id: 'glyph', name: 'Living Glyph', text: 'The closed triangle stays for 3 seconds, a glyph pulsing through everything inside it. (Combustion goes off a second time, for half. A Great Icicle bursts where its point comes down. What an Upfall drops shakes the ground: everything within 3 m of where it lands is struck for a third.)', behaviour: ['stays and pulses'] }],
      ],
    },
  },
  // (2.13.2) the Rogue's (sim/roguekit.js reads them)
  rogue: {
    x: {
      skill: 'Pickpocket',
      tiers: [
        [{ id: 'sleight', name: 'Sleight of Hand', text: 'The stolen blow cuts everything on its way to the one you throw it at, for half: line them up and one theft strikes them all.', behaviour: ['the throw cuts its line'] }],
        [{ id: 'shatter', name: 'Shatter', text: 'The stolen blow bursts where it lands: everything within 3 m of the one it strikes is struck for half.', behaviour: ['bursts round the target'] }],
      ],
    },
    c: {
      skill: 'Shadow Swap', skills: ['Shadow Swap', 'Pirouette', 'Deck Gun'], // (2.82.0) each path's own S
      tiers: [
        [{ id: 'back', name: 'Swap Back', text: 'For 2 seconds after it, press again and you are back where you pressed it: in, and out (after the Deck Gun\'s last round: back to the gun).', behaviour: ['swaps home'] }],
        [{ id: 'mark', name: 'Shadow Mark', text: 'The enemy you trade places with (or, after a Pirouette, the one nearest you; or the biggest your Deck Gun\'s last round strikes) is marked for 5 seconds: your next three blows on it are sure critical hits.', behaviour: ['sure crits on the swapped'] }],
      ],
    },
  },
  ...(CONFIG.MENDER ? { mender: { // sim/menderkit.js menderXEnd, menderWindEnd
    x: {
      skill: 'Farbell', skills: ['Farbell', 'Whale Ride', "Cat's Cradle", 'Snatch'],
      tiers: [
        [{ id: 'haven', name: 'Safe Landing', text: 'Where it ends, you and every friend within 6 m get a halo of 5% of your health for 5 seconds.', behaviour: ['halos where it ends'] }],
        [{ id: 'ring', name: 'Ring Again', text: 'A moment after it ends, the same place is struck again, 4 m round, for half.', behaviour: ['strikes where it ended'] }],
      ],
    },
    c: {
      skill: 'Second Wind', skills: ['Second Wind', 'Rainsong', 'Red String', 'Under My Wing'], // (2.77.4) each path's own S
      tiers: [
        [{ id: 'still', name: 'Still Air', text: 'What it strikes is slowed by half for 2.5 seconds.', behaviour: ['slows what it strikes'] }],
        [{ id: 'twice', name: 'And Again', text: 'A moment later it strikes once more, wherever you are by then, for half.', behaviour: ['strikes twice'] }],
      ],
    },
  } } : {}),
  // (2.13.0) the Warrior's (sim/warriorkit.js reads them)
  warrior: {
    x: {
      skill: 'Faultline', skills: ['Faultline', 'Chain Axe', 'Shield Ride', 'One Breath'], // (2.68.0) sim/rkeys.js
      tiers: [
        [{ id: 'aftershock', name: 'Aftershock', text: 'A moment after its last blow, the ground it struck erupts again, for half.', behaviour: ['erupts twice'] }],
        [{ id: 'upheaval', name: 'Upheaval', text: 'Its last blow throws what it strikes into the air, or keeps it there longer: launched, they cannot act, and each blow that lands holds them up.', behaviour: ['launches'] }],
      ],
    },
    c: {
      skill: 'Flail Swing', skills: ['Flail Swing', 'Vault', 'Moon on Water'], // (2.82.0) each path's own S
      tiers: [
        [{ id: 'gather', name: 'Gathering Swing', text: 'As it begins, enemies within 7 m are drawn in toward you (a Bulwark: toward where she comes down), into its way.', behaviour: ['draws enemies in'] }],
        [{ id: 'crash', name: 'Crash Landing', text: 'Where it ends, it bursts: everything within 3 m is struck for 60% and thrown into the air.', behaviour: ['bursts on landing'] }],
      ],
    },
  },
};


const opt = (cls, slot, id) => { for (const tier of OPTS[cls][slot].tiers) for (const o of tier) if (o.id === id) return o; throw Error(`no trick ${cls} ${slot} ${id}`); };
/**
 * Each class's job upgrades, by key slot: the skill (by name) and, in order, what the 2nd, 3rd and 4th Jobs bring it
 * (null: nothing at that job yet).
 */
export const JOB_UPGRADES = {
  ...(CONFIG.MENDER ? { mender: {
    x: { skill: 'Farbell', skills: ['Farbell', 'Whale Ride', "Cat's Cradle", 'Snatch'], steps: [opt('mender', 'x', 'haven'), opt('mender', 'x', 'ring'), null] },
    c: { skill: 'Second Wind', skills: ['Second Wind', 'Rainsong', 'Red String', 'Under My Wing'], steps: [opt('mender', 'c', 'still'), opt('mender', 'c', 'twice'), null] },
  } } : {}),
  // (2.13.0) the Warrior's: the R key (sim/rkeys.js) erupts twice, then launches (the juggle, sim/juggle.js); Flail Swing gathers,
  // then its throw lands as a blow of its own
  // (2.13.2) the Rogue's: Pickpocket's theft reaches further (its line, then a burst); Shadow Swap gets out again, then
  // makes its swap count (sure crits)
  // (2.13.3) the Mage's: Flame Fan's fires follow, then the fan sweeps there and back; Threefold Sigil holds, then stays
  mage: {
    x: { skill: 'Flame Fan', skills: ['Flame Fan', 'Fire Torrent'], steps: [opt('mage', 'x', 'wildfire'), opt('mage', 'x', 'firestorm'), null] },
    c: { skill: 'Threefold Sigil', skills: ['Threefold Sigil', 'Combustion', 'Great Icicle', 'Upfall'], steps: [opt('mage', 'c', 'binding'), opt('mage', 'c', 'glyph'), null] },
  },
  rogue: {
    x: { skill: 'Pickpocket', steps: [opt('rogue', 'x', 'sleight'), opt('rogue', 'x', 'shatter'), null] },
    c: { skill: 'Shadow Swap', skills: ['Shadow Swap', 'Pirouette', 'Deck Gun'], steps: [opt('rogue', 'c', 'back'), opt('rogue', 'c', 'mark'), null] },
  },
  warrior: {
    x: { skill: 'Faultline', skills: ['Faultline', 'Chain Axe', 'Shield Ride', 'One Breath'], steps: [opt('warrior', 'x', 'aftershock'), opt('warrior', 'x', 'upheaval'), null] },
    c: { skill: 'Flail Swing', skills: ['Flail Swing', 'Vault', 'Moon on Water'], steps: [opt('warrior', 'c', 'gather'), opt('warrior', 'c', 'crash'), null] },
  },
  archer: {
    // Tripline: Through and Into first (one shot trips a whole line of a pack: the trick most fights use), then Snap
    // Volley (the snap pays off every enemy it tripped, from range: an Archer keeps her distance, so not Drag Line,
    // which pulls them onto her). Two Stakes, a trap, changes what the second press does: kept for a skill of its own.
    x: { skill: 'Tripline', skills: ['Tripline', 'Dragonline', 'Windfall', 'Wake the Elder'], steps: [opt('archer', 'x', 'through'), opt('archer', 'x', 'volley'), null] },
    // Bank Shot: Splinters (each rebound bursts: it clears packs among trees), then Off the Armour (it has walls to use in
    // a boss fight, where it was weakest), then Echo Path at the 4th (the whole path again, backwards).
    c: { skill: 'Bank Shot', skills: ['Bank Shot', 'Homeward Arrow', 'Seed Pod'], steps: [opt('archer', 'c', 'splinter'), opt('archer', 'c', 'armour'), opt('archer', 'c', 'echo')] },
  },
};

/** This hero's job upgrades for `slot` (its class's, for the skill on that key now), or null. */
export function upgradesFor(cls, slot, def) {
  const U = JOB_UPGRADES[cls] && JOB_UPGRADES[cls][slot];
  return U && def && (def.name === U.skill || (U.skills && U.skills.includes(def.name))) ? U : null; // (2.13.3) a skill named by its element in each subclass
}

export const evolveMethods = {
  /** Has the job that brings step `t` (0, 1, 2: the 2nd, 3rd, 4th Job) been reached? */
  evoTierOpen(t) { return !!EVO_TABS[t] && this.tabOpen(EVO_TABS[t]); },
  /** Is trick `id` on for the skill on `slot`: its job reached, and the skill on the key the one it belongs to? */
  evoOn(slot, id) {
    const U = upgradesFor(this.cls, slot, this.kit && this.kit[slot]);
    if (!U) return false;
    const t = U.steps.findIndex((o) => o && o.id === id);
    return t >= 0 && this.evoTierOpen(t);
  },
  /** Every job upgrade the hero has now: [{ slot, skill, job, id, name, text }] (for the HUD's news and tooltips). */
  jobUpgradesOn() {
    const out = [];
    for (const [slot, U0] of Object.entries(JOB_UPGRADES[this.cls] || {})) {
      const U = upgradesFor(this.cls, slot, this.kit && this.kit[slot]);
      if (!U) continue;
      U.steps.forEach((o, t) => { if (o && this.evoTierOpen(t)) out.push({ slot, skill: U0.skill, job: t, id: o.id, name: o.name, text: o.text }); });
    }
    return out;
  },
};
