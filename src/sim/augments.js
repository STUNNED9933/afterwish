// Augments: mutations you pick during a run (three choices after every odd
// wave and after every boss). They last until the run ends, so every run
// plays differently.
//
// An augment only changes numbers and switches in `mods`. The abilities in
// sim/world.js read those mods. To add an augment: add an entry here, and if it
// needs a new behaviour, add a field to defaultMods() and read it in world.js.

import { CLASSES, CLASS_IDS } from './classes.js';

/** The neutral set of modifiers. Multipliers start at 1, bonuses at 0, switches off. */
export function defaultMods() {
  return {
    // Cleave (Q)
    qRange: 1, qRadius: 1, wRange: 1, eRadius: 1, rRange: 1, // every slot has Range / Radius / Dmg / Cd
    qAngle: 1, wAngle: 1, qDmg: 1, qCd: 1,
    whale: 0, whaleEcho: 0, whaleQuick: 0, seam: 0, seamMore: 0, seamMost: 0, seamPass: 0, liftMore: 0, liftHalo: 0, landTwice: 0, trail: 0, trailTime: 0, trailDmg: 0, trailFlare: 0, // the Mender's paths (sim/menderkit.js)
    dRange: 1, dRadius: 1, dAngle: 1, dDmg: 1, dCd: 1, fRange: 1, fRadius: 1, fAngle: 1, fDmg: 1, fCd: 1, // (0.70) the borrowed slots
    // Switches used by the Archer, Rogue and Mage augments. Named <slot><What>, read in world.js.
    eEmpower: 0, eRush: 0, eRushTime: 0, wExtra: 0, rangePct: 0, rDuration: 0, oathDmg: 0, oathDr: 0, oathRoar: 0, critEvery: 3, qBleed: 0, qBehind: 0, rStun: 0, wStun: 0,
    wResetOnKill: false, rResetOnKill: false, qSplashFull: false, qBolts: 1, eBlast: 0, rDelay: 1, qResetOnKill: false, qSunder: 0, qEcho: 0,
    // Whirlwind (W)
    wRadius: 1, wDmg: 1, wCd: 1, wPull: false, wBleed: 0, wSlow: 0,
    // Breakthrough (E)
    eRange: 1, eDmg: 1, eCd: 1, eResetOnKill: false,
    // Skyfall (R)
    rRadius: 1, rDmg: 1, rCd: 1, rAftershock: 0, rUnlock: false,
    // Parry
    parryWindow: 1, perfectWin: 1, riposte: 0, reflectDmg: 1, slowDur: 1,
    // Hero stats (fractions: 0.25 = +25%; crit and haste are flat points; mendPlus adds to every mend chance, 0.05 = 5 points)
    hpPct: 0, adPct: 0, asPct: 0, msPct: 0, crit: 0, haste: 0, mendPlus: 0,
    feedMore: 1, formTime: 0, formDmg: 0, requiemChain: false, verdictCrowd: false, markLeap: 0, shadowFade: false, /* (1.74.39) */ turretDmg: 1, turretHp: 1, turretMax: 0, turretTwin: 0, wDuration: 0, leyPer: 0, leyMax: 0, iaiCross: 0, iaiExtra: 0, iaiStep: 0, luck: 0, leyLines: 0, masteryDmg: 0, masteryPct: 0, bookPct: 0, qTwice: 0, /* (1.14.2) more damage while in your form */ rStrikes: 0, verdictPop: 0, verdictTime: 0, chainBurn: 0, // (1.14) the new kits' talents
    tearBane: 0, // (1.9.5) Tearwoven's four: more to elites, bosses and the Unbound from a Breach
    // Used by talents (sim/talents.js)
    armorPct: 0, asMult: 1, treeComp: 1, cycleScale: 1, /* (skills rework) sim/skilltree.js TREE_COMP, sim/rotation.js */ critMult: 0, dmgTaken: 0, lowHpDmg: 0, parryHeal: 0,
    // Subclass traits and talents: Berserker (Bloodied below half health), Bulwark (The Warden's Call, Shield Wall, Bastion)
    bloodRage: false, bloodAs: 0, bloodCost: 0, wTaunt: 0, wPullHeavy: false, guardRange: 0, allyParryHeal: 0,
    // Shadowdancer (Afterimage and its talents)
    shadowStep: false, shadowDur: 0, shadowSlash: 0, rMark: 0, rShadow: false, veilCopy: 0, veilTime: 0, killReset: false, reckoning: false, wSpinTime: 0, reckonMax: 0, killResetR: 0, spinGuard: false, reckonBreak: false, steadyPierce: false, galeHurricane: 0, nightcutChain: false, swapVeil: false, ashBurst: false, shatterChain: false, oathsignet: false, sporeheart: false, unwished: false, edric: false, bluetrim: false,
    // Subclass Immortals (0.32)
    bloodQW: 0, bloodQcd: false, lastBreathOath: 0, bloodMs: 0, tauntVuln: 0, blockHeal: 0, blockReckon: 0, bastionDr: 0, parryFree: false, parryCdrW: 0, reckonHp: 0, reckonMaxAdd: 0,
    rExtraShots: 0, qBounces: 0, focusRcd: 0, wEmpower: 0, farGuard: 0, qCrit: false, qFar: 0, hurricaneMult: 0, hurricaneDmg: 1, hurricaneExtra: 0, tailGuard: 0, qExecute: 0, killHeal: 0, veilKunai: 0, kunaiTwice: false, veilGuard: 0, burnGuard: 0, shatterWard: 0, orbBurstFrost: 0,
    // Sharpshooter (Long Watch): more damage per metre to the target
    farShot: 0, farShotMax: 0,
    // Pyromancer (Everything Burns): stacking burns. burnPerStack = spell power per second per stack
    qBurn: 0, burnPerStack: 0, burnPerLevel: 0, burnMult: 1, burnMax: 0, burnTime: 0, burnSpread: 0, smoulderAmp: 0, basicBurn: 0,
    // Frostbinder (Deep Winter): chilled enemies deal less damage; Rimewall size and time
    chillWeak: 0, wallLen: 1, wallDur: 0,
    // Frostbinder Hoarfrost (0.23): stacks that Shatter at frostMax. See addFrost in world.js.
    // 0.24: Windrunner Tailwind, Berserker Blood Rage rules, Bulwark Iron Answer and Hold the Line.
    tailwind: 0, tailwindCdr: 0, bloodGuard: 0, bloodCap: false, bloodSave: 0, blockRed: false,
    frostMax: 0, frostDmg: 1, frostFreeze: 1, frostReach: 3, basicFrost: 0, qFrost: 0, qSplashFrost: 1, orbFrost: 0, moteFrost: 0, brittle: 0.15, smoulderStacks: 2,
    // 0.43 late-game scaling: Red Tempo (Berserker), Weight of Iron (Bulwark), Searing (Pyromancer), Deep Winter (Frostbinder)
    spinTempo: false, crosswind: 0, ironWeight: 0, burnCrit: false, burnHaste: 0, frostHaste: false,
    // Immortal item effects (see EFFECTS in items.js)
    stormcaller: false, undying: false, retribution: false, slipstream: false, timekeeper: false,
    // (0.61.1) the augment overhaul
    qExtra: 0, crescentFar: 1, crescentWide: 1, closeExtra: 0, reckonPer: 0,
    // (0.61.5) Immortals deal in damage: missing health, distance, the roll, the Veil, burning crowds, kill and Shatter streaks, Broken foes, Hold the Line's iron
    missingDmg: 0, farDmg: 0, rushDmg: 0, veilDmg: 0, burnRage: 0, killSurge: 0, shatterSurge: 0, brokenVuln: 0, bastionIron: 0,
    // (1.27.1) the skill augments: <slot>Aug<What> (read in world.js augAfterCast and castAbility)
    ...Object.fromEntries(['q', 'w', 'e', 'r'].flatMap((s) => ['Echo', 'Star', 'Grav', 'Storm', 'Comet', 'Twin', 'Motes'].map((k) => [s + 'Aug' + k, 0]))),
  };
}

