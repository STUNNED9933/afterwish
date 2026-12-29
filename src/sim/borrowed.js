// Borrowed skills (0.70, docs/design/mastery.md): beat the Quiet on a class and every other class of the
// account may borrow from both of its subclasses. Each class has one skill from each subclass of the other
// three classes (six in all) and slots any two on D and F. A skill is a kit entry like Q W E R (see
// classes.js for the types), or a passive: `passive: true` and only `apply(m)`. Any skill may also have
// `apply(m)`, run while it is slotted (a fire or frost skill switches on burns or Hoarfrost for a class that
// has none of its own).
//
// Borrowing from the Berserker is a Blood Oath (type 'bloodoath'): it drains you to 40% health and holds you
// there while it lasts, and in exchange the signature move of your OWN subclass is pushed past its limits
// (OATH below). High risk, high reward.

import { CONFIG } from '../config.js';
const ad = (k, flat = 0, lvl = 0) => (s, l) => k * s.ad + flat + lvl * l;
/** (0.93) The Windrunner's wind on a borrower: homing motes with every attack (n, share each) and every skill cast (n, share each). */
const gale = (m, atkN, atkDmg, castN, castDmg) => {
  m.galeAtk = Math.max(m.galeAtk || 0, atkN);
  m.galeAtkDmg = Math.max(m.galeAtkDmg || 0, atkDmg);
  m.galeCast = Math.max(m.galeCast || 0, castN);
  m.galeCastDmg = Math.max(m.galeCastDmg || 0, castDmg);
};

// Burns and Hoarfrost for a class without them (the numbers a Pyromancer or Frostbinder starts with)
// (1.16.19) and the Pyromancer's and Frostbinder's masteries each carry a passive besides: your hits deal 50% more to
// burning enemies (fire) or to enemies carrying Hoarfrost (ice)
export const lendBurn = (m) => { m.burnPerStack = Math.max(m.burnPerStack, 0.15); m.burnPerLevel = Math.max(m.burnPerLevel, 1.5); m.burnMax = Math.max(m.burnMax || 0, 5); m.burnTime = Math.max(m.burnTime || 0, 4); m.vsBurning = 1; m.hitBurn = Math.max(m.hitBurn || 0, 1); }; // (1.16.22) and every class's blows set burns with it
export const lendFrost = (m) => { if (!(m.frostMax > 0)) m.frostMax = 6; m.vsFrosted = 1; m.hitFrost = Math.max(m.hitFrost || 0, 1); }; // (1.16.22) and every class's blows give Hoarfrost with it
const FIRE_PASSIVE = ' Passive while slotted: your blows set burns, and your hits deal 50% more damage to burning enemies.';
const ICE_PASSIVE = ' Passive while slotted: your blows give Hoarfrost (6 freezes and Shatters), and your hits deal 50% more damage to enemies carrying Hoarfrost.';