// slot: which ability the augment changes ('hero' = general). It picks the icon
//       and stops augments for abilities you have not unlocked from being offered.
// tier: 2 = stronger. Boss rewards are always tier 2; normal offers rarely are.
export const AUGMENTS = {
  q_reset: { name: 'Executioner', slot: 'q', tier: 1, desc: 'Cleave kills reset its cooldown.', apply: (m) => { m.qResetOnKill = true; } },
  q_sunder: { name: 'Sunder', slot: 'q', tier: 1, desc: 'Enemies hit by Cleave take 20% more damage for 4 seconds.', apply: (m) => { m.qSunder = 0.2; } },
  q_twin: { name: 'Twin Cleave', slot: 'q', tier: 2, desc: 'Cleave strikes one more time, for 60% damage (on top of any second strike it already has).', apply: (m) => { m.qExtra += 1; } }, // (0.61.1) +1 strike

  w_vortex: { name: 'Vortex', slot: 'w', tier: 1, desc: 'Whirlwind is 25% wider and pulls enemies in instead of pushing them away.', apply: (m) => { m.wRadius *= 1.25; m.wPull = true; } },
  w_bleed: { name: 'Bleeding Edge', slot: 'w', tier: 1, desc: 'Whirlwind makes enemies bleed for 90% attack damage over 3 seconds.', apply: (m) => { m.wBleed = 0.9; } },

  e_reset: { name: "Killer's Rush", slot: 'e', tier: 1, desc: 'Breakthrough kills reset its cooldown.', apply: (m) => { m.eResetOnKill = true; } },

  r_early: { name: 'Early Descent', slot: 'r', tier: 2, desc: 'Skyfall is unlocked now, whatever your level, and its cooldown is 35% shorter.', apply: (m) => { m.rUnlock = true; m.rCd *= 0.65; } },
  r_aftershock: { name: 'Aftershock', slot: 'r', tier: 2, desc: 'One second after Skyfall lands, the ground erupts again for 60% damage.', apply: (m) => { m.rAftershock = 0.6; } },

  // (0.61.1) the parry augments are gone (few took them); in their place, strong buffs anyone wants
  h_quick: { name: 'Quickening', slot: 'hero', tier: 1, desc: '10% chance that a skill has no cooldown.', apply: (m) => { m.haste += 100; } },
  h_fervor: { name: 'Fervor', slot: 'hero', tier: 1, desc: '+12% attack speed and +12% attack damage.', apply: (m) => { m.asPct += 0.12; m.adPct += 0.12; } },
  h_deadly: { name: 'Deadly', slot: 'hero', tier: 1, desc: 'Crits deal 40% more damage.', apply: (m) => { m.critMult += 0.4; } },
  h_giant: { name: 'Giant', slot: 'hero', cls: 'warrior', spec: 'bulwark', tier: 1, desc: '+25% maximum health.', apply: (m) => { m.hpPct += 0.25; } }, // (0.61.1) only the tank wants it
  h_berserk: { name: 'Berserker', slot: 'hero', tier: 1, desc: '+25% attack speed.', apply: (m) => { m.asPct += 0.25; } },
  h_might: { name: 'Whetstone', slot: 'hero', tier: 1, desc: '+20% attack damage.', apply: (m) => { m.adPct += 0.2; } },
  h_leech: { name: 'Second Wind', slot: 'hero', tier: 1, desc: 'Skills that can restore health or mana get a 5-point better chance to (see Passives).', apply: (m) => { m.mendPlus += 0.05; } }, // (1.104) was +8% lifesteal; the id is kept for old saves
  h_keen: { name: 'Keen Eye', slot: 'hero', tier: 1, desc: '+20% crit chance.', apply: (m) => { m.crit += 20; } },
  h_glass: { name: 'Glass Cannon', slot: 'hero', tier: 2, desc: '+45% attack damage, but 20% less maximum health.', apply: (m) => { m.adPct += 0.45; m.hpPct -= 0.2; } },
};
// The augments above that start with q_ w_ e_ r_ are written for the Warrior's kit.
const CLASS_AUGMENTS = {
  // --- Archer ----------------------------------------------------------------
  archer_q_reset: { name: 'Clean Kill', slot: 'q', cls: 'archer', tier: 1, desc: 'Piercing Shot kills reset its cooldown.', apply: (m) => { m.qResetOnKill = true; } },
  archer_q_mark: { name: 'Marked Prey', slot: 'q', cls: 'archer', tier: 1, desc: 'Enemies hit by Piercing Shot take 20% more damage for 4 seconds.', apply: (m) => { m.qSunder = 0.2; } },
  archer_w_more: { name: 'Endless Barrage', slot: 'w', cls: 'archer', tier: 1, desc: 'Barrage, or each dart of Four Winds, looses 3 more arrows.', apply: (m) => { m.wExtra += 3; } },
  archer_e_rush: { name: 'Second Wind', slot: 'e', cls: 'archer', tier: 1, desc: 'Evasive Roll makes you attack 100% faster instead of 50%, for 2 seconds longer.', apply: (m) => { m.eRush += 0.5; m.eRushTime += 2; } },
  archer_range: { name: 'Eagle Eye', slot: 'hero', cls: 'archer', tier: 1, desc: 'Your basic attacks reach 25% further.', apply: (m) => { m.rangePct += 0.25; } },
  archer_rapid: { name: 'Rapid Aim', slot: 'hero', cls: 'archer', tier: 2, desc: 'Steady Aim works on every second basic attack, instead of every third.', apply: (m) => { m.critEvery = 2; } },
  // --- Rogue -----------------------------------------------------------------
  rogue_q_reset: { notSpec: ['shadowdancer'], name: 'Assassinate', slot: 'q', cls: 'rogue', tier: 1, desc: 'Mercy Stroke kills reset its cooldown.', apply: (m) => { m.qResetOnKill = true; } },
  rogue_q_bleed: { notSpec: ['shadowdancer'], name: 'Serrated Blade', slot: 'q', cls: 'rogue', tier: 1, desc: 'Mercy Stroke makes its target bleed for 100% attack damage over 3 seconds.', apply: (m) => { m.qBleed = 1; } },
  rogue_q_cheap: { notSpec: ['shadowdancer'], name: 'Cheap Shot', slot: 'q', cls: 'rogue', tier: 2, desc: 'Mercy Stroke deals 120% more from behind or on a stunned enemy, instead of 60%.', apply: (m) => { m.qBehind += 0.6; } },
  rogue_e_ambush: { name: 'From Nowhere', slot: 'e', cls: 'rogue', tier: 1, desc: 'The ability after Nightstep deals 100% more damage instead of 35%.', apply: (m) => { m.eEmpower += 0.65; } },
  rogue_r_daze: { notSpec: ['assassin', 'shadowdancer'], name: 'Dazing Blow', slot: 'r', cls: 'rogue', tier: 1, desc: 'Last Rites stuns its target for 1.5 seconds.', apply: (m) => { m.rStun = 1.5; } },
  rogue_r_chain: { notSpec: ['assassin', 'shadowdancer'], name: 'Chain Kill', slot: 'r', cls: 'rogue', tier: 2, desc: 'A Last Rites kill resets its cooldown completely.', apply: (m) => { m.rResetOnKill = true; } },
  // --- Mage ------------------------------------------------------------------
  mage_q_ball: { name: 'Fireball', slot: 'q', cls: 'mage', notSpec: ['frostbinder', 'pyromancer'], tier: 1, desc: 'Fire Bolt bursts 60% wider and the burst deals full damage.', apply: (m) => { m.qRadius *= 1.6; m.qSplashFull = true; } },
  mage_q_burn: { name: 'Ignite', slot: 'q', cls: 'mage', notSpec: ['frostbinder', 'pyromancer'], tier: 1, desc: 'Fire Bolt sets its target burning for 90% spell power over 3 seconds.', apply: (m) => { m.qBleed = 0.9; } },
  mage_q_twin: { notSpec: ['frostbinder', 'pyromancer'], name: 'Twin Bolt', slot: 'q', cls: 'mage', tier: 2, desc: 'Your Q fires two bolts, each dealing 65% damage.', apply: (m) => { m.qBolts = 2; } },
  mage_w_freeze: { notSpec: ['pyromancer'], name: 'Deep Freeze', slot: 'w', cls: 'mage', tier: 1, desc: "Frozen Orb's shatter freezes normal enemies solid for 1.2 seconds.", apply: (m) => { m.wStun = 1.2; } },
  mage_e_rift: { notSpec: ['pyromancer', 'frostbinder'], name: 'Rift', slot: 'e', cls: 'mage', tier: 1, desc: 'Starwake leaves a blast where you were standing for 120% spell power.', apply: (m) => { m.eBlast = 1.2; } },
  mage_e_motes: { notSpec: ['pyromancer', 'frostbinder'], name: 'Constellation', slot: 'e', cls: 'mage', tier: 1, desc: 'Starwake looses 2 more motes.', apply: (m) => { m.eMotes = (m.eMotes || 0) + 2; } },
  // Subclass augments (offered only to that subclass).
  py_pyre: { name: 'Pyre', slot: 'w', cls: 'mage', spec: 'pyromancer', tier: 1, desc: 'Volcano is 30% wider and Firebrand sets 3 burns instead of 2.', apply: (m) => { m.wRadius *= 1.3; m.chainBurn = Math.max(m.chainBurn || 0, 3); } },
  py_inferno: { name: 'Inferno', slot: 'hero', cls: 'mage', spec: 'pyromancer', tier: 2, desc: 'Burns stack up to 30 more times.', apply: (m) => { m.burnMax += 3; } },
  fb_hard: { name: 'Hard Frost', slot: 'q', cls: 'mage', spec: 'frostbinder', tier: 1, desc: 'Frost Lance gives 1 more Hoarfrost and is 30% wider.', apply: (m) => { m.qFrost += 1; m.qRadius *= 1.3; } },
  fb_avalanche: { name: 'Avalanche', slot: 'hero', cls: 'mage', spec: 'frostbinder', tier: 2, desc: 'Shatter deals 40% more, and its shards reach 1.5 m further.', apply: (m) => { m.frostDmg *= 1.4; m.frostReach += 1.5; } },
  mage_r_twin: { notSpec: ['pyromancer', 'frostbinder'], name: 'Second Impact', slot: 'r', cls: 'mage', tier: 2, desc: 'One second after Meteor lands, the ground erupts again for 60% damage.', apply: (m) => { m.rAftershock = 0.6; } },
  // (0.61.1) More for each subclass, built on what makes it itself
  py_ember: { name: 'Embers', slot: 'hero', cls: 'mage', spec: 'pyromancer', tier: 2, desc: 'Every burn stack burns 25% more.', apply: (m) => { m.burnMult *= 1.25; } },
  fb_glacial: { name: 'Glacial Spite', slot: 'hero', cls: 'mage', spec: 'frostbinder', tier: 1, desc: 'Shatter deals 25% more, and Frost Lance gives 1 more Hoarfrost.', apply: (m) => { m.frostDmg *= 1.25; m.qFrost += 1; } },
  bz_arc: { name: 'Crimson Arc', slot: 'hero', cls: 'warrior', spec: 'berserker', tier: 1, desc: "Crimson Reach's crescents fly 40% further and cut 40% wider.", apply: (m) => { m.crescentFar *= 1.4; m.crescentWide *= 1.4; } },
  bz_embrace: { name: 'Blood Embrace', slot: 'hero', cls: 'warrior', spec: 'berserker', tier: 2, desc: 'Red Embrace deals a further 20% up close.', apply: (m) => { m.closeExtra += 0.2; } },
  bz_oath: { name: 'Oathsworn', slot: 'r', cls: 'warrior', spec: 'berserker', tier: 2, desc: 'While Crimson Oath is on, you take 12% less damage and deal 8% more.', apply: (m) => { m.oathDr += 0.12; m.oathDmg += 0.08; } }, // (0.71.2) for the toggle
  bw_reckon: { name: 'Long Memory', slot: 'w', cls: 'warrior', spec: 'bulwark', tier: 2, desc: 'Reckoning holds 3 more stacks, and each adds 10% more to what it is spent on.', apply: (m) => { m.reckonMaxAdd += 3; m.reckonPer += 0.1; } },
  bw_call: { name: 'Answer the Call', slot: 'w', cls: 'warrior', spec: 'bulwark', tier: 1, desc: 'Enemies you have taunted take 15% more damage from everyone.', apply: (m) => { m.tauntVuln += 0.15; } },
  ss_lode: { name: 'Lodestone', slot: 'r', cls: 'archer', spec: 'sharpshooter', tier: 2, rank: 4.3, desc: 'Deadeye first drags everything within 6 m of where you aim into a knot, so the shot goes through them all, and deals 15% more.', apply: (m) => { m.rAugGrav = Math.max(m.rAugGrav, 6); m.rDmg *= 1.15; } }, // (1.27.1) for Dead Centre's stat bump
  ss_glance: { name: 'Glancing Volley', slot: 'q', cls: 'archer', spec: 'sharpshooter', tier: 1, desc: 'Ricochet glances off 2 more enemies and deals 15% more.', apply: (m) => { m.qBounces += 2; m.qDmg *= 1.15; } },
  wr_gale: { name: 'Gale Force', slot: 'r', cls: 'archer', spec: 'windrunner', tier: 2, desc: 'Hurricane looses 1 more arrow (and Stormborne\'s too).', apply: (m) => { m.hurricaneExtra += 1; } },
  wr_tail: { name: 'Strong Tailwind', slot: 'hero', cls: 'archer', spec: 'windrunner', tier: 1, desc: 'Tailwind adds a further 15% attack damage on hit.', apply: (m) => { m.tailwind += 0.15; } },
  as_execute: { name: 'Executioner', slot: 'q', cls: 'rogue', spec: 'assassin', tier: 1, desc: "Shadowstrike deals 30% more, and its double damage works on enemies below 40% health (instead of 30%).", apply: (m) => { m.qDmg *= 1.3; m.qExecute += 0.1; } },
  as_rites: { name: 'Contract Killer', slot: 'r', cls: 'rogue', spec: 'assassin', tier: 2, desc: 'Every kill takes 5 seconds off Requiem.', apply: (m) => { m.killResetR += 5; } },
  sd_veil: { name: 'Deeper Shadow', slot: 'hero', cls: 'rogue', spec: 'shadowdancer', tier: 1, desc: 'Starglass Kunai deal 30% more, and when the Shadowmark bursts, half of it leaps to the enemy nearest (within 8 m).', apply: (m) => { m.veilKunai += 0.3; m.markLeap = 0.5; } }, // (1.74.38) was: Night's Verdict 1 second longer (autopilot)
  sd_shades: { name: 'Lingering Shades', slot: 'hero', cls: 'rogue', spec: 'shadowdancer', tier: 2, desc: 'Shadows last 3 seconds longer.', apply: (m) => { m.shadowDur += 3; } },
};
Object.assign(AUGMENTS, CLASS_AUGMENTS);
for (const id in AUGMENTS) if (/^[qwer]_/.test(id)) AUGMENTS[id].cls = 'warrior';