/** What a Blood Oath does for each subclass's signature move, while it holds. */
export const OATH = {
  // (2.15.0) Ko Ko: "crimson oath too strong, esp the survivability". It drained half of every basic attack's damage
  // from every enemy struck: farming 10 levels up a pack's worth of blows mended him 5.4 health bars a minute (a
  // Samurai 0.5). Now two fifths (three tenths of that from an ability), never more than perSec of his health a
  // second: 3.4 bars a minute there, and on a map of his own level as many kills as before (36 a minute, no falls).
  // (2.15.4) and no drain at all now (Ko Ko: no life steal): `wound`, a blow on an enemy his Rend opened has `chance`
  // (`chanceOath` under the Oath) to mend `heal` of his health, no oftener than every `gap` seconds
  wound: { chance: 0.2, chanceOath: 0.35, heal: 0.03, gap: 0.3 },
  hpTo: 0.4, hpCap: 0.49, drain: 0.4, abilityShare: 0.3, perSec: 0.07, duration: 8, cd: 3, dmg: 0.2, // (1.104) under an Oath: you heal half of what a basic attack deals (a third of that from an ability), never above 49% health
  // health held at 40%; everything you deal +20%. (0.71.2) A toggle: cd is the wait between presses
  sharpshooter: { name: 'Deadeye', text: 'Deadeye fires with no draw, 2.2 times as wide, and deals 40% more.', width: 2.2, mult: 1.4, noChannel: true },
  windrunner: { name: 'Hurricane', text: 'Hurricane looses 3 more arrows, each 50% stronger.', extra: 3, mult: 1.5 },
  assassin: { name: 'Shadowstrike', text: 'Shadowstrike reaches 60% further and deals 50% more, and every ability heals you for 15% of what it deals.', range: 1.6, mult: 1.5, leech: 0.15 },
  shadowdancer: { name: 'Shadows', text: 'Your shadows copy your blows at twice the strength, and Starglass Kunai deal 40% more.', copy: 2, kunai: 1.4 },
  pyromancer: { name: 'Firebrand', text: 'Firebrand throws sparks at 3 more enemies and deals 40% more.', chain: 3, mult: 1.4 },
  frostbinder: { name: 'Frost Lance', text: 'Frost Lance is twice as wide and deals 40% more, and Shatter deals 40% more.', lanceW: 2, mult: 1.4, shatter: 1.4 },
  none: { name: 'your abilities', text: 'Your abilities deal 25% more.', mult: 1.25 },
};
// (1.14) Borrowing from the Berserker is now a Crimson Pact (type 'pact'): paid in blood, it opens your own
// subclass's form at once (its rest ignored), for a short while; already in it, it holds it longer. With no
// subclass yet, a surge of red strength instead. (The old Blood Oath, kept below for old saves' sake, is no longer lent.)
export const PACT = { hpTo: 0.5, dur: 9, extend: 4, cd: 45, surge: 0.25 };
// (1.16.13) The Blood Pact, a passive in place of the Crimson Pact (it was hard to read and, on a Rogue, weak): while
// you carry it your health stays at or under 49%, but your blows heal you (1.104: 20% of a basic attack), and the
// abilities your subclass lives by hit 40% harder (with no subclass yet, every ability 25%)
export const BLOOD_PACT = {
  hpCap: 0.49, drain: 0.2, mult: 1.4, noneMult: 1.25, multOf: { pyromancer: 1.5, frostbinder: 1.5 }, // (a Mage's damage is spread wider: each key a little more)
  // each subclass's own gift besides (as the Blood Oath gave them, without its extra damage)
  perks: {
    sharpshooter: { name: 'Deadeye', noChannel: true, width: 2.2, mult: 1 },
    windrunner: { name: 'Hurricane', extra: 3, mult: 1 },
    assassin: { name: 'Shadowstrike', range: 1.6, leech: 0.1 },
    shadowdancer: { name: 'Shadows', copy: 2 },
    pyromancer: { name: 'Firebrand', chain: 3, mult: 1 },
    frostbinder: { name: 'Frost Lance', lanceW: 2, mult: 1, shatter: 1.4 },
  },
  keys: { sharpshooter: ['r'], windrunner: ['r'], assassin: ['q', 'r'], shadowdancer: ['q'], pyromancer: ['q', 'e'], frostbinder: ['q', 'w'], berserker: ['q', 'w'], bulwark: ['q', 'w'] },
};
const pactFor = (keys, gifts = '') => ({
  name: 'Blood Pact', passive: true, icon: 'blood_pact', apply: (m) => { m.bloodPact = 1; },
  desc: `Live by the blade: while you carry it your health never rises above ${BLOOD_PACT.hpCap * 100}%, but your basic attacks heal you for ${BLOOD_PACT.drain * 100}% of what they deal (your abilities a third of that), and the abilities your subclass lives by hit ${Math.round((BLOOD_PACT.mult - 1) * 100)}% harder (a Mage's 50%): ${keys}. ${gifts ? ' ' + gifts : ''} (With no subclass yet: every ability ${Math.round((BLOOD_PACT.noneMult - 1) * 100)}% harder.)`,
});
const crimsonPact = {
  name: 'Crimson Pact', type: 'pact', icon: 'oath', unlock: 1, cd: PACT.cd, dmg: () => 0,
  desc: `Pay in blood (you drop to ${PACT.hpTo * 100}% health if you are above it) and wake your own subclass's form at once, whatever its rest, for ${PACT.dur} seconds; in it already, it holds ${PACT.extend} seconds longer. With no subclass yet: you deal ${PACT.surge * 100}% more for ${PACT.dur} seconds.`,
};
const bloodOath = {
  name: 'Blood Oath', type: 'bloodoath', icon: 'frenzy', unlock: 1, cd: OATH.cd, toggleCd: OATH.cd, toggle: true, duration: OATH.duration, hpTo: OATH.hpTo, dmg: () => 0,
  desc: `A toggle. Turn it on to drain yourself to ${OATH.hpTo * 100}% health; until you turn it off nothing takes you above ${OATH.hpCap * 100}%, but your basic attacks heal you for ${OATH.drain * 100}% of what they deal (your abilities ${Math.round(OATH.abilityShare * 100)}% of that), at most ${Math.round(OATH.perSec * 100)}% of your health a second, so you live by hitting: you deal ${OATH.dmg * 100}% more, and your subclass's signature move goes past its limits.`,
};