// (1.27.1) Every class's skills also get augments that change what the skill does, not just its numbers: something to
// see and be glad of (they replaced "35% more damage", "travels 30% further" and "25% shorter cooldown"). A skill
// that carries you (a dash, a leap) ends in a crash, carries you twice, or leaves star motes; any other is cast again
// a moment later or calls a falling star; Whirlwind-likes leave a storm; ultimates can drag everything in first.
// They read the slot, not the skill, so a subclass's own skill there gets them too (world.js augAfterCast).
// `rank`: where the default auto-pick order puts it (higher first: these lead it, ui/augpriority.js).
const MOVES = new Set(['dash', 'leap', 'blink', 'roll']);
for (const cls of CLASS_IDS) {
  for (const slot of ['q', 'w', 'e', 'r']) {
    const ab = CLASSES[cls].abilities[slot], N = ab.name, R = slot === 'r';
    const add = (key, a) => { AUGMENTS[`${cls}_${slot}_${key}`] = Object.assign({ slot, cls }, a); };
    if (MOVES.has(ab.type)) {
      add('comet', { name: `Comet ${N}`, tier: 1, rank: 4, desc: `${N} ends in a crash where you land: ${R ? 260 : 220}% attack damage to everything round you, stunning them for 0.6 seconds.`, apply: (m) => { m[slot + 'AugComet'] += R ? 2.6 : 2.2; } });
      add('twin', { name: `Twin ${N}`, tier: 2, rank: 4.2, desc: `${N} carries you a second time straight after, as far again the same way (and hits again, if it hits), coming down hard at the end: 140% attack damage round you.`, apply: (m) => { m[slot + 'AugTwin'] = 1; } });
      if (!R) add('motes', { name: `Star Wake`, tier: 1, rank: 3.8, desc: `Every ${N} looses 8 seeking star motes at the enemies nearest you, each 90% attack damage.`, apply: (m) => { m[slot + 'AugMotes'] += 8; } });
    } else {
      if (!(cls === 'warrior' && slot === 'q')) add('echo', { name: `Echoing ${N}`, tier: R ? 2 : 1, rank: R ? 4.4 : 4.1, desc: `${N} casts itself again a moment later, for ${R ? 70 : 60}% damage.`, apply: (m) => { m[slot + 'AugEcho'] = Math.max(m[slot + 'AugEcho'], R ? 0.7 : 0.6); } });
      add('star', { name: `Starcalled ${N}`, tier: 1, rank: 4, desc: `Every ${N} also calls a falling star down where you aim: ${R ? 300 : 160}% attack damage in a 3 m burst.`, apply: (m) => { m[slot + 'AugStar'] += R ? 3 : 1.6; } });
      if (slot === 'w') add('storm', { name: `Tempest`, tier: 1, rank: 3.9, desc: `${N} leaves a whirling storm where you aim for 4 seconds: 30% attack damage every half second to everything in it, and slows them.`, apply: (m) => { m.wAugStorm = Math.max(m.wAugStorm, 4); } });
      if (R) add('grav', { name: `Gravity ${N}`, tier: 2, rank: 4.3, desc: `${N} drags everything within 6 m of where you aim into its middle and holds them there for 0.7 seconds (bosses are only staggered).`, apply: (m) => { m.rAugGrav = Math.max(m.rAugGrav, 6); } });
    }
  }
}
for (const id in AUGMENTS) AUGMENTS[id].id = id;
export const AUGMENT_IDS = Object.keys(AUGMENTS);