/**
 * BORROWED[host class][donor subclass]: the skill that class learns from that subclass.
 *
 * (0.70.5) Made a real second source of damage: every active hits as hard as a big ability, on a short
 * cooldown, over a wide area, and grows with your MAIN skill (scale: Q's rank and the talents and
 * augments on Q, see world.js abilityDamage), so it keeps up with the build. Every Frostbinder borrowing
 * is its reflecting wall (that is the Frostbinder); a Pyromancer's leaves the ground burning.
 */
export const BORROWED = {
  archer: {
    assassin: { name: 'Shadow Shot', type: 'strike', icon: 'strike', unlock: 1, cd: 8, range: 16, gap: true, behind: 0.5, sureCrit: true, dmg: ad(9.0, 80, 20), // (0.93: from 4.0)
      desc: 'Blink behind an enemy up to 16 m away and loose a point-blank shot that always crits (50% more from behind).' },
    // (0.81.3) was Shade Partner: now Umbra Gemina ("the twin shadow"), a shade that walks with you, and a
    // Sharpshooter's draws Deadeye too
    shadowdancer: { name: 'Umbra Gemina', passive: true, icon: 'veil', apply: (m) => { m.shadeEcho = Math.max(m.shadeEcho || 0, 0.6); m.shadeCast = Math.max(m.shadeCast || 0, 0.6); m.shadeEye = Math.max(m.shadeEye || 0, 0.6); }, desc: 'Your twin shadow walks at your shoulder, wearing your look. It copies everything you do for 60%: every basic attack and every skill (a skill that would move you, it strikes where you aimed instead), and a Sharpshooter\'s shadow draws Deadeye with you: a second Deadeye from where it stands. A Windrunner\'s shadow looses Hurricane\'s and Crosswind\'s arrows as one heavier arrow, and when you Skirmish Step it does not hop again: your next shots come two more at once, and harder.' },
    frostbinder: { name: 'Mirror Ice', type: 'wall', icon: 'wall', unlock: 1, cd: 14, range: 14, length: 12, duration: 6, stun: 1.2, rise: 0.8, apply: lendFrost, dmg: ad(11, 90, 22), desc: 'Raise a 12 m wall of ice for 6 seconds. Enemy shots that touch it fly back, faster, as yours. It rises hard and, when it shatters, hits and freezes everything beside it.' + ICE_PASSIVE },
    pyromancer: { name: "Dragon's Breath", type: 'breath', icon: 'smoulder', unlock: 1, cd: 9, range: 10, angle: 1.9, stun: 1.0, burn: 8, linger: 5, lingerRadius: 4.5, apply: lendBurn, dmg: ad(8.0, 70, 18), desc: 'Breathe a great cone of fire, 10 m: it stuns for 1 s, sets heavy burns, and leaves the ground burning for 5 seconds.' + FIRE_PASSIVE },
    berserker: pactFor('a Sharpshooter\'s Deadeye and Wyrmshot, a Windrunner\'s Hurricane and the Stormborne\'s arrows (R)', 'A Sharpshooter\'s Deadeye fires at once with no draw, 2.2 times as wide, through everything on its line. A Windrunner\'s Hurricane looses 3 more arrows.'), // (1.16.13: was the Crimson Pact)
    bulwark: { name: 'Anchor Shot', type: 'anchor', icon: 'bastion', unlock: 1, cd: 9, range: 16, radius: 7.5, stun: 1.5, dmg: ad(12, 100, 24), desc: 'A heavy bolt that drags everything within 7.5 m of where it lands into one place, stuns it for 1.5 s, and hits it.' },
  },
  mage: {
    sharpshooter: { name: 'Elemental Lance', type: 'deadeye', icon: 'deadeye', unlock: 1, cd: 10, range: 34, width: 2.2, channel: 0.4, channelSlow: 0.6, lance: { burn: 14, frost: 8 }, apply: (m) => { lendBurn(m); lendFrost(m); }, dmg: ad(8.0, 80, 18), desc: 'Draw a beam of fire or frost (as your subclass leans, both before it), then loose it through everything in a 34 m line: heavy burns or Hoarfrost on all it pierces.' },
    // (0.93) every cast and every attack, not only spells
    windrunner: { name: 'Gale Motes', passive: true, icon: 'hurricane', apply: (m) => { gale(m, 1, 1.8, 3, 3.6); }, desc: 'The wind answers everything you do: every basic attack brings an arrow of wind down on the nearest foe (180% spell power) and every skill you cast brings down 3 (360% each), at the enemies nearest you.' },
    berserker: pactFor('a Pyromancer\'s Q and E (Firebrand and Flamestep, or the Phoenix\'s), a Frostbinder\'s Q and W (Frost Lance, or the Frostblade\'s Rime Slash and Absolute Zero)', 'A Pyromancer\'s Firebrand throws sparks at 3 more enemies. A Frostbinder\'s Frost Lance is twice as wide, and Shatter deals 40% more.'), // (1.16.13: was the Crimson Pact)
    bulwark: { name: 'Gravity Anchor', passive: true, icon: 'bastion', apply: (m) => { m.rGravity = Math.max(m.rGravity || 0, 9); m.wGravity = Math.max(m.wGravity || 0, 6); m.gravityVuln = Math.max(m.gravityVuln || 0, 0.25); }, desc: 'Your R drags every enemy within 9 m of where it lands into its centre first (your W, within 6 m) and stuns them for 1.5 s. What is dragged takes 25% more from you for 5 seconds.' },
    assassin: { name: 'Blink Strike', type: 'blink', icon: 'veil', unlock: 1, cd: 7, range: 14, empower: 2.0, burst: 4, dmg: ad(4.5, 45, 12), desc: 'Vanish and appear behind the enemy nearest your cursor (up to 14 m), bursting for damage around you. Your next spell deals twice as much and always crits.' },
    shadowdancer: { name: 'Echo Caster', passive: true, icon: 'kunai', apply: (m) => { m.shadeEcho = Math.max(m.shadeEcho || 0, 0.7); m.shadeCast = Math.max(m.shadeCast || 0, 0.7); }, desc: 'A shade beside you copies everything you do, a moment after you, for 70%: every basic attack and every skill (one that would move you, it strikes where you aimed instead).' },
  },
  warrior: {
    sharpshooter: { name: 'Javelin', type: 'line', icon: 'line', unlock: 1, cd: 7, range: 22, width: 1.6, far: 1, dmg: ad(5.5, 55, 14), desc: 'Hurl a javelin through everything in a line, 22 m. The further it flies before it hits, the harder: up to twice as hard at the end.' },
    windrunner: { name: 'Gale Steps', passive: true, icon: 'hurricane', apply: (m) => { m.asMult *= 1.25; m.wTornado = Math.max(m.wTornado || 0, 4); m.wTornadoDmg = Math.max(m.wTornadoDmg || 0, 0.5); gale(m, 1, 0.8, 3, 2.15); }, desc: '+25% attack speed. The wind rides your blade: every swing brings an arrow of wind down on the nearest foe (80% attack damage) and every skill brings down 3 (215% each), at the enemies nearest you, and every Whirlwind leaves a tornado behind that cuts what is in it (50% attack damage twice a second) for 4 seconds.' },
    assassin: { name: 'Shadow Lunge', type: 'strike', icon: 'strike', unlock: 1, cd: 8, range: 12, gap: true, behind: 0.5, execute: 0.3, dmg: ad(4.0, 50, 12), desc: 'Lunge behind an enemy up to 12 m away and strike: 50% more from behind, and double if it is below 30% health.' },
    shadowdancer: { name: 'Mirror Blade', passive: true, icon: 'kunai', apply: (m) => { m.shadeEcho = Math.max(m.shadeEcho || 0, 0.5); m.shadeCast = Math.max(m.shadeCast || 0, 0.5); }, desc: 'A shade at your back copies everything you do, a moment after you, for 50%: every swing and every skill (one that would move you, it strikes where you aimed instead).' },
    pyromancer: { name: 'Ember Brand', passive: true, icon: 'smoulder', apply: (m) => { lendBurn(m); m.burnPerStack = Math.max(m.burnPerStack, 0.35); m.qBurn = Math.max(m.qBurn || 0, 4); m.wBurn = Math.max(m.wBurn || 0, 4); m.wBurning = Math.max(m.wBurning || 0, 1.0); }, desc: 'Your Q (Cleave, or Bloodletter) and Whirlwind set heavy burns on everything they hit (4 stacks, burning more than twice as hard as a lent fire), and Whirlwind deals twice as much to burning enemies.' + FIRE_PASSIVE },
    frostbinder: { name: 'Glacier Spin', passive: true, icon: 'wall', apply: (m) => { lendFrost(m); m.wFrostSpin = Math.max(m.wFrostSpin || 0, 1.5); m.wFrost = Math.max(m.wFrost || 0, 2); }, desc: 'Your Whirlwind is a Rimewall turned round you: while you spin (and for 1.5 s after a Whirlwind), every enemy shot that comes near flies back, faster, as yours, and every Whirlwind hit gives 2 Hoarfrost, freezing what fills up, as a Frostbinder does. A Bulwark\'s Hold the Line freezes everything it drags in at once and turns shots back for as long as it holds.' + ICE_PASSIVE }, // (0.71.4) was Glacier Wall; (0.71.6) Bulwark
  },
  rogue: {
    // (1.4.1) an active on D or F, as it was (an Assassin softens a pack with it, then resets on the kills); for a
    // Shadowdancer only (1.3.2), a passive that turns Starglass Kunai into it instead (one button fewer)
    sharpshooter: { name: 'Long Kunai', type: 'kunai', icon: 'kunai', unlock: 1, cd: 6, range: 26, speed: 46, width: 1.2, seek: 10, mark: 0.25, dmg: ad(3.4, 40, 10),
      desc: 'Throw a starglass kunai a long way (26 m). What it hits is Marked: it takes 25% more damage from everyone for 5 seconds. (A Shadowdancer has it in place of Starglass Kunai instead, piercing.)',
      replacesW: { spec: 'shadowdancer', range: 26, speed: 46, width: 1.2, seek: 10, mark: 0.25, pierce: 4, scale: 0.85, // (1.16.11) was both damages together: thrown three times a second by Night's Verdict it came to 3.4 times a Shadowdancer's damage
        desc: 'Your Starglass Kunai becomes the Long Kunai: thrown a long way (26 m), from you and from each afterimage, for 85% of its damage. It flies on through up to 4 enemies, and what it hits is Marked: 25% more damage from everyone for 5 seconds.' } },
    windrunner: { name: 'Tailwind Daggers', passive: true, icon: 'hurricane', apply: (m) => { m.daggerEvery = 2; m.daggerCount = Math.max(m.daggerCount || 0, 2); m.daggerDmg = Math.max(m.daggerDmg || 0, 0.9); gale(m, 1, 0.5, 3, 2.4); }, desc: 'Daggers rain down out of the wind on the foes nearest you: one with every attack (50% attack damage), 2 more with every second attack (90% each), and 3 with every skill you use (240% each).' },
    berserker: pactFor('an Assassin\'s Q and R (Shadowstrike and Requiem, or the Reaper\'s), a Shadowdancer\'s kunai (Q)', 'An Assassin\'s Shadowstrike reaches 60% further, and every ability heals for 10% of what it deals. A Shadowdancer\'s shadows copy her blows at twice the strength.'), // (1.16.13: was the Crimson Pact)
    bulwark: { name: 'Smoke Snare', type: 'snare', icon: 'bastion', unlock: 1, cd: 11, radius: 8, stun: 1.5, dmg: ad(3.0, 35, 9), desc: 'Burst into smoke: everything within 8 m is dragged to you, hit, and stunned for 1.5 s (and so Exposed to you).' },
    // (0.81.3) Fire Bomb became Ember Clones, Glass Ward became Rime Halo
    pyromancer: { name: 'Ember Clones', type: 'fireclones', icon: 'smoulder', unlock: 1, cd: 10, count: 3, strikes: 4, speed: 20, seek: 11, burn: 2, burst: 2.6, life: 4.5, apply: (m) => { lendBurn(m); m.hitBurn = Math.max(m.hitBurn || 0, 1); }, dmg: ad(0.85, 10, 2.6), desc: 'Three clones of you, made of fire, fly out at the nearest enemies. Each strikes four times, leaping to a new enemy after every blow, and sets 2 burns with each strike. Its last blow bursts over 2.6 m.' + FIRE_PASSIVE },
    frostbinder: { name: 'Rime Halo', type: 'rimehalo', icon: 'wall', unlock: 1, cd: 12, radius: 4.5, duration: 6, tick: 0.5, burst: 2.4, frost: 2, tickFrost: 1, apply: (m) => { lendFrost(m); m.hitFrost = Math.max(m.hitFrost || 0, 1); }, dmg: ad(0.55, 7, 1.7), desc: 'A ring of rime, 4.5 m, round you and round each of your Shadows, for 6 seconds. Nothing stops you walking through it, but enemy shots that cross it fly back, faster, as yours. It bursts when it forms (2 Hoarfrost) and cuts everything inside it twice a second (1 Hoarfrost each time).' + ICE_PASSIVE },
  },
};

// (1.31) The four new subclasses' masteries, placeholders until each has its own: carried on D or F, every hit you
// deal is 50% harder
const PLACEHOLDER = { samurai: ['warrior', "Samurai's Edge", 'iai'], grovekeeper: ['archer', 'Sylvan Kinship', 'call_spirit'], leymage: ['mage', 'Ley Attunement', 'ley_circle'], corsair: ['rogue', "Corsair's Luck", 'loaded_dice'] };
if (CONFIG.MENDER) { BORROWED.mender = Object.fromEntries(Object.entries(BORROWED.mage).map(([s, b]) => [s, { ...b }])); /* (copies: what is done to each below is done once) */ Object.assign(PLACEHOLDER, { whalesinger: ['mender', 'Whale Friend', 'md_fluke'], soulstitcher: ['mender', 'Loose Thread', 'md_needlework'], dawnwing: ['mender', 'Morning Air', 'md_dawn_lance'] }); for (const s of ['pyromancer', 'frostbinder']) if (BORROWED.archer[s]) BORROWED.mender[s] = { ...BORROWED.archer[s] }; }
for (const [spec, [own, name, icon]] of Object.entries(PLACEHOLDER)) {
  for (const host of Object.keys(BORROWED)) {
    if (host === own) continue;
    BORROWED[host][spec] = { name, passive: true, icon, apply: (m) => { m.masteryDmg = Math.max(m.masteryDmg || 0, 0.5); }, desc: 'Passive while slotted: every hit you deal is 50% harder. (A placeholder: this mastery gets its own skill later.)' };
  }
}

/** The two slots, and the keys they live on. */
export const BORROW_SLOTS = ['d', 'f'];

/** What `hostCls` may borrow: every subclass of the classes mastered (Quiet beaten) other than its own. */
export function borrowable(hostCls, mastered, SPECS) {
  const out = [];
  for (const spec in SPECS) {
    const S = SPECS[spec];
    if (S.cls === hostCls || !mastered.includes(S.cls) || !(BORROWED[hostCls] && BORROWED[hostCls][spec])) continue;
    out.push(spec);
  }
  return out;
}

/** The kit entry for a borrowed skill in a slot (its key letter filled in). */
/**
 * (1.33.2) Every mastery carries a passive besides what it does: while it is slotted, every hit you deal is
 * MASTERY_PASSIVE harder (two masteries: twice that). Ko Ko, 8 December 2026: "Ensure all mastery skills have
 * percentage damage increase passives." The four placeholder masteries are already nothing but such a passive (50%).
 */
export const MASTERY_PASSIVE = 0.12;
for (const host of Object.keys(BORROWED)) {
  for (const [spec, b] of Object.entries(BORROWED[host])) {
    if (PLACEHOLDER[spec]) continue;
    const own = b.apply;
    b.apply = (m) => { if (own) own(m); m.masteryPct = (m.masteryPct || 0) + MASTERY_PASSIVE; };
    b.masteryPct = MASTERY_PASSIVE;
    b.desc = `${b.desc} Passive while slotted: every hit you deal is ${Math.round(MASTERY_PASSIVE * 100)}% harder.`;
  }
}

export function borrowedKit(hostCls, spec, slot) {
  const b = BORROWED[hostCls] && BORROWED[hostCls][spec];
  if (!b) return null;
  return Object.assign({}, b, { key: slot.toUpperCase(), borrowed: spec, unlock: 1, cd: b.cd || 0 });
}
