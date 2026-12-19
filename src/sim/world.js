// The game simulation. No rendering, no DOM, no input devices in here.
//
//   commands in  ->  world.command({ type: 'move', x, z })
//   time passes  ->  world.step(dt)
//   events out   ->  world.events  (hits, parries, deaths, level ups ...)
//
// The renderer, HUD and audio only read state and react to events. Keeping
// that boundary is what makes multiplayer possible later: commands can come
// from a network connection instead of the local mouse and keyboard, and the
// same World can run on a server.
import { patternsOn, threadValue, MEND, MEND_MAX, mendTop, STEP, stepCost, stepSecs, stepHas, stepGauge, LOOM_SOCKETS, THREADS, THREAD_BAG, UNRAVEL, ECHO, FRAY, rollThread, THREAD_DROP, SKEIN_DROP, cleanLoom, wovenSums } from './loom.js'; // (1.10) Chapter 2, Act II
import { DEEP, DEPTH_IDS, emberOf, emberForGear, emberScale, TIERS, MAX_TIER, NIGHTMARE_TIER, TOP_TIER, tierLabel, reachOf, nightmareBlow, NIGHTMARE_BLOW, NIGHTMARE_FIGHT, PRIMORDIAL_BARS, ELITE_FROM_LEVEL, AFFIXES, AFFIX_IDS, ELITE, RIFT, riftScale, WISH_STATS, WISH_IDS, wishNeed, beyondNeed, DOOM , masteryFor, MASTERY, CAELUM, animusShort, hoardTop, primordialsOf } from './endgame.js';
import { echoOf } from '../lacuna/memory.js'; // (1.5) the Dimension Link, the other way
const DEPTH_FIRST = DEPTH_IDS[0]; // (0.57.6) the Depth the main story opens (VI)

/** Commands that mean a player is at the keys (anything else, like sorting the bag, does not). */
// Map objects you can interact with (G, or right-click to walk over). New kinds go here.
const INTERACT_KINDS = new Set(['npc', 'sign', 'board', 'delve', 'ring', 'hall', 'keepaltar', 'works', 'statue', 'crack']); // (1.0: the Verge's crack) // (0.80: the Wishkeep's halls and Hearth)
const r2n = (n) => Math.round((n || 0) * 100) / 100;
// How long a friend's hits may wait for their parry to arrive (0.41.1): about a slow connection's round trip.
const LAG_CAP = 0.5;
/** (14 Dec) What brings a hero down from a lookout. */
const ACTIVE_CMDS = new Set(['move', 'attackMove', 'attack', 'stop', 'cast', 'castUp', 'parry', 'potion', 'manaPotion', 'warp', 'travel']);
import { JOBS, JOB_LEVEL, TRIAL as JOB_TRIAL, jobOf, jobQuestId, MASTER_OF, AFTERSTRIKE } from './jobs.js'; // (1.24) Job Advancement
import { CONFIG, shownLevel, critCurve, msCurve } from '../config.js';
import { gateLack, ARRIVE } from './gates.js'; // (1.45)
import { shopMethods, TOKENS, cleanShop, lookPower, collectionPower } from './shop.js';
import { SPEC_CLASS_SKILLS, SLOT_LEVELS, JOB1 } from './classskills.js'; // (1.51) // (1.46) the Wishing Shop
import { makeRng } from './rng.js';
import { ABILITIES, OLD_SELVES, ENEMIES, buildWave, enemyScale, expToNext, levelPace, LEVEL_PACE_188, checkpointFor, levelBandMult, rankDmg, rankCd, rankBuff } from './defs.js';
import { rebirthTopUp, rebirthGlows } from './rebirth.js'; // (1.81)
import { convertSave } from './convert200.js';
import { BOSS_HALL, DIFFS, PAY, BOSS_TIME, cleanHall, hallNow, hallWhy, dayOf } from './bosshall.js';
import { EMBER_BY_LEVEL, climbExp, animusByLevel, placed as placed200, areaExp, BOSS_FIT, bossDmgFix, climbPower } from './levels200.js'; // (level 200) the endgame placed on the climb (sets map and quest levels) // (level 200) the Boss Hall (adds its bosses and rooms)
/**
 * (level 200) Immortals come only from the daily bosses (and from Immortal Fragments, which only they give). Ko Ko, 13
 * December 2026: "Maybe we should make immortal gear only dropped by daily bosses rather than letting players farm
 * unlimited until they are maxed out of immortal". Every other roll that would make one makes an Ancient piece instead
 * (its slot and level kept); the daily bosses and the forge open the gate while they give.
 */
export const IMMORTAL_GATE = { open: false };
const ANCIENT_ONLY = RARITIES_ONLY(5);
function RARITIES_ONLY(i) { return [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k === i ? 1 : 0)); }
function rollItem(rng, ilvl, opts = {}) {
  const it = rollItemRaw(rng, ilvl, opts);
  if (!it || it.rarity !== 6 || IMMORTAL_GATE.open) return it;
  return rollItemRaw(rng, ilvl, { ...opts, weights: ANCIENT_ONLY, minRarity: 0, slot: it.slot });
}
function rollUnique(rng, ilvl, key, cls) {
  const it = rollUniqueRaw(rng, ilvl, key, cls);
  if (!it || IMMORTAL_GATE.open) return it;
  return rollItemRaw(rng, ilvl, { weights: ANCIENT_ONLY, slot: it.slot, cls });
}
/** (level 200) Enemy Defence (enemyDefence). */
/**
 * (gear rework, round 4) MapleStory's cooldowns: short unless it is an ultimate. Ability haste is gone (CD_RESET), and
 * with it the way every skill came back two to five times faster; so every skill but an ultimate comes back in
 * CD_BASE of the time its kit says (a 9 s skill in 4.5 s, a 20 s one in 10), and the ultimates keep their 36 to 40 s.
 */
export const isUltimate = (def) => !!def && (!!def.ult || (def.key === 'R' && def.cd >= 30)); // an R of half a minute or more
// (and the E, the dodge every kit has, comes back sooner still: MapleStory's movement skills have next to no cooldown,
// and a Doom circle or a boss's big swing is escaped with it)
// (skills rework) a rebuilt kit's cooldowns are written as they are (sim/rotation.js: realCd)
treeData(CLASSES, SPECS); // (skills rework) the skill trees are built from the classes' and subclasses' kits
export const cdBase = (def) => (isUltimate(def) || (def && def.realCd) ? 1 : def && def.key === 'E' ? CONFIG.CD_BASE_MOVE : CONFIG.CD_BASE);
export const DEFENCE = { mob: 0.05, elite: 0.1, boss: 0.1, bossRise: 0.6, endgame: 0.2, cap: 0.9 };
import { AP_STATS, AP_PER_LEVEL, AP_START, apAt, apResetCost, autoStats, statFactor, mainStats, cleanAp } from './apstats.js'; // (level 200) // (level 200) the conversion, on load
import { migrateRebirth, rebirthBlock, starmarksFor, starmarksForGear, rebirthSave, perkRank, expMult, PERKS, ECHOES, essenceFor, rebirthGear, REBIRTH_GLOWS, REBIRTH } from './rebirth.js';
import { refresh as refreshPiece, rollFlames, flameCost, flameBlock, makePiece, tierFor, GEAR_SLOTS, GEAR_TIERS } from './gear.js'; // (gear rework)
import { ORE_TIERS, oreId, oreTierOf, FIELD, BOSS_DAY, QUEST_ORE, CRAFT, SHOP_GEAR, COINS, STASH_SIZE, SCRAP_ORE, cleanStash, LAIR_HARD, FIELD_GEAR } from './gearsources.js'; // (gear rework, stage 4)
import { RARITIES, relevelItem, SLOTS, rollItem as rollItemRaw, starterWeapon, itemScore, sumGearStats, scrapValue, upgradeCost, MAX_PLUS, plusCap, TEMPER, temperChance, temperBreak, checkpointOf, sandCost, SAND, WARD, sandFor, makeImprint, imprintWhyNot, pressImprint, imprintSand, CACHES, CACHE_EARLY, CASTER_CLASSES, bestUpgrades, statRange, KEPT_RATE, REROLL_PITY, immortalLine, ROLL_TIER_AT, CHEST_TIERS, starPotency, applyPotent, SETS, setCounts, rollSetPiece, enchantable, enchantCost, rollBonusStat, ENCHANT_POOL, rerollCost, rollLine, reforgeChoices, rollQuality, rollTier, dustValue, migrateItem, topTier, lineTier, rollUnique as rollUniqueRaw, REMNANT_UNIQUE, MAX_STARS, IMMORTAL, SPEC_IMMORTALS, EFFECTS } from './items.js';
import { classPower, eternalShare, bookPower, BOOK_SOURCES } from './balance.js';
import { POT_LINES, POT_GRADES, POT_MAX, canPotential, rollPotential, potentialTotals, CUBES, CUBE_IDS, cubeCount, cleanCubes, CUBE_PAY, CUBE_FIELD, CUBE_CRAFT } from './potentials.js'; // (1.17); (14 Dec) cubes
import { nightmareRank } from '../ui/nmrank.js'; // (1.16.20) pure numbers: the rank shown on a map's title on Nightmare
// Deadeye's pierces (0.51): damage for the 1st to 4th enemy on the line, and what each pierce adds.
const DEADEYE_PIERCE = { mult: [1, 0.7, 0.5, 0.35], mark: 0.2, markTime: 5, pin: 1.5, splinter: 0.35, splinterR: 3 };
import { EVENT_PAY, RARE, rareName, THIEF, REMNANT, remnantName, EVENTS, MERCHANT, GLASS, BOUNTY, FRAGMENTS, SIGIL, WILDS, ELITE_SPOILS, WISHSTRUCK } from './surprises.js';
import { appearanceOf, changedAppearance, gearLook, shownAppearance } from './appearance.js';
import { cashItem } from './cashshop.js'; // (2.6.5)
import { redKept, softAtk } from './redrule.js'; // (2.6.7) red attacks for bosses only
import { GLOWS, REMNANT_GLOW, specLookOk, outfitShown, SPEC_LOOKS } from './cosmetics.js';
import { CLASSES } from './classes.js';
import { buildRiftMap, buildMap, buildKeepMap, buildDelveRoom, delveRoute, DELVE_ROOMS, MAPS, MAP_IDS, mapTier, isTown, BRUSH } from './maps.js';
import { townOf } from './regions.js'; // (1.92) a region's town
import { AUGMENTS, AUGMENT_IDS, defaultMods } from './augments.js';
import { BORROW_SLOTS, borrowable, borrowedKit, OATH, BLOOD_PACT } from './borrowed.js';
import { keyOk, clsOfKey, NAME_RX, isClassName } from './chars.js'; // (15 Dec) characters
import { resonance, sigilsStat, animusOf, sigilOfMap, growSigil, cleanSigils, sigilHeadStart, SIGILS, SIGIL_DAILY } from './sigils.js'; // (14 Dec) Sigils: Resonance, in Ember's and Animus's place
import { linksAvailable, applyLinks, cleanLinks, cleanSlotted, LINK_SLOTS, LINKS } from './links.js'; // (14 Dec) Link Skills, in Mastery's place
import { cleanCommand } from './cmdguard.js';
import { fillSlots } from './eternal.js'; // (level 200) levelEternal
import { ETERNAL, rollEternal, eternalMods, cleanEternals, feed as feedEternalXp, feedValue, xpToMax, remakeEternal, OTHER_SHARE, eternalForm } from './eternal.js';
const MOD_BASE = defaultMods(); // (0.65) each modifier's starting value, for applyPotent
import { SPECS, ROW_NEED, talentPointsAt, subclassPointsAt } from './talents.js';
import { FIFTH, fifthDef } from './fifth.js'; // (skills rework) the 5th Job, at level 200
import { LIB, cleanLib, libDef } from './liberate.js'; // (gear rework, stage 7) the Eternal weapon's ability
import { FORMS, FORM, FINALE, formMethods, runDelayed2, DRAGON_GUARD } from './forms.js'; // (1.14) bossing forms and the new skill types
import { kitMethods, LEY } from './newkits.js'; // (1.31) the Samurai, Grovekeeper, Ley Mage and Corsair
import { sigMethods, SIG, FLOW, baseLinked } from './signature.js'; // (1.36) signature skills: a mechanic of its own for each
import { sig2Methods, SIG2 } from './signature2.js'; // (1.43) twelve more; (1.74.17) SIG2 for Brace's guard
import { chainMethods, REACTIONS, LEY_MARK, LUST, PASSIVE_MAX } from './chains.js';
import { applyRotation, rotationMods, RESET_NEVER } from './rotation.js'; // (skills rework) kits on the 2-minute rotation
import { treeFor, treeData, TABS, TAB_LEVEL, TREE_V, treePointsAt, tabPointsAt, levelRank, treeComp } from './skilltree.js'; // (skills rework) the skill page by job // (1.55) chain reactions
import { troveMethods, TROVES, trovePower } from './troves.js'; // (1.74) a collection for every subclass
import { aimMethods } from './aim.js';
import { followMethods } from './follows.js'; // (1.72) follow-ups: every skill's twist after one other
import { openingGrant } from './opening.js'; // (1.73) the opening
import { wyrmMethods } from './wyrms.js'; // (1.61) the Sharpshooter's wyrms
import { fishMethods, cleanFish, journalPower } from './fishing.js'; // (1.66) fishing
import { reworkMethods } from './reworks.js'; // (1.67) Blood Debt, Afterimage, Powder Casks
import { job3Methods } from './jobs3.js'; // (1.74.38) Job Advancement v3: awakened ultimates, chains, combos
import { enlightMethods, ENL_SKILLS, ENLIGHTEN, enlightOf } from './enlight.js'; // (1.75) Enlightenment: the X and C skills
import { awakenMethods, cleanAwaken } from './awaken.js'; // (1.76) Skill Awakenings
import { codexMethods, cleanCodex } from './codex.js'; // (1.77) the Chain Codex
import { techMethods, cleanTech, cleanRanks, hasTech } from './technique.js'; // (1.78) the parry made worth it, and Techniques
import { twistMixin, twistDone } from './questtwist.js'; // (1.80) a twist on every kill quest
import { inLandWater } from './landwater.js'; // (1.85) where the land's water lies
import { kinMethods, cleanKin, KIN } from './kin.js'; // (1.82) the Wishkin fights beside you
/** (1.83) Blows a foe held by a Guarding Wishkin aims at it (the rest stay on its hero: they are built round the hero). */
const KIN_SHAPES = new Set(['arc', 'circle', 'ring', 'beam', 'rect', 'shot', 'rain']);
import { castMethods, CAST, CAST_BALANCE, castPay } from './casttime.js'; // (1.70) cast time; (1.74.17) castPay

/** Talents renamed in 0.17 (Bulwark rework) keep the points put into them. */
const RENAMED_TALENTS = { bw_riposte: 'bw_wall', bw_mirror: 'bw_tide' };
function migrateTalents(saved) {
  const out = {};
  for (const id in saved || {}) {
    const to = RENAMED_TALENTS[id] || id;
    out[to] = (out[to] || 0) + saved[id];
  }
  return out;
}
function migrateBuilds(saved) {
  const out = {};
  for (const spec in saved || {}) if (Array.isArray(saved[spec])) out[spec] = saved[spec].map((id) => RENAMED_TALENTS[id] || id);
  return out;
}
import { QUESTS, QUEST_IDS, SIGNS, NPCS, BOSS_LOOT, BOSS_LINES, BOSS_NARRATED, LACUNA_MIGHT, LACUNA_MIGHT_BASE, questOpensAt } from './story.js';
import { rollTearwoven, unLifesteal, unLifestealImprint } from './items.js';
const unLifestealAll = (store) => { for (const k in store) unLifesteal(store[k]); return store; }; // (1.104)
import { MILESTONE_AT, milestonesOwed } from './milestones.js'; // (1.93)
import { FIELD_BOSSES, fieldOn, fieldLevel, fieldWait, fieldKind, ELDER_IDS, ELDER_TITLE, eldersBeaten } from './fieldboss.js'; // (1.95); (1.97) elders
import { USE, HP_IDS, MP_IDS, BAG, BAG_PLUS_MAX, OLD_TOKEN, EVENT_GOODS, USE_START, USE_WELCOME, USE_DROP, USE_CHEST, potionPrice, useSlots, useCount, useRoom, useAdd, useTake, cleanUse, sizeFor, slotKind, useRestores, migrateUse } from './consumables.js';
import { MANA, maxMana, manaCostOf, hasManaShield, shieldSoak } from './mana.js'; // (1.100) mana: every skill costs it; the mages' shield // (1.94)
import { mendFor, mendRoll, GATE as MEND_GATE } from './mend.js';
import { HYPER, HYPER_IDS, HYPER_FROM, hyperFree, hyperNextCost, cleanHyper, hyperResetCost } from './hyper.js'; // (level 200) Hyper Stats, in place of Wishborne // (1.104) a skill's chance to restore health or mana, in place of lifesteal
import { REGION_PRIZE, ALL_REGIONS_PRIZE, ALL_FAR_PRIZE, ROAD_REGIONS, FAR_REGIONS, regionDone } from './regionlog.js'; // (1.93)
import { breachLevelFor, twistsFor, TWIST, tearwovenChance, BREACH, breachScale, breachWave, breachPer, breachNeed, breachPay, breachTypes, BREACH_MILESTONES, BREACH_SHOP_BY_ID, cleanBreach, dayIndex, HUNT, huntWeek, huntsFor, cleanHunts } from './breach.js';
import { TITLE_BY_ID, TITLES, hasTitle, titleOf } from './titles.js';
import { fellowshipBonus } from './fellowship.js';
import { COMPANION_BY_ID, hasCompanion, companionOf, FETCH, BOND, bondOf, fetchRange, cleanPetName, cleanBonds, BOND_MAX, WISHKIN } from './companions.js';
import { festivalOn, stallOpen, FEST_BAR, festInRange, festLeft, FEST_DAILY, FEST_SHOP_BY_ID, cleanFestival } from './festival.js';
import { EMOTE_BY_ID, STICKER_BY_ID, STICKER_OF_BOSS, STICKER_TIME, STICKER_GAP, hasSticker } from './emotes.js';
import { practiceMethods } from './practice.js'; // (1.74.23) the Practice Yard
import { BOOK, PASSIVE_SLOTS } from './skillbook.js'; // (1.34) each subclass's own further skills; (1.35) and passives
import { dAtan2, dCos, dExp, dHypot, dSin , dLog2 } from './dmath.js';

const TAU = Math.PI * 2;
/** (1.35) May this mastery cast itself? Not one that moves you, nor the Blood Oath (a switch of its own). */
export const masteryAutoKind = (def) => !!def && !def.passive && def.type !== 'bloodoath' && def.type !== 'strike' && def.type !== 'blink' && !def.gap;
/**
 * (1.54) Ko Ko: "can't toggle off dragon's breath mastery skill (check all toggles work, passive skills that auto attack
 * should all be able to be toggled off, mastery that have downside like blood path should also be a toggle)". A
 * mastery's key is a switch for every kind but the ones cast by hand: one that casts itself stops, and a passive one
 * (Gale Motes, Umbra Gemina, a Blood Pact with its price) stops applying, until the key is pressed again.
 */
export const masterySwitchKind = (def) => !!def && (!!def.passive || masteryAutoKind(def));
const MAPS_START = 'town'; // exploration always begins, and you always wake up, in town
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
/** (1.9.1) the heroes standing (and alive) within rad of an event */
const near2 = (w, ev, rad) => w.heroes.filter((h) => !h.player.dead && dist(h.player.x, h.player.z, ev.x, ev.z) <= rad);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** (1.14) Distance from a point to a segment [ax, az, bx, bz] (lines of fire). */
const segDist = (x, z, g) => {
  const dx = g[2] - g[0], dz = g[3] - g[1];
  const L = dx * dx + dz * dz;
  const t = L > 1e-9 ? Math.max(0, Math.min(1, ((x - g[0]) * dx + (z - g[1]) * dz) / L)) : 0;
  return dHypot(x - (g[0] + dx * t), z - (g[1] + dz * t));
};

/** Signed smallest difference between two angles. */
/** (0.74) Loot lying on the ground is scrapped for its owner after this long, or past this many pieces. */
const LOOT_AGE = 25;
const LOOT_KEEP = 24;

/** (0.71.6) How far Hold the Line drags a boss: a fifth of the way. */
const BASTION_BOSS_PULL = 0.2;

/** (0.70.1) The road the Waygate opens once the Cinder has fallen: the Greenwood to Starfall Sanctum. */
export const ROAD_MAPS = MAP_IDS.slice(MAP_IDS.indexOf('greenwood'), MAP_IDS.indexOf('sanctum') + 1);

export function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function turnToward(current, target, maxStep) {
  const d = angDiff(target, current);
  if (Math.abs(d) <= maxStep) return target;
  return current + Math.sign(d) * maxStep;
}

/**
 * Everything on the World that belongs to one hero rather than to the shared
 * world. In a party each hero keeps its own copy, and use(hero) swaps them in,
 * so all the single-hero code below works unchanged for whichever hero is
 * acting (casting, being attacked, picking up loot ...).
 */
const HERO_KEYS = ['player', 'cls', 'kit', 'spine', 'basic', 'mods', 'augments', 'offer', 'picks', 'rerolls', 'portalT', 'portalArmed', 'portalOn', 'wayT', 'wayArmed', 'gateT', 'gateArmed', 'stoneT', 'stoneArmed', 'stoneOn', 'respawnT', 'stats', 'bestWave', 'maxCheckpoint', 'parryPreset'];

/** Rarity weights that allow exactly one rarity. */
/** Commands the Weekly Echo ignores: its gear and build are fixed by the week. */
const ETERNAL_FORGE = 'forgeEternal'; // (0.74)
const AUTO_FEED = ['low', 'weapon', 'helm', 'chest', 'boots', 'ring']; // (0.75) where new Immortals go when auto-feeding
const ETERNAL_LOCKED = new Set(['recall', 'echoUp', 'reforge', 'ascend']); // (0.71) never on a worn Eternal; (0.75) rerolls and the blacksmith are open to it
const WALK_PACE = 1.8; // (0.94; 0.96.1: 1.8, a natural stride and cadence for a two-metre hero; the walk is timed to it, so the feet hold the ground) over the shoulder, walking (Ctrl): the same for every hero, whatever they wear
const KEEP_CMDS = ['keepTribute', 'regalia', 'keepPossess', 'keepStatue', 'keepOffer', 'keepStatueSkill', 'keepStatueTier', 'keepTrial', 'keepRaids', 'keepAutoSalvage', 'keepWork', 'keepBuildTier', 'keepAscend', 'keepGearOn', 'keepGearOff', 'keepGearLock', 'keepSalvage', 'keepGearBest', 'keepAnswer', 'keepSkip', 'keepTier', 'keepHall', 'keepTide', 'keepNightPick', 'keepAutoBless', 'keepRecruit', 'keepTrain', 'keepArm', 'keepLearn', 'keepBless', 'keepTrade', 'keepRepair', 'keepDismiss', 'keepClock']; // (0.80; 0.81)
export const AUTO_ROLL_MAX = 500; // (0.81.6) rerolls one press of the auto-roller may spend
/** (1.3.2) A list of rarities (Common 0 to Immortal 6) as Never scrap holds them, cleaned. */
const keepList = (v) => (Array.isArray(v) ? [...new Set(v.map(Number).filter((r) => Number.isInteger(r) && r >= 0 && r <= 9))].slice(0, 10) : []);
const TRIAL_LOCKED = new Set(['linkSet', 'craftCube', 'buyJobToken', 'changeSpec', 'hyperSpend', 'hyperReset', 'apSpend', 'apReset', 'apAuto', 'bossHall', ETERNAL_FORGE, 'snowball', 'appearance', 'cashClaim', 'outfit', 'pet', 'title', 'breach', 'breachBuy', ...KEEP_CMDS, 'autoRoll', 'lockItem', 'autoScrap', 'autoScrapKeep', 'wearEternal', 'stowEternal', 'unequip', 'feedEternal', 'feedBag', 'eternalAuto', 'recall', 'echoUp', 'scarfChoice', 'meetOdile', 'findNpc', 'enterDelve', 'unwish', 'autoTalents', 'equip', 'autoEquip', 'discard', 'scrap', 'upgrade', 'enchant', 'reforge', 'rebirth', 'rebirthPerk', 'ascend', 'buyMerchant', 'wishReset', 'claimBounty', 'swapBounty', 'craftImmortal', 'summonRemnant', 'openCache', 'buyTome', 'rankUp', 'chooseSpec', 'talent', 'respec', 'travel', 'potRoll', 'nmWager', 'takeChest']);
import { newRing, ringGain, ringWhole, ringCost, RING } from './ring.js';
import { TRAINING } from './wishkeep.js'; // (1.71.1)
import { keepFavour, tributeOf, isKingdom, heroCapOf, KINGDOM, nightOmen2, STATUE, STATUE_KIT, STATUE_BASIC, STATUE_SKILLS, statueKit, statuePower, statueCap, statueSkillOpen, STATUE_TIERS, statueTierMult, TRIAL } from './wishkeep.js'; // (0.92; 0.98 tiers and the trial)
import { KEEP, HALLS, HALL_IDS, SETTLERS, SETTLER_IDS, settlersAt, settlerLevel, cleanKeep, CHAPTERS, RELIC_NAMES, TROOPS, TROOP_NAMES, SKILLS, BLESSINGS, MIRACLES, INCARNATE, FOES, troopStats, troopSkills, troopSupport, troopGender, BLESSING_IDS, skillSlotSchool, skillSlotOpen, buildMax, BUILD_IDS, WORKS, WORK_IDS, BUILD_TIER, GROWTH, keepRates, keepStage, HERO_RARITY, HERO_RAR_MAX, NIGHT, tideSpecials, OMENS, nightOmen, RAID, raidLevel, DODGE, HERO_GEAR, HERO_SLOTS, ARMORY_MAX, rollHeroGear, heroGearScore, heroGearUpgrade } from './wishkeep.js';
import { WEEKLY_REWARD } from './trial.js';
const RARITY_ONLY = (r) => [0, 0, 0, 0, 0, 0, 0].map((_, i) => (i === r ? 1 : 0));
/** (1.95) A saved { id: count } made safe: known ids, whole numbers, none below zero. */
const cleanCounts = (o, known) => { const out = {}; if (o && typeof o === 'object') for (const k in o) if (known[k]) { const n = Math.floor(Number(o[k]) || 0); if (n > 0) out[k] = n; } return out; };

/**
 * (0.62) Pieces recalled with Echo Essence before 0.62 came back at the level you were then, with their
 * +levels and stars reset and their rolls worn down by rounding. Give them their prime back: each line at the
 * best of its quality now and its quality in the memory it came from, the memory's +levels and stars if
 * higher, and from now on following your level. An Heirloom remembered from a past life is mended the same
 * way. Safe to run on every load: it only ever raises things.
 */
function restoreRecalled(p) {
  const mems = p.rebirth && p.rebirth.memories;
  if (!mems) return;
  const pieces = [...SLOTS.map((s) => p.equipped[s]), ...(p.bag || [])];
  for (const it of pieces) {
    if (!it || !it.slot) continue;
    const mem = mems[it.slot];
    if (!mem) continue;
    const wasRecalled = it.recalled || /^r\d+-[a-z]+-\d+$/.test(String(it.id));
    const sameOne = mem.id === it.id || (wasRecalled && mem.name === it.name && mem.rarity === it.rarity);
    if (!sameOne || !(wasRecalled || it.heirloom)) continue;
    const q = {}, qv = {};
    let raised = false;
    for (const k in it.stats) {
      const now = rollQuality(it, k);
      const then = k in mem.stats ? rollQuality(mem, k) : 0;
      q[k] = Math.max(now, then);
      if (q[k] > now + 1e-9) raised = true;
    }
    if (wasRecalled) it.recalled = true;
    if ((mem.plus || 0) > (it.plus || 0)) { it.plus = mem.plus; raised = true; }
    if ((mem.stars || 0) > (it.stars || 0)) { it.stars = mem.stars; raised = true; }
    if (!raised && it.q) continue;
    // re-make each line from its quality, at the level it is now
    for (const k in it.stats) {
      const { lo, hi } = statRange(it, k);
      it.stats[k] = Math.max(1, Math.round(lo + q[k] * (hi - lo)));
      qv[k] = it.stats[k];
    }
    it.q = q;
    it.qv = qv;
  }
}

/**
 * (1.9.29) What one kill of the Zenith's Granted (Fiat) is worth in Eternity Essence, on average, to a hero with all
 * five Eternals: the Eternal piece it may let fall (counting the +2% a kill pity, it falls as Essence) and the
 * Immortals it leaves (a sure one, and its best piece often), fed to an Eternal. Nightmare bosses pay by this.
 */
/** (1.9.35) A saved Nightmare best ({ ess, boss }), or null. */
export function cleanNmBest(b) {
  const ess = Number(b && b.ess);
  if (!(ess > 0) || !Number.isFinite(ess)) return null;
  return { ess: Math.round(Math.min(ess, 1e9) * 100) / 100, boss: typeof b.boss === 'string' ? b.boss.slice(0, 40) : '' };
}

export function zenithEssencePerKill() {
  let left = 1, kills = 0; // the expected kills between drops, with the pity rising each kill without one
  for (let k = 0; k < 200 && left > 1e-9; k++) {
    kills += left;
    left *= 1 - Math.min(1, ETERNAL.chance.zenith + ETERNAL.pity * k);
  }
  const immortals = CAELUM.bossLoot.immortal + CAELUM.bossLoot.top[6] / 100;
  return ETERNAL.essencePerDrop / kills + (immortals * ETERNAL.immortalXp) / ETERNAL.essenceXp;
}

/** (1.9.25) Is Nightmare (World Tier VI) open for this save: The Unmade beaten on V (tierMax 6), or Nightmare wins already? */
function nmOpen(save) {
  return !!save && ((save.tierMax || 0) >= NIGHTMARE_TIER || Object.keys(save.nightmareKills || {}).length > 0);
}
/** (2.5.0) Nightmare is switched off (CONFIG.NIGHTMARE_ON): what the save remembers is kept, but nothing opens it. */
function nmLive(save) {
  return !!CONFIG.NIGHTMARE_ON && nmOpen(save);
}

/** (1.10) The four skills threads are woven on. */
const SLOT4 = new Set(['q', 'w', 'e', 'r']);
/** (1.27.1) Skills an Echo augment may simply cast again (they hit and are done); the rest echo as a falling star. */
const ECHOABLE = new Set(['cone', 'nova', 'nova2', 'strike', 'line', 'bolt', 'orb', 'meteor', 'barrage', 'zone', 'arc', 'kunai', 'umbralcut', 'lance', 'chain', 'ricochet', 'boomerang', 'combo', 'harvest', 'breath']);
/** (1.11.5) Story bosses that wait in their rooms for you (their scene plays as you arrive). */
const STORY_WAITS = new Set(['seneschal', 'regent', 'clockless', 'threadbearer', 'orison', 'weight']);
/** (1.9.53) Keep going: seconds between a Night held and the next called by itself. */
const KEEP_AUTO = { wait: 8 };

/** (1.16.10) The Quiet (the Deep's tenth depth, its Primordial): Nightmare opens only once it has fallen. */
const QUIET_BOSS = 'stillness';
// (1.17) Nightmare's rank wager: up to 30 ranks above your measure (each a tenth of a power of ten more health, 3%
// harder blows); a wagered boss pays Wishglass (one, and one more for every 4 ranks), now and then a Starseal
const NM_WAGER = { max: 30, dmg: 0.03, glassPer: 4, sealChance: 0.025 };
// (1.17) the cursed Wishglass chest: found on half of Nightmare's maps; carried to a Waystone it opens (3 to 5
// Wishglass, a Starseal one time in four), but while you carry it every blow lands 35% harder and any blow knocks it
// from your hands
const GLASS_CHEST = { chance: 0.5, harder: 1.35, glass: [3, 5], seal: 0.25 };

/** (1.15) Where the Wishkeep's training dummy stands: (1.16.2) out past the plaza, away from the people, the roads and the Unmade's ways in. */
const DUMMY_AT = { x: 22.5, z: 13 };
/**
 * (1.28) A save's skill ranks and points. Before 1.28 a skill had 20 ranks (and 25 Beyond ranks past them), a point
 * for each; now it has 5 (and 5), each worth about five of those, and a point is made of five shards. An old save is
 * turned over: each skill to the rank nearest in power, points and Beyond points into whole new points and shards.
 */
/**
 * (skills rework, 14 December 2026) Every skill on the bar has a level of its own, as in MapleStory (Ko Ko: "yes please.
 * Each level can give a certain number of skill points just like maple"). The Class tab's skills take skill points (one
 * a level, from 2 to 29: enough for all of them); the subclass's signatures and X and C take subclass points, with its
 * passives and talents. Before, the class skills, the signatures and X and C each grew with a kit skill's level (FOLLOWED).
 */
/** (gear rework, stage 4) A hero from before: the tiers its beaten bosses open for crafting (each boss's map level). */
let BOSS_TIER = null;
function tiersFromKills(kills) {
  if (!BOSS_TIER) {
    BOSS_TIER = {};
    for (const M of Object.values(MAPS)) for (const k of ['boss', 'bosses']) for (const b of [].concat(M[k] || [])) { const t = b && typeof b === 'object' ? b.type : b; if (t && M.level) BOSS_TIER[t] = Math.min(180, tierFor(Math.max(10, M.level))); }
  }
  const out = {};
  for (const [t, n] of Object.entries(kills || {})) if (n > 0 && BOSS_TIER[t]) out[BOSS_TIER[t]] = true;
  return out;
}
export const OWN_SLOTS = ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2'];
export const CLASS_SKILL_SLOTS = ['q', 'w', 'e', 'r', 'z', 'x', 'c'];
export const SUB_SKILL_SLOTS = ['b1', 'b2', 'b3', 'en1', 'en2'];
/** (14 Dec) Story scenes: how far around the hero foes are cleared, and the longest one lasts (seconds). */
export /** (2.4.2) A guided tutorial's protection: seconds a time, and in all for each quest that asks for one. */
const GUARD = { max: 40, total: 240 };
const SCENE = { clear: 18, max: 120 };
const FOLLOWED = { z: 'q', x: 'e', c: 'w', b1: 'q', b2: 'w', b3: 'r', en1: 'r', en2: 'r' };
/** Skill points a hero of this level has been given by its levels (one a level from 2: the Class tab's 28). */
export const classPointsAt = (level) => Math.max(0, Math.min(CLASS_SKILL_SLOTS.length * (CONFIG.MAX_RANK - 1), Math.floor(level || 1) - 1));
export function rankSave(save) {
  const S = CONFIG.SKILL_SHARDS, clampN = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const out = { ranks: {}, skillPoints: 0, skillShards: 0, beyondPts: 0, beyondShards: 0, subSpent: 0 };
  if (save && save.rankV === 3) {
    for (const k of OWN_SLOTS) out.ranks[k] = Math.max(1, Math.min(CONFIG.MAX_RANK + ('qwer'.includes(k) ? CONFIG.BEYOND.ranks : 0), clampN(save.ranks && save.ranks[k]) || 1));
    out.skillPoints = clampN(save.skillPoints);
    out.skillShards = Math.min(S - 1, clampN(save.skillShards));
    out.beyondPts = clampN(save.beyondPts);
    out.beyondShards = Math.min(S - 1, clampN(save.beyondShards));
    out.subSpent = clampN(save.subSpent);
    return levelPoints(out, save);
  }
  return levelPoints(followRanks(rankSave2(save)), save);
}
/** (skills rework) a save from before: each skill that grew with another starts at that one's level (no point taken) */
function followRanks(out) {
  for (const k of OWN_SLOTS) if (out.ranks[k] == null) out.ranks[k] = Math.min(CONFIG.MAX_RANK, out.ranks[FOLLOWED[k]] || 1);
  return out;
}
/** (skills rework) and the points its levels give, if it holds fewer than they come to */
function levelPoints(out, save) {
  let spent = 0;
  for (const k of CLASS_SKILL_SLOTS) spent += Math.max(0, Math.min(CONFIG.MAX_RANK, out.ranks[k] || 1) - 1);
  out.skillPoints = Math.max(out.skillPoints, classPointsAt(save && save.level) - spent);
  return out;
}
function rankSave2(save) {
  const S = CONFIG.SKILL_SHARDS, clampN = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const out = { ranks: {}, skillPoints: 0, skillShards: 0, beyondPts: 0, beyondShards: 0, subSpent: 0 };
  if (save && save.rankV === 2) {
    for (const k of ['q', 'w', 'e', 'r']) out.ranks[k] = Math.max(1, Math.min(CONFIG.MAX_RANK + CONFIG.BEYOND.ranks, clampN(save.ranks && save.ranks[k]) || 1));
    out.skillPoints = clampN(save.skillPoints);
    out.skillShards = Math.min(S - 1, clampN(save.skillShards));
    out.beyondPts = clampN(save.beyondPts);
    out.beyondShards = Math.min(S - 1, clampN(save.beyondShards));
    return out;
  }
  // from before: 20 ranks a skill and 25 Beyond ranks, a point each
  for (const k of ['q', 'w', 'e', 'r']) {
    const old = Math.max(1, clampN(save && save.ranks && save.ranks[k]) || 1);
    const base = Math.min(old, 20), past = Math.max(0, old - 20);
    out.ranks[k] = Math.min(CONFIG.MAX_RANK, 1 + Math.round((base - 1) / 4.75)) + Math.min(CONFIG.BEYOND.ranks, Math.round(past / 5));
  }
  const sp = save && save.skillPoints != null ? clampN(save.skillPoints) : Math.max(0, clampN(save && save.level) - 1);
  out.skillPoints = Math.floor(sp / S);
  out.skillShards = sp % S;
  const bp = clampN(save && save.beyondPts);
  out.beyondPts = Math.floor(bp / S);
  out.beyondShards = bp % S;
  return out;
}

/**
 * (1.27.1) A save's Echo Ring checkpoint: never past the waves it has actually cleared (bestWave). Saves made in a
 * shared Haven were given the checkpoint of whoever made that copy (toSave), so a brand-new hero could start at wave 72.
 */
export function ringCheckpointOf(save) {
  const c = Math.max(1, Math.floor(Number(save?.maxCheckpoint ?? save?.checkpoint ?? 1)) || 1);
  return typeof save?.bestWave === 'number' ? Math.min(c, checkpointFor(Math.max(0, save.bestWave) + 1)) : c;
}

/** (1.27) How much faster than the levels alone the road's ordinary enemies grow: { hp, dmg } multipliers (CONFIG.MOB_GROWTH). */
export function mobGrowth(level) {
  const G = CONFIG.MOB_GROWTH;
  const x = Math.max(0, Math.min(1, (level - G.from) / (G.to - G.from)));
  const c = x > 0 ? dExp(G.pow * dLog2(x) * Math.LN2) : 0; // x^pow, with the sim's own maths (the same on every browser)
  return { hp: 1 + G.hp * c, dmg: 1 + G.dmg * c };
}

/** (15 Dec) Whether a point dx, dz from the hero (north is -z) is on the screen at the widest zoom: the level-up burst's reach. */
export function inLevelBurst(dx, dz, pad = 0) {
  const B = CONFIG.LEVEL_BURST;
  if (dz < -B.north - pad || dz > B.south + pad) return false;
  const f = (B.south - Math.max(-B.north, Math.min(B.south, dz))) / (B.south + B.north); // 0 at the bottom edge, 1 at the top
  return Math.abs(dx) <= B.sideS + (B.sideN - B.sideS) * f + pad;
}

export class World {
  /**
   * @param {object} opts
   * @param {number} [opts.seed]
   * @param {object} [opts.save]         saved character (see toSave)
   * @param {string} [opts.parryPreset]  key of CONFIG.PARRY_PRESETS
   */
  constructor(opts = {}) {
    this.seed = (opts.seed ?? (Date.now() & 0xffffffff)) >>> 0;
    this.castTimes = !!opts.castTimes; // (1.70) sim/casttime.js: the game and its server play with cast times
    this.rng = makeRng(this.seed);
    this.ticks = 0; // simulation steps taken; replays put each command back on the step it came in
    this.recorder = null; // an array while a run is being recorded: [tick, command] pairs
    // Weekly Echo: fixed rules (see sim/trial.js). Normal play leaves this null.
    this.trial = opts.trial || null;
    this.practice = opts.practice ? { god: true, noCd: false, limit: false } : null; // (1.74.23) the Practice Yard (sim/practice.js): never saved
    this.travelHook = null; // the server world sets this (see goMap)
    this.offerCount = 0;
    this.parryPreset = CONFIG.DEFAULT_PARRY_PRESET; // (0.61) Standard for everyone: no parry-timing choice any more
    this.time = 0;
    this.nextId = 1;
    this.enemies = [];
    this.projectiles = [];
    this.loot = [];
    this.chests = []; // treasure chests out in the world (explore maps)
    this.chestRefill = []; // ticks at which an opened chest comes back
    this.chestMaps = {}; // map id -> { chests, refill }: kept while you are away, for this session
    this.campDown = {}; // 'map:camp' -> tick when a beaten boss comes back (see loadMap)
    for (const k in opts.save?.campDown || {}) this.campDown[k] = Math.round(opts.save.campDown[k] / CONFIG.TICK);
    this.chestCount = 0;
    this.surpriseN = 0; // dice for Rares, the Wishthief and Remnants (their own streams)
    this.thiefClock = 0;
    this.hazards = []; // ground that hurts (a Mycelord Remnant's spore pools)
    this.happening = null; // a world event on this map (0.31)
    this.eventClock = EVENTS.first;
    this.merchant = null; // the travelling merchant, while here
    this.merchantAt = -1e9; // tick of his last visit
    this.telegraphs = [];
    this.events = [];
    this.commands = [];
    this.gameOver = false;
    this.lastWindupAt = -10;
    // 'arena' = waves in the ring. 'explore' = open map with a town and enemy camps.
    this.mode = opts.mode === 'explore' ? 'explore' : 'arena';
    this.radius = CONFIG.ARENA_RADIUS; // exploration maps set their own size in loadMap()
    this.obstacles = []; // solid things on the current map (none in the arena)
    // Which class this character is (see sim/classes.js). A save remembers its class.
    this.cls = CLASSES[opts.cls] ? opts.cls : CLASSES[opts.save?.cls] ? opts.save.cls : 'warrior';
    this.kit = CLASSES[this.cls].abilities;
    this.basic = CLASSES[this.cls].basic;
    this.zones = [];
    this.shadows = []; // Shadowdancer shadows: { id, pid, src, x, z, t, dur, facing, cls }
    this.turrets = []; // (1.31) the Grovekeeper's Sylvan Spirits (turrets): { id, pid, slot, x, z, hp, maxHp, next, fast, facing }
    this.troops = []; // (0.81) the Wishkeep's heroes, while you are there
    this.keepBuilds = []; // (0.81) ... and its buildings
    this.walls = []; // Frostbinder Rimewalls: { id, pid, x, z, rot, hw, hd, t, dur, dmg, stun, ob }

    const save = opts.save || null;
    this.questStamp = 0; // goes up whenever quests or signs change, so the UI knows to redraw
    this.bestWave = save?.bestWave ?? 0;
    // The furthest checkpoint ever reached. A run may start there or at any earlier one.
    this.maxCheckpoint = ringCheckpointOf(save);
    const startWave = Math.max(1, Math.min(opts.startWave ?? this.maxCheckpoint, this.maxCheckpoint));
    this.slowT = 0; // > 0 while a perfect parry is slowing time
    this.delayed = [];
    this.falls = []; // the final boss's falling stars (stepFalls)
    this.cages = []; // (1.10.3)
    this.augments = []; // ids of augments taken this run
    this.offer = null; // { choices: [augment ids], boss } while a pick is waiting
    this.picks = []; // (0.65) picks still owed (boss: true/false), from starting the Ring further in
    this.rerolls = CONFIG.AUGMENT_REROLLS;
    this.mods = defaultMods();
    this.wave = { n: startWave - 1, phase: 'intermission', timer: CONFIG.FIRST_WAVE_DELAY, queue: [], spawnT: 0, maxAlive: 4, cleared: startWave - 1, startN: startWave };
    this.ring = this.mode === 'arena' && opts.focus ? newRing(opts.focus) : null; // (0.59) the run's spoils (ring.js)
    this.twist = (opts.trial && opts.trial.twist) || null; // (0.60) the Weekly Echo's twist on the rules (trial.js TWISTS)
    this.knownSigns = opts.signs; // (0.56.4) what the account has already read: signs are read once per account
    this.player = this.makePlayer(save);
    this.knownSigns = null;
    this.stats = { parries: 0, perfects: 0, kills: 0, dodges: 0 };
    this.respawnT = 0;
    this.portalT = this.wayT = this.stoneT = 0;
    this.portalArmed = this.wayArmed = this.stoneArmed = this.gateArmed = false;
    this.stoneOn = null;
    this.portalOn = null;
    // The heroes in this world. Alone, there is one and nothing ever switches.
    this.cur = { pid: 0, name: opts.name || 'Player' };
    for (const k of HERO_KEYS) this.cur[k] = this[k];
    this.heroes = [this.cur];
    if (this.mode === 'explore') {
      this.wave.phase = 'explore'; // no waves out here
      this.loadMap(MAPS_START, null);
    }
  }

  // =========================================================================
  // Party (co-op exploration). The host's World holds every hero.
  // =========================================================================
  get party() {
    return this.heroes.length > 1;
  }
  /**
   * (1.87) Ko Ko: "accidental meetings and sending party requests to those you meet is what makes the game fun". On the
   * server a road map is shared by everyone on it (`shared`): strangers fight beside each other, but what a party shares
   * (a kill's rewards, Shield Wall, Hold the Line, healing, a Guardian Wishkin, a Limit gauge, Treasure Sense, the Eternal
   * odds) goes only to a hero's own party there. `band` is the server's party id on each hero (none: on their own).
   * Anywhere else (a room, a party's own copy) everyone here is one party, as before.
   */
  sameSide(a, b) {
    return !this.shared || a === b || (!!a && !!b && !!a.band && a.band === b.band);
  }
  /** (1.87) Hero h and the heroes of h's party who share this copy (everyone here, off a shared map). */
  mates(h = this.cur) {
    return this.shared ? this.heroes.filter((x) => this.sameSide(h, x)) : this.heroes;
  }
  /**
   * (1.9.23) Does this hero play from across a network (their screen a little behind this World)? A friend in a
   * room, and on the server every player: there the first hero into a copy is no host, though it was judged as
   * one, with no allowance at all for its delay (a parry pressed in time on screen arrived too late, alone on a map).
   */
  remote(h = this.cur) {
    return this.travelHook ? true : this.party && h !== this.heroes[0];
  }

  // -------------------------------------------------------------------------
  // The server world (0.55): one World per map copy. A hero who leaves goes alone, to another
  // copy, through travelHook(hero, to, from, extra), which the server answers after the step.
  // Without a hook (single player, a host's room) the whole party goes, as always.
  // -------------------------------------------------------------------------
  /** The acting hero leaves for map `to` (from `from`); `extra` carries a rift or delve to start. */
  goMap(to, from, extra = null) {
    if (this.travelHook) {
      this.travelHook(this.cur, to, from, extra);
      this.portalArmed = false;
      this.portalT = 0;
      return true;
    }
    if (extra && extra.rift) return this.startRift(extra.rift);
    if (extra && extra.delve) return this.startDelve(extra.delve);
    this.loadMap(to, from);
    for (const h of this.heroes) this.as(h, (p) => this.safeArrive(p)); // (1.45)
    return false;
  }

  /** (1.45) Just arrived on a map that fights: safe for a moment (ARRIVE, sim/gates.js). */
  safeArrive(p) {
    if (!this.map || this.map.safe || p.dead) { p.arriveT = 0; return; }
    p.arriveT = ARRIVE.max; p.arriveAt = this.time;
    this.emit('arrivedSafe', { x: p.x, z: p.z, secs: ARRIVE.max });
  }

  /**
   * Where a hero stands having come through `gate`: a few steps in from a portal on the rim; and (1.38) for a door in
   * the middle of a map (a boss's room, come back out of), a few steps from it on the side of the map's entrance.
   */
  /** (1.74.30) A place at the edge of a map to come in by when there is no portal for where you came from: as far from
   *  its portals as can be, clear of what stands there (a pretend gate, for insideGate). */
  edgeIn(map) {
    const R = (map.radius || 20) - 1;
    let best = null, bestK = -1;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, gx = dCos(a) * R, gz = dSin(a) * R;
      const ix = gx * (1 - 5.5 / R), iz = gz * (1 - 5.5 / R);
      if ((map.obstacles || []).some((o) => o.shape === 'circle' && dHypot(o.x - ix, o.z - iz) < (o.r || 0.5) + 1.4)) continue;
      const far = Math.min(...map.portals.map((g) => dHypot(g.x - gx, g.z - gz)), 99);
      if (far > bestK) { bestK = far; best = { x: gx, z: gz }; }
    }
    return best;
  }

  insideGate(map, gate) {
    if (gate.door) {
      const g0 = map.portals[0], d0 = dHypot(g0.x, g0.z) || 1, ux = g0.x / d0, uz = g0.z / d0;
      return { x: gate.x + ux * 5.5, z: gate.z + uz * 5.5, facing: dAtan2(uz, ux) };
    }
    const k = 1 - 5.5 / dHypot(gate.x, gate.z);
    return { x: gate.x * k, z: gate.z * k, facing: dAtan2(-gate.z, -gate.x) };
  }

  /** Everyone here leaves for `to` (the whole party down, a run over). */
  goMapAll(to, from) {
    if (this.travelHook) {
      for (const h of this.heroes) this.travelHook(h, to, from, null);
      return true;
    }
    this.loadMap(to, from);
    return false;
  }

  /** Server: hero `h` (just added) arrives on this copy's map from `from`, as loadMap would place them. */
  arriveHero(h, from) {
    this.nightmareAlone(); // (1.9.29) someone else here: a Nightmare boss withdraws
    this.as(h, (p) => {
      const map = this.map;
      const gate = map.portals.find((g) => g.to === from) || this.crossingFor(map, from);
      const at = gate ? this.insideGate(map, gate) : null;
      const mid = !gate && map.centre; // (0.99.10) logged in or by the Waygate: the middle of the keep (or the Verge)
      const a = this.rng() * TAU;
      p.x = p.px = (gate ? at.x : mid ? mid.x : 0) + dCos(a) * 1.2;
      p.z = p.pz = (gate ? at.z : mid ? mid.z : 0) + dSin(a) * 1.2;
      if (gate) p.facing = at.facing;
      else if (mid) p.facing = mid.facing;
      this.pushOut(p, p.radius);
      p.moveTarget = null;
      p.targetId = null;
      p.dash = null;
      p.leap = null;
      p.atkWind = 0;
      p.lockT = 0;
      p.heldT = 0; // (1.11.3)
      h.will = null; // (0.68) a new map asks afresh
      // (1.45) Safe on arrival. Ko Ko: "there is a moment when players enter lacuna where it will lag and may die during
      // that lag to enemies (feels bad)". On any map that fights, nothing can hurt or choose a hero who has just
      // arrived: for 2 seconds whatever they do, then until their first move or skill, 8 seconds at most.
      this.safeArrive(p);
      this.portalT = this.wayT = 0;
      this.portalOn = null;
      this.portalArmed = this.wayArmed = this.gateArmed = false;
      if (!p.visited.includes(map.id) && map.id !== 'rift' && map.id !== 'delve') {
        p.visited.push(map.id);
        this.emit('discovered', { id: map.id, name: map.name });
      }
      if (map.safe) this.fillBounties();
      this.emit('mapChange', { id: map.id, name: map.name, from });
      this.caelumWarn(map.id);
      this.questEvent('reach', map.id);
      this.autoRoadQuests(); // (0.71.3)
      // (1.8.5) a toggle left on stays on from map to map (online, the server carries it: restoreToggles)
    });
  }

  /** Make `h` the acting hero (see HERO_KEYS). */
  use(h) {
    if (!h || h === this.cur) return;
    for (const k of HERO_KEYS) this.cur[k] = this[k];
    for (const k of HERO_KEYS) this[k] = h[k];
    this.cur = h;
  }

  heroByPid(pid) {
    return this.heroes.find((h) => h.pid === pid) || null;
  }

  /** Run fn as hero h, then switch back. */
  as(h, fn) {
    const back = this.cur;
    this.use(h);
    try {
      return fn(this.player);
    } finally {
      this.use(back);
    }
  }

  /** A friend joins: build their hero from their own save and put them next to the others. */
  addHero(pid, hello = {}) {
    const save = hello.save && hello.save.level >= 1 ? hello.save : null;
    const name = hello.name;
    const back = this.cur;
    for (const k of HERO_KEYS) back[k] = this[k];
    const h = { pid, name: String(name || 'Friend').slice(0, 16) };
    this.cur = h;
    this.cls = CLASSES[save?.cls] ? save.cls : CLASSES[hello.cls] ? hello.cls : 'warrior';
    this.kit = CLASSES[this.cls].abilities;
    this.basic = CLASSES[this.cls].basic;
    this.mods = defaultMods();
    this.augments = [];
    this.offer = null;
    this.rerolls = CONFIG.AUGMENT_REROLLS;
    this.portalT = this.wayT = this.stoneT = this.respawnT = 0;
    this.portalArmed = this.wayArmed = this.stoneArmed = this.gateArmed = false;
    this.stoneOn = null;
    this.portalOn = null;
    this.stats = { parries: 0, perfects: 0, kills: 0, dodges: 0 };
    this.bestWave = save?.bestWave ?? 0;
    this.maxCheckpoint = ringCheckpointOf(save);
    this.parryPreset = CONFIG.DEFAULT_PARRY_PRESET; // (0.61) Standard for everyone
    this.knownSigns = hello.signs; // (0.56.4) the friend's account's signs
    const p = this.makePlayer(save);
    this.knownSigns = null;
    p.id = pid;
    p.autoAttack = hello.autoAttack !== false;
    p.gold = Math.max(0, Number(hello.gold) || 0);
    p.tickets = Math.max(0, Number(hello.tickets) || 0);
    // Arrive next to the host.
    const lead = back.player;
    const a = this.rng() * TAU;
    p.x = p.px = lead.x + dCos(a) * 2;
    p.z = p.pz = lead.z + dSin(a) * 2;
    this.pushOut(p, p.radius);
    if (this.map && !p.visited.includes(this.map.id)) p.visited.push(this.map.id);
    for (const k of HERO_KEYS) h[k] = this[k];
    this.heroes.push(h);
    this.use(back);
    this.emit('partyJoin', { pid, name: h.name });
    this.nightmareAlone(); // (1.9.29) Nightmare is fought alone: its bosses withdraw
    return h;
  }

  removeHero(pid) {
    const h = this.heroByPid(pid);
    if (!h || (h === this.heroes[0] && !(this.travelHook && this.heroes.length > 1))) return;
    if (h.player && h.player.possess) this.as(h, () => this.possessEnd(false)); // (0.94) leaving the keep's copy: the Seraph stays home
    if (this.tradeFor(pid)) this.as(h, () => this.tradeCancel('gone'));
    this.use(this.heroes.find((x) => x !== h)); // (0.55) on the server, the first hero can leave a copy too
    this.heroes = this.heroes.filter((x) => x !== h);
    this.loot = this.loot.filter((l) => l.owner !== pid);
    this.projectiles = this.projectiles.filter((pr) => pr.pid !== pid);
    this.zones = this.zones.filter((z) => z.pid !== pid);
    this.shadows = this.shadows.filter((s) => s.pid !== pid);
    for (const wl of this.walls) if (wl.pid === pid) this.obstacles = this.obstacles.filter((o) => o !== wl.ob);
    this.walls = this.walls.filter((wl) => wl.pid !== pid);
    this.delayed = this.delayed.filter((d) => d.pid !== pid);
    this.emit('partyLeave', { pid, name: h.name });
  }

  /** The other heroes, as the screen needs them (for the host; a joiner gets this list over the network). */
  allies() {
    if (this.alliesList) return this.alliesList;
    const out = [];
    for (const h of this.heroes) {
      if (h === this.cur) continue;
      const p = h.player;
      out.push({ pid: h.pid, name: h.name, cls: h.cls, mate: this.sameSide(this.cur, h) || undefined, x: p.x, z: p.z, px: p.px, pz: p.pz, facing: p.facing, dead: !!p.dead, hp: p.hp, maxHp: p.stats.maxHp, level: shownLevel(p), moving: !!p.moving, glow: (!p.plain && p.glow) || null, eform: eternalForm(p), dguard: p.spec === 'sharpshooter' && p.dguard !== false && !p.dead, wlook: p.spec === 'sharpshooter' && p.shop && p.shop.wyrms && p.shop.wyrms.look !== 'goldling' ? p.shop.wyrms.look : undefined, /* (1.63.1) the look her wyrm wears, for the others to see */ // (1.21.3) her little golden dragon // (0.76) their Eternal form; (1.10) plain: none of their looks
        title: titleOf(p) || undefined, // (1.9.3)
        job: jobOf(p) || undefined, bloodied: (jobOf(p) === 'berserker' && p.frenzyOn) || undefined, // (1.74.38) the moon: while the Oath burns (Oathbreaker)
        // (1.24) advanced: their mark (and a Bloodsworn's Blood Moon)
        pet: companionOf(p) || undefined, // (1.9.8)
        petName: (companionOf(p) && bondOf(p, companionOf(p)).lv >= BOND_MAX && bondOf(p, companionOf(p)).name) || undefined, // (1.18) a Kindred companion's name shows to others
        appearance: shownAppearance(p) || undefined, gear: gearLook(p.equipped), plain: p.plain || undefined,
        outfit: (!p.plain && outfitShown(p)) || undefined, // (1.9.14); (1.20.1) an earned look only while earned
        regalia: (p.regalia && !p.plain && isKingdom(p.keep)) || undefined, // (1.9.36) the Royal Mantle
        champOff: p.champOff || p.plain || undefined, // (1.10) the Champion's look turned off
        emote: p.emote ? p.emote.id : null, emoteAt: p.emote ? r2n(p.emote.at) : 0, sticker: p.sticker ? p.sticker.id : null, stickerAt: p.sticker ? r2n(p.sticker.at) : 0, // (1.9)
        // what their model should be doing (0.41.1): rolling, leaping, spinning, parrying
        seraph: !!p.possess, // (0.92) in their keep's Seraph
        walk: !!p.walkPace, // (0.95) walking: their model walks
        form: p.form ? p.form.id : undefined, hide: p.hideT > 0 || undefined, // (1.14) their form, and if they are in the shadow
        dash: p.dash ? r2n(p.dash.dur) : 0, leap: p.leap ? r2n(p.leap.dur) : 0, spin: !!p.spin, parry: p.parryT > 0, as: r2n(p.stats.as), spec: p.spec || null, lock: p.lockT > 0,
        shade: p.shadeAt || null, clones: p.fireClones && p.fireClones.length ? p.fireClones : null, rime: p.rimeT > 0 ? p.rimeR : 0, // (0.81.3)
        kx: p.kinX != null ? r2n(p.kinX) : undefined, kz: p.kinX != null ? r2n(p.kinZ) : undefined, // (1.83) where their Guarding Wishkin stands
        kst: (p.wishkin && p.kin && p.kin.stance) || undefined, // (1.84) and its stance, shown on it
        kfx: p.kinFX != null ? p.kinFX : undefined, kfz: p.kinFX != null ? p.kinFZ : undefined }); // (1.84) and what it faces
    }
    return out;
  }

  /** Who this enemy goes for: its current target if still fair game, else the nearest standing hero. */
  targetFor(e) {
    if (e.tauntT > 0) {
      // Taunted (Bulwark's The Warden's Call): it goes for the hero who taunted it.
      const t = this.heroByPid(e.tauntPid);
      if (t && !t.player.dead) {
        e.targetPid = t.pid;
        return t;
      }
    }
    const cur = e.targetPid != null ? this.heroByPid(e.targetPid) : null;
    if (cur && !cur.player.dead && (e.state === 'windup' || e.state === 'charge')) return cur;
    let best = null, bd = 1e9;
    for (const h of this.heroes) {
      const p = h.player;
      if (p.dead) continue;
      const d = dist(p.x, p.z, e.x, e.z) + (p.arriveT > 0 ? 1e6 : 0) + (p.hidden ? 2e6 : 0); // (1.45) one who has just arrived is chosen last; (2.4.2) one hidden in the brush, after everyone
      if (d < bd) { bd = d; best = h; }
    }
    best = best || cur || this.heroes[0];
    e.targetPid = best.pid;
    return best;
  }

  /** Mark new shots, zones and delayed effects with the hero that made them. */
  tagOwned() {
    const pid = this.cur.pid;
    for (const z of this.zones) if (z.pid === undefined) z.pid = pid;
    for (const d of this.delayed) if (d.pid === undefined) d.pid = pid;
    for (const pr of this.projectiles) if (pr.owner !== 'enemy' && pr.pid === undefined) pr.pid = pid;
  }

  get parry() {
    return CONFIG.PARRY_PRESETS[this.parryPreset];
  }

  emit(type, data) {
    this.events.push(Object.assign({ type, hero: this.cur ? this.cur.pid : 0 }, data));
  }

  /** Queue a command. It is applied at the start of the next step. */
  command(cmd) {
    if (!cleanCommand(cmd)) {
      // (1.31.4) nothing broken, oversized or aimed at the language itself gets in (sim/cmdguard.js); counted, and
      // the first few said aloud, so a real button whose command is turned away shows up instead of doing nothing
      this.cmdRefused = (this.cmdRefused || 0) + 1;
      if (this.cmdRefused <= 5 && typeof console !== 'undefined') console.warn('command refused at the door:', cmd && typeof cmd.type === 'string' ? cmd.type.slice(0, 40) : typeof cmd);
      return;
    }
    if (this.trial) {
      // Weekly Echo: positions to the centimetre, so a recorded run stays small and replays exactly.
      if (typeof cmd.x === 'number') cmd = Object.assign({}, cmd, { x: Math.round(cmd.x * 100) / 100 });
      if (typeof cmd.z === 'number') cmd = Object.assign({}, cmd, { z: Math.round(cmd.z * 100) / 100 });
    }
    this.commands.push(cmd);
  }

  /**
   * A random stream of its own for one purpose (waves, augment offers), seeded from the run's seed.
   * Everyone with the same seed then meets the same waves and offers, however their fights went.
   */
  streamRng(tag, n) {
    let h = (this.seed ^ 0x9e3779b9) >>> 0;
    const s = `${tag}:${n}`;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return makeRng(h);
  }

  // =========================================================================
  // Player
  // =========================================================================
  makePlayer(save) {
    // (level 200) a save from before levels 101 to 200: converted once (sim/convert200.js): Wishborne and Beyond levels
    // become real levels, rebirth's perks go, the Starborn Legacy is paid
    if (save && typeof save === 'object' && !save.v200 && !this.trial) convertSave(save);
    const rv = rankSave(save); // (1.28) ranks and points, in fives (a save from before, turned over)
    const p = {
      id: 0,
      x: 0,
      z: 0,
      px: 0,
      pz: 0,
      facing: Math.PI / 2,
      radius: 0.6,
      level: save?.level ?? 1,
      exp: save?.expShare > 0 ? Math.floor(save.expShare * expToNext(save.level ?? 1)) : (save?.exp ?? 0) * (save && !save.pace4 ? 4 : 1) * (save && !save.pace5 ? levelPace(save.level ?? 1, LEVEL_PACE_188) : 1) * (save && !save.pace6 ? levelPace(save.level ?? 1) / levelPace(save.level ?? 1, LEVEL_PACE_188) : 1), // (0.49) levels need 4x; (level 200) a converted save brings a share of its bar the EXP: keep how far along the bar you were; (1.88) and the steadier climb's
      hp: 1,
      stats: {},
      equipped: { weapon: null, helm: null, chest: null, boots: null, ring: null },
      bag: [],
      potions: CONFIG.MAX_POTIONS, // every run starts with three draughts ((1.100) out in the world potions are drunk from the Use tab: usePotion)
      potionCd: 0,
      manaCd: 0, // (1.100) the Mana Potion's own cooldown
      mp: 0, // (1.100) mana: filled below, once the hero's most is known
      possess: null, // (0.94) always present, so a snapshot clears it on a friend's or a server player's screen
      walkPace: false,
      keepWalk: false,
      seraphWind: null,
      seraphBeam: null, // (0.98) Sunfall
      ascendT: 0, // (0.98) Ascension
      moveTarget: null,
      targetId: null,
      autoAcquire: true,
      autoAttack: true, // false: only attack what you click or attack-move onto (pause menu setting)
      attackMove: null, // { x, z, near } while walking somewhere ready to attack (Shift + right-click)
      atkWind: 0, // > 0 while a basic attack is winding up
      attackCd: 0,
      cd: { q: 0, w: 0, e: 0, r: 0, d: 0, f: 0, z: 0, x: 0, c: 0, b1: 0, b2: 0, b3: 0, en1: 0, en2: 0, fifth: 0, lib: 0 }, // (skills rework) fifth: the 5th Job's skill; (stage 7) lib: the Eternal weapon's // (1.75) en1, en2: the X and C of Enlightenment // (1.32) z, c: the class skills; (1.33) x, the third; (1.34) b1 to b3: the subclass's book
      castLock: 0,
      channel: null, // (0.51) an archer's ultimate being drawn: slowed, no attacks or casts, the shot leaves at the end
      parryT: 0, // > 0 while the parry window is open
      lockT: 0, lockAge: 0, lockN: 0, lockEnd: -99, lockImmT: 0, lockShort: false, lockNeed: 0, // Mind-Locked (0.64)
      parryAge: 0,
      parryCd: 0,
      parryHit: false,
      parryBuffer: 0,
      dash: null,
      leap: null,
      hurtT: 0,
      moving: false,
      dead: false,
      // Carried between runs
      gold: save?.gold ?? 0,
      scrap: save?.scrap ?? 0,
      keys: save?.keys ?? 0, // boss keys, each opens one Warden's Cache
      merchantCd: Math.max(0, Number(save?.merchantCd) || 0), merchantId: save?.merchantId ?? null, // (0.66) see MERCHANT.buyerCd
      tickets: save?.tickets ?? 0, // arena tickets, earned in exploration
      shop: cleanShop(null), // (1.46) the account's Wish Tokens and prizes (set by whoever holds the account: main.js, net/shards.js)
      visited: Array.isArray(save?.visited) ? save.visited.slice() : ['town'], // maps the Waygate can reach
      tomes: save?.tomes ?? 0, // skill points bought from the trainer
      quests: save?.quests ? JSON.parse(JSON.stringify(save.quests)) : {}, // id -> { s: 'active' | 'ready' | 'done', n }
      // signs read so far: this hero's, and (0.56.4) every one the account has read in any class or life
      signs: [...new Set([...(Array.isArray(save?.signs) ? save.signs : []), ...(Array.isArray(this.knownSigns) ? this.knownSigns : [])])].filter((id) => SIGNS[id]),
      bossKills: Object.assign({}, save?.bossKills), // boss type -> times beaten out in the world
      tiersOpen: save && save.tiersOpen && typeof save.tiersOpen === 'object' ? Object.assign({}, save.tiersOpen) : tiersFromKills(save?.bossKills), // (gear rework, stage 4) the tiers this hero may craft
      bossDay: save && save.bossDay && typeof save.bossDay === 'object' ? { day: save.bossDay.day | 0, got: Object.assign({}, save.bossDay.got), week: save.bossDay.week | 0, hard: Object.assign({}, save.bossDay.hard) } : null, // (stage 4) the bosses that have paid their gear today (stage 6: and on Hard this week)
      runeLeft: Math.max(0, Math.min(EVENTS.rune.secs, Number(save && save.runeLeft) || 0)), // (stage 5)
      lib: cleanLib(save && save.lib), // (stage 7)
      stash: cleanStash(null), // (stage 4) the account's storage (main.js and the server hand it in, like the shop)
      enlight: Math.max(0, Math.min(ENLIGHTEN.length, save?.enlight | 0)), // (1.75) Enlightenments earned: the hero's for good
      awaken: cleanAwaken(save?.awaken), // (1.76) Skill Awakenings: each skill's feat, counted (kept through rebirth)
      codex: cleanCodex(save?.codex), // (1.77) the Chain Codex: the hidden pairs found (kept through rebirth)
      nmRanks: cleanRanks(save?.nmRanks), // (1.78) the Nightmare ranks cleared (a Technique point each)
      tech: cleanTech(save?.tech), // (1.78) the Techniques taken, one in a tier
      spec: save?.spec && SPECS[save.spec] && SPECS[save.spec].cls === this.cls ? save.spec : null, // subclass
      talents: migrateTalents(save?.talents), // talent id -> rank
      sk: Object.assign({}, (save && save.sk) || {}), // (skills rework) the tree's actives: entry id -> level (sim/skilltree.js)
      treeV: (save && save.treeV) || 0,
      treeRefund: save && save.treeRefund === 'jobs' ? 'jobs' : !!(save && save.treeRefund), // (the page says so once: kept until it has)
      // 0.37.2: the order talents were learned in, per subclass, so a build comes back in one click
      talentBuilds: migrateBuilds(save?.talentBuilds),
      talentSeq: [], // this subclass's points, in the order spent this time
      ranks: Object.assign({ q: 1, w: 1, e: 1, r: 1 }, rv.ranks, { d: 1, f: 1 }), // (1.28: five ranks; rankSave)
      subSpent: rv.subSpent || 0, // (skills rework) subclass points in the signatures' and X and C's levels
      frenzyOn: false, // (0.71.5) the Oath toggles, always present so a friend's game always hears when they go off
      oathOn: false,
      eternals: unLifestealAll(cleanEternals(save?.eternals, this.cls)), // (1.104) Lifesteal lines made over; (0.71) the Eternal pieces not being worn (sim/eternal.js)
      eternalEssence: Math.max(0, Number(save?.eternalEssence) || 0),
      dps: Math.max(0, Number(save?.dps) || 0), // (1.9.29) damage a second while fighting, measured; (1.9.31) on anything but a boss
      bossDps: Math.max(0, Number(save?.bossDps) || 0), // (1.9.31) and on bosses (Eternal passives make it far more)
      wishglass: Math.max(0, Math.floor(Number(save?.wishglass) || 0)), // (1.17) Potentials' rolls
      cubes: cleanCubes(save?.cubes), // (14 Dec) the other cubes: Dull, Starlit and Aeon Prisms
      bonds: cleanBonds(save?.bonds), // (1.18) each companion's bond and name; (1.20) the Wishkin's, one
      kin: cleanKin(save?.kin), // (1.82) its level, stance, choices and gear (sim/kin.js)
      // (1.20) met the Wishkin (Pip's Special Quest); a hero who had a companion out, or a bond, before it came meets it already
      rankTrail: save?.rankTrail === true, // (1.21) your rank's trail, worn (it shows only at a rank that has one)
      wishkin: save?.wishkin === true || (!!save && !save.kin20 && (!!save.pet || !!(save.bonds && Object.keys(save.bonds).length))),
      opening: save?.opening === true, // (1.73) the opening has given this hero its gifts (sim/opening.js)
      bondGift: Number.isInteger(save?.bondGift) ? save.bondGift : 0, // (1.18) the day of its last find
      starseal: Math.max(0, Math.floor(Number(save?.starseal) || 0)), // (1.17) a line kept through a roll
      nmWager: Math.max(0, Math.min(30, Math.round(Number(save?.nmWager) || 0))), // (1.17) ranks above your measure on Nightmare
      nmBest: cleanNmBest(save?.nmBest), // (1.9.35) the most Essence this hero has earned from one Nightmare boss
      regalia: !!save?.regalia, // (1.9.36) wearing the Royal Mantle (a kingdom's keeper)
      eternalPity: Math.max(0, Math.min(200, Math.floor(Number(save?.eternalPity) || 0))), // (0.71.1) kills since the last Eternal
      eternalFirsts: Array.isArray(save?.eternalFirsts) ? save.eternalFirsts.filter((t) => typeof t === 'string').slice(0, 16) : [], // (0.73) the Granted this hero has beaten once
      eternalAuto: AUTO_FEED.includes(save?.eternalAuto) ? save.eternalAuto : null, // (0.75) off unless the player turns it on
      eformOff: save?.eformOff === true, // (0.76)
      plain: save?.plain === true, // (1.10) look plain: no glow, outfit, companion, title, mantle, Eternal form or Champion's look
      champOff: save?.champOff === true, // (1.10) the Nightmare Champion's look turned off
      keep: null, // (0.80) the account's Wishkeep, set like gold from outside (main.js, the server): never in this hero's save
      autoScrapAt: save && save.srcV >= 1 && Number.isInteger(save.autoScrapAt) && save.autoScrapAt >= 0 && save.autoScrapAt < IMMORTAL ? save.autoScrapAt : null, // (0.75.3) (gear rework, stage 4: switched off once; Ko Ko: "nothing scraps itself away". Still there to turn on.)
      masteryAuto: { d: !(save?.masteryAuto && save.masteryAuto.d === false), f: !(save?.masteryAuto && save.masteryAuto.f === false) }, // (1.54) a mastery switched off stays off (it was forgotten with every map)
      autoScrapKeep: keepList(save?.autoScrapKeep), // (1.3.2) the rarities ticked under Never scrap: auto-scrap never takes them
      lacunaEcho: save?.lacunaEcho && typeof save.lacunaEcho === 'object' ? { level: Number(save.lacunaEcho.level) || 0, memory: Number(save.lacunaEcho.memory) || 0 } : null, // (1.5) what he has become on the other side
      autoScrapCustom: !!save?.autoScrapCustom, // (1.3.2) "everything not ticked under Never scrap" (shown as Custom)
      eternalVet: save?.eternalVet === true, // (0.74) the once-only thanks for those who beat the Granted at their hardest
      borrowed: { d: (save?.borrowed && typeof save.borrowed.d === 'string' && save.borrowed.d) || null, f: (save?.borrowed && typeof save.borrowed.f === 'string' && save.borrowed.f) || null }, // (0.70) borrowed skills on D and F
      charKey: save && keyOk(save.key) && clsOfKey(save.key) === this.cls ? save.key : null, // (15 Dec) characters (sim/chars.js)
      path: save && SPECS[save.path] && SPECS[save.path].cls === this.cls ? save.path : null,
      charName: save && typeof save.name === 'string' && NAME_RX.test(save.name) ? save.name : null,
      // (15 Dec) Ko Ko: "old players will have the default name as their class. Can you make a very limited name change
      // token that can be used at an admin NPC". A hero with no name of its own (called by its class) has one Name
      // Change Token; using it (the Registrar, in Haven) gives the hero its name, and the token is gone for good
      renameTok: save && typeof save.name === 'string' && NAME_RX.test(save.name) ? 0 : save && save.renameTok === 0 ? 0 : 1,
      sig: save && !save.sigV && save.level ? Object.assign(sigilHeadStart(save.level), cleanSigils(save.sig)) : cleanSigils(save?.sig), // (14 Dec) Sigils (sim/sigils.js); a hero from before them: its head start, once
      sigV: 1,
      sigDay: save?.sigDay && typeof save.sigDay === 'object' && Number.isFinite(save.sigDay.day) ? { day: save.sigDay.day, kills: Object.assign({}, save.sigDay.kills), done: Object.assign({}, save.sigDay.done) } : null, // ...and today's missions
      links: cleanLinks(save?.links), // (14 Dec) Link Skills: the best level reached as each subclass (what this hero's link gives the others)
      linkOn: cleanSlotted(save?.linkOn), // ...and the links slotted on this hero (null: every one there is, until the player chooses)
      skillPoints: rv.skillPoints,
      skillShards: rv.skillShards, // (1.28) towards the next skill point (CONFIG.SKILL_SHARDS make one)
      cacheTokens: Math.max(0, Math.floor(Number(save?.cacheTokens) || 0)), // (1.28) Iron Caches on the house
      cachePity: Object.assign({}, save?.cachePity), // (1.28) openings since the last piece of each cache's floor
      struck: Math.max(0, Math.floor(Number(save?.struck) || 0)), struckDry: Math.max(0, Math.floor(Number(save?.struckDry) || 0)), // (1.32) Wishstruck finds, and kills since the last
      tester: !!save?.tester, // (1.86) played in the first playtest: its title
      bagLegacy: Math.max(0, Math.floor(Number(save?.bagLegacy) || 0)), // (level 200) Deep Pockets' slots, kept
      v200: true,
      beyondShards: rv.beyondShards, // ...and the next Beyond point
      beyond: 0, // (level 200) worked out from the level (recalcStats): the levels past 100. Was: (1.8) levels past 100, earned in Lacuna
      stickers: Array.isArray(save?.stickers) ? save.stickers.filter((s) => STICKER_BY_ID[s]).slice(0, 200) : [], // (1.9) earned on Nightmare
      fish: cleanFish(save?.fish), // (1.66) the fishing journal
      nightmare: false, // (1.9.25) Nightmare is World Tier VI now; this says whether it's the one chosen (set below and by setTier)
      nightmareKills: save?.nightmareKills && typeof save.nightmareKills === 'object' ? Object.fromEntries(Object.entries(save.nightmareKills).filter(([k, v]) => STICKER_OF_BOSS[k] && Number.isFinite(v)).map(([k, v]) => [k, Math.max(0, Math.floor(v))])) : {},
      hunts: cleanHunts(save?.hunts), // (1.9.3) this week's Nightmare hunts done
      festival: cleanFestival(save?.festival), // (1.9.4) the Frostlight Festival: today's jobs, what was bought
      title: typeof save?.title === 'string' && TITLE_BY_ID[save.title] ? save.title : null, // (1.9.3) the title worn
      pet: typeof save?.pet === 'string' && COMPANION_BY_ID[save.pet] ? save.pet : save?.pet === null ? null : 'wisp', // (1.9.8) the companion out (a Wisp to start)
      appearance: appearanceOf(save?.appearance),
      outfit: save?.outfit === 'u' ? 'u' : null, // (1.20.1) u: a subclass's earned look; (1.21.3) the Sworn outfits are gone
      tut: Array.isArray(save?.tut) ? save.tut.filter((t) => typeof t === 'string' && /^[a-z0-9]{1,24}$/.test(t)).slice(-64) : [], // (2.4) guided tutorials seen
      angler: save?.angler === true || !!(save?.fish && save.fish.casts > 0), // (2.4) fishing, taught (a hero who already fished keeps it)
      looksSeen: Array.isArray(save?.looksSeen) ? save.looksSeen.filter((s) => typeof s === 'string').slice(0, 20) : null, // (1.21.3) earned looks already announced
      emotesUsed: Math.max(0, Math.floor(Number(save?.emotesUsed) || 0)), // (1.9.3) for Chatterbox
      breach: cleanBreach(save?.breach), // (1.9.1) Unbound Breaches: best level sealed, the level picked, the daily double
      emote: null, // (1.9) { id, at, until } what the hero is doing to say something
      sticker: null, // (1.9) { id, until } over their head
      beyondPts: rv.beyondPts, // (1.8) for skill ranks past the top (1.28: 5)
      ...cleanLoom(save), // (1.10) the Loom: Dimension Step's level, Skeins, Threads and what is woven where
      // After The Unmade (0.26): world tiers, Echo Rifts, Wishborne levels
      tierMax: nmLive(save) ? NIGHTMARE_TIER : Math.max(1, Math.min(CONFIG.NIGHTMARE_ON ? TOP_TIER : MAX_TIER, save?.tierMax ?? 1)),
      nmKept: !CONFIG.NIGHTMARE_ON && nmOpen(save) ? 1 : undefined, // (2.5.0) written back as tierMax 6
      // (1.9.25) VI: The Unmade on V, or Nightmare wins already
      unmadeOnV: !!save?.unmadeOnV, // (1.16.10) The Unmade beaten on V: Nightmare opens when The Quiet falls too
      worldTier: nmLive(save) && save.worldTier === NIGHTMARE_TIER ? NIGHTMARE_TIER : 1, // (1.89) 1, or Nightmare where it is open: the only thing still chosen (a save's World Tier II to V is let go)
      riftMax: Math.max(1, save?.riftMax ?? 1),
      riftBest: save?.riftBest || null, // { tier, secs }
      hyper: cleanHyper(save?.hyper, save?.level || 1), // (level 200) Hyper Stats: { stat: level }
      ap: cleanAp(save?.ap, save?.level || 1, save?.cls || this.cls, save?.spec || null), // (level 200) STR DEX INT LUK and AP not yet placed (sim/apstats.js)
      apAuto: save?.apV === 2 && save?.apAuto === true, // (14 Dec, 20:06) Auto Assign is a button now (MapleStory's): levels leave their AP to place; the flag stays for bots
      hyperResets: Math.max(0, Math.floor(Number(save?.hyperResets) || 0)),
      hall: cleanHall(save?.hall), // (level 200) the Boss Hall: today's and this week's clears, and what has fallen on which difficulty
      hallRun: null, // (level 200) the boss this hero went in for: { id, diff }
      testHero: !!save?.testHero, // (1.105)
      // (1.24) Job Advancement: the subclasses this hero has advanced in, and the Wishborne EXP banked at the cap
      books: Object.fromEntries(Object.entries(save?.books || {}).filter(([k, v]) => v && typeof k === 'string' && k.length < 60).map(([k]) => [k, 1])), // (2.5.2) Mastery Books read
      job: Object.assign(Object.fromEntries(Object.entries(save?.job || {}).filter(([k, v]) => v && JOBS[k]).map(([k]) => [k, 1])), save && save.spec && JOBS[save.spec] && (save.level || 0) >= JOB_LEVEL ? { [save.spec]: 1 } : {}), // (2.5.0) at 200 it comes with the 5th Job
      burning: save && typeof save.burning === 'string' ? save.burning.slice(0, 40) : undefined, // (2.6.0) made in a Burning window: three levels a level, to CONFIG.BURNING.until
      rebirth: migrateRebirth(save?.rebirth), // Rebirth (0.43): Starmarks, perks, past lives
      endings: Object.assign({}, save?.endings), // (0.45) { self: times you unwished yourself, place: times you took her place }
      tomasMet: !!save?.tomasMet, // Pip's father came home and you saw him
      delveBest: save?.delveBest ?? 0, // the highest tier of delve cleared (0.46)
      choices: Object.assign({}, save?.choices), // side stories (0.47): { scarf: 'rest' | 'walk' }, never undone
      acctRebirths: save?.acctRebirths ?? 0, // rebirths on every hero of the account (main.js keeps it current)
      lives: save?.acctLives || null, // (0.63) the account's other classes: { cls: { prim, ember } } (main.js / the server keep it current)
      streak: save?.streak ?? 0, // tier bosses beaten in a row without being knocked out (0.28)
      dust: save?.dust ?? 0, // Wishdust: enchanting (0.29)
      glows: Array.isArray(save?.glows) ? save.glows.slice() : [], // weapon glows earned (0.31)
      glow: save?.glow ?? null, // ...and the one shown
      thieves: save?.thieves ?? 0, // Wishthieves caught
      misc: Object.assign({}, save?.misc), // stackable things in the pouch (0.32): { glass: 2, ... }
      // (1.91) the First Job (classskills.js JOB1): taken at the class's instructor. A hero from before it existed keeps
      // the skills they had (the ultimate came at level 6), so they have taken it already.
      job1: save && 'job1' in save ? !!save.job1 : !!save && (save.level || 1) >= 6,
      // (1.98) the Second and Third Job trials passed. A hero from before them who is past the level, or has what the
      // trial gives, is not asked for it.
      job2: save && 'job2' in save ? !!save.job2 : !!save && (!!save.spec || (save.level || 1) >= CONFIG.SPEC_LEVEL),
      job3: save && 'job3' in save ? !!save.job3 : !!save && ((save.enlight | 0) > 0 || (save.level || 1) >= ENLIGHTEN[0].level),
      imprints: Array.isArray(save?.imprints) ? save.imprints.filter((x) => x && Array.isArray(x.lines) && x.lines.length && SLOTS.includes(x.slot)).map((x) => unLifestealImprint(JSON.parse(JSON.stringify(x)))) : [], // (1.104) a Lifesteal line made over // (1.90) what broken pieces left, waiting at the Anvil
      temperN: Math.max(0, Math.floor(Number(save?.temperN) || 0)), // (1.90) tempering tries so far (each has its own roll)
      // (1.93) level milestones had (sim/milestones.js), and region logs paid for (sim/regionlog.js). A save from
      // before has neither list: see below, where what its level is already past is made good
      milestones: Array.isArray(save?.milestones) ? save.milestones.filter((n) => MILESTONE_AT[n]) : null,
      regionsDone: Array.isArray(save?.regionsDone) ? save.regionsDone.filter((r) => r === 'votum' || REGION_PRIZE[r]) : [],
      // (1.94) the Use tab (sim/consumables.js): what is carried, the slots Use Tokens and Bag Tokens have added, which
      // kind the belt asks for, how many of the belt's draughts are Greater ones, and whether a token has been had
      // (1.99) slots opened with Bag Expansion Tokens, in each tab: whole rows of BAG.per. A save from before 1.99
      // (no `bag199`) starts both again at nothing: 48 is as many as anyone had, and its tokens come back (below).
      usePlus: save?.bag199 ? Math.max(0, Math.min(BAG_PLUS_MAX, Math.floor((Number(save.usePlus) || 0) / BAG.per) * BAG.per)) : 0,
      bagPlus: save?.bag199 ? Math.max(0, Math.min(BAG_PLUS_MAX, Math.floor((Number(save.bagPlus) || 0) / BAG.per) * BAG.per)) : 0,
      bag199: true,
      // (1.100) the kind each potion key drinks, if the hero has chosen one (else the largest size carried: slotKind)
      slot1: HP_IDS.includes(save?.slot1) ? save.slot1 : null,
      slot2: MP_IDS.includes(save?.slot2) ? save.slot2 : null,
      mana100: true,
      // (1.95) field bosses (sim/fieldboss.js): how many times each has been beaten, and how many more enemies
      // before each comes back for this hero
      fieldKills: cleanCounts(save?.fieldKills, FIELD_BOSSES), fieldWait: cleanCounts(save?.fieldWait, FIELD_BOSSES),
      bounties: Array.isArray(save?.bounties) ? save.bounties.map((b) => Object.assign({}, b)) : [], // jobs from the board (0.33)
      bank: { b: Object.assign({}, save?.bank?.b), q: Object.assign({}, save?.bank?.q) }, // (0.53) progress no job was waiting for
      depth: 0, // (1.9.25) Depths are no longer world tiers: only their domains (a save's choice is let go)
      keepsake: save?.keepsake ? migrateItem(save.keepsake, this.cls) : null, // (0.53) the keepsake slot: Edric's Colours, kept through rebirth, at your level
      bountyN: save?.bountyN ?? 0,
      unwishedT: 0, // The Unwished Crown: > 0 after avoiding a Doom
      sporeT: 0, // Sporeheart: time to the next heal
      nightcutT: 0, // Nightcut set: > 0 after a Clean Kill
      chillT: 0, // Frostbound elites: slower while > 0
      swingCount: 0,
      empowerT: 0, // > 0 while the next ability is empowered (after Nightstep)
      empowerMult: 1,
      veilT: 0, // > 0 while Veiled (Shadowdancer's Veilstep)
      spin: null, // a Berserker's moving Whirlwind
      reck: 0, // Reckoning stacks (Bulwark)
      reckAcc: 0,
      ward: 0, // Arcane Ward (Mage): a barrier that soaks damage first
      wardT: 0, // > 0: hurt recently, the ward waits
      slipT: 0,
      rushT: 0, // > 0 while Evasive Roll's attack speed bonus lasts
      rushAs: 0,
      barrage: null, // Barrage arrows still to come
      undyingUsed: false,
    };
    if (save) {
      for (const slot of SLOTS) p.equipped[slot] = migrateItem(save.equipped?.[slot] || null, this.cls); // (gear rework) old pieces made into the new model
      // (1.105.2) a weapon taken off is saved as an empty slot and stays empty; a save that never said (no gear in it, or
      // from before) has the training weapon, as a new hero does
      if (!(save.equipped && typeof save.equipped === 'object' && 'weapon' in save.equipped)) p.equipped.weapon = starterWeapon(this.cls);
      p.bag = (save.bag || []).slice(0, this.bagSize(p)).map((it) => migrateItem(it, this.cls)); // (0.30: rarity names moved); (1.99) every slot the hero has (it was the first 24, whatever a Bag Token had added)
      for (const slot of SLOTS) {
        // (0.75) Eternal pieces from before 0.75 made over with every stat, at ten times a made Immortal
        remakeEternal(p.equipped[slot], this.cls);
        remakeEternal(p.eternals[slot], this.cls);
      }
      // (0.74) Thanks, once, to a hero who had beaten Granted before now (at twice today's health, or before
      // they had a hundred bars and anything worth having): each one's first-kill Essence if it was missed
      // (kills before 0.73), and a veteran's share more.
      if (!p.eternalVet) {
        p.eternalVet = true;
        let got = 0, beat = 0;
        for (const t of ETERNAL.GRANTED) {
          if (!(p.bossKills[t] > 0) && !p.eternalFirsts.includes(t)) continue;
          beat++;
          if (!p.eternalFirsts.includes(t)) {
            p.eternalFirsts.push(t);
            got += ETERNAL.firstKill;
          }
          got += ETERNAL.veteran;
        }
        if (got) {
          p.eternalEssence += got;
          p.vetGift = { essence: got, beat }; // told once the hero is in the world
        }
      }
      // (1.28) a hero of level 100 who used Bram's anvil before it waited for The Anvil: it stays open to them
      if (p.level >= 100 && !p.quests.anvil && Object.values(p.equipped || {}).some((it) => it && it.plus > 0)) p.quests.anvil = { s: 'done', n: 1 };
      // (1.24.2) a hero already past Wishborne 1000 who has not advanced: brought to 1000, every level over it put in the
      // bank as the EXP it took (paid out when they advance, as far as the next cap), and the Wish points those levels
      // gave taken back (unspent ones first; then evenly off the bonuses, so the build keeps its shape)
      // (0.71) an Eternal is never in the gear box, and one a slot: a worn one is not also stowed
      p.bag = p.bag.filter((it) => it && !it.eternal);
      for (const slot of SLOTS) if (p.equipped[slot] && p.equipped[slot].eternal) { if (p.equipped[slot].slot !== slot) p.equipped[slot] = null; else p.eternals[slot] = null; }
    } else {
      p.equipped.weapon = starterWeapon(this.cls);
    }
    this.player = p;
    {
      // (1.10.2) what Act II's story has already opened, for a hero saved before a change to it (the first socket
      // moved to the Seneschal: a hero who beat him on 1.10.0 had none, and could not weave for The Loom)
      const L = p.loom;
      const done = (id) => p.quests && p.quests[id] && p.quests[id].s === 'done';
      for (const [q, cap] of STEP.capBy) if (done(q) && cap > L.cap) { L.cap = cap; L.open = true; }
      for (const [q, n] of LOOM_SOCKETS) if (done(q) && n > L.sockets) { L.sockets = n; L.open = true; }
      // (1.12.4) a Pattern quest taken while that Pattern was already on (it waited for a weave that never came)
      const most = Math.max(0, ...Object.values(patternsOn(p)));
      for (const id in p.quests || {}) {
        const st = p.quests[id], g = QUESTS[id] && QUESTS[id].goal;
        if (st && st.s === 'active' && g && g.pattern && most >= (g.pattern === true ? 2 : g.pattern)) { st.n = 1; st.s = 'ready'; }
      }
    }
    restoreRecalled(p); // (0.62) pieces recalled before 0.62 get their prime back
    // (2.3.1) the Echo Ring is gone: a hero on one of its quests has it done as it stands, to hand in
    for (const id in p.quests || {}) { const q = QUESTS[id], st = p.quests[id]; if (q && q.retired && q.goal.wave && st && st.s === 'active') { st.n = 1; st.s = 'ready'; } }
    {
      // (1.81) a hero reborn before the rebirth rules changed: what its first two lives are owed now, and its glows
      const got = rebirthTopUp(p.rebirth, DEEP.emberFloor);
      for (const g of rebirthGlows(p.rebirth.n)) if (!p.glows.includes(g)) p.glows.push(g);
      if (got.marks || got.ember) p.rebirthOwed = got; // (said on its first step: the rebirthOwed event)
    }
    if (p.level < SLOT_LEVELS.w && (p.ranks.w || 1) > 1) {
      // (1.84) the bar opens row by row now. Points a hero below A's level put into it come back to spend.
      p.skillPoints += Math.min(CONFIG.MAX_RANK, p.ranks.w) - 1;
      p.ranks.w = 1;
    }
    if (p.level >= CONFIG.ENDGAME_LEVEL && p.tierMax < MAX_TIER && this.roadOpen(p)) p.tierMax = MAX_TIER; // (0.66) see cinderTiers; (0.70.4) any class's Cinder
    if (!p.keepsake && p.quests && p.quests.edric && p.quests.edric.s === 'done') {
      // (0.53) Edric's Colours already earned before the keepsake slot existed: it is yours now too
      p.keepsake = rollUniqueRaw(this.streamRng('keepsake', 1), p.level, 'bluetrim', this.cls);
      p.keepsake.keepsake = true;
    }
    // (1.94) what is carried in the Use tab; a new hero, and a hero from before there was one, starts with a few potions
    p.use = Array.isArray(save?.use) ? cleanUse(migrateUse(save.use, p.level), useSlots(p)) : Object.entries(USE_START).map(([id, n]) => ({ id, n })); // (1.100) what was carried, as the new kinds
    if (save && !save.mana100 && Array.isArray(save.use)) {
      // (1.100) a hero from before mana: the belt of three it always had, and Mana Potions to begin with, in the size for
      // its level; told once (lookForwardStep)
      useAdd(p, sizeFor('hp', p.level), USE_WELCOME.hp);
      useAdd(p, sizeFor('mp', p.level), USE_WELCOME.mp);
      p.manaNew = true;
    }
    if (save && !save.bag199) {
      // (1.99) a hero from before: each Bag Token and Use Token it had spent comes back as a Bag Expansion Token, and so
      // does one for each job milestone already had (a hero with no list yet is paid those with its back pay)
      const back = Math.floor((Number(save.bagPlus) || 0) / OLD_TOKEN.bag) + Math.floor((Number(save.usePlus) || 0) / OLD_TOKEN.use)
        + (Array.isArray(p.milestones) ? p.milestones.reduce((n, l) => n + ((MILESTONE_AT[l] && MILESTONE_AT[l].token) || 0), 0) : 0);
      if (back > 0) { useAdd(p, 'token', back); p.tokenBack = back; } // (said once, by the page, on the first step)
    }
    this.recalcStats();
    p.hp = p.stats.maxHp;
    p.mp = p.stats.maxMp; // (1.100)
    return p;
  }

  /** Rebuild the modifier set from this run's augments and equipped Immortal effects. */
  recalcMods() {
    this.treeStart(); // (skills rework) a hero whose class came onto the skill tree: its points given back, once
    if (this.player && this.player.treeAutoV2) { delete this.player.treeAutoV2; this.treeAuto(); this.recalcStats(); } // (14 Dec) points given back by job: spent again at once, each job its own
    const m = defaultMods();
    if (this.player.possess) {
      // (0.92) in the Seraph: its own kit and strike, and nothing of the hero's (talents, sets, augments)
      this.kit = statueKit(this.player.keep && this.player.keep.statue); // (0.94) as chosen
      this.basic = STATUE_BASIC;
      this.spine = this.kit;
      this.mods = m;
      return;
    }
    this.basic = CLASSES[this.cls].basic;
    // Talents first, so an augment that sets the same thing higher wins for the run.
    const spec = SPECS[this.player.spec];
    if (spec && spec.perk) spec.perk.apply(m); // the subclass trait, from the moment it is chosen
    if (spec && spec.cls === this.cls) rotationMods(this.player.spec, m, this.player.level); // (skills rework) a rebuilt kit's own numbers (and its share at this level)
    // (1.35) and the passives of its book, each from its level
    // (skills rework) each as far as it has been levelled (the subclass points spent on it), from 0: nothing passive is free
    const tree = this.tree();
    if (spec && spec.cls === this.cls && BOOK[this.player.spec]) for (const k of PASSIVE_SLOTS) { const d = BOOK[this.player.spec][k], tmax = tree ? (tree.find((t) => t.id === k) || { max: PASSIVE_MAX }).max : PASSIVE_MAX, lv = Math.min(tmax, this.player.talents[k] || 0); if (d && lv > 0 && (tree || this.player.level >= d.unlock)) d.apply(m, lv / tmax); }
    m.treeComp = tree ? treeComp(this.player.level, !!(spec && spec.cls === this.cls)) : 1; // (skills rework) the tree keeps the balance where it was (sim/skilltree.js TREE_COMP)
    // (skills rework) the tree's own passives (masteries and the like), each by its level
    if (tree) for (const t of tree) if (t.kind === 'passive' && t.apply && (this.player.talents[t.id] || 0) > 0) t.apply(m, Math.min(t.max, this.player.talents[t.id]) / t.max);
    // A subclass can swap out an ability (the Shadowdancer's Starglass Kunai).
    const base = CLASSES[this.cls].abilities;
    this.kit = Object.assign({}, base, spec && spec.cls === this.cls && SPEC_CLASS_SKILLS[this.player.spec] ? SPEC_CLASS_SKILLS[this.player.spec] : {} /* (1.51) class skills in the subclass's element */, spec && spec.kit && spec.cls === this.cls ? spec.kit : {}, spec && spec.cls === this.cls && BOOK[this.player.spec] ? BOOK[this.player.spec] : {}); // (1.34) and its book (sim/skillbook.js)
    // (1.75) and its X and C (sim/enlight.js): C's tooltip says what it does after X
    if (spec && spec.cls === this.cls && ENL_SKILLS[this.player.spec]) for (const [k, d] of Object.entries(ENL_SKILLS[this.player.spec])) this.kit[k] = d.withX ? Object.assign({}, d, { desc: `${d.desc} ${d.withX}` }) : d;
    if (spec && spec.cls === this.cls && FIFTH[this.player.spec]) this.kit.fifth = fifthDef(this.player.spec); // (skills rework) the 5th Job's skill, on 3 (sim/fifth.js)
    { const wpn = this.player.equipped && this.player.equipped.weapon; if (!this.trial && this.player.lib && this.player.lib.step >= 3 && wpn && wpn.eternal) this.kit.lib = libDef(this.cls, spec && spec.cls === this.cls ? this.player.spec : null); } // (gear rework, stage 7) a woken Eternal weapon, on 4
    if (spec && spec.cls === this.cls) this.kit = applyRotation(this.kit, this.player.spec); // (skills rework) the 2-minute rotation's cooldowns and damage
    if (tree) this.applyTree(tree); // (skills rework) each key's skill as the tree has it learnt (sim/skilltree.js)
    // (1.24) advanced: each key skill's tooltip says what the advancement made of it
    const J0 = this.trial ? null : jobOf(this.player);
    if (J0) for (const pk of JOBS[J0].perks) {
      const sl = pk.key && pk.key.length === 1 ? pk.key.toLowerCase() : null;
      if (sl && this.kit[sl]) this.kit[sl] = Object.assign({}, this.kit[sl], { desc: `${this.kit[sl].desc} ${JOBS[J0].name}, ${pk.name}: ${pk.text}`, jobPerk: pk.name });
    }
    // (0.70) Borrowed skills on D and F, from classes whose Quiet has fallen (sim/borrowed.js)
    const may = this.borrowable();
    for (const slot of BORROW_SLOTS) {
      const want = this.player.borrowed && this.player.borrowed[slot];
      const def = want && may.includes(want) ? borrowedKit(this.cls, want, slot) : null;
      if (!def) continue;
      this.kit[slot] = def;
      const offNow = this.player.masteryAuto && this.player.masteryAuto[slot] === false; // (1.54) switched off by its key
      if (def.passive && offNow) { this.kit[slot] = Object.assign({}, def, { off: true }); continue; }
      if (def.apply) def.apply(m);
      // (1.3.2) the Long Kunai: your W thrown as a kunai, for its damage and the Long Kunai's together, piercing;
      // (1.4.1) a Shadowdancer's only (it sits in the slot as a passive); anyone else throws it from D or F
      const ks = def.replacesW ? ['w', 'q'].find((k) => this.kit[k] && this.kit[k].type === 'kunai') : null; // (1.14) the Shadowdancer's kunai is Q now
      if (def.replacesW && ks && this.player.spec === def.replacesW.spec) {
        this.kit[slot] = Object.assign({}, def, { passive: true, type: undefined, desc: def.replacesW.desc });
        const W = this.kit[ks], L = def.replacesW;
        this.kit[ks] = Object.assign({}, W, {
          name: 'Long Kunai', type: 'kunai', icon: 'kunai', range: L.range, speed: L.speed, width: Math.max(L.width, W.type === 'kunai' ? W.width || 1 : 0),
          seek: L.seek, mark: L.mark, pierce: L.pierce, longKunai: true,
          dmg: L.scale ? (st, lvl) => W.dmg(st, lvl) * L.scale : (st, lvl) => W.dmg(st, lvl) + L.dmg(st, lvl), // (1.16.11) a share of the kunai's own
          desc: `A starglass kunai thrown a long way (${L.range} m), for ${L.scale ? `${Math.round(L.scale * 100)}% of ${W.name}'s damage` : `${W.name}'s damage and the Long Kunai's together`}${W.type === 'kunai' ? ' (one from you and from each afterimage, as before)' : ''}. It flies on through up to ${L.pierce} enemies, and what it hits is Marked: ${L.mark * 100}% more damage from everyone for 5 seconds. (Long Kunai, borrowed from the Sharpshooter, in place of ${W.name}.)`,
        });
      }
    }
    this.slotLevels(); // (1.84) the bar opens row by row, whatever stands in each slot
    // (1.14) a form lays its own Q W E R over the subclass's (D and F stay); the subclass's kit is kept as the spine,
    // for everything that reads what the hero really is (Hurricane, Crimson Oath, Hold the Line)
    this.spine = this.kit;
    const form = this.player.form && FORMS[this.player.form.id];
    if (form) {
      const under = this.kit;
      this.kit = Object.assign({}, this.kit, form.kit);
      // (1.14.2) a mastery that took a slot's place carries into the form: a Long Kunai in Q makes Kunai Storm a fan of
      // Long Kunai (far, piercing, Marking), not a plain one
      for (const k of ['q', 'w', 'e']) {
        const was = under[k], now = this.kit[k];
        if (!was || !now || now === was || !form.kit[k]) continue;
        if (was.longKunai && now.kunai) {
          this.kit[k] = Object.assign({}, now, { name: 'Long ' + now.name, longKunai: true, range: Math.max(now.range || 0, was.range || 0), speed: Math.max(now.speed || 0, was.speed || 0), pierce: Math.max(now.pierce || 1, was.pierce || 1), mark: was.mark, seek: Math.max(now.seek || 0, was.seek || 0),
            desc: now.desc + ` Your Long Kunai flies with them: each one goes ${Math.max(now.range || 0, was.range || 0)} m, through up to ${was.pierce} enemies, and Marks what it hits (${Math.round((was.mark || 0) * 100)}% more damage from everyone for 5 seconds).` });
        }
      }
      if (form.basic) this.basic = Object.assign({}, this.basic, form.basic);
      if (form.ms) m.msPct += form.ms;
      this.slotLevels(); // (1.84) a form's skills open as the slots they stand in
    }
    if (spec) for (const t of spec.talents) if (this.player.talents[t.id] > 0) t.apply(m, this.player.talents[t.id]);
    // Sets (0.29): two pieces worn give the first bonus, four the second too. (gear rework) No more: Ko Ko, 14 December 2026,
    // "only giving stats rather than unique bonuses"; a tier's set effects are stats, in sumGearStats (sim/gear.js).
    const sets = {};
    for (const id in sets) {
      const set = SETS[id];
      if (!set || (set.cls !== this.cls && !set.any)) continue; // (1.9.5) Tearwoven is any class's
      if (sets[id] >= 2) set.two.apply(m);
      if (sets[id] >= 4) set.four.apply(m);
    }
    for (const id of this.augments) if (AUGMENTS[id]) AUGMENTS[id].apply(m);
    m.pot = {}; // (0.65) how strong each worn Immortal's passive is, by its stars (items.js starPotency)
    for (const slot of [...SLOTS, 'keepsake']) {
      const it = slot === 'keepsake' ? this.player.keepsake : this.player.equipped[slot];
      if (!it || !it.effect || it.rv === 5) continue; // (gear rework) a piece of the new model never carries an effect
      // From level 15 an Immortal's effect is its subclass version (0.32); a Remnant's own is the same for all.
      const spc = this.player.spec && SPEC_IMMORTALS[this.player.spec];
      const own = EFFECTS[it.effect] && !EFFECTS[it.effect].unique && spc ? spc[EFFECTS[it.effect].slot] : null;
      const k = starPotency(it);
      if (own) applyPotent(m, own.apply, k, MOD_BASE);
      else if (it.effect in m) {
        m[it.effect] = true;
        m.pot[it.effect] = Math.max(m.pot[it.effect] || 1, k);
      }
    }
    m.eternal = this.trial ? null : eternalMods(this.player.equipped); // (0.71) Eternal passives, never in the Weekly Echo
    if (m.eternal && !Object.keys(m.eternal).length) m.eternal = null;
    // Wishborne points (past level 100), never in the Weekly Echo (its build is fixed).
    if (!this.trial && this.player.hyper) for (const k of HYPER_IDS) if (this.player.hyper[k] > 0) HYPER[k].apply(m, HYPER[k].per(this.player.hyper[k])); // (level 200) Hyper Stats (not in a Weekly Echo: the week fixes the hero)
    // Rebirth perks (0.43): Starborn, never in the Weekly Echo either
    const star = this.trial ? 0 : perkRank(this.player.rebirth, 'starborn');
    if (star > 0) { m.adPct += 0.02 * star; m.hpPct += 0.02 * star; }
    { const wa = this.wyrmAd ? this.wyrmAd(this.player) : 0; if (wa > 0) m.adPct += wa; } // (1.61) her wyrm: a weapon's worth, by its rarity and level
    // (1.9.15) Fellowship: the account's other heroes, by their levels
    const fel = this.trial ? 0 : fellowshipBonus(this.player.fellows, this.cls);
    if (fel > 0) { m.adPct += fel; m.hpPct += fel; }
    // (14 Dec) Link Skills: the slotted links of the account's other heroes' subclasses (sim/links.js); never in a Weekly Echo
    if (!this.trial) { const av = this.linksAvail(); applyLinks(m, this.linkSlotted(av), av); }
    // (1.10) the Loom's threads, woven on Q W E R (never in the Weekly Echo: its build is fixed)
    m.threadFx = null;
    if (!this.trial && this.player.loom && this.player.loom.open) {
      const sums = wovenSums(this.player);
      for (const sl of SLOT4) {
        const t = sums[sl];
        if (!t || !Object.keys(t).length) continue;
        if (t.keen) m[sl + 'Dmg'] = (m[sl + 'Dmg'] ?? 1) * (1 + t.keen / 100);
        if (t.swift) m[sl + 'Cd'] = (m[sl + 'Cd'] ?? 1) * (1 - Math.min(60, t.swift) / 100);
        if (t.wide) { m[sl + 'Radius'] = (m[sl + 'Radius'] || 1) * (1 + t.wide / 100); m[sl + 'Range'] = (m[sl + 'Range'] || 1) * (1 + t.wide / 100); }
        (m.threadFx || (m.threadFx = {}))[sl] = t;
      }
      // (1.11) Patterns: the same kind on 2 skills, and on all 4 (sim/loom.js PATTERNS)
      const pat = patternsOn(this.player);
      m.patterns = pat;
      if (pat.keen) m.adPct += 0.05;
      if (pat.swift) for (const sl of SLOT4) m[sl + 'Cd'] = (m[sl + 'Cd'] ?? 1) * 0.95;
      if (pat.wide) for (const sl of SLOT4) { m[sl + 'Radius'] = (m[sl + 'Radius'] || 1) * 1.08; m[sl + 'Range'] = (m[sl + 'Range'] || 1) * 1.08; }
      if (pat.sure) m.crit += 5;
      if (pat.sure === 4) m.critMult += 0.25;
    }
    // (1.17) Potentials on what is worn: their sums (the damage lines are used in hitEnemy)
    const PT = potentialTotals(this.player.equipped);
    m.pot = PT;
    if (PT.crit) m.critMult += PT.crit / 100;
    if (PT.critRate) m.crit += PT.critRate; // (gear rework) stats only: crit chance, and the helm's cooldown line
    if (PT.reset) m.cdResetPct = (m.cdResetPct || 0) + PT.reset;
    // (14 Dec) MapleStory's commonest lines: main stat %, Attack %, Health %
    if (PT.stat) { const k = mainStats(this.cls, this.player.spec)[0] + 'Pct'; m[k] = (m[k] || 0) + PT.stat / 100; }
    if (PT.att) m.adPct += PT.att / 100;
    if (PT.hpPct) m.hpPct += PT.hpPct / 100;
    // (1.24) Job Advancement: the subclass's own changes, and a step up in everything (sim/jobs.js)
    const J = this.trial ? null : jobOf(this.player);
    if (J) { JOBS[J].apply(m); m.job = J; m.jobDmg = JOBS[J].dmg; }
    this.techMods(m); // (1.78) Techniques: the parry's window
    this.mods = m;
  }

  /** Recompute derived stats from level + equipped gear + augments. */
  recalcStats() {
    if (this.player && this.player.lib && this.player.lib.step < 3) this.libCheck(); // (gear rework, stage 7) wearing an Eternal weapon of level 10
    const p = this.player;
    this.recalcMods();
    if (this.tree()) p.skillPoints = this.treePoints(); // (skills rework) on the tree, the one pool is what skill points read
    if (p.spec && !this.trial && LINKS[p.spec] && ((p.links || (p.links = {}))[p.spec] || 0) < p.level) p.links[p.spec] = p.level; // (14 Dec) this subclass's best, for its link
    const m = this.mods;
    if (p.keepsake) relevelItem(p.keepsake, p.level); // (0.53) the keepsake is always your level
    const M = this.mastery(); // (0.63) Mastery from every life on the account
    p.headStart = M.headStart;
    p.animus = animusOf(resonance(p.sig)); // (14 Dec) Resonance in Animus's place: Caelum's ask met, as a share (sim/sigils.js)
    for (const slot of SLOTS) if (p.equipped[slot] && (p.equipped[slot].heirloom || p.equipped[slot].recalled)) relevelItem(p.equipped[slot], p.level); // ...and an Heirloom, and (0.62) a recalled piece
    for (const it of p.bag) if (it && (it.heirloom || it.recalled)) relevelItem(it, p.level);
    for (const slot of SLOTS) {
      // (0.71) every Eternal, worn or stowed, is always your level, like an Heirloom
      if (p.equipped[slot] && p.equipped[slot].eternal) relevelItem(p.equipped[slot], p.level);
      if (p.eternals && p.eternals[slot]) relevelItem(p.eternals[slot], p.level);
    }
    const gearNow = p.keepsake ? Object.assign({}, p.equipped, { keepsake: p.keepsake }) : p.equipped;
    const g = sumGearStats(gearNow, this.cls); // (gear rework) with set effects, a ring's Attack the wearer's
    // (gear rework) flames' and set effects' Damage %, Boss Damage % and Ignore Defence: MapleStory's, with Hyper Stats'
    m.hyperDmg = (m.hyperDmg || 0) + (g.dmg || 0) / 100; m.bossDmg = (m.bossDmg || 0) + (g.boss || 0) / 100;
    if (g.ied > 0) m.ied = 1 - (1 - (m.ied || 0)) * (1 - Math.min(90, g.ied) / 100);
    if (SLOTS.some((s) => gearNow[s] && gearNow[s].eternal)) {
      // (0.75) the speeds from Eternal gear stop at ETERNAL_GEAR_CAP (never below what the rest gives alone)
      const rest = {};
      for (const k in gearNow) if (!(gearNow[k] && gearNow[k].eternal)) rest[k] = gearNow[k];
      const g0 = sumGearStats(rest, this.cls);
      for (const k in CONFIG.ETERNAL_GEAR_CAP) g[k] = Math.min(g[k], Math.max(CONFIG.ETERNAL_GEAR_CAP[k], g0[k]));
    }
    // (1.48, 1.49) the glow and the title worn each give a little (sim/shop.js LOOK_STATS). Not in a Weekly Echo, where
    // every hero is the same.
    if (!this.trial && !p.possess) { const look = lookPower(p, hasTitle); m.adPct += look.ad; m.crit += look.crit; m.critMult += look.critDmg; m.hpPct += look.hp; m.asPct += look.as; m.haste += look.haste; p.lookPower = look; }
    // (1.66) and every look the hero HAS gives a sliver (sim/shop.js ownStat). What they hold is counted afresh when a
    // glow, a sticker or a prize is gained, and otherwise every few seconds (a title can be earned by many things).
    if (!this.trial && !p.possess) {
      const key = `${(p.glows || []).length}|${(p.stickers || []).length}|${p.shop && p.shop.owned ? p.shop.owned.length : 0}`;
      if (!p.ownPower || p.ownKey !== key || this.time >= (p.ownAt || 0)) {
        p.ownKey = key; p.ownAt = this.time + 5;
        p.ownPower = collectionPower(p, TITLES.filter((T) => T.ok(p)).map((T) => T.id), (p.stickers || []).filter((id) => STICKER_BY_ID[id] && !STICKER_BY_ID[id].free));
      }
      { const tp = this.trovePowerOf ? this.trovePowerOf(p) : null; if (tp) { m.adPct += tp.ad; m.crit += tp.crit; m.critMult += tp.critDmg; m.hpPct += tp.hp; m.asPct += tp.as; m.haste += tp.haste; } } // (1.74) the subclass's collection, for good
      { const jp = journalPower(p.fish); p.fishPower = jp; m.adPct += jp.ad; m.crit += jp.crit; m.critMult += jp.critDmg; m.hpPct += jp.hp; m.asPct += jp.as; m.haste += jp.haste; } // (1.66) and every kind of fish in the journal
      const own = p.ownPower; m.adPct += own.ad; m.crit += own.crit; m.critMult += own.critDmg; m.hpPct += own.hp; m.asPct += own.as; m.haste += own.haste;
    }
    const L = p.level - 1;
    const prevMax = p.stats.maxHp || 0;
    const slip = p.slipT > 0;
    const c = CLASSES[this.cls].stats; // class multipliers on the base numbers
    p.stats = {
      maxHp: Math.round(((220 + 30 * L) * c.hp + g.hp) * (1 + m.hpPct + (g.hpPct || 0) / 100)), // (gear rework) a set's Health %
      // `ad` is the hero's power for every damage formula. Spell Power (staves) feeds it for the Mage.
      ad: Math.round(((18 + 3.2 * L) * c.ad + g.ad + (this.cls === 'mage' ? g.sp : 0)) * (1 + m.adPct)),
      armor: Math.round(((8 + 2 * L) * c.armor + g.armor) * (1 + m.armorPct)),
      as: 1.05 * c.as * (1 + 0.015 * L + g.as / 100 + m.asPct + (slip && !CASTER_CLASSES.has(this.cls) ? 0.3 * this.pot('slipstream') : 0) + (p.rushT > 0 ? p.rushAs : 0) + (p.hurricaneT > 0 ? p.hurricaneAs : 0) + (p.bloodied ? m.bloodAs : 0)) * m.asMult * (p.lustT > 0 && m.pBloodlust ? 1 + LUST.as * m.pBloodlust * (p.lustN || 0) : 1), // attacks per second; (1.57) Bloodlust: each kill, that much faster
      ms: 6.4 * c.ms * (1 + g.ms / 100 + m.msPct + (slip ? 0.4 * this.pot('slipstream') : 0) + (p.bloodied ? m.bloodMs : 0)),
      // (gear rework) Ko Ko, 14 December 2026: "I think we should remove ability haste (make it like a chance to reset
      // cooldowns on skills), but make the base cooldown like maplestory". Every point that was haste is now a tenth of
      // a percent of chance that a skill's cooldown does not start (CD_RESET), whatever gave it; cooldowns are as written.
      haste: 0,
      hasteSteady: 0,
      cdReset: Math.min(CONFIG.CD_RESET.cap, CONFIG.CD_RESET.per * (g.haste + m.haste + c.haste + (p.inLey ? LEY.haste : 0)) + (m.cdResetPct || 0)),
      crit: g.crit + m.crit + c.crit,
      regen: 1 + 0.1 * p.level,
      maxMp: Math.round(maxMana(this.cls, p.level) * (1 + (m.mpPct || 0))), // (1.100) mana: by class and level; (level 200) Hyper Stats' Mana
    };
    // (level 200) MapleStory's stats: AP and gear's stat lines; the hero's power moves with the stat value (sim/apstats.js)
    {
      const st = {};
      const own = {}, worn = {};
      const sigMain = mainStats(this.cls, p.spec)[0], sigAdd = this.trial ? 0 : sigilsStat(p.sig); // (14 Dec) Sigils: a little main stat
      for (const k of AP_STATS) {
        const pct = 1 + (m[k + 'Pct'] || 0) + (g.allPct || 0) / 100; // (gear rework) flames' All Stats %
        own[k] = ((p.ap && !this.trial ? p.ap[k] : autoStats(p.level, this.cls, p.spec)[k]) + (k === sigMain ? sigAdd : 0)) * pct; // (14 Dec) + the Sigils' main stat
        worn[k] = ((g[k] || 0) + (g.allStat || 0)) * pct; // (gear rework) set effects' All Stats
        st[k] = own[k] + worn[k];
      }
      Object.assign(p.stats, st);
      // (gear rework) your own AP against what Auto-assign makes at your level, and your gear's stats against what it
      // makes at the level a piece's stats were sized for (100 at most): a level gained past 100 never makes the stats on
      // your gear count for less (MapleStory: a level adds its AP; it takes nothing away)
      p.stats.statFactor = statFactor(own, p.level, this.cls, p.spec) + statFactor(worn, Math.min(p.level, 100), this.cls, p.spec);
      p.stats.ad = Math.max(1, Math.round(p.stats.ad * p.stats.statFactor));
    }
    // (1.48) speed and crit past a point count for less (config.js: CRIT_SOFT, MS_SOFT); `critRaw`, `msRaw`: as on paper
    p.stats.critRaw = p.stats.crit; p.stats.crit = critCurve(p.stats.crit);
    { const base = 6.4 * c.ms; p.stats.msRaw = p.stats.ms; p.stats.ms = base * (1 + msCurve(p.stats.ms / base - 1)); }
    // (1.5) the echo of the other side: what he has become in Lacuna (his level and Memories) makes every hero here
    // stronger: up to +42% health and power (lacuna/memory.js)
    const echo = echoOf(p.lacunaEcho);
    if (echo > 0 && !p.possess) { p.stats.maxHp = Math.round(p.stats.maxHp * (1 + echo)); p.stats.ad = Math.round(p.stats.ad * (1 + echo)); }
    // (1.9.36) the Kingdom's Favour: your Wishkeep's growth, and your own class's hall, make you stronger
    const fav = keepFavour(p.keep, this.cls);
    if ((fav.dmg > 0 || fav.hp > 0) && !p.possess) { p.stats.maxHp = Math.round(p.stats.maxHp * (1 + fav.hp)); p.stats.ad = Math.round(p.stats.ad * (1 + fav.dmg)); }
    p.powAd = p.stats.ad; // (1.8.6) how strong you are, before Beyond and Lacuna (lacunaFoeScale)
    p.powHp = p.stats.maxHp;
    // (1.8) Beyond: past 100, mostly damage
    // (level 200) the levels past 100, as Lacuna, its maps and its quests still count them (they were Beyond levels); the
    // stats come from the level itself now, as below 100
    p.beyond = Math.max(0, Math.min(CONFIG.BEYOND.max, p.level - CONFIG.ENDGAME_LEVEL));
    // (1.8) in Lacuna the crossing has taken most of it (lacunaMight)
    const might = this.lacunaMight();
    if (might < 1 && !p.possess) { p.stats.maxHp = Math.max(1, Math.round(p.stats.maxHp * might)); p.stats.ad = Math.max(1, Math.round(p.stats.ad * might)); }
    if (p.wished && p.wished.speed) {
      // The Asker's speed (0.40): for the rest of the fight
      p.stats.ms *= 1 + 0.2 * p.wished.speed;
      p.stats.as *= 1 + 0.2 * p.wished.speed;
    }
    if (p.possess) Object.assign(p.stats, { as: STATUE.as, ms: STATUE.ms, crit: STATUE.crit, haste: 0 }); // (0.92) the Seraph's own pace
    if (prevMax && p.stats.maxHp > prevMax && !p.possess) p.hp += p.stats.maxHp - prevMax;
    p.hp = Math.min(p.hp, p.stats.maxHp);
  }

  toSave() {
    const p = this.player;
    // (1.27.1) only an Echo Ring run's own waves count: out in the world `wave` belongs to the copy (a shared Haven made
    // by someone 72 waves in), and it was handing everyone in it that hero's checkpoint
    const maxCheckpoint = this.mode === 'arena' ? Math.max(this.maxCheckpoint, checkpointFor(this.wave.cleared + 1)) : this.maxCheckpoint;
    return {
      v: 2,
      pace4: true, // EXP saved at the 0.49 pace
      pace5: true, // (1.88) ...and at the steadier climb's (defs.js LEVEL_PACE)
      pace6: true, // (1.92) ...and at the pace timed with the story bot
      cls: this.cls,
      key: p.charKey || undefined, path: p.path || undefined, name: p.charName || undefined, renameTok: p.charName ? undefined : p.renameTok, // (15 Dec) the Name Change Token // (15 Dec) the character: its key, the path it was made for, its fixed name
      level: p.level,
      exp: p.exp,
      equipped: p.equipped,
      bag: p.bag,
      gold: p.gold,
      scrap: p.scrap,
      keys: p.keys,
      merchantCd: Math.round(p.merchantCd || 0),
      merchantId: p.merchantId ?? null,
      tickets: p.tickets,
      visited: p.visited,
      quests: p.quests,
      signs: p.signs,
      bossKills: p.bossKills,
      tiersOpen: p.tiersOpen || {}, bossDay: p.bossDay || null, // (gear rework, stage 4)
      runeLeft: p.runeLeft > 0 ? Math.round(p.runeLeft) : 0, // (stage 5) a rune's EXP buff, carried from map to map
      lib: cleanLib(p.lib), // (stage 7) the Eternal weapon's waking
      enlight: p.enlight || undefined, // (1.75) (2.5.2: what was earned, kept as it was)
      awaken: p.awaken && Object.keys(p.awaken).length ? p.awaken : undefined, // (1.76)
      codex: p.codex && Object.keys(p.codex).length ? p.codex : undefined, // (1.77)
      nmRanks: p.nmRanks && p.nmRanks.length ? p.nmRanks : undefined, // (1.78)
      tech: p.tech && Object.keys(p.tech).length ? p.tech : undefined, // (1.78)
      spec: p.spec,
      talents: p.talents,
      sk: p.sk, treeV: p.treeV, treeRefund: p.treeRefund === 'jobs' ? 'jobs' : !!p.treeRefund, // (skills rework)
      talentBuilds: p.talentBuilds,
      tomes: p.tomes,
      ranks: p.possess ? p.possess.ranks : p.ranks, // (0.92) never the Seraph's
      borrowed: p.borrowed,
      links: p.links, linkOn: p.linkOn, // (14 Dec) Link Skills
      sig: p.sig, sigDay: p.sigDay, sigV: 1, // (14 Dec) Sigils (sigV: the head start given)
      eternals: p.eternals,
      eternalEssence: p.eternalEssence,
      dps: Math.round(p.dps || 0),
      bossDps: Math.round(p.bossDps || 0),
      wishglass: p.wishglass || undefined, cubes: p.cubes, starseal: p.starseal || undefined, nmWager: p.nmWager || undefined, // (1.17)
      bonds: Object.keys(p.bonds || {}).length ? p.bonds : undefined, bondGift: p.bondGift || undefined, // (1.18)
      rankTrail: p.rankTrail || undefined, // (1.21)
      looksSeen: p.looksSeen && p.looksSeen.length ? p.looksSeen : undefined, // (1.21.3)
      tut: p.tut && p.tut.length ? p.tut : undefined, angler: p.angler || undefined, // (2.4)
      wishkin: p.wishkin || undefined, kin: p.kin, kin20: true, opening: p.opening || undefined, // (1.20) (kin20: saved since the Wishkin came, so a save without it is older)
      nmBest: p.nmBest || null,
      regalia: p.regalia || undefined,
      eternalPity: p.eternalPity,
      eternalFirsts: p.eternalFirsts,
      eternalVet: p.eternalVet,
      eternalAuto: p.eternalAuto,
      autoScrapAt: p.autoScrapAt,
      srcV: 1, // (gear rework, stage 4)
      masteryAuto: p.masteryAuto,
      autoScrapKeep: p.autoScrapKeep,
      lacunaEcho: p.lacunaEcho || null, // (1.5)
      autoScrapCustom: p.autoScrapCustom,
      eformOff: !!p.eformOff,
      plain: !!p.plain || undefined,
      champOff: !!p.champOff || undefined,
      skillPoints: p.skillPoints,
      skillShards: p.skillShards || 0,
      cacheTokens: p.cacheTokens || 0,
      cachePity: p.cachePity || {},
      struck: p.struck || 0, struckDry: p.struckDry || 0, tester: p.tester || undefined, // (1.86)
      beyondShards: p.beyondShards || 0,
      rankV: 3, // (1.28) five ranks a skill; (skills rework) every skill its own
      subSpent: p.subSpent || 0, // (skills rework) subclass points spent on the signatures and X and C
      stickers: (p.stickers || []).slice(), // (1.9)
      fish: cleanFish(p.fish), // (1.66)
      nightmare: !!p.nightmare,
      nightmareKills: Object.assign({}, p.nightmareKills || {}),
      breach: Object.assign({}, p.breach || {}), // (1.9.1)
      hunts: { week: p.hunts ? p.hunts.week : -1, done: p.hunts ? p.hunts.done.slice() : [], total: (p.hunts && p.hunts.total) || 0 }, // (1.9.3)
      title: p.title || null,
      pet: p.pet || null,
      ...(p.appearance ? { appearance: appearanceOf(p.appearance) } : {}),
      outfit: p.outfit || null,
      emotesUsed: p.emotesUsed || 0,
      festival: JSON.parse(JSON.stringify(p.festival || {})), // (1.9.4)
      beyondPts: p.beyondPts || 0,
      stepLv: p.stepLv || 0, // (1.10) the Loom
      skein: p.skein || 0,
      threads: (p.threads || []).map((t) => Object.assign({}, t)),
      woven: JSON.parse(JSON.stringify(p.woven || {})),
      threadN: p.threadN || 0,
      mends: p.mends || 0, // (1.12.5)
      loomAutoAt: p.loomAutoAt == null ? null : p.loomAutoAt, loomKeep: p.loomKeep || [], // (1.13.8)
      loom: Object.assign({}, p.loom || {}),
      tierMax: p.nmKept ? NIGHTMARE_TIER : p.tierMax, // (2.5.0) kept, though Nightmare is off
      unmadeOnV: p.unmadeOnV || undefined,
      worldTier: p.worldTier,
      riftMax: p.riftMax,
      riftBest: p.riftBest,
      v200: true, bagLegacy: p.bagLegacy || undefined, // (level 200)
      testHero: p.testHero || undefined, // (1.105) touched by the tester's tools (ui/tester.js): never taken online
      hyper: Object.assign({}, p.hyper || {}), // (level 200)
      hyperResets: p.hyperResets || 0,
      ap: Object.assign({}, p.ap), apAuto: p.apAuto, apV: 2, // (level 200); (14 Dec) apV 2: Auto Assign a button
      hall: JSON.parse(JSON.stringify(p.hall || {})), // (level 200)
      rebirth: p.rebirth,
      acctRebirths: p.acctRebirths,
      endings: p.endings,
      tomasMet: p.tomasMet,
      delveBest: p.delveBest,
      choices: p.choices,
      job: p.job && Object.keys(p.job).length ? p.job : undefined, // (1.24)
      books: p.books && Object.keys(p.books).length ? p.books : undefined, // (2.5.2) Mastery Books read
      burning: p.burning || undefined, // (2.6.0)
      streak: p.streak,
      dust: p.dust,
      glows: p.glows,
      glow: p.glow,
      thieves: p.thieves,
      misc: p.misc,
      job1: !!p.job1, // (1.91)
      job2: !!p.job2, // (1.98)
      job3: !!p.job3,
      imprints: p.imprints && p.imprints.length ? p.imprints : undefined, // (1.90)
      temperN: p.temperN || undefined,
      milestones: p.milestones || [], // (1.93)
      fieldKills: Object.keys(p.fieldKills || {}).length ? p.fieldKills : undefined, fieldWait: Object.keys(p.fieldWait || {}).length ? p.fieldWait : undefined, // (1.95)
      use: p.use || [], usePlus: p.usePlus || undefined, bagPlus: p.bagPlus || undefined, bag199: true, slot1: p.slot1 || undefined, slot2: p.slot2 || undefined, mana100: true, // (1.94); (1.100) the potion keys' kinds
      regionsDone: p.regionsDone && p.regionsDone.length ? p.regionsDone : undefined, // (1.93)
      bounties: p.bounties,
      bank: p.bank,
      keepsake: p.keepsake,
      depth: p.depth,
      bountyN: p.bountyN,
      bestWave: this.bestWave,
      maxCheckpoint,
      checkpoint: maxCheckpoint,
      // Beaten world bosses still on their way back: seconds left, by camp.
      campDown: Object.fromEntries(Object.entries(this.campDown || {}).map(([k, t]) => [k, Math.round((t - this.ticks) * CONFIG.TICK)]).filter(([, s]) => s > 0)),
    };
  }

  runCommands() {
    const cmds = this.commands;
    this.commands = [];
    if (!this.party && !this.travelHook) return this.applyCommands(cmds);
    const lead = this.heroes[0];
    for (const h of this.heroes.slice()) {
      const mine = cmds.filter((c) => (c.pid || 0) === h.pid);
      if (!mine.length || !this.heroes.includes(h)) continue;
      // A friend's commands say which moment of the host's world their screen showed (0.41.1):
      // how far behind that is (there and back) is how long their hits wait for a parry.
      for (const c of mine) {
        if (!this.remote(h) || typeof c.seen !== 'number') continue;
        const lag = Math.max(0, Math.min(LAG_CAP, (this.ticks - c.seen) * CONFIG.TICK));
        h.lag = h.lag == null ? lag : h.lag * 0.8 + lag * 0.2;
        // (1.9.23) and the worst of the last few: a hit waits that long, so one slow packet doesn't eat a parry
        const r = (h.lagRecent = h.lagRecent || []);
        r.push(lag);
        if (r.length > 24) r.shift();
        h.lagHi = Math.max(...r);
      }
      this.use(h);
      const wasDodging = !!(h.player.dash || h.player.leap);
      // (1.31.4) in a shared world one hero's command that goes wrong is dropped and noted; it must not stop the step
      // for everyone else in it (alone, a failure still surfaces at once, as the checks want)
      for (const c of mine) {
        try { this.applyCommands([c]); } catch (err) { this.commandFailed(c, err); }
      }
      // (1.9.23) a roll or a leap pressed on their screen while hits were already flying at them: the hits
      // that landed (here) after that moment, and within the roll, are dodged, as they were on their screen
      if (!wasDodging && (this.player.dash || this.player.leap) && h.lateHits && h.lateHits.length) {
        const c = mine.find((c) => (c.type === 'cast' || c.type === 'dodge') && typeof c.seen === 'number');
        if (c) this.dodgeLate(c.seen);
      }
      this.tagOwned();
    }
    this.use(lead);
  }

  /** A command that threw (shared worlds only): counted, told to whoever is listening, and the world goes on. */
  commandFailed(c, err) {
    this.cmdFailures = (this.cmdFailures || 0) + 1;
    const msg = String((err && err.message) || err).slice(0, 200);
    this.emit('cmdFailed', { cmd: String(c && c.type).slice(0, 40), msg });
    if (this.cmdFailures <= 20 && typeof console !== 'undefined') console.error(`command "${c && c.type}" failed:`, err && err.stack ? err.stack.split('\n').slice(0, 4).join(' | ') : msg);
  }

  applyCommands(cmds) {
    const p = this.player;
    for (const c of cmds) {
      if (this.recorder) this.recorder.push([this.ticks, c]);
      if (ACTIVE_CMDS.has(c.type)) {
        if (p.arriveT > ARRIVE.tail && c.type !== 'travel' && c.type !== 'stop') p.arriveT = Math.max(ARRIVE.tail, ARRIVE.min - (this.time - (p.arriveAt || 0))); // (1.45) they are at the keys: the safety of arriving ends (never before its 2 seconds)
        p.idleT = 0; // someone is at the keys (see Doom)
        p.idleDooms = 0;
      }
      if (this.trial && TRIAL_LOCKED.has(c.type)) continue; // the week fixes gear and build
      // Inventory commands work even while dead or between waves.
      if (ETERNAL_LOCKED.has(c.type) && p.equipped[c.slot] && p.equipped[c.slot].eternal) continue; // (0.71) an Eternal grows only by Feeding
      if (c.type === 'wakeTown') { if (p.dead && this.mode === 'explore') this.respawnT = Math.min(this.respawnT, 0); } // (level 200) the knocked-out screen's Return
      else if (c.type === 'equip') this.equip(c.index);
      else if (c.type === 'unequip') this.unequip(c.slot); // (1.102)
      else if (c.type === 'wearEternal') this.wearEternal(c.slot);
      else if (c.type === 'stowEternal') this.stowEternal(c.slot);
      else if (c.type === 'feedEternal') this.feedEternal(c.slot, c.index, c.essence, c.ids);
      else if (c.type === 'eternalAuto') p.eternalAuto = AUTO_FEED.includes(c.to) ? c.to : null; // (0.75)
      else if (c.type === 'feedBag') { /* (level 200) Eternals are no longer fed */ }
      else if (c.type === 'forgeEternal') this.forgeEternal(c.slot); // (0.74)
      else if (c.type === 'levelEternal') this.levelEternal(c.slot); // (level 200)
      else if (c.type === 'autoEquip') this.equipUpgrades();
      else if (c.type === 'discard') this.discard(c.index);
      else if (c.type === 'lockItem') this.lockItem(c.index, c.slot); // (0.75.2)
      else if (c.type === 'eternalForm') {
        p.eformOff = c.on === false; // (0.76) show (or hide) the Eternal form (its trail)
        if (c.on !== false) p.rankTrail = false; // (1.21.2) one trail at a time
      }
      else if (c.type === 'lookPlain') { p.plain = !!c.on; this.emit('looksSet', {}); } // (1.10) every cosmetic off at once (each choice is kept for when it is on again)
      else if (c.type === 'champLook') { p.champOff = c.on === false; this.emit('looksSet', {}); } // (1.10)
      else if (c.type === 'autoScrap') this.setAutoScrap(c.to == null ? null : Number(c.to), c.keep, !!c.custom); // (0.75.3); (1.3.2) with Never scrap
      else if (c.type === 'autoScrapKeep') this.player.autoScrapKeep = keepList(c.keep); // (1.3.2) Never scrap changed
      else if (c.type === 'scrap') this.scrapNonUpgrades(c.keep);
      else if (c.type === 'upgrade') this.upgradeItem(c.slot, c.ward !== false);
      else if (c.type === 'buyBook') this.buyBook(String(c.id || '')); // (2.5.2)
      else if (c.type === 'imprint') this.imprintPress(c.index, c.slot); // (1.90)
      else if (c.type === 'imprintScrap') this.imprintScrap(c.index); // (1.90)
      else if (c.type === 'useBuy') this.useBuy(c.id, c.n); // (1.94) a provisioner's potions
      else if (c.type === 'useBrew') this.useBrew(c.kind, c.n); // (1.100) an elixir, from Wishbloom
      else if (c.type === 'bagExpand') this.bagExpand(c.tab); // (1.99) a Bag Expansion Token spent on a tab
      else if (c.type === 'potionSlot') this.potionSlot(c.id, c.slot); // (1.100) which kind a potion key drinks
      else if (c.type === 'useDrop') this.useDrop(c.index);
      else if (c.type === 'enchant') this.rerollLine(c.slot, c.key, !!c.essence);
      else if (c.type === 'flame') this.flamePiece(c.slot, c.how === 'starfire' ? 'starfire' : 'sand'); // (gear rework)
      else if (c.type === 'autoRoll') this.autoRoll(c.slot, c.targets, c.max, !!c.essence); // (0.81.6)
      else if (c.type === 'recall') this.recallMemory(c.slot);
      else if (c.type === 'echoUp') this.echoUpgrade(c.slot);
      else if (c.type === 'reforge') this.enchantItem(c.slot, c.key, c.to);
      else if (c.type === 'ascend') this.ascendItem(c.slot, c.index);
      else if (c.type === 'setGlow') { if (c.id === null || p.glows.includes(c.id)) { p.glow = c.id; this.recalcStats(); } } // (1.48) a worn glow gives a little
      else if (c.type === 'buyMerchant') this.buyMerchant(c.i);
      else if (c.type === 'wishReset') this.wishReset();
      else if (c.type === 'claimBounty') this.claimBounty(c.i);
      else if (c.type === 'claimAllBounties') this.claimAllBounties(); // (1.9.48)
      else if (c.type === 'keepAnswer') this.keepAnswer(c.i); // (0.80) the Wishkeep
      else if (c.type === 'keepSkip') this.keepSkip(c.i);
      else if (c.type === 'keepTier') this.keepTier();
      else if (c.type === 'keepHall') this.keepHall(c.cls);
      else if (c.type === 'keepTide') this.keepTideStart(c.level); // (0.82) at a Night level
      else if (c.type === 'keepNightPick') this.keepNightPick(c.level); // (0.99.4) the next Night's level, from anywhere in the keep
      else if (c.type === 'keepAutoBless') this.keepAutoBless(c.id, !!c.on); // (0.99.4) a blessing bought by itself before each Night
      else if (c.type === 'keepAscend') this.keepAscend(c.id); // (0.82) a hero's rarity, a step up
      else if (c.type === 'keepGearOn') this.keepGearOn(c.gid, c.hero); // (0.82) the Armory
      else if (c.type === 'keepGearOff') this.keepGearOff(c.gid);
      else if (c.type === 'keepGearLock') this.keepGearLock(c.gid);
      else if (c.type === 'keepSalvage') this.keepSalvage(c.ids);
      else if (c.type === 'keepGearBest') this.keepGearBest();
      else if (c.type === 'keepAutoSalvage') this.keepAutoSalvage(c.to == null ? null : Number(c.to)); // (0.82.5)
      else if (c.type === 'keepWork') this.keepWork(c.id); // (0.82.1) the Mine and the Fields
      else if (c.type === 'keepBuildTier') this.keepBuildTier(c.id); // (0.82.1) building tiers
      else if (c.type === 'keepTribute') this.keepTribute(); // (1.9.36)
      else if (c.type === 'regalia') this.setRegalia(c.on); // (1.9.36)
      else if (c.type === 'keepRecruit') this.keepRecruit(c.cls); // (0.81) the keep's heroes and halls
      else if (c.type === 'keepTrain') this.keepTrain(c.id);
      else if (c.type === 'keepArm') this.keepArm(c.id);
      else if (c.type === 'keepLearn') this.keepLearn(c.id, c.skill, c.slot);
      else if (c.type === 'keepRaids') this.keepRaidsSet(c.on); // (0.86)
      else if (c.type === 'keepAutoNight') this.keepAutoNightSet(c); // (1.9.53)
      else if (c.type === 'loomStep') this.loomLengthen(c.n); // (1.10) the Loom
      else if (c.type === 'loomWeave') this.loomWeave(Math.floor(Number(c.id)), c.slot);
      else if (c.type === 'loomUnweave') this.loomUnweave(Math.floor(Number(c.id)));
      else if (c.type === 'loomBest') this.loomBest(); // (1.13.8)
      else if (c.type === 'loomAuto') this.loomAuto(c.at, c.keep); // (1.13.8)
      else if (c.type === 'loomUnravel') this.loomUnravel(c.ids);
      else if (c.type === 'loomLock') this.loomLock(Math.floor(Number(c.id)));
      else if (c.type === 'loomMend') this.loomMend(c.ids); // (1.11)
      else if (c.type === 'keepDismiss') this.keepDismiss(c.id);
      else if (c.type === 'keepBless') this.keepBless(c.id);
      else if (c.type === 'keepTrade') this.keepTrade(c.dir, c.n); // (0.96) n lots at once
      else if (c.type === 'keepRepair') this.keepRepair();
      else if (c.type === 'keepClock') this.keepClock(c.now);
      else if (c.type === 'swapBounty') this.swapBounty(c.i);
      else if (c.type === 'craftImmortal') this.craftImmortal(c.slot);
      else if (c.type === 'summonRemnant') this.summonRemnant();
      else if (c.type === 'openCache') this.openCache(c.tier, c.n);
      else if (c.type === 'buyTome') this.buyTome();
      else if (c.type === 'rankUp') this.rankUp(c.slot, c.n); // (0.91.1) n at once, for a held key
      else if (c.type === 'wyrm') this.wyrmCommand(c); // (1.61) the Roost: equip, wear, feed
      else if (c.type === 'fish') this.fishCommand(c); // (1.66) cast, or hook
      else if (c.type === 'augment') this.takeAugment(c.id);
      else if (c.type === 'borrow') this.setBorrowed(c.slot, c.spec ?? null); // (0.70)
      else if (c.type === 'masteryAuto' && BORROW_SLOTS.includes(c.slot)) { const pm = this.player; pm.masteryAuto = Object.assign({}, pm.masteryAuto); pm.masteryAuto[c.slot] = pm.masteryAuto[c.slot] === false; const kd = this.kit[c.slot] || borrowedKit(this.cls, pm.borrowed && pm.borrowed[c.slot], c.slot); if (kd && kd.passive) this.recalcStats(); this.emit('masteryAuto', { slot: c.slot, on: pm.masteryAuto[c.slot] !== false, passive: !!(kd && kd.passive), name: kd ? kd.name : '' }); } // (1.35) a mastery casts itself, or not; (1.54) a passive one applies, or not
      else if (c.type === 'reroll') this.rerollOffer();
      else if (c.type === 'nextWave') {
        if (this.wave.phase === 'intermission' && !this.offer) this.wave.timer = Math.min(this.wave.timer, 0.05);
        if (this.ring) this.ring.hold = false; // (0.59) pushing on
      }
      if (p.dead) continue;
      if (p.heldT > 0) {
        // (1.11) held in Maelis's stopped moment: nothing, except V with a full gauge (it breaks the moment)
        if (c.type === 'limit' && (p.limit || 0) >= 100 && this.limitOpen()) this.stolenBreak();
        else if (c.type === 'parry' && p.heldT < 0.35) p.heldParry = true; // pressed just before it restarts: parry the instant it does
        continue;
      }
      if (p.lockT > 0) {
        if (c.type === 'parry') this.breakLock(c.seen); // (0.64) the only way out of a Mind-Lock
        continue;
      }
      if (this.tide && this.tide.chan != null && ['move', 'attack', 'attackMove', 'potion', 'manaPotion', 'parry'].includes(c.type)) continue; // (0.85) channelling: still, gathering aura
      if (p.limitT > 0 && ['move', 'attack', 'attackMove', 'cast', 'parry', 'potion', 'manaPotion', 'swing', 'dodge', 'limit'].includes(c.type)) continue; // (1.8) mid-Step
      if (c.type === 'limit') {
        this.limitBreak(); // (1.8) Dimension Step
        continue;
      }
      if (c.type === 'emote') {
        // (1.9) an emote: until you move or act (a once-off ends by itself)
        let E = EMOTE_BY_ID[c.id];
        if (!E || p.dead || p.possess || p.dash || p.leap) { if (!E) p.emote = null; continue; }
        // (1.19.3) Dance again while dancing: the next dance
        const cur = p.emote && EMOTE_BY_ID[p.emote.id];
        if (cur && cur.next && E.next && /^dance/.test(cur.id) && /^dance/.test(E.id)) E = EMOTE_BY_ID[cur.next];
        p.moveTarget = null;
        p.targetId = null;
        p.emote = { id: E.id, at: this.time, until: E.once ? this.time + (E.len || 2.5) : 1e9 };
        p.emotesUsed = (p.emotesUsed || 0) + 1;
        this.festivalEvent('cheer');
        continue;
      }
      if (c.type === 'sticker') {
        // (1.9) a sticker over your head, if it is yours
        if (!hasSticker(p, c.id) || (p.sticker && this.time - p.sticker.at < STICKER_GAP)) continue;
        p.sticker = { id: c.id, at: this.time, until: this.time + STICKER_TIME };
        p.emotesUsed = (p.emotesUsed || 0) + 1;
        this.festivalEvent('cheer');
        continue;
      }
      if (c.type === 'tearBack') {
        // (1.9.21) back to the Verge through the tear you came by: a flashback (the glade's only way back)
        const tear = this.map && this.map.id === 'glade' && this.obstacles.find((o) => o.id === 'tear');
        if (!tear || this.mode !== 'explore' || p.dead || dist(p.x, p.z, tear.x, tear.z) > 6) continue;
        this.emit('flashback', { to: 'verge' });
        this.goMap('verge', 'glade');
        continue;
      }
      if (c.type === 'snowball') {
        // (1.9.18) the festival's snowball: at the nearest friend within 12 m, or ahead; harmless, just fun
        if (!this.festivalNow() || p.dead || (p.snowT || 0) > this.time) continue;
        p.snowT = this.time + 1.2;
        let tx = p.x + dCos(p.facing || 0) * 7, tz = p.z + dSin(p.facing || 0) * 7, at = null, best = 12;
        for (const h of this.heroes) {
          if (h.player === p || h.player.dead) continue;
          const d = dist(h.player.x, h.player.z, p.x, p.z);
          if (d < best) { best = d; tx = h.player.x; tz = h.player.z; at = h.pid; }
        }
        this.emit('snowball', { x: p.x, z: p.z, tx, tz, at, from: this.cur.pid });
        this.festivalEvent('cheer');
        continue;
      }
      if (c.type === 'festBuy') {
        this.festBuy(c.id);
        continue;
      }
      if (c.type === 'shopPull') { // (1.46) the Wishing Shop: a draw, or ten
        this.shopPull(c.n);
        continue;
      }
      if (c.type === 'potRoll') {
        this.potRoll(c.slot, c.lock, c.cube); // (1.17) roll a piece's Potential with a cube (14 Dec: of its kind)
        continue;
      }
      if (c.type === 'nmWager') {
        // (1.17) fight Nightmare's bosses above your measure: 0 to 30 ranks
        p.nmWager = Math.max(0, Math.min(NM_WAGER.max, Math.round(Number(c.n) || 0)));
        this.emit('nmWager', { n: p.nmWager });
        continue;
      }
      if (c.type === 'takeChest') {
        this.takeChest(); // (1.17) pick up the cursed Wishglass chest
        continue;
      }
      if (c.type === 'appearance') {
        // (19 Dec) Creation writes the initial save directly. Every later change
        // spends one item here, in the same step, including a reset to default.
        if (changedAppearance(p.appearance, c.value, this.cls) && useTake(p, 'appearanceVoucher', 1) === 1) {
          p.appearance = appearanceOf(c.value);
          this.emit('looksSet', { voucher: true });
        }
        continue;
      }
      if (c.type === 'cashClaim') {
        // (2.6.5) the Cash Shop's free items (cashshop.js): one at a time, into the Use tab
        const item = cashItem(c.id);
        if (!item || !item.free) continue;
        if (useCount(p, item.id) > 0) { this.emit('cashNo', { id: item.id, why: 'have' }); continue; }
        if (useAdd(p, item.id, 1) !== 1) { this.emit('cashNo', { id: item.id, why: 'room' }); continue; }
        this.emit('cashGot', { id: item.id });
        continue;
      }
      if (c.type === 'outfit') {
        // (1.9.14) every class has three looks, free
        p.outfit = c.id === 'u' && specLookOk(p) ? 'u' : null; // (1.20.1) a subclass's earned look, once earned; (1.21.3) no Sworn
        continue;
      }
      if (c.type === 'rankTrail') {
        p.rankTrail = !!c.on; // (1.21) your rank's trail (drawn only at a rank that earns one: the rank comes from the server)
        if (p.rankTrail) p.eformOff = true; // (1.21.2) one trail at a time: the Eternal's comes off
        continue;
      }
      if (c.type === 'trove') { this.troveCommand(c); continue; } // (1.74) track a collection's thing, or stop
      if (c.type === 'opening') { openingGrant(this, c.name, cleanPetName); continue; } // (1.73) what the opening gave, given here (sim/opening.js)
      if (c.type === 'tutorGuard') { this.tutorGuard(!!c.on); continue; } // (2.4.2) a guided tutorial's protection (only for a quest that asks for one)
      if (c.type === 'tutSeen') { // (2.4) a guided tutorial seen (finished or skipped): kept with the hero, for the account
        const id = typeof c.id === 'string' && /^[a-z0-9]{1,24}$/.test(c.id) ? c.id : null;
        if (id && !(p.tut || []).includes(id)) p.tut = [...(p.tut || []), id].slice(-64);
        continue;
      }
      if (c.type === 'petName') {
        // (1.18) name a companion you have
        if (p.wishkin) {
          // (1.20) one name, whatever shape it wears
          const n = cleanPetName(c.name);
          p.bonds = p.bonds || {};
          const b = p.bonds.kin || (p.bonds.kin = { x: 0 });
          if (n) b.n = n; else delete b.n;
          this.emit('petNamed', { id: c.id, name: n });
        }
        continue;
      }
      if (c.type === 'petPat') {
        this.petPat(); // (1.18) a pat for the companion out
        continue;
      }
      if (c.type === 'pet') {
        // (1.9.8) a companion you have, or none
        if (c.id == null || hasCompanion(p, c.id)) p.pet = c.id || null; // (1.20) the Wishkin takes that shape
        continue;
      }
      if (c.type === 'title') {
        // (1.9.3) wear a title you have earned (or none)
        if (c.id == null || hasTitle(p, c.id)) { p.title = c.id || null; this.recalcStats(); } // (1.48) a worn title gives a little
        continue;
      }
      if (c.type === 'breach') {
        // (1.9.1) the Breach level to open, and whether to open one on the next map out in the world
        const b = p.breach;
        // (1.9.27) a Breach is a world event now, at the world tier's level: nothing to pick, nothing to hunt
        b.hunt = false;
        this.emit('breachSet', { pick: b.pick, hunt: b.hunt });
        continue;
      }
      if (c.type === 'breachBuy') {
        this.breachBuy(c.id);
        continue;
      }
      if (c.type === 'nightmare') {
        // (1.9) bosses on Nightmare (from the next one you meet); (1.9.12) once The Unmade has fallen
        // (1.9.25) Nightmare is World Tier VI now: on (if open) picks it, off goes back to V
        if ((this.cur === this.heroes[0] || this.travelHook) && this.mode === 'explore' && this.map.safe) {
          const on = c.on == null ? p.worldTier !== NIGHTMARE_TIER : !!c.on;
          p.worldTier = on && p.tierMax >= NIGHTMARE_TIER ? NIGHTMARE_TIER : 1;
          p.nightmare = p.worldTier === NIGHTMARE_TIER;
          this.emit('tierSet', { tier: p.worldTier, numeral: TIERS[p.worldTier].numeral, name: TIERS[p.worldTier].name });
        }
        continue;
      }
      if (p.emote && ['move', 'attack', 'attackMove', 'cast', 'parry', 'potion', 'manaPotion', 'swing', 'dodge', 'travel', 'interact'].includes(c.type)) p.emote = null; // (1.9) doing something else
      switch (c.type) {
        case 'move': {
          const r = dHypot(c.x, c.z);
          const max = this.radius - p.radius;
          const k = r > max ? max / r : 1;
          this.breakWindup();
          // (1.85) a click on a house, a well or a rock: the free spot nearest it (on your side of it if that is as near),
          // not a spot inside it to walk round and round for
          p.moveTarget = this.obstacles.length ? this.freeNear(c.x * k, c.z * k, p.radius, p.x, p.z) : { x: c.x * k, z: c.z * k };
          p.bestLeft = null;
          p.targetId = null;
          p.autoAcquire = false;
          p.attackMove = null;
          break;
        }
        case 'attackMove': {
          // Shift + right-click: attack the enemy nearest you (or your cursor) if one is in reach,
          // else walk to the spot and attack the first enemy that comes into reach on the way.
          const r = dHypot(c.x, c.z);
          const max = this.radius - p.radius;
          const k = r > max ? max / r : 1;
          const at = this.obstacles.length ? this.freeNear(c.x * k, c.z * k, p.radius, p.x, p.z) : { x: c.x * k, z: c.z * k }; // (1.85)
          const am = { x: at.x, z: at.z, near: c.near === 'hero' ? 'hero' : 'cursor' };
          this.breakWindup();
          p.targetId = null;
          p.bestLeft = null;
          const t = this.attackMoveTarget(am, true);
          if (t) {
            p.targetId = t.id;
            p.moveTarget = null;
            p.attackMove = null;
            p.autoAcquire = true;
          } else {
            p.moveTarget = { x: am.x, z: am.z };
            p.attackMove = am;
            p.autoAcquire = false;
          }
          break;
        }
        case 'setAutoAttack':
          p.autoAttack = c.on !== false;
          break;
        case 'attack':
          if (this.enemyById(c.id)) {
            p.targetId = c.id;
            p.moveTarget = null;
            p.attackMove = null;
            p.autoAcquire = true;
          }
          break;
        case 'stop':
          this.breakWindup();
          p.moveTarget = null;
          p.targetId = null;
          p.autoAcquire = false;
          p.attackMove = null;
          break;
        case 'cast':
          this.castHeld = !!c.hold; // (1.16) pressed and held from the keys (a charged skill winds up; a bot's cast goes at once)
          { // (1.73) a skill-shot aims itself: at the enemy nearest the cursor, else nearest you (sim/aim.js); `free`: by hand
            const [ax, az, aid] = c.free || this.job3RawAim(c.slot) ? [c.x, c.z, null] : this.aimFor(c.slot, c.x, c.z); // (1.74.38) Early Rise and Gale Step go where you point
            this.aimedId = aid;
            this.castPaid = true; // (1.100) the player's own cast: it costs mana
            try { this.castAbility(c.slot, ax, az); } finally { this.aimedId = null; this.castPaid = false; }
          }
          this.castHeld = false;
          break;
        case 'aim':
          // (1.14) where a held skill points now (Dragonfire, Line of Fire)
          if (p.hold && Number.isFinite(c.x) && Number.isFinite(c.z)) { p.hold.aim = { x: c.x, z: c.z }; p.hold.lastAim = p.hold.t; }
          break;
        case 'castUp':
          if (p.hold && (!c.slot || c.slot === p.hold.slot)) {
            if (Number.isFinite(c.x) && Number.isFinite(c.z)) p.hold.aim = { x: c.x, z: c.z };
            if (p.hold.type === 'draw') this.stepHold(0); // (the last stretch of the line)
            this.endHold(true);
          }
          break;
        case 'dodge':
          this.dodge(c.x, c.z); // (0.89)
          break;
        case 'swing':
          this.freeSwing(c.x, c.z); // (0.90)
          break;
        case 'keepWalk':
          this.keepWalkSet(c.on); // (0.91)
          break;
        case 'keepPossess':
          this.possessSet(c.on); // (0.92)
          break;
        case 'walkPace':
          // (0.94) over the shoulder: walk at an even pace (whatever your gear), or run
          this.player.walkPace = !!c.on;
          this.emit('walkPace', { on: this.player.walkPace });
          break;
        case 'keepStatue':
          this.statueRaise(); // (0.92)
          break;
        case 'keepOffer':
          this.statueOffer(c.n); // (0.92)
          break;
        case 'keepStatueSkill':
          this.statueSkill(c.slot, c.id); // (0.94)
          break;
        case 'keepStatueTier':
          this.statueTierUp(); // (0.98)
          break;
        case 'keepTrial':
          this.statueTrial(); // (0.98)
          break;
        case 'parry':
          this.tryParry(c.seen);
          break;
        case 'potion':
          this.usePotion();
          break;
        case 'manaPotion': // (1.100) key 2
          this.usePotion('mp');
          break;
        case 'acceptQuest':
          this.acceptQuest(c.id);
          break;
        case 'claimQuest':
          this.claimQuest(c.id);
          break;
        case 'readSign':
          this.readSign(c.id);
          break;
        case 'chooseSpec':
          this.chooseSpec(c.id);
          break;
        case 'kinStance': this.kinSetStance(c.stance); break; // (1.82) the Wishkin: its stance ('next' goes round)
        case 'kinPick': this.kinChoose(c.stance, Number(c.tier), Number(c.i)); break;
        case 'kinEquip': this.kinEquip(Math.floor(Number(c.i))); break;
        case 'kinUnequip': this.kinUnequip(c.slot); break;
        case 'kinDiscard': this.kinDiscard(Math.floor(Number(c.i))); break;
        case 'technique': // (1.78) take a technique
          this.techPick(c.tier | 0, String(c.id || ''));
          break;
        case 'practice': // (1.74.23)
          this.practiceDo(c);
          break;
        case 'talent':
          if (this.tree()) { // (skills rework) on the skill page: n levels at once (Shift-click: as many as it takes)
            const n = Math.max(1, Math.min(1000, c.n | 0 || 1));
            let k = 0;
            while (k < n && this.treeLearn(String(c.id || ''), k < n - 1)) k++;
            if (k > 1 || (k === 1 && n > 1)) { this.recalcStats(); this.emit('talent', { id: String(c.id || ''), n: k, tree: true }); }
          } else this.learnTalent(c.id);
          break;
        case 'libFree': this.libFree(); break; // (gear rework, stage 7)
        case 'lairPick': this.lairPick(String(c.diff || '')); break; // (gear rework, stage 6)
        case 'craftGear': this.craftGear(c.tier, String(c.slot || '')); break; // (gear rework, stage 4)
        case 'buyGear': this.buyGear(c.tier, String(c.slot || '')); break;
        case 'stashPut': this.stashPut(c.index); break;
        case 'stashTake': this.stashTake(c.index); break;
        case 'treeSeen': // (skills rework) the page has told the hero their points came back
          if (this.player) this.player.treeRefund = false;
          break;
        case 'autoTalents':
          if (this.tree()) this.treeAuto(['j1', 'j2', 'j3', 'j4'].includes(c.tab) ? c.tab : null); else this.autoTalents(); // (14 Dec) a tab's own, from its Auto Assign
          break;
        case 'askerAnswer':
          this.askerAnswer(c.pick);
          break;
        case 'respec':
          this.respec();
          break;
        case 'buyJobToken': this.buyJobToken(); break; // (14 Dec) at the instructor
        case 'scene': this.scene(!!c.on); break; // (14 Dec) a story scene: the foes near cleared away, and nothing reaches you until it ends
        case 'changeSpec': this.changeSpec(String(c.id || '')); break; // (14 Dec) with a Job Change Token
        case 'bossHall': this.enterHall(c.id, c.diff); break; // (level 200)
        case 'travel':
          // Waygate: jump to a discovered map, arriving at its entrance.
          if (MAPS[c.to] && MAPS[c.to].lairOf) break; // (1.38) a boss's room is walked into, through its door: no Waygate goes there
          if (this.mode === 'explore' && MAPS[c.to] && MAPS[c.to].deep) {
            // The Deep (0.54): a Primordial's domain, once its Depth is open (the party's leader decides)
            const lead = this.travelHook ? p : this.heroes[0].player; // (0.55) on the server, each hero for themselves
            if (this.depthOpen(lead, MAPS[c.to].deep)) this.goMap(c.to, MAPS[c.to].portals[0].to);
            else this.emit('depthLocked', { depth: MAPS[c.to].deep, name: MAPS[c.to].name });
          } else if (this.mode === 'explore' && c.to === KEEP.map) {
            // (0.80) the Wishkeep: once any class has beaten the Quiet; on the server a copy of your own, offline alone
            if (!this.keepOpen()) this.emit('keepLocked', {});
            else if (this.heroes.length > 1 && !this.travelHook) this.emit('keepAlone', {});
            else this.goMap(KEEP.map, null); // (0.99.10) not from a portal: arrive in the middle
          } else if (this.mode === 'explore' && c.to === 'verge') {
            // (0.99.10) the Verge by the Waygate, once the keep is open: arrive in its middle
            if (!this.keepOpen()) this.emit('keepLocked', {});
            else this.goMap('verge', null);
          } else if (this.mode === 'explore' && MAPS[c.to] && MAPS[c.to].lacuna) {
            // (1.7) Chapter 2: Lacuna, through the crack once the account has beaten all four Granted; after that
            // by the Waygate to anywhere you have been (the Tear once The Telling Glass is done)
            const lead = this.travelHook ? p : this.heroes[0].player;
            const M = MAPS[c.to];
            const lack = !MAPS[this.map.id].lacuna ? gateLack(this, 'lacuna', p) : null; // (1.45) this hero's own strength (one already inside may move about)
            if (!this.caelumAll(lead)) this.emit('mapLocked', { name: M.name, quest: QUESTS.sky4.name });
            else if (lack) this.emit('mapLocked', { name: 'Lacuna', lack });
            else if (M.unlock && this.questState(M.unlock) !== 'done') this.emit('mapLocked', { name: M.name, quest: QUESTS[M.unlock].name });
            else if (M.beyond && (!this.beyondOpen(lead) || (lead.beyond || 0) < M.beyond)) this.emit('mapLocked', { name: M.name, level: CONFIG.ENDGAME_LEVEL + M.beyond }); // (1.8)
            else if (c.to === 'glade' || M.bossOnly || M.act2 || this.mapKnown(c.to)) this.goMap(c.to, c.to === 'glade' && this.map && this.map.id === 'verge' ? 'verge' : M.portals[0].to); // (1.10.2) Act II's maps: by the Waygate from the start
          } else if (this.mode === 'explore' && CAELUM.maps[c.to]) {
            // Caelum (0.64): open from taking The Sky Road; past the first map, once you have walked there.
            // Short of a map's Animus you may still go (with a warning on arrival, see caelumWarn).
            // (1.3.2) or all four open, once any class of the account has beaten Caelum's four Granted (caelumAll)
            const lackC = CAELUM.maps[this.map.id] ? null : gateLack(this, 'caelum', p); // (1.45, 1.52) going up from below: this hero's own level and power
            if (lackC && this.caelumOpen(c.to, p)) this.emit('mapLocked', { name: MAPS[c.to].name, lack: lackC });
            else if (this.caelumOpen(c.to, p)) this.goMap(c.to, MAPS[c.to].portals[0].to);
            else if (!this.questState(CAELUM.quest)) this.emit('mapLocked', { name: MAPS[c.to].name, quest: QUESTS[CAELUM.quest].name });
          } else if (this.mode === 'explore' && MAPS[c.to] && MAPS[c.to].unlock && this.questState(MAPS[c.to].unlock) !== 'done') this.emit('mapLocked', { name: MAPS[c.to].name, quest: QUESTS[MAPS[c.to].unlock].name });
          else if (this.mode === 'explore' && MAPS[c.to] && MAPS[c.to].fromTier && !this.northOpen(p)) this.emit('wildsLocked', { name: MAPS[c.to].name });
          // (level 200) a Far Lands town: the Waygate opens it to a hero of its region's level, walked there or not
          else if (this.mode === 'explore' && MAPS[c.to] && MAPS[c.to].farOpen && !this.mapKnown(c.to)) {
            if (p.level >= MAPS[c.to].farOpen) this.goMap(c.to, MAPS[c.to].portals[0].to);
            else this.emit('mapLocked', { name: MAPS[c.to].name, lack: { level: MAPS[c.to].farOpen } });
          }
          else if (this.mode === 'explore' && MAPS[c.to] && !this.wayReaches(c.to, c.friend === true)) this.emit('wayTowns', { name: MAPS[c.to].name, town: MAPS[townOf(c.to)].name, known: this.mapKnown(townOf(c.to)) || townOf(c.to) === 'town' });
          else if (this.mode === 'explore' && MAPS[c.to] && (this.mapKnown(c.to) || c.to === 'town' || MAPS[c.to].fromTier)) this.goMap(c.to, MAPS[c.to].portals[0].to);
          break;
        case 'setDepth':
          // The Deep (0.54): choose a Depth (0: back to the world above), in Haven, by the party's leader
          if ((this.cur === this.heroes[0] || this.travelHook) && this.mode === 'explore' && this.map.safe) {
            const d = Math.floor(Number(c.depth) || 0);
            if (d === 0) { // (1.9.25) the Depths are no longer world tiers: only the world above
              p.depth = d;
              this.emit('depthSet', d ? { depth: d, numeral: DEEP.depths[d].numeral, name: DEEP.depths[d].name, need: DEEP.depths[d].ember, ember: this.ember(p) } : { depth: 0 });
            }
          }
          break;
        case 'setTier':
          if ((this.cur === this.heroes[0] || this.travelHook) && this.mode === 'explore' && this.map.safe) {
            p.depth = 0; // a world tier is the world above
            p.worldTier = Math.floor(Number(c.tier) || 1) === NIGHTMARE_TIER && p.tierMax >= NIGHTMARE_TIER ? NIGHTMARE_TIER : 1; // (1.89) Nightmare, or not
            p.nightmare = p.worldTier === NIGHTMARE_TIER; // (1.9.25)
            this.emit('tierSet', { tier: p.worldTier, numeral: TIERS[p.worldTier].numeral, name: TIERS[p.worldTier].name });
          }
          break;
        case 'enterRift':
          this.enterRift(c.tier);
          break;
        case 'riftHome':
          this.riftHome();
          break;
        case 'ringLeave':
          if (this.mode === 'arena' && this.ring) {
            this.ringPay();
            if (this.travelHook && !this.ringGone) {
              this.ringGone = true; // (0.59) on the server: home to Haven
              this.travelHook(this.cur, 'town', 'ring', null);
            }
          }
          break;
        case 'enterRing':
          this.enterRing(c.startWave, c.focus);
          break;
        case 'ringOn':
          if (this.ring) this.ring.hold = false;
          break;
        case 'rebirth': // (level 200) gone
          void this;
          break;
        case 'unwish':
          this.unwish(c.choice);
          break;
        case 'enterDelve':
          this.enterDelve(c.tier);
          break;
        case 'scarfChoice':
          this.scarfChoice(c.choice);
          break;
        case 'findNpc': // (1.7) a quest's lost person, found where the story has them: they head home
          this.findNpc(String(c.id || ''));
          break;
        case 'meetOdile':
          this.meetOdile();
          break;
        case 'metTomas':
          this.player.tomasMet = true;
          break;
        case 'rebirthPerk': break; // (level 200) gone with rebirth
        case 'hyperSpend': this.hyperSpend(c.stat); break; // (level 200)
        case 'apSpend': this.apSpend(c.stat, c.n); break; // (level 200) AP by hand
        case 'apReset': this.apReset(); break;
        case 'linkSet': this.linkSet(c.id, !!c.on); break; // (14 Dec) Link Skills
        case 'craftCube': this.craftCube(c.id, c.tier); break; // (14 Dec) a cube at the forge
        case 'apAuto': if (this.player.ap) { if (c.on === undefined) this.apAutoPlace(this.player); else { this.player.apAuto = !!c.on; if (this.player.apAuto) this.apAutoPlace(this.player); } } break; // (14 Dec) the Auto Assign button: the free AP placed once ({on} still sets the old every-level flag, for bots)
        case 'hyperReset': this.hyperReset(); break;
        case 'wishSpend': break; // (level 200) Wishborne is gone
        case 'dropItem':
          this.dropItem(c.index);
          break;
        case 'tradeAsk':
          this.tradeAsk(c.to);
          break;
        case 'tradeAnswer':
          this.tradeAnswer(!!c.yes);
          break;
        case 'tradeSet':
          this.tradeSet(c.items, c.gold);
          break;
        case 'tradeOk':
          this.tradeOk();
          break;
        case 'tradeCancel':
          this.tradeCancel('cancelled');
          break;
        case 'warp': {
          // Waystone to waystone on the same map: only this hero moves.
          const to = this.map.waystones && this.map.waystones[c.to];
          if (this.mode !== 'explore' || !to || this.stoneOn == null || this.stoneOn === c.to || p.dead) break;
          const d = dHypot(to.x, to.z) || 1;
          p.x = p.px = to.x - (to.x / d) * 2.2; // step off the stone, toward the middle
          p.z = p.pz = to.z - (to.z / d) * 2.2;
          p.moveTarget = null;
          p.targetId = null;
          this.pushOut(p, p.radius);
          this.stoneOn = null;
          this.stoneArmed = false;
          this.emit('warp', { x: p.x, z: p.z, name: to.name });
          break;
        }
      }
    }
  }

  tryParry(seen = null) {
    const p = this.player;
    if (p.dash || p.leap) return;
    if (p.form && FORMS[p.form.id] && FORMS[p.form.id].guard) return this.formGuard(); // (1.16.13) the Frostblade guards on Space
    if (p.parryT > 0) return;
    if (p.parryCd > 0) {
      // Pressed a touch early: remember it and parry the moment the cooldown ends.
      if (p.parryCd <= CONFIG.PARRY_BUFFER) p.parryBuffer = CONFIG.PARRY_BUFFER;
      else this.emit('parryNotReady');
      return;
    }
    const window = this.parry.window * this.mods.parryWindow;
    p.parryT = window;
    p.parryAge = 0;
    p.parryAt = this.time; // (15 Dec) for a parryable charge, which reaches you a moment after its flash
    p.parryCd = this.parry.cooldown;
    p.parryHit = false;
    p.parryBuffer = 0;
    p.atkWind = 0;
    this.emit('parryStart');
    const h = this.cur;
    if (typeof seen === 'number' && this.remote(h)) {
      // A friend pressed this on their screen a little while ago (0.41.1): the window opened then.
      const age = Math.max(0, Math.min(LAG_CAP, (this.ticks - seen) * CONFIG.TICK));
      // Hits that landed since then were held back (hitPlayer): parry the ones that fall inside it.
      const late = (h.lateHits || []).filter((x) => x.tick >= seen - 1 && (x.tick - seen) * CONFIG.TICK <= window);
      h.lateHits = (h.lateHits || []).filter((x) => !late.includes(x));
      for (const x of late) {
        p.parryAge = Math.max(0, (x.tick - seen) * CONFIG.TICK);
        p.parryT = Math.max(p.parryT, 0.01);
        this.hitPlayer(x.dmg, Object.assign({}, x.opts, { held: true }));
      }
      p.parryAge = Math.max(p.parryAge, age);
      p.parryT = p.parryHit ? Math.max(0.15, window - age) : Math.max(0, window - age);
    }
  }

  /** (1.9.23) Held hits that fall inside a roll the hero began on their own screen at tick `seen`: dodged. */
  dodgeLate(seen) {
    const h = this.cur, p = this.player;
    const dur = p.dash ? p.dash.dur : p.leap ? p.leap.dur : 0;
    const late = h.lateHits.filter((x) => x.tick >= seen - 1 && (x.tick - seen) * CONFIG.TICK <= dur);
    if (!late.length) return;
    h.lateHits = h.lateHits.filter((x) => !late.includes(x));
    for (const x of late) this.hitPlayer(x.dmg, Object.assign({}, x.opts, { held: true })); // (mid-roll: each is dodged)
  }

  /** Hits held back for a friend's parry (0.41.1) land once that friend's lag has passed. */
  landLateHits() {
    const h = this.cur;
    if (!h.lateHits || !h.lateHits.length) return;
    const due = h.lateHits.filter((x) => this.time >= x.due);
    if (!due.length) return;
    h.lateHits = h.lateHits.filter((x) => this.time < x.due);
    for (const x of due) this.hitPlayer(x.dmg, Object.assign({}, x.opts, { held: true, noParry: true }));
  }

  /** (1.100) Is this somewhere with no bag (the Ring, a Weekly Echo run, the Practice Yard)? There the hero has three draughts. */
  draughtMode() {
    return this.mode !== 'explore' || !!this.trial || !!this.practice;
  }

  /** (1.100) Is a boss awake here? Potions sit heavier then (CONFIG.POTION_COOLDOWN_BOSS). */
  bossAwake() {
    return this.enemies.some((e) => !e.dead && e.def && e.def.boss && e.aggro);
  }

  /**
   * Drink. `kind`: 'hp' (key 1) or 'mp' (key 2). (1.100) Out in the world it is drunk from the Use tab: the kind on
   * that key (slotKind), limited only by the key's cooldown, which is longer while a boss is awake. Where there is no
   * bag (draughtMode) the hero has three draughts, as before: each restores 35% of health, and now of mana too.
   */
  usePotion(kind = 'hp') {
    const p = this.player;
    if (p.possess || p.dead) return; // (0.92) stone drinks nothing
    if (this.twist === 'dry') return; // (0.60) Dry Spell
    const mp = kind === 'mp', cdKey = mp ? 'manaCd' : 'potionCd';
    const hpFull = p.hp >= p.stats.maxHp, mpFull = (p.mp || 0) >= (p.stats.maxMp || 0);
    if (this.draughtMode()) {
      if (mp || p.potions <= 0 || p.potionCd > 0 || (hpFull && mpFull)) return;
      p.potions--;
      p.potionCd = CONFIG.POTION_COOLDOWN;
      this.healPlayer(p.stats.maxHp * CONFIG.POTION_HEAL, true);
      p.mp = Math.min(p.stats.maxMp || 0, (p.mp || 0) + (p.stats.maxMp || 0) * MANA.draught);
      this.emit('potion', { kind: 'hp', draught: true });
      return;
    }
    if (p[cdKey] > 0) return;
    const id = slotKind(p, kind);
    if (!id) return void this.emit('noPotion', { kind });
    const R = useRestores(id, p.stats.maxHp, p.stats.maxMp || 0);
    if ((!(R.hp > 0) || hpFull) && (!(R.mp > 0) || mpFull)) return; // nothing it would restore
    useTake(p, id, 1);
    p[cdKey] = this.bossAwake() ? CONFIG.POTION_COOLDOWN_BOSS : CONFIG.POTION_COOLDOWN;
    if (R.hp > 0) this.healPlayer(R.hp, true);
    let gained = 0;
    if (R.mp > 0) { const was = p.mp || 0; p.mp = Math.min(p.stats.maxMp || 0, was + R.mp); gained = Math.round(p.mp - was); }
    this.emit('potion', { kind, id, mp: gained, left: useCount(p, id), cd: p[cdKey], x: p.x, z: p.z });
  }

  /** (1.100) Put a kind on a potion key: `slot` 1 (health) or 2 (mana). An elixir can go on either. Null: back to the largest carried. */
  potionSlot(id, slot) {
    const p = this.player, two = Number(slot) === 2, ids = two ? MP_IDS : HP_IDS, key = two ? 'slot2' : 'slot1';
    if (id != null && !ids.includes(id)) return;
    if ((p[key] || null) === (id || null)) return;
    p[key] = id || null;
    this.emit('potionSlot', { slot: two ? 2 : 1, id: p[key] });
  }

  /** (1.100) Has this hero the mages' shield? Every mage from the First Job (where there is no First Job to take, every mage). */
  manaShieldOn(p = this.player) {
    return hasManaShield(this.cls) && !p.possess && (!!p.job1 || this.mode !== 'explore' || !!this.trial);
  }

  /** (1.100) What this skill costs in mana, for this hero now (0: free here). */
  manaCost(slot) {
    const p = this.player, def = this.kit && this.kit[slot];
    if (!def || this.manaFree()) return 0;
    return manaCostOf(def.cd, p.level);
  }

  /** (1.100) Where skills cost nothing: as stone or the Seraph, in the Practice Yard, and in the Wishkeep (its miracles are not skills). */
  manaFree() {
    const p = this.player;
    return !!(p.possess || this.practice || (this.map && this.map.id === KEEP.map));
  }

  /** (1.100) Each step: mana comes back. Slowly with a blow given or taken lately, quickly out of a fight, at once in a town. */
  manaStep(dt) {
    const p = this.player, max = p.stats.maxMp || 0;
    if (p.dead) return;
    if (!(p.mp < max)) { p.mp = max; return; }
    const rate = this.inTown(p) ? MANA.regenTown : this.time - (p.combatAt ?? -1e9) < MANA.rest ? MANA.regenFight : MANA.regenRest;
    p.mp = Math.min(max, p.mp + max * rate * dt);
  }

  /** (1.104) A skill that landed: if sim/mend.js names it, it rolls (once every GATE seconds) to restore health or mana. */
  mendHit(key) {
    const p = this.player;
    const m = mendFor(this.cls, p.spec, key, !!p.spec && this.jobOn() === p.spec);
    if (!m) return;
    const pid = this.cur ? this.cur.pid : 0;
    const book = this.mendBook || (this.mendBook = new Map());
    let g = book.get(pid);
    if (!g) book.set(pid, (g = { n: 0 }));
    if ((g[key] ?? -1e9) > this.time) return;
    g[key] = this.time + MEND_GATE;
    g.n++;
    if (mendRoll(Math.round(this.time * 60), pid, key, g.n) >= Math.min(0.6, m.chance + (this.mods.mendPlus || 0))) return;
    const hp0 = p.hp, mp0 = p.mp || 0;
    if (m.hp) this.healPlayer(p.stats.maxHp * m.hp, false);
    if (m.mp && p.stats.maxMp > 0) p.mp = Math.min(p.stats.maxMp, mp0 + p.stats.maxMp * m.mp);
    const hp = Math.round(p.hp - hp0), mp = Math.round((p.mp || 0) - mp0);
    if (hp > 0 || mp > 0) this.emit('mend', { x: p.x, z: p.z, key, hp, mp });
  }

  healPlayer(amount, show) {
    const p = this.player;
    if (p.dead) return 0; // a fallen teammate's level-up waits until they are back up
    const before = p.hp;
    if (p.woundT > 0) amount *= 0.5; // (1.10.3) a grievous wound: half of every heal, an Oath's drain and a mend too
    p.hp = Math.min(p.stats.maxHp * (this.oathLeech(p) ? OATH.hpCap : 1), p.hp + amount); // (0.71.5) no higher than 49% under an Oath
    const healed = Math.round(p.hp - before);
    if (show && healed > 0) this.emit('heal', { x: p.x, z: p.z, amount: healed });
  }

  abilityUnlocked(slot) {
    if (!this.kit[slot]) return false; // (0.70) an empty borrowed slot
    if (this.player.possess) return ((this.player.keep && this.player.keep.statue && this.player.keep.statue.lvl) || 1) >= this.kit[slot].unlock; // (0.92) the Seraph's level
    if (this.kit[slot].treeLocked && !this.practice) return false; // (skills rework) on the tree: not learnt yet
    if (this.kit[slot].treeId && !this.kit[slot].treeLocked) return true; // (skills rework) learnt is open: the tab's job was the gate
    if (this.kit[slot].type === 'enl') return enlightOf(this.player) >= this.kit[slot].enlN || !!this.practice; // (1.75) opened by an Enlightenment, never lost again (the Practice Yard opens everything)
    // (1.91) the class's R, A, S and T come together with the First Job, taken at the instructor (never in the Weekly Echo: its build is fixed)
    if (JOB1.slots.includes(slot) && !this.player.job1 && !this.trial && !this.practice) return false;
    return this.player.level >= this.kit[slot].unlock || (slot === 'r' && this.mods.rUnlock);
  }

  /** (1.84) Each slot of the kit opens at its slot's level (SLOT_LEVELS): the bar fills row by row, as it reads. */
  slotLevels() {
    for (const k in SLOT_LEVELS) {
      const d = this.kit[k];
      if (d && d.unlock !== SLOT_LEVELS[k]) this.kit[k] = Object.assign({}, d, { unlock: SLOT_LEVELS[k] });
    }
  }

  /** Cooldown in seconds after ranks, augments and ability haste, before Overflow's floor. */
  rawCooldown(slot) {
    const p = this.player;
    const def = this.kit[slot];
    if (def.realCd) return def.cd * this.realCdMods(slot, def) * (this.twist === 'haste' ? 1 / 1.3 : 1); // (skills rework) as written: levels raise damage, not the pace
    return def.cd * cdBase(def) * (this.mods[slot + 'Cd'] ?? 1) * rankCd(p.ranks[slot]) * (100 / (100 + p.stats.haste)) * (this.twist === 'haste' ? 1 / 1.3 : 1); // (0.60) Haste; (1.32) a class skill by the rank it follows
  }

  /**
   * (skills rework) What may still change a rebuilt kit's cooldown: talents and the like on its short skills; nothing on
   * one of half a minute or more, which keeps its place on the 2-minute rotation (and a skill's level never changes it).
   */
  realCdMods(slot, def) {
    return def.cd >= 30 ? 1 : this.mods[slot + 'Cd'] ?? 1;
  }

  /** Overflow (0.43 for Warrior and Mage; every class since 0.50): the shortest any cooldown can be. */
  overflowFloor() {
    return CONFIG.CD_FLOOR;
  }

  /**
   * (1.32) The shortest THIS skill's cooldown can be: CD_FLOOR, or CD_SHARE of its own cooldown (after ranks, talents
   * and augments, before haste) if that is longer. A skill with a floor of its own keeps it ((1.16) the Windrunner's
   * roll: 0.5 s). Haste past the floor is not lost: it becomes damage (overflowMult).
   */
  cooldownFloor(slot) {
    const def = this.kit[slot];
    if (!def) return this.overflowFloor();
    if (def.cdFloor != null) return def.cdFloor;
    const own = def.realCd ? def.cd * this.realCdMods(slot, def) * (this.twist === 'haste' ? 1 / 1.3 : 1) : def.cd * cdBase(def) * (this.mods[slot + 'Cd'] ?? 1) * rankCd(this.player.ranks[slot]) * (this.twist === 'haste' ? 1 / 1.3 : 1);
    const form = this.player.form && FORMS[this.player.form.id];
    return Math.max(this.overflowFloor(), own * (def.cdShare ?? (form && form.cdShare) ?? CONFIG.CD_SHARE)); // (a skill, or a form, may set its own share)
  }

  /** Cooldown in seconds after ranks, augments and ability haste. */
  /**
   * (1.74.35) Ko Ko: "skills should give percentage max cooldown reduction rather than fixed second reduced to prevent
   * cases where the skill becomes effectively 0 seconds (this happens very easily with shadowdancer's d skill)". A
   * give-back written as `secs` (seconds off the skill's own cooldown, at no haste) now takes that share of its full
   * cooldown as it stands: Hanging Blades (9 s) given back 2 s loses 22% of what it takes now, 0.7 s once haste has it
   * at 3 s, where before it lost 2 of its 3. A skill with no cooldown of its own to measure keeps the seconds.
   */
  cdShave(slot, secs, p = this.player) {
    if (!p || !p.cd || !(p.cd[slot] > 0) || !(secs > 0)) return;
    const def = this.kit && this.kit[slot], base = def && def.cd > 0 ? def.cd : 0;
    let cut = secs;
    if (base) { let now = 0; try { now = this.abilityCooldown(slot); } catch { now = 0; } if (now > 0) cut = Math.min(1, secs / base) * now; }
    p.cd[slot] = Math.max(0, p.cd[slot] - cut);
  }

  abilityCooldown(slot) {
    const raw = this.rawCooldown(slot);
    const floor = this.cooldownFloor(slot);
    return floor > 0 && this.kit[slot].cd > floor ? Math.max(floor, raw) : raw;
  }

  /**
   * Overflow (0.43): haste that would take a cooldown below the floor is not lost, it becomes
   * damage. A cooldown that would be 0.25 s stays at 1 s and the ability hits 4 times as hard.
   * (0.50) Skills that deal no damage get a stronger effect instead: Evasive Roll's attack speed,
   * Nightstep's empower, Skirmish Step's quick shots (see the dash's end in stepPlayer).
   */
  overflowMult(slot) {
    const floor = this.cooldownFloor(slot); // (1.32) the skill's own floor: what haste could not take off the cooldown, the hit gets
    if (!(floor > 0) || !(this.kit[slot].cd > floor)) return 1;
    const raw = this.rawCooldown(slot);
    return raw < floor ? floor / raw : 1;
  }

  /**
   * (1.32) Overflow for a skill's buff (Evasive Roll's attack speed, Nightstep's empower): as it was before skills had
   * floors of their own, measured from CD_FLOOR. A hit can be five times as hard; an attack-speed buff must not be.
   */
  overflowBuff(slot) {
    const def = this.kit[slot];
    const floor = def && def.cdFloor != null ? def.cdFloor : this.overflowFloor();
    if (!def || !(floor > 0) || !(def.cd > floor)) return 1;
    const raw = this.rawCooldown(slot);
    return raw < floor ? floor / raw : 1;
  }

  /** Weight of Iron's share of armor (Bulwark), more while Hold the Line holds with Bastion Plate (0.61.5). */
  ironWeightNow() {
    const m = this.mods;
    return m.ironWeight * (1 + (this.player.bastionT > 0 ? m.bastionIron || 0 : 0));
  }

  /** (0.62.1) Three quarters of `n` Wishdust, rounded by chance so small amounts still come in on average. */
  keptRate(n) {
    const x = n * KEPT_RATE;
    const whole = Math.floor(x);
    return whole + (this.rng() < x - whole ? 1 : 0);
  }

  /** A damage streak (0.61.5): `per` more damage for each stack, up to `max` stacks, for `dur` seconds from the last. */
  addSurge(per, max, dur) {
    const p = this.player;
    p.surgeN = Math.min(max, (p.surgeT > 0 ? p.surgeN || 0 : 0) + 1);
    p.surgePer = per;
    p.surgeT = dur;
  }

  abilityDamage(slot, bare = false) {
    const p = this.player;
    let s = p.stats;
    // Weight of Iron (Bulwark, 0.43): armor counts toward ability damage
    if (this.mods.ironWeight > 0) s = Object.assign({}, s, { ad: s.ad + s.armor * this.ironWeightNow() });
    const def = this.kit[slot];
    if (!def || typeof def.dmg !== 'function') return 0; // (1.35) a passive deals none of its own
    // (0.70.5) a borrowed skill grows with your main skill: Q's rank, and what talents and augments give Q
    // (1.32) a class skill (Z, C) grows with the rank of the skill it follows (rankOf)
    const rank = def.borrowed ? p.ranks.q || 1 : def.fifth || def.lib ? CONFIG.MAX_RANK : p.ranks[slot] || 1; // (skills rework) every skill its own level (the 5th Job's has one: given whole)
    const main = def.borrowed ? this.mods.qDmg ?? 1 : 1;
    const base = (this.recasting || 1) * (this.charging ? this.charging.mult : 1) * (this.verdictCast > 0 ? this.verdictCast : 1) * def.dmg(s, p.level) * (this.mods[slot + 'Dmg'] ?? 1) * main * rankDmg(rank) * this.overflowMult(slot);
    if (bare || !this.castTimes) return base;
    return base * (1 + castPay(p.spec) * this.castTimeOf(slot, true)) * (CAST_BALANCE[p.spec] || 1); // (16 Dec) retain Deadeye's existing damage while removing its duplicate cast bar
  }

  /**
   * A skill's damage taken apart for its tooltip (0.52): the formula's own parts (a flat amount, an
   * amount per level, a share of attack damage, and for Deadeye your attacks per second), then each
   * multiplier on top, ending at the number abilityDamage gives times class power (what lands on an
   * enemy of your level, before crits and Steady Breath or Ambush). Every skill formula in the game has
   * that shape; one that did not would come back with `exact: false` and only its total shown.
   */
  abilityBreakdown(slot) {
    const p = this.player, def = this.kit[slot], m = this.mods;
    const s = p.stats;
    const iron = m.ironWeight > 0 ? s.armor * this.ironWeightNow() : 0;
    const f = (ad, lvl, as) => def.dmg(Object.assign({}, s, { ad, as }), lvl);
    const flat = f(0, 0, 1), perLevel = f(0, 1, 1) - flat, adRatio = f(1, 0, 1) - flat;
    const asScales = Math.abs(f(1, 0, 2) / Math.max(1e-9, f(1, 0, 1)) - 2) < 1e-6;
    const ad = s.ad + iron;
    const formula = (flat + perLevel * p.level + adRatio * ad) * (asScales ? Math.max(1, s.as || 1) : 1);
    const real = def.dmg(Object.assign({}, s, { ad }), p.level);
    // (2.6.3) Ko Ko: "all skills should have dmg calculations shown". The class skills (Z X C) and the 5th Job's showed
    // none: they have no talent multiplier of their own (undefined, so NaN), and their level is another's (abilityDamage's
    // rules, here the same: a borrowed skill grows with Q, the 5th Job's comes whole)
    const rankLv = def.borrowed ? p.ranks.q || 1 : def.fifth || def.lib ? CONFIG.MAX_RANK : p.ranks[slot] || 1;
    const rank = rankDmg(rankLv);
    const mods = (m[slot + 'Dmg'] ?? 1) * (def.borrowed ? m.qDmg ?? 1 : 1);
    const cast = this.castTimes ? (1 + castPay(p.spec) * this.castTimeOf(slot, true)) * (CAST_BALANCE[p.spec] || 1) : 1;
    const over = this.overflowMult(slot);
    const power = BOOK_SOURCES.has(slot) ? bookPower(this.cls, SPECS[p.spec] && SPECS[p.spec].cls === this.cls ? p.spec : null, p.level, this.trial ? 0 : eternalShare(p.equipped), p.stats.hasteSteady ?? p.stats.haste) : classPower(this.cls, SPECS[p.spec] && SPECS[p.spec].cls === this.cls ? p.spec : null, p.level, this.trial ? 0 : eternalShare(p.equipped), p.stats.hasteSteady ?? p.stats.haste); // (1.14) and the Eternal endgame
    // cooldown: base, talents and augments, rank, haste, and the 1 s floor
    const cdMods = m[slot + 'Cd'] ?? 1;
    const cdRank = rankCd(p.ranks[slot]); // (1.8) Beyond ranks are damage only
    return {
      flat, perLevel, adRatio, ad, iron, level: p.level, asScales, as: s.as, formula: real,
      exact: Math.abs(formula - real) <= Math.max(1e-6, Math.abs(real) * 1e-9),
      rank, rankLv, mods, over, power, cast, final: real * rank * mods * over * power * cast,
      crit: Math.min(100, s.crit), critMult: this.critMultiplier(),
      cd: { base: def.cd, mods: cdMods, rank: cdRank, haste: s.haste, raw: this.rawCooldown(slot), final: this.abilityCooldown(slot), floor: this.cooldownFloor(slot) },
    };
  }

  /** Damage every enemy in a cone in front of the hero (Cleave and its echo). */
  /**
   * (1.35) Masteries (the skills borrowed from other classes, on G and H) are not for pressing: Ko Ko, 9 December 2026,
   * "Make mastery skills passives or toggle so they are not needed to be pressed often, let players focus on their
   * class". One that is ready casts itself at the nearest enemy in its reach, unless its key switched that off. Two
   * kinds are left to the hand: one that moves you (a blink or a lunge behind an enemy: never taken out of your
   * hands), and the Blood Oath, which is a switch already.
   */
  masteryCast(p) {
    if (!p || p.dead || p.possess || p.castLock > 0 || p.dash || p.leap || p.hold || (this.map && this.map.safe)) return;
    for (const k of BORROW_SLOTS) {
      const def = this.kit[k];
      if (!def || def.passive || p.cd[k] > 0 || !masteryAutoKind(def) || (p.masteryAuto && p.masteryAuto[k] === false)) continue;
      const reach = (def.range || def.radius || 8) * 0.9;
      let best = null, bd = Infinity;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const de = dist(e.x, e.z, p.x, p.z) - e.radius;
        if (de <= reach && de < bd) { bd = de; best = e; }
      }
      if (!best) continue;
      // It fires from you without taking your hands: no turn, no pause in your stride, no break in your combo. (The
      // first version stopped a walking hero for 7 to 12 frames at every cast: measured, and not acceptable.)
      const facing = p.facing, lock = p.castLock, last = p.lastSlot, n0 = this.events.length;
      this.castAbility(k, best.x, best.z);
      p.facing = facing; p.castLock = lock; p.lastSlot = last;
      for (let i = n0; i < this.events.length; i++) if (this.events[i].type === 'cast' && this.events[i].slot === k) this.events[i].auto = true; // the body plays no cast of its own
      return; // one a step
    }
  }

  /**
   * (1.35.1) The slow of a class skill (Rising Cut, Groundbreaker, Pinning Shot, Scatter Shot, Frost Ring) or of a
   * skill of the book is a light one: it holds an enemy back, and that is all. It does not count as "slowed" for what
   * pays out on slowed enemies (the Eternal passive Guardbreaker). Measured on the boss bench in Eternal gear: with
   * those slows counting, a Berserker who pressed Rising Cut dealt 4.1 times what he did without it and a Samurai 6.6
   * times, while the three Rogue paths (whose class skills do not slow) gained nothing.
   * A slow is light while it is exactly what a light skill left; any other slow laid over it counts in full.
   */
  lightSlow(e) { e.lightSlow = e.slowT; e.lightSlowAt = this.time; }
  slowedHard(e) {
    if (!(e.slowT > 0)) return false;
    return !(e.lightSlow > 0 && Math.abs(e.slowT - (e.lightSlow - (this.time - e.lightSlowAt))) < 0.06);
  }

  /**
   * (1.34) One part of a shaped skill. part: { kind: 'line' | 'cone' | 'ring' | 'bolt', turn (radians from the aim),
   * from: 'aim' (the cursor's spot; else the hero), ahead / side (metres along and across the part's own line),
   * range, width, angle, radius, inner, speed, slow, slowDur, share, delay }.
   */
  shapePart(d) {
    const p = this.player, part = d.part;
    if (!p || p.dead) return;
    const dir = d.a + (part.turn || 0), cos = dCos(dir), sin = dSin(dir);
    let ox = part.from === 'aim' ? d.cx : p.x, oz = part.from === 'aim' ? d.cz : p.z;
    ox += cos * (part.ahead || 0) - sin * (part.side || 0);
    oz += sin * (part.ahead || 0) + cos * (part.side || 0);
    const slowIt = (e) => { if (part.slow > 0) { e.slowT = part.slowDur || 2; e.slow = Math.max(e.slow || 0, part.slow); this.lightSlow(e); } };
    const base = { slot: d.slot, move: d.first ? d.move || undefined : undefined, noMove: d.first ? undefined : true, part: true };
    if (part.kind === 'line') {
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const rx = e.x - ox, rz = e.z - oz, along = rx * cos + rz * sin;
        if (along < -e.radius || along > part.range + e.radius) continue;
        if (Math.abs(rz * cos - rx * sin) > part.width / 2 + e.radius) continue;
        slowIt(e);
        this.hitEnemy(e, d.dmg, { source: d.slot });
      }
      this.emit('cast', { ...base, fx: 'line', x: ox, z: oz, dir, range: part.range, width: part.width });
    } else if (part.kind === 'cone') {
      this.cleaveHit(dir, part.range, part.angle, d.dmg, d.slot, part);
      this.emit('cast', { ...base, fx: 'cone', x: p.x, z: p.z, dir, range: part.range, angle: part.angle });
    } else if (part.kind === 'ring') {
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const de = dist(e.x, e.z, ox, oz);
        if (de > part.radius + e.radius || (part.inner > 0 && de < part.inner - e.radius)) continue;
        slowIt(e);
        this.hitEnemy(e, d.dmg, { source: d.slot });
      }
      this.emit('cast', { ...base, fx: 'nova', x: ox, z: oz, radius: part.radius, inner: part.inner || 0 });
    } else if (part.kind === 'bolt') {
      const speed = part.speed || 40;
      this.projectiles.push({
        id: this.nextId++, owner: 'player', kind: 'bolt', slot: d.slot,
        x: ox + cos * 0.8, z: oz + sin * 0.8, px: ox, pz: oz, vx: cos * speed, vz: sin * speed, speed,
        radius: 0.5, dmg: d.dmg, splash: 0, splashMult: 0, bleed: 0, ice: !!part.ice,
        parryable: false, reflected: false, life: (part.range || 12) / speed, dead: false,
      });
      if (d.first || part.sound) this.emit('cast', { ...base, fx: 'bolt', x: ox, z: oz, dir });
    }
  }

  cleaveHit(dir, range, angle, dmg, slot = 'q', def = null) {
    const p = this.player;
    const m = this.mods;
    let hits = 0;
    const struck = [];
    const inCone = (e) => {
      if (e.dead || e.state === 'spawn') return false;
      if (this.castCaught && this.castCaught.has(e.id)) return true; // (1.74.17) it stood in it while it was cast
      const de = dist(e.x, e.z, p.x, p.z);
      if (de > range + e.radius) return false;
      const ae = dAtan2(e.z - p.z, e.x - p.x);
      return !(de > e.radius + 0.8 && Math.abs(angDiff(ae, dir)) > angle / 2 + 0.1);
    };
    const caught = this.enemies.filter(inCone);
    dmg *= this.momentum(slot === 'cleave' ? 'q' : slot, caught.length); // Momentum (Warrior)
    for (const e of caught) {
      if (slot === 'q' && m.qSunder > 0) {
        e.vulnT = 4;
        e.vuln = m.qSunder;
      }
      const slow = Math.max((def && def.slow) || 0, m[slot + 'Slow'] || 0);
      if (slow > 0) {
        e.slowT = (def && def.slowDur) || 2;
        e.slow = slow;
        if (def && def.rankOf) this.lightSlow(e); // (1.35.1) a class skill's
      }
      this.hitEnemy(e, dmg, { source: slot });
      hits++;
      if (def) struck.push(e);
    }
    if (struck.length) this.warriorStorm(struck);
    return hits;
  }

  /**
   * Hit everything around the hero (Fan of Knives, Whirlwind, each beat of a Berserker's spin).
   * `interrupt`: knock back / interrupt as the ability says (a spin only does it on its first beat).
   */
  novaHit(slot, def, dmg, radius, interrupt = true, storm = true) {
    const p = this.player;
    const m = this.mods;
    const pull = slot === 'w' && m.wPull;
    const bleed = (slot === 'w' ? m.wBleed : 0) || def.bleed || 0;
    const slow = (slot === 'w' ? m.wSlow : 0) || def.slow || 0;
    const knock = def.knockback || 0;
    const knockOn = interrupt;
    // Momentum (Warrior): more for every enemy caught after the first.
    let caught = 0;
    const held = (e) => !!(this.castCaught && this.castCaught.has(e.id)); // (1.74.17) it stood in it while it was cast
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && (held(e) || dist(e.x, e.z, p.x, p.z) <= radius + e.radius)) caught++;
    dmg *= this.momentum(slot, caught);
    let hits = 0;
    const struck = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const de = dist(e.x, e.z, p.x, p.z);
      if (de > radius + e.radius && !held(e)) continue;
      hits++;
      if (slot === 'w') struck.push(e);
      // Gravity Well: heavy enemies (never bosses) get dragged and stunned too.
      const heavy = e.def.heavy && !(pull && m.wPullHeavy && !e.def.boss);
      if (bleed > 0) {
        e.bleedT = 3;
        e.bleedDps = (p.stats.ad * bleed) / 3;
      }
      if (slow > 0) {
        e.slowT = def.slowDur || 3;
        e.slow = slow;
        if (def.rankOf) this.lightSlow(e); // (1.35.1) a class skill's
      }
      if (def.expose > 0) {
        // Death Lotus (Assassin): Exposed takes more from you, and every side of it is its back.
        e.exposedT = def.expose;
        e.exposedPid = this.cur.pid;
      }
      this.hitEnemy(e, dmg, { source: slot });
      if (this.breakNext && !e.dead) {
        if (e.def.boss) this.addPosture(e, 2, true);
        else this.stun(e, 1.5);
        e.vulnT = Math.max(e.vulnT, 4);
        e.vuln = Math.max(e.vuln || 0, 0.2);
      }
      if (slot === 'w' && m.wTaunt > 0 && !e.dead) {
        // The Warden's Call: whatever it hits fights you for a while.
        e.tauntPid = this.cur.pid;
        e.tauntT = m.wTaunt;
        e.tauntVuln = m.tauntVuln || 0; // Wardbreaker
      }
      if (m[slot + 'Stun'] > 0 && !e.dead && !heavy) this.stun(e, m[slot + 'Stun']);
      if (def.borrowed && def.stun > 0 && !e.dead) {
        // (0.70) Glacier Slam: frozen solid (a boss staggers instead)
        if (e.def.boss) this.addPosture(e, 2, false);
        else this.stun(e, def.stun);
        if (def.freeze && m.frostMax > 0 && !e.dead) this.addFrost(e, 2);
      }
      if (e.dead || heavy || !interrupt || !(knock || def.interrupt)) continue;
      if (!knock) {
        // (a Berserker's spin: no push, but its first beat interrupts)
      } else if (pull) {
        // Drag it to just in front of you (knockback slows at 9/s, so speed = 9 x distance).
        const gap = Math.max(0, de - (e.radius + p.radius + 0.4));
        const de1 = Math.max(de, 0.01);
        e.kx = ((p.x - e.x) / de1) * gap * 9;
        e.kz = ((p.z - e.z) / de1) * gap * 9;
      } else {
        const k = knock / Math.max(de, 0.4);
        e.kx = (e.x - p.x) * k;
        e.kz = (e.z - p.z) * k;
      }
      if (e.state === 'windup' || e.state === 'chase') {
        this.removeTelegraph(e);
        e.state = 'recover';
        e.t = 0.6;
        e.cue = 0;
      }
    }
    if (storm) this.warriorStorm(struck);
    this.breakNext = false;
    return hits;
  }

  /** Momentum (Warrior): Cleave and Whirlwind deal more for every enemy they catch after the first. */
  momentum(slot, n) {
    const ps = CLASSES[this.cls].passive;
    if (!ps || !ps.momentum || (slot !== 'q' && slot !== 'w') || n < 2) return 1;
    return 1 + Math.min(ps.momentumMax, ps.momentum * (n - 1));
  }

  /** Stormcaller (Warrior): lightning on every enemy a Cleave or Whirlwind hit, up to 6. */
  warriorStorm(list) {
    if (!this.mods.stormcaller || this.cls !== 'warrior') return;
    const p = this.player;
    let n = 0;
    for (const e of list) {
      if (e.dead || n >= 6) continue;
      n++;
      this.emit('lightning', { x: e.x, z: e.z, small: true });
      this.hitEnemy(e, p.stats.ad * 0.6 * this.pot('stormcaller'), { source: 'storm', canCrit: false });
    }
  }

  /** Warrior passive: every enemy Cleave or Whirlwind hits takes time off the other cooldowns. */
  battleRhythm(slot, hits) {
    const ps = CLASSES[this.cls].passive;
    if (!ps || !ps.rhythm || !hits) return;
    const p = this.player;
    const cut = Math.min(ps.rhythmMax, ps.rhythm * hits);
    for (const k of ['q', 'w', 'e', 'r']) if (k !== slot && p.cd[k] > 0) this.cdShave(k, cut);
  }

  /** A Shadowdancer afterimage (one from Nightstep, one from Last Rites with Crowd of One). */
  addShadow(src, x, z, facing) {
    const pid = this.cur.pid;
    this.shadows = this.shadows.filter((s) => !(s.pid === pid && s.src === src));
    const dur = this.mods.shadowDur || 5;
    this.shadows.push({ id: this.nextId++, pid, src, x, z, t: dur, dur, facing, cls: this.cls, throwT: 0 });
  }

  /**
   * Most burn stacks an enemy can carry: 50, plus ten for every 120 ability haste with Searing (0.43;
   * tenfold, 0.56.3: talents and gear still name the old numbers, CONFIG.BURN scales them).
   */
  burnCap() {
    const m = this.mods;
    return CONFIG.BURN.cap * ((m.burnMax || 5) + (m.burnHaste > 0 ? (this.player.level >= 100 ? 2 : this.player.level >= 75 ? 1 : 0) : 0)); // (gear rework) haste is gone: Searing's more stacks come with level (what a hero's haste gave them there)
  }

  /**
   * Pyromancer burns: stacks (up to burnCap) that all renew when a new one lands. `stacks` is as talents
   * and gear name it (CONFIG.BURN.add times that many land); `exact` for a burn passed on whole (Wildfire).
   */
  addBurn(e, stacks, exact = false) {
    const m = this.mods;
    if (!(m.burnPerStack > 0) || e.dead) return;
    const p = this.player;
    // Like an ability: spell power plus a bit per level, and it grows with Fire Bolt's rank.
    const per = CONFIG.BURN.dmg * (p.stats.ad * m.burnPerStack + p.level * (m.burnPerLevel || 0)) * (m.burnMult || 1) * rankDmg(p.ranks.q);
    const live = e.burnT > 0;
    const cap = this.burnCap();
    e.burnStacks = Math.min(cap, (live ? e.burnStacks : 0) + (exact ? stacks : stacks * CONFIG.BURN.add));
    e.burnCap = cap; // (the roar is measured against it, and the health bar shows it)
    e.burnDps = Math.max(live ? e.burnDps : 0, per);
    e.burnT = m.burnTime || 4;
    e.burnPid = this.cur.pid;
    if (!live) e.burnAcc = 0;
  }

  /**
   * (1.24) Cinder Sage: Wildfire. An enemy burning at its cap erupts every 2 seconds in a nova of fire: everything
   * within 4.5 m is hit for 3 ticks of that burn and catches 6 burns (3 lands of 2), so a fire at its height spreads.
   */
  wildfire(e, tick) {
    if (this.mods.job !== 'pyromancer') return;
    e.wildT = (e.wildT || 0) + 0.5;
    if (e.wildT < 2) return;
    e.wildT = 0;
    const R = 4.5;
    for (const o of this.enemies) {
      if (o.dead || o.state === 'spawn' || dist(o.x, o.z, e.x, e.z) > R + o.radius) continue;
      this.hitEnemy(o, tick * 3, { source: 'burn', job: true, canCrit: !!this.mods.burnCrit });
      if (!o.dead && o !== e) this.addBurn(o, 3);
    }
    this.emit('jobFx', { kind: 'wildfire', x: e.x, z: e.z, r: R, hero: this.cur.pid });
  }

  /**
   * Hoarfrost (Frostbinder): stacks that last 5 seconds (each new one renews them). At frostMax the
   * enemy Shatters: heavy damage, a freeze (bosses turn Brittle instead), and shards that give
   * Hoarfrost to enemies nearby, which can set off a chain through a pack.
   */
  addFrost(e, n, depth = 0) {
    const m = this.mods;
    if (!(m.frostMax > 0) || e.dead || e.state === 'spawn' || e.frostLock > 0) return;
    e.frostStacks = (e.frostT > 0 ? e.frostStacks : 0) + n;
    e.frostT = 5;
    if (e.frostStacks >= m.frostMax) this.shatterFrost(e, depth);
  }

  shatterFrost(e, depth = 0) {
    if (e.trove) this.troveShatter(e); // (1.74) the ice round a glacier blade
    const m = this.mods;
    const p = this.player;
    e.frostStacks = 0;
    e.frostT = 0;
    // a moment before it can build Hoarfrost again (Deep Winter, 0.43: shorter with ability haste, never under 0.3 s)
    e.frostLock = m.frostHaste ? 0.6 : 1.5; // (gear rework) haste is gone: the lock a hero's haste used to make it (about 150)
    const ow = this.perkOf();
    const dmg = (1.7 * p.stats.ad + 40 + 10 * p.level) * rankDmg(p.ranks.q) * (m.frostDmg || 1) * (ow && ow.shatter ? ow.shatter : 1); // (0.70) Blood Oath
    // Shards fly further as Ice Bolt grows (0.28): 3 m, plus half a metre a rank.
    const reach = (m.frostReach || 3) + 0.5 * ((p.ranks.q || 1) - 1);
    this.emit('frostShatter', { id: e.id, x: e.x, z: e.z, radius: reach });
    if (m.shatterSurge > 0) this.addSurge(m.shatterSurge, 5, 6); // Rimeguard Mantle (0.61.5)
    this.hitEnemy(e, dmg, { source: 'shatter' });
    if (!e.dead) {
      if (e.def.boss) {
        e.vulnT = Math.max(e.vulnT, 4);
        e.vuln = Math.max(e.vuln || 0, m.brittle || 0.15);
        e.brittle = true;
      } else if (!(e.freezeWait > 0)) {
        // the freeze has its own wait, so a fast Shatter chain never keeps anything frozen for good
        const fz = (e.def.heavy ? 0.4 : 1) * (m.frostFreeze || 1);
        this.stun(e, fz);
        e.freezeWait = fz + 1;
      }
    }
    if (m.shatterChain && depth === 0) {
      // Rimeheart: each Shatter also Shatters the nearest other enemy within 6 m.
      let o = null, od = 6;
      for (const x of this.enemies) {
        if (x === e || x.dead || x.state === 'spawn') continue;
        const dx = dist(x.x, x.z, e.x, e.z) - x.radius;
        if (dx < od) { od = dx; o = x; }
      }
      if (o) this.shatterFrost(o, 1);
    }
    if (depth >= 3) return; // a chain stops after a few jumps
    for (const o of this.enemies) {
      if (o === e || o.dead || o.state === 'spawn') continue;
      if (dist(o.x, o.z, e.x, e.z) > reach + o.radius) continue;
      this.addFrost(o, 2, depth + 1);
    }
  }

  /** Starwake: homing motes from where the Mage lands, one per enemy while there are enough. */
  fireMotes(ds) {
    const p = this.player;
    const mo = ds.motes;
    const count = mo.count + (this.mods.eMotes || 0);
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= mo.range + e.radius)
      .sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z));
    if (!near.length) return;
    for (let i = 0; i < count; i++) {
      const t = near[i % near.length];
      const a = dAtan2(t.z - p.z, t.x - p.x) + (i - (count - 1) / 2) * 0.5; // fan out, then curve in
      this.projectiles.push({
        id: this.nextId++, owner: 'player', kind: 'mote', slot: ds.slot, pid: this.cur.pid, targetId: t.id,
        x: p.x + dCos(a) * 0.6, z: p.z + dSin(a) * 0.6, px: p.x, pz: p.z,
        vx: dCos(a) * mo.speed, vz: dSin(a) * mo.speed, speed: mo.speed,
        radius: 0.4, dmg: ds.dmg, parryable: false, reflected: false, life: 1.6, dead: false,
      });
    }
    this.emit('motes', { x: p.x, z: p.z, count });
  }

  /** Rimewalls: stand, then shatter, freezing what is beside them. */
  stepWalls(dt) {
    if (!this.walls.length) return;
    for (const wl of this.walls) {
      wl.t -= dt;
      if (wl.t > 0) continue;
      wl.done = true;
      this.obstacles = this.obstacles.filter((o) => o !== wl.ob);
      const h = this.heroByPid(wl.pid);
      if (!h) continue;
      this.as(h, () => {
        const m = this.mods;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || this.wallDist(wl, e.x, e.z) > 1.8 + e.radius) continue;
          e.slowT = 2;
          e.slow = 0.5;
          if (m.chillWeak > 0) e.chillWeak = Math.max(e.chillWeak || 0, m.chillWeak);
          this.hitEnemy(e, wl.dmg, { source: wl.slot || 'r' });
          if (e.dead) continue;
          if (m.frostMax > 0) this.addFrost(e, 3);
          if (e.dead) continue;
          if (e.def.boss) this.addPosture(e, 1, false);
          else this.stun(e, wl.stun);
        }
        this.emit('wallShatter', { x: wl.x, z: wl.z, rot: wl.rot, hw: wl.hw });
      });
    }
    this.walls = this.walls.filter((wl) => !wl.done);
  }

  /** Distance from a point to a Rimewall's box (0 inside it). */
  wallDist(wl, x, z) {
    const c = dCos(wl.rot), s = dSin(wl.rot);
    const dx = x - wl.x, dz = z - wl.z;
    const lx = dx * c + dz * s, lz = -dx * s + dz * c;
    return dHypot(Math.max(0, Math.abs(lx) - wl.hw), Math.max(0, Math.abs(lz) - wl.hd));
  }

  stepShadows(dt) {
    if (!this.shadows.length) return;
    for (const s of this.shadows) {
      s.t -= dt;
      if (s.throwT > 0) s.throwT -= dt;
      if (s.t <= 0 && !s.faded) {
        // (1.74.38) Mirror Veil: a shadow fading bursts into starglass
        s.faded = true;
        const h = this.heroByPid(s.pid);
        if (h) this.as(h, () => {
          if (!this.mods.shadowFade || this.player.dead) return;
          const d = this.abilityDamage('q');
          for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, s.x, s.z) <= 3 + e.radius) this.hitEnemy(e, d, { source: 'q' });
          this.emit('jobFx', { kind: 'steelPetals', x: s.x, z: s.z, r: 3, hero: s.pid });
        });
      }
    }
    this.shadows = this.shadows.filter((s) => s.t > 0);
  }

  /**
   * (0.81.3) Umbra Gemina (and the shades of Echo Caster and Mirror Blade): a twin shadow walks at your
   * shoulder for as long as the borrowing is slotted, so you can see where its copies come from.
   */
  stepShade(dt) {
    const p = this.player, m = this.mods;
    if (p.shadeAt && p.shadeAt.spinT > 0) p.shadeAt.spinT -= dt;
    if (p.shadeSpin) {
      // (0.95) the shade's own Whirlwind, beat for beat with yours
      const ss = p.shadeSpin;
      ss.next -= dt;
      if (ss.next <= 0) {
        ss.next += ss.tick;
        // (0.96) exactly yours: the same reach (Crimson Reach too), the same throw and interrupt, from where it stands
        const cx = p.shadeAt ? p.shadeAt.x : p.x, cz = p.shadeAt ? p.shadeAt.z : p.z;
        const R = ss.radius * (ss.slot === 'w' ? CONFIG.CRESCENT.grow[this.bloodReach()] : 1);
        this.fromShade(() => this.novaHit(ss.slot, this.kit[ss.slot], ss.dmg, R, ss.first, ss.first));
        ss.first = false;
        if (p.shadeAt) p.shadeAt.spinT = ss.tick + 0.05;
        this.emit('shadowSpin', { x: cx, z: cz, radius: R });
        if (--ss.left <= 0 || p.dead) p.shadeSpin = null;
      }
    }
    if (!(m.shadeEcho > 0 || m.echoQ > 0 || m.shadeCast > 0)) {
      if (p.shadeAt) p.shadeAt = null;
      return;
    }
    const a = p.facing + Math.PI * 0.72; // behind you, to one side
    const tx = p.x + dCos(a) * 1.5, tz = p.z + dSin(a) * 1.5;
    if (p.shadeAt && p.shadeAt.act) {
      // (0.96) its own dash or leap, the length of yours
      const s = p.shadeAt, A = s.act;
      A.t += dt;
      const k = Math.min(1, A.t / Math.max(0.05, A.dur));
      s.x = Math.round((A.sx + (A.ex - A.sx) * k) * 1000) / 1000;
      s.z = Math.round((A.sz + (A.ez - A.sz) * k) * 1000) / 1000;
      s.y = A.kind === 'leap' ? Math.round(dSin(Math.PI * k) * 5.5 * 100) / 100 : 0;
      s.moving = true;
      if (A.kind === 'dash' && A.dmg > 0) {
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || A.hit.includes(e.id) || dist(e.x, e.z, s.x, s.z) > A.w + e.radius) continue;
          A.hit.push(e.id);
          this.hitEnemy(e, A.dmg, { source: A.slot });
        }
      }
      if (k >= 1) {
        if (A.kind === 'leap') {
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || dist(e.x, e.z, s.x, s.z) > A.r + e.radius) continue;
            this.hitEnemy(e, A.dmg, { source: A.slot });
            if (!e.dead && A.stun) e.def.boss ? this.addPosture(e, 1, false) : this.stun(e, A.stun);
          }
          this.emit('impact', { x: s.x, z: s.z, radius: A.r, kind: 'aftershock', shade: true });
        }
        s.act = null;
        s.y = 0;
      }
      return;
    }
    if (!p.shadeAt || dist(p.shadeAt.x, p.shadeAt.z, p.x, p.z) > 8) p.shadeAt = { x: tx, z: tz, facing: p.facing, atk: 0, moving: false };
    const s = p.shadeAt;
    const k = Math.min(1, dt * 8);
    const nx = s.x + (tx - s.x) * k, nz = s.z + (tz - s.z) * k;
    s.moving = dist(nx, nz, s.x, s.z) > 0.6 * dt;
    s.x = Math.round(nx * 1000) / 1000;
    s.z = Math.round(nz * 1000) / 1000;
    if (this.ticks - (s.atk || 0) > 20) s.facing = p.facing;
  }

  /** (0.81.3) Ember Clones in flight: to their target, a strike and a burn, then on to the next. */
  stepFireClones(dt) {
    const p = this.player;
    if (!p.fireClones || !p.fireClones.length) return;
    for (const c of p.fireClones) {
      c.px = c.x;
      c.pz = c.z;
      c.life -= dt;
      if (c.hitT > 0) c.hitT -= dt;
      if (c.wait > 0) {
        c.wait -= dt;
        continue;
      }
      let t = c.targetId != null ? this.enemyById(c.targetId) : null;
      if (!t || t.dead) {
        t = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, c.x, c.z) <= c.seek + e.radius && e.id !== c.last).sort((u, v) => dist(u.x, u.z, c.x, c.z) - dist(v.x, v.z, c.x, c.z))[0]
          || this.enemies.find((e) => !e.dead && e.state !== 'spawn' && e.id === c.last && dist(e.x, e.z, c.x, c.z) <= c.seek + e.radius) || null;
        c.targetId = t ? t.id : null;
      }
      if (!t) {
        // nothing left to strike: back to you, and out
        if (dist(c.x, c.z, p.x, p.z) < 1 || c.strikes <= 0) c.life = 0;
        else this.cloneFly(c, p.x, p.z, dt);
        continue;
      }
      const reach = t.radius + 0.9;
      if (dist(c.x, c.z, t.x, t.z) > reach) {
        this.cloneFly(c, t.x, t.z, dt);
        continue;
      }
      // a strike
      c.facing = dAtan2(t.z - c.z, t.x - c.x);
      c.hitT = 0.25;
      c.strikes--;
      this.hitEnemy(t, c.dmg, { source: c.slot });
      if (!t.dead) this.addBurn(t, c.burn);
      this.emit('cloneStrike', { id: c.id, x: c.x, z: c.z, tx: t.x, tz: t.z, last: c.strikes <= 0 });
      if (c.strikes <= 0) {
        for (const o of this.enemies) {
          if (o.dead || o.state === 'spawn' || dist(o.x, o.z, t.x, t.z) > c.burst + o.radius) continue;
          this.hitEnemy(o, c.dmg, { source: c.slot });
          if (!o.dead) this.addBurn(o, c.burn);
        }
        this.emit('burst', { x: t.x, z: t.z, radius: c.burst, color: 0xff7a2a });
        c.life = 0;
        continue;
      }
      c.last = t.id;
      c.targetId = null; // on to the next
      c.wait = 0.1;
    }
    p.fireClones = p.fireClones.filter((c) => c.life > 0);
  }
  cloneFly(c, x, z, dt) {
    const a = dAtan2(z - c.z, x - c.x);
    const d = dist(c.x, c.z, x, z);
    const step = Math.min(d, c.speed * dt);
    c.x += dCos(a) * step;
    c.z += dSin(a) * step;
    c.facing = a;
  }

  /** (0.81.3) Where the Rime Halo stands: round you, and round each of your Shadows. */
  rimeCenters(h = this.cur) {
    const p = h.player;
    return [{ x: p.x, z: p.z }].concat(this.shadows.filter((s) => s.pid === h.pid).map((s) => ({ x: s.x, z: s.z })));
  }
  stepRime(dt) {
    const p = this.player;
    if (!(p.rimeT > 0)) return;
    p.rimeT -= dt;
    p.rimeAcc = (p.rimeAcc || 0) + dt;
    if (p.rimeAcc < p.rimeTick || p.dead) return;
    p.rimeAcc -= p.rimeTick;
    const hit = new Set();
    for (const c of this.rimeCenters()) {
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || hit.has(e) || dist(e.x, e.z, c.x, c.z) > p.rimeR + e.radius) continue;
        hit.add(e);
        this.hitEnemy(e, p.rimeDmg, { source: p.rimeSlot || 'd' });
        if (!e.dead) this.addFrost(e, p.rimeFrost || 1);
      }
    }
  }

  /** Starglass Kunai: flies straight and stops in the first enemy; a second kunai of the same throw deals less. */
  stepKunai(pr, dt) {
    pr.px = pr.x;
    pr.pz = pr.z;
    if (pr.targetId != null) {
      // Follows its target (aimed at the enemy nearest the cursor when thrown).
      const t = this.enemyById(pr.targetId);
      if (t && !t.dead) {
        const d = dist(t.x, t.z, pr.x, pr.z);
        if (d > 0.05) {
          pr.vx = ((t.x - pr.x) / d) * pr.speed;
          pr.vz = ((t.z - pr.z) / d) * pr.speed;
        }
      } else pr.targetId = null;
    }
    pr.x += pr.vx * dt;
    pr.z += pr.vz * dt;
    pr.life -= dt;
    if (pr.life <= 0 || dHypot(pr.x, pr.z) > this.radius + 4) {
      pr.dead = true;
      return;
    }
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if (pr.struck && pr.struck.has(e.id)) continue; // (already through this one)
      if (dist(pr.x, pr.z, e.x, e.z) > pr.radius + e.radius) continue;
      // a kunai stops in the first thing it hits; (1.3.2) a Long Kunai flies on through, up to `pierce` of them
      if (pr.struck) {
        pr.struck.add(e.id);
        if (pr.struck.size >= pr.pierce) pr.dead = true;
        if (pr.targetId === e.id) pr.targetId = null; // through its mark: on in a straight line
      } else pr.dead = true;
      const again = pr.group.hit.has(e.id);
      pr.group.hit.add(e.id);
      if (pr.slow > 0) {
        e.slowT = 3;
        e.slow = pr.slow;
        if (this.kit[pr.slot] && this.kit[pr.slot].rankOf) this.lightSlow(e); // (1.35.1) a class skill's
      }
      this.hitEnemy(e, pr.dmg * (again ? pr.repeat : 1), { source: pr.slot || 'w' });
      if (pr.mark > 0 && !e.dead) {
        // (0.70) Long Kunai: Marked, it takes more from everyone
        e.vulnT = Math.max(e.vulnT || 0, 5);
        e.vuln = Math.max(e.vuln || 0, pr.mark);
        this.emit('mark', { id: e.id, x: e.x, z: e.z });
      }
      return;
    }
  }

  /** Second Death: the mark goes off and the target takes a share of what it took meanwhile. */
  popMark(e) {
    const h = this.heroByPid(e.markPid);
    const amount = e.markAcc * e.markPct;
    e.markT = 0;
    e.markAcc = 0;
    if (!h || amount < 1 || e.dead) return;
    this.as(h, () => {
      this.emit('markPop', { id: e.id, x: e.x, z: e.z, amount: Math.round(amount) });
      this.hitEnemy(e, amount, { raw: true, canCrit: false, source: 'mark' });
      if (this.mods.markLeap > 0) {
        // (1.74.38) Deeper Shadow: half of the burst leaps to the enemy nearest
        const o = this.enemies.filter((n) => n !== e && !n.dead && n.state !== 'spawn' && dist(n.x, n.z, e.x, e.z) <= 8 + n.radius).sort((u, v) => dist(u.x, u.z, e.x, e.z) - dist(v.x, v.z, e.x, e.z) || u.id - v.id)[0];
        if (o) { this.hitEnemy(o, amount * this.mods.markLeap, { raw: true, canCrit: false, source: 'mark' }); this.emit('jobFx', { kind: 'shardMark', x: e.x, z: e.z, pts: [[Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10]], hero: this.cur.pid }); }
      }
    });
  }

  /** Frozen Orb: drift toward the target point, chilling and cutting what it passes, then shatter. */
  stepOrb(pr, dt) {
    pr.px = pr.x;
    pr.pz = pr.z;
    const len = Math.min(pr.speed * dt, Math.max(0, pr.left));
    pr.x += (pr.vx / pr.speed) * len;
    pr.z += (pr.vz / pr.speed) * len;
    pr.left -= len;
    pr.next -= dt;
    if (pr.next <= 0) {
      pr.next += pr.tick;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        if (dist(e.x, e.z, pr.x, pr.z) > pr.aura + e.radius) continue;
        if (!(e.slowT > 0 && e.slow > pr.chill)) {
          e.slow = pr.chill;
          e.slowT = Math.max(e.slowT || 0, 1);
        }
        if (this.mods.chillWeak > 0) e.chillWeak = Math.max(e.chillWeak || 0, this.mods.chillWeak);
        this.hitEnemy(e, pr.dmg * pr.shard, { source: 'w' });
        if (this.mods.orbFrost > 0 && pr.ticks % 2 === 0 && !e.dead) this.addFrost(e, this.mods.orbFrost);
      }
      pr.ticks = (pr.ticks || 0) + 1;
      this.emit('orbTick', { x: pr.x, z: pr.z, radius: pr.aura });
    }
    if (pr.left <= 0) this.shatterOrb(pr);
  }

  shatterOrb(pr) {
    if (pr.dead) return;
    pr.dead = true;
    const m = this.mods;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.x, e.z, pr.x, pr.z) > pr.burst + e.radius) continue;
      e.slowT = pr.slowDur;
      e.slow = pr.slow;
      if (m.chillWeak > 0) e.chillWeak = Math.max(e.chillWeak || 0, m.chillWeak);
      this.hitEnemy(e, pr.dmg, { source: 'w' });
      if (m.orbFrost > 0 && !e.dead) this.addFrost(e, Math.max(2, m.orbBurstFrost || 0)); // (Winter's Loop: 3)
      if (e.dead || e.def.heavy) continue;
      if (m.wStun > 0) this.stun(e, m.wStun);
      else if (e.state === 'windup' || e.state === 'chase') {
        this.removeTelegraph(e);
        e.state = 'recover';
        e.t = 0.6;
        e.cue = 0;
      }
    }
    this.emit('shatter', { x: pr.x, z: pr.z, radius: pr.burst });
    if (m.job === 'frostbinder' && !pr.shade) {
      // (1.74.38) Rimewarden: Shattering Orb, shards at up to six enemies round it
      const near = this.job3Near(pr.x, pr.z, pr.burst + 7).filter((e) => dist(e.x, e.z, pr.x, pr.z) > pr.burst + e.radius).slice(0, 6); // (beyond the burst, up to 7 m further)
      for (const e of near) { this.hitEnemy(e, pr.dmg * 0.5, { source: 'w', job: true }); if (!e.dead) this.addFrost(e, 2); }
      if (near.length) this.job3Fx('orbShards', { x: pr.x, z: pr.z, pts: near.map((e) => [Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]) });
    }
  }

  /** The living enemy nearest a point, within `pick` of it and within `reach` of the hero. */
  /**
   * (1.74.15) Ko Ko: "It should be enemies near cursor first, then enemies near the player if no enemies near cursor."
   * Which enemy a skill aimed at (x, z) means: of the enemies within `pick` of that point, the nearest one in `reach`;
   * if there are enemies there but none in reach, none (the skill goes toward the point, or says no enemy is in reach,
   * as each does with no target); only when no enemy is near the point at all, the nearest within `around` of the hero
   * (and in `aroundReach`). Before, an enemy under the cursor but out of reach was passed over for the one nearest you.
   */
  foeFor(x, z, pick, reach, around = reach, aroundReach = reach) {
    const t = this.enemyNear(x, z, pick, reach);
    if (t) return t;
    if (this.enemyNear(x, z, pick, Infinity)) return null;
    const p = this.player;
    return this.enemyNear(p.x, p.z, around, aroundReach);
  }

  enemyNear(x, z, pick, reach) {
    const p = this.player;
    let best = null;
    let bestD = pick;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.x, e.z, p.x, p.z) - e.radius > reach) continue;
      const d = dist(e.x, e.z, x, z) - e.radius;
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  /** One heavy single-target hit (Mercy Stroke, Last Rites). */
  strike(target, slot, dmg) {
    const p = this.player;
    const def = this.kit[slot];
    const toHero = dAtan2(p.z - target.z, p.x - target.x);
    // "Exposed" = you are behind it, or it is stunned (a parry sets this up).
    const marked = target.exposedT > 0 && target.exposedPid === this.cur.pid && !target.def.boss; // Death Lotus (a boss keeps its guard)
    const exposed = target.state === 'stunned' || marked || Math.abs(angDiff(target.facing, toHero)) > 1.9;
    const m = this.mods;
    let bonus = def.behind && exposed ? 1 + def.behind + (m[slot + 'Behind'] || 0) : 1;
    // Shadowstrike (Assassin): double damage on an enemy already below 30% health.
    const execute = def.execute > 0 && !target.def.boss && !target.def.dummy && target.hp < target.maxHp * (def.execute + (m.qExecute || 0)); // (Nightfang: 40%)
    if (execute) bonus *= 2;
    if (m[slot + 'Bleed'] > 0) {
      target.bleedT = 3;
      target.bleedDps = (p.stats.ad * m[slot + 'Bleed']) / 3;
    }
    p.facing = dAtan2(target.z - p.z, target.x - p.x);
    this.emit('cast', { slot, fx: 'strike', x: target.x, z: target.z, exposed: bonus > 1, execute });
    if (slot === 'r' && m.rMark > 0) {
      // Second Death: count everything this hero deals it for 3 seconds (this strike included).
      target.markT = 3;
      target.markPid = this.cur.pid;
      target.markAcc = 0;
      target.markPct = m.rMark;
      this.emit('mark', { id: target.id, x: target.x, z: target.z });
    }
    this.hitEnemy(target, dmg * bonus, { source: slot, forceCrit: !!def.sureCrit });
    if (slot === 'q' && m.nightcutChain && p.nightcutT > 0) {
      // Nightcut: after a Clean Kill, Shadowstrike also cuts everything close to its target.
      p.nightcutT = 0;
      for (const o of this.enemies) {
        if (o === target || o.dead || o.state === 'spawn' || dist(o.x, o.z, target.x, target.z) > 3 + o.radius) continue;
        this.hitEnemy(o, dmg * bonus, { source: 'q' });
      }
      this.emit('nightcut', { x: target.x, z: target.z, radius: 3 });
    }
    if (slot === 'q' && m.shadowSlash > 0) {
      // Mirrored Cut: each afterimage copies the Mercy Stroke on whatever is nearest it.
      for (const s of this.shadows) {
        if (s.pid !== this.cur.pid) continue;
        let best = null, bd = 4;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const de = dist(e.x, e.z, s.x, s.z) - e.radius;
          if (de < bd) { bd = de; best = e; }
        }
        if (!best) continue;
        s.facing = dAtan2(best.z - s.z, best.x - s.x);
        s.throwT = 0.25;
        this.emit('shadowSlash', { x: s.x, z: s.z, tx: best.x, tz: best.z });
        this.hitEnemy(best, dmg * m.shadowSlash, { source: 'q' });
      }
    }
    if (!target.dead && m[slot + 'Stun'] > 0) {
      if (target.def.boss) this.addPosture(target, 1, false);
      else this.stun(target, m[slot + 'Stun']);
    }
    if (target.dead && def.refundOnKill) {
      p.cd[slot] *= 1 - def.refundOnKill;
      this.emit('cdReset', { slot });
    }
  }

  /** How far basic attacks reach (talents and augments can stretch it; a Bloodied Berserker's crescents, 0.60.2). */
  basicRange() {
    const base = this.basic.range * (1 + (this.mods.rangePct || 0));
    const lv = this.bloodReach();
    return lv ? Math.max(base, CONFIG.CRESCENT.reach[lv] * (this.mods.crescentFar || 1)) : base; // (0.61.1) Crimson Arc
  }

  /** (0.60.2) Hurricane (Windrunner, passive from level 6): the wind never leaves her back, so Tailwind is always on. */
  galeAlways() {
    const r = (this.spine || this.kit) && (this.spine || this.kit).r;
    return !!(r && r.passive && r.tailwind && this.abilityUnlocked('r'));
  }

  /**
   * (0.60.2) Crimson Reach (Berserker): 0 normally, 1 while Bloodied, 2 while Crimson Oath burns.
   * It stretches his swings into red crescents, and Cleave and Whirlwind further and wider.
   */
  /** (1.16.2) How much further a slot reaches than its own numbers say right now (Crimson Reach, an Oath): for its indicator. */
  skillReach(slot) {
    const reach = slot === 'q' || slot === 'w' ? CONFIG.CRESCENT.grow[this.bloodReach()] || 1 : 1;
    const oath = this.perkOf();
    return { range: reach * (oath && oath.range && slot === 'q' ? oath.range : 1), radius: reach };
  }
  bloodReach() {
    const p = this.player;
    if (!this.mods.bloodRage || !p) return 0;
    return this.frenzyActive(p) ? 2 : p.bloodied ? 1 : 0;
  }

  /**
   * The basic attack lands (melee) or leaves the bow or staff (ranged).
   * `dmgOverride` is used by Barrage, whose arrows count as basic attacks.
   */
  /**
   * (1.31.2) A move, attack-move or stop order arriving mid wind-up. A melee swing already on screen lands now if
   * its target is still in reach (the blade is visibly out: dropping it read as lag, and new players lost hits to
   * early kiting clicks). A ranged draw is let go as before, but costs no cooldown, as one that loses its target.
   */
  breakWindup() {
    const p = this.player;
    if (!(p.atkWind > 0)) return;
    p.atkWind = 0;
    const t = p.targetId != null ? this.enemyById(p.targetId) : null;
    if (t && !t.dead && this.basicRange() < 5 && p.parryT <= 0 && !p.channel && dist(t.x, t.z, p.x, p.z) - t.radius <= this.basicRange() * 1.25 + 1) this.basicAttack(t);
    else p.attackCd = 0;
  }

  /** (15 Dec) The basic attack's share of attack: the class's own, and a mage's stronger in her first levels (CONFIG.EARLY_BASIC). */
  basicMult() {
    const b = this.basic, E = CONFIG.EARLY_BASIC[this.cls];
    if (!E || b !== CLASSES[this.cls].basic) return b.mult;
    const lv = this.player.level, f = lv <= E.full ? 1 : lv >= E.none ? 0 : (E.none - lv) / (E.none - E.full);
    return b.mult + (E.mult - b.mult) * f;
  }

  basicAttack(target, dmgOverride = null) {
    const p = this.player;
    const b = this.basic;
    p.swingCount++;
    let dmg = dmgOverride ?? p.stats.ad * this.basicMult();
    // (0.81.4) Gale Force (Windrunner): every arrow hits harder the faster she shoots, on top of Crosswind
    // loosing more of them, so attack speed counts twice over
    if (b.shot && this.mods.galeForce > 0) dmg *= this.galeForce();
    // Steady Aim: every third shot gets +100% crit chance; anything over 100% becomes crit damage.
    const critBonus = this.cls === 'archer' && !p.possess && p.swingCount % this.mods.critEvery === 0 ? 100 : 0;
    const forceCrit = false;
    let gale = false, galeMult = p.quickMult || 1.25;
    if (p.quickShots > 0 && dmgOverride === null) {
      // Skirmish Step's shots are gusts: harder, and no mirror turns them back (0.42)
      p.quickShots--;
      gale = true;
    } else if (this.mods.alwaysGust > 0 && dmgOverride === null) { gale = true; galeMult = this.mods.alwaysGust; } // (1.16) the Windrunner's Skirmisher: every shot a gust
    let mainShot = null; // (0.81.5) what Crosswind and Hurricane fold into
    if (b.shot) {
      const a = dAtan2(target.z - p.z, target.x - p.x);
      this.projectiles.push(mainShot = {
        id: this.nextId++, owner: 'player', kind: b.shot, basic: true, gale, targetId: target.id, forceCrit, critBonus, pierce: gale || (critBonus > 0 && this.mods.steadyPierce) ? [] : null,
        x: p.x + dCos(a) * 0.7, z: p.z + dSin(a) * 0.7, px: p.x, pz: p.z,
        vx: dCos(a) * b.speed, vz: dSin(a) * b.speed, speed: b.speed,
        radius: 0.3, dmg: gale ? dmg * galeMult : dmg, parryable: false, reflected: false, life: 1.2, dead: false,
      });
    } else if (this.bloodReach()) {
      // (0.60.2) Crimson Reach: a Bloodied Berserker's swing flies on as a red crescent, cutting all in its
      // path. Within arm's reach the swing lands as ever and the crescent cuts what is behind (for less);
      // further off, the crescent carries the whole blow.
      const lv = this.bloodReach(), C = CONFIG.CRESCENT;
      const near = dist(p.x, p.z, target.x, target.z) - target.radius <= this.basic.range * (1 + (this.mods.rangePct || 0)) + 0.3;
      if (near) this.hitEnemy(target, dmg, { basic: true, source: 'basic', forceCrit, critBonus });
      const a = dAtan2(target.z - p.z, target.x - p.x);
      this.projectiles.push({
        id: this.nextId++, owner: 'player', kind: 'crescent', basic: true, pierce: near ? [target.id] : [], critBonus: near ? 0 : critBonus,
        x: p.x + dCos(a) * 0.6, z: p.z + dSin(a) * 0.6, px: p.x, pz: p.z,
        vx: dCos(a) * C.speed, vz: dSin(a) * C.speed, speed: C.speed,
        radius: C.width[lv] * (this.mods.crescentWide || 1), dmg: near ? dmg * C.behind[lv] : dmg, parryable: false, reflected: false, life: (C.reach[lv] * (this.mods.crescentFar || 1) + 1.5) / C.speed, dead: false, lv,
      });
      p.facing = a;
    } else {
      this.hitEnemy(target, dmg, { basic: true, source: 'basic', forceCrit, critBonus });
      // (1.16.23) the Reaper's long reach: no thrown blade, the swing resonates through the air and its echo cuts there
      if (p.form && p.form.id === 'assassin' && dist(p.x, p.z, target.x, target.z) - target.radius > 3) this.emit('reapEcho', { x: target.x, z: target.z, fx: p.x, fz: p.z, dir: dAtan2(target.z - p.z, target.x - p.x) });
      if (p.veilT > 0 && this.mods.veilCopy > 0) {
        // Veiled (Shadowdancer): every afterimage throws a knife at the same target.
        for (const s of this.shadows) {
          if (s.pid !== this.cur.pid || target.dead) continue;
          if (dist(s.x, s.z, target.x, target.z) > 18) continue;
          s.facing = dAtan2(target.z - s.z, target.x - s.x);
          s.throwT = 0.25;
          this.emit('shadowSlash', { x: s.x, z: s.z, tx: target.x, tz: target.z, veil: true });
          this.hitEnemy(target, dmg * this.mods.veilCopy * (this.perkOf() && this.perkOf().copy ? this.perkOf().copy : 1), { source: 'veil' }); // (0.70) Blood Oath: twice the strength
        }
      }
    }
    if (dmgOverride === null && !target.dead) {
      // (0.70) borrowed passives on the basic attack
      const m2 = this.mods;
      if (m2.shadeEcho > 0) {
        // Umbra Gemina (was Shade Partner): the twin shadow at your shoulder looses the same attack, weaker
        const sa = dAtan2(target.z - p.z, target.x - p.x) + Math.PI / 2;
        const sx = p.shadeAt ? p.shadeAt.x : p.x + dCos(sa) * 1.1, sz = p.shadeAt ? p.shadeAt.z : p.z + dSin(sa) * 1.1;
        if (p.shadeAt) {
          p.shadeAt.atk = this.ticks; // (0.81.3) its model swings with you
          p.shadeAt.facing = dAtan2(target.z - sz, target.x - sx);
        }
        if (b.shot) {
          const a3 = dAtan2(target.z - sz, target.x - sx);
          // (0.81.4) a Windrunner's shadow looses everything her bow does, as one heavier arrow: Hurricane's
          // and Crosswind's extra arrows are folded into its damage, not flown (fewer arrows in the air)
          const more = (1 + this.windExtras()) * (gale ? galeMult : 1); // (and a Skirmish Step shot's strength)
          this.projectiles.push({ id: this.nextId++, owner: 'player', kind: b.shot, basic: true, noTail: true, targetId: target.id, critBonus: 0, shade: true, x: sx, z: sz, px: sx, pz: sz, vx: dCos(a3) * b.speed, vz: dSin(a3) * b.speed, speed: b.speed, radius: more > 1 ? 0.4 : 0.3, dmg: dmg * m2.shadeEcho * more, parryable: false, reflected: false, life: 1.2, dead: false, volley: more > 1.5 ? 2 : undefined });
        } else this.hitEnemy(target, dmg * m2.shadeEcho, { source: 'shade' });
        this.emit('shadowSlash', { x: sx, z: sz, tx: target.x, tz: target.z, veil: true });
      }
      if (m2.galeAtk > 0) this.galeRain(m2.galeAtk, m2.galeAtkDmg, target); // (0.93) the wind answers an attack (0.96: as falling arrows)
      if (m2.daggerEvery > 0 && p.swingCount % m2.daggerEvery === 0) this.galeRain(m2.daggerCount || 2, m2.daggerDmg || 0.4, target); // Tailwind Daggers (0.96: they fall, too)
    }
    if (b.shot && this.mods.crosswind > 0 && dmgOverride === null && !target.dead) {
      // Crosswind (Windrunner, 0.43): extra arrows at the same target, more the faster you shoot
      // (attacks per second squared, over 32: half an arrow at 4 a second, 2 at 8, 4.5 at 12; at most 6)
      p.crossAcc = (p.crossAcc || 0) + (p.stats.as * p.stats.as) / 32;
      const n = Math.min(6, Math.floor(p.crossAcc));
      p.crossAcc -= n;
      // (0.81.5) folded into the arrow just loosed, not flown: they land with it, and the renderer rains
      // them down on the target (dozens of arrows a second in the air were slowing the game)
      if (n > 0 && mainShot) {
        (mainShot.fold = mainShot.fold || []).push({ dmg: dmg * this.mods.crosswind * n, tails: n, gust: true });
        mainShot.volley = (mainShot.volley || 0) + n;
      }
    }
    const hur = (this.spine || this.kit).r;
    if (b.shot && hur && hur.passive && hur.extra && dmgOverride === null && this.abilityUnlocked('r')) {
      // Hurricane (Windrunner, passive since 0.60.2): every real basic attack also looses arrows that sweep
      // out wide and curve in (like a gust), at other enemies nearby, or at the target if there are none.
      const oh = this.perkOf();
      const n = hur.extra + (this.mods.hurricaneExtra || 0) + (oh && oh.extra ? oh.extra : 0); // (0.70) Blood Oath: more
      const reach = this.basicRange() + 1.5;
      const others = this.enemies.filter((e) => e !== target && !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= reach + e.radius)
        .sort((a, c) => dist(a.x, a.z, p.x, p.z) - dist(c.x, c.z, p.x, p.z)).slice(0, n);
      const aims = others.slice(0, 2); // (0.81.5) at most two arcs in the air, at other enemies...
      const mult = Math.max(hur.extraMult, this.mods.hurricaneMult || 0) * (1 + (hur.rankMult || 0) * Math.max(0, (p.ranks.r || 1) - 1)) * (this.mods.hurricaneDmg || 1) * (oh && oh.extra ? oh.mult : 1);
      const rest = n - aims.length; // ...and the rest land on the target with the arrow just loosed
      if (rest > 0 && mainShot && !target.dead) {
        (mainShot.fold = mainShot.fold || []).push({ dmg: dmg * mult * rest, tails: 0 });
        mainShot.volley = (mainShot.volley || 0) + rest;
      }
      aims.forEach((o, i) => {
        const side = i % 2 ? 1 : -1;
        const a2 = dAtan2(o.z - p.z, o.x - p.x) + side * (0.95 + 0.15 * (i >> 1)); // out wide first...
        this.projectiles.push({
          id: this.nextId++, owner: 'player', kind: b.shot, basic: true, noTail: true, targetId: o.id, critBonus: 0, gust: true, arc: 3.2, // ...then curving in (no Tailwind of their own)
          x: p.x + dCos(a2) * 0.7, z: p.z + dSin(a2) * 0.7, px: p.x, pz: p.z,
          vx: dCos(a2) * b.speed * 0.8, vz: dSin(a2) * b.speed * 0.8, speed: b.speed * 0.8,
          radius: 0.3, dmg: dmg * mult, parryable: false, reflected: false, life: 1.8, dead: false,
        });
      });
    }
    if (this.mods.stormcaller && this.cls === 'archer' && p.swingCount % 4 === 0) this.lightning(target); // Stormstring
  }

  /** (0.81.4) Umbra Gemina's copy of Skirmish Step: more of its shots, and each harder (no second hop). */
  quickEcho(mult, q) {
    const p = this.player;
    p.quickShots += Math.max(1, Math.round(q.shots * mult));
    p.quickMult = (p.quickMult || 1) * (1 + 0.5 * mult);
    p.quickT = Math.max(p.quickT || 0, q.time);
    this.emit('buff', { name: 'Twin Step', x: p.x, z: p.z });
  }

  /** (0.81.4) Gale Force: how much harder each of a Windrunner's arrows hits at her attack speed. */
  galeForce() {
    const m = this.mods, p = this.player;
    return 1 + (m.galeForce || 0) * Math.min(p.stats.as, CONFIG.GALE_FORCE_CAP);
  }
  /**
   * (0.81.4) A Windrunner's extra arrows on one basic attack, in arrows' worth of damage: Hurricane's
   * (at their own strength) and Crosswind's (on average, at her attack speed).
   */
  windExtras() {
    const p = this.player, m = this.mods;
    let more = 0;
    const hur = (this.spine || this.kit).r;
    if (hur && hur.passive && hur.extra && this.abilityUnlocked('r')) {
      const oh = this.perkOf();
      const n = hur.extra + (m.hurricaneExtra || 0) + (oh && oh.extra ? oh.extra : 0);
      more += n * Math.max(hur.extraMult, m.hurricaneMult || 0) * (1 + (hur.rankMult || 0) * Math.max(0, (p.ranks.r || 1) - 1)) * (m.hurricaneDmg || 1) * (oh && oh.extra ? oh.mult : 1);
    }
    if (m.crosswind > 0) more += Math.min(6, (p.stats.as * p.stats.as) / 32) * m.crosswind;
    return more;
  }

  /**
   * Cast Q, W, E or R. What happens depends on the ability's `type`
   * (see sim/classes.js); the numbers come from the class kit.
   */
  /** (1.27.1) A cast, and then the Echo Ring's skill augments if it went off (its cooldown started). */
  /** (1.71.10) The enemy a strike would go for from here (castAbility's own sum of its reach), or null. */
  /** (1.73) Deep Freeze's enemy: the one nearest where you aim (its own reach), or nearest you. */
  freezeTarget(slot, def, x, z) {
    const p = this.player, range = ((def.range || 0) * (this.mods[slot + 'Range'] || 1)) || def.range || 10; // (as castAbility passes it on)
    return this.foeFor(x, z, 3.5, range + 1, range, range);
  }
  strikeTargetFor(slot, def, x, z) {
    const p = this.player, m = this.mods;
    const reach = slot === 'q' || slot === 'w' ? CONFIG.CRESCENT.grow[this.bloodReach()] : 1;
    const oath = this.perkOf();
    const range = (def.range || 0) * (m[slot + 'Range'] || 1) * reach * (oath && oath.range && slot === 'q' ? oath.range : 1);
    return this.foeFor(x, z, 3.5, range, range + 2, range);
  }
  castAbility(slot, x, z) {
    const p = this.player;
    // (1.71.5) Ko Ko: "The laymage should have a way to disable her ley circle for QoL (with it up she can't use her dash skill
    // to move around maps)". While her circle stands and Ley Circle is still coming back, its key puts the circle away (Ley
    // Step blinks where she aims again). Off cooldown, the key draws a new one, as before.
    if (this.kit[slot] && this.kit[slot].type === 'leycircle' && p.ley && p.ley.t > 0 && p.cd[slot] > 0 && !p.dead) {
      const L = p.ley;
      p.ley = null;
      this.emit('leyOff', { x: L.x, z: L.z, r: L.r, pid: this.cur ? this.cur.pid : 0 });
      return;
    }
    // (1.105.2) Ko Ko: "Since there is no weapon equipped ... the game should disable all skills until a weapon is in
    // place." A cast the player made, with nothing in the weapon slot, is not cast (basic attacks still are: bare hands).
    // Not as stone or the Seraph, nor in a form (it holds its own), nor what a skill casts for itself.
    if (this.castPaid && !this.castDepth && !this.recasting && !this.castNow && !p.dead && !p.possess && !p.form && this.kit[slot] && p.equipped && !p.equipped.weapon) {
      this.emit('noWeapon', { slot, x: p.x, z: p.z });
      return;
    }
    // (1.100) every skill costs mana. Asked of a cast the player made (a key, or the cast time that key began), once,
    // and never of what a skill casts for itself (a shade, a form's finale, a release). Not enough: it is not cast.
    // A skill a kit hands straight back (a reset, a refund) is free until the cooldown it was paid on would have
    // ended: those are the kit's gift, and a hero is never charged twice for one wait (p.mpUntil).
    const pay = !!this.castPaid && !this.castDepth && !this.recasting && !(this.time < ((p.mpUntil && p.mpUntil[slot]) || 0)) ? this.manaCost(slot) : 0;
    if (pay > 0 && !this.castNow && !p.dead && this.abilityUnlocked(slot) && !(p.cd[slot] > 0) && (p.mp || 0) < pay) {
      this.emit('noMana', { slot, need: pay, have: Math.floor(p.mp || 0), x: p.x, z: p.z });
      return;
    }
    if (this.castBegin(slot, x, z)) return; // (1.70) it has a cast time: it goes off when that is done (castTick)
    const aug = SLOT4.has(slot) && !this.recasting && this.augments && this.augments.length && p;
    const sx = aug ? p.x : 0, sz = aug ? p.z : 0, seq = this.castSeq || 0;
    const ax0 = p.x, az0 = p.z; // (1.76) where the hero stood (the Awakenings)
    const rel = p.tech && !this.recasting ? this.techRelease() : null; // (1.78) Release, armed
    if (rel) { p.release = (this.castSeq || 0) + 1; p.momentum = 0; p.momentumT = 0; }
    const j3 = this.mods.job ? { x: p.x, z: p.z, form: !!p.form, reso: p.reso || 0, oath: !!p.frenzyOn, draws: p.form ? p.form.j3draws || 0 : 0, saplings: p.form ? p.form.j3saplings || [] : [], mirrors: p.form ? p.form.j3mirrors || [] : [] } : null;
    let out;
    this.castDepth = (this.castDepth || 0) + 1;
    try { out = this.castAbility0(slot, x, z); } finally { this.castDepth--; }
    if (pay > 0 && (this.castSeq || 0) > seq) { // (1.100) it went off: paid (and casting is fighting: mana comes back slowly)
      p.mp = Math.max(0, (p.mp || 0) - pay);
      p.combatAt = this.time;
      (p.mpUntil || (p.mpUntil = {}))[slot] = this.time + Math.max(p.cd[slot] || 0, this.abilityCooldown(slot)); // the wait this skill has, by rights
    }
    if (j3 && (this.castSeq || 0) > seq) this.job3Cast(slot, x, z, j3); // (1.74.38) Job Advancement v3 (sim/jobs3.js)
    if (p.enlPuppet && slot !== 'en1' && (this.castSeq || 0) > seq && !this.recasting && !this.sigEchoing && !this.verdictCast) this.enlPuppetAnswer(); // (1.75) Shadow Puppet
    if ((this.castSeq || 0) > seq && (slot === 'q' || slot === 'w' || slot === 'e')) this.awakenCast(slot, x, z, { x: ax0, z: az0 }); // (1.76) Skill Awakenings
    if ((this.castSeq || 0) > seq) this.codexCast(slot, x, z, { x: ax0, z: az0 }); // (1.77) the Chain Codex's hidden pairs
    if (rel) { if ((this.castSeq || 0) > seq) this.emit('momentum', { n: 0, max: 0, release: true, x: p.x, z: p.z }); else { p.momentum = rel.m; p.momentumT = rel.t; p.release = null; } } // (1.78) spent, or given back
    if ((p.sigStreamT > 0 || p.sigStream) && (this.castSeq || 0) > seq && p.dash && p.dash.slot === slot && p.dash.t === 0) this.sigRolled(p.dash.sx, p.dash.sz, p.dash.ex, p.dash.ez, slot); // (1.43) Slipstream: the Evasive Roll
    if (p.sigDouble && (this.castSeq || 0) > seq) this.sigDoubled(slot, x, z); // (1.43) Double or Nothing: the skill that went off is cast again
    if (aug && (this.castSeq || 0) > seq) {
      const def = this.kit[slot];
      if (def && !def.toggle) {
        const reach = Math.min(dist(sx, sz, x, z), Math.max(4, (def.range || 10) * (this.mods[slot + 'Range'] || 1)));
        const a = dAtan2(z - sz, x - sx);
        const aimPoint = () => this.clampToArena(sx + dCos(a) * reach, sz + dSin(a) * reach, p.radius);
        this.augAfterCast(slot, def, x, z, aimPoint, sx, sz);
      }
    }
    return out;
  }

  castAbility0(slot, x, z) {
    if (this.map && this.map.id === KEEP.map && !this.keepOwns()) return; // (0.82.5) a visitor casts nothing in a friend's keep (no walls, freezes or pulls in their night)
    if (this.tide && this.tide.state === 'on' && !this.inField() && this.keepOwns()) {
      // (0.81; 0.81.1; 0.82.2 a visitor fights) (0.85) R channels where you aim, R again lands early; no miracles meanwhile
      if (slot === INCARNATE.key) return this.tide.chan != null ? this.incarnateLand() : this.incarnate(x, z);
      return this.tide.chan != null ? undefined : this.miracle(slot, x, z);
    }
    const p = this.player;
    const m = this.mods;
    const def = this.kit[slot];
    if (p.possess && def && def.wind > 0 && !this.seraphRelease) {
      // (0.93) the Seraph gathers light first, rooted, then the skill lands (see stepPlayer)
      if (!this.abilityUnlocked(slot) || p.cd[slot] > 0 || p.dash || p.leap || p.castLock > 0.05 || p.seraphWind) return;
      const a = Number.isFinite(dAtan2(z - p.z, x - p.x)) && dist(x, z, p.x, p.z) > 0.05 ? dAtan2(z - p.z, x - p.x) : p.facing;
      const len = Math.min(dist(x, z, p.x, p.z) || 0, def.range || 0);
      const at = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, p.radius);
      p.cd[slot] = this.abilityCooldown(slot);
      p.castLock = def.wind;
      p.facing = a;
      p.moveTarget = null;
      let wx = Number.isFinite(x) ? x : at.x, wz = Number.isFinite(z) ? z : at.z, track = null, tx = at.x, tz = at.z;
      if (def.blink) {
        // (0.98) it goes there in a flash first: beside the foe or hero nearest where you aimed
        const b = this.seraphBlink(wx, wz, def.blink);
        [wx, wz, tx, tz] = [p.x, p.z, p.x, p.z];
        if (b) p.facing = b.face;
      }
      if (def.track) {
        // (0.98) the gathering follows the foe nearest where you aimed, wherever it goes
        const t = this.seraphTarget(wx, wz, (def.range || 20) + 4);
        if (t) [track, wx, wz, tx, tz] = [t.id, t.x, t.z, t.x, t.z];
      }
      p.seraphWind = { slot, x: wx, z: wz, t: def.wind, track, emitT: 0 };
      this.emit('cast', { slot, fx: 'wind_' + slot, seraph: 'wind', x: p.x, z: p.z, dir: p.facing, tx, tz, dur: def.wind, range: def.range, radius: def.radius, track: track != null || undefined });
      return;
    }
    if (def && def.type === 'orb') {
      // Frozen Orb: casting again while it is out shatters it where it is.
      const mine = this.projectiles.find((pr) => pr.kind === 'orb' && !pr.dead && pr.pid === this.cur.pid && !pr.shade); // (0.95: never the shade's)
      if (mine) {
        this.shatterOrb(mine);
        return;
      }
    }
    if (slot === 'e' && m.shadowStep && !p.dash && !p.leap) {
      // Afterimage: E again trades places with the afterimage Nightstep left.
      const sh = this.shadows.find((s) => s.pid === this.cur.pid && s.src === 'e' && !s.swapped);
      if (sh) {
        const ox = p.x, oz = p.z;
        p.x = p.px = sh.x;
        p.z = p.pz = sh.z;
        sh.x = ox;
        sh.z = oz;
        sh.swapped = true;
        p.moveTarget = null;
        this.emit('shadowSwap', { x: p.x, z: p.z, fx: ox, fz: oz });
        if (this.troveOn) this.troveSwap(p.x, p.z); // (1.74) onto the starglass?
        if (m.swapVeil) {
          // Veilweave: the swap Veils you and Veilstep is ready again.
          p.veilT = Math.max(p.veilT, ((this.kit.q && this.kit.q.veil) || 4) + (m.veilTime || 0));
          p.cd.q = 0;
          this.emit('veil', { x: p.x, z: p.z, time: p.veilT });
        }
        return;
      }
    }
    if (slot === 'r' && p.verdict && !this.verdictCast && !this.recasting && this.jobOn() === 'shadowdancer' && this.job3EarlyRise(x, z)) return; // (1.74.38) Early Rise
    if ((p.requiem || p.verdict) && !this.verdictCast) return; // (1.14) in the shadow (1.16.8: but the Verdict throws her Q)
    if (p.hold && !this.recasting) {
      // (1.14) pouring a held skill: nothing else, unless it pours freely (Dragonfire: Q and E still go)
      const hd = this.kit[p.hold.slot];
      if (!(hd && hd.free && slot !== p.hold.slot)) return;
    }
    if (slot === 'r' && !this.recasting && p.form && p.form.id === 'windrunner') {
      // (1.16.3) R again: out of the wind, bow in hand; (1.16.13) not in its first 3 seconds, so a double press
      // cannot throw it away
      if (this.time - p.form.at < FORM.calmGrace) { this.emit('windHold', { x: p.x, z: p.z, left: Math.ceil(FORM.calmGrace - (this.time - p.form.at)) }); return; }
      this.stormFinale(); // (1.74.36) stepping out of the wind is its finale: one last downpour (sim/forms.js)
      this.emit('cast', { slot, fx: 'windCalm', x: p.x, z: p.z, noMove: true });
      return;
    }
    if (slot === 'r' && !this.recasting && p.spec === 'windrunner' && !p.form && (p.gale || 0) >= FORM.galeMax && this.abilityUnlocked('r') && !p.dead) {
      // (1.14) the Gale is full: R calls the storm (Stormborne), Hurricane or not
      p.gale = 0;
      p.castLock = 0.3;
      this.emit('cast', { slot, fx: 'transform', spec: 'windrunner', x: p.x, z: p.z, noMove: true });
      this.enterForm('windrunner');
      return;
    }
    if (slot === 'r' && !this.recasting && p.spec === 'windrunner' && !p.form && this.jobOn() === 'windrunner' && this.abilityUnlocked('r') && this.job3GaleStep(x, z)) return; // (1.74.38) Gale Step
    if (def && def.type === 'shadowcast' && !this.recasting) {
      // (1.14) Cast Shadow, again: trade places with it
      const sh = this.shadows.find((s) => s.pid === this.cur.pid && s.src === 'cast' && s.swappable);
      if (sh) { // (1.14.2) always, while it stands (a ready W used to throw a new shadow unless you aimed at the old one)
        const ox = p.x, oz = p.z;
        p.x = p.px = sh.x;
        p.z = p.pz = sh.z;
        sh.x = ox;
        sh.z = oz;
        sh.swappable = false;
        p.moveTarget = null;
        p.dash = null;
        if (m.swapVeil) p.cd[slot] = 0; // (1.14) the set's four: Cast Shadow straight back
        this.emit('shadowSwap', { x: p.x, z: p.z, fx: ox, fz: oz });
        if (this.troveOn) this.troveSwap(p.x, p.z); // (1.74) onto the starglass?
        if (this.mods.job) this.job3Swap(ox, oz); // (1.74.38) Crossfire, and Mirror Dance's second key
        this.codexCast(slot, p.x, p.z, { x: ox, z: oz }); // (1.77) a swap is still Cast Shadow, for the Codex
        return;
      }
    }
    if (def && def.type === 'enl' && !this.recasting && this.abilityUnlocked(slot) && this.enlRecast(slot, def, x, z)) return; // (1.75) Ley Anchor's return
    if (def && def.type === 'sig' && p.sigRe && p.sigRe.slot === slot && this.sigRecast(slot, x, z)) return; // (1.36) a second press: the wheel bursts, the walker surfaces
    const flow = def && !def.passive && (p.sigHeavy || (p.sigLink && (def.linkFrom || baseLinked(p.sigLink.slot, slot)))) ? this.sigFlow(slot, def) : 0; // (1.44) 1: it cuts a heavy blow's recovery short; 2: the next link of a chain
    if (flow && p.dash && p.dash.slot === 'recoil') p.dash = null; // (the slide back does not hold the next skill)
    if (!def || def.passive || !this.abilityUnlocked(slot) || p.cd[slot] > 0 || p.dash || p.leap || p.castLock > 0.05 || p.channel || (p.sealT > 0 && p.sealSlot === slot)) return; // (0.60.2) a passive is never cast
    if (def.charge && !this.charging && (this.castHeld || (p.form && p.form.id === 'bulwark'))) {
      // (1.16) a charged skill (the Bulwark's Whirlwind): held, it winds up; let go and it goes, bigger the longer you held.
      // In the Aegis it comes fully wound at once.
      if (p.form && p.form.id === 'bulwark') { this.charging = { mult: 1 + def.charge.mult, scale: def.charge.r1, k: 1 }; try { this.castAbility(slot, x, z); } finally { this.charging = null; } return; }
      p.hold = { slot, type: 'charge', t: 0, lastAim: 0, next: 0, aim: { x, z }, dmg: 0, pts: [], len: 0 };
      this.emit('chargeStart', { slot, x: p.x, z: p.z, maxT: def.charge.maxT });
      return;
    }
    let a = dAtan2(z - p.z, x - p.x);
    if (!Number.isFinite(a)) a = p.facing;
    const d = dist(x, z, p.x, p.z);
    const cos = dCos(a);
    const sin = dSin(a);
    const reach = slot === 'q' || slot === 'w' ? CONFIG.CRESCENT.grow[this.bloodReach()] : 1; // (0.60.2) Crimson Reach
    const oath = this.perkOf(); // (0.70) Blood Oath
    const range = (def.range || 0) * (m[slot + 'Range'] || 1) * reach * (oath && oath.range && slot === 'q' ? oath.range : 1);
    let radius = (def.radius || 0) * (m[slot + "Radius"] || 1) * reach * (this.charging ? this.charging.scale : 1); // (1.16) a charged Whirlwind reaches further

    // Single-target abilities need someone to hit before they go on cooldown.
    let target = null;
    if (def.type === 'strike' || def.type === 'barrage' || def.type === 'ricochet') {
      target = this.foeFor(x, z, 3.5, range, range + 2, range);
      if (!target && !def.kindle) { // (1.30) Dragonfire Ricochet still loads the dragonfire with no one near
        this.emit('noTarget', { slot, x: p.x, z: p.z });
        return;
      }
    }
    if (def.type === 'fireclones' && !this.enemyNear(p.x, p.z, def.seek || 11, def.seek || 11)) {
      this.emit('noTarget', { slot, x: p.x, z: p.z }); // (0.81.3) the clones need someone to fly at
      return;
    }

    p.cd[slot] = this.abilityCooldown(slot) * (flow === 2 ? FLOW.chainCd : 1);
    // (gear rework) a chance the cooldown does not start at all (never an ultimate, whose rotation stays fixed)
    // (its own stream of chances, so the rest of the world's dice are as they were; never a skill that waits for a second press)
    if (p.stats.cdReset > 0 && slot !== 'r' && !def.ult && !(def.cd >= RESET_NEVER) && !(def.type === 'sig' && p.sigRe && p.sigRe.slot === slot) && this.streamRng('cdReset', this.ticks * 13 + slot.charCodeAt(0))() * 100 < p.stats.cdReset) { p.cd[slot] = 0; this.emit('cdReset', { slot, x: p.x, z: p.z }); }
    // (skills rework, sim/rotation.js) a rebuilt kit's pieces: a throw that takes time off the dash, an escape, the burst
    if (def.shave) for (const k in def.shave) if (p.cd[k] > 0) p.cd[k] = Math.max(0, p.cd[k] - def.shave[k]);
    if (def.castHide > 0) p.hideT = Math.max(p.hideT || 0, def.castHide);
    if (def.burstBuff) {
      p.burstT = this.time + def.burstBuff.dur; p.burstMore = def.burstBuff.more;
      for (const k of def.burstBuff.reset || []) p.cd[k] = 0;
      this.emit('burst', { x: p.x, z: p.z, slot, dur: def.burstBuff.dur, more: def.burstBuff.more });
    }
    if (flow) this.emit('sig', { k: 'flow', slot, sig: def.sig || 'flow', chain: flow === 2, x: p.x, z: p.z });
    // (1.51) Tempo: each different skill within 4 seconds of the last adds a beat (up to five); every beat makes skills
    // 3% stronger. The same skill twice running adds nothing. And every skill opens the chain to what it leads into.
    let tempo = 1;
    if (!this.recasting && !this.sigEchoing && !this.trial) {
      const live = p.tempoUntil > this.time ? p.tempo || 0 : 0;
      tempo = 1 + FLOW.tempoPer * live;
      const next = live === 0 ? 1 : slot !== p.tempoLast ? Math.min(FLOW.tempoMax, live + 1) : live;
      if (next !== live || !(p.tempoUntil > this.time)) this.emit('tempo', { n: next, max: FLOW.tempoMax, secs: FLOW.tempoFor, x: p.x, z: p.z });
      p.tempo = next; p.tempoLast = slot; p.tempoUntil = this.time + FLOW.tempoFor;
      if (def.type !== 'sig') p.sigLink = { slot, until: this.time + FLOW.window };
    }
    this.castSeq = (this.castSeq || 0) + 1; // (1.27.1) it went off (castAbility's augments look for this)
    if (slot === 'r' && p.form && def.finale && def.type !== 'wyrmshot' && !this.recasting) this.finaleStart(def); // (1.74.36) the form's finale: its blows count as the finale's (hitEnemy)
    if (SLOT4.has(slot) && this.mods.patterns && this.mods.patterns.swift === 4) for (const k of SLOT4) if (k !== slot && p.cd[k] > 0) this.cdShave(k, 0.3); // (1.11) Swift's 4-pattern
    p.lastSlot = slot; // (0.54) what a seal takes
    this.followCast(slot); // (1.72) straight after the skill its twist names: the twist (sim/follows.js)
    if (this.troveOn) this.troveCast(slot); // (1.74) a duel's draw
    if (slot === 'q' && m.bloodQcd && p.bloodied) p.cd.q *= 0.5; // Bloodreaver
    if (m.bloodCost > 0 && !this.recasting && (slot === 'q' || slot === 'w')) {
      // Blood Rage: Cleave and Whirlwind are paid for in health, but never below 10%.
      const cost = Math.min(p.stats.maxHp * m.bloodCost, Math.max(0, p.hp - p.stats.maxHp * 0.1));
      if (cost >= 1) {
        p.hp -= cost;
        this.emit('bloodCost', { x: p.x, z: p.z, amount: Math.round(cost) });
      }
    }
    p.atkWind = 0;
    p.parryT = 0; // casting drops the parry stance
    let dmg = this.abilityDamage(slot) * (flow === 1 ? FLOW.cancel : 1) * tempo;
    if (this.mods.luck > 0 || this.mods.leyLines) dmg *= this.castLuck(slot); // (1.31) the Corsair's die; the Ley Mage's Resonance
    let empCrit = false;
    if (p.empowerT > 0 && slot !== 'e' && def.type !== 'blink' && dmg > 0 && SLOT4.has(slot)) {
      // Nightstep (and Steady Breath): the next ability hits harder.
      // (1.35.1) the next of your kit's own four: a class skill, a skill of the book or a mastery (which casts itself)
      // neither takes the bonus nor uses it up. Measured: a Flying Dagger thrown after Ambush spent the +120% meant
      // for Requiem, and pressing the new skills cost an Assassin 59% of her damage (level 100, Immortals +10).
      dmg *= p.empowerMult;
      empCrit = !!p.empowerCrit;
      p.empowerT = 0;
      p.empowerCrit = false;
      this.emit('empowered', { slot, x: p.x, z: p.z });
    }
    /** A point toward the cursor, no further than the ability's range, inside the map. */
    const aimPoint = () => {
      const len = Math.min(d, range);
      return this.clampToArena(p.x + cos * len, p.z + sin * len, p.radius);
    };

    switch (def.type) {
      case 'fifth': {
        // (skills rework) the 5th Job: wave after wave on every enemy on the map (sim/fifth.js)
        const pid = this.cur.pid;
        for (let k = 0; k < def.waves; k++) this.delayed.push({ t: 0.45 + def.gap * k, kind: 'jobFifth', pid, dmg, n: k, of: def.waves, status: def.status, color: def.color, spec: p.spec });
        this.emit('fifthCall', { x: p.x, z: p.z, spec: p.spec, name: def.name, color: def.color, waves: def.waves, hero: pid });
        break;
      }
      case 'enl':
        this.castEnl(slot, def, x, z, a, dmg, range || def.range || 10); // (1.75) an X or C (sim/enlight.js)
        break;
      case 'sig':
        this.sigFlowing = flow;
        this.castSig(slot, def, x, z, a, dmg, range || def.range || 10); // (1.36) a mechanic of its own (sim/signature.js)
        break;
      case 'shape': {
        // (1.34) A skill made of parts (sim/skillbook.js): lines, cones, rings and bolts, each turned, set ahead or
        // aside, delayed, and given a share of the damage. One engine, many shapes.
        p.facing = a;
        p.castLock = def.lock ?? 0.18;
        const reach = dHypot(x - p.x, z - p.z) || 1, lim = Math.min(1, (def.range || 10) / reach); // the cursor's spot, no further than the skill reaches
        const ax = p.x + (x - p.x) * lim, az = p.z + (z - p.z) * lim;
        def.parts.forEach((part, i) => {
          const job = { kind: 'shapePart', slot, part, a, cx: ax, cz: az, dmg: dmg * (part.share ?? 1), first: i === 0, move: def.move || null };
          if (part.delay > 0) this.delayed.push({ t: part.delay, ...job });
          else this.shapePart(job);
        });
        break;
      }
      case 'cone': {
        const angle = Math.min(TAU, def.angle * (m[slot + 'Angle'] || 1) * (slot === 'q' ? CONFIG.CRESCENT.wide[this.bloodReach()] : 1)); // (0.60.2) wider when Bloodied
        p.facing = a;
        p.castLock = 0.16;
        this.battleRhythm(slot, this.cleaveHit(a, range, angle, dmg, slot, def));
        if (slot === 'q' && (m.qEcho > 0 || m.qExtra > 0)) {
          // a second strike, and (0.61.1) one more for each Twin Cleave
          const strikes = (m.qEcho > 0 ? 1 : 0) + (m.qExtra || 0);
          const mult = m.qExtra > 0 ? Math.max(m.qEcho, 0.6) : m.qEcho;
          for (let k = 1; k <= strikes; k++) this.delayed.push({ t: 0.28 * k, kind: 'cleave', dir: a, range, angle, dmg: dmg * mult });
        }
        if (slot === 'q' && m.job === 'bulwark') this.delayed.push({ t: 0.22, kind: 'jobWave', pid: this.cur.pid, dir: a, range: range * 1.1, angle, dmg: dmg * 0.6, slot }); // (1.24) Dawnwarden: Sunder Wave
        this.emit('cast', { slot, fx: 'cone', x: p.x, z: p.z, dir: a, range, angle });
        break;
      }
      case 'nova': {
        p.castLock = 0.12;
        if (slot === 'w' && m.reckoning && p.reck > 0) {
          // Reckoning (Bulwark): every blow you took or turned aside comes back in this Whirlwind.
          dmg *= 1 + (CONFIG.RECKON_PER + (m.reckonPer || 0)) * p.reck; // (0.61.1) Long Memory
          this.breakNext = m.reckonBreak && p.reck >= 5; // Wardstone: a big Reckoning Breaks what it hits
          this.emit('reckoning', { x: p.x, z: p.z, stacks: p.reck });
          p.reck = 0;
          p.reckAcc = 0;
        }
        const hits = this.novaHit(slot, def, dmg, radius, true, true);
        if (def.mend && this.tide && this.tide.state === 'on') for (const tr of this.troops || []) if (!tr.dead && dist(tr.x, tr.z, p.x, p.z) <= radius) this.troopMend(tr, tr.maxHp * def.mend); // (0.92) Wingbeat
        for (let i = 1; i < (def.pulses || 1); i++) this.delayed.push({ t: def.gap * i, kind: 'seraphPulse', x: p.x, z: p.z, r: radius, dmg, mend: def.mend || 0, fx: 'wings', slot }); // (0.98) Wrath of Wings
        this.emit('cast', { slot, fx: 'nova', x: p.x, z: p.z, radius, pull: slot === 'w' && m.wPull, wings: !!def.mend });
        if (slot === 'w' && m.job === 'bulwark') {
          // (1.24) Dawnwarden: Dawnbreak, a ring of light where you spun, bursting half a second later
          this.delayed.push({ t: 0.5, kind: 'jobBurst', pid: this.cur.pid, x: p.x, z: p.z, r: radius, dmg: dmg * 0.5, slot });
          this.emit('jobFx', { kind: 'dawnRing', x: p.x, z: p.z, r: radius, hero: this.cur.pid });
        }
        this.battleRhythm(slot, hits);
        break;
      }
      case 'spin': {
        // Whirlwind (Berserker): a spin you can move in, hitting all around every half second.
        // Red Tempo (0.43): the spin keeps time with your hands, one beat per basic attack (2 to 10 a second)
        const tick = m.spinTempo ? clamp(1 / Math.max(0.1, p.stats.as), 0.1, def.tick) : def.tick;
        const ticks = Math.max(1, Math.round((def.duration + (m.wSpinTime || 0)) / tick)); // Bloodbound: longer
        p.spin = { left: ticks, next: 0, tick, dmg: dmg * def.tickMult, radius: radius / reach, slot, first: true, crescents: !!def.crescents }; // (0.60.2) its reach is taken beat by beat
        if (p.primeT > 0 && p.prime && !this.recasting) {
          // (1.14) Bloodletter primed it: longer, harder, and it throws crescents
          p.spin.left += Math.round(p.prime.add / tick);
          p.spin.dmg *= 1 + p.prime.mult;
          p.spin.fedMult = true;
          p.spin.crescents = true;
          p.primeT = 0;
          this.emit('spinFed', { x: p.x, z: p.z, add: p.prime.add, primed: true });
        }
        this.emit('cast', { slot, fx: 'spin', x: p.x, z: p.z, radius, dur: def.duration });
        break;
      }
      case 'dash': {
        p.facing = a;
        if (m[slot + 'Blast'] > 0) {
          // Rift: a blast where the hero was standing.
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn') continue;
            if (dist(e.x, e.z, p.x, p.z) <= 3.5 + e.radius) this.hitEnemy(e, p.stats.ad * m[slot + 'Blast'], { source: slot });
          }
          this.emit('burst', { x: p.x, z: p.z, radius: 3.5 });
        }
        const len = clamp(d, def.minRange || 0, range);
        let end = this.clampToArena(p.x + cos * len, p.z + sin * len, p.radius);
        let faceId = null;
        if (def.ambush) {
          // Ambush (Assassin): land behind the enemy nearest the cursor, facing its back.
          const t = this.enemyNear(x, z, 3.5, range + 1);
          if (t) {
            const back = t.facing + Math.PI;
            const stand = t.radius + p.radius + 0.3;
            end = this.clampToArena(t.x + dCos(back) * stand, t.z + dSin(back) * stand, p.radius);
            faceId = t.id;
          }
        }
        if (slot === 'e' && m.shadowStep) this.addShadow('e', p.x, p.z, a);
        if (def.veil) this.addShadow(slot, p.x, p.z, a); // Veilstep leaves one too
        if (def.doubles) {
          // (1.16.6) Snowfall Waltz: ice doubles of you dance out beside you and cut all they pass, as you do
          for (let i = 0; i < def.doubles.n; i++) {
            const da = a + (i % 2 ? 1 : -1) * def.doubles.spread * (1 + Math.floor(i / 2));
            const sp = len / Math.max(0.1, def.duration);
            this.shot2(p, da, { speed: sp, range: len, radius: (def.width || 2) * 0.6, pierce: 999, frost: def.frost || 0, fx: 'icedouble' }, dmg, slot, { life: def.duration + 0.05, deflectShots: true });
          }
        }
        if (def.hide > 0) p.hideT = Math.max(p.hideT || 0, def.duration + def.hide); // (1.14) Death's Stride
        if (def.qReset) p.cd.q = 0; // (1.31.1) Swift Step: the sword drawn again
        if (def.critBuff) { p.critBuffT = def.critBuff.dur; p.critBuffPct = def.critBuff.pct; this.emit('buff', { name: `+${def.critBuff.pct}% crit`, x: p.x, z: p.z }); } // (1.31) Swift Step
        if (def.turretBuff) { p.turretBuffT = def.turretBuff.dur; p.turretBuffD = def.turretBuff.dmg; p.rushT = Math.max(p.rushT || 0, def.turretBuff.dur); p.rushAs = Math.max(p.rushAs || 0, def.turretBuff.as); this.recalcStats(); } // (1.31) Rocket Dash
        p.dash = { t: 0, dur: def.duration, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg, refunded: false, slot, frost: def.frost || 0, deflect: !!def.deflect, width: def.width || 0, empower: def.empower || null, rush: def.rush || null, motes: def.motes || null, veil: def.veil || 0, faceId, quick: def.quick || null, stunAll: def.stunAll || 0 };
        if (def.wake) {
          // (0.98) Radiant Wake: light left along the glide burns what stands in it, again and again
          const W = def.wake;
          for (let i = 0; i < W.n; i++) {
            const u = (i + 0.5) / W.n, wx = p.x + (end.x - p.x) * u, wz = p.z + (end.z - p.z) * u;
            for (let j = 0; j < W.pulses; j++) this.delayed.push({ t: def.duration * u + 0.1 + j * W.gap, kind: 'seraphPulse', x: wx, z: wz, r: W.r, dmg: dmg * W.share, fx: 'wake', slot });
          }
        }
        p.moveTarget = null;
        this.emit('cast', { slot, fx: 'dash', x: p.x, z: p.z, dir: a, ex: end.x, ez: end.z });
        break;
      }
      case 'leap': {
        p.facing = a;
        const end = aimPoint();
        p.leap = { t: 0, dur: def.duration, sx: p.x, sz: p.z, ex: end.x, ez: end.z, dmg, radius, stun: def.stun || 0, slot, burn: def.burnLand || 0, fx2: def.fx2 || null }; // (1.14) a form's leaps: their own slot, burns
        p.moveTarget = null;
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: end.x, z: end.z, dir: 0, radius, t: 0, dur: def.duration, parryable: false };
        this.telegraphs.push(tele);
        p.leap.tele = tele;
        this.emit('cast', { slot, fx: 'leap', x: p.x, z: p.z, ex: end.x, ez: end.z });
        break;
      }
      case 'line': {
        p.facing = a;
        p.castLock = 0.16;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const rx = e.x - p.x;
          const rz = e.z - p.z;
          const held = this.castCaught && this.castCaught.has(e.id); // (1.74.17) it stood in it while it was cast
          const along = held ? Math.max(0, Math.min(range, rx * cos + rz * sin)) : rx * cos + rz * sin;
          if (!held && (along < -e.radius || along > range + e.radius)) continue;
          if (!held && Math.abs(rz * cos - rx * sin) > def.width / 2 + e.radius) continue;
          if (slot === 'q' && m.qSunder > 0) {
            e.vulnT = 4;
            e.vuln = m.qSunder;
          }
          this.hitEnemy(e, dmg * (def.far ? 1 + (def.far * Math.max(0, along)) / range : 1), { source: slot, forceCrit: slot === 'q' && m.qCrit }); // Bullseye Loop; (0.70) Javelin: further, harder
          if (def.shove && !e.dead && !e.def.boss && !e.def.dummy) { e.kx = cos * def.shove * 9; e.kz = sin * def.shove * 9; } // (1.53) blown back along the line (knockback slows at 9/s)
        }
        this.emit('cast', { slot, fx: def.castFx || 'line', x: p.x, z: p.z, dir: a, range, width: def.width });
        if (def.recoil) this.sigRecoil(a, def.recoil, slot, 'line'); // (1.53) and the hero the other way
        break;
      }
      case 'bolt': {
        p.facing = a;
        p.castLock = 0.12;
        const bolts = m[slot + 'Bolts'] || 1;
        for (let i = 0; i < bolts; i++) {
          const ba = a + (i - (bolts - 1) / 2) * 0.16;
          this.projectiles.push({
            id: this.nextId++, owner: 'player', kind: 'bolt', slot,
            x: p.x + dCos(ba) * 0.8, z: p.z + dSin(ba) * 0.8, px: p.x, pz: p.z,
            vx: dCos(ba) * def.speed, vz: dSin(ba) * def.speed, speed: def.speed,
            radius: 0.5, dmg: dmg * (bolts > 1 ? 0.65 : 1),
            splash: (def.splash || 0) * (m[slot + 'Radius'] || 1), splashMult: slot === 'q' && m.qSplashFull ? 1 : def.splashMult || 0,
            bleed: m[slot + 'Bleed'] || 0, ice: !!def.ice,
            parryable: false, reflected: false, life: range / def.speed, dead: false,
          });
        }
        this.emit('cast', { slot, fx: 'bolt', x: p.x, z: p.z, dir: a, ley: def.icon === 'ley_bolt' ? true : undefined }); // (1.31.3) its own sound
        break;
      }
      case 'smoulder': {
        // Smoulder (Pyromancer): burn stacks and a mark that makes burns bite harder.
        const c = aimPoint();
        p.facing = a;
        p.castLock = 0.14;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.x, e.z, c.x, c.z) > radius + e.radius) continue;
          this.addBurn(e, m.smoulderStacks || 2);
          e.smoulderT = 5;
          e.smoulderAmp = m.smoulderAmp || 0.5;
          this.hitEnemy(e, dmg, { source: slot });
        }
        this.emit('smoulder', { x: c.x, z: c.z, radius });
        this.emit('cast', { slot, fx: 'bolt', x: p.x, z: p.z, dir: a, ley: def.icon === 'ley_bolt' ? true : undefined }); // (1.31.3) its own sound
        break;
      }
      // ---------------------------------------------------------------- (0.70) borrowed skills
      case 'bloodoath': {
        // Blood Oath (from the Berserker): drained to 40% and held there; your own subclass's signature goes past its limits
        // (0.71.2) A toggle: on until you turn it off.
        p.cd[slot] = def.toggleCd || 3;
        if (p.oathOn) {
          p.oathOn = false;
          this.emit('buffEnd', { name: 'Blood Oath' });
          break;
        }
        const floor = p.stats.maxHp * def.hpTo;
        if (p.hp > floor) {
          const cost = p.hp - floor;
          p.hp = floor;
          this.emit('bloodCost', { x: p.x, z: p.z, amount: Math.round(cost) });
        }
        p.oathOn = true;
        p.castLock = 0.15;
        this.emit('cast', { slot, fx: 'frenzy', x: p.x, z: p.z, radius: 3 });
        this.emit('buff', { name: 'Blood Oath', x: p.x, z: p.z });
        this.emit('bloodOath', { x: p.x, z: p.z, what: (OATH[p.spec] || OATH.none).name });
        break;
      }
      case 'breath': {
        // Dragon's Breath (from the Pyromancer): a cone of fire, a stun, burns, and the ground left burning
        const angle = def.angle * (m[slot + 'Angle'] || 1);
        p.facing = a;
        p.castLock = 0.2;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const de = dist(e.x, e.z, p.x, p.z);
          if (de > range + e.radius || Math.abs(angDiff(dAtan2(e.z - p.z, e.x - p.x), a)) > angle / 2 + dAtan2(e.radius, Math.max(0.5, de))) continue;
          this.hitEnemy(e, dmg, { source: slot });
          if (e.dead) continue;
          this.addBurn(e, def.burn);
          if (!e.dead) { if (e.def.boss) this.addPosture(e, 1, false); else this.stun(e, def.stun); }
        }
        const c = this.clampToArena(p.x + cos * range * 0.55, p.z + sin * range * 0.55, p.radius);
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: c.x, z: c.z, dir: 0, radius: def.lingerRadius, t: 0, dur: def.linger, parryable: false };
        this.telegraphs.push(tele);
        this.startZone({ x: c.x, z: c.z, radius: def.lingerRadius, lasts: def.linger, tick: 0.5, dmg: (dmg * 0.6) / (def.linger / 0.5), total: dmg * 0.6, slow: 0, slowDur: 1, slot, tele, opening: 0, pin: 0, burn: 1 });
        this.emit('cast', { slot, fx: 'cone', x: p.x, z: p.z, dir: a, range, angle, fire: true });
        break;
      }
      case 'anchor': {
        // Anchor Shot (from the Bulwark): everything near where it lands is dragged together and stunned
        const c = aimPoint();
        p.facing = a;
        p.castLock = 0.16;
        this.pullStun(c.x, c.z, radius, def.stun, dmg, slot);
        this.emit('cast', { slot, fx: 'bolt', x: p.x, z: p.z, dir: a, ley: def.icon === 'ley_bolt' ? true : undefined }); // (1.31.3) its own sound
        break;
      }
      case 'snare': {
        // Smoke Snare (from the Bulwark): everything around you is dragged to you and stunned
        p.castLock = 0.14;
        this.pullStun(p.x, p.z, radius, def.stun, dmg, slot);
        break;
      }
      case 'blink': {
        // Blink Strike (from the Assassin): behind the enemy nearest your cursor; the next spell hits harder and crits
        const t = this.foeFor(x, z, 4, range, range + 1, range);
        if (!t) {
          p.cd[slot] = 0;
          this.emit('noTarget', { slot, x: p.x, z: p.z });
          return;
        }
        const ta = dAtan2(t.z - p.z, t.x - p.x);
        const stand = t.radius + p.radius + 0.5;
        const end = this.clampToArena(t.x + dCos(ta) * stand, t.z + dSin(ta) * stand, p.radius);
        this.emit('shadowSwap', { x: end.x, z: end.z, fx: p.x, fz: p.z });
        p.x = p.px = end.x;
        p.z = p.pz = end.z;
        p.facing = dAtan2(t.z - p.z, t.x - p.x);
        p.moveTarget = null;
        p.empowerT = 6;
        p.empowerMult = def.empower;
        p.empowerCrit = true;
        p.castLock = 0.1;
        if (def.burst > 0 && dmg > 0) {
          // (0.70.5) and a burst where you land
          for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= def.burst + e.radius) this.hitEnemy(e, dmg, { source: slot });
          this.emit('cast', { slot, fx: 'nova', x: p.x, z: p.z, radius: def.burst });
        }
        this.emit('buff', { name: 'Blink Strike', x: p.x, z: p.z });
        break;
      }
      case 'trap': {
        // Frost Trap (from the Frostbinder): waits; the first enemy on it freezes everything near
        const c = aimPoint();
        p.facing = a;
        p.castLock = 0.12;
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: c.x, z: c.z, dir: 0, radius: def.trigger, t: 0, dur: def.life, parryable: false };
        this.telegraphs.push(tele);
        this.delayed.push({ t: def.life, kind: 'trap', x: c.x, z: c.z, radius, trigger: def.trigger, freeze: def.freeze, dmg, tele, slot, arm: 0.5 });
        this.emit('cast', { slot, fx: 'zone', x: c.x, z: c.z, radius: def.trigger, channel: 0 });
        break;
      }
      case 'wall': {
        // Rimewall (Frostbinder): a box of ice across the aim line. See stepWalls.
        const c = aimPoint();
        p.facing = a;
        p.castLock = 0.18;
        const rot = a + Math.PI / 2;
        const oathWall = oath && oath.length && slot === 'r'; // (0.70) Blood Oath: a longer Rimewall that stuns longer
        const hw = (def.length * (m.wallLen || 1) * (oathWall ? oath.length : 1)) / 2;
        const dur = def.duration + (m.wallDur || 0);
        if (def.borrowed) for (const old of this.walls) if (old.pid === this.cur.pid && old.slot === slot && old.t > 0.05) old.t = 0.01; // (0.70.5) one borrowed wall at a time: the old one shatters
        const ob = { shape: 'box', x: c.x, z: c.z, hw, hd: 0.45, rot, kind: 'icewall' };
        this.obstacles = this.obstacles.concat([ob]); // a new array: the map's own list is never changed
        this.walls.push({ id: this.nextId++, pid: this.cur.pid, x: c.x, z: c.z, rot, hw, hd: 0.45, t: dur, dur, dmg, stun: (def.stun || 1) * (oathWall ? oath.stun : 1), ob, slot });
        // (0.56.3) It rises hard: everything it comes up beside is hit, given Hoarfrost and staggered.
        const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && this.wallDist(this.walls[this.walls.length - 1], e.x, e.z) <= 1.4 + e.radius);
        for (const e of near) {
          this.hitEnemy(e, dmg * (def.rise || 0.6), { source: slot });
          if (e.dead) continue;
          if (m.frostMax > 0) this.addFrost(e, 2);
          if (e.dead) continue;
          if (e.def.boss) this.addPosture(e, 1, false);
          else this.stun(e, 0.5);
        }
        // Anyone standing where it rises is pushed aside.
        for (const e of this.enemies) if (!e.dead) this.pushOut(e, e.radius);
        for (const h of this.heroes) if (!h.player.dead) this.pushOut(h.player, h.player.radius);
        this.emit('cast', { slot, fx: 'bolt', x: p.x, z: p.z, dir: a, ley: def.icon === 'ley_bolt' ? true : undefined }); // (1.31.3) its own sound
        this.emit('wallRise', { x: c.x, z: c.z, rot, hw });
        break;
      }
      case 'kunai': {
        // Starglass Kunai: one from you and one from each of your afterimages, all at the
        // enemy nearest the cursor (they follow it), or at the cursor with no one near it.
        const seek = def.seek ? this.enemyNear(x, z, def.seek, range) : null;
        const tx = seek ? seek.x : x, tz = seek ? seek.z : z;
        if (seek) {
          a = dAtan2(tz - p.z, tx - p.x);
          if (!Number.isFinite(a)) a = p.facing;
        }
        p.facing = a;
        p.castLock = 0.12;
        const group = { hit: new Set() };
        const from = [{ x: p.x, z: p.z, ang: a }];
        for (const s of this.shadows) {
          if (s.pid !== this.cur.pid) continue;
          let sa = dAtan2(tz - s.z, tx - s.x);
          if (!Number.isFinite(sa) || dist(tx, tz, s.x, s.z) < 0.3) sa = a;
          s.facing = sa;
          s.throwT = 0.25;
          from.push({ x: s.x, z: s.z, ang: sa });
          if (m.kunaiTwice) from.push({ x: s.x, z: s.z, ang: sa + 0.12 }); // Starglass Edge: two from each afterimage
        }
        const width = (def.width || 1) * (m[slot + 'Radius'] || 1);
        const kdmg = dmg * (p.veilT > 0 ? 1 + (m.veilKunai || 0) : 1); // (Starglass Edge: more while Veiled)
        for (const f of from) {
          const c = dCos(f.ang), sn = dSin(f.ang);
          this.projectiles.push({
            id: this.nextId++, owner: 'player', kind: 'kunai', slot, pid: this.cur.pid,
            x: f.x + c * 0.6, z: f.z + sn * 0.6, px: f.x, pz: f.z, vx: c * def.speed, vz: sn * def.speed, speed: def.speed,
            radius: width / 2, dmg: kdmg, group, repeat: p.veilT > 0 || p.spec === 'shadowdancer' ? 1 : def.repeat || 0.6, /* (1.14: a Shadowdancer's shadows always copy in full) */ slow: m[slot + 'Slow'] || 0, mark: def.mark || 0,
            pierce: def.pierce || 1, struck: def.pierce > 1 ? new Set() : null, // (1.3.2) the Long Kunai flies on through
            targetId: seek ? seek.id : null, // afterimages may be further off: a homing kunai flies a little longer
            parryable: false, reflected: false, life: (range / def.speed) * (seek ? 1.6 : 1), dead: false,
          });
        }
        this.emit('cast', { slot, fx: 'kunai', x: p.x, z: p.z, dir: a, count: from.length });
        break;
      }
      case 'orb': {
        // Frozen Orb: drifts to the cursor (see stepOrb), then shatters.
        p.facing = a;
        p.castLock = 0.14;
        const len = clamp(d, def.minRange || 0, range);
        const end = this.clampToArena(p.x + cos * len, p.z + sin * len, 0.5);
        const sx = p.x + cos * 0.8;
        const sz = p.z + sin * 0.8;
        this.projectiles.push({
          id: this.nextId++, owner: 'player', kind: 'orb', slot, pid: this.cur.pid,
          x: sx, z: sz, px: p.x, pz: p.z, vx: cos * def.speed, vz: sin * def.speed, speed: def.speed,
          radius: 0.6, dmg, left: Math.max(0, dHypot(end.x - sx, end.z - sz)), next: 0.05, tick: def.tick,
          aura: radius, burst: def.burst * (m[slot + 'Radius'] || 1), shard: def.shard, chill: def.chill,
          slow: def.slow, slowDur: def.slowDur, parryable: false, reflected: false, life: 99, dead: false,
        });
        this.emit('cast', { slot, fx: 'orb', x: p.x, z: p.z, dir: a });
        break;
      }
      case 'barrage': {
        // Arrows leave one after another (see stepPlayer); each is a basic attack.
        p.facing = dAtan2(target.z - p.z, target.x - p.x);
        p.barrage = { id: target.id, left: def.count + (m.wExtra || 0), t: 0, gap: def.gap, dmg: this.abilityDamage(slot), range: range + 2 };
        p.targetId = target.id;
        this.emit('cast', { slot, fx: 'barrage', x: target.x, z: target.z });
        break;
      }
      case 'strike': {
        p.targetId = target.id;
        p.moveTarget = null;
        p.autoAcquire = true;
        if (def.gap) {
          if (slot === 'r' && m.rShadow) this.addShadow('r', p.x, p.z, dAtan2(target.z - p.z, target.x - p.x));
          // Jump next to the target, then strike on arrival.
          const ta = def.borrowed ? dAtan2(target.z - p.z, target.x - p.x) : dAtan2(p.z - target.z, p.x - target.x); // (0.70) a borrowed blink lands behind it
          const stand = target.radius + p.radius + 0.4;
          const end = this.clampToArena(target.x + dCos(ta) * stand, target.z + dSin(ta) * stand, p.radius);
          p.dash = { t: 0, dur: 0.14, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, width: 0, strike: { id: target.id, dmg } };
          this.emit('cast', { slot, fx: 'dash', x: p.x, z: p.z, dir: dAtan2(end.z - p.z, end.x - p.x), ex: end.x, ez: end.z });
        } else {
          p.castLock = 0.12;
          this.strike(target, slot, dmg);
        }
        break;
      }
      case 'zone': {
        const c = aimPoint();
        const ticks = Math.max(1, Math.round(def.duration / def.tick));
        const lasts = def.duration + (m[slot + 'Duration'] || 0); // Endless Rain adds ticks, each as strong as before
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: c.x, z: c.z, dir: 0, radius, t: 0, dur: lasts + (def.channel || 0), parryable: false };
        this.telegraphs.push(tele);
        const zone = { x: c.x, z: c.z, radius, lasts, tick: def.tick, dmg: dmg / ticks, total: dmg, slow: def.slow || 0, slowDur: def.slowDur || 1, slot, tele, opening: def.opening || 0, pin: def.pin || 0, burn: def.burnTick || 0 };
        p.facing = a;
        if (def.channel) {
          // (0.51) Arrow Storm is drawn for a second, slowed, and only then loosed
          p.channel = { kind: 'zone', t: def.channel, dur: def.channel, slow: def.channelSlow || 0.6, slot, zone, tele };
          p.castLock = 0.05;
        } else {
          this.startZone(zone);
          p.castLock = 0.16;
        }
        if (def.mend && this.tide && this.tide.state === 'on') for (const tr of this.troops || []) if (!tr.dead && dist(tr.x, tr.z, c.x, c.z) <= radius) this.troopMend(tr, tr.maxHp * def.mend); // (0.94) Halo of Mercy
        this.emit('cast', { slot, fx: 'zone', x: c.x, z: c.z, radius, channel: def.channel || 0, halo: def.halo || undefined });
        break;
      }
      case 'hurricane': {
        // Hurricane (Windrunner): a burst of speed, arrows at everything nearby, and the roll is ready.
        p.hurricaneT = def.duration + (m.rDuration || 0);
        p.hurricaneAs = def.as;
        p.cd.e = 0;
        p.castLock = 0.1;
        this.recalcStats();
        this.emit('cast', { slot, fx: 'hurricane', x: p.x, z: p.z });
        this.emit('buff', { name: 'Hurricane', x: p.x, z: p.z });
        break;
      }
      case 'fireclones': {
        // (0.81.3) Ember Clones: copies of you in fire fly out at the nearest enemies, strike, and leap on
        p.facing = a;
        p.castLock = 0.18;
        const clones = p.fireClones || (p.fireClones = []);
        const n = def.count || 3;
        const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= (def.seek || 11) + e.radius).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z));
        for (let i = 0; i < n; i++) {
          const fa = a + (i - (n - 1) / 2) * 0.7;
          const t = near.length ? near[i % near.length] : null;
          clones.push({ id: this.nextId++, x: p.x + dCos(fa) * 0.8, z: p.z + dSin(fa) * 0.8, px: p.x, pz: p.z, facing: fa, targetId: t ? t.id : null, strikes: def.strikes || 4, life: def.life || 4.5, wait: 0.12 * i, hitT: 0, dmg, burn: def.burn || 2, burst: def.burst || 2.6, speed: def.speed || 20, seek: def.seek || 11, slot, last: null });
        }
        this.emit('cast', { slot, fx: 'fireclones', x: p.x, z: p.z, n });
        break;
      }
      case 'rimehalo': {
        // (0.81.3) Rime Halo: a ring of rime round you and each of your Shadows; shots that cross it fly back
        p.castLock = 0.15;
        p.rimeT = def.duration || 6;
        p.rimeR = def.radius || 4.5;
        p.rimeTick = def.tick || 0.5;
        p.rimeDmg = dmg;
        p.rimeFrost = def.tickFrost || 1;
        p.rimeSlot = slot;
        const centers = this.rimeCenters();
        const hit = new Set();
        for (const c of centers) {
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || hit.has(e) || dist(e.x, e.z, c.x, c.z) > p.rimeR + e.radius) continue;
            hit.add(e);
            this.hitEnemy(e, dmg * (def.burst || 2.4), { source: slot });
            if (!e.dead) this.addFrost(e, def.frost || 2);
          }
          this.emit('iceGuard', { x: c.x, z: c.z, radius: p.rimeR, halo: true });
        }
        this.emit('cast', { slot, fx: 'rimehalo', x: p.x, z: p.z, radius: p.rimeR });
        break;
      }
      case 'deadeye': {
        // Deadeye (Sharpshooter, 0.42; 0.51: drawn for a second, slowed, then loosed, and it pierces)
        p.facing = a;
        const oathEye = oath && oath.noChannel && slot === 'r';
        if (oathEye) {
          // (0.70) Blood Oath: no draw, far wider, harder, and it goes through everything
          this.fireDeadeye(a, range, def.width * oath.width, dmg * oath.mult, slot);
          p.castLock = 0.2;
        } else if (def.channel) {
          p.channel = { kind: 'deadeye', t: def.channel, dur: def.channel, slow: def.channelSlow || 0.6, slot, a, range, width: def.width, dmg, marks: empCrit ? 2 : 1 }; // (1.14) Steady Breath: two Wyrmmarks
          p.castLock = 0.05;
          this.emit('cast', { slot, fx: 'aim', x: p.x, z: p.z, dir: a, range, channel: def.channel });
        } else {
          this.fireDeadeye(a, range, def.width, dmg, slot);
          p.castLock = 0.32;
        }
        break;
      }
      case 'focus': {
        // Steady Breath (Sharpshooter): the next ability hits harder and always crits.
        p.empowerT = def.time;
        p.empowerMult = def.mult + (m.wEmpower || 0);
        p.empowerCrit = true;
        p.swingCount = Math.ceil((p.swingCount + 1) / m.critEvery) * m.critEvery - 1; // the next basic is Steady Aim's
        if (m.focusRcd > 0 && p.cd.r > 0) this.cdShave('r', m.focusRcd); // One Shot
        p.castLock = 0.1;
        this.emit('cast', { slot, fx: 'focus', x: p.x, z: p.z });
        this.emit('buff', { name: 'Steady Breath', x: p.x, z: p.z });
        break;
      }
      case 'ricochet': {
        // Ricochet (Sharpshooter): an arrow glancing from enemy to enemy, each within range of the last.
        if (def.kindle) {
          // (1.30) Dragonfire Ricochet: and the next Wyrmshot is a great one
          p.kindle = { n: def.kindle.n, mult: def.kindle.mult, splash: def.kindle.splash };
          this.emit('cast', { slot, fx: 'kindle', x: p.x, z: p.z, noMove: true });
          if (!target) break;
        }
        const first = target;
        const chain = [first];
        const most = 1 + (def.bounces || 5) + (m.qBounces || 0);
        while (chain.length < most) {
          const last = chain[chain.length - 1];
          let best = null, bd = range;
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || chain.includes(e)) continue;
            const de = dist(e.x, e.z, last.x, last.z) - e.radius;
            if (de < bd) { bd = de; best = e; }
          }
          if (!best) break;
          chain.push(best);
        }
        if (!p.hold) { // (1.30) not while a Wyrmshot is drawn: the draw keeps its aim
          p.facing = dAtan2(first.z - p.z, first.x - p.x);
          p.castLock = 0.14;
        }
        let t = 0, fx = p.x, fz = p.z;
        const pts = [[p.x, p.z]];
        for (const e of chain) {
          t += dist(fx, fz, e.x, e.z) / def.speed;
          fx = e.x;
          fz = e.z;
          pts.push([e.x, e.z]);
          const far = m.qFar > 0 && dist(p.x, p.z, e.x, e.z) > 10 ? 1 + m.qFar : 1; // Bullseye Loop
          this.delayed.push({ t, kind: 'ricochet', id: e.id, dmg: dmg * far, crit: empCrit || m.qCrit, sunder: m.qSunder || 0, slot, burst: def.burst || null });
        }
        this.emit('cast', { slot, fx: 'ricochet', x: p.x, z: p.z, pts, speed: def.speed, big: def.big || undefined, noMove: p.hold ? true : undefined });
        break;
      }
      case 'frenzy': {
        // Crimson Oath (Berserker): pay in blood, then you cannot fall for a while.
        // (0.71.2) A toggle: on until you turn it off, and while it is on you are held at 40% health.
        p.cd[slot] = def.toggleCd || 3;
        if (p.frenzyOn) {
          p.frenzyOn = false;
          this.emit('buffEnd', { name: 'Crimson Oath' });
          break;
        }
        p.frenzyOn = true;
        dmg *= 1 + (m.oathRoar || 0);
        const floor = p.stats.maxHp * def.hpTo;
        if (p.hp > floor) {
          const cost = p.hp - floor;
          p.hp = floor;
          this.emit('bloodCost', { x: p.x, z: p.z, amount: Math.round(cost) });
        }
        if (m.bloodRage && !p.bloodied) {
          p.bloodied = true; // Bloodied from this moment, so the roar's drain already stops below half
          this.recalcStats();
          this.emit('bloodied', { on: true, x: p.x, z: p.z });
        }
        p.castLock = 0.15;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.x, e.z, p.x, p.z) <= radius + e.radius) this.hitEnemy(e, dmg, { source: slot });
        }
        this.emit('cast', { slot, fx: 'frenzy', x: p.x, z: p.z, radius });
        this.emit('buff', { name: 'Crimson Oath', x: p.x, z: p.z });
        break;
      }
      case 'bastion': {
        // Hold the Line (Bulwark): drag everything in, make it fight you, and shield everyone close.
        p.castLock = 0.18;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const de = dist(e.x, e.z, p.x, p.z);
          if (de > radius + e.radius && !(this.castCaught && this.castCaught.has(e.id))) continue; // (1.74.17) or it stood in it while it was cast
          this.hitEnemy(e, dmg, { source: slot });
          if (e.dead) continue;
          e.tauntPid = this.cur.pid;
          e.tauntT = def.taunt;
          e.tauntVuln = m.tauntVuln || 0;
          // (0.71.6) a harder drag: everything right up to you (a boss a fifth of the way)
          const gap = Math.max(0, de - (e.radius + p.radius + 0.4)) * (e.def.boss ? BASTION_BOSS_PULL : 1.1);
          const de1 = Math.max(de, 0.01);
          e.kx = ((p.x - e.x) / de1) * gap * 9;
          e.kz = ((p.z - e.z) / de1) * gap * 9;
          if (!e.def.boss) {
            if (!e.def.heavy) this.stun(e, def.stun);
          } else this.addPosture(e, 1, false);
          if (m.wFrostSpin > 0 && !e.dead) this.addFrost(e, m.frostMax || 6); // (0.71.6) Glacier Spin: frozen solid at once
        }
        if (m.wFrostSpin > 0) {
          // (0.71.6) Glacier Spin: Hold the Line is a Rimewall round you too, for as long as it holds
          p.frostSpinT = Math.max(p.frostSpinT || 0, def.duration + (m.rDuration || 0));
          p.frostSpinR = Math.max(p.frostSpinR || 0, 4.8);
          this.emit('iceGuard', { x: p.x, z: p.z, radius: p.frostSpinR });
        }
        p.bastionT = def.duration + (m.rDuration || 0);
        this.emit('cast', { slot, fx: 'bastion', x: p.x, z: p.z, radius });
        this.emit('buff', { name: 'Hold the Line', x: p.x, z: p.z });
        if (p.spec === 'bulwark' && !this.recasting) this.enterForm('bulwark'); // (1.14) the Aegis
        break;
      }
      case 'seraphLance': {
        // (0.94) Dawnlance: a lance of dawn that seeks the foe you aimed at, and bursts on it
        const t = this.seraphTarget(x, z, range);
        const la = t ? dAtan2(t.z - p.z, t.x - p.x) : a;
        p.facing = la;
        p.castLock = 0.12;
        this.projectiles.push({ id: this.nextId++, owner: 'player', kind: 'lance', slot, pid: this.cur.pid, targetId: t ? t.id : null, x: p.x + dCos(la) * 0.8, z: p.z + dSin(la) * 0.8, px: p.x, pz: p.z, vx: dCos(la) * def.speed, vz: dSin(la) * def.speed, speed: def.speed, radius: 0.6, dmg, splash: def.splash, splashMult: 0.6, parryable: false, reflected: false, life: range / def.speed + 0.4, dead: false });
        this.emit('cast', { slot, fx: 'line', x: p.x, z: p.z, dir: la, range: 0, width: 0, seraphShot: true });
        break;
      }
      case 'seraphLaser': {
        // (0.98) Dawnlance: a ray of dawn to the foe aimed at, glancing on from foe to foe (Prism Lance: first
        // straight through a line, then breaking into rays on the last thing it struck)
        const SPEED = 90;
        let first = this.seraphTarget(x, z, range);
        p.facing = first ? dAtan2(first.z - p.z, first.x - p.x) : a;
        p.castLock = 0.12;
        const pts = [[p.x, p.z]];
        const chain = [];
        let t = 0, line = null;
        if (def.line) {
          const la = p.facing, c = dCos(la), sn = dSin(la);
          const hit = [];
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn') continue;
            const rx = e.x - p.x, rz = e.z - p.z, along = rx * c + rz * sn;
            if (along < -e.radius || along > range + e.radius || Math.abs(rz * c - rx * sn) > def.line / 2 + e.radius) continue;
            hit.push([e, along]);
          }
          hit.sort((u, v) => u[1] - v[1]);
          for (const [e, along] of hit) this.delayed.push({ t: along / SPEED, kind: 'ricochet', id: e.id, dmg, crit: false, sunder: 0 });
          line = { a: la, len: range, hit: hit.map(([e]) => e) };
          first = hit.length ? hit[hit.length - 1][0] : null;
          if (first) t = hit[hit.length - 1][1] / SPEED;
          pts.push([p.x + c * (first ? hit[hit.length - 1][1] : range), p.z + sn * (first ? hit[hit.length - 1][1] : range)]);
        }
        if (first) {
          chain.push(first);
          const seen = new Set([first]);
          if (line) for (const e of line.hit) seen.add(e); // (the rays go on to others)
          while (chain.length < 1 + (def.bounces || 0)) {
            const last = chain[chain.length - 1];
            let best = null, bd = def.bounceRange || 10;
            for (const e of this.enemies) {
              if (e.dead || e.state === 'spawn' || seen.has(e)) continue;
              const de = dist(e.x, e.z, last.x, last.z) - e.radius;
              if (de < bd) [best, bd] = [e, de];
            }
            if (!best) break;
            chain.push(best);
            seen.add(best);
          }
          let fx = def.line ? first.x : p.x, fz = def.line ? first.z : p.z, fall = 1;
          chain.forEach((e, i) => {
            if (i > 0) fall *= def.falloff || 0.85; // (multiplied, not Math.pow: the same on every machine)
            if (def.line && i === 0) return; // (struck by the beam already)
            t += dist(fx, fz, e.x, e.z) / SPEED;
            [fx, fz] = [e.x, e.z];
            pts.push([e.x, e.z]);
            this.delayed.push({ t, kind: 'ricochet', id: e.id, dmg: dmg * fall, crit: false, sunder: 0 });
          });
        } else if (!def.line) {
          const len = Math.min(d, range);
          pts.push([p.x + cos * len, p.z + sin * len]);
        }
        this.emit('cast', { slot, fx: 'seraphLaser', x: p.x, z: p.z, dir: p.facing, pts, line: line ? { a: line.a, len: line.len } : null, noMove: true });
        break;
      }
      case 'seraphBeam': {
        // (0.98) Sunfall: a beam of sunlight that hunts the foe aimed at, then the next
        const t0 = this.seraphTarget(x, z, range);
        const c = t0 ? { x: t0.x, z: t0.z } : aimPoint();
        p.facing = a;
        p.castLock = 0.2;
        p.seraphBeam = { x: c.x, z: c.z, id: t0 ? t0.id : null, left: def.duration, tick: 0, every: def.tick, dmg, r: def.radius, chase: def.chase, range, slot };
        this.emit('cast', { slot, fx: 'sunfall', x: c.x, z: c.z, radius: def.radius, dur: def.duration, noMove: true });
        break;
      }
      case 'seraphAscend': {
        // (0.98) Ascension
        p.ascendT = def.duration;
        p.castLock = 0.3;
        this.emit('cast', { slot, fx: 'ascend', x: p.x, z: p.z, dur: def.duration, noMove: true });
        this.emit('buff', { name: 'Ascension', x: p.x, z: p.z });
        break;
      }
      case 'seraphChoir': {
        // (0.94) Choir of Eyes: one eye to each foe near where you aimed
        const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= range + e.radius).sort((u, v) => dist(u.x, u.z, x, z) - dist(v.x, v.z, x, z));
        if (def.focus) {
          // (0.98) Seraphic Barrage: every bolt at the one foe aimed at, curving in from either side
          const t = this.seraphTarget(x, z, range);
          near.length = 0;
          if (t) near.push(t);
        }
        p.facing = a;
        p.castLock = 0.12;
        for (let i = 0; i < def.count; i++) {
          const t = near.length ? near[i % near.length] : null;
          const ea = (t ? dAtan2(t.z - p.z, t.x - p.x) : a) + (i - (def.count - 1) / 2) * (def.focus ? 0.6 : 0.45);
          this.projectiles.push({ id: this.nextId++, owner: 'player', kind: def.focus ? 'holy' : 'eye', slot, pid: this.cur.pid, targetId: t ? t.id : null, x: p.x + dCos(ea) * 1.2, z: p.z + dSin(ea) * 1.2, px: p.x, pz: p.z, vx: dCos(ea) * def.speed, vz: dSin(ea) * def.speed, speed: def.speed, radius: 0.5, dmg, parryable: false, reflected: false, life: range / def.speed + 0.6, dead: false });
        }
        this.emit('cast', { slot, fx: 'line', x: p.x, z: p.z, dir: a, range: 0, width: 0, seraphShot: true });
        break;
      }
      case 'seraphRain': {
        // (0.94) Rain of Eyes: rays down on the foes about where you aimed, one after another
        const c = aimPoint();
        const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, c.x, c.z) <= def.radius + e.radius).sort((u, v) => dist(u.x, u.z, c.x, c.z) - dist(v.x, v.z, c.x, c.z));
        p.facing = a;
        p.castLock = 0.2;
        for (let i = 0; i < def.rays; i++) {
          const t = near.length ? near[i % near.length] : null;
          this.delayed.push({ t: 0.1 + i * def.gap, kind: 'seraphRay', id: t ? t.id : null, x: t ? t.x : c.x + dCos(i * 2.4) * def.radius * 0.5, z: t ? t.z : c.z + dSin(i * 2.4) * def.radius * 0.5, dmg, slot, stun: def.stun || 0 });
        }
        this.emit('cast', { slot, fx: 'zone', x: c.x, z: c.z, radius: def.radius, noMove: true });
        break;
      }
      case 'meteor': {
        const c = aimPoint();
        const instant = oath && oath.instant && slot === 'r'; // (0.70) Blood Oath: Cinderfall lands at once, wider and harder
        const delay = instant ? 0.05 : def.delay * (m[slot + 'Delay'] || 1);
        if (instant) {
          radius *= oath.radius;
          dmg *= oath.mult;
        }
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: c.x, z: c.z, dir: 0, radius, t: 0, dur: delay, parryable: false };
        this.telegraphs.push(tele);
        this.delayed.push({ t: delay, kind: 'quake', x: c.x, z: c.z, radius, dmg, tele, stun: def.stun || 0, slot, fx: def.fist ? 'hand' : def.burnZone ? 'cinderfall' : def.windy ? 'downburst' : 'skyfall', burnZone: def.burnZone || null, track: def.track && this.seraphTrackId != null ? this.seraphTrackId : null, big: this.cls === 'mage' && !def.fist && !p.possess ? true : undefined }); // (1.31.3) big: a mage's meteor (its own landing sound) // (0.94) the Seraph's Hand of Heaven (0.98: it follows its foe down)
        p.facing = a;
        p.castLock = 0.2;
        this.emit('cast', { slot, fx: 'meteor', x: c.x, z: c.z, radius, delay, fist: def.fist || undefined, tele: tele.id, big: this.cls === 'mage' && !def.fist && !p.possess ? true : undefined });
        break;
      }
      default:
        this.castKit2(def, slot, x, z, { a, d, range, radius, dmg, aimPoint }); // (1.14) the new kinds of skill (sim/forms.js)
    }
    if (def.fx2) this.emit('fx2', { fx: def.fx2, slot, x: p.x, z: p.z, dir: p.facing, ex: p.dash ? p.dash.ex : p.leap ? p.leap.ex : p.x, ez: p.dash ? p.dash.ez : p.leap ? p.leap.ez : p.z, dur: p.dash ? p.dash.dur : p.leap ? p.leap.dur : def.duration || 0, radius, echo: this.recasting ? true : undefined }); // (1.14) its own look
    if (!this.recasting) {
      // (0.70) borrowed passives that answer a cast
      if (m.echoQ > 0 && slot === 'q') this.delayed.push({ t: 0.3, kind: 'recast', slot, x, z, mult: m.echoQ }); // a shade casts it again
      else if (m.shadeCast > 0 && ['q', 'w', 'e', 'r'].includes(slot)) this.shadeCopy(slot, def, x, z, dmg, m.shadeCast); // (0.93) every skill
      if (m.castMotes > 0 && slot !== 'd' && slot !== 'f') this.looseCastMotes(m.castMotes);
      if (m.galeCast > 0 && slot !== 'd' && slot !== 'f') this.galeRain(m.galeCast, m.galeCastDmg); // (0.93) the wind answers a skill (0.96: as falling arrows)
      const grav = slot === 'r' ? m.rGravity : slot === 'w' ? m.wGravity : 0;
      if (grav > 0) {
        const c = aimPoint();
        this.pullStun(c.x, c.z, grav, 1.5, 0, slot, m.gravityVuln || 0); // Gravity Anchor: drawn in first, then the spell lands
      }
      if (m.wFrostSpin > 0 && slot === 'w') {
        // (0.71.4) Glacier Spin: a Rimewall turned round you for as long as you spin
        const spinFor = def.type === 'spin' ? def.duration + (m.wSpinTime || 0) : 0;
        p.frostSpinT = Math.max(p.frostSpinT || 0, spinFor + m.wFrostSpin);
        p.frostSpinR = Math.max(3.2, (def.radius || 4) * reach + 0.6);
        this.emit('iceGuard', { x: p.x, z: p.z, radius: p.frostSpinR }); // (0.72) its own look and sound
      }
      if (m.wTornado > 0 && slot === 'w') {
        const tr = 3.2, td = p.stats.ad * (m.wTornadoDmg || 0.25);
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: p.x, z: p.z, dir: 0, radius: tr, t: 0, dur: m.wTornado, parryable: false };
        this.telegraphs.push(tele);
        this.startZone({ x: p.x, z: p.z, radius: tr, lasts: m.wTornado, tick: 0.5, dmg: td, total: td * (m.wTornado / 0.5), slow: 0.2, slowDur: 1, slot: 'w', tele, opening: 0, pin: 0 });
      }
    }
    if (m.stormcaller && this.cls === 'mage') {
      // Wishfall: every third ability calls down a shard of the star on the cursor.
      p.spellCount = (p.spellCount || 0) + 1;
      if (p.spellCount % 3 === 0) {
        const len = Math.min(d, 13);
        const c = this.clampToArena(p.x + cos * len, p.z + sin * len, 0.5);
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: c.x, z: c.z, dir: 0, radius: 3, t: 0, dur: 0.45, parryable: false };
        this.telegraphs.push(tele);
        this.delayed.push({ t: 0.45, kind: 'quake', x: c.x, z: c.z, radius: 3, dmg: p.stats.ad * 1.6 * this.pot('stormcaller'), tele, slot: 'wish', fx: 'starfall' });
      }
    }
  }

  /**
   * (1.27.1) The Echo Ring's skill augments, after a cast (each a mod named <slot>Aug<What>):
   *  Echo: the skill again 0.35 s later at that share (one that carries you: carries you again, the same way);
   *  Star: a falling star where you aimed (or where you land), that much attack damage;
   *  Storm: a whirling storm there for that many seconds; Comet: an impact where you land, stunning;
   *  Twin: a skill that carries you does it again straight after; Motes: that many seeking star motes.
   */
  augAfterCast(slot, def, x, z, aimPoint, startX, startZ) {
    const p = this.player, m = this.mods, ad = p.stats.ad;
    const mv = p.dash || p.leap || null;
    const moved = !!mv || dist(p.x, p.z, startX, startZ) > 1.5;
    const land = mv ? { x: mv.ex, z: mv.ez } : moved ? { x: p.x, z: p.z } : aimPoint();
    const wait = mv ? Math.max(0.05, mv.dur || 0.25) : 0;
    const twin = m[slot + 'AugTwin'] || 0;
    let echo = m[slot + 'AugEcho'] || 0;
    if (echo > 0 && !moved && (def.hold || def.channel || !ECHOABLE.has(def.type))) {
      // a skill that can't simply be cast again (held, channelled, a stance or a summons): its echo falls as a star
      const c = aimPoint();
      const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: c.x, z: c.z, dir: 0, radius: 3, t: 0, dur: 0.45, parryable: false };
      this.telegraphs.push(tele);
      this.delayed.push({ t: 0.45, kind: 'quake', x: c.x, z: c.z, radius: 3, dmg: ad * 2.5 * echo, tele, slot, fx: 'starfall' });
      echo = 0;
    }
    if ((echo > 0 && moved) || twin > 0) {
      // the same way again, as far again, from where you land
      const a = dAtan2(land.z - startZ, land.x - startX), far = Math.max(4, dist(land.x, land.z, startX, startZ));
      this.delayed.push({ t: wait + 0.06, kind: 'recast', slot, x: land.x + dCos(a) * far, z: land.z + dSin(a) * far, mult: Math.max(echo, twin, 1) });
      if (twin > 0) {
        // and it comes down hard at the end of the second
        const end = this.clampToArena(land.x + dCos(a) * far, land.z + dSin(a) * far, p.radius);
        this.delayed.push({ t: wait * 2 + 0.1, kind: 'quake', x: end.x, z: end.z, radius: 3, dmg: ad * 1.4, stun: 0.4, slot, fx: 'aftershock' });
      }
    } else if (echo > 0) this.delayed.push({ t: 0.35, kind: 'recast', slot, x, z, mult: echo });
    const star = m[slot + 'AugStar'] || 0;
    if (star > 0) {
      const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: land.x, z: land.z, dir: 0, radius: 3, t: 0, dur: wait + 0.45, parryable: false };
      this.telegraphs.push(tele);
      this.delayed.push({ t: wait + 0.45, kind: 'quake', x: land.x, z: land.z, radius: 3, dmg: ad * star, tele, slot, fx: 'starfall' });
    }
    const comet = m[slot + 'AugComet'] || 0;
    if (comet > 0) this.delayed.push({ t: wait, kind: 'quake', x: land.x, z: land.z, radius: 3.5, dmg: ad * comet, stun: 0.6, slot, fx: 'aftershock' });
    const storm = m[slot + 'AugStorm'] || 0;
    if (storm > 0) {
      const tr = 3.4, td = ad * 0.3;
      const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: land.x, z: land.z, dir: 0, radius: tr, t: 0, dur: wait + storm, parryable: false };
      this.telegraphs.push(tele);
      this.startZone({ x: land.x, z: land.z, radius: tr, lasts: storm, tick: 0.5, dmg: td, total: td * (storm / 0.5), slow: 0.3, slowDur: 1, slot, tele, opening: 0, pin: 0 });
    }
    const motes = m[slot + 'AugMotes'] || 0;
    if (motes > 0) this.looseCastMotes(motes, 0.9);
    const grav = m[slot + 'AugGrav'] || 0;
    if (grav > 0) { const c = moved ? land : aimPoint(); this.pullStun(c.x, c.z, grav, 0.7, 0, slot); } // everything round it dragged into the middle and held
  }

  /** Areas that keep hurting for a while (Arrow Storm). */
  /**
   * A damage zone begins (Arrow Storm, Pyromancer fire...). (0.51) Arrow Storm opens with Skyfall: the
   * first arrows land together, a heavy volley worth `opening` of the whole storm, pinning everything
   * inside (90% slower for `pin` seconds), before the rain.
   */
  startZone(z) {
    const p = this.player;
    z.tele.t = 0;
    z.tele.dur = z.lasts;
    if (!this.telegraphs.includes(z.tele)) this.telegraphs.push(z.tele);
    this.zones.push({ x: z.x, z: z.z, radius: z.radius, left: z.lasts, dur: z.lasts, next: z.opening ? z.tick : 0, tick: z.tick, dmg: z.dmg, slow: z.slow, slowDur: z.slowDur, slot: z.slot, tele: z.tele });
    if (z.opening) {
      this.emit('zoneLoose', { x: p.x, z: p.z, tx: z.x, tz: z.z, radius: z.radius });
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || dist(e.x, e.z, z.x, z.z) > z.radius + e.radius) continue;
        if (z.pin) {
          e.slowT = Math.max(e.slowT || 0, z.pin);
          e.slow = Math.max(e.slow || 0, 0.9);
        }
        this.hitEnemy(e, z.total * z.opening, { source: z.slot, heavy: true });
      }
    }
  }

  /**
   * Deadeye (0.51): one shot along a line that pierces up to 3 times. Each enemy after the first takes less
   * and something more: the 2nd is Marked (takes 20% more for 5 s), the 3rd Pinned (stunned 1.5 s), and the
   * 4th Splinters, the arrow bursting into shards that hit everything near it.
   */
  fireDeadeye(a, range, width, dmg, slot, marks = 1, caught = null) {
    const p = this.player;
    const cos = dCos(a), sin = dSin(a);
    const hits = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const rx = e.x - p.x, rz = e.z - p.z;
      const along = rx * cos + rz * sin;
      const was = !!(caught && caught.includes(e.id)); // (1.56) it stood on the line while the shot was drawn: it does not step out of it
      if (!was && (along < -e.radius || along > range + e.radius)) continue;
      if (!was && Math.abs(rz * cos - rx * sin) > width / 2 + e.radius) continue;
      hits.push({ e, along: Math.max(0, along) });
    }
    hits.sort((x, y) => x.along - y.along);
    const P = DEADEYE_PIERCE;
    const def = this.kit[slot] || {};
    const oath = this.perkOf();
    const all = !!(oath && oath.noChannel && slot === 'r'); // (0.70) a Blood Oath Deadeye goes through everything
    const struck = all ? hits : hits.slice(0, P.mult.length);
    struck.forEach(({ e }, i) => {
      if (e.dead) return;
      this.hitEnemy(e, dmg * P.mult[Math.min(i, P.mult.length - 1)], { source: slot, forceCrit: true, heavy: true });
      if (e.dead) return;
      if (slot === 'r' && !this.shadeFiring && !this.recasting) this.addWyrmmark(e, marks); // (1.14) Wyrmmarks: three wake the dragon
      if (def.lance) {
        // (0.70) Elemental Lance: burns for a Pyromancer, Hoarfrost for a Frostbinder, both (halved) before either
        const sp = this.player.spec;
        if (sp !== 'frostbinder') this.addBurn(e, sp === 'pyromancer' ? def.lance.burn : def.lance.burn / 2);
        if (sp !== 'pyromancer' && !e.dead) this.addFrost(e, sp === 'frostbinder' ? def.lance.frost : Math.ceil(def.lance.frost / 2));
        if (e.dead) return;
      }
      if (i === 1) {
        e.vulnT = Math.max(e.vulnT || 0, P.markTime);
        e.vuln = Math.max(e.vuln || 0, P.mark);
      } else if (i === 2) this.stun(e, e.def.boss ? P.pin * 0.4 : P.pin);
      else if (i === 3) {
        for (const o of this.enemies) if (o !== e && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= P.splinterR + o.radius) this.hitEnemy(o, dmg * P.splinter, { source: slot });
        this.emit('burst', { x: e.x, z: e.z, radius: P.splinterR, color: 0xfff0b0 });
      }
    });
    const last = struck.length ? struck[struck.length - 1] : null;
    this.emit('cast', { slot, fx: 'deadeye', x: p.x, z: p.z, dir: a, range: last ? Math.max(1, last.along) : range, width, last: true, hit: !!last, tx: last ? last.e.x : null, tz: last ? last.e.z : null, pierced: Math.max(0, struck.length - 1), noMove: true, echo: this.shadeFiring || undefined });
    if (slot === 'r' && this.mods.shadeEye > 0 && p.shadeAt && !this.shadeFiring && !def.lance) {
      // (0.81.3) Umbra Gemina: the shadow draws with you, and looses a breath later
      this.delayed.push({ t: 0.22, kind: 'shadeEye', a, range, width, dmg: dmg * this.mods.shadeEye, slot });
    }
  }

  stepZones(dt) {
    if (!this.zones.length) return;
    for (const zn of this.zones) {
      zn.left -= dt;
      zn.next -= dt;
      if (zn.tele) zn.tele.t = zn.dur - zn.left;
      if (zn.pull > 0) {
        // (1.14) Cyclone: drags everything in it to its eye
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || e.def.boss) continue;
          const de = dist(e.x, e.z, zn.x, zn.z);
          if (de > zn.radius + e.radius || de < 0.6) continue;
          e.kx = ((zn.x - e.x) / de) * Math.min(zn.pull, de * 3);
          e.kz = ((zn.z - e.z) / de) * Math.min(zn.pull, de * 3);
        }
      }
      if (zn.next <= 0) {
        zn.next += zn.tick;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (zn.segs ? !zn.segs.some((g) => segDist(e.x, e.z, g) <= zn.width / 2 + e.radius) : dist(e.x, e.z, zn.x, zn.z) > zn.radius + e.radius) continue; // (1.14) a line of fire
          if (zn.slow) {
            e.slowT = zn.slowDur;
            e.slow = zn.slow;
          }
          if (zn.burn) this.addBurn(e, zn.burn, !!zn.exact); // (1.14: the new kits count exact stacks)
          if (zn.dmg > 0) this.hitEnemy(e, zn.dmg, { source: zn.slot });
        }
        if (!zn.segs) this.emit(zn.fire ? 'emberTick' : 'zoneTick', { x: zn.x, z: zn.z, radius: zn.radius, storm: zn.storm || undefined });
      }
      if (zn.left <= 0) {
        zn.done = true;
        this.telegraphs = this.telegraphs.filter((t) => t !== zn.tele);
      }
    }
    this.zones = this.zones.filter((zn) => !zn.done);
  }

  /** Things that happen a moment after a cast (Twin Cleave, Aftershock). */
  stepDelayed(dt) {
    if (!this.delayed.length) return;
    const p = this.player;
    for (const d of this.delayed) {
      d.t -= dt;
      if (d.tele) d.tele.t = d.tele.dur - d.t;
      // (1.56) Ko Ko: "skills with longer casting time (especially the ultimate) should still connect even if the enemy
      // dashes out of it (so long as it was within the indicator while channeling at any point it will hit the enemy)".
      // A strike that falls after a wait remembers everyone who stood in its circle while it fell.
      if (d.kind === 'quake' && d.t > 0 && d.tele && d.big) { const got = d.caught || (d.caught = []); for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !got.includes(e.id) && dist(e.x, e.z, d.x, d.z) <= d.radius + e.radius) got.push(e.id); }
      if (d.track != null && d.t > 0) {
        // (0.98) a Hand of Heaven coming down keeps over its foe
        const tg = this.enemyById(d.track);
        if (tg && !tg.dead) {
          const dd = dist(tg.x, tg.z, d.x, d.z), step = Math.min(dd, 18 * dt);
          if (dd > 0.01) [d.x, d.z] = [d.x + ((tg.x - d.x) / dd) * step, d.z + ((tg.z - d.z) / dd) * step];
          if (d.tele) [d.tele.x, d.tele.z] = [d.x, d.z];
        }
      }
      if (d.kind === 'trap' && d.t > 0) {
        // (0.70) Frost Trap: armed after a moment, set off by the first enemy on it
        d.arm -= dt;
        if (d.arm > 0 || !this.enemies.some((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, d.x, d.z) <= d.trigger + e.radius)) continue;
        d.sprung = true;
        d.t = 0;
      }
      if (d.t > 0) continue;
      d.done = true;
      if (runDelayed2(this, d)) continue; // (1.14)
      if (d.kind === 'sig') { this.sigDelayed(d); continue; } // (1.36)
      if (d.kind === 'chain') { this.chainDelayed(d); continue; } // (1.55)
      if (this.landKit3(d)) continue; // (1.31)
      if (d.kind === 'recast' && this.kit[d.slot] && this.kit[d.slot].type === 'dash') {
        // (0.81.4) a shade never hops you a second time: it feeds the hop's gift instead (Skirmish Step:
        // more shots at once, each harder)
        const q = this.kit[d.slot].quick;
        if (q) {
          if (p.dash && p.dash.quick) p.dash.quickEcho = d.mult;
          else if (p.quickShots > 0) this.quickEcho(d.mult, q);
        }
        if (p.shadeAt) p.shadeAt.atk = this.ticks;
        this.emit('shadowSlash', { x: p.shadeAt ? p.shadeAt.x : p.x, z: p.shadeAt ? p.shadeAt.z : p.z, tx: d.x, tz: d.z, veil: false });
        continue;
      }
      if (d.kind === 'recast') {
        // (0.70) a shade casts your Q again, weaker (Echo Caster, Mirror Blade, Shade Partner)
        const keep = { cd: p.cd[d.slot], lock: p.castLock, emp: p.empowerT };
        p.cd[d.slot] = 0;
        p.castLock = 0;
        p.empowerT = 0;
        this.recasting = d.mult;
        // (0.81.3) from where the shade stands, if one walks with you
        const home = p.shadeAt ? { x: p.x, z: p.z, px: p.px, pz: p.pz, facing: p.facing } : null;
        if (home) {
          p.x = p.px = p.shadeAt.x;
          p.z = p.pz = p.shadeAt.z;
          p.shadeAt.atk = this.ticks;
        }
        const ev0 = this.events.length;
        try { this.castAbility(d.slot, d.x, d.z); } finally {
          for (let i = ev0; i < this.events.length; i++) if (this.events[i].type === 'cast') {
            this.events[i].echo = true; // (0.93) a shade's copy: quieter, no slot flash
            if (p.shadeAt) p.shadeAt.move = { fx: this.events[i].fx || { q: 'cone', w: 'nova', e: 'dash', r: 'leap' }[d.slot], n: (p.shadeAt.move ? p.shadeAt.move.n : 0) + 1, dur: 0 }; // (0.96) its model plays the move
          }
          this.recasting = null;
          if (home) {
            if (p.shadeAt) p.shadeAt.facing = p.facing;
            Object.assign(p, home);
          }
        }
        Object.assign(p, { castLock: keep.lock, empowerT: keep.emp });
        p.cd[d.slot] = keep.cd;
        this.emit('shadowSlash', { x: p.shadeAt ? p.shadeAt.x : p.x, z: p.shadeAt ? p.shadeAt.z : p.z, tx: d.x, tz: d.z, veil: false });
        continue;
      }
      if (d.kind === 'galeHit') {
        // (0.96) an arrow of the wind lands
        const t = this.enemyById(d.id);
        if (t && !p.dead) this.hitEnemy(t, d.dmg, { source: 'gale' });
        continue;
      }
      if (d.kind === 'seraphRay') {
        // (0.94) a ray of the Rain of Eyes: on its foe if it still stands, else where it stood
        const t = d.id != null ? this.enemyById(d.id) : null;
        const x = t && !t.dead ? t.x : d.x, z = t && !t.dead ? t.z : d.z;
        for (const o of this.enemies) {
          if (o.dead || o.state === 'spawn' || dist(o.x, o.z, x, z) > 1.6 + o.radius) continue;
          this.hitEnemy(o, o === t ? d.dmg : d.dmg * 0.5, { source: d.slot });
          if (d.stun > 0 && !o.dead) (o.def.boss ? this.addPosture(o, 0.5, false) : this.stun(o, d.stun)); // (0.98) Judgement
        }
        this.emit('seraphFx', { kind: 'ray', x, z });
        continue;
      }
      if (d.kind === 'seraphPulse') {
        // (0.98) a beat of Wrath of Wings, or a pulse of Radiant Wake's light
        for (const o of this.enemies) if (!o.dead && o.state !== 'spawn' && dist(o.x, o.z, d.x, d.z) <= d.r + o.radius) this.hitEnemy(o, d.dmg, { source: d.slot });
        if (d.mend > 0 && this.tide && this.tide.state === 'on') for (const tr of this.troops || []) if (!tr.dead && dist(tr.x, tr.z, d.x, d.z) <= d.r) this.troopMend(tr, tr.maxHp * d.mend);
        this.emit('seraphFx', { kind: d.fx, x: d.x, z: d.z, radius: d.r });
        continue;
      }
      if (d.kind === 'shadeAct') {
        // (0.96) the shade's own dash or leap begins (stepShade carries it)
        const s = p.shadeAt;
        if (!s || p.dead) continue;
        const a = d.act;
        s.act = Object.assign({ t: 0, sx: s.x, sz: s.z, hit: [] }, a, a.kind === 'dash' ? { ex: s.x + a.dx, ez: s.z + a.dz } : {});
        const end = this.clampToArena(s.act.ex, s.act.ez, 0.5);
        [s.act.ex, s.act.ez] = [end.x, end.z];
        s.facing = dAtan2(s.act.ez - s.z, s.act.ex - s.x);
        s.move = { fx: a.kind, n: (s.move ? s.move.n : 0) + 1, dur: a.dur };
        continue;
      }
      if (d.kind === 'shadeDash') {
        // (0.95) the shade's own dash, down the same line
        if (p.dead) continue;
        const L = dist(d.sx, d.sz, d.ex, d.ez) || 0.01, ux = (d.ex - d.sx) / L, uz = (d.ez - d.sz) / L;
        for (const o of this.enemies) {
          if (o.dead || o.state === 'spawn') continue;
          const rx = o.x - d.sx, rz = o.z - d.sz, along = rx * ux + rz * uz;
          if (along < -o.radius || along > L + o.radius || Math.abs(rx * uz - rz * ux) > d.w + o.radius) continue;
          this.hitEnemy(o, d.dmg, { source: d.slot });
        }
        this.emit('shadowSlash', { x: d.sx, z: d.sz, tx: d.ex, tz: d.ez, veil: false });
        continue;
      }
      if (d.kind === 'shadeZone') {
        // (0.95) the shade's own channelled field (Arrow Storm and its kind), loosed where you aimed
        if (p.dead) continue;
        const def = d.def, ticks = Math.max(1, Math.round(def.duration / def.tick)), lasts = def.duration + (this.mods[d.slot + 'Duration'] || 0);
        const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: d.x, z: d.z, dir: 0, radius: d.radius, t: 0, dur: lasts, parryable: false };
        this.telegraphs.push(tele);
        this.startZone({ x: d.x, z: d.z, radius: d.radius, lasts, tick: def.tick, dmg: d.dmg / ticks, total: d.dmg, slow: def.slow || 0, slowDur: def.slowDur || 1, slot: d.slot, tele, opening: def.opening || 0, pin: def.pin || 0, burn: def.burnTick || 0 });
        this.emit('cast', { slot: d.slot, fx: 'zone', x: d.x, z: d.z, radius: d.radius, echo: true });
        continue;
      }
      if (d.kind === 'shadeStrike') {
        // (0.93) the shade strikes where you aimed a skill that moved you
        if (p.dead) continue;
        for (const o of this.enemies) {
          if (o.dead || o.state === 'spawn' || dist(o.x, o.z, d.x, d.z) > d.r + o.radius) continue;
          this.hitEnemy(o, d.dmg, { source: d.slot || 'shade' });
          if (d.stun && !o.dead) o.def.boss ? this.addPosture(o, 1, false) : this.stun(o, d.stun);
        }
        if (p.shadeAt) p.shadeAt.move = { fx: 'cone', n: (p.shadeAt.move ? p.shadeAt.move.n : 0) + 1, dur: 0 }; // (0.96) it swings
        if (d.quiet) continue;
        if (p.shadeAt) [p.shadeAt.atk, p.shadeAt.facing] = [this.ticks, dAtan2(d.z - p.shadeAt.z, d.x - p.shadeAt.x)];
        this.emit('shadowSlash', { x: p.shadeAt ? p.shadeAt.x : p.x, z: p.shadeAt ? p.shadeAt.z : p.z, tx: d.x, tz: d.z, veil: false });
        this.emit('burst', { x: d.x, z: d.z, radius: d.r, color: 0x9a7aff });
        continue;
      }
      if (d.kind === 'shadeEye') {
        // (0.81.3) Umbra Gemina: the Sharpshooter's shadow looses its own Deadeye, from where it stands
        if (!p.shadeAt || p.dead) continue;
        p.shadeAt.move = { fx: 'deadeye', n: (p.shadeAt.move ? p.shadeAt.move.n : 0) + 1, dur: 0 }; // (0.96)
        const home = { x: p.x, z: p.z };
        p.x = p.shadeAt.x;
        p.z = p.shadeAt.z;
        p.shadeAt.atk = this.ticks;
        p.shadeAt.facing = d.a;
        this.shadeFiring = true;
        try { this.fireDeadeye(d.a, d.range, d.width, d.dmg, d.slot); } finally {
          this.shadeFiring = false;
          Object.assign(p, home);
        }
        continue;
      }
      if (d.kind === 'trap') {
        this.telegraphs = this.telegraphs.filter((t) => t !== d.tele);
        if (!d.sprung) continue;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || dist(e.x, e.z, d.x, d.z) > d.radius + e.radius) continue;
          this.hitEnemy(e, d.dmg, { source: d.slot });
          if (e.dead) continue;
          if (e.def.boss) this.addPosture(e, 2, false);
          else this.stun(e, d.freeze);
          if (!e.dead) this.addFrost(e, 3);
        }
        this.emit('frostShatter', { x: d.x, z: d.z, radius: d.radius });
        continue;
      }
      if (d.kind === 'ricochet') {
        const e = this.enemyById(d.id);
        if (e && !e.dead) {
          if (d.sunder > 0) { e.vulnT = 4; e.vuln = Math.max(e.vuln || 0, d.sunder); } // Marked Prey
          this.hitEnemy(e, d.dmg, { source: d.slot || 'q', forceCrit: d.crit });
          if (d.burst) {
            // (1.30) Dragonfire Ricochet: it bursts round each one it strikes
            for (const o of this.enemies) if (o !== e && !o.dead && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= d.burst.r + o.radius) this.hitEnemy(o, d.dmg * d.burst.share, { source: d.slot || 'q' });
            this.emit('burst', { x: e.x, z: e.z, radius: d.burst.r, fire: true });
          }
          if (e.dead && this.mods.qResetOnKill) p.cd.q = 0;
        }
      } else if (d.kind === 'shapePart') {
        this.shapePart(d);
      } else if (d.kind === 'cleave') {
        this.cleaveHit(d.dir, d.range, d.angle, d.dmg);
        this.emit('cast', { slot: 'q', echo: true, x: p.x, z: p.z, dir: d.dir, range: d.range, angle: d.angle });
      } else if (d.kind === 'quake') {
        this.telegraphs = this.telegraphs.filter((t) => t !== d.tele);
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.x, e.z, d.x, d.z) > d.radius + e.radius && !(d.caught && d.caught.includes(e.id))) continue; // (1.56) or it stood in the circle while this fell
          this.hitEnemy(e, d.dmg, { source: d.slot || 'r' });
          if (d.stun && !e.dead) {
            if (e.def.boss) this.addPosture(e, 1, false);
            else this.stun(e, d.stun);
          }
        }
        this.emit('impact', { x: d.x, z: d.z, radius: d.radius, kind: d.fx || 'aftershock', big: d.big || undefined });
        if (d.burnZone) {
          // Cinderfall: the ground stays on fire, adding burn stacks to whatever stands in it.
          const bz = d.burnZone;
          const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: d.x, z: d.z, dir: 0, radius: d.radius, t: 0, dur: bz.time, parryable: false };
          this.telegraphs.push(tele);
          this.zones.push({ x: d.x, z: d.z, radius: d.radius, left: bz.time, dur: bz.time, next: 0, tick: bz.tick, dmg: 0, burn: bz.stacks, slow: 0, slowDur: 0, slot: d.slot || 'r', tele, fire: true });
        }
        if ((d.fx === 'skyfall' || d.fx === 'cinderfall') && !d.echo && this.mods.rAftershock > 0) {
          // Second Impact: the Mage's Meteor erupts again a second later.
          const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: d.x, z: d.z, dir: 0, radius: d.radius, t: 0, dur: 1, parryable: false };
          this.telegraphs.push(tele);
          this.delayed.push({ t: 1, kind: 'quake', x: d.x, z: d.z, radius: d.radius, dmg: d.dmg * this.mods.rAftershock, tele, slot: d.slot, echo: true });
        }
      }
    }
    this.delayed = this.delayed.filter((d) => !d.done);
  }

  /** Perfect parry: enemies and their projectiles slow down for a moment. */
  startSlow() {
    const m = this.mods;
    this.slowT = CONFIG.PERFECT_SLOW * m.slowDur * (m.timekeeper ? 1 + 0.6 * this.pot('timekeeper') : 1);
    this.emit('slowStart', { duration: this.slowT });
  }

  triggerSlipstream() {
    if (!this.mods.slipstream) return;
    this.player.slipT = 4;
    this.recalcStats();
    this.emit('slipstream');
  }

  lightning(target) {
    const p = this.player;
    const x = target.x;
    const z = target.z;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      if (dist(e.x, e.z, x, z) <= 3 + e.radius) this.hitEnemy(e, p.stats.ad * 1.5 * this.pot('stormcaller'), { source: 'storm', canCrit: false });
    }
    this.emit('lightning', { x, z });
  }

  clampToArena(x, z, radius) {
    const r = dHypot(x, z);
    const max = this.radius - radius;
    if (r > max) {
      x *= max / r;
      z *= max / r;
    }
    return { x, z };
  }

  stepPlayer(dt) {
    {
      // (1.9.29) how much damage a second this hero does while fighting: a slow average over fighting time only
      // (not while walking about), kept in the save; Nightmare bosses' health is set from it
      // (1.9.31) the damage-a-second measures (noteDamage): averaged over fighting time, a slow average
      const p = this.player;
    if (this.troveOn || (p && TROVES[p.spec])) this.troveTick(p, dt); // (1.74) the subclass's collection (first: its clocks run while she is held, locked or down)
      // (1.9.41) not while time stands still (Dimension Step): the moment it takes costs you nothing in the measure
      const held = this.stopT > 0 || p.limitT > 0;
      if (held) { p.lastHitT = (p.lastHitT ?? -1e9) + dt; p.lastBossHitT = (p.lastBossHitT ?? -1e9) + dt; }
      if (!held && this.time - (p.lastHitT ?? -1e9) < 1) p.dps = (p.dps || 0) + ((p.dmgStep || 0) / dt - (p.dps || 0)) * Math.min(1, dt / 10);
      if (!held && this.time - (p.lastBossHitT ?? -1e9) < 1) p.bossDps = (p.bossDps || 0) + ((p.bossStep || 0) / dt - (p.bossDps || 0)) * Math.min(1, dt / 30);
      p.dmgStep = 0;
      p.bossStep = 0;
    }
    {
      // (1.9) a once-off emote ends by itself, a sticker fades; anything that moves you ends an emote
      const p = this.player;
      if (p.emote && (this.time >= p.emote.until || p.dead || p.dash || p.leap || p.moving)) p.emote = null;
      if (p.sticker && this.time >= p.sticker.until) p.sticker = null;
    }
    if (this.player.limitT > 0) return this.stepLimit(dt); // (1.8) Dimension Step: nothing else, until it lands
    this.stepForm(dt); // (1.14) forms, held skills, the shadow sequences
    if (this.player.echoQ && this.player.echoQ.length) {
      // (1.10) Echo threads: hits coming again, softer
      const q = this.player.echoQ;
      while (q.length && q[0].at <= this.time) {
        const it = q.shift();
        const e = this.enemyById(it.id);
        if (e && !e.dead) this.hitEnemy(e, Math.max(1, it.dmg), { source: 'afterstrike', echo: true, echoSlot: it.slot, echoDepth: it.depth || 0, raw: true, canCrit: false });
      }
    }
    if (this.player.tether) this.stepTether(dt); // (1.10)
    if (this.player.limitFight > 0) {
      // (1.8) the gauge rises while you are fighting
      const p = this.player;
      p.limitFight -= dt;
      if ((p.limit || 0) < 100 && !p.dead) {
        p.limit = Math.min(100, (p.limit || 0) + CONFIG.LIMIT.perSec * dt * this.gaugeRate()); // (1.10) faster with the Step's level
        if (p.limit >= 100) this.emit('limitReady', { x: p.x, z: p.z });
      }
    }
    {
      // (0.89; 0.91) over the shoulder: the roll's cooldown and grace, a free strike landing
      const me = this.player;
      if (me.dodgeCd > 0) me.dodgeCd = Math.max(0, me.dodgeCd - dt);
      if (me.dodgeT > 0) me.dodgeT -= dt;
      if (me.freeSwing && (me.freeSwing.t -= dt) <= 0) {
        const fs = me.freeSwing;
        me.freeSwing = null;
        if (this.handsOn() && !me.dead) this.landFreeSwing(fs); // (0.90)
      }
    }
    const p = this.player;
    p.px = p.x;
    p.pz = p.z;
    this.stepShade(dt); // (0.81.3)
    this.stepFireClones(dt);
    this.stepRime(dt);
    if (p.dead) return;
    p.moving = false;

    // Slipstream on a Rogue or Mage: cooldowns run 60% faster while it lasts.
    const cdRate = (p.slipT > 0 && this.mods.slipstream && CASTER_CLASSES.has(this.cls) ? 1 + 0.6 * this.pot('slipstream') : 1) * (p.possess && p.ascendT > 0 ? 2 : 1); // (0.98) Ascension
    if (p.afterT > 0) p.afterT -= dt; // (1.11) Afterstep: skills come back 50% faster for a while after a Step
    // (1.11.2) where you have been, a tenth of a second at a time, for Footfalls (only the last 4 s: never saved)
    if (!p.trail) p.trail = [];
    if (!p.trail.length || this.time - p.trail[p.trail.length - 1].t >= 0.1) {
      p.trail.push({ t: this.time, x: p.x, z: p.z });
      if (p.trail.length > 40) p.trail.shift();
    }
    for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt * cdRate * (p.afterT > 0 && SLOT4.has(k) ? 1.5 : 1));
    this.masteryCast(p); // (1.35) a mastery that is ready casts itself at the nearest enemy in its reach
    this.stepSigHero(p, dt); // (1.36)
    if (p.fangT > 0) p.fangT -= dt;
    p.idleT = (p.idleT || 0) + dt; // reset by any input (applyCommands)
    if (p.unwishedT > 0) p.unwishedT -= dt;
    if (p.nightcutT > 0) p.nightcutT -= dt;
    if (p.surgeT > 0 && (p.surgeT -= dt) <= 0) p.surgeN = 0;
    if (p.lockImmT > 0) p.lockImmT -= dt;
    if (p.merchantCd > 0) p.merchantCd -= dt;
    if (p.frostSpinT > 0) p.frostSpinT -= dt; // (0.71.4) Glacier Spin
    if (p.vetGift) {
      this.emit('vetGift', p.vetGift); // (0.74) told once, in the world
      p.vetGift = null;
    }
    if (p.dead) p.oathOn = p.frenzyOn = false; // (0.71.2) the toggles go off when you fall
    if (p.oathT > 0) p.oathT -= dt;
    // (0.71.5) While an Oath is on, nothing takes you above 49%: you stay alive by hitting (1.104: a
    // set drain, see hitEnemy), not by waiting.
    if (p.frenzyOn && !((this.spine || this.kit).r && (this.spine || this.kit).r.type === 'frenzy')) p.frenzyOn = false; // no longer a Berserker (a respec)
    if (!p.dead && this.oathLeech(p) && p.hp > p.stats.maxHp * OATH.hpCap) p.hp = p.stats.maxHp * OATH.hpCap;
    if (p.heldT > 0) {
      // (1.11) held in Maelis's stopped moment: still, until it restarts (then parry!)
      if (p.casting) this.castTick(p, dt); // (1.70.1) held while casting: the cast breaks
      p.heldT -= dt;
      p.moveTarget = null;
      p.atkWind = 0;
      p.barrage = null;
      if (p.heldT <= 0) {
        p.heldT = 0;
        this.emit('stolenEnd', { x: p.x, z: p.z });
        if (p.heldParry) p.heldParryAt = this.time + 0.12; // a parry held over: it rises with the cuts (they land 0.3 s after the restart, like any cue)
        p.heldParry = false;
      } else return;
    }
    if (p.heldParryAt && this.time >= p.heldParryAt) { p.heldParryAt = 0; this.tryParry(); }
    if (p.sceneT > 0) p.sceneT = Math.max(0, p.sceneT - dt); // (14 Dec) a story scene's time
    if (p.tutorT > 0) p.tutorT = Math.max(0, p.tutorT - dt); // (2.4.2) a guided tutorial's
    // (2.4.2) the hidden status: in the brush, and not seen striking from it a moment ago
    if (p.revealT > 0) p.revealT = Math.max(0, p.revealT - dt);
    const hid = this.mode === 'explore' && !p.dead && !(p.revealT > 0) && !!this.brushAt(p.x, p.z);
    if (hid !== !!p.hidden) { p.hidden = hid; this.emit('hidden', { on: hid }); }
    if (p.lockT > 0) {
      // Mind-Locked (0.64): nothing but a parry press (applyCommands) until it ends or breaks.
      const L = CONFIG.MIND_LOCK;
      const was = p.lockAge;
      p.lockAge += dt;
      p.lockT -= dt;
      p.moveTarget = null;
      p.atkWind = 0;
      p.barrage = null;
      if (p.lockT <= 0) this.endLock(false);
      else if (p.lockAge >= L.first && Math.floor((p.lockAge - L.first) / L.every) !== Math.floor((was - L.first) / L.every)) this.emit('lockCrack', { x: p.x, z: p.z });
      else if (was < L.first && p.lockAge >= L.first) this.emit('lockCrack', { x: p.x, z: p.z });
      if (p.lockT > 0) return;
    }
    if (this.mods.farDmg > 0) p.farClear = !this.enemies.some((o) => !o.dead && o.state !== 'spawn' && dist(o.x, o.z, p.x, p.z) <= 6 + o.radius); // Rangekeeper's Coat
    if (this.mods.burnRage > 0) {
      // Ashen Robe: burning enemies close by (counted once a tick, not once a hit)
      let n = 0;
      for (const o of this.enemies) if (!o.dead && o.burnT > 0 && o.burnStacks > 0 && dist(o.x, o.z, p.x, p.z) <= 8 + o.radius) n++;
      p.ashN = n;
    }
    if (this.mods.sporeheart) {
      // Sporeheart (0.61.5): every 4 seconds the spores burst, hurting and weakening everything close by.
      p.sporeT = (p.sporeT || 0) - dt;
      if (p.sporeT <= 0) {
        p.sporeT = 4;
        const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= 6 + e.radius);
        if (near.length) {
          const dmg = 1.2 * this.pot('sporeheart') * Math.max(p.stats.ad || 0, p.stats.sp || 0);
          for (const e of near) {
            this.hitEnemy(e, dmg, { source: 'spore' });
            if (!e.dead) {
              e.vulnT = Math.max(e.vulnT || 0, 4);
              e.vuln = Math.max(e.vuln || 0, 0.1 * this.pot('sporeheart'));
            }
          }
          this.emit('sporeHeal', { x: p.x, z: p.z, n: near.length, burst: true });
        }
      }
    }
    const cps = CLASSES[this.cls].passive;
    if (p.spec === 'sharpshooter' && !p.dead) {
      // (1.21.3) the Sharpshooter's dragon guard comes back 10 seconds after she was last hit
      if (p.dguard === undefined) p.dguard = true;
      if (!p.dguard && (p.dguardT = (p.dguardT || 0) - dt) <= 0) {
        p.dguard = true;
        this.emit('dragonGuardBack', { x: p.x, z: p.z });
      }
    }
    if (cps && cps.ward) {
      // Arcane Ward: back to full a few seconds after the last hit.
      const max = p.stats.maxHp * cps.ward;
      if (p.wardT > 0) p.wardT -= dt;
      else if (p.ward < max) {
        p.ward = Math.min(max, p.ward + (max * dt) / CONFIG.WARD_REFILL);
        if (p.ward >= max) this.emit('wardUp', { x: p.x, z: p.z });
      }
      if (p.ward > max) p.ward = max;
    }
    if (p.spin) {
      // Whirlwind (Berserker): a beat every half second while you move.
      const sp = p.spin;
      sp.next -= dt;
      if (sp.next <= 0) {
        const def = this.kit[sp.slot];
        const spinR = sp.radius * (sp.slot === 'w' ? CONFIG.CRESCENT.grow[this.bloodReach()] : 1); // (0.60.2) Crimson Reach, beat by beat
        const hits = this.novaHit(sp.slot, def, sp.dmg, spinR, sp.first, sp.first);
        this.battleRhythm(sp.slot, hits * sp.tick); // every beat gives Battle Rhythm for its share of the spin (four beats: half each)
        this.emit('spinTick', { x: p.x, z: p.z, radius: spinR, first: sp.first, fire: !!(def && def.fx2 === 'inferno') || undefined });
        const tempest = this.mods.job === 'berserker' && sp.slot === 'w'; // (1.24) Bloodsworn: Crimson Tempest
        if (sp.crescents || tempest) {
          // (1.14) a fed or primed spin (or Inferno) throws a red crescent at the nearest enemy every beat; (1.24) a
          // Bloodsworn's always does, and fed, two (at the two nearest)
          const n = sp.crescents && tempest ? 2 : 1;
          const near = this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && dist(o.x, o.z, p.x, p.z) <= 12 + o.radius).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z));
          for (let i = 0; i < n && near.length; i++) {
            const t = near[i % near.length];
            this.shot2(p, dAtan2(t.z - p.z, t.x - p.x) + (i ? 0.12 : 0), { speed: 34, radius: 1.3, range: 10, fx: 'crescent', pierce: 99 }, sp.dmg * (sp.crescents && !i ? 0.6 : 0.3), sp.slot, {}); // (the Tempest's own: half)
          }
        }
        sp.first = false;
        sp.left--;
        sp.next += sp.tick;
        if (sp.left <= 0) p.spin = null;
      }
    }
    if (p.undyingUsed && p.undyingT > 0) {
      // Crown of the Undying recharges 2 minutes after it saves you.
      p.undyingT -= dt;
      if (p.undyingT <= 0) p.undyingUsed = false;
    }
    if (p.channel) {
      // (0.51) an archer's ultimate, drawn: it leaves the string when the channel ends
      const ch = p.channel;
      ch.t -= dt;
      if (p.dead) {
        if (ch.tele) this.telegraphs = this.telegraphs.filter((t) => t !== ch.tele);
        p.channel = null;
      } else if (ch.t <= 0) {
        p.channel = null;
        if (ch.kind === 'zone') this.startZone(ch.zone);
        else if (ch.kind === 'deadeye') this.fireDeadeye(ch.a, ch.range, ch.width, ch.dmg, ch.slot, ch.marks || 1, ch.caught);
      } else {
        p.facing = ch.kind === 'zone' ? dAtan2(ch.zone.z - p.z, ch.zone.x - p.x) : ch.a;
        if (ch.kind === 'deadeye') { // (1.56) the line as it is being drawn: whoever stands on it is caught, and stays caught
          const cos = dCos(ch.a), sin = dSin(ch.a), got = ch.caught || (ch.caught = []);
          for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || got.includes(e.id)) continue; const rx = e.x - p.x, rz = e.z - p.z, along = rx * cos + rz * sin; if (along >= -e.radius && along <= ch.range + e.radius && Math.abs(rz * cos - rx * sin) <= ch.width / 2 + e.radius) got.push(e.id); }
        }
      }
    }
    if (p.sealT > 0) p.sealT = Math.max(0, p.sealT - dt);
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.parryCd = Math.max(0, p.parryCd - dt);
    p.potionCd = Math.max(0, p.potionCd - dt);
    p.manaCd = Math.max(0, (p.manaCd || 0) - dt); // (1.100)
    p.castLock = Math.max(0, p.castLock - dt);
    if (p.seraphWind && p.seraphWind.track != null) {
      // (0.98) gathering over a foe: it follows it (within the skill's reach)
      const sw = p.seraphWind, t = this.enemyById(sw.track), def = this.kit[sw.slot];
      if (t && !t.dead) {
        const R = (def && def.range) || 20, d = dist(t.x, t.z, p.x, p.z);
        const k = d > R ? R / d : 1;
        [sw.x, sw.z] = [p.x + (t.x - p.x) * k, p.z + (t.z - p.z) * k];
        if ((sw.emitT -= dt) <= 0) {
          sw.emitT = 0.1;
          this.emit('seraphTrack', { slot: sw.slot, x: sw.x, z: sw.z });
        }
      }
    }
    if (p.ascendT > 0) p.ascendT = Math.max(0, p.ascendT - dt); // (0.98)
    if (p.seraphBeam) this.stepSeraphBeam(dt); // (0.98) Sunfall
    if (p.seraphWind && (p.seraphWind.t -= dt) <= 0) {
      // (0.93) the Seraph's gathered light lands
      const sw = p.seraphWind, keep = p.cd[sw.slot];
      p.seraphWind = null;
      if (p.possess && !p.dead) {
        p.cd[sw.slot] = 0;
        p.castLock = 0;
        this.seraphRelease = true;
        this.seraphTrackId = sw.track;
        const ev0 = this.events.length;
        try { this.castAbility(sw.slot, sw.x, sw.z); } finally {
          this.seraphRelease = false;
          this.seraphTrackId = null;
          for (let i = ev0; i < this.events.length; i++) if (this.events[i].type === 'cast') this.events[i].seraphRel = true; // (its own sound: seraphFx)
        }
        p.cd[sw.slot] = keep;
        const def = this.kit[sw.slot];
        this.emit('seraphFx', { kind: (def && { dawnlance: 'lance', prism: 'lance', choir: 'choir', barrage: 'choir', wingbeat: 'wings', wrath: 'wings', halo: 'halo', descent: 'descent', hand: 'hand', rain: 'rain', judgement: 'rain', sunfall: 'sun', ascension: 'ascend' }[def.seraphSkill]) || 'strike', slot: sw.slot, x: p.x, z: p.z, dir: p.facing, tx: sw.x, tz: sw.z, range: def && def.range, width: def && def.width, radius: def && def.radius });
      }
    }
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.empowerT = Math.max(0, p.empowerT - dt);
    if (p.quickT > 0) {
      p.quickT -= dt;
      if (p.quickT <= 0) p.quickShots = 0;
    }
    p.veilT = Math.max(0, p.veilT - dt);
    if (!this.seraphFighting(p) && // (0.98) the Seraph mends nothing by itself in a night or the trial
       (!this.oathLeech(p) || p.hp < p.stats.maxHp * OATH.hpCap)) p.hp = Math.min(p.stats.maxHp * (this.oathLeech(p) ? OATH.hpCap : 1), p.hp + p.stats.regen * dt); // (0.71.5)
    // Berserker: Bloodied while below half health (attack speed needs a stat rebuild when it flips).
    const bloodied = !!this.mods.bloodRage && p.hp < p.stats.maxHp * 0.5;
    if (bloodied !== !!p.bloodied) {
      p.bloodied = bloodied;
      this.recalcStats();
      this.emit('bloodied', { on: bloodied, x: p.x, z: p.z });
    }
    if (p.edricT > 0) p.edricT -= dt;
    if (p.slipT > 0) {
      p.slipT -= dt;
      if (p.slipT <= 0) {
        p.slipT = 0;
        this.recalcStats();
      }
    }
    if (p.rushT > 0) {
      p.rushT -= dt;
      if (p.rushT <= 0) {
        p.rushT = 0;
        this.recalcStats();
      }
    }
    if (p.lustT > 0) { p.lustT -= dt; if (p.lustT <= 0) { p.lustT = 0; p.lustN = 0; this.recalcStats(); } } // (1.57) Bloodlust runs out
    if (this.mods.pRule) this.passiveTick(p); // (1.58)
    if (this.mods.pr) this.prTick(p); // (1.62)
    if (p.spec === 'sharpshooter' || this.wyrmDue) this.wyrmTick(p); // (1.65) the wyrm on its way; sign-bearers
    if (p.fishing) this.fishTick(p, dt); // (1.66)
    if (p.casting) this.castTick(p, dt); // (1.70)
    if (this.casks && this.casks.length) this.caskTick(); // (1.67)
    if (p.hurricaneT > 0) {
      p.hurricaneT -= dt;
      if (p.hurricaneT <= 0) {
        p.hurricaneT = 0;
        this.recalcStats();
        this.emit('buffEnd', { name: 'Hurricane' });
      }
    }

    if (p.frenzyT > 0) p.frenzyT -= dt;
    if (p.bastionT > 0) p.bastionT -= dt;
    if (this.mods.job || (this.j3zones && this.j3zones.length)) this.job3Step(dt); // (1.74.38) Job Advancement v3's patches, pool, storm
    if (!p.enlChk) { p.enlChk = true; this.checkEnlighten(); } // (1.75) a hero that already meets an Enlightenment's terms
    if (p.rebirthOwed) { this.emit('rebirthOwed', p.rebirthOwed); p.rebirthOwed = null; } // (1.81) the new rebirth rules, made good
    if (enlightOf(p) > 0 || this.practice || (this.enlZones && this.enlZones.length)) this.enlStep(dt); // (1.75) X's and C's things on the ground
    if (this.awZones && this.awZones.length) this.awakenStep(dt); // (1.76)
    if (p.momentumT > 0) this.techStep(dt); // (1.78) Momentum runs out
    if (this.mode === 'explore') this.twistStep(dt); // (1.80) a quest's leader or thief, when it is due
    if (this.mode === 'explore') this.lookForwardStep(dt); // (1.93) milestones made good for an old hero; a region's log finished
    this.manaStep(dt); // (1.100) mana comes back: slowly in a fight, quickly out of one, at once in a town
    if (this.mode === 'explore' && this.ticks % 120 === 0) this.fieldStep(); // (1.95) a field boss, where one walks
    if (p.kin && p.kin.stance) this.kinStep(dt); // (1.82) the Wishkin, in its stance
    if (p.bloodSaveT > 0) p.bloodSaveT -= dt;
    if (p.runeLeft > 0) p.runeLeft = Math.max(0, p.runeLeft - dt); // (stage 5) the rune's buff runs down
    if (p.chillT > 0) p.chillT -= dt;
    if (p.woundT > 0) p.woundT -= dt; // (1.10.3)
    if (p.arriveT > 0) p.arriveT -= dt; // (1.45)
    if (p.shop && p.shop.owned && p.shop.owned.length !== p.shopSeen) { p.shopSeen = p.shop.owned.length; this.shopSync(p); } // (1.46) the account's prizes reach this hero
    if (this.delve && this.map.id === 'delve' && this.cur === this.heroes[0]) this.stepDelve(dt);
    if (this.map && this.map.id === 'keep' && !this.edricHere && this.mode === 'explore' && (this.cur === this.heroes[0] || this.travelHook) && this.questState('edric') === 'active') this.spawnEdric(); // (0.58.1) on the server: anyone who has the quest
    if (this.rift && this.map.id === 'rift' && (this.rift.state === 'run' || this.rift.state === 'guardian') && this.cur === this.heroes[0]) {
      // The rift's clock (counted once, on the party leader's step).
      this.rift.timeLeft -= dt;
      if (this.rift.timeLeft <= 0) {
        this.rift.timeLeft = 0;
        this.rift.state = 'late';
        this.emit('riftLate', { tier: this.rift.tier });
      }
    }
    if (p.barrage) {
      // Barrage: the next arrow when its moment comes, at the same target if it still stands, else the nearest.
      const bg = p.barrage;
      bg.t -= dt;
      if (bg.t <= 0) {
        let t = this.enemyById(bg.id);
        if (!t || t.dead || dist(t.x, t.z, p.x, p.z) > bg.range) t = this.enemyNear(p.x, p.z, bg.range, bg.range);
        if (!t) p.barrage = null;
        else {
          bg.id = t.id;
          p.facing = dAtan2(t.z - p.z, t.x - p.x);
          this.basicAttack(t, bg.dmg);
          this.emit('swing', { dur: 0.08 });
          bg.left--;
          bg.t = bg.gap;
          if (bg.left <= 0) p.barrage = null;
        }
      }
    }

    // Parry window
    if (p.parryT > 0) {
      p.parryAge += dt;
      p.parryT -= dt;
      if (p.parryT <= 0) {
        p.parryT = 0;
        if (p.parryHit) p.parryCd = 0;
        else this.emit('parryWhiff');
      }
    }
    if (p.parryBuffer > 0) {
      p.parryBuffer -= dt;
      if (p.parryCd <= 0 && p.parryT <= 0) this.tryParry();
    }

    // Breakthrough (E)
    if (p.dash) {
      const ds = p.dash;
      ds.t += dt;
      const k = Math.min(1, ds.t / ds.dur);
      p.x = ds.sx + (ds.ex - ds.sx) * k;
      p.z = ds.sz + (ds.ez - ds.sz) * k;
      p.moving = true;
      for (const e of ds.width > 0 ? this.enemies : []) {
        if (e.dead || e.state === 'spawn' || ds.hit.has(e.id)) continue;
        if (dist(e.x, e.z, p.x, p.z) <= ds.width + e.radius) {
          ds.hit.add(e.id);
          this.hitEnemy(e, ds.dmg, { source: ds.slot });
          if (ds.frost > 0 && !e.dead) this.addFrost(e, ds.frost); // (1.14) Snowfall Waltz
          if (ds.stunAll > 0 && !e.dead && !e.def.dummy) this.stun(e, ds.stunAll); // (1.16) Aegis Charge: a boss too
        }
      }
      if (ds.deflect) this.deflectAround(p.x, p.z, Math.max(2.4, ds.width)); // (1.14) and it turns shots back
      if (k >= 1) {
        p.dash = null;
        const over = ds.slot === 'dodge' ? 1 : this.overflowBuff(ds.slot) * rankBuff(p.ranks[ds.slot]); // (0.50) haste past the 1 s floor makes the buff stronger; (1.13.8) and so do its ranks
        if (ds.rush) {
          p.rushT = ds.rush.time + (this.mods.eRushTime || 0);
          p.rushAs = (ds.rush.as + (this.mods.eRush || 0)) * over;
          this.recalcStats();
          this.emit('rush', { time: p.rushT });
        }
        if (ds.motes) this.fireMotes(ds);
        if (ds.quick) {
          // Skirmish Step (Windrunner): the next shots leave the string at once.
          p.quickShots = ds.quick.shots;
          p.quickT = ds.quick.time;
          p.quickMult = 1 + (ds.quick.mult - 1) * over;
          if (ds.quickEcho) this.quickEcho(ds.quickEcho, ds.quick); // (0.81.4) the shadow's copy of the hop
          p.attackCd = 0;
          p.atkWind = 0;
          p.autoAcquire = true;
        }
        if (ds.empower) {
          p.empowerT = ds.empower.time;
          p.empowerMult = 1 + (ds.empower.mult - 1 + (this.mods[ds.slot + 'Empower'] || 0)) * over;
        }
        if (ds.veil) {
          p.veilT = ds.veil + (this.mods.veilTime || 0);
          this.emit('veil', { x: p.x, z: p.z, time: p.veilT });
        }
        if (ds.faceId != null) {
          const t = this.enemyById(ds.faceId);
          if (t) {
            p.facing = dAtan2(t.z - p.z, t.x - p.x);
            p.targetId = t.id;
            this.emit('ambush', { x: p.x, z: p.z, id: t.id });
          }
        }
        if (ds.strike) {
          const t = this.enemyById(ds.strike.id);
          if (t) this.strike(t, ds.slot, ds.strike.dmg);
        }
      }
      return;
    }
    // Skyfall (R)
    if (p.leap) {
      const lp = p.leap;
      lp.t += dt;
      lp.tele.t = lp.t;
      const k = Math.min(1, lp.t / lp.dur);
      p.x = lp.sx + (lp.ex - lp.sx) * k;
      p.z = lp.sz + (lp.ez - lp.sz) * k;
      if (k >= 1) {
        const def = this.kit.r;
        this.telegraphs = this.telegraphs.filter((t) => t !== lp.tele);
        p.leap = null;
        if (p.possess && def && def.pull > 0) this.pullStun(p.x, p.z, def.pull, 0, 0, 'r', 0); // (0.94) Descent draws them in first: it does not miss
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(e.x, e.z, p.x, p.z) > lp.radius + e.radius) continue;
          this.hitEnemy(e, lp.dmg, { source: lp.slot || 'r' });
          if (e.dead) continue;
          if (lp.burn > 0) this.addBurn(e, lp.burn, true);
          if (e.def.boss) this.addPosture(e, 1, false);
          else if (lp.stun > 0) this.stun(e, lp.stun);
        }
        this.emit('impact', { x: p.x, z: p.z, radius: lp.radius, kind: lp.fx2 || 'skyfall', seraph: p.possess ? true : undefined }); // (0.93) the Seraph's Descent lands as light
        if (this.mods.rAftershock > 0) {
          const tele = { id: this.nextId++, kind: 'circle', friendly: true, x: p.x, z: p.z, dir: 0, radius: lp.radius, t: 0, dur: 1, parryable: false };
          this.telegraphs.push(tele);
          this.delayed.push({ t: 1, kind: 'quake', x: p.x, z: p.z, radius: lp.radius, dmg: lp.dmg * this.mods.rAftershock, tele });
        }
      }
      return;
    }
    if (p.castLock > 0) return;

    // Targeting
    if (this.tide && this.tide.state === 'on' && (!this.keepOwns() || !this.inField())) {
      // (0.81) in a Tide the hero is the keep's god; (0.82.5) a visitor attacks nothing in it: miracles (Q, W, E), never a sword (unless incarnate, 0.81.1)
      p.targetId = null;
      p.attackMove = null;
      p.autoAcquire = false;
    }
    let target = p.targetId != null ? this.enemyById(p.targetId) : null;
    if (p.targetId != null && !target) p.targetId = null;
    if (!target && p.attackMove) {
      // Attack-move: the first enemy that comes into reach on the way.
      const t = this.attackMoveTarget(p.attackMove, false);
      if (t) {
        target = t;
        p.targetId = t.id;
        p.moveTarget = null;
        p.attackMove = null;
        p.autoAcquire = true;
      }
    }
    // Auto-attack (can be switched off in the pause menu): an idle hero picks the nearest enemy.
    const handsOn = this.handsOn(); // (0.90) Incarnate (0.91: or walking the keep): you choose every strike
    if (!target && !p.moveTarget && p.autoAcquire && p.autoAttack !== false && p.parryT <= 0 && !handsOn && !this.brushAt(p.x, p.z)) { // (2.4.2) not from the brush: one hiding there strikes only when they choose to
      let best = null;
      let bestD = Math.max(CONFIG.ACQUIRE_RANGE, this.basicRange());
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || e.def.dummy || e.def.noAcquire || e.noAcquire) continue; // (1.15) the training dummy: only when you mean it (1.73: and Bram's golem: you are there to parry it)
        const d = dist(e.x, e.z, p.x, p.z) - e.radius;
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (best) {
        target = best;
        p.targetId = best.id;
      }
    }

    const parrying = p.parryT > 0;
    const speed = (p.walkPace ? WALK_PACE : p.stats.ms) * (p.sigWalk ? SIG.leywalk.speed : 1) * (p.sigLaneT > 0 ? SIG.lane.swift : 1) * (parrying && !this.mods.parryFree ? CONFIG.PARRY_MOVE_MULT : 1) * (p.chillT > 0 ? 0.65 : 1) * (p.tether ? 0.75 : 1) * (p.channel ? 1 - p.channel.slow : 1) * (p.hold && this.kit[p.hold.slot] ? 1 - (this.kit[p.hold.slot].slow || 0) : 1) /* (1.16.13) she moves freely in the shadow (Requiem, the Verdict) */; // Frostbound elites (Unyielding Greaves: parry at full speed)

    if (target) {
      const d = dist(target.x, target.z, p.x, p.z) - target.radius;
      const a = dAtan2(target.z - p.z, target.x - p.x);
      // A swing that has started finishes if the target only slipped a little out of reach (0.29),
      // so a running target cannot dance on the edge of your range and never be hit.
      const reach = p.atkWind > 0 ? this.basicRange() * 1.25 + 1 : this.basicRange();
      if (d > reach) {
        if (p.atkWind > 0) p.attackCd = 0; // and a swing that never landed costs nothing
        p.atkWind = 0;
        this.movePlayer(dCos(a), dSin(a), speed * dt);
        p.facing = turnToward(p.facing, a, 14 * dt);
      } else {
        p.facing = turnToward(p.facing, a, 14 * dt);
        if (!parrying && !p.channel) {
          if (p.atkWind > 0) {
            p.atkWind -= dt;
            if (p.atkWind <= 0) {
              p.atkWind = 0;
              this.basicAttack(target);
            }
          } else if (p.attackCd <= 0) {
            const period = 1 / p.stats.as;
            const quick = p.quickShots > 0; // Skirmish Step: straight off the string
            p.atkWind = quick ? 0.05 : this.basicRange() < 5 ? Math.min(period * 0.3, 0.15) : period * 0.3; // (1.31.2) a melee swing lands quick (at most 0.15 s)
            p.attackCd = quick ? 0.16 : period;
            this.emit('swing', { who: 'player', dir: a, x: p.x, z: p.z, dur: p.atkWind, seraph: p.possess ? true : undefined });
          }
        }
      }
    } else if (p.moveTarget) {
      // (1.63) Ko Ko, 9 December 2026: "auto pathing for right click movement also needs to improve, character keep
      // getting suck between objects and forced to dash out". A move order walked straight at its spot and slid along
      // whatever it met, which wedges in any corner two things make. Now, when the straight way is not clear, the hero
      // follows the same path the enemies and companions find (navPath), worked out again when the spot moves or
      // every 0.6 s; with a clear way, or no way at all, it walks straight as before.
      let tx = p.moveTarget.x, tz = p.moveTarget.z, via = false;
      p.navT = (p.navT || 0) - dt;
      // (1.85) whether the way is straight is the real shapes' to say (a little slimmer than the hero, who slides along
      // what it brushes), looked at again every 0.2 s: the walking grid is a metre a cell and padded 0.6 m, so it called
      // the ground a metre and more from every wall blocked, and a hero by a house, or walking to a spot beside one,
      // went the long way round or paced
      p.lineT = (p.lineT || 0) - dt;
      if (p.lineT <= 0 || !p.lineGoal || p.lineGoal.x !== tx || p.lineGoal.z !== tz) {
        p.lineT = 0.2;
        p.lineGoal = { x: tx, z: tz };
        p.lineOk = !this.obstacles.length || this.lineFree(p.x, p.z, tx, tz, p.radius * 0.85);
      }
      if (this.obstacles.length && dHypot(tx - p.x, tz - p.z) > 1.2 && !p.lineOk) {
        if (!p.navPath || p.navT <= 0 || !p.navGoal || dHypot(p.navGoal.x - tx, p.navGoal.z - tz) > 1.5) {
          if (!p.navGoal || dHypot(p.navGoal.x - tx, p.navGoal.z - tz) > 1.5) p.bestPath = null; // another spot: its own measure
          p.navPath = this.navPath(p.x, p.z, tx, tz, 2500) || [];
          p.navGoal = { x: tx, z: tz };
          p.navT = 0.6;
        }
        while (p.navPath.length > 1 && dHypot(p.navPath[0].x - p.x, p.navPath[0].z - p.z) < 0.6) p.navPath.shift();
        // (1.85) and a corner of the grid's path that the real shapes let it cut, it cuts (looked at with the way above)
        if (p.lineT === 0.2) while (p.navPath.length > 1 && this.lineFree(p.x, p.z, p.navPath[1].x, p.navPath[1].z, p.radius * 0.85)) p.navPath.shift();
        if (p.navPath.length > 1 || (p.navPath.length === 1 && dHypot(p.navPath[0].x - tx, p.navPath[0].z - tz) > 0.8)) { tx = p.navPath[0].x; tz = p.navPath[0].z; via = true; }
      } else p.navPath = null;
      // how far is left along the path (what "getting nearer" means while going round something: collide())
      if (via) { let L = dHypot(tx - p.x, tz - p.z); for (let i = 1; i < p.navPath.length; i++) L += dHypot(p.navPath[i].x - p.navPath[i - 1].x, p.navPath[i].z - p.navPath[i - 1].z); p.navLeft = L; } else p.navLeft = null;
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = dHypot(dx, dz);
      const stepLen = speed * dt;
      if (d <= stepLen && via) {
        p.x = tx; p.z = tz; // a corner of the path, not the spot itself: on to the next leg
        if (p.navPath) p.navPath.shift();
      } else if (d <= stepLen) {
        p.x = p.moveTarget.x;
        p.z = p.moveTarget.z;
        p.moveTarget = null;
        p.attackMove = null;
        p.autoAcquire = true;
      } else {
        p.facing = turnToward(p.facing, dAtan2(dz, dx), 14 * dt);
        this.movePlayer(dx / d, dz / d, stepLen);
      }
    }
  }

  /**
   * The enemy an attack-move goes for: in reach of the hero, nearest the hero or nearest the
   * clicked spot. On the click itself, an enemy right under the cursor counts even if it is further.
   */
  attackMoveTarget(am, click) {
    const p = this.player;
    const reach = Math.max(CONFIG.ACQUIRE_RANGE, this.basicRange()) + 1;
    let best = null;
    let bd = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const dh = dist(e.x, e.z, p.x, p.z) - e.radius;
      const dc = dist(e.x, e.z, am.x, am.z) - e.radius;
      if (dh > reach && !(click && am.near === 'cursor' && dc < 1.5)) continue;
      const score = am.near === 'cursor' ? dc : dh;
      if (score < bd) {
        bd = score;
        best = e;
      }
    }
    return best;
  }

  movePlayer(dx, dz, len) {
    const p = this.player;
    const c = this.clampToArena(p.x + dx * len, p.z + dz * len, p.radius);
    p.x = c.x;
    p.z = c.z;
    p.moving = true;
  }

  /**
   * Something is trying to damage the player.
   * @returns {'parried'|'dodged'|'hit'|'none'}
   */
  /** Damage multipliers from the level gap between an enemy and the hero (see CONFIG). */
  gapScale(level) {
    const C = CONFIG;
    const gap = (level || this.player.level) - this.player.level;
    if (gap >= 0) return { taken: 1 + Math.min(C.GAP_DMG_TAKEN_UP_MAX, C.GAP_DMG_TAKEN_UP * gap + C.GAP_DMG_TAKEN_UP2 * gap * gap), dealt: Math.max(C.GAP_DMG_DEALT_UP_MIN, 1 - C.GAP_DMG_DEALT_UP * gap) };
    return { taken: Math.max(C.GAP_DMG_TAKEN_DOWN_MIN, 1 + C.GAP_DMG_TAKEN_DOWN * gap), dealt: Math.min(C.GAP_DMG_DEALT_DOWN_MAX, 1 - C.GAP_DMG_DEALT_DOWN * gap) };
  }

  /** Crit damage multiplier, including crit chance over 100% turned into crit damage. */
  critMultiplier(bonus = 0) {
    return CONFIG.CRIT_MULT + this.mods.critMult + Math.max(0, this.player.stats.crit + bonus - 100) * CONFIG.CRIT_OVERFLOW;
  }

  hitPlayer(rawDamage, opts = {}) {
    if (this.player.limitT > 0) return 'none'; // (1.8) between moments
    if (this.player.sceneT > 0 || this.player.tutorT > 0) return 'none'; // (14 Dec) in a story scene: nothing reaches you; (2.4.2) nor in a guided tutorial
    if (this.mods.pot && this.mods.pot.doom > 0 && (opts.parryable === false || opts.doom)) rawDamage *= Math.max(0.2, 1 - this.mods.pot.doom / 100); // (1.17) a Potential: what cannot be parried hits softer
    if (opts.willHit && !this.willHit) {
      // (0.69) a friend's held Will strike, landing now: still not softened by the guard
      this.willHit = true;
      try {
        return this.hitPlayer(rawDamage, { ...opts, willHit: false });
      } finally {
        this.willHit = false;
      }
    }
    // (0.64) Mind-Lock riders: `lock` seconds of Mind-Lock if the hit lands; `need` is the Animus the
    // map asks (it decides chains, immunity and Dominion); `dominion`: one of the Granted's great attacks.
    const { dominion = false, lock = 0, need = 0, held = false, noParry = false, src = null, proj = null, parryWin = null } = opts;
    if (dominion && !this.player.dead && (held || !(this.remote() && this.cur.lag > 0.02 && !(this.player.parryT > 0) && !this.player.dash && !this.player.leap))) {
      const p = this.player;
      const short = animusShort(p.animus, need);
      const D = CONFIG.DOMINION;
      const base = { src, proj, held: true, need };
      if (p.parryT > 0 && !noParry && p.parryAge <= (parryWin ?? (short ? D.frame : this.parry.perfect))) {
        this.emit('dominionParried', { x: p.x, z: p.z, short });
        return this.hitPlayerCore(rawDamage, { ...base, parryable: true });
      }
      if ((p.dash || p.leap) && !short) return this.hitPlayerCore(rawDamage, { ...base, parryable: false });
      if (p.parryT > 0) p.parryT = 0; // too early or too late: it goes straight through the guard
      this.emit('dominion', { x: p.x, z: p.z, short, by: src && src.def ? src.def.name : '' });
      const res = short ? this.takeDamage(Math.round(p.stats.maxHp * D.short), src, true) : this.hitPlayerCore(rawDamage, { ...base, parryable: false, noParry: true });
      if (res === 'hit' && !p.dead) this.mindLock(short ? D.lockShort : D.lock, need, src);
      return res;
    }
    const res = this.hitPlayerCore(rawDamage, opts);
    if (lock > 0 && res === 'hit' && !this.player.dead) this.mindLock(lock, need, src);
    return res;
  }

  hitPlayerCore(rawDamage, { parryable = true, src = null, proj = null, doom = 0, held = false, noParry = false, dominion = false, lock = 0, need = 0, parryWin = null, blowPct = 0 } = {}) {
    const p = this.player;
    const m = this.mods;
    if (p.dead) return 'none';
    if (p.arriveT > 0) { if (proj) proj.dead = true; return 'dodged'; } // (1.45) just arrived: nothing reaches them yet
    if (p.hideT > 0) {
      // (1.14) melted into the shadow (Requiem, the Verdict, Death's Stride): nothing reaches you
      if (proj) proj.dead = true;
      this.emit('dodge', { x: p.x, z: p.z, shadow: true });
      return 'dodged';
    }
    if (p.sigBrace && this.sigBraceStops(src, proj)) {
      if (proj) proj.dead = true;
      return 'dodged'; // (1.43) Brace: stopped on the wall
    }
    if (p.guardT > 0 && this.riposteAnswer()) {
      if (proj) proj.dead = true;
      return 'dodged'; // (1.14) Moonlit Riposte: answered
    }
    if (!held && this.remote() && this.cur.lag > 0.02 && !(p.parryT > 0) && !p.dash && !p.leap) {
      // A friend sees this hit late and their parry arrives late (0.41.1): hold it for as long as
      // their lag, so a parry they pressed in time on their own screen still counts. (1.9.23) Red hits and
      // Doom too, for a roll pressed in time (dodgeLate), and for the worst recent lag, not the average.
      const h = this.cur;
      (h.lateHits = h.lateHits || []).push({ tick: this.ticks, due: this.time + Math.min(LAG_CAP, Math.max(h.lag, h.lagHi || 0)), dmg: rawDamage, opts: { parryable, src, proj: proj ? { level: proj.level, srcId: proj.srcId } : null, dominion, lock, need, parryWin, doom, blowPct, willHit: !!this.willHit } });
      if (proj) proj.dead = true;
      return 'held';
    }
    if (doom > 0) {
      // Doom (0.28): a share of your max health that nothing reduces. Only dodging helps.
      if (p.dash || p.leap) {
        this.emit('dodge', { x: p.x, z: p.z });
        return 'dodged';
      }
      return this.takeDamage(Math.round(p.stats.maxHp * doom), src, true);
    }
    if (this.party && !(p.parryT > 0) && !p.dash && !p.leap) {
      // Shield Wall: a parrying Bulwark standing close catches the hit instead (red ones too, with Iron Answer).
      const g = this.heroes.find((h) => h !== this.cur && this.sameSide(h, this.cur) && h.mods.guardRange > 0 && (parryable || h.mods.blockRed) && !h.player.dead && h.player.parryT > 0 && dist(h.player.x, h.player.z, p.x, p.z) <= h.mods.guardRange);
      if (g) return this.as(g, () => this.hitPlayer(rawDamage, { parryable, src, proj, held: true, lock, need }));
    }
    rawDamage *= CONFIG.ENEMY_DMG * this.gapScale(src ? src.level : proj ? proj.level : 0).taken;
    const from = src || (proj && proj.srcId != null ? this.enemyById(proj.srcId) : null);
    if (from && from.ember > 0) rawDamage *= emberScale(this.ember(p), from.ember).taken; // Ember (0.54)
    if (this.twist === 'glass') rawDamage *= 1.5; // (0.60) Glass Cannon
    else if (this.twist === 'haste') rawDamage *= 1.3; // (0.60) Haste
    // Hold the Line (Bulwark): you and friends near a Bulwark holding the line take less.
    const holder = this.heroes.find((h) => h.player.bastionT > 0 && this.sameSide(h, this.cur) && !h.player.dead && dist(h.player.x, h.player.z, p.x, p.z) <= 8);
    if (holder) rawDamage *= 1 - Math.min(0.75, ((holder.spine || holder.kit).r || {}).dr || 0.35);
    // Subclass Immortals that make you harder to hurt in the right moment (0.32).
    if (p.bloodied && m.bloodGuard > 0) rawDamage *= 1 - m.bloodGuard; // Blood Rage
    if (p.sigBrace) rawDamage *= 1 - SIG2.brace.dr; // (1.74.17) Ko Ko: "her z shield should also reduce damage": braced, what gets past the wall is lessened
    if (m.oathDr > 0 && this.frenzyActive(p)) rawDamage *= 1 - m.oathDr; // (0.71.2) Oathsworn
    const chiller = src || (proj && proj.srcId != null ? this.enemyById(proj.srcId) : null);
    if (chiller && chiller.chillWeak > 0 && (chiller.slowT > 0 || chiller.state === 'stunned')) rawDamage *= 1 - chiller.chillWeak; // Deep Winter
    if (p.dash || p.leap) {
      if (p.dash && !p.dash.refunded) {
        // Perfect dodge: Breakthrough carried you through an attack, so most of its cooldown comes back.
        p.dash.refunded = true;
        p.cd[p.dash.slot] = Math.min(p.cd[p.dash.slot], CONFIG.DODGE_REFUND_CD);
        this.stats.dodges++;
        if (m.galeHurricane > 0 && p.dash.slot === 'e') {
          // Galeborn: rolling through an attack whips up a short Hurricane.
          p.hurricaneT = Math.max(p.hurricaneT || 0, m.galeHurricane);
          p.hurricaneAs = Math.max(p.hurricaneAs || 0, ((this.spine || this.kit).r && (this.spine || this.kit).r.as) || 0.4);
          this.recalcStats();
          this.emit('galeburst', { x: p.x, z: p.z });
        }
        this.emit('perfectDodge', { x: p.x, z: p.z });
        if (hasTech(p, 'shadow')) this.techMomentum(1); // (1.78) Shadow Step
        this.triggerSlipstream();
      } else {
        this.emit('dodge', { x: p.x, z: p.z });
      }
      return 'dodged';
    }
    if (p.parryT > 0 && !noParry) {
      if (parryable) {
        const perfect = p.parryAge <= this.parry.perfect * (this.mods.perfectWin || 1); // (1.78) Precise Guard
        p.parryHit = true;
        p.parryT = Math.max(p.parryT, 0.15); // also catches the rest of a multi-hit
        this.stats.parries++;
        if (src && src.trove) this.troveParry(src); // (1.74) a herald knight's blow, parried
        if (perfect) {
          this.stats.perfects++;
          if (this.twist === 'riposte') this.healPlayer(p.stats.maxHp * 0.1, true); // (0.60) Riposte
          if (m.edric) {
            // Edric's Sword (0.47): blue trim; the parried enemy is struck back, and you hit harder for a while
            p.edricStacks = Math.min(3, (p.edricT > 0 ? p.edricStacks || 0 : 0) + 1);
            p.edricT = 8;
            const who = src && !src.dead ? src : proj && proj.srcId != null ? this.enemyById(proj.srcId) : null;
            if (who && !who.dead) this.hitEnemy(who, p.stats.ad * 1.5 * this.pot('edric'), { source: 'oath', canCrit: true });
          }
          this.healPlayer(p.stats.maxHp * (CONFIG.PERFECT_HEAL + m.parryHeal), true);
          if (m.allyParryHeal > 0 && this.party) {
            // Bastion: a perfect parry also heals friends nearby.
            for (const h of this.mates()) {
              if (h === this.cur || h.player.dead || dist(h.player.x, h.player.z, p.x, p.z) > 8) continue;
              this.as(h, (hp) => this.healPlayer(hp.stats.maxHp * m.allyParryHeal, true));
            }
          }
          for (const k in p.cd) this.cdShave(k, CONFIG.PERFECT_CD_REFUND);
          if (m.oathsignet) {
            // Oathbreaker's Signet: a spectral blade on everything close.
            for (const o of this.enemies) {
              if (o.dead || o.state === 'spawn' || dist(o.x, o.z, p.x, p.z) > 6 + o.radius) continue;
              this.hitEnemy(o, p.stats.ad * 2.5 * this.pot('oathsignet'), { source: 'oath', canCrit: false });
            }
            this.emit('oathBlade', { x: p.x, z: p.z, radius: 6 });
          }
          this.startSlow();
          this.triggerSlipstream();
        }
        this.emit('parry', { perfect, x: p.x, z: p.z, srcId: src ? src.id : null, projectile: !!proj });
        if (this.mods.job === 'bulwark') this.job3Parry(); // (1.74.38) Bastion
        if (this.mods.pot && this.mods.pot.parry > 0) {
          // (1.17) a Potential: the parry bursts round you
          const R = 5;
          for (const o of this.enemies) if (!o.dead && o.state !== 'spawn' && dist(o.x, o.z, p.x, p.z) <= R + o.radius) this.hitEnemy(o, p.stats.ad * this.mods.pot.parry / 100, { source: 'potential' });
          this.emit('potBurst', { x: p.x, z: p.z, radius: R });
        }
        if ((p.limit || 0) < 100 && this.limitOpen()) {
          p.limit = Math.min(100, (p.limit || 0) + CONFIG.LIMIT.parry * (perfect ? 1.5 : 1) * this.gaugeRate()); // (1.8) Dimension Step's gauge
          if (p.limit >= 100) this.emit('limitReady', { x: p.x, z: p.z });
        }
        this.addReckoning(1);
        if (m.parryCdrW > 0) this.cdShave('w', m.parryCdrW); // Unyielding Greaves
        if (proj) {
          // Send the projectile back where it came from (it now belongs to whoever parried it).
          proj.pid = this.cur.pid;
          proj.owner = 'player';
          proj.reflected = true;
          let a = dAtan2(-proj.vz, -proj.vx);
          if (src && !src.dead) a = dAtan2(src.z - proj.z, src.x - proj.x);
          const sp = dHypot(proj.vx, proj.vz) * 1.7;
          proj.vx = dCos(a) * sp;
          proj.vz = dSin(a) * sp;
          proj.dmg = (proj.dmg * 2.5 + p.stats.ad) * m.reflectDmg;
          proj.life = 3;
        } else if (src && !src.dead) {
          if (src.elite && src.elite.includes('reflective') && !(src.mirrorT > 0)) this.shatterMirror(src); // (0.42)
          if (src.shield > 0) {
            // Shielded elites: a parried attack shatters the shield at once.
            src.shield = 0;
            this.emit('shieldBreak', { id: src.id, x: src.x, z: src.z });
          }
          this.addPosture(src, (perfect ? 2 : 1) + this.postureMore(), perfect); // (1.78) a guard breaks one parry sooner
          if (m.riposte > 0 && !src.dead) this.hitEnemy(src, p.stats.ad * m.riposte, { source: 'riposte', canCrit: false });
        }
        this.twistParry(proj ? this.enemies.find((o) => o.id === proj.srcId) : src); // (1.80) a quest's parry twist
        if (p.kin && p.kin.stance === 'attack') this.kinParry(proj ? null : src); // (1.82) Answer
        this.parry2(proj ? null : src, proj || null, perfect); // (1.78) the riposte and Momentum (sim/technique.js)
        if (m.retribution && this.basic.range > 5) {
          // Archer and Mage: a bolt of starlight at the nearest enemy instead of a shockwave they would never be close enough to use.
          let best = null, bd = 12;
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn') continue;
            const de = dist(e.x, e.z, p.x, p.z) - e.radius;
            if (de < bd) { bd = de; best = e; }
          }
          if (best) {
            this.emit('starBolt', { x: p.x, z: p.z, tx: best.x, tz: best.z });
            this.hitEnemy(best, p.stats.ad * (perfect ? 2.5 : 1.5) * this.pot('retribution'), { source: 'retribution', canCrit: false });
          }
        } else if (m.retribution) {
          const radius = 4.5;
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn') continue;
            if (dist(e.x, e.z, p.x, p.z) <= radius + e.radius) this.hitEnemy(e, p.stats.ad * (perfect ? 2 : 1.2) * this.pot('retribution'), { source: 'retribution', canCrit: false });
          }
          this.emit('impact', { x: p.x, z: p.z, radius, kind: 'retribution' });
        }
        return 'parried';
      }
      if (m.blockRed) {
        // Iron Answer (Bulwark): the shield takes the red attack, and whoever threw it is Broken.
        p.parryHit = true;
        p.parryT = Math.max(p.parryT, 0.15);
        this.stats.parries++;
        if (src && src.trove) this.troveParry(src); // (1.74) a herald knight's blow, parried
        const who = src && !src.dead ? src : proj && proj.srcId != null ? this.enemyById(proj.srcId) : null;
        if (proj) proj.dead = true;
        if (who) {
          if (who.def.boss) this.addPosture(who, 2, true);
          else this.stun(who, 1.5);
          who.vulnT = Math.max(who.vulnT, 4);
          who.vuln = Math.max(who.vuln || 0, 0.2 + (m.brokenVuln || 0)); // (Crown of the Iron Answer: 35%)
        }
        this.emit('ironAnswer', { x: p.x, z: p.z, srcId: who ? who.id : null });
        this.addReckoning(1 + (m.blockReckon || 0));
        if (m.parryCdrW > 0) this.cdShave('w', m.parryCdrW);
        return 'parried';
      }
      this.emit('unparryable', { x: p.x, z: p.z });
    }
    const af = 100 / (100 + p.stats.armor);
    let dealt = rawDamage * af * (1 - m.dmgTaken);
    if (m.pr) { dealt *= 1 - this.prGuard(p); this.prStore(p, rawDamage, dealt); } // (1.62) the Bulwark's Resolve, and what his shield stores
    if (p.sigTrance && dealt > 0) p.sigTrance.hurt = (p.sigTrance.hurt || 0) + dealt; // (1.67) Blood Debt: a blow taken in the trance is owed
    if (this.worldTier() === NIGHTMARE_TIER) {
      // (1.9.28) Nightmare: every blow carries a share of max health (12% quick, 45% wound up 1.5 s). (1.13.8) It is
      // true damage added to the blow (it was a floor that armour softened, so tanks barely felt it): armour and
      // damage reduction don't touch it, but taking more damage (a Berserker's frenzy) makes it more. No single hit
      // takes more than 60% of max health, so a hero at full health is never one-shot; one already low can be.
      const B = NIGHTMARE_BLOW;
      if (blowPct > 0) dealt += blowPct * p.stats.maxHp * Math.max(1, 1 - m.dmgTaken);
      dealt = Math.min(dealt, B.cap * p.stats.maxHp);
    }
    return this.takeDamage(Math.max(1, Math.round(dealt)), src, false);
  }

  /** A Reflective elite's mirror breaks (0.42): for 6 seconds it reflects nothing and takes 20% more. */
  shatterMirror(e) {
    e.mirrorT = 6;
    e.mirrorCracks = 0;
    this.emit('mirrorBreak', { id: e.id, x: e.x, z: e.z });
  }

  /** Reckoning (Bulwark): stacks for the next Whirlwind. */
  addReckoning(n) {
    if (!this.mods.reckoning) return;
    const p = this.player;
    const was = p.reck;
    p.reck = Math.min((this.mods.reckonMax || CONFIG.RECKON_MAX) + (this.mods.reckonMaxAdd || 0), p.reck + n);
    if (p.reck > was) this.emit('reckonStack', { stacks: p.reck });
  }

  /**
   * Mind-Locked (0.64): `dur` seconds before Animus and chains. `need`: the Animus this map asks. Short
   * of it there is no immunity afterwards; at or above it, a moment of immunity after every lock.
   */
  mindLock(dur, need = 0, src = null) {
    const p = this.player;
    const L = CONFIG.MIND_LOCK;
    if (p.dead || dur <= 0) return;
    const short = animusShort(p.animus, need);
    // (0.71.1) With the Animus asked here, Mind-Lock cannot touch you; with all of it (100%), nowhere can.
    if ((need > 0 && !short) || (p.animus || 0) >= MASTERY.animusMax - 1e-6) return;
    if (p.lockImmT > 0 && !short) return;
    const chained = p.lockT > 0 || this.time - (p.lockEnd ?? -99) <= L.chain;
    const n = chained ? Math.min(L.dr.length - 1, (p.lockN || 0) + 1) : 0;
    const t = dur * (1 - Math.min(MASTERY.animusMax, p.animus || 0)) * L.dr[n];
    if (t < 0.1) return;
    if (!(p.lockT > 0)) p.lockAge = 0;
    p.lockN = n;
    p.lockT = Math.max(p.lockT || 0, t);
    p.lockShort = short;
    p.lockNeed = need;
    p.moveTarget = null;
    p.targetId = null;
    p.parryT = 0;
    p.parryBuffer = 0;
    p.barrage = null;
    p.atkWind = 0;
    this.emit('mindLock', { time: t, short, x: p.x, z: p.z, by: src && src.def ? src.def.name : '' });
  }

  endLock(broken) {
    const p = this.player;
    p.lockT = 0;
    p.lockEnd = this.time;
    if (!p.lockShort) p.lockImmT = CONFIG.MIND_LOCK.immune;
    this.emit('lockEnd', { broken, x: p.x, z: p.z });
  }

  /** A parry press while Mind-Locked: inside a crack it breaks the lock; outside one the lock holds longer. */
  breakLock(seen = null) {
    const p = this.player;
    const L = CONFIG.MIND_LOCK;
    let age = p.lockAge;
    // A friend pressed this on their screen a little while ago (as tryParry): judge it then.
    if (typeof seen === 'number' && this.remote()) age -= Math.max(0, Math.min(LAG_CAP, (this.ticks - seen) * CONFIG.TICK));
    const into = age - L.first - Math.floor((age - L.first) / L.every) * L.every;
    if (age >= L.first - 1e-9 && into <= L.crack + 1e-9) {
      this.stats.lockBreaks = (this.stats.lockBreaks || 0) + 1;
      this.endLock(true);
      this.healPlayer(p.stats.maxHp * CONFIG.PERFECT_HEAL, true);
    } else {
      p.lockT += L.miss;
      this.emit('lockSlip', { x: p.x, z: p.z });
    }
  }

  /**
   * (0.66) Once the Cinder has fallen, in this life or one before, a level-100 hero has all five world
   * tiers open: no climbing back through the Unmade four times after every rebirth. (0.70.4) On any class
   * of the account, as the road (roadOpen).
   */
  cinderTiers() {
    const p = this.player;
    if (p.tierMax >= MAX_TIER || p.level < CONFIG.ENDGAME_LEVEL) return;
    if (!this.roadOpen(p)) return;
    p.tierMax = MAX_TIER; // (1.89) nothing to announce: there are no tiers to choose (kept for what a save remembers)
  }

  /**
   * (0.70.1) Once the Cinder has fallen on ANY class of the account (in any life), the whole road, the
   * Greenwood to Starfall Sanctum (the Unmade), is open on the Waygate from the start of every life: no
   * walking it again for each rebirth. Quest gates (Asterfell, the Starwell) and world tiers still apply.
   */
  roadOpen(p = this.player) {
    if (!p) return false;
    if ((p.bossKills && p.bossKills.cinder > 0) || primordialsOf(p.rebirth).includes(6)) return true;
    return !!(p.lives && Object.values(p.lives).some((l) => l && Array.isArray(l.prim) && l.prim.includes(6)));
  }

  /**
   * (0.70.4) Why Wren's Act III (the Deep's quests) has not begun for this hero, once the Starwell is
   * done: 'unwish' (not yet seen), 'rebirth' (no rebirth yet), 'level' (below 100), or null (it has, or
   * it is not time yet). Shown in the journal, so nobody stands in the Deep wondering where the quest is.
   */
  actThreeWait() {
    const p = this.player;
    if (this.trial || this.questState('starwell') !== 'done') return null;
    if (this.questState('deep1') || this.questOpen('deep1')) return null;
    if (this.actThreeReady(p)) return p.level < QUESTS.deep1.level ? 'level' : null;
    if (!(p.endings && p.endings.self > 0)) return 'unwish';
    if (p.level < QUESTS.deep1.level) return 'level';
    return null;
  }

  /** (0.70.5) Has this hero (or any class of the account) seen the Unwish and begun again once? */
  actThreeReady(p = this.player) {
    if (p.endings && p.endings.self > 0 && p.level >= CONFIG.ENDGAME_LEVEL) return true; // (level 200) the Unwish seen and level 100: no rebirth asked
    return !!(p.lives && Object.values(p.lives).some((l) => l && l.act3));
  }

  /** (0.70.4) EXP from Mastery: +25% for each class mastered on the account (its Quiet beaten), up to +75%. */
  masteryExp(p = this.player) {
    return Math.min(MASTERY.expMax, MASTERY.exp * this.mastery(p).mastered.length);
  }

  /**
   * (0.70.4) The deepest Depth any class of the account has opened: the one past the deepest
   * Primordial it has beaten (VI once any has; the Quiet is the last). The Primordial quests still have to
   * be done on each class: they are what count for its Mastery.
   */
  acctDeep(p = this.player) {
    let best = 0;
    for (const c in p.lives || {}) {
      const l = p.lives[c];
      if (!l || !Array.isArray(l.prim) || !l.prim.length) continue;
      best = Math.max(best, Math.min(DEPTH_IDS[DEPTH_IDS.length - 1], Math.max(...l.prim) + 1));
    }
    return best;
  }

  /**
   * (1.3.2) Once all four of Caelum's Granted have fallen on ANY class of the account, all four of its maps stay open
   * (from the Waygate and every waystone), as the road does once the Cinder has fallen.
   */
  /**
   * (1.21.3) Has a subclass's own look just been earned? Announced once each (looksSeen). A save from before this
   * counts what it had already earned as announced.
   */
  lookCheck(p = this.player) {
    if (!p) return;
    if (!p.looksSeen) p.looksSeen = Object.keys(SPEC_LOOKS).filter((spec) => SPEC_LOOKS[spec].ok(p));
    for (const [spec, L] of Object.entries(SPEC_LOOKS)) {
      if (p.looksSeen.includes(spec) || !L.ok(p)) continue;
      p.looksSeen.push(spec);
      this.emit('specLookEarned', { spec, name: L.name, how: L.how });
    }
  }
  /** (1.52.1) Has this hero ever beaten this Granted (in this life, or one before a rebirth)? */
  grantedBeaten(type, p = this.player) {
    return !!(p && ((p.bossKills && p.bossKills[type] > 0) || (p.eternalFirsts && p.eternalFirsts.includes(type))));
  }
  caelumAll(p = this.player) {
    if (!p) return false;
    // (1.52.1) Ko Ko: "this account already beat all 4 caelum bosses but i think the count reset after i rebirth my
    // archer (bug)". It did: a rebirth starts the hero's count of bosses again, and this rule read only that count.
    // eternalFirsts (the Granted a hero has beaten once, kept through every rebirth since 0.73) counts too.
    if (CAELUM.ids.every((id) => this.grantedBeaten(CAELUM.maps[id].boss, p))) return true;
    return !!(p.lives && Object.values(p.lives).some((l) => l && l.caelum));
  }
  /** (1.3.2) May this hero go to this Caelum map: the quest taken and the map reached, or the account's Caelum open? */
  caelumOpen(id, p = this.player) {
    if (this.caelumAll(p)) return true;
    return !!this.questState(CAELUM.quest) && (id === CAELUM.ids[0] || p.visited.includes(id));
  }

  /** (0.70.1) Can the Waygate take this hero to this ordinary map (found already, or the road open)? */
  mapKnown(id, p = this.player) {
    return p.visited.includes(id) || (ROAD_MAPS.includes(id) && this.roadOpen(p)) || this.questWantsMap(id, p); // (1.13.8) or a quest sends you there
  }

  /** (1.13.8) Does one of this hero's active quests need them on this map (so the Waygate takes them, found or not)? */
  questWantsMap(id, p = this.player) {
    for (const qid in p.quests || {}) {
      const st = p.quests[qid], q = QUESTS[qid];
      if (!q || !st || st.s !== 'active') continue;
      const g = q.goal || {};
      if (g.reach === id || g.map === id) return true;
      if (g.sign && SIGNS[g.sign] && SIGNS[g.sign].map === id) return true;
      if (g.signs && g.signs.some((sg) => SIGNS[sg] && SIGNS[sg].map === id)) return true;
      if (g.find && g.find.some((who) => NPCS[who] && NPCS[who].where === id)) return true;
      const t = g.boss || g.enemy;
      if (t && !g.map && MAPS[id] && !MAPS[id].safe && (MAPS[id].boss === t || (MAPS[id].roster && MAPS[id].roster[t]))) return true;
    }
    return false;
  }

  /** (0.65) How strong a worn class or unique Immortal's passive is, by its stars: 1 to 2. */
  pot(key) {
    return (this.mods.pot && this.mods.pot[key]) || 1;
  }

  /** (0.70) The subclasses this hero may borrow from: those of every class whose Quiet has fallen, but its own. */
  borrowable() {
    // (14 Dec) Link Skills took Mastery's place: nothing is borrowed onto D and F any more (sim/links.js). The older checks
    // of the borrowed skills' code still run it, behind a test-only switch, until that code goes.
    if (!globalThis.__afterwishBorrow) return [];
    return borrowable(this.cls, this.mastery().mastered, SPECS);
  }
  /** (14 Dec) Link Skills this hero may slot: { subclass: link level }. */
  linksAvail(p = this.player) {
    return linksAvailable(p.lives, this.cls);
  }
  /** The links that count: those slotted (or, until the player has chosen, every one there is), up to LINK_SLOTS. */
  linkSlotted(av = this.linksAvail()) {
    const p = this.player;
    return (p.linkOn || Object.keys(av)).filter((id) => av[id]).slice(0, LINK_SLOTS);
  }
  /** Slot a link or take it out. */
  linkSet(id, on) {
    const p = this.player, av = this.linksAvail();
    if (!LINKS[id] || (on && !av[id])) return;
    const now = this.linkSlotted(av).filter((x) => x !== id);
    if (on) { if (now.length >= LINK_SLOTS) return this.emit('linkFull', {}); now.push(id); }
    p.linkOn = now;
    this.recalcStats();
    this.emit('linkSet', { id, on: !!on });
  }

  /** (0.70) Put a borrowed skill in D or F (null empties it). Only between fights: in a safe place or not in combat. */
  setBorrowed(slot, spec) {
    const p = this.player;
    if (!BORROW_SLOTS.includes(slot)) return;
    if (spec != null && !this.borrowable().includes(spec)) return;
    const other = slot === 'd' ? 'f' : 'd';
    if (spec && p.borrowed[other] === spec) p.borrowed[other] = p.borrowed[slot]; // swap them over
    p.borrowed[slot] = spec || null;
    if (p.borrowed.d !== 'berserker' && p.borrowed.f !== 'berserker') p.oathOn = false; // (0.71.2) Blood Oath taken off: it goes off
    p.cd[slot] = Math.max(p.cd[slot] || 0, this.map && this.map.safe ? 0 : 5); // no swapping one in fresh mid-fight
    this.recalcStats();
    this.emit('borrowed', { slot, spec: p.borrowed[slot] });
  }

  /**
   * (1.17) Roll the Potential of what is worn in `slot` with a cube (14 Dec: every piece Rare and up; the cube's kind sets
   * how high the grade can go: CUBES); `lock` (a line's index) keeps that line as it is, for a Starseal besides.
   */
  potRoll(slot, lock = null, cube = 'wishglass') {
    const p = this.player;
    const it = p.equipped && p.equipped[slot];
    const C = CUBES[cube] || CUBES.wishglass;
    if (!canPotential(it)) return this.emit('potNo', { why: 'Only pieces Rare and up carry a Potential.' });
    if (cubeCount(p, cube) <= 0) return this.emit('potNo', { why: `You have no ${C.name}.` });
    if (it.pot && it.pot.g > C.max) return this.emit('potNo', { why: `A ${C.name} reaches only ${POT_GRADES[C.max].name}: this piece is past that.` });
    const locking = lock != null && it.pot && it.pot.l && it.pot.l[lock];
    if (locking && !(p.starseal > 0)) return this.emit('potNo', { why: 'Keeping a line takes a Starseal.' });
    if (C.key === 'wishglass') p.wishglass--; else p.cubes[C.key]--;
    if (locking) p.starseal--;
    const was = it.pot ? it.pot.g : 0;
    const r = rollPotential(it, () => this.rng(), locking ? lock : null, C.max);
    this.recalcStats();
    this.emit('potRolled', { slot, grade: it.pot.g, up: r.up || !was, lines: it.pot.l, name: POT_GRADES[it.pot.g].name });
  }

  /** (0.71.5) Is an Oath on that drains health from your blows (Crimson Oath, or the Berserker's Blood Oath borrowed)? */
  oathLeech(p = this.player) {
    return this.frenzyActive(p) || !!(p && (p.oathOn || p.oathT > 0)) || (p === this.player && this.mods.bloodPact > 0); // (1.16.13) the Blood Pact caps health the same
  }

  /**
   * (1.8.5) Online, arriving on a map is arriving as a new hero in another copy: what was switched on comes along.
   * Only what you still have: Crimson Oath is the Berserker's R, Blood Oath a borrowed Berserker skill.
   */
  restoreToggles(on) {
    const p = this.player;
    if (!on || p.dead) return;
    if (on.frenzy && (this.spine || this.kit).r && (this.spine || this.kit).r.type === 'frenzy') p.frenzyOn = true;
    if (on.oath && p.borrowed && (p.borrowed.d === 'berserker' || p.borrowed.f === 'berserker')) p.oathOn = true;
    if (Number.isFinite(on.limit)) p.limit = Math.max(0, Math.min(100, on.limit));
    if (Number.isFinite(on.gale) && on.gale > 0) p.gale = Math.max(p.gale || 0, Math.min(FORM.galeMax, on.gale)); // (1.16.19) the Gale comes along too
  }

  /** (0.71.2) Is Crimson Oath on (the toggle, or the Crown of the Last Breath's few seconds)? */
  frenzyActive(p = this.player) {
    return !!(p && (p.frenzyOn || p.frenzyT > 0));
  }

  /**
   * (1.16.13) What your subclass's own moves gain beyond their numbers: the Blood Oath's, or the Blood Pact's (the same
   * gifts without the Oath's extra damage: Deadeye with no draw and far wider, more Hurricane arrows, and so on).
   */
  perkOf() {
    const o = this.oathOf();
    if (o) return o;
    const p = this.player;
    return p && this.mods.bloodPact > 0 ? BLOOD_PACT.perks[p.spec] || null : null;
  }

  /** (0.70) The Blood Oath your subclass gets, while it holds (null otherwise). */
  oathOf() {
    const p = this.player;
    return p && (p.oathOn || p.oathT > 0) ? OATH[p.spec] || OATH.none : null;
  }

  /** (0.70) Anchor Shot, Smoke Snare, Gravity Anchor: drag everything near a point into it, stun it (bosses stagger), and hit it. */
  pullStun(x, z, radius, stun, dmg, slot, vuln = 0) {
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, x, z) > radius + e.radius) continue;
      if (!e.def.boss && !e.def.heavy) {
        const a = dAtan2(e.z - z, e.x - x);
        const to = this.clampToArena(x + dCos(a) * (e.radius + 0.4), z + dSin(a) * (e.radius + 0.4), e.radius);
        e.x = e.px = to.x;
        e.z = e.pz = to.z;
      }
      if (vuln > 0) {
        e.vulnT = Math.max(e.vulnT || 0, 5);
        e.vuln = Math.max(e.vuln || 0, vuln);
      }
      if (dmg > 0) this.hitEnemy(e, dmg, { source: slot });
      if (e.dead) continue;
      if (e.def.boss) this.addPosture(e, 2, false);
      else this.stun(e, stun);
    }
    this.emit('cast', { slot, fx: 'nova', x, z, radius, pull: true });
  }

  /**
   * (0.96) The Windrunner's wind on a borrower: arrows fall out of the sky onto the foes nearest you (`first`
   * first), a moment later. Nothing flies, so nothing has to be drawn or sent flying: one event a volley.
   */
  galeRain(count, share, first = null) {
    const p = this.player;
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= 13 + e.radius).sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z));
    if (first && !first.dead) near.unshift(first);
    if (!near.length) return;
    const per = new Map();
    for (let i = 0; i < count; i++) {
      const t = near[i % near.length];
      this.delayed.push({ t: 0.22 + i * 0.05, kind: 'galeHit', id: t.id, dmg: p.stats.ad * share });
      per.set(t, (per.get(t) || 0) + 1);
    }
    this.emit('galeRain', { pts: [...per].map(([e, n]) => [Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10, n]) });
  }
  /** (0.70) Gale Motes: homing motes at enemies near you whenever a spell is cast. (0.93) Any share; first at `first`. */
  looseCastMotes(count, share = null, first = null, quiet = false) {
    const p = this.player;
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, p.x, p.z) <= 13 + e.radius).sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z));
    if (first && !first.dead) near.unshift(first);
    if (!near.length) return;
    for (let i = 0; i < count; i++) {
      const t = near[i % near.length];
      const a = dAtan2(t.z - p.z, t.x - p.x) + (i - (count - 1) / 2) * 0.7;
      this.projectiles.push({ id: this.nextId++, owner: 'player', kind: 'mote', slot: 'gale', pid: this.cur.pid, targetId: t.id, x: p.x + dCos(a) * 0.6, z: p.z + dSin(a) * 0.6, px: p.x, pz: p.z, vx: dCos(a) * 22, vz: dSin(a) * 22, speed: 22, radius: 0.4, dmg: p.stats.ad * (share ?? (this.mods.castMotesDmg || 0.35)), parryable: false, reflected: false, life: 1.6, dead: false });
    }
    this.emit('motes', { x: p.x, z: p.z, count, quiet: quiet || undefined });
  }

  /**
   * (0.93) The shade copies a skill: from where it stands, again, a moment later (a skill that does not move
   * you); a skill that would move you (a dash, a leap, a blink, a spin, a channel), it strikes where you aimed.
   */
  /** (0.96) Do something as if from where the shade stands (its own spin, its own blast). */
  fromShade(fn) {
    const p = this.player, s = p.shadeAt;
    if (!s) return fn();
    const home = { x: p.x, z: p.z, px: p.px, pz: p.pz };
    [p.x, p.z, p.px, p.pz] = [s.x, s.z, s.x, s.z];
    try { return fn(); } finally { Object.assign(p, home); }
  }
  shadeCopy(slot, def, x, z, dmg, mult) {
    // (0.95) exactly what you did, every class's and every subclass's: a skill that stays where you are is cast
    // again from where the shade stands; one that carries you, the shade does its own way (a spin round it, a
    // dash down the same line, a leap's landing, a Deadeye from its place, an orb of its own...)
    const p = this.player, m = this.mods;
    if (!def || def.passive || ['bloodoath', 'frenzy', 'focus', 'hurricane', 'veil'].includes(def.type)) return; // (a toggle or a buff of your own: nothing to copy)
    if (['transform', 'requiem', 'verdict', 'stream', 'draw', 'shadowcast', 'riposte'].includes(def.type)) return void (dmg > 0 && this.delayed.push({ t: 0.35, kind: 'shadeStrike', x, z, r: 3.5, dmg: dmg * mult, slot })); // (1.14) one of yours alone: the shade strikes where you aimed
    const SAFE = ['cone', 'nova', 'line', 'bolt', 'smoulder', 'meteor', 'kunai', 'ricochet', 'breath', 'anchor', 'wall', 'trap', 'fireclones', 'arc', 'fan', 'shot', 'chain', 'lance', 'boomerang', 'combo', 'feed', 'nova2', 'cyclone', 'waves', 'kindle']; // (1.14) and the new kits' (a form's too)
    if (SAFE.includes(def.type) || (def.type === 'zone' && !def.channel) || (def.type === 'dash' && def.quick)) return void this.delayed.push({ t: 0.3, kind: 'recast', slot, x, z, mult });
    const a = dAtan2(z - p.z, x - p.x), d = Math.min(dist(x, z, p.x, p.z), def.range || 6);
    const aim = Number.isFinite(a) ? this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.5) : { x: p.x, z: p.z };
    if (def.type === 'spin' && p.spin) {
      // the shade spins with you, beat for beat
      p.shadeSpin = { left: p.spin.left, next: 0.15, tick: p.spin.tick, dmg: p.spin.dmg * mult, radius: p.spin.radius, slot, first: true };
      return;
    }
    if (def.type === 'dash' && p.dash) {
      // (0.96) the shade dashes itself, from where it stands, the same way and as far
      this.delayed.push({ t: 0.2, kind: 'shadeAct', act: { kind: 'dash', dx: p.dash.ex - p.dash.sx, dz: p.dash.ez - p.dash.sz, dur: p.dash.dur, w: Math.max(0.8, p.dash.width || 0), dmg: p.dash.dmg * mult, slot } });
      return;
    }
    if (def.type === 'leap' && p.leap) {
      // (0.96) the shade leaps too, and comes down where you do
      this.delayed.push({ t: 0.2, kind: 'shadeAct', act: { kind: 'leap', ex: p.leap.ex, ez: p.leap.ez, dur: p.leap.dur, r: p.leap.radius, stun: p.leap.stun || 0, dmg: p.leap.dmg * mult, slot } });
      return;
    }
    if (def.type === 'deadeye' && !(m.shadeEye > 0 && slot === 'r')) return void this.delayed.push({ t: (def.channel || 0) + 0.25, kind: 'shadeEye', a: Number.isFinite(a) ? a : p.facing, range: def.range || 20, width: def.width || 2, dmg: dmg * mult, slot });
    if (def.type === 'deadeye') return; // (Umbra Gemina draws its own)
    if (def.type === 'zone' && def.channel) return void this.delayed.push({ t: def.channel + 0.2, kind: 'shadeZone', x: aim.x, z: aim.z, def, dmg: dmg * mult, slot, radius: (def.radius || 3) * (m[slot + 'Radius'] || 1) });
    if (def.type === 'orb') {
      // an orb of its own, from where it stands
      const o = this.projectiles.filter((pr) => pr.kind === 'orb' && pr.pid === this.cur.pid && !pr.shade).pop();
      if (o) {
        const sx = p.shadeAt ? p.shadeAt.x : p.x, sz = p.shadeAt ? p.shadeAt.z : p.z;
        const oa = dAtan2(aim.z - sz, aim.x - sx);
        const sp = dHypot(o.vx, o.vz);
        this.projectiles.push(Object.assign({}, o, { id: this.nextId++, shade: true, x: sx, z: sz, px: sx, pz: sz, vx: dCos(oa) * sp, vz: dSin(oa) * sp, dmg: o.dmg * mult, hits: o.hits ? new Map() : o.hits, hit: o.hit ? new Set() : o.hit }));
      }
      return;
    }
    if (def.type === 'barrage') {
      const n = def.count + (m.wExtra || 0);
      for (let i = 0; i < n; i++) this.delayed.push({ t: 0.3 + i * (def.gap || 0.09), kind: 'shadeStrike', x: aim.x, z: aim.z, r: 1.4, dmg: dmg * mult, slot, quiet: i > 0 });
      return;
    }
    if (def.type === 'blink' || def.type === 'snare' || def.type === 'bastion' || def.type === 'rimehalo') return void this.delayed.push({ t: 0.3, kind: 'shadeStrike', x: p.x, z: p.z, r: Math.max(3, def.radius || def.burst || 4), dmg: dmg * mult, slot });
    if (!(dmg > 0)) return;
    this.delayed.push({ t: 0.35, kind: 'shadeStrike', x: aim.x, z: aim.z, r: Math.max(3, (def.radius || 0) * 0.8), dmg: dmg * mult, slot });
  }


  /** (0.68) The Animus asked of this hero here: the most any enemy within reach asks (0 if none). */
  willNeed(p) {
    const W = CONFIG.WILL;
    if (this.trial) return 0;
    if (this.mode === 'arena') return this.ring && this.wave && this.wave.phase === 'active' && this.enemies.some((e) => !e.dead) ? RING.animus(this.wave.n) : 0;
    if (this.mode !== 'explore' || !this.map || !CAELUM.maps[this.map.id]) return 0;
    let need = 0;
    for (const e of this.enemies) if (!e.dead && e.animusNeed > need && dist(e.x, e.z, p.x, p.z) <= W.range) need = e.animusNeed;
    return need;
  }

  /**
   * The Will (0.68, CONFIG.WILL): every few seconds, while this hero is short of the Animus asked here,
   * an amber ring follows them and lands as a Dominion. Those with the Animus are never asked.
   */
  stepWill(dt) {
    const p = this.player;
    const h = this.cur; // its state lives on the hero record, not the player (which is sent to friends whole)
    const W = CONFIG.WILL;
    if (!p || !h) return;
    if (h.willGrace > 0) h.willGrace -= dt;
    if (p.dead) {
      if (h.will) this.endWill(h);
      return;
    }
    const need = this.willNeed(p);
    if (!need || !animusShort(p.animus, need)) {
      if (h.will) this.endWill(h);
      h.willT = Math.max(h.willT ?? 0, W.first);
      return;
    }
    if (h.will) {
      const wl = h.will;
      wl.t += dt;
      Object.assign(wl.tele, { x: p.x, z: p.z, t: wl.t, dur: wl.dur, cue: wl.dur - wl.t <= CONFIG.PARRY_CUE_LEAD, dominion: need });
      if (wl.t >= wl.dur) {
        wl.n++;
        this.willHit = true; // its own strike is not softened by the guard
        const res = p.lockT > 0 && wl.n > 1 ? 'locked' : this.hitPlayer(W.dmg, { parryable: true, dominion: true, need, src: null, parryWin: this.parry.perfect });
        this.willHit = false;
        // (a friend's strike held for their lag is judged later: carry on unless it has already locked them)
        if ((res === 'parried' || (res === 'held' && !(p.lockT > 0))) && wl.n < W.strikes && !p.dead) {
          wl.t = 0; // the next strike comes quickly
          wl.dur = W.gap;
          this.emit('willAgain', { n: wl.n, of: W.strikes, x: p.x, z: p.z });
        } else {
          if (res === 'parried') this.emit('willPassed', { x: p.x, z: p.z });
          this.endWill(h);
          h.willT = W.every[0] + this.rng() * (W.every[1] - W.every[0]);
        }
      }
      return;
    }
    h.willT = (h.willT ?? W.first) - dt;
    if (h.willT > 0) return;
    const tele = { id: this.nextId++, will: true, kind: 'circle', x: p.x, z: p.z, dir: 0, radius: W.radius, t: 0, dur: W.windup, parryable: true, cue: false, dominion: need };
    this.telegraphs.push(tele);
    h.will = { t: 0, dur: W.windup, tele, n: 0 };
    if (!h.willSeen) {
      h.willSeen = true;
      this.emit('willFirst', { need, have: p.animus || 0, strikes: W.strikes });
    }
  }

  endWill(h) {
    if (h.will) {
      this.telegraphs = this.telegraphs.filter((t) => t !== h.will.tele);
      h.willGrace = CONFIG.WILL.grace;
    }
    h.will = null;
  }

  /** (0.69) While the Will is on this hero (and a moment after), everything else hits them softly. */
  willGuarded() {
    const h = this.cur;
    return !this.willHit && !!h && (!!h.will || h.willGrace > 0);
  }

  /** Arriving on a Caelum map short of what it asks: say so (0.64). You may still try. */
  caelumWarn(id) {
    const C = CAELUM.maps[id];
    const p = this.player;
    if (C && animusShort(p.animus, C.animus)) this.emit('animusShort', { id, name: C.name, need: C.animus, have: p.animus || 0 });
  }

  /** Damage that got through: the Arcane Ward first, then health (and what follows from that). */
  takeDamage(dmg, src, doom) {
    const p = this.player;
    if (this.practice && this.practice.god) return 'none'; // (1.74.23) the Practice Yard, taking no damage
    if (p.limitT > 0) return 'none'; // (1.8) between moments
    if (p.hideT > 0) return 'none'; // (1.14) in the shadow
    if (p.enlStance && dmg > 0 && this.enlStanceHit(src)) return 'none'; // (1.75) Mirror Stance: turned aside, and answered
    if (this.glassChest && this.glassChest.carried === this.cur.pid && dmg > 0) {
      // (1.17) carrying the cursed chest: they hit harder, and any blow knocks it from your hands
      dmg *= GLASS_CHEST.harder;
      this.dropChest();
    }
    if (this.willGuarded()) dmg *= CONFIG.WILL.guard; // (0.69) the Will's test is the parries
    if (p.spec === 'sharpshooter' && dmg > 0) {
      // (1.21.3) her dragon guard: a blow that would fell her, or take a fifth of her life or more, it takes whole
      if (p.dguard !== false && (dmg >= p.hp || dmg >= p.stats.maxHp * DRAGON_GUARD.big)) {
        p.dguard = false;
        p.dguardT = DRAGON_GUARD.regen;
        // (1.35.2) and it darts at whoever struck her: a bite, and a Wyrmmark on them (Ko Ko asked for the dragon to
        // have more use, and offered "more damage while it is up" as one idea. Not that: on the boss bench she is
        // already the strongest subclass at level 75 and in Eternals. This answers a blow instead of adding to every
        // one of hers, and the mark it leaves is a third of the way to her own dragon.)
        let bit = null;
        if (src && !src.dead && src.hp > 0 && this.enemies.includes(src)) {
          bit = { id: src.id, x: src.x, z: src.z };
          this.hitEnemy(src, p.stats.ad * DRAGON_GUARD.bite, { source: 'guard', canCrit: false });
          if (!src.dead) this.addWyrmmark(src, 1);
        }
        this.emit('dragonGuard', { x: p.x, z: p.z, amount: Math.round(dmg), ...(bit ? { tx: bit.x, tz: bit.z, id: bit.id } : {}) });
        return 'none';
      }
      if (p.dguard === false) p.dguardT = DRAGON_GUARD.regen; // (back 10 seconds after the last hit, whatever it was)
    }
    if (p.form && p.form.id === 'grovekeeper' && dmg > 0 && this.absorbMech(dmg)) return 'none'; // (1.31) the Elder Treant's bark takes it
    if (p.j3shield > 0 && dmg > 0) { dmg = this.job3Soak(dmg); if (!(dmg > 0)) return 'none'; } // (1.74.38) Dawnfall's shield
    const m = this.mods;
    const cps = CLASSES[this.cls].passive;
    let warded = 0;
    if (cps && cps.ward) {
      p.wardT = CONFIG.WARD_DELAY;
      if (p.ward > 0) {
        warded = Math.min(p.ward, dmg);
        p.ward -= warded;
        dmg -= warded;
        if (p.ward <= 0) this.emit('wardBreak', { x: p.x, z: p.z });
      }
    }
    if (m.reckoning && dmg > 0) {
      p.reckAcc += dmg;
      const step = p.stats.maxHp * (m.reckonHp || CONFIG.RECKON_HP); // (Warden's Seal: every 5%)
      while (p.reckAcc >= step) {
        p.reckAcc -= step;
        this.addReckoning(1);
      }
    }
    if (dmg > 0 && p.kin && p.kin.stance === 'guard') dmg = this.kinSoak(dmg, src, p, dmg >= p.hp); // (1.82) the Wishkin's Guard takes its share
    else if (dmg > 0 && this.heroes.length > 1) dmg = this.kinGuardian(dmg, src); // (1.82) a friend's Guardian Wishkin
    if (dmg > 0 && !doom && p.mp > 0 && this.manaShieldOn(p)) { // (never Doom: it is not softened by anything)
      // (1.100) the mages' shield: part of the blow is paid in mana, while there is mana
      // (1.104) at the hero's own rate, and no more than a tenth of their mana a blow (sim/mana.js shieldSoak)
      const { soak, cost } = shieldSoak(dmg, p.mp, p.stats.maxMp, p.stats.maxHp);
      p.mp = Math.max(0, p.mp - cost);
      dmg -= soak;
      this.emit('manaShield', { amount: Math.round(soak), left: Math.round(p.mp), x: p.x, z: p.z });
    }
    p.hp -= dmg;
    if (this.mode === 'arena' && dmg + warded > 0) this.wave.hurt = true; // no Flawless bonus this floor
    if (src && src.elite && !src.dead) {
      if (src.elite.includes('vampiric')) src.hp = Math.min(src.maxHp, src.hp + src.maxHp * 0.04);
      if (src.elite.includes('frostbound')) p.chillT = 2;
    }
    p.hurtT = 0.25;
    p.combatAt = this.time; // (1.74.29) in a fight (fishing waits 2 s after: fishing.js)
    this.emit('damage', { who: 'player', x: p.x, z: p.z, amount: dmg, warded, doom });
    if (p.hp <= 0 && p.spin && m.spinGuard) p.hp = 1; // Bloodbound: not while you spin
    if (p.hp <= 0 && m.bloodSave > 0 && p.hp + dmg < p.stats.maxHp * 0.5 && !(p.bloodSaveT > 0)) {
      // Blood Rage: a Bloodied Berserker shrugs off one killing blow every 30 seconds.
      p.hp = 1;
      p.bloodSaveT = m.bloodSave;
      this.emit('lastBreath', { x: p.x, z: p.z });
      if (m.lastBreathOath > 0) p.frenzyT = Math.max(p.frenzyT || 0, m.lastBreathOath); // Crown of the Last Breath
    }
    if (p.hp <= 0) {
      p.hp = 0;
      p.dead = true;
      p.heldT = 0; // (1.11.3) a hero knocked out while held is not still held when they get up
      p.heldParry = false;
      p.heldParryAt = 0;
      p.parryT = 0;
      p.spin = null;
      if (this.mode === 'explore') {
        // Out in the wilds you are only knocked out: you wake up in town (in a party, at the map's entrance).
        this.respawnT = CONFIG.EXPLORE_RESPAWN_DELAY; // (level 200) a minute: a friend standing by can raise you (CONFIG.REVIVE), or Return
        p.reviveT = 0;
        this.emit('playerDown', { x: p.x, z: p.z, foe: this.fellTo(p, src) });
        if (p.streak > 0 && this.worldTier() !== NIGHTMARE_TIER) {
          // (1.9.50) not in Nightmare: it is there to push your limits, so a knock-out keeps every stack
          this.emit('streakLost', { n: p.streak });
          p.streak = 0;
        }
        return 'hit';
      }
      this.gameOver = true;
      this.telegraphs = [];
      this.delayed = [];
      this.falls = []; // the final boss's falling stars (stepFalls)
      this.cages = []; // (1.10.3)
      if (this.mode === 'arena' && this.ring) this.ringPay(); // (0.59) what was safe at the last boss comes home
      this.emit('playerDeath', { wave: this.wave.n, foe: this.fellTo(p, src) });
    }
    return 'hit';
  }

  /**
   * The Casebook (0.56): which boss a fallen hero was fighting. The one that struck, whoever called up
   * what struck, or else the nearest boss still standing within reach of the fight. null if none.
   */
  fellTo(p, src) {
    let e = src && src.def ? src : null;
    if (e && !e.def.boss && e.summoner != null) e = this.enemyById(e.summoner) || e;
    if (e && e.def.boss) return e.type;
    let best = null;
    let bd = 30 * 30;
    for (const o of this.enemies) {
      if (o.dead || !o.def.boss) continue;
      const d = (o.x - p.x) * (o.x - p.x) + (o.z - p.z) * (o.z - p.z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best ? best.type : null;
  }

  // =========================================================================
  // Progression: EXP, loot, inventory
  // =========================================================================
  /** Gear-tab slots: 48 ((1.99) it was 24), more with Deep Pockets (Rebirth, 0.43), and eight for each Bag Expansion Token spent on it. */
  bagSize(p = this.player) {
    return CONFIG.BAG_SIZE + (p.bagLegacy || 0) + (p.bagPlus || 0); // (level 200) Deep Pockets' slots kept as bagLegacy
  }

  /**
   * (1.8) Dimension Step, the limit break (V): open once the tear has been torn open (l_vesper), anywhere but the trials,
   * the Ring and the Seraph.
   */
  limitOpen(p = this.player) {
    if (this.practice) return !!this.practice.limit && !p.possess; // (1.74.26) the Practice Yard opens it on request
    if (this.trial || this.mode === 'arena' || this.ring || p.possess) return false;
    const st = p.quests && p.quests.l_vesper;
    return !!st && (st.s === 'done' || st.s === 'ready');
  }

  /**
   * (1.11.8) Her light (ready for Act IV, docs/design/chapter-2-act-iv.md): a boss with `lights` (shares of its health,
   * e.g. [0.75, 0.5, 0.25]) shields itself as it passes each one (it can't fall past one at once), and a pool of light
   * opens across the arena from it. A hero standing in the pool for `need` seconds in all breaks the shield, and the
   * boss staggers. Its attacks never stop meanwhile: the light is the objective, and the fight goes on around it.
   */
  checkLights(e) {
    const L = e.def.lights, i = e.lightIdx || 0;
    if (i >= L.length || e.hp > e.maxHp * L[i]) return;
    e.hp = e.maxHp * L[i]; // not past it in one blow
    e.lightIdx = i + 1;
    // a few metres past the nearest hero, away from it: always on their screen, and it draws them out of its reach
    let near = null, nd = 1e9;
    for (const h of this.heroes) { const d = dist(h.player.x, h.player.z, e.x, e.z); if (!h.player.dead && d < nd) { nd = d; near = h.player; } }
    const hx = near ? near.x : e.x + 6, hz = near ? near.z : e.z;
    const a = dAtan2(hz - e.z, hx - e.x) + (this.rng() - 0.5) * 1.2;
    const c = this.clampToArena(hx + dCos(a) * 7, hz + dSin(a) * 7, 3);
    e.lightShield = { x: c.x, z: c.z, r: 2.6, need: 2, got: 0, sent: 0 };
    this.emit('lightOpen', { id: e.id, x: c.x, z: c.z, r: 2.6, need: 2, n: i + 1, of: L.length });
  }
  stepLight(e, dt) {
    const S = e.lightShield;
    if (e.dead) { e.lightShield = null; return; }
    if (this.heroes.some((h) => !h.player.dead && dist(h.player.x, h.player.z, S.x, S.z) <= S.r)) S.got += dt;
    if (S.got - S.sent >= 0.5) { S.sent = S.got; this.emit('lightStep', { id: e.id, x: S.x, z: S.z, k: Math.min(1, S.got / S.need) }); }
    if (S.got < S.need) return;
    e.lightShield = null;
    this.stun(e, 3);
    this.emit('lightBreak', { id: e.id, x: S.x, z: S.z, ex: e.x, ez: e.z });
  }

  /** (1.11.2) Where a hero stood `ago` seconds back (their trail; now, if it doesn't go back that far). */
  pastAt(p, ago) {
    const T = this.time - ago, tr = p.trail || [];
    for (let i = tr.length - 1; i >= 0; i--) if (tr[i].t <= T) return tr[i];
    return tr.length ? tr[0] : { x: p.x, z: p.z };
  }
  /**
   * (1.11.2) Footfalls: every `every` seconds for `dur`, a mark where each hero near stood `lag` seconds ago, landing
   * `fall` later. Standing still or doubling back walks you into your own past; moving on keeps you clear.
   */
  stepFootfalls(e, dt) {
    const F = e.footfalls, A = F.atk;
    if (e.dead || e.stunT > 0) { e.footfalls = null; return; }
    F.t += dt;
    if (F.t >= (A.dur || 6)) { e.footfalls = null; return; }
    if (F.t < F.next) return;
    F.next += A.every || 0.4;
    for (const h of this.heroes) {
      const P = h.player;
      if (P.dead || dist(P.x, P.z, e.x, e.z) > (A.reach || 30)) continue;
      const at = this.pastAt(P, A.lag || 1.6);
      const c = this.clampToArena(at.x, at.z, A.radius || 1.5);
      this.falls.push({ x: c.x, z: c.z, r: A.radius || 1.5, t: 0, dur: A.fall || 0.9, dmg: A.dmg * e.dmgMult, level: e.level, srcId: e.id, tele: null, pool: null, fx: A.fx || null, lock: 0, need: e.animusNeed || 0, blowPct: nightmareBlow(A.fall || 0.9) / 5, footfall: true });
    }
  }

  /** (1.11) The Clockless's tick: every `tick` seconds, and everything it marked lands with it. */
  stepTick(e) {
    if (e.tickAt == null) e.tickAt = this.time + e.def.tick;
    if (this.time < e.tickAt) return;
    e.tickAt += e.def.tick;
    if (e.def.boss) {
      // (1.11) it rewinds after letting everything go: open for a moment (and it starts nothing new)
      e.rewindT = 1.5;
      e.atkCd = Math.max(e.atkCd || 0, 1.5);
    }
    this.emit('tick', { id: e.id, x: e.x, z: e.z, next: e.def.tick, rewind: !!e.def.boss });
  }
  /** (1.11) Marks that land on the next tick (or the one after, if the next is too close to see coming). */
  markMoments(e, atk, p) {
    const tick = e.def.tick || 6;
    if (e.tickAt == null) e.tickAt = this.time + tick;
    let wait = e.tickAt - this.time;
    if (wait < 0.9) wait += tick;
    const R = atk.radius || 2, pts = [];
    if (atk.pattern === 'around') {
      pts.push([p.x, p.z]);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + this.rng(); pts.push([p.x + dCos(a) * 3.8, p.z + dSin(a) * 3.8]); }
    } else if (atk.pattern === 'ring') {
      // a ring of moments round the Clockless itself: in close to its feet, or out past the ring
      const n = atk.n || 12, rr = atk.ring || 8;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([e.x + dCos(a) * rr, e.z + dSin(a) * rr]); }
    } else if (atk.pattern === 'line') {
      const a = dAtan2(p.z - e.z, p.x - e.x);
      for (let i = 0; i < 7; i++) pts.push([e.x + dCos(a) * (2.5 + i * 3), e.z + dSin(a) * (2.5 + i * 3)]);
    } else {
      for (let i = 0; i < 5; i++) pts.push([p.x + (this.rng() - 0.5) * 12, p.z + (this.rng() - 0.5) * 12]);
    }
    for (const [x, z] of pts) {
      const c = this.clampToArena(x, z, R);
      this.falls.push({ x: c.x, z: c.z, r: R, t: 0, dur: wait, dmg: atk.dmg * e.dmgMult, level: e.level, srcId: e.id, tele: null, pool: null, fx: atk.fx || null, lock: 0, need: e.animusNeed || 0, blowPct: nightmareBlow(1.0) / 2 });
    }
    this.emit('marked', { id: e.id, n: pts.length, at: wait });
  }
  /**
   * (1.11) The Stolen Step. The hero is held (no moving, no skills) for `hold` seconds while Maelis steps round them
   * and leaves cuts that land a moment after time restarts. Parry as it restarts and every cut is turned; with a full
   * gauge, V inside her stopped moment breaks it (stolenBreak): her cuts never land, and you Step.
   */
  stolenStep(e, atk, p) {
    if (p.dead || p.limitT > 0) return;
    const hold = atk.hold || 1.3;
    p.heldT = hold;
    p.heldBy = e.id;
    p.moveTarget = null;
    p.dash = null;
    // she steps to the far side of you
    const a = dAtan2(p.z - e.z, p.x - e.x);
    const to = this.clampToArena(p.x + dCos(a) * 4, p.z + dSin(a) * 4, e.radius);
    this.emit('blink', { id: e.id, x: e.x, z: e.z, tx: to.x, tz: to.z, fx: 'gold' });
    e.x = to.x;
    e.z = to.z;
    const n = atk.cuts || 5;
    for (let i = 0; i < n; i++) {
      const ca = (i / n) * TAU, rr = i === 0 ? 0 : 2.2;
      this.falls.push({ x: p.x + dCos(ca) * rr, z: p.z + dSin(ca) * rr, r: atk.radius || 1.6, t: 0, dur: hold + 0.3, dmg: atk.dmg * e.dmgMult, level: e.level, srcId: e.id, tele: null, pool: null, fx: atk.fx || null, lock: 0, need: e.animusNeed || 0, blowPct: nightmareBlow(1.5) / n, parry: true, stolen: true });
    }
    const h = this.heroes.find((x) => x.player === p);
    p.heldParry = false;
    this.emit('stolenStart', { id: e.id, hold, x: p.x, z: p.z, gauge: (p.limit || 0) >= 100, hero: h ? h.pid : 0 });
  }
  /** (1.11) V with a full gauge, inside the Stolen Step: her cuts are gone, time is yours, and you Step. */
  stolenBreak() {
    const p = this.player;
    const gone = this.falls.filter((f) => f.stolen && f.srcId === p.heldBy);
    const teles = new Set(gone.map((f) => f.tele).filter(Boolean));
    if (teles.size) this.telegraphs = this.telegraphs.filter((x) => !teles.has(x));
    this.falls = this.falls.filter((f) => !gone.includes(f));
    p.heldT = 0;
    this.emit('stolenBroken', { x: p.x, z: p.z });
    this.limitBreak();
  }

  /** (1.10.3) A ring of walls round (x, z): solid while they stand; the floor inside erupts `fuse` seconds after. */
  raiseCage(e, atk, x, z) {
    const R = atk.radius, n = Math.max(10, Math.round((TAU * R) / 1.45)), pr = 0.62;
    const c = this.clampToArena(x, z, R);
    const obs = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      obs.push({ kind: 'prop', shape: 'circle', x: c.x + dCos(a) * R, z: c.z + dSin(a) * R, r: pr, cage: true });
    }
    this.obstacles = this.obstacles.concat(obs); // a new array: the map's own list is never changed
    for (const h of this.heroes) if (!h.player.dead) this.pushOut(h.player, h.player.radius);
    for (const o of this.enemies) if (!o.dead) this.pushOut(o, o.radius);
    (this.cages || (this.cages = [])).push({ obs, t: atk.hold || 2.4, x: c.x, z: c.z, r: R, fx: atk.fx || null });
    // the eruption: a fall over the whole floor inside, its own telegraph filling as it comes
    this.falls.push({ x: c.x, z: c.z, r: R - pr, t: 0, dur: atk.fuse || 1.2, dmg: atk.dmg * e.dmgMult, level: e.level, srcId: e.id, tele: null, pool: atk.pool || null, fx: atk.fx || null, lock: 0, need: e.animusNeed || 0, blowPct: nightmareBlow(atk.windup + (atk.fuse || 1.2)), cage: true });
    this.emit('cageRise', { id: e.id, x: c.x, z: c.z, r: R, n, fx: atk.fx || null, hold: atk.hold || 2.4, fuse: atk.fuse || 1.2 });
  }
  stepCages(dt) {
    if (!this.cages || !this.cages.length) return;
    for (const cg of this.cages) {
      cg.t -= dt;
      if (cg.t > 0) continue;
      cg.done = true;
      const gone = new Set(cg.obs);
      this.obstacles = this.obstacles.filter((o) => !gone.has(o));
      this.emit('cageFall', { x: cg.x, z: cg.z, r: cg.r, fx: cg.fx });
    }
    this.cages = this.cages.filter((cg) => !cg.done);
  }
  /** (1.10.3) A spiral volley: every `every` seconds, `arms` shots out of the enemy, the arms turning by `turn`. */
  stepSpiral(e, dt) {
    const S = e.spiral, A = S.atk;
    S.t += dt;
    S.next -= dt;
    while (S.next <= 0 && S.t <= A.dur) {
      S.next += A.every;
      for (let i = 0; i < A.arms; i++) {
        const pa = S.ang + (i / A.arms) * TAU;
        this.projectiles.push({
          id: this.nextId++, owner: 'enemy', srcId: e.id, x: e.x + dCos(pa) * (e.radius + 0.3), z: e.z + dSin(pa) * (e.radius + 0.3), px: e.x, pz: e.z,
          vx: dCos(pa) * A.speed, vz: dSin(pa) * A.speed, radius: 0.35, dmg: A.dmg * e.dmgMult, level: e.level, parryable: A.parryable,
          blowPct: nightmareBlow(A.windup) / Math.max(1, A.arms * 4), reflected: false, life: A.life || 3.5, dead: false, seek: 0, pool: null, fx: A.fx || null, speed: A.speed, grievous: A.grievous || 0,
        });
      }
      S.ang += A.turn;
    }
    if (S.t > A.dur || e.dead) e.spiral = null;
  }

  /**
   * (1.10) Held by a thread: it drains you every half second, slows you and reels you in, until you run it to breaking
   * (past its snap length), it runs out, its maker falls, or you cut it with Dimension Step.
   */
  stepTether(dt) {
    const p = this.player, T = p.tether;
    const src = this.enemyById(T.src);
    T.t -= dt;
    if (!src || src.dead || p.dead || T.t <= 0 || this.mode !== 'explore') {
      p.tether = null;
      this.emit('tetherEnd', { why: 'gone' });
      return;
    }
    const d = dist(p.x, p.z, src.x, src.z);
    if (d > T.snap) {
      p.tether = null;
      this.emit('tetherEnd', { why: 'snap', x: p.x, z: p.z, ex: src.x, ez: src.z });
      return;
    }
    // reeled in, a little at a time
    if (d > src.radius + 2) {
      const k = Math.min(T.reel * dt, d - src.radius - 2) / d;
      const c = this.clampToArena(p.x + (src.x - p.x) * k, p.z + (src.z - p.z) * k, p.radius);
      p.x = c.x;
      p.z = c.z;
    }
    T.tick += dt;
    if (T.tick >= 0.5) {
      T.tick -= 0.5;
      this.hitPlayer(T.dmg * 0.25, { parryable: false, src, blowPct: 0.02, noParry: true });
    }
  }
  /** (1.10) Is the hero held by a thread (slowed while it lasts)? */
  tethered(p = this.player) {
    return !!p.tether;
  }

  /** (1.8) V with a full gauge: time stops, strings to every foe near you (the closest first), and you step. */
  limitBreak() {
    if (this.surgeOn()) return this.eventSurge(); // (1.9.47) in an event, V is its own power
    const p = this.player, L = CONFIG.LIMIT;
    const H = this.happening;
    if (H && (H.state === 'fight' || H.state === 'hold') && this.mode === 'explore' && !p.dead && (p.limit || 0) < 100) {
      // (1.11.5) an event is on, but too far away for its surge (and the gauge isn't full): say so, rather than nothing
      return this.emit('surgeFar', { d: Math.round(dist(p.x, p.z, H.x, H.z)), reach: Math.round((H.r || 8) + 30), kind: H.kind });
    }
    if (this.limitOpen() && !p.dead && !(p.limitT > 0) && (p.limit || 0) < 100) return this.emit('limitNotReady', { pct: Math.floor(p.limit || 0) }); // (1.11.5) say so
    if (!this.limitOpen() || (p.limit || 0) < 100 || p.dead || p.limitT > 0) return;
    // (1.10) a longer Step reaches further, and more foes
    const all = stepHas(p.stepLv, 'all'), far = stepHas(p.stepLv, 'reach');
    const R = all ? 30 : far ? 18 : L.radius;
    // (1.13.8) a chain: the nearest foe in reach of you, then the nearest not yet marked in reach of *that* one, and on,
    // until nothing is left in reach of the last (so a packed map can be cleared end to end); time is stopped, so
    // where they stand now is where they will be
    const can = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !(e.offerT > 0));
    // (1.13.8) everything joined to you: every foe in reach of you, then every foe in reach of any of those, and so on
    // until no new one is found (so nothing near is missed). Only then the steps: from you to the nearest marked foe,
    // then always to the nearest one not yet stepped to.
    const found = [], seen = new Set();
    const near = (x, z, e) => dist(e.x, e.z, x, z) <= R + e.radius;
    for (const e of can) if (near(p.x, p.z, e)) { found.push(e); seen.add(e); }
    for (let i = 0; i < found.length && found.length < L.chainMax; i++) {
      const f = found[i];
      for (const e of can) if (!seen.has(e) && near(f.x, f.z, e)) { found.push(e); seen.add(e); if (found.length >= L.chainMax) break; }
    }
    const marks = [];
    let fx = p.x, fz = p.z;
    const left = new Set(found);
    while (left.size) {
      let best = null, bd = Infinity;
      for (const e of left) { const d = dist(e.x, e.z, fx, fz); if (d < bd || (d === bd && e.id < best.id)) { best = e; bd = d; } }
      marks.push(best);
      left.delete(best);
      fx = best.x; fz = best.z;
    }
    if (!marks.length) {
      this.emit('limitEmpty', { x: p.x, z: p.z });
      return;
    }
    p.limit = 0;
    // (1.13.8) as long as the steps take, then a short flourish (it waited out a fixed 2.4 s, running on the spot)
    const hops = Math.max(L.minHops, marks.length);
    p.limitEvery = Math.min(L.hop, (L.dur - L.finale) / hops);
    p.limitHops = hops;
    p.limitPosed = false;
    const dur = hops * p.limitEvery + L.finale;
    p.limitT = dur;
    if (p.tether) { p.tether = null; this.emit('tetherEnd', { why: 'cut', x: p.x, z: p.z }); } // (1.10) the Step cuts any thread on you
    p.limitFrom = { x: p.x, z: p.z };
    p.limitMarks = marks.map((e) => e.id);
    p.limitHop = 0;
    p.limitClock = 0;
    p.dash = null;
    p.targetId = null;
    this.stopT = Math.max(this.stopT || 0, dur + 0.05);
    this.emit('limitStart', { x: p.x, z: p.z, marks: marks.map((e) => ({ id: e.id, x: e.x, z: e.z })), dur });
  }

  /** (1.9.47) Is an event on, with this hero in it? Then V is the event's surge (for everyone, gauge or none). */
  surgeOn(p = this.player) {
    const ev = this.happening;
    if (!ev || this.mode !== 'explore' || p.dead || p.possess) return false;
    const live = ev.state === 'fight' || ev.state === 'hold';
    return live && dist(p.x, p.z, ev.x, ev.z) <= (ev.r || 8) + 30;
  }
  /**
   * (1.9.47) The surge: a quick Dimension Step without stopping time. Every second, up to six foes within 9 m are cut
   * down (a boss among them takes a few seconds of your damage). Spam it through the waves.
   */
  eventSurge() {
    const p = this.player, Q = EVENTS.quick;
    if ((p.afterAt || -1e9) > this.time + 1e-6) return; // (1.11.1) a press exactly a cooldown later counts (it was refused by a hair of rounding: every other tap did nothing)
    if ((p.surgeFill ?? 1) < 1) return this.emit('surgeEmpty', { x: p.x, z: p.z, fill: Math.round((p.surgeFill || 0) * 100) }); // (1.21.3) filled by your damage, not by time
    const marks = this.enemies
      .filter((e) => !e.dead && e.state !== 'spawn' && !(e.offerT > 0) && dist(e.x, e.z, p.x, p.z) <= Q.surgeR + e.radius)
      .sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z) || a.id - b.id)
      .slice(0, Q.surgeMax);
    if (!marks.length) return this.emit('limitEmpty', { x: p.x, z: p.z, surge: true, reach: Q.surgeR });
    p.afterAt = this.time + Q.surgeCd;
    p.surgeFill = 0; // (1.21.3) spent: one foe's worth of your damage fills it again
    // (1.10.5) what the surge cuts down leaves nothing to burst (a Volatile week): six bursts at once at your feet
    // killed a hero who did as the event said and held V
    const H = this.happening;
    if (H) for (const e of marks) if (!e.def.boss) (H.calm || (H.calm = {}))[e.id] = 1;
    this.emit('limitStart', { x: p.x, z: p.z, marks: marks.map((e) => ({ id: e.id, x: e.x, z: e.z })), dur: 0.2, quick: true });
    const bossRate = Math.max(p.bossDps || 0, p.dps || 0, this.nmDpsGuess(p));
    const hits = [];
    for (const e of marks) {
      hits.push({ id: e.id, x: e.x, z: e.z });
      if (e.def.boss) this.hitEnemy(e, bossRate * Q.surgeBoss, { source: 'limit', limit: true, canCrit: false, raw: true });
      else this.hitEnemy(e, Math.max(1, e.hp + (e.shield || 0)), { source: 'limit', limit: true, canCrit: false, raw: true, execute: true });
    }
    this.emit('limitEnd', { x: p.x, z: p.z, hits, quick: true });
  }

  /** (1.8) Mid-Step: from one marked foe to the next, a cut at each; when the time is up, every cut lands. */
  stepLimit(dt) {
    const p = this.player, L = CONFIG.LIMIT;
    p.limitT -= dt;
    p.limitClock += dt;
    const ids = p.limitMarks || [];
    const hops = p.limitHops || Math.max(L.minHops, ids.length); // (1.13.8) along the chain once; at least four steps (a lone boss: four times round it)
    const hopEvery = p.limitEvery || Math.min(L.hop, (L.dur - L.finale) / hops);
    while (p.limitClock >= hopEvery && p.limitHop < hops) {
      p.limitClock -= hopEvery;
      const e = this.enemyById(ids[p.limitHop % ids.length]);
      p.limitHop++;
      if (!e || e.dead) continue;
      // beside it, on the far side from where you were
      const a = dAtan2(e.z - p.z, e.x - p.x);
      const fx = p.x, fz = p.z;
      const r = e.radius + 1.1;
      p.x = e.x + dCos(a) * r;
      p.z = e.z + dSin(a) * r;
      const lim = this.radius - p.radius;
      const k = dHypot(p.x, p.z) > lim ? lim / dHypot(p.x, p.z) : 1;
      p.x *= k;
      p.z *= k;
      p.facing = a + Math.PI;
      this.emit('limitStep', { x: fx, z: fz, tx: p.x, tz: p.z, id: e.id, ex: e.x, ez: e.z, n: p.limitHop });
    }
    if (p.limitHop >= hops && !p.limitPosed) {
      // (1.13.8) the last step taken: back where you began, a flourish, and then every cut lands
      p.limitPosed = true;
      const from = p.limitFrom || { x: p.x, z: p.z };
      const fx = p.x, fz = p.z;
      p.x = from.x;
      p.z = from.z;
      p.moving = false;
      this.emit('limitPose', { x: p.x, z: p.z, fx, fz, dur: Math.max(0.05, p.limitT), marks: ids.map((id) => this.enemyById(id)).filter((e) => e && !e.dead).map((e) => ({ x: e.x, z: e.z })) });
    }
    if (p.limitT > 0) return;
    // time starts again: every cut, on every string, at once
    p.limitT = 0;
    this.stopT = 0;
    if (stepHas(p.stepLv, 'after')) p.afterT = 4; // (1.11) Afterstep
    if (stepHas(p.stepLv, 'breath')) p.limit = Math.max(p.limit || 0, 25); // (Act IV) Held Breath
    if (stepHas(p.stepLv, 'shared')) {
      // (Act IV) Shared: a quarter of a gauge to every ally near
      for (const h of this.mates()) if (h.player !== p && !h.player.dead && dist(h.player.x, h.player.z, p.x, p.z) <= 20) h.player.limit = Math.min(100, (h.player.limit || 0) + 25);
    }
    const hits = [];
    // each cut: a share of your hardest-hitting skill (so skill ranks, Beyond's too, make it hit harder)
    let best = p.stats.ad;
    for (const s of ['q', 'w', 'e', 'r']) if (this.kit[s] && this.abilityUnlocked(s)) best = Math.max(best, this.abilityDamage(s) || 0);
    // (1.9.41) and an ultimate's weight: a set number of seconds of your own measured damage, many on a boss
    // (in a Nightmare fight, a large share of all you do), all of it raw (your measure already has every bonus in it)
    const P = this.player;
    const bossRate = Math.max(P.bossDps || 0, P.dps || 0, this.nmDpsGuess(P));
    const mobRate = Math.max(P.dps || 0, (P.bossDps || 0) * NIGHTMARE_FIGHT.fromBoss, this.nmDpsGuess(P));
    for (const id of ids) {
      const e = this.enemyById(id);
      if (!e || e.dead) continue;
      hits.push({ id: e.id, x: e.x, z: e.z });
      if (!e.def.boss) {
        // (1.9.47) anything that is not a boss is cut down, on every tier, Nightmare too
        this.hitEnemy(e, Math.max(1, e.hp + (e.shield || 0)), { source: 'limit', limit: true, canCrit: false, raw: true, execute: true });
      } else {
        const pat = this.mods.patterns || {};
        // (1.10) longer with each level the Loom gives it; (1.11) Kindle's 4-pattern and Twice; (1.71.1) all of it together never
        // more than STEP.cap (30) seconds of your boss damage
        const twice = stepHas(P.stepLv, 'twice'), want = stepSecs(P.stepLv) * (pat.kindle === 4 ? 1.25 : 1) * (twice ? 1.4 : 1);
        const cut = (bossRate * Math.min(STEP.cap, want)) / (L.cuts * (twice ? 1.4 : 1));
        for (let i = 0; i < L.cuts && !e.dead; i++) this.hitEnemy(e, cut, { source: 'limit', limit: true, canCrit: false, raw: true });
        if (twice) for (let i = 0; i < L.cuts && !e.dead; i++) this.hitEnemy(e, cut * 0.4, { source: 'limit', limit: true, canCrit: false, raw: true }); // (1.11) Twice
        if (!e.dead && stepHas(P.stepLv, 'held')) this.stun(e, 1.5); // (1.10) The Held Moment
      }
      if (e.dmgFrom && e.dmgFrom[this.cur.pid] != null) e.dmgFrom[this.cur.pid] += L.dur; // (its damage a minute: the stopped moment doesn't count)
      if (e.nmCalib) e.nmCalib.last = -1; // (nor in its measure of your pace)
    }
    const from = p.limitFrom || { x: p.x, z: p.z };
    p.x = from.x;
    p.z = from.z;
    p.limitMarks = null;
    p.limitHops = p.limitEvery = 0;
    this.emit('limitEnd', { x: p.x, z: p.z, hits });
  }

  /** (1.8) Is the hero open to Beyond (levels past 100): level 100 and Chapter 2's Act I done. */
  beyondOpen(p = this.player) {
    return p.level >= CONFIG.ENDGAME_LEVEL && !!p.quests && !!p.quests.l_letter && p.quests.l_letter.s === 'done';
  }

  /** (1.8) ...and does EXP earned here go to it: in Lacuna, until 200. */
  beyondHere() {
    const M = this.map && MAPS[this.map.id];
    return this.mode === 'explore' && !this.trial && !!M && !!M.lacuna && this.beyondOpen() && (this.player.beyond || 0) < CONFIG.BEYOND.max;
  }

  /** (1.8) The level shown: 100 + Beyond. */
  shownLevel(p = this.player) {
    return shownLevel(p);
  }

  /** (1.24) The subclass the hero in hand has advanced in, if it wears it now (never in the Weekly Echo). */
  jobOn() {
    return this.trial ? null : jobOf(this.player);
  }

  /**
   * (1.24) Job Advancement: the hero advances in a subclass. (level 200) The Fourth Job, at level 100: no Wishborne cap to lift.
   */
  advanceJob(spec) {
    const p = this.player;
    if (!JOBS[spec] || (p.job && p.job[spec])) return;
    p.job = Object.assign({}, p.job, { [spec]: 1 });
    this.recalcStats();
    p.hp = p.stats.maxHp;
    this.shopEarn(TOKENS.job, 'job'); // (1.51) a reward to hold in the hand, with what it changes
    this.emit('jobAdvanced', { spec, name: JOBS[spec].name, x: p.x, z: p.z, color: JOBS[spec].color });
  }

  /**
   * (1.24) What an advanced subclass does when one of its hits lands (`dmg`: what it dealt). Follow-up hits are
   * flagged `job` (so they set nothing off again) and `raw` (already final: not scaled a second time).
   */
  jobOnHit(e, dmg, opts) {
    const J = this.mods.job, p = this.player, src = opts.source;
    const pid = this.cur.pid;
    this.job3OnHit(e, dmg, opts); // (1.74.38) version 3: the chains, and the perks that ride on blows (sim/jobs3.js)
    this.afterOnHit(e, J); // (2.5.0) the Afterstrike: on any blow, once in a while (sim/jobs.js AFTERSTRIKE); Pillars of Dawn, Twin Fang and Starfall live there now
    if (J === 'assassin' && src === 'r' && p.requiem && p.requiem.id === e.id) {
      p.requiem.dealt = (p.requiem.dealt || 0) + dmg; // (Last Verse: what Requiem deals, for the Death Mark)
    }
  }

  /** (2.5.0) The Afterstrike: the advanced subclass's signature, set off by any of its blows that lands, once every AFTERSTRIKE.cd seconds. */
  afterOnHit(e, J) {
    const E = AFTERSTRIKE[J], p = this.player;
    if (!E || !e || e.dead || (p.afterAt || 0) > this.time) return;
    p.afterAt = this.time + E.cd;
    const pid = this.cur.pid;
    this.delayed.push({ t: E.delay, kind: 'jobAfter', pid, id: e.id, x: e.x, z: e.z, spec: J, a: dAtan2(e.z - p.z, e.x - p.x) });
    if (E.fx === 'pillar') this.emit('jobFx', { kind: 'pillarCall', x: e.x, z: e.z, hero: pid });
  }

  /** (2.5.0) The Afterstrike lands: the enemy it was called on (or where it stood) and everything within AFTERSTRIKE.r of it. */
  afterLand(d) {
    const E = AFTERSTRIKE[d.spec], p = this.player;
    if (!E || !p || p.dead) return;
    const t = this.enemyById(d.id), x = t && !t.dead ? t.x : d.x, z = t && !t.dead ? t.z : d.z;
    const dmg = (p.stats.ad || 0) * E.k, pts = []; // hitEnemy adds the advancement's step up (jobDmg)
    for (const o of this.enemies) {
      if (o.dead || o.state === 'spawn' || o.ally || dist(o.x, o.z, x, z) > E.r + (o.radius || 0)) continue;
      this.hitEnemy(o, dmg, { source: 'afterstrike', job: true });
      if (pts.length < 12) pts.push([Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10]);
    }
    this.emit('jobFx', { kind: 'afterstrike', fx: E.fx, color: E.color, r: E.r, x, z, dir: d.a, pts, hero: d.pid });
  }

  /** (skills rework) A wave of a 5th Job skill: every enemy on the map, wherever it stands (sim/fifth.js). */
  fifthWave(d) {
    const p = this.player;
    if (!p || p.dead) return;
    const pts = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally) continue;
      this.hitEnemy(e, d.dmg, { source: 'fifth' });
      if (e.dead) continue;
      if (d.status === 'mark') { e.vulnT = Math.max(e.vulnT || 0, 5); e.vuln = Math.max(e.vuln || 0, 0.1); }
      else if (d.status === 'burn') this.addBurn(e, 3);
      else if (d.status === 'frost' && this.addFrost) this.addFrost(e, 2);
      else if (d.status === 'stun' && d.n === d.of - 1) this.stun(e, e.def.boss ? 0.4 : 1.5);
      if (pts.length < 48) pts.push([Math.round(e.x * 10) / 10, Math.round(e.z * 10) / 10]);
    }
    this.emit('fifthWave', { x: p.x, z: p.z, spec: d.spec, color: d.color, n: d.n, of: d.of, pts, hero: d.pid });
  }

  /** (1.24) The advanced subclasses' delayed blows (forms.js runDelayed2 hands them here). */
  runJobDelayed(d) {
    if (d.kind === 'job3') return this.job3Delayed(d); // (1.74.38)
    if (d.kind === 'jobEnl') return this.enlDelayed(d); // (1.75)
    if (d.kind === 'jobAw') return this.awakenDelayed(d); // (1.76)
    if (d.kind === 'jobAfter') { const h = d.pid != null ? this.heroByPid(d.pid) : null; if (h && h !== this.cur) this.as(h, () => this.afterLand(d)); else this.afterLand(d); return true; } // (2.5.0)
    if (d.kind === 'jobFifth') { const h = d.pid != null ? this.heroByPid(d.pid) : null; if (h && h !== this.cur) this.as(h, () => this.fifthWave(d)); else this.fifthWave(d); return true; } // (skills rework)
    const h = d.pid != null ? this.heroByPid(d.pid) : null;
    const go = () => {
      const p = this.player;
      if (d.kind === 'jobPillar' || d.kind === 'jobFang' || d.kind === 'jobVerse') {
        const e = this.enemyById(d.id);
        if (!e || e.dead) return;
        if (d.kind === 'jobFang') this.emit('jobFx', { kind: 'twinFang', x: e.x, z: e.z, dir: d.a, hero: d.pid });
        else if (d.kind === 'jobVerse') this.emit('jobFx', { kind: 'deathBurst', x: e.x, z: e.z, hero: d.pid });
        else this.emit('jobFx', { kind: 'pillar', x: e.x, z: e.z, hero: d.pid });
        this.hitEnemy(e, d.dmg, { source: d.kind === 'jobFang' ? 'q' : 'r', job: true, raw: true, canCrit: false });
      } else if (d.kind === 'jobWave') {
        // Sunder Wave: Cleave's cone again, in gold
        if (p.dead) return;
        const def = this.kit[d.slot];
        this.cleaveHit(d.dir, d.range, d.angle, d.dmg, d.slot, Object.assign({}, def, { jobHit: true }), { job: true });
        this.emit('jobFx', { kind: 'sunderWave', x: p.x, z: p.z, dir: d.dir, range: d.range, angle: d.angle, hero: d.pid });
      } else if (d.kind === 'jobBurst') {
        // Dawnbreak: the ring left by Whirlwind bursts
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || dist(e.x, e.z, d.x, d.z) > d.r + e.radius) continue;
          this.hitEnemy(e, d.dmg, { source: d.slot, job: true });
        }
        this.emit('jobFx', { kind: 'dawnBurst', x: d.x, z: d.z, r: d.r, hero: d.pid });
      }
    };
    if (h && h !== this.cur) this.as(h, go);
    else go();
    return true;
  }

  /**
   * (15 Dec) The level-up burst (CONFIG.LEVEL_BURST), as MapleStory's: ordinary enemies near the hero fall, an elite is
   * hurt, a boss is untouched. Only in the field (not the arena, a trial or a story scene). Its kills may level the hero
   * again: that level comes with its heal, but not a second burst inside this one.
   */
  levelBurst() {
    const p = this.player, B = CONFIG.LEVEL_BURST;
    if (this.mode !== 'explore' || this.trial || p.dead || this.inTown(p) || this.bursting) return;
    this.bursting = true;
    let killed = 0;
    try {
      for (const e of this.enemies.slice()) {
        if (e.dead || e.state === 'spawn' || e.def.boss || e.def.dummy || e.offerT > 0 || e.lightShield || e.wyrmId || e.lairHold) continue;
        if (!inLevelBurst(e.x - p.x, e.z - p.z, e.radius || 0)) continue;
        if (e.elite || e.rare) this.hitEnemy(e, e.maxHp * B.elite, { source: 'levelup', raw: true, canCrit: false });
        else { this.hitEnemy(e, e.hp + e.maxHp, { source: 'levelup', raw: true, canCrit: false }); if (e.dead) killed++; }
      }
    } finally { this.bursting = false; }
    this.emit('levelBurst', { x: p.x, z: p.z, killed, hero: this.cur ? this.cur.pid : 0 });
  }

  /** EXP for the next Wishborne level, with Old Wishes (Rebirth, 0.43). */

  /** (2.6.1) EXP to the next level for the hero now (Expedition vouchers are a share of it). */
  expNeed() {
    return this.player.level >= CONFIG.MAX_LEVEL ? 0 : expToNext(this.player.level);
  }

  gainExp(amount) {
    const p = this.player;
    if (this.trial) return; // the Weekly Echo fixes your level
    amount *= expMult(p.rebirth, p.acctRebirths); // Quick Study, and every rebirth on the account (0.43)
    amount *= 1 + this.masteryExp(); // (0.70.4) and each class mastered on the account
    // (level 200) Past 100 the levels simply go on, to 200: no Wishborne, no Beyond levels (see docs/design/level200-build.md).
    // Hyper Stat points come with each (sim/hyper.js), counted from the level.
    amount *= 1 + ((this.mods && this.mods.hyperExp) || 0); // Bonus EXP, a Hyper Stat
    if (p.runeLeft > 0) amount *= 1 + EVENTS.rune.exp; // (gear rework, stage 5) a rune's EXP buff
    if (!(p.acctRebirths > 0) && !(p.rebirth && p.rebirth.n > 0)) amount *= CONFIG.FIRST_LIFE_EXP; // (1.32) a first life climbs at its own pace
    p.exp += Math.round(amount);
    const levelWas = p.level;
    // (2.6.0) Burning: each level earned below CONFIG.BURNING.until brings `extra` more with it, at no EXP
    const BURN = CONFIG.BURNING;
    let burn = 0;
    while (p.level < CONFIG.MAX_LEVEL && ((burn > 0 && p.level < BURN.until) || p.exp >= expToNext(p.level))) {
      let burnt = false;
      if (burn > 0 && p.level < BURN.until) { burn--; burnt = true; }
      else { p.exp -= expToNext(p.level); burn = p.burning && p.level + 1 < BURN.until ? BURN.extra : 0; }
      p.level++;
      // (skills rework) a skill point a level up to 29, enough for the Class tab; past it each level's point is the
      // subclass's (talents.js subclassPointsAt), as a MapleStory job's points are its own tab's
      if (p.level <= 1 + classPointsAt(CONFIG.MAX_LEVEL)) { p.skillPoints++; this.emit('skillPoint', { n: 1, have: p.skillPoints }); }
      if (p.level % CACHE_EARLY.every === 0 && p.level <= CACHE_EARLY.upTo) {
        p.cacheTokens = (p.cacheTokens || 0) + 1; // (1.28) an Iron Cache on the house, every five levels to 40
        this.emit('cacheToken', { have: p.cacheTokens });
      }
      this.recalcStats();
      this.healPlayer(p.stats.maxHp, false); // (15 Dec) a level-up heals you to full (it was 15%)
      p.mp = p.stats.maxMp || p.mp; // ...and fills your mana, as MapleStory's does
      const unlocked = Object.keys(this.kit).filter((k) => this.kit[k].unlock === p.level && this.abilityUnlocked(k)); // (1.91) not the First Job's four until it is taken
      this.emit('levelUp', { level: p.level, unlocked, x: p.x, z: p.z, burnt });
      if (p.level === JOB_LEVEL && p.spec && JOBS[p.spec] && !(p.job && p.job[p.spec])) this.advanceJob(p.spec); // (2.5.0) Job Advancement comes with the 5th Job
      if (MILESTONE_AT[p.level]) this.milestoneGive(p.level); // (1.93) every tenth level: its gift
      if (ENLIGHTEN.some((E) => E.level === p.level)) this.checkEnlighten(); // (1.75)
      if (p.level % 10 === 0) this.shopEarn(TOKENS.level10, 'level'); // (1.46)
      if (p.level >= CONFIG.ENDGAME_LEVEL) this.cinderTiers();
      if (p.level > CONFIG.ENDGAME_LEVEL) {
        // (level 200) a Beyond point every five levels past 100, as every five Beyond levels gave one (the Beyond ranks)
        p.beyondShards = (p.beyondShards || 0) + 1;
        if (p.beyondShards >= CONFIG.SKILL_SHARDS) { p.beyondShards -= CONFIG.SKILL_SHARDS; p.beyondPts = (p.beyondPts || 0) + 1; }
      }
      if (p.level > HYPER_FROM) this.emit('hyperPoints', { level: p.level, free: hyperFree(p.level, p.hyper), x: p.x, z: p.z }); // (level 200)
      if (p.ap) { p.ap.free += AP_PER_LEVEL; if (p.apAuto) this.apAutoPlace(p); else this.emit('apPoints', { free: p.ap.free, x: p.x, z: p.z }); } // (level 200) 5 AP a level
    }
    if (p.level > levelWas) this.levelBurst(); // (15 Dec) once, however many levels at once
    if (p.level >= CONFIG.MAX_LEVEL) p.exp = 0;
    if ((levelWas < CONFIG.SPEC_LEVEL && p.level >= CONFIG.SPEC_LEVEL) || (levelWas < JOB1.level && p.level >= JOB1.level)) this.townPeople(); // (1.31.5) your instructor, by the well; (1.91) from the First Job's level
  }

  /**
   * (1.31.5) Haven's people, when who should stand there changes while you are in it. Your class's instructor comes
   * at level 20, and most heroes reach 20 handing a quest in to Wren, in Haven. The town was only filled as it
   * loaded, so "someone by the well" was no one until you had left and come back. Adds who is missing (never takes
   * anyone away: leaving does that). On the server's shared Haven everyone already stands (each game shows its own).
   */
  townPeople() {
    const map = this.map;
    if (!map || map.id !== 'town' || this.mode !== 'explore' || this.travelHook) return;
    const have = new Set(map.obstacles.filter((o) => o.kind === 'npc').map((o) => o.id));
    const come = buildMap('town').obstacles.filter((o) => o.kind === 'npc' && !have.has(o.id) && this.npcHere(o.id));
    if (!come.length) return;
    const same = this.obstacles === map.obstacles;
    map.obstacles = map.obstacles.concat(come);
    this.obstacles = same ? map.obstacles : this.obstacles.concat(come);
    this.nav = null; // the paths, with them in
    this.emit('townPeople', { ids: come.map((o) => o.id) });
  }

  /** (0.94) Treasure Sense: a Rogue on this map (you, or anyone in your party here) makes gear drop more often. */
  treasureSense() {
    const rogue = this.mates().some((h) => (h === this.cur ? this.cls : h.cls) === 'rogue'); // (1.87) your party's Rogue, not a stranger's
    return rogue ? 1 + CLASSES.rogue.passive.loot : 1;
  }

  dropLoot(e, fall = 1) {
    if (this.mode === 'explore' && !this.trial) return this.dropSourced(e, fall); // (gear rework, stage 4) gear from bosses; fields give Ore
    const def = e.def;
    const p = this.player;
    const hoard = this.mode === 'explore' && def.boss && !e.riftGuardian ? BOSS_LOOT[e.type] : null; // world bosses drop a pile
    // World tiers drop more, and nothing below their rarity floor; elites always drop a good extra piece.
    const T = this.mode === 'explore' && this.map.id !== 'rift' ? TIERS[this.worldTier()] : TIERS[1];
    const riftFloor = this.mode === 'explore' && this.map.id === 'rift' && this.rift ? Math.min(3, Math.floor(this.rift.tier / 5)) : 0;
    const floor = Math.max(T.minRarity, riftFloor);
    // A streak (tier II and up) means more; a boss you have outgrown, less (bossFalloff).
    const run = T.n >= 2 ? 1 + (p.streak || 0) * CONFIG.STREAK_LOOT : 1;
    const streak = run * (e.lootMult || 1); // (0.65) the Deep and Caelum pay their own share
    const pile = hoard ? Math.max(1, Math.round(hoard.items * fall * run * Math.min(1.5, e.lootMult || 1) * (e.bars ? CAELUM.bossLoot.items : 1) * (e.roadBoss ? CONFIG.ROAD_BOSS_LOOT.items : 1))) : 0; // (1.27) a road boss's longer fight: half as many again // (0.71.1) twice the pile from a Granted
    let count = this.trial ? 0 : (hoard ? pile : def.boss ? 2 : this.rng() < Math.min(1, def.drop * T.loot * streak * this.treasureSense()) ? 1 : 0) + (e.elite ? 1 : 0); // the Weekly Echo drops no gear
    if (!this.trial && this.mode === 'explore') {
      // Exploration surprises (0.29): more and better from Rares, the Wishthief and Remnants, and set pieces.
      const extra = [];
      if (def.thief) {
        count = 0;
        for (let i = 0; i < THIEF.items; i++) extra.push(rollItem(this.rng, Math.max(1, Math.round(e.level)), { minRarity: Math.max(floor, i === 0 ? 4 : 2), cls: this.cls }));
      }
      if (e.rare) {
        extra.push(rollItem(this.rng, Math.max(1, Math.round(e.level)), { minRarity: Math.max(floor, this.rng() < RARE.better ? 4 : 3), cls: this.cls }));
        if (this.rng() < RARE.set) extra.push(rollSetPiece(this.rng, Math.max(1, Math.round(e.level)), this.cls, p.spec));
      }
      if (e.bars && hoard) for (let k = 0; k < CAELUM.bossLoot.immortal; k++) extra.push(rollItem(this.rng, Math.max(1, Math.round(e.level)), { weights: RARITY_ONLY(IMMORTAL), cls: this.cls })); // (0.71.1) a sure Immortal (food for an Eternal)
      if (e.remnant) {
        extra.push(rollSetPiece(this.rng, Math.max(1, Math.round(e.level)), this.cls, p.spec));
        if (hoard) count++;
        // Its own Immortal, now and then (0.31).
        if (REMNANT_UNIQUE[e.type] && this.rng() < REMNANT.unique) extra.push(rollUnique(this.rng, Math.max(1, Math.round(e.level)), REMNANT_UNIQUE[e.type], this.cls));
      }
      extra.forEach((item, i) => {
        if (!item) return;
        const a = (i / Math.max(1, extra.length)) * TAU + 0.6;
        const c = this.clampToArena(e.x + dCos(a) * 2.2, e.z + dSin(a) * 2.2, 1);
        const drop = { id: this.nextId++, x: c.x, z: c.z, item, age: 0, magnet: false, owner: this.cur.pid };
        this.loot.push(drop);
        this.emit('lootDrop', { id: drop.id, x: c.x, z: c.z, rarity: item.rarity, set: item.set || null });
      });
    }
    const ilvl = Math.max(1, Math.round(e.level || this.wave.n));
    for (let i = 0; i < count; i++) {
      let opts = { minRarity: Math.max(floor, def.boss ? 2 : 0, e.elite && i === count - 1 ? 3 : 0), cls: this.cls };
      if (e.elite && !e.rare && !def.boss && i === count - 1 && this.mode === 'explore') opts = { weights: ELITE_SPOILS.weights.map((w, r) => (r < floor ? 0 : w)), cls: this.cls }; // its sure piece leans Mythic (0.49)
      if (hoard) {
        // The first item is the prize: guaranteed top rarity on your first kill, good odds after.
        if (i === 0) opts = e.firstKill ? { minRarity: hoard.first, weights: RARITY_ONLY(hoard.first), cls: this.cls } : { weights: e.bars ? CAELUM.bossLoot.top : hoardTop(hoard.top, this.depthNow() || T.n, this.worldTier() === NIGHTMARE_TIER), cls: this.cls }; // (0.66) better each world; (0.71.1) a Granted's best
        else opts = { minRarity: hoard.min + (i <= hoard.better + (e.roadBoss ? CONFIG.ROAD_BOSS_LOOT.better : 0) ? 1 : 0), cls: this.cls }; // (1.27) and one more of them a step better
      }
      let item = rollItem(this.rng, ilvl, opts);
      const luck = 0.04 * perkRank(p.rebirth, 'luck');
      if (luck > 0 && item.rarity < 5 && !item.set && this.rng() < luck) {
        // Lucky Star (Rebirth, 0.43): one rarity higher, up to Ancient
        item = rollItem(this.rng, ilvl, { weights: RARITY_ONLY(item.rarity + 1), slot: item.slot, cls: this.cls });
      }
      const a = this.rng() * TAU;
      const c = this.clampToArena(e.x + dCos(a) * (0.8 + i), e.z + dSin(a) * (0.8 + i), 1);
      const drop = { id: this.nextId++, x: c.x, z: c.z, item, age: 0, magnet: false, owner: this.cur.pid }; // in a party, only its owner sees and takes it
      this.loot.push(drop);
      this.emit('lootDrop', { id: drop.id, x: c.x, z: c.z, rarity: item.rarity });
    }
    this.wishstruck(e, fall);
  }

  /**
   * (gear rework, stage 4: sim/gearsources.js) What a kill out in the world gives. Fields: no gear, their area's Ore (more
   * from elites and Storied enemies). A boss: one or two pieces of its tier the first time each day it falls to
   * this hero (boss gear), Ore after; and its tier's crafting opened. (Sand from kills is killSand, as before.)
   */
  dropSourced(e, fall = 1) {
    const def = e.def, p = this.player;
    if (!def || def.summon || def.dummy || e.ally || e.summoner != null || p.possess || e.troop) return;
    const lv = Math.max(1, Math.round(e.level || 1));
    const ore = oreId(oreTierOf(lv));
    const boss = !!(def.boss || e.remnant) && !def.hall; // (the Boss Hall pays its own: hallCleared)
    if (boss) {
      const tier = Math.min(180, tierFor(Math.max(GEAR_TIERS[0], lv)));
      this.libBoss(lv); // (stage 7) a boss beaten with an Eternal weapon in hand
      p.tiersOpen = p.tiersOpen || {};
      if (!p.tiersOpen[tier]) { p.tiersOpen[tier] = true; this.emit('craftOpened', { tier, hero: this.cur.pid }); }
      const day = Math.floor(Date.now() / 86400000), hard = e.lairDiff === 'hard';
      if (!p.bossDay || p.bossDay.day !== day) p.bossDay = { day, got: {}, week: p.bossDay && p.bossDay.week, hard: (p.bossDay && p.bossDay.hard) || {} };
      const week = Math.floor(day / 7);
      if (p.bossDay.week !== week) { p.bossDay.week = week; p.bossDay.hard = {}; }
      p.bossDay.hard = p.bossDay.hard || {};
      const key = e.remnant ? 'remnant:' + e.type : e.type;
      const paidBefore = hard ? p.bossDay.hard[key] : p.bossDay.got[key];
      if (!paidBefore) {
        if (hard) p.bossDay.hard[key] = 1; else p.bossDay.got[key] = 1; // (stage 6) Normal once a day, Hard once a week
        const [a, b] = hard ? LAIR_HARD.pieces : BOSS_DAY.pieces, n = a + (this.rng() < 0.5 ? b - a : 0);
        if (hard) this.giveMisc('starfire', LAIR_HARD.starfire);
        if (lv >= CUBE_FIELD.from && this.streamRng('cube', this.ticks + lv)() < CUBE_FIELD.chance) this.giveCube('prism', 1); // (14 Dec) a Dull Prism, now and then
        for (let i = 0; i < n; i++) {
          const item = makePiece(this.rng, { slot: GEAR_SLOTS[Math.floor(this.rng() * GEAR_SLOTS.length)], tier, cls: this.cls, boss: true, how: hard ? 'starfire' : 'drop' });
          const ang = this.rng() * TAU, c = this.clampToArena(e.x + dCos(ang) * (0.8 + i), e.z + dSin(ang) * (0.8 + i), 1);
          const drop = { id: this.nextId++, x: c.x, z: c.z, item, age: 0, magnet: false, owner: this.cur.pid };
          this.loot.push(drop);
          this.emit('lootDrop', { id: drop.id, x: c.x, z: c.z, rarity: item.rarity });
        }
        if (this.map && (CAELUM.maps[this.map.id] || (MAPS[this.map.id] && MAPS[this.map.id].deep))) this.giveMisc('coin', COINS.deep);
      } else {
        this.giveOre(ore, Math.round(BOSS_DAY.ore * fall));
      }
      this.wishstruck(e, fall);
      return;
    }
    const T = TIERS[this.worldTier()];
    const run = T.n >= 2 ? 1 + (p.streak || 0) * CONFIG.STREAK_LOOT : 1;
    const want = (def.drop || 0) * T.loot * run * (e.lootMult || 1) * this.treasureSense() * FIELD.oreMore;
    let n = Math.floor(want) + (this.rng() < want - Math.floor(want) ? 1 : 0);
    const extra = def.thief ? FIELD.thief : e.rare ? FIELD.rare : e.elite ? FIELD.elite : null;
    if (extra) n += extra.ore;
    if (n > 0) this.giveOre(ore, n);
    // (2.4) now and then a piece of its area's gear (field gear: gearsources.js FIELD_GEAR)
    const chance = (def.thief ? FIELD_GEAR.thief : e.rare ? FIELD_GEAR.rare : e.elite ? FIELD_GEAR.elite : FIELD_GEAR.chance) * this.treasureSense();
    if (!this.practice && this.rng() < chance) {
      const tier = tierFor(Math.max(GEAR_TIERS[0], lv));
      const item = makePiece(this.rng, { slot: GEAR_SLOTS[Math.floor(this.rng() * GEAR_SLOTS.length)], tier, cls: this.cls, field: true });
      const ang = this.rng() * TAU, c = this.clampToArena(e.x + dCos(ang) * 0.9, e.z + dSin(ang) * 0.9, 1);
      const drop = { id: this.nextId++, x: c.x, z: c.z, item, age: 0, magnet: false, owner: this.cur.pid };
      this.loot.push(drop);
      this.emit('lootDrop', { id: drop.id, x: c.x, z: c.z, rarity: item.rarity });
    }
  }
  /** (gear rework, stage 4) A piece scrapped gives its tier's Ore too (boss gear twice as much). */
  scrapOre(item) {
    if (!item || this.trial || this.mode !== 'explore' || !(item.tier >= 10) || item.eternal) return;
    this.giveOre(oreId(Math.min(180, item.tier)), SCRAP_ORE * (item.boss ? 2 : 1));
  }
  /** Ore, quietly (it comes often): the feed says so when there is enough for a piece. */
  giveOre(id, n) {
    const p = this.player, was = p.misc[id] || 0;
    p.misc[id] = was + n;
    if (Math.floor(p.misc[id] / CRAFT.ore) > Math.floor(was / CRAFT.ore)) this.emit('miscGot', { id, n, total: p.misc[id], craft: true });
  }
  /**
   * (gear rework, stage 4) Crafting at the Anvil: a piece of a tier whose boss has fallen to this hero, of the slot
   * chosen, for that tier's Ore and gold (its flames as quest gear's).
   */
  craftGear(tier, slot) {
    const p = this.player;
    tier = Number(tier);
    if (this.trial || !ORE_TIERS.includes(tier) || !GEAR_SLOTS.includes(slot)) return;
    if (!(p.tiersOpen && p.tiersOpen[tier])) return this.emit('craftRefused', { why: 'boss', tier });
    const ore = oreId(tier), gold = CRAFT.gold(tier);
    if ((p.misc[ore] || 0) < CRAFT.ore || p.gold < gold) return this.emit('craftRefused', { why: 'cost', tier, ore: CRAFT.ore, gold });
    if (p.bag.length >= this.bagSize(p)) return this.emit('bagFull', {});
    p.misc[ore] -= CRAFT.ore;
    p.gold -= gold;
    const item = makePiece(this.rng, { slot, tier, cls: this.cls, how: 'quest' });
    item.crafted = true;
    p.bag.push(item);
    this.emit('gearCrafted', { tier, slot, name: item.name, rarity: item.rarity, hero: this.cur.pid });
  }
  /** (14 Dec) A cube made at the forge (CUBE_CRAFT): a Dull Prism from a tier's Ore (100 and up), a Wishglass from Prisms. */
  craftCube(id, tier) {
    const p = this.player, R = CUBE_CRAFT[id];
    if (this.trial || !R) return;
    const coins = (p.misc.coin || 0);
    if (id === 'prism') {
      tier = Number(tier);
      if (!ORE_TIERS.includes(tier) || tier < R.oreFrom) return;
      const ore = oreId(tier);
      if ((p.misc[ore] || 0) < R.ore || coins < R.coins || p.gold < R.gold) return this.emit('craftRefused', { why: 'cube', cube: id });
      p.misc[ore] -= R.ore;
    } else {
      if (cubeCount(p, 'prism') < R.prisms || coins < R.coins || p.gold < R.gold) return this.emit('craftRefused', { why: 'cube', cube: id });
      p.cubes.prism -= R.prisms;
    }
    p.misc.coin -= R.coins;
    p.gold -= R.gold;
    this.giveCube(id, 1, true);
    this.emit('cubeCrafted', { id, name: CUBES[id].name, hero: this.cur.pid });
  }
  /** (gear rework, stage 4) The Boss Coin shop: a piece of the Deep's or Caelum's set, of the slot chosen. */
  buyGear(tier, slot) {
    const p = this.player;
    tier = Number(tier);
    const cost = SHOP_GEAR[tier];
    if (this.trial || !cost || !GEAR_SLOTS.includes(slot)) return;
    if (p.level < tier - 10) return this.emit('craftRefused', { why: 'level', tier });
    if ((p.misc.coin || 0) < cost) return this.emit('craftRefused', { why: 'coins', tier, coins: cost });
    if (p.bag.length >= this.bagSize(p)) return this.emit('bagFull', {});
    p.misc.coin -= cost;
    const item = makePiece(this.rng, { slot, tier, cls: this.cls, how: 'shop' });
    p.bag.push(item);
    this.emit('gearCrafted', { tier, slot, name: item.name, rarity: item.rarity, shop: true, hero: this.cur.pid });
  }
  /** (gear rework, stage 4) The account's storage, in a town: a piece from the bag into it, or back. */
  stashPut(index) {
    const p = this.player, it = p.bag[index | 0];
    if (this.trial || !it || it.locked || !this.inTown(p)) return;
    p.stash = cleanStash(p.stash);
    if (p.stash.items.length >= STASH_SIZE) return this.emit('stashFull', {});
    p.bag.splice(index | 0, 1);
    p.stash.items.push(it);
    this.emit('stashed', { name: it.name, n: p.stash.items.length });
  }
  stashTake(index) {
    const p = this.player;
    p.stash = cleanStash(p.stash);
    const it = p.stash.items[index | 0];
    if (this.trial || !it || !this.inTown(p)) return;
    if (p.bag.length >= this.bagSize(p)) return this.emit('bagFull', {});
    p.stash.items.splice(index | 0, 1);
    p.bag.push(it);
    this.emit('unstashed', { name: it.name });
  }

  /**
   * (1.32) Wishstruck (surprises.js): the long shot on every kill near your level. Its luck is its own (a small
   * generator kept on the world), so the game's shared dice roll exactly as they did before it existed.
   */
  wishstruck(e, fall = 1) {
    const p = this.player, def = e.def;
    if (this.trial || this.mode !== 'explore' || !def || def.summon || def.dummy || e.ally || e.summoner != null || p.possess) return;
    if ((e.level || 1) < p.level - WISHSTRUCK.near) return; // not from what you have long outgrown
    p.struckDry = (p.struckDry || 0) + 1;
    this.luck = (Math.imul((this.luck ?? (this.seed >>> 0) ^ 0x9e3779b9) >>> 0, 1664525) + 1013904223) >>> 0;
    const roll = this.luck / 4294967296;
    const chance = def.boss ? WISHSTRUCK.boss * Math.min(1, fall) : e.elite || e.rare ? WISHSTRUCK.elite : WISHSTRUCK.kill;
    if (!(roll < chance) && p.struckDry < WISHSTRUCK.pity) return;
    p.struckDry = 0;
    p.struck = (p.struck || 0) + 1;
    const rarity = p.level >= WISHSTRUCK.immortalFrom ? IMMORTAL : 5;
    const pick = () => (this.luck = (Math.imul(this.luck, 1664525) + 1013904223) >>> 0) / 4294967296;
    const item = rollItem(pick, Math.min(CONFIG.MAX_LEVEL, Math.max(1, p.level)), { weights: RARITY_ONLY(rarity), cls: this.cls });
    item.struck = true;
    const c = this.clampToArena(e.x + 1.2, e.z - 1.2, 1);
    const drop = { id: this.nextId++, x: c.x, z: c.z, item, age: 0, magnet: false, owner: this.cur.pid };
    this.loot.push(drop);
    this.emit('lootDrop', { id: drop.id, x: c.x, z: c.z, rarity: item.rarity, struck: true });
    this.emit('wishstruck', { hero: this.cur.pid, name: item.name, rarity: item.rarity, n: p.struck, x: c.x, z: c.z, from: def.name });
  }

  /** A boss beaten out in the world: keys, tickets, a pile of gold, and (in dropLoot) a pile of gear. */
  // =========================================================================
  // The Frostlight Festival (1.9.4)
  // =========================================================================
  festivalNow() {
    return festivalOn(Date.now(), this.festForce);
  }

  /** Lanterns for what the acting hero just did, and today's jobs. */
  festivalEvent(kind, ctx = {}) {
    const p = this.player;
    if (this.trial || !p.festival || !this.festivalNow() || (kind !== 'cheer' && this.mode !== 'explore')) return;
    const f = p.festival;
    const day = dayIndex(Date.now());
    if (f.day !== day) {
      f.day = day;
      for (const d of FEST_DAILY) f.prog[d.id] = 0;
      f.paid = [];
      f.bar = 0; // (1.99) the bar starts again each day
      f.barPaid = 0;
      f.bossDay = [];
    }
    // (1.99) the bar (festival.js FEST_BAR): enemies near the hero's level, and bosses; the first of each boss a day, more
    const e = ctx.e;
    if (kind === 'kill' && e && festInRange(e.level, p.level)) this.festBar(e.rare ? FEST_BAR.storied : e.elite ? FEST_BAR.elite : FEST_BAR.kill);
    else if (kind === 'boss' && e) {
      const first = !f.bossDay.includes(e.type);
      if (first) f.bossDay.push(e.type);
      this.festBar(first ? FEST_BAR.daily : FEST_BAR.boss, first ? e.def.name : null);
    }
    for (const d of FEST_DAILY) {
      if (d.kind !== kind || f.paid.includes(d.id)) continue;
      f.prog[d.id] = Math.min(d.need, (f.prog[d.id] || 0) + 1);
      if (f.prog[d.id] >= d.need) {
        f.paid.push(d.id);
        p.misc.lantern = (p.misc.lantern || 0) + d.pay;
        this.emit('festJob', { id: d.id, text: d.text, pay: d.pay, left: FEST_DAILY.length - f.paid.length });
      }
    }
  }

  /**
   * (1.99) Points for the bar. Each time it fills it pays FEST_BAR.pay lanterns, until FEST_BAR.cap have come from it
   * today; past that it stays empty until tomorrow. `boss`: the name of a boss beaten for the first time today.
   */
  festBar(points, boss = null) {
    const p = this.player, f = p.festival;
    if (!(points > 0) || (f.barPaid || 0) >= FEST_BAR.cap) return;
    f.bar = (f.bar || 0) + points;
    let paid = 0;
    while (f.bar >= FEST_BAR.need && (f.barPaid || 0) < FEST_BAR.cap) {
      f.bar -= FEST_BAR.need;
      const n = Math.min(FEST_BAR.pay, FEST_BAR.cap - (f.barPaid || 0));
      f.barPaid = (f.barPaid || 0) + n;
      paid += n;
    }
    if (f.barPaid >= FEST_BAR.cap) f.bar = 0;
    else f.bar = Math.min(f.bar, FEST_BAR.need - 1);
    if (paid) p.misc.lantern = (p.misc.lantern || 0) + paid;
    if (paid || boss) this.emit('festBar', { paid, today: f.barPaid, cap: FEST_BAR.cap, bar: f.bar, need: FEST_BAR.need, boss });
  }

  /** Buy at the festival stall. */
  festBuy(id) {
    const p = this.player;
    const S = FEST_SHOP_BY_ID[id];
    if (!S || !stallOpen(Date.now(), this.festForce)) return;
    const f = p.festival;
    if (S.once && f.owned.includes(id)) return;
    if (S.limit && festLeft(f, id) <= 0) return this.emit('festLimit', { id, name: S.name, limit: S.limit }); // (1.99) so many a hero, an event
    if (S.kind === 'use' && useRoom(p, S.use) < S.n) return this.emit('useFull', { id: S.use });
    if (!((p.misc.lantern || 0) >= S.cost)) return this.emit('cantAfford');
    p.misc.lantern -= S.cost;
    if (S.once) f.owned.push(id);
    if (S.limit) f.bought[id] = (f.bought[id] || 0) + 1;
    if (S.kind === 'glow') this.unlockGlow(S.glow);
    else if (S.kind === 'sticker' && !p.stickers.includes(S.sticker)) p.stickers.push(S.sticker);
    else if (S.kind === 'dust') p.dust += S.n;
    else if (S.kind === 'misc') p.misc[S.misc] = (p.misc[S.misc] || 0) + S.n;
    else if (S.kind === 'use') this.giveUse(S.use, S.n, true); // (1.99) into the Use tab: Bag Expansion Tokens, Wishbloom
    this.emit('festBought', { id, name: S.name, left: S.limit ? festLeft(f, id) : undefined });
  }

  /**
   * (1.9.31) The hero's damage a second, as they fight: every hit at its full weight (overkill too: a one-shot says
   * how hard you hit, not how much the enemy had), the most on any one enemy each moment (a pack doesn't count as
   * more), over fighting time (within a second of a hit), apart for bosses (Eternal passives make it far more).
   * Folded into averages in stepPlayer.
   */
  noteDamage(e, raw, real = 0, limit = false) {
    if (!(raw > 0)) return;
    const p = this.player;
    if ((e.def.boss || e.def.dummy) && real > 0) {
      // (1.9.34) the boss's damage meter (1.15: and the training dummy's): who has done how much to it (names with it, for everyone in the fight)
      const by = e.dmgBy || (e.dmgBy = {}), names = e.dmgNames || (e.dmgNames = {}), from = e.dmgFrom || (e.dmgFrom = {}), pid = this.cur.pid;
      by[pid] = (by[pid] || 0) + real;
      names[pid] = this.cur.name || '';
      if (from[pid] == null) from[pid] = this.time; // (their first hit: damage a minute counts from here)
      if (limit) e.meterAt = 0; // (1.9.41) a Dimension Step shows on the meter at once
      if (!(e.meterAt > this.time)) {
        e.meterAt = this.time + 0.5; // (rebuilt twice a second: it goes to everyone)
        // [name, damage, pid, damage a minute since their first hit (at least 5 s in, so one big opener does not read as a rate)]
        e.meter = Object.keys(by).map((k) => [names[k] || '', Math.round(by[k]), +k, Math.round((by[k] * 60) / Math.max(5, this.time - from[k]))]).sort((a, b) => b[1] - a[1]).slice(0, 8);
      }
    }
    if (limit) return; // (1.9.41) Dimension Step: on the meter, but not in the damage-a-second measure (it would size the next boss up)
    const per = (p.dmgOn = p.dmgOn && p.dmgOnT === this.ticks ? p.dmgOn : {});
    p.dmgOnT = this.ticks;
    per[e.id] = (per[e.id] || 0) + raw;
    if (e.def.boss) {
      if (per[e.id] > (p.bossStep || 0)) p.bossStep = per[e.id];
      p.lastBossHitT = this.time;
    } else {
      if (per[e.id] > (p.dmgStep || 0)) p.dmgStep = per[e.id];
      p.lastHitT = this.time;
    }
    p.combatAt = this.time; // (1.74.29) striking counts as fighting too
  }

  /** (1.9.31) A first guess at a hero's damage a second, before any is measured: from their attack damage and speed. */
  /**
   * (1.9.37) A Nightmare enemy (not a boss) sized to the hero: a few seconds of their damage (measured on such things,
   * and never less than part of their last boss measure, now Eternal passives work on everything), never a one-shot.
   * However many times its own Nightmare health that makes it, it pays that many times its EXP (the effort is paid).
   */
  /**
   * (1.16.20) The Nightmare rank of this map's plain foes right now: how many times their tier V health they have (the
   * middle one of those here), as a rank and band (ui/nmrank.js), or null with none about yet.
   */
  nightmareMobRank() {
    const ratio = TIERS[MAX_TIER].hp / TIERS[NIGHTMARE_TIER].hp;
    const m = [];
    for (const e of this.enemies) {
      if (e.dead || e.def.boss || e.elite || e.rare || e.remnant || !(e.nmBase > 0)) continue;
      m.push(e.maxHp / (e.nmBase * ratio));
    }
    if (!m.length) return this.nmRankKeep || null; // (the last one seen, while the map is empty between packs)
    m.sort((a, b) => a - b);
    const mult = m[m.length >> 1];
    const R = nightmareRank(mult);
    this.nmRankKeep = { rank: R.rank, band: R.band, mult };
    return this.nmRankKeep;
  }
  nmSizeMob(e) {
    const P = this.heroes[0].player, F = NIGHTMARE_FIGHT;
    const base = e.nmBase || (e.nmBase = e.maxHp);
    const rate = Math.max(P.dps || 0, (P.bossDps || 0) * F.fromBoss, this.nmDpsGuess(P));
    const want = Math.round(Math.max(base, rate * (e.rare || e.remnant || e.breachCaptain ? F.elite * 2 : e.elite ? F.elite : F.mob)));
    e.maxHp = e.hp = want;
    // its EXP, times how many times its health a plain one of these now has (an elite's own extra is on top already)
    // (1.9.39) the square root of it: a hundred times the health pays ten times the EXP (in full it was a flood of
    // Wishborne levels)
    const x = Math.max(1, Math.min(F.expCap, Math.sqrt((rate * F.mob) / base)));
    e.expValue = (e.expValue / (e.nmExp || 1)) * x;
    e.nmExp = x;
  }
  /**
   * (1.9.41) How much more health a Nightmare boss has for a hero with Dimension Step: one Step's worth (bossSecs of
   * their damage) for each time the gauge should fill in the fight, so it still lasts its three minutes, and the
   * Step is a large share of it (and pays for it).
   */
  nmStepRoom(P) {
    const L = CONFIG.LIMIT;
    return this.limitOpen(P) ? 1 + Math.min(L.bossSecs, stepSecs(P.stepLv)) / L.every : 1; // (1.71.1) the Step's own length now (12 to 30 s)
  }
  nmDpsGuess(P) {
    return Math.max(1000, (P.stats ? P.stats.ad * Math.max(0.5, P.stats.as || 1) : 1000) * 1.5);
  }
  /**
   * (1.9.31) A Nightmare boss that has never seen this hero fight one: for its first `calib` seconds of being hit it
   * watches how hard, then sets its health to the rest of its fight at that pace (and the hero's boss measure with it).
   */
  nmCalibrate(e, real) {
    const C = e.nmCalib, F = NIGHTMARE_FIGHT;
    e.nmMeasuring = true;
    if (C.last >= 0) C.t += Math.min(1, this.time - C.last); // fighting time (a pause doesn't count past a second)
    C.last = this.time;
    C.dealt += real;
    if (C.t >= F.warm) C.late = (C.late || 0) + real; // judged past the first seconds' ramp-up (stacks building)
    if (C.t < F.calib) return;
    const rate = Math.max(1, (C.late || C.dealt) / Math.max(1, C.t - F.warm));
    e.nmCalib = null;
    e.nmMeasuring = false;
    e.nmMeasured = (rate * e.nmFight) / (e.nmBaseHp || rate * e.nmFight); // (1.17) by your measure alone
    e.maxHp = Math.round(rate * e.nmFight * (e.nmWagerHp || 1)); // (1.17) and the ranks you wagered
    e.hp = Math.max(1, e.maxHp - ((e.nmDealt || C.dealt) - real)); // (this hit comes off just after; 1.9.41: and whatever Dimension Step took)
    e.nmMult = e.maxHp / (e.nmBaseHp || e.maxHp); // (1.9.34)
    this.player.bossDps = rate; // the hero's boss measure from here (better than the average still catching up)
    this.emit('nmMeasured', { name: e.def.name, mins: Math.round(e.nmFight / this.nmStepRoom(this.player) / 60) });
  }

  /** (1.9.29) Which Nightmare fight this boss is: 'granted', 'primordial', 'final' (The Unmade, The Asker) or 'boss'. */
  nmKind(e) {
    if (e.def.granted) return 'granted';
    if (Object.values(DEEP.depths).some((D) => D.primordial === e.type)) return 'primordial';
    if (e.def.final || e.type === 'boss3' || e.type === 'asker') return 'final';
    return 'boss';
  }
  /** (1.9.29) The health of the Zenith's Granted (Fiat) for this hero, as it would spawn there on tier V. */
  zenithHp() {
    const C = CAELUM.maps.zenith;
    const ng = this.mode === 'explore' && !this.trial ? this.ngLevel() : 0;
    const M = MAPS.zenith;
    return ENEMIES.fiat.hp * enemyScale(M.level + (M.levelSpan || 0) + 1).hp * (1 + 0.33 * ng) * C.hp * CAELUM.hard.hp * CAELUM.tone * CAELUM.bossHp * (BOSS_FIT.fiat || 1); // (level 200) the Zenith's Granted as it is: at its level, no tier V on top (levels200.js) now
  }
  /** (1.9.29) Nightmare is fought alone: with someone else arriving, its bosses withdraw (they come back as tier V). */
  nightmareAlone() {
    if (this.heroes.length < 2) return;
    for (const e of this.enemies) {
      if (!e.nightmare || e.dead) continue;
      e.dead = true;
      e.noLoot = true;
      this.emit('nmWithdrew', { name: e.def.name, hero: e.nmOwner });
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  bossRewards(e, fall = 1) {
    this.festivalEvent('boss', { e }); // (1.9.4); (1.99) with the boss, for the bar
    if (e.def.hall && this.map && MAPS[this.map.id] && MAPS[this.map.id].hall === e.def.hall) this.hallCleared(e); // (level 200)
    const p = this.player;
    if (e.nightmare && e.nmWager > 0) {
      // (1.17) a wagered Nightmare boss: Wishglass, more the higher the wager, and now and then a Starseal
      const glass = 1 + Math.floor(e.nmWager / NM_WAGER.glassPer);
      const seal = this.rng() < NM_WAGER.sealChance * e.nmWager ? 1 : 0;
      p.wishglass = (p.wishglass || 0) + glass;
      p.starseal = (p.starseal || 0) + seal;
      this.emit('wishglass', { n: glass, seal, x: e.x, z: e.z, why: `a boss wagered ${e.nmWager} ranks up` });
    }
    if (e.nightmare && STICKER_OF_BOSS[e.type]) {
      // (1.9) a boss beaten on Nightmare: counted, and the first time, its sticker
      p.nightmareKills[e.type] = (p.nightmareKills[e.type] || 0) + 1;
      const sid = STICKER_OF_BOSS[e.type];
      if (!p.stickers.includes(sid)) {
        p.stickers.push(sid);
        this.emit('stickerUnlocked', { id: sid, name: STICKER_BY_ID[sid].name, boss: e.def.name });
      }
      this.emit('nightmareDown', { type: e.type, name: e.def.name, n: p.nightmareKills[e.type] });
      if (e.nmOwner === this.cur.pid) this.questEvent('nmTrial', { spec: p.spec, wager: e.nmWager || 0 }); // (1.24) Job Advancement's trial
      this.lookCheck(p); // (1.20.1) a subclass's own look, earned from this boss
      this.bountyEvent('nightmare'); // (1.9.16)
      // (1.9.3) one of this week's hunts: the first Nightmare win over it this week pays Tearglass
      const wk = huntWeek(Date.now());
      if (!p.hunts || p.hunts.week !== wk) p.hunts = { week: wk, done: [], total: (p.hunts && p.hunts.total) || 0 };
      if (huntsFor(wk).includes(e.type) && !p.hunts.done.includes(e.type)) {
        p.hunts.done.push(e.type);
        p.hunts.total = (p.hunts.total || 0) + 1;
        this.giveMisc('tearglass', HUNT.pay);
        this.emit('huntDone', { type: e.type, name: e.def.name, glass: HUNT.pay, left: HUNT.n - p.hunts.done.length });
      }
    }
    if (e.nightmare && e.nmOwner === this.cur.pid && e.def.boss) this.techCleared(e); // (1.78) its rank, cleared: a Technique point if new
    if (e.nightmare && e.nmOwner === this.cur.pid) {
      // (1.9.29) a Nightmare boss pays Eternity Essence for the damage it took: as much as that damage would have
      // earned killing the Zenith's Granted over and over (its Eternal drops and Immortals, fed to an Eternal)
      const ess = Math.round(((e.nmDealt || e.maxHp) / this.zenithHp()) * zenithEssencePerKill() * 100) / 100;
      p.eternalEssence = (p.eternalEssence || 0) + ess;
      const best = p.nmBest ? p.nmBest.ess : 0;
      if (ess > best) p.nmBest = { ess, boss: e.def.name }; // (1.9.35) for the Nightmare board
      this.emit('nightmareEssence', { n: ess, name: e.def.name, cls: this.cls, best: ess > best, was: best });
    }
    const loot = BOSS_LOOT[e.type];
    if (!loot) return;
    const first = !p.bossKills[e.type];
    e.falloff = fall;
    e.firstKill = first;
    if (e.type === 'boss3') {
      // (1.89) The Unmade's first fall opens what lies past it: Asterfell, the Wilds, the Breaches. (It opened the next
      // World Tier.) Nightmare opens once The Quiet has fallen too.
      if (first && !((p.tierMax || 1) >= 2)) this.emit('northOpen', {});
      if (CONFIG.NIGHTMARE_ON && p.tierMax < NIGHTMARE_TIER && p.bossKills[QUIET_BOSS] > 0) {
        p.tierMax = NIGHTMARE_TIER;
        this.emit('tierUnlocked', { tier: NIGHTMARE_TIER, numeral: TIERS[NIGHTMARE_TIER].numeral, name: TIERS[NIGHTMARE_TIER].name });
      }
    }
    if (CONFIG.NIGHTMARE_ON && e.type === QUIET_BOSS && p.tierMax < NIGHTMARE_TIER && (p.bossKills.boss3 > 0 || p.unmadeOnV)) {
      // (1.16.10) The Quiet falls, The Unmade already beaten: Nightmare opens
      p.tierMax = NIGHTMARE_TIER;
      this.emit('tierUnlocked', { tier: NIGHTMARE_TIER, numeral: TIERS[NIGHTMARE_TIER].numeral, name: TIERS[NIGHTMARE_TIER].name });
    }
    p.bossKills[e.type] = (p.bossKills[e.type] || 0) + 1;
    if (ENLIGHTEN.some((E) => E.boss === e.type)) this.checkEnlighten(); // (1.75)
    this.shopEarn((e.level || 0) >= CONFIG.ENDGAME_LEVEL ? TOKENS.big : TOKENS.boss, 'boss'); // (1.46) Wish Tokens for the shop
    this.lookCheck(p); // (1.21.3) an earned look (the grown Berserker: all four of Caelum's Granted)
    this.eternalDrop(e); // (0.71) a Granted, in Caelum
    if (e.type === DEEP.depths[6].primordial) this.cinderTiers();
    // Keys and shards from a boss you have outgrown come only some of the time.
    const more = e.bars ? CAELUM.bossLoot.keys : 1; // (0.71.1)
    const keys = (fall >= 1 || this.rng() < fall ? loot.keys : 0) * more;
    const tickets = (fall >= 1 || this.rng() < fall ? loot.tickets : 0) * more;
    p.keys += keys;
    p.tickets += tickets;
    if (first) this.giveSkill(2); // (1.28) two shards
    this.emit('bossFall', { boss: e.type, name: e.def.name, first, keys, tickets, gold: Math.round(e.goldValue * fall), items: Math.max(1, Math.round(loot.items * fall)), falloff: Math.round(fall * 100), x: e.x, z: e.z });
  }

  // =========================================================================
  // Quests, signs and people (the data is in sim/story.js)
  // =========================================================================
  /** null (never taken) | 'active' | 'ready' (go and hand it in) | 'done' */
  /**
   * (1.8) How much of the hero's strength is theirs in Lacuna: the crossing took most of it. It comes back a little
   * with each step of the story (LACUNA_MIGHT), and all at once when Vesper tears the rift open (p.lacunaSurge, then
   * l_vesper). 1 everywhere else.
   */
  lacunaMight() {
    const M = this.map && MAPS[this.map.id];
    if (this.mode !== 'explore' || !M || !M.lacuna) return 1;
    if (this.player.lacunaSurge) return 1;
    const v = this.questState('l_vesper');
    if (v === 'ready' || v === 'done') return 1;
    for (const [id, f] of LACUNA_MIGHT) if (this.questState(id) === 'done') return f;
    return LACUNA_MIGHT_BASE;
  }

  /** (1.8) Lacuna's foes match the hero's strength there, though never all the way down: a weak hero has a real fight. */
  lacunaFoeScale() {
    const f = this.lacunaMight();
    // (1.8.6) matched to how strong your gear, talents and Wishborne have made you (powAd/powHp, before Beyond
    // and before the crossing took its share): past the Eternal-level-10 hero it was tuned for, Lacuna rises with
    // you, nearly all the way, so no build walks through it. Beyond still lets you outgrow it.
    const R = CONFIG.LACUNA_REF, p = this.player;
    // (level 200) no more: Lacuna sits at levels 170 to 200 (levels200.js) and its enemies are as strong as their level
    const gh = 1, gd = 1; void R;
    const k0 = this.lacunaScaleRaw(f);
    return { hp: k0.hp * gh, dmg: k0.dmg * gd };
  }

  lacunaScaleRaw(f) {
    if (f >= 1) {
      // (1.8) at full strength, they rise with your Beyond levels, a little slower than you do
      const b = 0; // (level 200) the map's level does what Beyond did
      return { hp: 1 + CONFIG.BEYOND.foeHp * b, dmg: 1 + CONFIG.BEYOND.foeDmg * b };
    }
    const k = Math.sqrt(f) * Math.sqrt(Math.sqrt(Math.sqrt(f))); // f to the 5/8 (sqrt is exact everywhere)
    return { hp: k, dmg: k };
  }

  questState(id) {
    const q = QUESTS[id];
    if (q && q.act3 && this.player.rebirth && this.player.rebirth.act3[id]) return 'done'; // (0.54) kept through rebirth
    return this.player.quests[id] ? this.player.quests[id].s : null;
  }

  /** (0.58) The world tiers a once-per-tier quest has been handed in on, this life. */
  questTiersDone(id) {
    const st = this.player.quests[id];
    return (st && Array.isArray(st.tiers) && st.tiers) || [];
  }

  /** (1.91) The First Job: the class's R, A, S and T, all at once, for good. */
  takeJob1() {
    const p = this.player;
    if (p.job1) return;
    p.job1 = true;
    this.recalcStats();
    this.emit('jobAdvanced', { n: 1, cls: this.cls, slots: JOB1.slots.slice(), skills: JOB1.slots.map((k) => (this.kit[k] ? this.kit[k].name : null)).filter(Boolean), x: p.x, z: p.z });
    this.questEvent('job', 1);
  }

  /** (1.98) The Second Job's trial passed: the instructor will now show the three paths (chooseSpec). */
  takeJob2() {
    const p = this.player;
    if (p.job2) return;
    p.job2 = true;
    this.emit('trialPassed', { n: 2, cls: this.cls, x: p.x, z: p.z });
  }

  /** (1.98) The Third Job's trial passed: with level 60 and the Warden beaten, X and C come at once. */
  takeJob3() {
    const p = this.player;
    if (p.job3) return;
    p.job3 = true;
    this.emit('trialPassed', { n: 3, cls: this.cls, x: p.x, z: p.z });
    this.checkEnlighten();
  }

  /** (0.58) The step a once-per-step quest is for: the one it was taken on, else (1.89) how far the hero has come (it was: the World Tier). */
  questTier(id) {
    const st = this.player.quests[id];
    return st && st.s !== 'done' && st.tier ? st.tier : this.heroReach();
  }

  /** Can this quest be taken right now? */
  questOpen(id) {
    const q = QUESTS[id];
    const st = this.questState(id);
    if (!q || (st && !(q.repeat && st === 'done'))) return false;
    if (q.retired) return false; // (1.74.29) folded into another quest
    if (q.after && this.questState(q.after) !== 'done') return false;
    if (q.beyond && (this.player.level < CONFIG.ENDGAME_LEVEL || (this.player.beyond || 0) < q.beyond)) return false; // (1.8) a Beyond level first
    if (q.job) {
      // (1.24) Job Advancement: in that subclass, at the Wishborne cap, not yet advanced in it
      const p = this.player;
      if (p.spec !== q.job || (p.job && p.job[q.job]) || p.level < JOB_LEVEL || this.trial) return false; // (level 200) the Fourth Job at level 100
    }
    if (id === 'path' && this.player.spec) return false; // (1.31.2) past it already; (1.91) that is: a subclass chosen (The Locked Gate no longer comes after it)
    if (q.cls && q.cls !== this.cls) return false; // (1.91) another class's instructor's
    if (q.goal && q.goal.job && this.player.job1) return false; // (1.91) Someone by the Well: not for a hero who has the First Job already
    if (q.first && this.player.job1) return false; // (1.91) the First Job is taken once
    if (q.second && (this.player.job2 || this.player.spec || !this.player.job1)) return false; // (1.98) the Second Job's trial: once, after the First, before a subclass
    if (q.third && (this.player.job3 || !this.player.job1)) return false; // (1.98) the Third Job's trial: once, on the job path
    if (q.reward && q.reward.wishkin && this.player.wishkin) return false; // (1.73) met it already (the opening): Pip has another for you
    if (q.needKin && !this.player.wishkin) return false;
    if (q.perTier && this.questTiersDone(id).includes(this.heroReach())) return false; // (0.58) once at each step past The Unmade (1.89: it was each World Tier), each life
    if (q.act3) {
      // Act III (0.54): after the Unwish ending, at level 100 ((level 200) it asked for a rebirth too: there are none now).
      // (0.70.5) Or once any class of the account has done both: the next class goes straight on.
      const p = this.player;
      if (!this.actThreeReady(p) || p.level < q.level) return false;
    }
    if (q.minLevel && this.player.level < q.minLevel) return false; // (1.28) not a level early (Bram's anvil)
    // (1.74.29) Ko Ko: "too many quests at low level, might become overwhelming". The first levels' side quests are
    // offered a level before their own, not four: at level 1 only Wren's road, then one more thing at a time. Wren's
    // story, and everything from level 11 up, keeps the four levels' lead.
    // (1.92) two levels' lead, where it was four: a level takes minutes now, not seconds, and a quest handed out four
    // levels early sends a hero onto a map four levels above them for a quarter of an hour
    return this.player.level >= questOpensAt(q);
  }

  /** (1.28) Bram's anvil is open once The Anvil is taken (level 100). */
  anvilOpen() {
    return ['active', 'ready', 'done'].includes(this.questState('anvil'));
  }

  /** How many of the quest's goal are needed, and how to say what it is. */
  questNeed(q) {
    return q.goal.kill || q.goal.gather || q.goal.fish || q.goal.read || q.goal.stories || q.goal.upgrade || (q.goal.signs && q.goal.signs.length) || (q.goal.find && q.goal.find.length) || 1;
  }

  /** Signs read that count for a quest goal ({ read: n, map? } or { sign: id }). */
  signsFor(g) {
    const p = this.player;
    if (g.sign) return p.signs.includes(g.sign) ? 1 : 0;
    if (g.signs) return g.signs.filter((id) => p.signs.includes(id)).length;
    return g.map ? p.signs.filter((id) => SIGNS[id] && SIGNS[id].map === g.map).length : p.signs.length;
  }

  acceptQuest(id) {
    if (!this.questOpen(id)) return;
    const q = QUESTS[id];
    const p = this.player;
    const tiersBefore = q.perTier ? this.questTiersDone(id).slice() : null;
    const st = (p.quests[id] = { s: 'active', n: 0 });
    if (q.perTier) Object.assign(st, { tier: this.heroReach(), tiers: tiersBefore }); // (0.58) it pays for the step it was taken at
    if (q.give && q.give.glass) this.giveMisc('glass', q.give.glass); // Wren's own Unwishing Glass (0.45)
    if (q.give && q.give.scrap) p.scrap += q.give.scrap; // (2.4) the smith's start: enough for the first pass
    if (q.give && q.give.gold) p.gold += q.give.gold;
    if (q.give && q.give.angler) p.angler = true; // (2.4) fishing, from the angler's quest
    if (q.goal.ending && (p.endings.self || p.endings.place)) st.n = 1;
    if (q.goal.stories) this.sideStoryCount();
    // Some goals may already be met: a map you have been to, signs you have read.
    if (q.goal.reach && p.visited.includes(q.goal.reach)) st.n = 1;
    if (q.goal.read || q.goal.sign || q.goal.signs) st.n = Math.min(this.questNeed(q), this.signsFor(q.goal));
    if (q.goal.wave && (this.bestWave >= q.goal.wave || q.retired)) st.n = 1; // (2.3.1) the Ring is gone: its quests are done as they stand
    if (q.goal.spec && p.spec) st.n = 1; // (1.31.2) a subclass already chosen
    if (q.goal.job && p.job1) st.n = 1; // (1.91) the First Job already taken
    if (q.goal.weave && Object.values(p.woven || {}).some((ids) => ids && ids.length)) st.n = 1; // (1.10.2) a thread already woven counts
    if (q.goal.mend && p.mends > 0) st.n = 1; // (1.12.5) a thread mended before you took the quest counts
    if (q.goal.pattern) {
      // (1.12.4) a Pattern already on counts: no unweaving and weaving it again to be noticed
      const most = Math.max(0, ...Object.values(patternsOn(p)));
      if (most >= (q.goal.pattern === true ? 2 : q.goal.pattern)) st.n = 1;
    }
    if (st.n < this.questNeed(q)) this.autoRoadQuests(); // (0.71.3) the road's steps, done for you
    if (q.goal.kill && !q.goal.boss && this.isSideQuest(q) && !(q.goal.enemy && !ENEMIES[q.goal.enemy])) {
      // (0.53) kills you made before taking it count: taken from the bank, enemy by enemy, map by map
      const need = this.questNeed(q);
      for (const key of Object.keys(p.bank.q)) {
        if (st.n >= need) break;
        const [type, map] = key.split('@');
        if ((q.goal.enemy && q.goal.enemy !== type) || (q.goal.map && q.goal.map !== map)) continue;
        const take = Math.min(need - st.n, p.bank.q[key]);
        p.bank.q[key] -= take;
        if (!p.bank.q[key]) delete p.bank.q[key];
        st.n += take;
        st.pre = (st.pre || 0) + take;
      }
    }
    if (st.n >= this.questNeed(q) && twistDone(q, st)) st.s = 'ready'; // (1.80) a twist is done after taking it
    this.questStamp++;
    this.emit('quest', { id, what: 'accepted', name: q.name, state: st.s, pre: st.pre || 0 });
  }

  /** Something happened that quests might care about: 'kill' (an enemy), 'reach' (a map id), 'read'. */
  /**
   * (0.63) Coming down into a Depth short of its Ember, beside someone who has it: say so now, before the
   * fight, that its Primordial will not count for you (nor give you Mastery). Once a Depth a visit.
   */
  carryCheck(mapId) {
    const d = DEPTH_IDS.find((n) => DEEP.depths[n].map === mapId);
    if (!d) return;
    const p = this.player, need = DEEP.depths[d].ember;
    if (this.ember(p) >= need) return;
    const strong = this.heroes.filter((h) => h !== this.cur && this.ember(h.player) >= need);
    if (strong.length) this.emit('carryWarn', { id: p.id, depth: DEEP.depths[d].numeral, need, have: this.ember(p), by: strong.map((h) => h.name).join(', ') });
  }

  /**
   * (0.71.3) Once the road is open (any class has beaten the Cinder), the story's "go there" steps on it
   * are done for you: reaching a map from the Greenwood to Starfall Sanctum, or reading the one stone
   * a quest sends you to on it (W.'s, at Frostfall Pass). After a rebirth you need not walk back to them.
   */
  autoRoadQuests() {
    const p = this.player;
    if (!p || !this.roadOpen(p)) return;
    for (const id in p.quests) {
      const st = p.quests[id];
      const q = QUESTS[id];
      if (!q || st.s !== 'active') continue;
      const g = q.goal;
      const onRoad = (g.reach && ROAD_MAPS.includes(g.reach)) || (g.sign && SIGNS[g.sign] && ROAD_MAPS.includes(SIGNS[g.sign].map));
      if (!onRoad) continue;
      st.n = this.questNeed(q);
      st.s = 'ready';
      st.road = true;
      this.questStamp++;
      this.emit('quest', { id, what: 'ready', name: q.name, n: st.n, need: st.n, giver: NPCS[this.questTaker(q.giver)].name, road: true });
    }
  }

  questEvent(kind, data) {
    if (kind === 'reach') this.carryCheck(data); // (0.63) warn early: being carried through the Deep does not count
    const p = this.player;
    let used = false;
    for (const id in p.quests) {
      const st = p.quests[id];
      const q = QUESTS[id];
      if (!q || st.s !== 'active') continue;
      const g = q.goal;
      let hit = false;
      if (kind === 'kill' && g.kill) {
        hit = (!g.enemy || g.enemy === data.type || g.enemy === data.named) && (!g.boss || g.boss === data.type) && (!g.map || (this.map && this.map.id === g.map));
        if (g.boss && this.mode !== 'explore') hit = false; // the story's bosses are the ones out in the world
        if (hit && q.act3 && g.boss) {
          // (0.62) Short of a Depth's Ember, beating its Primordial still counts: fighting under-Embered is
          // a challenge, and it pays. The one exception is being carried, when someone in the fight meets it.
          const D = Object.values(DEEP.depths).find((d) => d.primordial === g.boss);
          if (D && this.ember(p) < D.ember) {
            const carried = this.heroes.some((h) => h !== this.cur && this.ember(h.player) >= D.ember);
            if (carried) {
              hit = false;
              this.emit('emberShort', { name: q.name, need: D.ember, have: this.ember(p) });
            } else this.emit('emberDefied', { name: q.name, need: D.ember, have: this.ember(p) });
          }
        }
        if (hit) {
          st.n = q.twist ? Math.min(this.questNeed(q), st.n + 1) : st.n + 1; // (1.80) a twist can keep it open past its kills
          used = true;
          if (q.twist) this.twistKill(id, q, st, data); // (1.80) the leader or thief down; the streak
        }
      } else if (kind === 'expedition' && g.expedition) { // (2.6.2) Seals collected from the Expedition
        hit = true;
        st.n = 1;
      } else if (kind === 'fish' && g.fish) { // (2.4) the angler's: a catch
        hit = true;
        st.n = Math.min(g.fish, st.n + 1);
      } else if (kind === 'kill' && g.gather && (!g.enemy || g.enemy === data.type) && (!g.map || (this.map && this.map.id === g.map))) {
        // (2.4) a field quest's "bring me these": some of these enemies carry one (seeded: the same on every machine)
        const r = this.streamRng('gather', (p.gatherN = (p.gatherN || 0) + 1))();
        if (r < (g.chance || 0.5)) { hit = true; st.n = Math.min(g.gather, st.n + 1); used = true; this.emit('gathered', { id, item: g.item, n: st.n, need: g.gather, x: data.x, z: data.z }); }
      } else if (kind === 'reach' && g.reach === data) {
        hit = true;
        st.n = 1;
      } else if (kind === 'wave' && g.wave && data >= g.wave) {
        hit = true;
        st.n = 1;
      } else if (kind === 'nmTrial' && g.nmTrial && (!q.job || q.job === data.spec) && data.wager >= g.nmTrial) {
        // (1.24) Job Advancement's trial: a Nightmare boss beaten with enough ranks wagered, in that subclass
        hit = true;
        st.n = 1;
      } else if (kind === 'ending' && g.ending) {
        hit = true;
        st.n = 1;
      } else if (kind === 'weave' && g.weave) {
        // (1.10) the Loom: a thread woven onto a skill
        hit = true;
        st.n = 1;
      } else if (kind === 'spec' && g.spec) {
        hit = true; // (1.31.2) A Path of Your Own: a subclass chosen
        st.n = 1;
      } else if (kind === 'job' && g.job) {
        hit = true; // (1.91) Someone by the Well: the First Job taken
        st.n = 1;
      } else if (kind === 'upgrade' && g.upgrade) {
        hit = true; // (1.28) The Anvil: a pass on Bram's anvil
        st.n = Math.min(g.upgrade, (st.n || 0) + 1);
      } else if ((kind === 'pattern' && g.pattern && (g.pattern === true || (data || 0) >= g.pattern)) || (kind === 'mend' && g.mend)) { // (Act IV) `pattern: 4`: one on all four skills
        // (1.11) a Pattern on; a thread mended
        hit = true;
        st.n = 1;
      } else if (kind === 'read' && (g.read || g.sign || g.signs)) {
        hit = true;
        st.n = Math.min(this.questNeed(q), this.signsFor(g));
      }
      if (!hit) continue;
      const need = this.questNeed(q);
      if (st.n >= need && twistDone(q, st)) st.s = 'ready'; // (1.80) and its twist done
      this.questStamp++;
      this.emit('quest', { id, what: st.s === 'ready' ? 'ready' : 'progress', name: q.name, n: st.n, need, giver: NPCS[this.questTaker(q.giver)].name });
    }
    // (0.53) a kill no side quest was waiting for is kept, by enemy and map, for side quests taken later
    if (kind === 'kill' && !used && this.mode === 'explore' && !this.trial && this.map && data && !data.def.boss && !data.def.summon && !data.named) {
      const key = `${data.type}@${this.map.id}`;
      p.bank.q[key] = (p.bank.q[key] || 0) + 1;
    }
  }

  /** (0.53) The story's own quests (Elder Wren's) start from nothing; side quests can use banked kills. */
  isSideQuest(q) {
    return q.giver !== 'wren' && !q.ch2; // (1.7) Chapter 2's story starts from nothing too
  }

  /** What a quest pays, with the numbers worked out for its level. */
  questReward(id) {
    const q = QUESTS[id];
    const r = (q.tiers && q.tiers[this.questTier(id)]) || q.reward || {};
    const scale = 1 + 0.12 * (q.level - 1);
    return {
      exp: r.exp ? Math.round(expToNext(Math.min(Math.max(q.level, Math.min(this.player.level, q.level + CONFIG.QUEST_EXP_LATE)), CONFIG.ENDGAME_LEVEL - 1)) * r.exp * CONFIG.QUEST_EXP) : 0,
      gold: r.gold ? Math.round((r.gold * scale) / 5) * 5 : 0,
      scrap: r.scrap ? Math.round(r.scrap * scale) : 0,
      keys: r.keys || 0, tickets: r.tickets || 0, skill: r.skill || 0, fragments: r.fragments || 0, dust: r.dust || 0,
      item: r.item ?? null, slot: r.slot || null,
      ember: r.ember && !(this.player.rebirth && this.player.rebirth.gifts && this.player.rebirth.gifts[id]) ? r.ember : 0, // (0.57.6) once per hero
    };
  }

  /** (level 200) A quest that cannot be done again may still give an Immortal: the gate is open while it pays. */
  claimQuest(id) {
    const was = IMMORTAL_GATE.open;
    IMMORTAL_GATE.open = was || this.giftOpen(id);
    try { return this.claimQuestInner(id); } finally { IMMORTAL_GATE.open = was; }
  }
  claimQuestInner(id) {
    const p = this.player;
    const q = QUESTS[id];
    if (!q || this.questState(id) !== 'ready') return;
    const r = this.questReward(id);
    const was = p.quests[id] || {};
    p.quests[id] = { s: 'done', n: this.questNeed(q) };
    this.loomUnlocks(id); // (1.10) Act II opens the Loom a step at a time
    if (q.perTier) p.quests[id].tiers = [...new Set([...(was.tiers || []), was.tier || this.heroReach()])]; // (0.58)
    if (q.act3 && p.rebirth) {
      // (0.54) Act III stays done through rebirth, and opens the next Depth for good
      p.rebirth.act3[id] = true;
      if (q.deep) {
        p.rebirth.deepMax = Math.max(p.rebirth.deepMax || 0, q.deep);
        this.emit('depthOpened', { depth: q.deep, numeral: DEEP.depths[q.deep].numeral, name: DEEP.depths[q.deep].name, need: DEEP.depths[q.deep].ember, ember: this.ember(p) });
      }
      if (id === 'deep6q') {
        this.emit('ending', { kind: 'primordial' });
        // (0.70.2) the Quiet beaten: this class is mastered, and every other class may borrow from its subclasses
        this.emit('mastered', { cls: this.cls, name: CLASSES[this.cls].name, specs: Object.keys(SPECS).filter((s) => SPECS[s].cls === this.cls).map((s) => SPECS[s].name) });
      }
    }
    if (r.ember && p.rebirth) {
      // (0.57.6) Ember from the story: kept through every rebirth, given once per hero
      p.rebirth.gifts = p.rebirth.gifts || {};
      p.rebirth.gifts[id] = true;
      // (14 Dec) Ember is gone: the story's gift grows the Sigil of the Ashen Deep instead (found here if need be)
      p.sig = p.sig || {};
      if (!p.sig.deep6) p.sig.deep6 = { lv: 1, xp: 0 };
      growSigil(p.sig.deep6, r.ember);
      this.recalcStats();
      this.emit('emberGift', { amount: r.ember, ember: this.ember(p), x: p.x, z: p.z });
    }
    p.gold += r.gold;
    p.scrap += r.scrap;
    p.keys += r.keys;
    p.tickets += r.tickets;
    if (r.skill) this.giveSkill(r.skill); // (1.28) as shards
    if (q.reward && q.reward.job1) this.takeJob1(); // (1.91) the First Job: R, A, S and T at once
    if (q.reward && q.reward.job2) this.takeJob2(); // (1.98) the trials of the Second and Third
    if (q.reward && q.reward.job3) this.takeJob3();
    if (r.fragments) this.giveMisc('fragment', r.fragments); // (0.58) Immortal Fragments
    if (r.dust) p.dust += r.dust;
    if (q.reward && q.reward.wishkin && !p.wishkin) {
      // (1.20) the Wishkin comes to you, a bunny for now
      p.wishkin = true;
      p.pet = 'bunny';
      this.emit('wishkinMet', { x: p.x, z: p.z });
    }
    if (q.reward && q.reward.job) this.advanceJob(q.reward.job); // (1.24)
    if (q.reward && q.reward.skein) this.giveSkein(q.reward.skein, p.x, p.z); // (1.10) the Loom's
    if (q.reward && q.reward.thread) this.giveThread(q.reward.thread, p.x, p.z, true);
    let item = null;
    if (r.item !== null && this.mode === 'explore' && (q.repeat || q.daily || q.weekly || q.perTier)) {
      // (gear rework, stage 4) a quest done again and again gives its region's Ore, not gear (gear is from bosses, quests done once, crafting and shops)
      this.giveOre(oreId(oreTierOf(q.level)), QUEST_ORE);
    } else if (r.item !== null) {
      // Gear of your own level (within reason), so a quest handed in late is still worth having.
      const ilvl = Math.max(q.level, Math.min(p.level, q.level + 12));
      item = rollItem(this.rng, ilvl, { minRarity: r.item, weights: RARITY_ONLY(r.item), slot: r.slot, cls: this.cls });
      this.giveItem(item);
    }
    if (q.reward.unique) {
      // Edric's Colours: his sword for a warrior (0.47)...
      const key = q.reward.unique[this.cls];
      if (key) {
        item = rollUnique(this.rng, Math.max(q.level, Math.min(p.level, q.level + 12)), key, this.cls);
        this.giveItem(item);
      }
    }
    if (q.reward.keepsake && !p.keepsake) {
      // ...and (0.53) for everyone his colours, in a slot of their own that stays through rebirth, always at your level
      p.keepsake = rollUnique(this.rng, p.level, q.reward.keepsake, this.cls);
      p.keepsake.keepsake = true;
      this.recalcStats();
      this.emit('keepsake', { name: p.keepsake.name });
      if (!item) item = p.keepsake;
    }
    if (q.reward.glow) this.unlockGlow(q.reward.glow);
    if (q.side) this.sideStoryCount();
    if (q.ch2) this.recalcStats(); // (1.8) a little more of your strength back, in Lacuna
    this.questStamp++;
    this.emit('quest', { id, what: 'claimed', name: q.name, reward: r, item, alt: id === 'scarf2' && p.choices && p.choices.scarf === 'walk' });
    this.gainExp(r.exp);
  }

  /** Haven Grows (0.47): counts the side stories finished. */
  sideStoryCount() {
    const p = this.player;
    const st = p.quests.havengrows;
    if (!st || st.s !== 'active') return;
    st.n = ['scarf2', 'edric', 'tobin'].filter((id) => this.questState(id) === 'done').length;
    if (st.n >= 3) {
      st.s = 'ready';
      this.emit('quest', { id: 'havengrows', what: 'ready', name: QUESTS.havengrows.name });
    }
  }

  /** Hand the hero an item directly: wear it if the slot is empty, else bag it, else drop it at their feet. */
  giveItem(item) {
    const p = this.player;
    if (!p.equipped[item.slot]) {
      p.equipped[item.slot] = item;
      this.recalcStats();
    } else if (this.autoTake(item)) {
      // (0.75) fed to an Eternal
    } else if (p.bag.length < this.bagSize(p)) p.bag.push(item);
    else this.loot.push({ id: this.nextId++, x: p.x, z: p.z, item, age: 0, magnet: false, owner: this.cur.pid }); // only theirs, even in a party
  }

  /** The person or sign close enough to interact with, or null. */
  /**
   * Everything on this map you can interact with right now (G when close, or right-click to
   * walk over): people, signs, the bounty board, a free boss altar, the travelling merchant.
   * The one list both G and right-click use, so anything added here works with both.
   * Each entry: { kind, id, name, x, z, r, reach?, pickR? } (reach: how close you must be,
   * past r; pickR: how wide a target it is for the mouse).
   */
  interactables() {
    if (this.mode !== 'explore' || !this.map) return [];
    const list = [];
    // (0.96) in the keep's night its people are indoors: not there to be clicked or talked to
    const sheltered = !!(this.tide && this.tide.state === 'on' && this.map.id === KEEP.map);
    for (const ob of this.obstacles) if (INTERACT_KINDS.has(ob.kind) && !(sheltered && ob.kind === 'npc')) list.push(ob);
    const alt = this.bossAltar(); // a boss's altar, while its boss is down (0.33)
    if (alt) list.push(Object.assign(alt, { reach: SIGIL.altar - alt.r, pickR: 1.4 }));
    if (this.merchant) list.push({ kind: 'merchant', id: 'merchant', name: 'Travelling Merchant', x: this.merchant.x, z: this.merchant.z, r: 0.6 }); // (0.31)
    if (this.glassChest && this.glassChest.carried == null) list.push({ kind: 'glasschest', id: 'glasschest', name: 'Cursed Wishglass Chest', x: this.glassChest.x, z: this.glassChest.z, r: 0.8 }); // (1.17)
    if (this.player && this.player.angler) { const P = this.pools(); for (let i = 0; i < P.length; i++) list.push({ kind: 'pool', id: 'pool' + i, name: 'Fishing pool', x: P[i].x, z: P[i].z, r: P[i].r, reach: 3.2, pickR: P[i].r, water: P[i].water }); } // (1.66)
    return list;
  }

  /** The nearest thing close enough to interact with (see interactables), or null. */
  interactable() {
    if (this.mode !== 'explore' || !this.map || this.player.dead) return null;
    const p = this.player;
    let best = null, bd = 1e9;
    for (const ob of this.interactables()) {
      const d = dist(p.x, p.z, ob.x, ob.z) - ob.r;
      if (d <= (ob.reach ?? CONFIG.INTERACT_RANGE) && d < bd) { best = ob; bd = d; }
    }
    return best;
  }

  /** Read a sign: it goes in the journal the first time. */
  readSign(id) {
    const p = this.player;
    if (!SIGNS[id] || p.signs.includes(id)) return;
    p.signs.push(id);
    this.questStamp++;
    this.emit('lore', { id, title: SIGNS[id].title, found: p.signs.length });
    this.questEvent('read', id);
  }

  /**
   * The marker over a person's head: 'ready' (a quest to hand in, shown as a book),
   * 'available' (a quest to take, '!'), 'progress' (one of theirs you are still on, '?'),
   * or '' for nothing. The most useful one wins.
   */
  npcMarker(npcId) {
    let mark = '';
    if (SETTLERS[npcId]) {
      // (0.80) a settler: a book when one of their wishes is answered and waiting, '!' while one is on the board
      const k = this.player.keep;
      const mine = k ? k.wishes.filter((w) => w.who === npcId) : [];
      return mine.some((w) => w.done) ? 'ready' : mine.length ? 'progress' : '';
    }
    if (npcId === 'odile' && this.questState('tobin') === 'done') return ''; // (0.54.6) she is in the garden; Lark keeps her quests
    const as = (NPCS[npcId] && NPCS[npcId].as) || npcId;
    for (const id of QUEST_IDS) {
      if (QUESTS[id].giver !== as) continue;
      const st = this.questState(id);
      if (st === 'ready') return 'ready';
      if (this.questOpen(id)) mark = 'available';
      else if (st === 'active' && !mark) mark = 'progress';
    }
    return mark;
  }

  // =========================================================================
  // Subclasses and talents (the data is in sim/talents.js)
  // =========================================================================
  talentsSpent() {
    let n = 0;
    for (const id in this.player.talents) n += this.player.talents[id];
    return n;
  }
  /** (skills rework) points in the tree's own talents (what opens its rows), leaving out the passives */
  treeSpent() {
    let n = 0;
    for (const id in this.player.talents) if (!PASSIVE_SLOTS.includes(id)) n += this.player.talents[id];
    return n;
  }

  talentPoints() {
    if (this.tree()) return this.treePoints(); // (skills rework) on the tree: one pool for every tab
    return Math.max(0, subclassPointsAt(this.player.level) - this.talentsSpent() - (this.player.subSpent || 0)); // (skills rework) and the signatures' and X and C's levels
  }

  // ---- (skills rework) the skill page by job (sim/skilltree.js, docs/design/skill-tree-maple.md) ----
  /** This hero's tree, or null where its class or subclass is not on one yet. */
  tree() {
    if (globalThis.__afterwishLegacySkills || this.trial || (this.player && this.player.possess)) return null; // (checks written before the tree: test/helpers/legacy-skills.mjs)
    return treeFor(this.cls, this.player && this.player.spec && SPECS[this.player.spec] && SPECS[this.player.spec].cls === this.cls ? this.player.spec : null);
  }
  /** An entry's level now (actives in p.sk, everything else in p.talents, as talents always were). */
  treeLevel(t) {
    const p = this.player;
    if (t.gate && !this.tabOpen(t.tab)) return 0; // (the 5th Job's skill: with the job, not before)
    return t.kind === 'active' ? Math.max(t.free || 0, p.sk[t.id] || 0) : t.kind === 'talent' ? p.talents[t.id] || 0 : p.talents[t.id] || 0;
  }
  treeMax(t) {
    if (t.kind === 'talent') { const T = SPECS[this.player.spec] && SPECS[this.player.spec].talents.find((x) => x.id === t.id); return T ? T.max : 1; }
    return t.max + this.bookLevels(t);
  }
  /** (2.5.2) The levels a Mastery Book has added to this skill's top (0 without one). */
  bookLevels(t) {
    const b = this.player && this.player.books;
    return t && t.book && b && b[t.id] ? CONFIG.MASTERY_BOOK.levels : 0;
  }
  /** (2.5.2) Buy and read a Mastery Book for one of this hero's 3rd or 4th Job skills (the Bookseller, Haven). */
  buyBook(id) {
    const p = this.player, t = (this.tree() || []).find((x) => x.id === id);
    if (!t || !t.book || (p.books && p.books[id])) return;
    const price = CONFIG.MASTERY_BOOK.price[t.tab] || 0;
    if (p.level < (TAB_LEVEL[t.tab] || 0)) return void this.emit('bookNo', { why: 'level', level: TAB_LEVEL[t.tab] });
    if ((p.gold || 0) < price) return void this.emit('cantAfford');
    p.gold -= price;
    p.books = Object.assign({}, p.books, { [id]: 1 });
    this.recalcStats();
    this.emit('bookRead', { id, name: t.name || (this.kit[t.slot] && this.kit[t.slot].name) || t.slot, levels: CONFIG.MASTERY_BOOK.levels, max: this.treeMax(t) });
  }
  /** Points spent on the skill page by job, past what came free. (Not treeSpent: that is the subclass talents' rows.) */
  skillSpent() {
    const tree = this.tree();
    if (!tree) return 0;
    let n = 0;
    for (const t of tree) n += Math.max(0, this.treeLevel(t) - (t.free || 0));
    return n;
  }
  /** (14 Dec, 20:06) Points spent in one job's tab, past what came free. */
  tabSpent(tab) {
    const tree = this.tree();
    if (!tree) return 0;
    let n = 0;
    for (const t of tree) if (t.tab === tab) n += Math.max(0, this.treeLevel(t) - (t.free || 0));
    return n;
  }
  /** A job's own points left to spend (MapleStory's: each job's points are its own tab's). */
  tabPoints(tab) {
    return Math.max(0, tabPointsAt(tab, this.player.level, this.tabCost(tab)) + this.tabBookPoints(tab) - this.tabSpent(tab));
  }
  /** (2.5.2) The points this tab's Mastery Books brought (one for each level they added). */
  tabBookPoints(tab) {
    let n = 0;
    for (const t of this.tree() || []) if (t.tab === tab) n += this.bookLevels(t);
    return n;
  }
  /** (2.5.1) What this hero's tab takes to fill: every entry at its top, past what came free (its points are exactly this). */
  tabCost(tab) {
    const tree = this.tree();
    if (!tree) return 0;
    let n = 0;
    for (const t of tree) if (t.tab === tab && !t.gate) n += Math.max(0, this.treeMax(t) - this.bookLevels(t) - (t.free || 0));
    return n;
  }
  /** Every tab's points left, together (the bar's note; the old skillPoints). */
  treePoints() {
    return TABS.reduce((n, [tab]) => n + this.tabPoints(tab), 0);
  }
  /** Has the hero reached this tab (its job)? */
  tabOpen(tab) {
    const p = this.player;
    if (this.practice) return true;
    if (tab === 'j1') return p.level >= TAB_LEVEL.j1 && (!!p.job1 || this.mode !== 'explore');
    if (tab === 'j2') return !!p.spec && p.level >= TAB_LEVEL.j2;
    return p.level >= TAB_LEVEL[tab];
  }
  /** Why an entry cannot take a point now, or ''. */
  treeBlock(t) {
    const lv = this.treeLevel(t);
    if (lv >= this.treeMax(t)) return 'max';
    if (!this.tabOpen(t.tab)) return `opens with the ${t.tab === 'j1' ? '1st' : t.tab === 'j2' ? '2nd' : t.tab === 'j3' ? '3rd' : t.tab === 'j4' ? '4th' : '5th'} Job (level ${TAB_LEVEL[t.tab]})`;
    if (t.needEnl && enlightOf(this.player) < t.needEnl) return t.needEnl === 1 ? 'needs the First Enlightenment' : 'needs the Second Enlightenment';
    if (this.tabPoints(t.tab) <= 0) return 'no points';
    return '';
  }
  /** A point into an entry (by its id). */
  treeLearn(id, quiet = false) {
    const tree = this.tree();
    const t = tree && tree.find((x) => x.id === id);
    if (!t || this.treeBlock(t)) return false;
    const p = this.player;
    if (t.kind === 'active') p.sk[id] = this.treeLevel(t) + 1;
    else p.talents[id] = (p.talents[id] || 0) + 1;
    if (!quiet) { this.recalcStats(); this.emit('talent', { id, rank: this.treeLevel(t), tree: true }); }
    return true;
  }
  /**
   * Spend a job's points (MapleStory's Auto Assign: the tab's own points into its skills, the least-filled first), or
   * every job's when no tab is named.
   */
  treeAuto(only = null) {
    const tree = this.tree();
    if (!tree) return;
    const pick = (list) => list.sort((a, b) => this.treeLevel(a) / this.treeMax(a) - this.treeLevel(b) / this.treeMax(b))[0];
    let n = 0;
    for (const [tab] of TABS) {
      if (only && tab !== only) continue;
      for (let guard = 0; guard < 1000 && this.tabPoints(tab) > 0; guard++) {
        const t = pick(tree.filter((x) => x.tab === tab && !this.treeBlock(x)));
        if (!t || !this.treeLearn(t.id, true)) break;
        n++;
      }
    }
    if (n > 0) { this.recalcStats(); this.emit('talentsAuto', { n, remembered: false }); }
  }
  /**
   * (2.6.3) What the next level of a key's skill brings, as multipliers { dmg, cd } (null: at its top, or not on the
   * skill page). The tooltip said "+28% damage, 7% shorter cooldown" for every skill, the old ranks' step, whatever its
   * level; on the skill page a level is a smaller step (and an upgraded main attack's, or a Mastery Book's, another).
   */
  skillNextGain(slot) {
    const def = this.kit[slot], tree = def && def.treeId ? this.tree() : null;
    const t = tree && tree.find((x) => x.id === def.treeId);
    if (!t || def.treeLv >= def.treeMax) return null;
    const max = t.kind === 'talent' ? def.treeMax : t.max, lvAll = def.treeLv || 0;
    if (lvAll <= 0) return { learn: true, dmg: 1, cd: 1 };
    if (lvAll >= max) { const step = CONFIG.MASTERY_BOOK.step, past = lvAll - max; return { dmg: (1 + step * (past + 1)) / (1 + step * past), cd: 1, book: true }; }
    if (t.ver) { const [a, b] = t.ver, k = (L) => (L <= 1 || max <= 1 ? a : a + (b - a) * ((L - 1) / (max - 1))); return { dmg: k(lvAll + 1) / k(lvAll), cd: 1 }; }
    const r0 = levelRank(lvAll, max), r1 = levelRank(lvAll + 1, max);
    return { dmg: rankDmg(r1) / rankDmg(r0), cd: def.realCd ? 1 : rankCd(r1) / rankCd(r0) };
  }
  /** Each key's skill as the tree has it: the latest job's learnt skill on it, at its level (or locked, if none is). */
  applyTree(tree) {
    const p = this.player, base = CLASSES[this.cls].abilities;
    const bySlot = {};
    for (const t of tree) if (t.kind === 'active') (bySlot[t.slot] || (bySlot[t.slot] = [])).push(t);
    const rank = { j1: 1, j2: 2, j3: 3, j4: 4, j5: 5 };
    for (const [slot, list] of Object.entries(bySlot)) {
      const learnt = list.filter((t) => this.treeLevel(t) > 0).sort((a, b) => rank[b.tab] - rank[a.tab]);
      const t = learnt[0] || list.slice().sort((a, b) => rank[a.tab] - rank[b.tab])[0];
      // a class entry is the class's own skill: the subclass's version of it when the subclass only changes it (the same
      // name: its numbers, its rotation), the class's when the subclass has a skill of its own on that key (a later tab's)
      const own = base[slot] && this.kit[slot] && this.kit[slot].name !== base[slot].name && list.some((x) => x.src === 'spec');
      const from = t.src === 'class' && own ? base[slot] : this.kit[slot];
      if (!from) continue;
      const lvAll = this.treeLevel(t), maxAll = this.treeMax(t);
      // (2.5.2) a Mastery Book's levels: past the old top, each a little more damage (the curve to the top stays as it was)
      const max = t.kind === 'talent' ? maxAll : t.max, lv = Math.min(lvAll, max), past = Math.max(0, lvAll - max), bk = 1 + CONFIG.MASTERY_BOOK.step * past;
      const def = Object.assign({}, from, t.over || {}, { treeId: t.id, treeLv: lvAll, treeMax: maxAll, treeLocked: lvAll <= 0 });
      if (t.more) def.desc = `${from.desc || ''} ${t.more}`.trim();
      if (t.ver && typeof from.dmg === 'function') {
        // an upgraded main attack: its own curve, from what the last version reached to its own top
        const [a, b] = t.ver, k = lv <= 1 || max <= 1 ? a : a + (b - a) * ((lv - 1) / (max - 1)), d = from.dmg;
        def.dmg = (s, L) => d(s, L) * k * bk;
        p.ranks[slot] = CONFIG.MAX_RANK;
      } else {
        p.ranks[slot] = levelRank(lv, max);
        if (past && typeof from.dmg === 'function') { const d = from.dmg; def.dmg = (s, L) => d(s, L) * bk; }
      }
      this.kit[slot] = def;
    }
  }
  /**
   * Once, for a hero whose class came onto the tree: every point given back (Ko Ko chose it), the first skills at level 1.
   * Old levels and talents go; the subclass is kept.
   */
  treeStart() {
    const p = this.player;
    if (!p || p.treeV === TREE_V || this.trial || globalThis.__afterwishLegacySkills || !treeFor(this.cls, null)) return;
    if (p.treeV === 1) {
      // (14 Dec, 20:06) each job's points are its own now: a hero who spent past a tab's own gets its points back, once
      p.treeV = TREE_V;
      const over = TABS.some(([tab]) => this.tabSpent(tab) > tabPointsAt(tab, p.level));
      if (!over) return;
      const ids = new Set((this.tree() || []).map((t) => t.id));
      for (const k of Object.keys(p.sk || {})) delete p.sk[k];
      for (const k of Object.keys(p.talents || {})) if (ids.has(k)) delete p.talents[k];
      p.treeRefund = 'jobs';
      p.treeAutoV2 = true; // (assigned again below, once the hero is whole: each job's own points, so nothing is left unlearnt)
      return;
    }
    const had = p.treeV === 0 && (Object.keys(p.talents || {}).length > 0 || Object.values(p.ranks || {}).some((r) => r > 1));
    p.sk = {}; p.talents = {}; p.subSpent = 0; p.talentSeq = []; p.treeV = TREE_V;
    if (had) p.treeRefund = true; // (the page says so, once)
  }

  /**
   * (skills rework) Everything the subclass points level: the tree's talents, and its three passives (as entries of
   * the same shape: `row: 'passive'`, PASSIVE_MAX levels, open from their level).
   */
  subclassEntries() {
    const spec = SPECS[this.player.spec];
    if (!spec) return [];
    const book = BOOK[this.player.spec] || {};
    const pass = PASSIVE_SLOTS.filter((k) => book[k]).map((k) => ({ id: k, row: 'passive', max: PASSIVE_MAX, unlock: book[k].unlock, name: book[k].name, passive: true }));
    return [...spec.talents, ...pass];
  }

  /**
   * (1.98) Is this hero still to pass the Second Job's trial before choosing a subclass? Only out in the world, and
   * only on the job path: after the First Job (a hero made for a test, straight at a level, is not asked).
   */
  specNeedsTrial() {
    const p = this.player;
    return this.mode === 'explore' && !this.trial && !this.practice && !p.spec && !!p.job1 && !p.job2 && !!QUESTS[`job2_${this.cls}`];
  }

  chooseSpec(id) {
    const p = this.player;
    const spec = SPECS[id];
    if (!spec || spec.cls !== this.cls || p.spec || p.level < CONFIG.SPEC_LEVEL) return;
    if (this.specNeedsTrial()) return; // (1.98) the instructor's trial first
    if (p.path && p.path !== id) return; // (15 Dec) a character made for a path becomes that one
    p.spec = id;
    if (p.ap && !this.trial) this.apReplace(p); // (level 200) a subclass's own main stat: its AP placed for it, free
    { const keep = this.tree() ? new Set(treeFor(this.cls, null).map((t) => t.id)) : null; p.talents = keep ? Object.fromEntries(Object.entries(p.talents || {}).filter(([k]) => keep.has(k))) : {}; } // (14 Dec) the 1st Job's passives kept
    p.talentSeq = [];
    this.recalcStats();
    this.emit('spec', { id, name: spec.name });
    this.questEvent('spec', id);
  }

  /**
   * (14 Dec) Ko Ko: "during these dialog scenes, all the nearby mobs should be removed (to remove distractions)". A scene
   * begins: every foe near the hero (not a boss, not a friend's ally) is gone at once (its camp brings it back later, not
   * on top of you), and while it plays nothing reaches the hero; it ends when the scene does (or after two minutes).
   */
  /**
   * (2.4.2) Ko Ko: "when doing the fishing tutorial, players should have a status (doing tutorial status, just like in
   * cutscene status in ffxiv) that prevents enemies from attacking them". While a guided tutorial plays for a quest that
   * asks for one (QUESTS[id].tutor) and that quest is in hand, nothing reaches the hero and no enemy takes notice;
   * GUARD.max seconds a time (the page asks again while it plays), GUARD.total in all for each such quest, so it is
   * never a way to be untouchable.
   */
  tutorGuard(on) {
    const p = this.player;
    if (!on) { p.tutorT = 0; return; }
    const id = Object.keys(p.quests || {}).find((q) => QUESTS[q] && QUESTS[q].tutor && p.quests[q].s === 'active');
    if (!id) return;
    p.guardUsed = p.guardUsed || {};
    const left = GUARD.total - (p.guardUsed[id] || 0);
    if (left <= 0) return;
    const t = Math.min(GUARD.max, left);
    p.guardUsed[id] = (p.guardUsed[id] || 0) + t - Math.min(t, p.tutorT || 0);
    p.tutorT = t;
    const me = this.cur ? this.cur.pid : null;
    for (const e of this.enemies) if (e.aggro && !e.def.boss && (e.targetPid == null || e.targetPid === me)) e.aggro = false; // those already on to you lose interest
  }

  scene(on) {
    const p = this.player;
    if (!on) { p.sceneT = 0; return; }
    p.sceneT = SCENE.max;
    if (this.mode !== 'explore' || this.trial || !this.map || this.map.safe) return;
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.ally || e.def.boss || e.def.dummy || e.remnant || dist(e.x, e.z, p.x, p.z) > SCENE.clear) continue;
      e.dead = true; e.hp = 0; n++;
      this.removeTelegraph(e);
      for (const camp of this.camps) for (const slot of camp.slots) if (slot.id === e.id) { slot.id = null; slot.timer = slot.respawn; }
    }
    if (n) this.enemies = this.enemies.filter((e) => !e.dead);
  }

  /**
   * (2.4.2) Brush (sim/maps.js BRUSH), in place of the lookouts: a hero well inside it is hidden. No enemy notices one
   * hidden, those chasing lose sight and go home, and one hidden is chosen last (a boss is not fooled). A strike from it
   * gives the hero away for BRUSH.reveal seconds, so it is a place to catch a breath and read skills, not to fight from.
   */
  /**
   * (15 Dec) The Name Change Token used: the hero (one with no name of its own) takes `name`. Whether another character
   * already has it is the server's to check (game-server/accounts.mjs nameFree) before it calls this. True if done.
   */
  renameHero(name) {
    const p = this.player;
    name = String(name || '').trim().replace(/\s+/g, ' ');
    if (!(p.renameTok > 0) || p.charName || !NAME_RX.test(name) || isClassName(name)) return false;
    p.charName = name;
    p.renameTok = 0;
    this.emit('renamed', { name, pid: this.cur ? this.cur.pid : 0 });
    return true;
  }

  /** (2.4.2) The brush a hero standing at x, z is in (well inside it: one at its very edge is still seen), or null. */
  brushAt(x, z) {
    for (const o of this.obstacles) if (o.kind === 'brush' && dist(x, z, o.x, o.z) < o.r - BRUSH.inside) return o;
    return null;
  }

  /** (14 Dec) A Job Change Token's price: gold by level. */
  jobTokenCost() {
    return CONFIG.JOB_TOKEN_GOLD * Math.max(CONFIG.SPEC_LEVEL, this.player.level);
  }
  /** (14 Dec) Buy a Job Change Token from the instructor. */
  buyJobToken() {
    const p = this.player, cost = this.jobTokenCost();
    if (this.trial || !p.spec) return;
    if (p.gold < cost) return this.emit('cantAfford');
    p.gold -= cost;
    this.giveMisc('jobToken', 1);
    this.emit('jobTokenBought', { cost, have: p.misc.jobToken });
  }
  /**
   * (14 Dec) Ko Ko: swapping subclass "will cost a job change token which is bought for a good amount of gold (just like
   * maple) for explorer classes". Another path of the same class: the 1st Job's skills kept, the rest's points spent
   * again by job (Auto Assign) on the new path's skills, its Job Advancement carried over, AP placed for its stat.
   */
  changeSpec(id) {
    const p = this.player, spec = SPECS[id];
    if (this.trial || !spec || spec.cls !== this.cls || !p.spec || p.spec === id) return;
    if ((p.misc.jobToken || 0) < 1) return this.emit('jobTokenNeed', {});
    p.misc.jobToken--;
    const from = p.spec;
    const keep = this.tree() ? new Set(treeFor(this.cls, null).map((t) => t.id)) : null;
    if (keep) {
      p.talents = Object.fromEntries(Object.entries(p.talents || {}).filter(([k]) => keep.has(k)));
      p.sk = Object.fromEntries(Object.entries(p.sk || {}).filter(([k]) => keep.has(k)));
    } else p.talents = {};
    for (const k of SUB_SKILL_SLOTS) p.ranks[k] = 1;
    p.subSpent = 0;
    p.talentSeq = [];
    if (p.job && p.job[from]) p.job = Object.assign({}, p.job, { [id]: p.job[from] }); // its Job Advancement kept
    p.spec = id;
    if (p.path) p.path = id; // (15 Dec) its path now
    if (p.ap && !this.trial) this.apReplace(p);
    if (this.tree()) this.treeAuto();
    this.recalcStats();
    this.emit('spec', { id, name: spec.name, changed: true, from: SPECS[from].name });
    this.questEvent('spec', id);
  }

  /** Why a talent cannot be learned right now, or '' if it can. */
  talentBlock(id) {
    const p = this.player;
    const spec = SPECS[p.spec];
    const t = spec && this.subclassEntries().find((x) => x.id === id);
    if (!t) return 'not in your tree';
    if ((p.talents[id] || 0) >= t.max) return 'max';
    if (t.row === 'passive') { if (p.level < t.unlock) return `opens at level ${t.unlock}`; }
    else if (this.treeSpent() < ROW_NEED[t.row]) return `needs ${ROW_NEED[t.row]} points spent`;
    if (this.talentPoints() <= 0) return 'no points';
    return '';
  }

  learnTalent(id, quiet = false) {
    if (this.talentBlock(id)) return false;
    const p = this.player;
    p.talents[id] = (p.talents[id] || 0) + 1;
    // remember the build (the longest one spent in this subclass)
    p.talentSeq.push(id);
    const kept = p.talentBuilds[p.spec];
    if (!kept || p.talentSeq.length >= kept.length) p.talentBuilds[p.spec] = p.talentSeq.slice();
    if (!quiet) {
      this.recalcStats();
      this.emit('talent', { id, rank: p.talents[id] });
    }
    return true;
  }

  /**
   * Spend every free talent point at once (0.37.2): your last build in this subclass, in the
   * order you spent it; past that (or with none), the deepest row open first, evening out ranks.
   */
  autoTalents() {
    const p = this.player;
    const spec = SPECS[p.spec];
    if (!spec || this.talentPoints() <= 0) return;
    const before = this.talentsSpent();
    const plan = (p.talentBuilds[p.spec] || []).slice();
    // replay the remembered build, skipping ranks already held
    const held = Object.assign({}, p.talents);
    for (const id of plan) {
      if (this.talentPoints() <= 0) break;
      if (held[id] > 0) {
        held[id]--;
        continue;
      }
      this.learnTalent(id, true);
    }
    // (skills rework) then the subclass's own skills, evened out (a level each, the lowest first)
    const subBefore = p.subSpent || 0;
    for (let guard = 0; guard < 100 && this.talentPoints() > 0; guard++) {
      const open = SUB_SKILL_SLOTS.filter((k) => this.kit[k] && !this.kit[k].passive && this.abilityUnlocked(k) && (p.ranks[k] || 1) < CONFIG.MAX_RANK);
      if (!open.length) break;
      open.sort((a, b) => (p.ranks[a] || 1) - (p.ranks[b] || 1));
      this.rankUp(open[0], 1);
    }
    const ROW = { capstone: 3, major: 2, passive: 2, minor: 1 };
    while (this.talentPoints() > 0) {
      const open = this.subclassEntries().filter((t) => !this.talentBlock(t.id));
      if (!open.length) break;
      open.sort((a, b) => ROW[b.row] - ROW[a.row] || (p.talents[a.id] || 0) / a.max - (p.talents[b.id] || 0) / b.max);
      this.learnTalent(open[0].id, true);
    }
    const n = this.talentsSpent() - before + (p.subSpent || 0) - subBefore;
    if (n > 0) {
      this.recalcStats();
      this.emit('talentsAuto', { n, remembered: plan.length > 0 });
    }
  }

  respecCost() {
    return CONFIG.RESPEC_GOLD * this.player.level;
  }

  /** Forget the subclass and every talent, for gold. The points come back. */
  /**
   * (1.74.12) A hero who is fighting in a portal is not taking it. A recoil (Chain Shot, Send Off), a dash or a knock
   * would carry a hero back into the portal they had just come in by (heroes arrive a few steps from it, and the fight
   * comes to them), and a cast there sent them to the last map in the middle of it. The portal's moment counts only
   * while you stand: not while sliding, casting or swinging. Walking in to get away still takes you, as before.
   */
  portalBusy(p) {
    return !!(p && (p.dash || p.casting || (p.castLock || 0) > 0 || (p.atkWind || 0) > 0));
  }

  /**
   * (1.74.14) One rule for every place that acts when stood on (a portal, a waystone's window, a crossing): its moment
   * (PORTAL_TIME) counts only while the hero stands (portalBusy), and a recoil that slides them onto it disarms it until
   * they step off and back on (1.74.13). armed and timer name this world's fields for it. True when the moment is full.
   */
  standOn(p, armed, timer, dt) {
    if (p.dash && p.dash.slot === 'recoil') { this[armed] = false; this[timer] = 0; return false; }
    this[timer] = this.portalBusy(p) ? 0 : (this[timer] || 0) + dt;
    return this[timer] >= CONFIG.PORTAL_TIME;
  }

  respec() {
    const p = this.player;
    if (!p.spec) return;
    if (p.gold < this.respecCost()) {
      this.emit('cantAfford');
      return;
    }
    p.gold -= this.respecCost();
    const keep = this.tree() ? new Set(treeFor(this.cls, null).map((t) => t.id)) : null; // (skills rework) the 1st Job tab is the class's: it stays
    p.spec = null;
    if (keep) {
      p.talents = Object.fromEntries(Object.entries(p.talents || {}).filter(([k]) => keep.has(k)));
      p.sk = Object.fromEntries(Object.entries(p.sk || {}).filter(([k]) => keep.has(k)));
    } else p.talents = {};
    for (const k of SUB_SKILL_SLOTS) p.ranks[k] = 1; // (skills rework) the subclass's skills' levels come back as points too
    p.subSpent = 0;
    this.recalcStats();
    this.emit('respec');
  }

  // =========================================================================
  // Treasure chests (0.23): a few lie around every map out in the world. Most hold
  // a little gold and gear, some are gilded, and a rare radiant one can hold an Immortal.
  // An opened chest comes back somewhere else on the map a few minutes later.
  // =========================================================================
  placeChests() {
    const kept = this.instanced() ? null : this.chestMaps[this.map.id];
    if (kept) {
      this.chests = kept.chests;
      this.chestRefill = kept.refill;
      return;
    }
    this.chests = [];
    this.chestRefill = [];
    if (this.mode !== 'explore' || this.map.safe || this.trial || !this.map.portals || !this.map.portals.length) return;
    const rng = this.streamRng('chest', this.chestCount);
    const n = CONFIG.CHESTS_PER_MAP + (rng() < 0.5 ? 1 : 0) + (this.map.chestSpots ? this.map.chestSpots.length : 0);
    for (let i = 0; i < n; i++) this.addChest();
  }

  addChest() {
    const rng = this.streamRng('chest', ++this.chestCount); // its own dice: chests never change any other roll
    const map = this.map;
    // (0.64) a road map's shrines each keep a chest at the end of their side path, and fill it first
    const spot = (map.chestSpots || []).find((c) => !this.chests.some((o) => dist(o.x, o.z, c.x, c.z) < 3));
    if (spot) {
      const chest = { id: this.nextId++, x: spot.x, z: spot.z, tier: rng() < 0.4 ? 'radiant' : 'gilded', level: Math.max(1, (map.level || 1) + (map.levelSpan || 0)), seed: Math.floor(rng() * 1e9) };
      this.chests.push(chest);
      return chest;
    }
    for (let tries = 0; tries < 80; tries++) {
      const a = rng() * TAU;
      const r = 6 + Math.sqrt(rng()) * (this.radius - 10);
      const x = dCos(a) * r, z = dSin(a) * r;
      const probe = { x, z };
      if (this.pushOut(probe, 1.1)) continue; // inside or touching a tree, rock or house
      if (inLandWater(map, x, z, 1.2)) continue; // (1.85) Ko Ko: "I also see chests spawning on lakes": never in a pond, ice or a hole into the stars
      if (map.portals.some((g) => dist(g.x, g.z, x, z) < 8)) continue;
      if (this.chests.some((c) => dist(c.x, c.z, x, z) < 12)) continue;
      if (this.heroes.some((h) => dist(h.player.x, h.player.z, x, z) < 8)) continue; // never appear right under you
      const roll = rng();
      const tier = roll < CONFIG.CHEST_RADIANT ? 'radiant' : roll < CONFIG.CHEST_RADIANT + CONFIG.CHEST_GILDED ? 'gilded' : 'wooden';
      // Deeper into the map (further from the entrance) means stronger gear, like the enemies there.
      const depth = Math.min(1, dist(x, z, map.portals[0].x, map.portals[0].z) / (2 * this.radius - 12));
      const level = Math.max(1, (map.level || 1) + Math.round((map.levelSpan || 0) * depth));
      const chest = { id: this.nextId++, x, z, tier, level, seed: Math.floor(rng() * 1e9) };
      this.chests.push(chest);
      return chest;
    }
    return null;
  }

  // =========================================================================
  // After The Unmade (0.26): world tiers, elites, Echo Rifts, Wishborne
  // =========================================================================
  /**
   * How strong the place the party stands in is (1 to 5: sim/maps.js mapTier), or Nightmare. (1.89) World Tiers are
   * gone as a choice: the map says, the same for everyone on it. Nightmare is the one thing still chosen (a hero's
   * own, fought alone): with it on, everywhere is Nightmare, as it was.
   */
  worldTier() {
    if (this.syncTier) return this.syncTier; // a joiner's copy: the host says
    if (this.tierOverride) return this.tierOverride; // (tests and tools: every map at this strength)
    // On the server, a town is shared with strangers: there each hero's own Nightmare choice is theirs (it shows on
    // their Waygate); out on a map a copy's first hero says, and Nightmare is only for a hero alone.
    const own = this.travelHook && this.map && this.map.safe;
    const lead = !own && this.heroes && this.heroes[0] ? this.heroes[0].player : this.player;
    if (lead && lead.worldTier === NIGHTMARE_TIER && (own || !(this.heroes && this.heroes.length > 1))) return NIGHTMARE_TIER;
    // the Deep (0.54) and Caelum (0.64) are built on 5
    if (this.depthNow() || (this.mode === 'explore' && this.map && CAELUM.maps[this.map.id])) return MAX_TIER;
    if (this.delve) return Math.max(mapTier('asterfell'), this.delve.tier || 1); // (1.89) a palace delve pays as the strength it was entered at
    return this.mode === 'explore' && this.map ? mapTier(this.map.id) : 1;
  }
  /**
   * (1.92) Where the Waygate and the waystones reach, out on the road: the towns (Haven, and each region's once the
   * hero has walked into it). Everything else is walked to, so players cross each other's paths. Ko Ko: "Yes that is
   * fine" (the redesign doc: "the Waygate reaches only towns once every region has one"). `friend`: the server sending
   * a hero to a party member (never a player's own word). CONFIG.WAY_TOWNS false: anywhere walked into, as it was
   * (the test bots and tools).
   */
  wayReaches(to, friend = false) {
    if (!CONFIG.WAY_TOWNS || friend) return true;
    return isTown(to);
  }
  /** (1.89) Has this hero opened what lies past The Unmade (Asterfell, the Wilds, the Breaches)? Once it has fallen. */
  northOpen(p = this.player) {
    return !!(p && ((p.bossKills && p.bossKills.boss3 > 0) || (p.tierMax || 1) >= 2));
  }
  /** (1.89) How far past The Unmade the acting hero has come, 1 to 5 (endgame.js reachOf): what gates the rarer finds. */
  heroReach(p = this.player) {
    return reachOf(p);
  }
  /** (1.89) The hardest palace delve this hero may enter: one past the hardest cleared (2 at first; a hero from before keeps theirs). */
  delveMax(p = this.player) {
    return Math.min(MAX_TIER, Math.max(2, Math.min(MAX_TIER, p.tierMax || 1), (p.delveBest || 0) + 1));
  }

  /**
   * The Depth this map is at (0.54): a Primordial's own domain is always its Depth; any other map out in
   * the world is at the Depth the party's leader has chosen, if they may be there; 0 is the world above.
   */
  depthNow() {
    if (this.mode !== 'explore' || this.trial || !this.map || this.map.safe || this.map.id === 'rift') return 0;
    if (this.map.deep) return this.map.deep;
    if (CAELUM.maps[this.map.id]) return 0; // Caelum (0.64) is its own place, whatever Depth is chosen in Haven
    if (this.syncDepth != null) return this.syncDepth;
    return 0; // (1.9.25) a Depth is its domain alone; chosen Depths no longer turn every map into one
  }

  /**
   * May this hero go down to Depth d? Level 100, and its story quest done (kept through rebirth). (0.57.6)
   * The first Depth also opens in the main story: from taking The Breath Below, in any life.
   */
  depthOpen(p, d) {
    if (!DEEP.depths[d] || p.level < DEEP.level) return false;
    if (((p.rebirth && p.rebirth.deepMax) || 0) >= d) return true;
    if (this.acctDeep(p) >= d) return true; // (0.70.4) as deep as any class of the account has gone
    return d === DEPTH_FIRST && !!((p.quests && p.quests.breath) || (p.rebirth && p.rebirth.gifts && p.rebirth.gifts.breath));
  }

  /** (0.57.6) Has the Deep opened to this hero at all (in the story, or by Act III)? */
  deepKnown(p = this.player) {
    return ((p.rebirth && p.rebirth.deepMax) || 0) > 0 || this.depthOpen(p, DEPTH_FIRST) || !!(p.quests && p.quests.breath);
  }

  /** This hero's Ember (0.54). */
  ember(p = this.player) {
    // (14 Dec) Resonance, from the hero's Sigils (sim/sigils.js), in Ember's place: what each Depth asks. (Ember came from
    // level and rebirths before; the daily missions in each area grow it now.)
    return resonance(p && p.sig);
  }

  /** (0.63) Mastery: the account's Primordials beaten class by class, Animus, the Ember head start. */
  mastery(p = this.player) {
    return masteryFor(p.lives, this.cls, p.rebirth);
  }

  /** Spawn a camp's enemy, at the world tier's level and strength (or the rift's), maybe as an elite. */
  spawnCamp(slot, camp) {
    const rift = this.map.id === 'rift' && this.rift ? this.rift : null;
    const tier = rift ? 1 : this.worldTier();
    // (1.9.25) Nightmare is World Tier VI: everything there is at its numbers (the tier does it, below)
    const nmOn = false;
    let at = camp.def;
    if (rift) at = Object.assign({}, camp.def, { level: Math.max(1, this.heroes[0].player.level) });
    const onClimb = !rift && this.map && placed200(this.map.id); // (level 200) at its own level (levels200.js)
    if (!rift && !onClimb && (tier >= 2 || nmOn)) at = Object.assign({}, camp.def, { level: CONFIG.ENDGAME_LEVEL });
    const e = this.spawnEnemy(slot.type, at);
    let hp = 1, dmg = 1, exp = 1;
    if (rift) {
      const sc = riftScale(rift.tier);
      hp = sc.hp;
      dmg = sc.dmg;
      exp = 1 + 0.08 * (rift.tier - 1);
      slot.respawn = 1e9; // nothing comes back in a rift
    } else if (onClimb) {
      exp = climbExp(e.level) * areaExp(this.map.id); // (level 200) its level makes it strong; this keeps a level a fair number of kills
    } else if (tier >= 2 || nmOn) {
      const tt = nmOn ? MAX_TIER : tier;
      hp = TIERS[tt].hp;
      dmg = TIERS[tt].dmg;
      exp = TIERS[tier].exp;
    }
    // (1.7) Chapter 2: Lacuna is for heroes in Eternal gear (tuned for Eternal level 10 in every slot)
    const LM = !rift && this.map && MAPS[this.map.id] && MAPS[this.map.id].power;
    if (LM) {
      const k = this.lacunaFoeScale(); // (1.8) matched to the hero's strength there
      hp *= LM.hp * k.hp;
      dmg *= LM.dmg * k.dmg;
    }
    const depth = rift ? 0 : this.depthNow();
    if (depth) {
      // The Deep (0.54): tier V times the Depth's own, and an Ember requirement on everything
      const D = DEEP.depths[depth];
      hp *= D.hp;
      dmg *= D.dmg;
      exp *= D.exp;
      e.ember = D.ember;
      e.depth = depth;
    }
    const C = !rift && CAELUM.maps[this.map.id];
    if (C) {
      // Caelum (0.64): tier V times the map's own; no Ember, an Animus instead (see hitPlayer)
      hp *= C.hp * CAELUM.hard.hp; // (0.70) and harder again, now that borrowed skills are earned before it
      hp *= CAELUM.tone; // (level 200) a twelfth: it was sized for Eternal gear a thousand times an Immortal set
      if (e.def.boss && e.def.granted) {
        hp *= CAELUM.bossHp; // (0.71) a hundred lives deep
        e.bars = CAELUM.bossBars;
      }
      dmg *= C.dmg * CAELUM.hard.dmg; dmg *= CAELUM.toneDmg; // (level 200)
      exp *= C.exp;
      e.animusNeed = C.animus;
    }
    // (0.65) Faster from world tier II up, and faster again in the Deep and Caelum (endgame.js TIERS pace)
    if (!rift) {
      const Tp = TIERS[tier];
      const zone = depth ? DEEP.depths[depth] : C || null;
      this.setPace(e, Tp.pace * ((zone && zone.pace) || 1), Tp.tempo * ((zone && zone.pace) || 1), Tp.move);
      if (zone && zone.loot) e.lootMult = zone.loot; // ...and paid for it
    }
    const T = TIERS[tier];
    const chance = (rift ? 0.1 : tier >= 2 || (this.map.level || 0) >= ELITE_FROM_LEVEL ? T.elite : 0) + (this.map.wilds ? WILDS.elite : 0);
    if (!e.def.boss && (camp.def.elite || this.rng() < chance)) this.makeElite(e, rift ? Math.min(3, 1 + Math.floor(rift.tier / 8)) : T.affixes); // (0.64) a camp's captain is always one
    if (!rift && !this.trial) {
      // Exploration surprises (0.29): now and then a named Rare; a boss you know well may come back as its Remnant.
      if (!e.def.boss && !this.enemies.some((o) => o.rare && !o.dead)) {
        const r = this.streamRng('rare', this.surpriseN++);
        if (r() < RARE.chance * (this.map.wilds ? WILDS.storied : 1)) this.makeRare(e, r, Math.max(RARE.affixes, tier >= 2 || (this.map.level || 0) >= ELITE_FROM_LEVEL ? T.affixes : 0));
      } else if (e.def.boss && BOSS_LOOT[e.type] && (this.heroes[0].player.bossKills[e.type] || 0) >= REMNANT.after) {
        const r = this.streamRng('remnant', this.surpriseN++);
        if (r() < REMNANT.chance) this.makeRemnant(e);
      }
    }
    if (onClimb) { const P = climbPower(this.map.id); hp *= P.hp; dmg *= P.dmg; } // (level 200) the Far Lands' and Lacuna's acts' own strength
    if (onClimb && e.def.boss) { hp *= BOSS_FIT[e.type] || 1; dmg *= bossDmgFix(this.map.id); } // (level 200) each boss on the climb asks for the hero expected there
    e.maxHp = e.hp = Math.round(e.maxHp * hp);
    if (e.roadBoss) {
      // (1.27) a road boss: never more than about a minute's fight for a hero in the stage's expected gear
      const cap = this.roadBossCap(e.level) * (e.remnant ? CONFIG.ROAD_BOSS_CAP.remnant : 1);
      if (e.maxHp > cap) e.maxHp = e.hp = Math.round(cap);
    }
    e.dmgMult *= dmg;
    if (LM) { e.campHp = hp; e.campDmg = dmg; } // (1.8.6) so what it calls to its side in Lacuna is a real threat too
    if (!e.def.boss && tier === NIGHTMARE_TIER && !rift && !this.trial && !LM) {
      // (1.9.28) everything on Nightmare rises with the strongest hero there: past what a Nightmare hero is expected
      // to hit for, health climbs steeply, and its blows follow the hero's health
      // (1.9.31) and its health: at least a few seconds of the hero's own damage on such things (measured), never a
      // one-shot; past that, the tier's five times V (the old steep match made them walls for an Eternal hero)
      const pm = this.breachMatch(NIGHTMARE_TIER);
      this.nmSizeMob(e);
      e.dmgMult *= pm.dmg;
    }
    if (e.def.boss && !e.hpBars && Object.values(DEEP.depths).some((D) => D.primordial === e.type)) e.hpBars = PRIMORDIAL_BARS; // (1.9.30) so the bar moves
    if (e.def.boss && tier === NIGHTMARE_TIER && !rift && !this.trial) {
      // (1.9) Nightmare: it fights dirty, and its first Nightmare fall is a sticker (if it has one). (1.9.25) Its
      // strength is the tier's (five times V's, everything); like a Breach it is matched to the strongest hero there
      // (Lacuna's bosses already are), and it pays double
      e.nightmare = true;
      // (1.9.30) its health: a share of the Zenith's, the same for everyone (a stronger hero kills it faster), in a
      // hundred bars; its blows still follow the hero's health
      // (1.9.31) its health: its fight length at the hero's measured damage a second on bosses (5 to 10 minutes,
      // every class); never measured, it takes the hero's measure first (nmCalibrate) and can't fall meanwhile
      const h0 = this.heroes[0], P = h0.player, F = NIGHTMARE_FIGHT;
      e.nmFight = F[this.nmKind(e)] * this.nmStepRoom(P); // (1.9.41) its health has room for your Dimension Steps too
      e.nmBaseHp = Math.max(1, e.maxHp * (TIERS[MAX_TIER].hp / TIERS[NIGHTMARE_TIER].hp)); // (1.9.34) what it has on tier V, for its difficulty
      // (1.17) the rank wager: ranks you chose above your measure (each a tenth of a power of ten more health,
      // harder blows, and more Wishglass when it falls)
      e.nmWager = Math.max(0, Math.min(NM_WAGER.max, P.nmWager || 0));
      e.nmWagerHp = dExp((e.nmWager / 10) * 2.302585092994046); // (10 to the wager over ten)
      if (e.nmWager > 0) e.dmgMult *= 1 + NM_WAGER.dmg * e.nmWager;
      if (P.bossDps > 0) {
        e.nmMeasured = (P.bossDps * e.nmFight) / e.nmBaseHp; // (1.17) its rank by your measure alone, for the crest
        e.maxHp = e.hp = Math.round(P.bossDps * e.nmFight * e.nmWagerHp);
        e.nmMult = e.maxHp / e.nmBaseHp; // (1.9.34) how many times its tier V health: shown on its bar
      } else {
        e.nmCalib = { t: 0, dealt: 0, last: -1 };
        e.nmMeasuring = true; // (1.9.34) shown on its bar while it takes your measure
        e.maxHp = e.hp = Math.round(Math.max(this.nmDpsGuess(P), P.dps || 0) * 1000 * e.nmFight); // more than it can lose before it knows
      }
      e.hpBars = F.bars;
      e.nmOwner = h0.pid; // fought alone (it only rises with nobody else here: see worldTier)
      e.nmDealt = 0;
      const pm = LM ? { hp: 1, dmg: 1 } : this.breachMatch(NIGHTMARE_TIER);
      e.dmgMult *= pm.dmg;
      e.lootMult = (e.lootMult || 1) * CONFIG.NIGHTMARE.loot;
    }
    e.expValue *= exp;
    e.goldValue = Math.round(e.goldValue * exp * (e.bars ? CAELUM.bossLoot.gold : 1)); // (0.71.1) a Granted pays for its hundred bars
    if (e.elite && e.elite.includes('shielded')) e.shield = e.maxShield = Math.round(e.maxHp * 0.4);
    else if (e.def.shield) e.shield = e.maxShield = Math.round(e.maxHp * e.def.shield); // Court Guards (0.39)
    return e;
  }

  /** (0.65) How quickly an enemy attacks: `pace` scales wind-ups (never under 0.3 s), `tempo` the rest between attacks, `move` its speed. */
  setPace(e, pace = 1, tempo = 1, move = 1) {
    e.pace = (e.pace || 1) * pace;
    e.tempo = (e.tempo || 1) * tempo;
    e.move = (e.move || 1) * move;
  }

  /** A named Rare: an elite with two modifiers, far tougher, far better paid. */
  makeRare(e, r, affixes = RARE.affixes) {
    if (e.elite) {
      // Already an elite: top its modifiers up (a Rare never has fewer than an elite of its tier).
      const pool = AFFIX_IDS.filter((a) => !e.elite.includes(a));
      while (e.elite.length < affixes && pool.length) e.elite.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
      e.swift = e.elite.includes('swift');
    }
    if (!e.elite) {
      const pool = AFFIX_IDS.slice();
      e.elite = [];
      for (let i = 0; i < affixes && pool.length; i++) e.elite.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
      e.swift = e.elite.includes('swift');
      e.maxHp = e.hp = Math.round(e.maxHp * RARE.hp);
      e.dmgMult *= RARE.dmg;
      e.expValue *= RARE.reward;
      e.goldValue = Math.round(e.goldValue * RARE.reward);
      e.radius *= RARE.scale;
    } else {
      e.maxHp = e.hp = Math.round(e.maxHp * (RARE.hp / ELITE.hp));
      e.dmgMult *= RARE.dmg / ELITE.dmg;
      e.expValue *= RARE.reward / ELITE.reward;
      e.goldValue = Math.round(e.goldValue * (RARE.reward / ELITE.reward));
      e.radius *= RARE.scale / 1.12;
    }
    e.rare = rareName(r);
    this.emit('rareSpawn', { id: e.id, name: e.rare, map: this.map.name, x: e.x, z: e.z });
  }

  /** A Remnant: the boss again, tougher, with one new attack (stepDoom) and a set piece to drop. */
  makeRemnant(e) {
    e.remnant = true;
    e.maxHp = e.hp = Math.round(e.maxHp * REMNANT.hp);
    e.dmgMult *= REMNANT.dmg;
    e.expValue *= REMNANT.reward;
    e.goldValue = Math.round(e.goldValue * REMNANT.reward);
    e.remnantT = e.type === 'boss' ? REMNANT.shades.first : e.type === 'boss2' ? REMNANT.pools.first : e.type === 'boss3' ? REMNANT.stars.first : REMNANT.first;
    this.emit('remnantRise', { id: e.id, name: remnantName(e.def), attack: REMNANT.attack[e.type] || 'Echo', map: this.map.name, x: e.x, z: e.z });
  }

  /** The Wishthief: hides on a map; bolts when someone comes near or hits it, and gets away in the end. */
  spawnThief() {
    if (this.map && MAPS[this.map.id] && MAPS[this.map.id].lairOf) return null; // (1.38) a boss's room has the boss in it and nothing else
    if (this.mode !== 'explore' || this.trial || this.map.safe || this.instanced() || !this.map.portals || !this.map.portals.length) return null;
    if (this.enemies.some((o) => o.def.thief && !o.dead)) return null;
    const r = this.streamRng('thief', this.surpriseN++);
    const lead = this.heroes[0].player;
    const tier = this.worldTier();
    let x = 0, z = 0;
    for (let i = 0; i < 20; i++) {
      const a = r() * TAU, d = 16 + r() * 8;
      const c = this.clampToArena(lead.x + dCos(a) * d, lead.z + dSin(a) * d, 1);
      x = c.x;
      z = c.z;
      if (!this.obstacles.some((o) => dist(o.x, o.z, x, z) < (o.r || 1) + 1)) break;
    }
    const level = tier >= 2 ? CONFIG.ENDGAME_LEVEL : Math.max(1, (this.map.level || 1) + Math.round((this.map.levelSpan || 0) * 0.5));
    const e = this.spawnEnemy('wishthief', { x, z, level });
    e.x = e.px = x;
    e.z = e.pz = z;
    e.state = 'recover';
    e.t = 0;
    e.maxHp = e.hp = Math.round(e.maxHp * THIEF.hp * (tier >= 2 ? 1 + (TIERS[tier].hp - 1) * 0.5 : 1));
    e.goldValue = Math.round(e.goldValue * 8);
    e.home = null;
    e.fleeing = false;
    e.coinAcc = 0;
    this.emit('thiefSpawn', { id: e.id, map: this.map.name, x, z });
    return e;
  }

  /** The Wishthief runs from whoever is nearest, along the edge when it has to. */
  stepThief(e, dt) {
    let h = null, hd = 1e9;
    for (const x of this.heroes) {
      if (x.player.dead) continue;
      const d = dist(x.player.x, x.player.z, e.x, e.z);
      if (d < hd) {
        hd = d;
        h = x.player;
      }
    }
    if (!e.fleeing) {
      if (!h || (hd > THIEF.near && e.hp >= e.maxHp)) return;
      e.fleeing = true;
      e.lifeT = THIEF.life;
      this.emit('thiefFlee', { id: e.id, x: e.x, z: e.z });
    }
    e.lifeT -= dt;
    e.thiefK = Math.max(0, Math.round((e.lifeT / THIEF.life) * 100) / 100); // (1.85) how long it has left to get away, shown under it
    // (1.85) Ko Ko: "the wire-gut from the early side quest and some elites only runs away (a bit weird not sure if its a
    // bug)". A quest's thief runs, but once you have taken half its health it is cornered: it turns and fights you for
    // what it took (a Wishthief, which has no blows, keeps running and spilling gold)
    if (e.qThief && e.hp <= e.maxHp * THIEF.corner && (e.def.attacks || []).some((a) => a.name !== 'none')) {
      e.cornered = true;
      e.fleeing = false;
      e.panting = false;
      e.thiefK = null;
      e.aggro = true;
      e.state = 'recover';
      e.t = 0.6;
      e.atkCd = 0.4;
      this.emit('thiefCornered', { id: e.id, x: e.x, z: e.z, name: e.rare || e.def.name });
      return;
    }
    if (e.lifeT <= 0) {
      e.dead = true;
      e.escaped = true;
      if (e.qThief) this.twistEscaped(e); // (1.80) a quest's thief: it comes back
      else this.emit('thiefEscape', { id: e.id, x: e.x, z: e.z });
      return;
    }
    if (e.state === 'stunned') {
      e.stunT -= dt;
      if (e.stunT <= 0) e.state = 'recover';
      return;
    }
    if (!h) return;
    // Runs, stumbles to catch its breath, runs again.
    e.runT = (e.runT ?? THIEF.run) - dt;
    if (e.runT < 0) {
      if (e.runT > -THIEF.stumble) {
        if (!e.panting) this.emit('thiefStumble', { id: e.id, x: e.x, z: e.z });
        e.panting = true;
        e.moving = false;
        return;
      }
      e.runT = THIEF.run;
    }
    e.panting = false;
    let a = dAtan2(e.z - h.z, e.x - h.x);
    if (dHypot(e.x, e.z) > this.radius - 7) {
      // Near the edge: run along it instead of into it (whichever way is closer to straight away).
      const out = dAtan2(e.z, e.x);
      const t1 = out + Math.PI / 2, t2 = out - Math.PI / 2;
      a = Math.abs(angDiff(t1, a)) < Math.abs(angDiff(t2, a)) ? t1 : t2;
    }
    const speed = THIEF.speed * h.stats.ms * (e.slowT > 0 ? 1 - (e.slow || 0) : 1);
    e.x += dCos(a) * speed * dt;
    e.z += dSin(a) * speed * dt;
    e.facing = a;
    e.moving = true;
  }

  /** Rerolling (0.43): a fresh number for one line of an equipped item, the same stat, for gold and scrap. */
  /**
   * (gear rework) Roll a worn piece's flames again: Recasting Sand (tiers 1 to 6, boss gear two up) or Starfire (2 to
   * 7). Every line is new; the piece's colour follows its flame score. MapleStory's Rebirth Flames.
   */
  flamePiece(slot, how = 'sand') {
    const p = this.player;
    const item = p.equipped[slot];
    if (!item || item.rv !== 5 || item.starter || this.trial) return;
    { const why = flameBlock(item, how); if (why) return this.emit('potNo', { why }); } // (14 Dec) Sand: gear of 150 and below
    const cost = flameCost(item, how);
    if (cost.sand && (p.misc.sand || 0) < cost.sand) return this.emit('needSand', { need: cost.sand, have: p.misc.sand || 0 });
    if (cost.starfire && (p.misc.starfire || 0) < cost.starfire) return this.emit('needStarfire', { need: cost.starfire, have: p.misc.starfire || 0 });
    if (cost.sand) p.misc.sand -= cost.sand;
    if (cost.starfire) p.misc.starfire -= cost.starfire;
    const from = item.rarity, before = item.flames.map((f) => ({ ...f }));
    item.flames = rollFlames(this.rng, item, how);
    refreshPiece(item);
    this.recalcStats();
    this.emit('flamed', { slot, name: item.name, how, from, rarity: item.rarity, before, flames: item.flames, tier: item.tier });
  }

  rerollLine(slot, key, essence = false, quiet = false) {
    const p = this.player;
    const item = p.equipped[slot];
    if (item && item.rv === 5) return false; // (gear rework) a piece of the new model has flames, rolled whole (flamePiece)
    if (!item || !(key in item.stats)) return false;
    // (1.90) Recasting Sand: every reroll takes some, more for rarer gear (on top of the gold and scrap, or the Essence)
    const sand = this.trial ? 0 : sandCost(item);
    if ((p.misc.sand || 0) < sand) {
      if (!quiet) this.emit('needSand', { need: sand, have: p.misc.sand || 0 });
      return false;
    }
    if (essence) {
      // Echoes (0.53): a reroll for Echo Essence instead of gold and scrap
      if (!p.rebirth || p.rebirth.essence < ECHOES.reroll) return quiet ? false : this.emit('cantAfford');
      p.rebirth.essence -= ECHOES.reroll;
    } else {
      const cost = rerollCost(item);
      if (p.gold < cost.gold || p.scrap < cost.scrap) {
        if (!quiet) this.emit('cantAfford');
        return false;
      }
      p.gold -= cost.gold;
      p.scrap -= cost.scrap;
    }
    if (sand) p.misc.sand -= sand;
    const from = item.stats[key];
    item.stats[key] = rollLine(key, item, this.rng);
    item.rerolls = (item.rerolls || 0) + 1;
    // (0.62) pity: the 30th reroll without an Immortal-tier line lands one
    const top = topTier(item); // (0.75.3) on Eternal gear the pity is for an Eternal-tier line
    let pity = false;
    if (lineTier(item, key) >= top) item.pity = 0;
    else if ((item.pity = (item.pity || 0) + 1) >= REROLL_PITY) {
      item.stats[key] = immortalLine(key, item, this.rng);
      item.pity = 0;
      pity = true;
    }
    if (quiet) return true; // (0.81.6) the auto-roller tells it all at once
    this.recalcStats();
    this.emit('rerolled', { slot, key, from, value: item.stats[key], tier: lineTier(item, key), name: item.name, pity });
    return true;
  }

  /**
   * (0.81.6) The auto-roller, once a class on the account has beaten the Quiet: reroll the chosen lines of
   * one equipped piece until each is at least the tier asked for, or the rerolls allowed (at most
   * AUTO_ROLL_MAX), or the gold and scrap (or Echo Essence), run out. A line already there is never touched.
   * `targets`: { statKey: tier } with tier a rarity index (3 Epic ... 6 Immortal, 7 Eternal on Eternal gear).
   */
  autoRoll(slot, targets, max, essence = false) {
    const p = this.player;
    const item = p.equipped[slot];
    if (!item || !targets || typeof targets !== 'object') return;
    if (!this.autoRollOpen()) return this.emit('autoRollShut');
    const top = topTier(item);
    const want = {};
    for (const k of Object.keys(item.stats)) {
      const t = Math.floor(Number(targets[k]));
      if (Number.isFinite(t) && t >= 1) want[k] = Math.min(top, t);
    }
    if (!Object.keys(want).length) return;
    max = Math.max(1, Math.min(AUTO_ROLL_MAX, Math.floor(Number(max)) || 50));
    const before = {};
    for (const k in want) before[k] = { tier: lineTier(item, k), value: item.stats[k] };
    const g0 = p.gold, s0 = p.scrap, e0 = p.rebirth ? p.rebirth.essence : 0, sand0 = p.misc.sand || 0;
    let rolls = 0, why = 'done';
    for (;;) {
      const k = Object.keys(want).find((x) => lineTier(item, x) < want[x] && rollQuality(item, x) < 1);
      if (!k) break;
      if (rolls >= max) {
        why = 'limit';
        break;
      }
      if (!this.rerollLine(slot, k, essence, true)) {
        why = (p.misc.sand || 0) < sandCost(item) && !this.trial ? 'sand' : 'funds'; // (1.90) it stops when the Sand runs out
        break;
      }
      rolls++;
    }
    if (rolls) this.recalcStats();
    const lines = Object.keys(want).map((k) => ({ key: k, from: before[k].value, to: item.stats[k], fromTier: before[k].tier, tier: lineTier(item, k), want: want[k] }));
    this.emit('autoRolled', { slot, name: item.name, rolls, why, gold: g0 - p.gold, scrap: s0 - p.scrap, essence: e0 - (p.rebirth ? p.rebirth.essence : 0), sand: sand0 - (p.misc.sand || 0), lines });
  }
  /** (0.81.6) The auto-roller opens with the first class on the account to beat the Quiet. */
  autoRollOpen(p = this.player) {
    return !this.trial && this.mastery(p).mastered.length > 0;
  }

  /** Reforging (0.29 enchanting; 0.43: you choose the stat): turn one bonus stat into another, for gold and Wishdust. */
  enchantItem(slot, key, to) {
    const p = this.player;
    const item = p.equipped[slot];
    if (item && item.rv === 5) return; // (gear rework) no reforging: flames are rolled whole
    if (!item || !enchantable(item).includes(key)) return;
    const pool = reforgeChoices(item);
    if (!pool.includes(to)) return;
    const cost = enchantCost(item);
    if (p.gold < cost.gold || p.dust < cost.dust) {
      this.emit('cantAfford');
      return;
    }
    p.gold -= cost.gold;
    p.dust -= cost.dust;
    const next = to;
    const value = rollBonusStat(next, item, this.rng);
    const stats = {};
    for (const k in item.stats) {
      if (k === key) stats[next] = value;
      else stats[k] = item.stats[k];
    }
    item.stats = stats;
    item.enchantKey = next;
    item.enchants = (item.enchants || 0) + 1;
    this.recalcStats();
    this.emit('enchanted', { slot, from: key, to: next, value, name: item.name });
  }

  // =========================================================================
  // Act II bosses (0.40): the Herald's proclamation, the Asker's wishes
  // =========================================================================
  /** The Herald reads a line of your naming-day proclamation, and Court Guards answer it. */
  stepHerald(e, dt) {
    const H = e.def.herald;
    e.heraldT = (e.heraldT ?? H.every * 0.5) - dt;
    if (e.heraldT > 0) return;
    e.heraldT = H.every;
    e.heraldLine = (e.heraldLine || 0) + 1;
    const alive = this.enemies.filter((o) => o.summoner === e.id && !o.dead).length;
    for (let i = 0; i < Math.min(H.guards, H.max - alive); i++) {
      const a = e.facing + (i % 2 ? 2 : -2);
      const c = this.clampToArena(e.x + dCos(a) * 5, e.z + dSin(a) * 5, 1);
      const o = this.spawnEnemy('heraldguard', { x: c.x, z: c.z, level: e.level });
      o.x = o.px = c.x;
      o.z = o.pz = c.z;
      o.maxHp = o.hp = Math.round(e.maxHp * H.hp);
      o.shield = o.maxShield = Math.round(o.maxHp * o.def.shield);
      o.dmgMult = e.dmgMult * H.dmg;
      o.summoner = e.id;
      o.home = null;
      o.aggro = true;
      o.state = 'chase';
    }
    this.emit('proclaim', { id: e.id, line: e.heraldLine, x: e.x, z: e.z });
  }

  /** The Asker stops at 75%, 50% and 25% health and offers every hero there a wish. */
  askerCheck(e) {
    const A = e.def.asker;
    const n = e.askerOffers || 0;
    if (n < A.at.length && e.hp <= e.maxHp * A.at[n]) {
      e.askerOffers = n + 1;
      e.offerT = A.time;
      this.removeTelegraph(e);
      e.state = 'recover';
      e.t = 0;
      e.offerTo = new Set(this.heroes.filter((h) => !h.player.dead).map((h) => h.pid));
      this.emit('askerOffer', { id: e.id, n: e.askerOffers, time: A.time, x: e.x, z: e.z, to: [...e.offerTo] });
    }
    if (!e.askerLast && e.hp <= e.maxHp * A.last) {
      // The last stretch: it grows from what was wanted of it; refusals no longer count against you.
      e.askerLast = true;
      e.dmgMult /= e.refuseMult || 1;
      e.refuseMult = 1;
      const grown = e.askerGrown || 0;
      if (grown > 0) {
        e.dmgMult *= 1 + 0.3 * grown;
        e.shield = e.maxShield = Math.round(e.maxHp * 0.08 * grown);
      }
      this.emit('askerLast', { id: e.id, grown, x: e.x, z: e.z });
    }
  }

  /** A hero answers the Asker: 'power', 'shield', 'speed', or nothing at all. */
  askerAnswer(pick) {
    const e = this.enemies.find((o) => o.def.asker && !o.dead && o.offerT > 0 && o.offerTo && o.offerTo.has(this.cur.pid));
    if (!e) return;
    const p = this.player;
    e.offerTo.delete(this.cur.pid);
    if (pick === 'power' || pick === 'shield' || pick === 'speed') {
      // Granted exactly: for the rest of this fight.
      p.wished = p.wished || {};
      p.wished[pick] = (p.wished[pick] || 0) + 1;
      if (pick === 'shield') p.ward = (p.ward || 0) + p.stats.maxHp * 0.3;
      e.askerGrown = (e.askerGrown || 0) + 1;
      this.recalcStats();
      this.emit('askerGranted', { id: e.id, pick, x: p.x, z: p.z, pid: this.cur.pid });
    } else {
      // Refused: it presses harder until the end (where refusals stop counting).
      e.refuseMult = (e.refuseMult || 1) * 1.08;
      e.dmgMult *= 1.08;
      this.emit('askerRefused', { id: e.id, pid: this.cur.pid });
    }
    if (!e.offerTo.size) e.offerT = Math.min(e.offerT, 0.6); // everyone has answered: a breath, then on
  }

  /** The Asker's wishes last only while it stands (and only on its map). */
  clearWishes() {
    for (const h of this.heroes || []) {
      if (h.player.wished) {
        h.player.wished = null;
        this.as(h, () => this.recalcStats());
      }
    }
  }

  // =========================================================================
  // 0.31: unique Remnants, world events, the travelling merchant, ascending, glows
  // =========================================================================
  /** Each Remnant's own mechanic (bosses without one fall back to a ring of blows). */
  stepRemnant(e, near, dt) {
    e.remnantT -= dt;
    if (e.remnantT > 0) return;
    const pick = near[Math.floor(this.rng() * near.length)].player;
    const name = REMNANT.attack[e.type] || 'Echo';
    if (e.type === 'boss') {
      // Mirrored Oath: shades of the Warden, fighting with its own combo.
      const S = REMNANT.shades;
      e.remnantT = S.every;
      const alive = this.enemies.filter((o) => o.summoner === e.id && !o.dead).length;
      for (let i = alive; i < S.count; i++) {
        const a = e.facing + (i % 2 ? 1.6 : -1.6);
        const c = this.clampToArena(e.x + dCos(a) * 4, e.z + dSin(a) * 4, 1);
        const o = this.spawnEnemy('oathshade', { x: c.x, z: c.z, level: e.level });
        o.x = o.px = c.x;
        o.z = o.pz = c.z;
        o.maxHp = o.hp = Math.round(e.maxHp * S.hp);
        o.dmgMult = e.dmgMult * S.dmg;
        o.summoner = e.id;
        o.home = null;
        o.aggro = true;
        o.state = 'chase';
      }
    } else if (e.type === 'boss2') {
      // Spore Bloom: pools that grow under you and hurt while you stand in them.
      const P = REMNANT.pools;
      e.remnantT = P.every;
      const dmg = (e.def.attacks[0].dmg || 20) * e.dmgMult * P.dmg;
      for (let i = 0; i < P.count; i++) {
        // Near you, never under you: they take ground away rather than chase you out of a fight.
        const a = this.rng() * TAU, d = P.near + this.rng() * (P.far - P.near);
        const c = this.clampToArena(pick.x + dCos(a) * d, pick.z + dSin(a) * d, 1);
        const tele = { id: this.nextId++, owner: null, kind: 'circle', x: c.x, z: c.z, dir: 0, radius: P.from, offset: 0, t: 0, dur: P.life, parryable: false, cue: false, pool: true };
        this.telegraphs.push(tele);
        this.hazards.push({ x: c.x, z: c.z, r: P.from, to: P.to, grow: P.grow, left: P.life, life: P.life, tick: P.tick, next: P.tick, dmg, level: e.level, srcId: e.id, tele });
      }
    } else if (e.type === 'boss3') {
      // Unwishing: wish-stars to break before they feed it.
      const S = REMNANT.stars;
      e.remnantT = S.every;
      if (this.enemies.some((o) => o.summoner === e.id && !o.dead)) return;
      for (let i = 0; i < S.count; i++) {
        const a = (i / S.count) * TAU + this.rng();
        const c = this.clampToArena(e.x + dCos(a) * S.dist, e.z + dSin(a) * S.dist, 1.5);
        const o = this.spawnEnemy('wishstar', { x: c.x, z: c.z, level: e.level });
        o.x = o.px = c.x;
        o.z = o.pz = c.z;
        o.maxHp = o.hp = Math.round(e.maxHp * S.hp);
        o.summoner = e.id;
        o.lifeT = S.life;
        o.home = null;
        o.aggro = true;
        o.state = 'recover';
      }
    } else {
      e.remnantT = REMNANT.every;
      const blow = (e.def.attacks[0].dmg || 20) * e.dmgMult * REMNANT.blow;
      for (let i = 0; i < REMNANT.count; i++) {
        const a = this.rng() * TAU, d = i === 0 ? 0 : 1.5 + this.rng() * REMNANT.spread;
        const c = this.clampToArena(pick.x + dCos(a) * d, pick.z + dSin(a) * d, 1);
        this.falls.push({ x: c.x, z: c.z, r: REMNANT.radius, t: -i * 0.15, dur: REMNANT.warn, dmg: blow, level: e.level, srcId: e.id, tele: null });
      }
    }
    this.emit('remnantCast', { id: e.id, name, x: pick.x, z: pick.z });
  }

  /** A wish-star waits; if it is still there when its time runs out, it feeds the Remnant that called it. */
  stepStill(e, dt) {
    e.moving = false;
    e.lifeT -= dt;
    if (e.lifeT > 0) return;
    const S = REMNANT.stars;
    const b = this.enemyById(e.summoner);
    e.dead = true;
    if (b && !b.dead) {
      b.hp = Math.min(b.maxHp, b.hp + b.maxHp * S.heal);
      b.dmgMult *= 1 + S.dmg;
      b.unwished = (b.unwished || 0) + 1;
    }
    this.emit('starFeeds', { id: e.id, x: e.x, z: e.z, bx: b ? b.x : e.x, bz: b ? b.z : e.z });
  }

  /** Ground that hurts (Spore Bloom): it grows, ticks on whoever stands in it, then fades. */
  /**
   * Ground that hurts (0.44): fever where a Spitter's bile lands, spores, embers, tears. pool:
   * { r, life, dmg (share of the attack's damage each tick), tick, grow (to this radius), slow }.
   */
  addPool(e, x, z, pool) {
    if (!e || this.hazards.length > 40) return;
    const life = pool.life || 4;
    const c = this.clampToArena(x, z, 0.5);
    const base = (e.def.attacks[0] && e.def.attacks[0].dmg) || 15;
    const tele = { id: this.nextId++, owner: null, kind: 'circle', x: c.x, z: c.z, dir: 0, radius: pool.r, offset: 0, t: 0, dur: life, parryable: false, cue: false, pool: true, poolKind: pool.kind || null };
    this.telegraphs.push(tele);
    const tick = pool.tick || 0.5;
    this.hazards.push({ x: c.x, z: c.z, r: pool.r, to: pool.grow || pool.r, grow: pool.grow ? (pool.grow - pool.r) / life : 0, left: life, life, tick, next: tick, dmg: base * e.dmgMult * (pool.dmg ?? 0.25), level: e.level, srcId: e.id, tele, slow: pool.slow || 0 });
  }

  stepHazards(dt) {
    if (!this.hazards.length) return;
    const was = this.cur;
    for (const hz of this.hazards) {
      hz.left -= dt;
      hz.r = Math.min(hz.to, hz.r + hz.grow * dt);
      hz.tele.radius = hz.r;
      hz.tele.t = hz.life - hz.left;
      hz.next -= dt;
      if (hz.next <= 0) {
        hz.next += hz.tick;
        const src = this.enemyById(hz.srcId);
        for (const h of this.heroes) {
          if (h.player.dead || dist(h.player.x, h.player.z, hz.x, hz.z) > hz.r + h.player.radius * 0.4) continue;
          this.use(h);
          this.hitPlayer(hz.dmg, src ? { parryable: false, src } : { parryable: false, proj: { level: hz.level, srcId: hz.srcId } });
          if (hz.slow > 0) h.player.chillT = Math.max(h.player.chillT || 0, hz.slow); // frost and tar slow you
        }
      }
    }
    this.use(was);
    const gone = this.hazards.filter((hz) => hz.left <= 0).map((hz) => hz.tele);
    if (gone.length) this.telegraphs = this.telegraphs.filter((t) => !gone.includes(t));
    this.hazards = this.hazards.filter((hz) => hz.left > 0);
  }

  /** A chest put exactly here (world events). */
  addChestAt(x, z, tier) {
    const rng = this.streamRng('chest', ++this.chestCount);
    const map = this.map;
    const depth = map.portals && map.portals[0] ? Math.min(1, dist(x, z, map.portals[0].x, map.portals[0].z) / (2 * this.radius - 12)) : 0.5;
    const level = this.worldTier() >= 2 ? CONFIG.ENDGAME_LEVEL : Math.max(1, (map.level || 1) + Math.round((map.levelSpan || 0) * depth));
    const chest = { id: this.nextId++, x, z, tier, level, seed: Math.floor(rng() * 1e9) };
    this.chests.push(chest);
    return chest;
  }

  /** A clear spot this far from the party's leader, for an event or the merchant. */
  spotAway(rng, from, to) {
    const lead = this.heroes[0].player;
    for (let i = 0; i < 40; i++) {
      const a = rng() * TAU, d = from + rng() * (to - from);
      const c = this.clampToArena(lead.x + dCos(a) * d, lead.z + dSin(a) * d, 4);
      const probe = { x: c.x, z: c.z };
      if (this.pushOut(probe, 2)) continue;
      if (this.map.portals.some((g) => dist(g.x, g.z, c.x, c.z) < 8)) continue;
      return c;
    }
    return null;
  }

  /** The level and strength of a map's enemies, for packs that events call up. */
  spawnHere(x, z) {
    const types = this.map.spawns.filter((s) => !ENEMIES[s.type].boss).map((s) => s.type);
    const t = types.length ? types[Math.floor(this.rng() * types.length)] : 'grunt';
    const depth = Math.min(1, dist(x, z, this.map.portals[0].x, this.map.portals[0].z) / (2 * this.radius - 12));
    const level = Math.max(1, (this.map.level || 1) + Math.round((this.map.levelSpan || 0) * depth));
    const e = this.spawnCamp({ type: t, respawn: 1e9 }, { def: { x, z, level, type: t } });
    e.home = null;
    e.aggro = true;
    e.state = 'chase';
    return e;
  }

  /** World events (0.31): a meteor that brings a pack and a chest, or a shrine to hold. */
  startEvent(kind) {
    if (this.happening || this.mode !== 'explore' || this.trial || this.map.safe || this.instanced() || !this.map.portals || !this.map.portals.length) return null;
    // (1.74.30) Ko Ko: "World event spawned during my tutorial, which could be very confusing": none in the opening (Bram's yard is
    // made unsafe for the lessons) or on any tutorial map, or while the yard's gate is held shut
    if (this.map.opening || this.map.tutorial || (MAPS[this.map.id] && MAPS[this.map.id].tutorial) || this.openingLock) return null;
    const rng = this.streamRng('event', this.surpriseN++);
    if (kind === 'breach' && !this.breachHere()) return null;
    const c = kind === 'breach' ? this.spotAway(rng, 12, 20) : this.spotAway(rng, 18, 28);
    if (!c) return null;
    if (kind === 'breach') {
      // (1.9.1) an Unbound Breach, at the level the party's leader picked
      // the level: the party leader's pick if they are hunting, else the first hunter's (1.9.12: anyone may hunt)
      const lv = breachLevelFor(this.worldTier()); // (1.9.27) the world tier's level (a world event now)
      this.happening = { kind, x: c.x, z: c.z, r: BREACH.r, state: 'waiting', t: BREACH.wait, lv, ids: [], killed: 0, need: breachNeed(lv), seal: 0, next: 1.5, grace: BREACH.grace, captain: 0, left: 0, twists: twistsFor(huntWeek(Date.now()), lv), pos: {} };
    } else if (kind === 'meteor') {
      const M = EVENTS.meteor;
      this.happening = { kind, x: c.x, z: c.z, r: M.r, state: 'falling', t: M.warn, ids: [], left: 0 };
      this.falls.push({ x: c.x, z: c.z, r: M.hit, t: 0, dur: M.warn, dmg: 40 * enemyScale(Math.max(1, this.map.level || 1)).dmg * M.impact, level: this.map.level || 1, srcId: null, tele: null });
    } else if (kind === 'rune') {
      this.happening = { kind, x: c.x, z: c.z, r: EVENTS.rune.r, state: 'waiting', t: EVENTS.rune.life }; // (stage 5)
    } else if (kind === 'hunt') {
      this.happening = { kind, x: c.x, z: c.z, r: EVENTS.hunt.r, state: 'waiting', t: EVENTS.hunt.life, wave: 0 }; // (stage 5)
    } else {
      const S = EVENTS.shrine;
      this.happening = { kind, x: c.x, z: c.z, r: S.r, state: 'waiting', t: S.wait, wave: 0, grace: S.grace, hold: S.hold };
    }
    this.emit('eventStart', { kind, map: this.map.name, x: c.x, z: c.z });
    return this.happening;
  }

  /** Everyone who saw a world event through, nearby and at the keys: bounty credit, fragments, maybe a sigil. */
  eventCredit(ev, reach) {
    const was = this.cur;
    const mult = this.quickMult(ev);
    for (const h of this.heroes) {
      if (h.player.dead || (h.player.idleT || 0) >= CONFIG.IDLE_NO_REWARD || dist(h.player.x, h.player.z, ev.x, ev.z) > reach) continue;
      // (1.9.47) by the share of the event's foes this hero took (none: no part in it), times how tough they were
      const share = ev.total > 0 ? this.quickShare(ev, h.pid) : 1;
      if (share < EVENTS.quick.least) continue;
      this.use(h);
      this.bountyEvent('event');
      if (ev.kind === 'hunt') {
        // (gear rework, stage 5) a Bounty Hunt pays EXP, by the hero's share (and on Nightmare, as its foes' EXP does)
        const exp = Math.round(EVENTS.hunt.exp * expToNext(Math.min(this.player.level, CONFIG.MAX_LEVEL - 1)) * share * mult);
        this.gainExp(exp);
        this.emit('eventPaid', { kind: ev.kind, exp, share: Math.round(share * 100), mult: Math.round(mult * 10) / 10 });
        continue;
      }
      // (1.9.27) paid by the world tier (EVENT_PAY): more on each, and a chance of an Immortal from tier II
      const pay = EVENT_PAY[Math.max(1, Math.min(EVENT_PAY.length - 1, this.worldTier()))];
      const p = this.player, k = share * mult;
      const fragments = Math.max(1, Math.round(pay.fragments * k)), dust = Math.max(1, Math.round(pay.dust * k)), tickets = Math.max(share >= 0.5 ? 1 : 0, Math.round(pay.tickets * k));
      this.giveMisc('fragment', fragments);
      p.dust += dust;
      p.tickets += tickets;
      const sigil = this.rng() < SIGIL.event * share;
      if (sigil) this.giveMisc('sigil', 1);
      // Immortals: as many as it's worth (the chance times share times toughness: the whole part for sure, the rest a chance)
      const want = (pay.immortal || 0) * k;
      const n = Math.floor(want) + (this.rng() < want % 1 ? 1 : 0);
      const items = [];
      for (let i = 0; i < Math.min(5, n); i++) {
        const it = rollItem(this.rng, Math.max(1, p.level), { minRarity: 6, weights: [0, 0, 0, 0, 0, 0, 1], cls: this.cls });
        this.giveItem(it);
        items.push(it);
      }
      this.emit('eventPaid', { kind: ev.kind, fragments, dust, tickets, sigil, item: items[0] || null, items: items.length, share: Math.round(share * 100), mult: Math.round(mult * 10) / 10 });
      this.eventGoods(share); // (1.99) Wishbloom and Recasting Sand (it was a chance of a token: those come from limited-time events now)
    }
    this.use(was);
  }

  /** (1.9.37) A boss is in a fight with someone here (awake, and near a hero). */
  bossFightOn() {
    return this.enemies.some((e) => e.def.boss && !e.dead && e.aggro && this.heroes.some((h) => !h.player.dead && dist(h.player.x, h.player.z, e.x, e.z) < 40));
  }

  stepEvents(dt) {
    if (this.mode !== 'explore' || this.trial || !this.map || this.map.safe || this.instanced()) return;
    const ev = this.happening;
    if (!ev) {
      // (1.9.1) hunting Breaches: one opens soon after you arrive, and again a little after each ends. (1.9.27) No
      // more: a Breach is one of the world's events (below), at the tier's level
      if (false) {
        this.breachDelay = (this.breachDelay ?? BREACH.delay) - dt;
        if (this.breachDelay <= 0) {
          this.breachDelay = BREACH.again;
          if (this.startEvent('breach')) return;
          this.breachDelay = 3; // nowhere clear to open it yet: try again soon
        }
        return;
      }
      this.eventClock -= dt;
      if (this.eventClock <= 0 && this.bossFightOn()) this.eventClock = 10; // (1.9.37) not in the middle of a boss fight: after it
      if (this.eventClock <= 0) {
        this.eventClock = this.map.wilds ? WILDS.events : EVENTS.every;
        const r = this.streamRng('eventRoll', this.surpriseN++);
        if (r() < (this.map.wilds ? WILDS.eventChance : this.worldTier() >= 2 ? EVENTS.chanceEnd : EVENTS.chance)) { // (1.9.27) more often in the endgame
          const k = r();
          this.startEvent(this.breachHere() && k < EVENTS.odds.breach ? 'breach' : k < EVENTS.odds.breach + EVENTS.odds.rune ? 'rune' : 'hunt'); // (gear rework, stage 5) runes and Bounty Hunts in place of meteors and shrines; Breaches still, where they can open
        }
      }
      return;
    }
    const near = (rad) => this.heroes.filter((h) => !h.player.dead && dist(h.player.x, h.player.z, ev.x, ev.z) <= rad);
    if (ev.kind === 'breach') return this.stepBreach(ev, dt, near);
    if (ev.kind === 'rune') {
      // (gear rework, stage 5) a rune: touched, everyone near gets the EXP buff; left alone, it fades
      ev.t -= dt;
      const by = near(ev.r);
      if (by.length) {
        const R = EVENTS.rune;
        for (const h of near(R.share)) this.as(h, (p) => { p.runeLeft = R.secs; this.emit('runeTaken', { secs: R.secs, more: Math.round(R.exp * 100), hero: h.pid, x: ev.x, z: ev.z }); });
        this.happening = null;
      } else if (ev.t <= 0) { this.emit('eventFail', { kind: 'rune', faded: true }); this.happening = null; }
      return;
    }
    if (ev.kind === 'hunt') {
      // (stage 5) a Bounty Hunt portal: stepped into, thirty seconds of waves round it; paid in EXP by each hero's share
      if (ev.state === 'waiting') {
        ev.t -= dt;
        if (near(ev.r).length) { ev.state = 'fight'; this.quickStart(ev); ev.t = EVENTS.hunt.time; this.emit('huntStart', { x: ev.x, z: ev.z, secs: ev.t }); }
        else if (ev.t <= 0) { this.emit('eventFail', { kind: 'hunt', faded: true }); this.happening = null; }
        return;
      }
      return this.quickStep(ev, dt, (i, n) => {
        const a = (i / n) * TAU + ev.wave * 0.9, d = 4 + (i % 3) * 2;
        const c = this.clampToArena(ev.x + dCos(a) * d, ev.z + dSin(a) * d, 1);
        return this.spawnHere(c.x, c.z);
      });
    }
    if (ev.kind === 'meteor') {
      const M = EVENTS.meteor;
      if (ev.state === 'falling') {
        ev.t -= dt;
        if (ev.t > 0) return;
        ev.state = 'fight';
        this.quickStart(ev); // (1.9.47) a fixed pack in waves, fifteen seconds
        this.emit('meteorLands', { x: ev.x, z: ev.z, n: this.quickTotal(ev) });
        return;
      }
      return this.quickStep(ev, dt, (i, n) => {
        const a = (i / n) * TAU + ev.wave * 0.7, d = 2.5 + (i % 4) * 1.5 + ev.wave;
        const c = this.clampToArena(ev.x + dCos(a) * d, ev.z + dSin(a) * d, 1);
        return this.spawnHere(c.x, c.z);
      });
    }
    // The shrine
    const S = EVENTS.shrine;
    if (ev.state === 'waiting') {
      ev.t -= dt;
      if (near(ev.r).length) {
        ev.state = 'hold';
        this.quickStart(ev); // (1.9.47) a fixed number in waves, fifteen seconds
        this.emit('shrineStart', { x: ev.x, z: ev.z, secs: ev.t });
      } else if (ev.t <= 0) {
        this.emit('eventFail', { kind: 'shrine', faded: true });
        this.happening = null;
      }
      return;
    }
    return this.quickStep(ev, dt, () => {
      const a = this.rng() * TAU, d = 6 + this.rng() * 5;
      const c = this.clampToArena(ev.x + dCos(a) * d, ev.z + dSin(a) * d, 1);
      return this.spawnHere(c.x, c.z);
    });
  }

  // =========================================================================
  // (1.9.47) Quick events: every world event, once it starts, is a short burst. A fixed number of foes in waves, over
  // in fifteen seconds at most (or as soon as they're all down), and it pays each hero there by the share of their
  // health that hero took, times how much tougher than usual they were (Nightmare). V is its surge meanwhile.
  // =========================================================================
  quickStart(ev) {
    const Q = EVENTS.quick;
    ev.key = (this.evKeyN = (this.evKeyN || 0) + 1);
    ev.t = Q.time;
    ev.clock = 0;
    ev.wave = 0;
    ev.ids = [];
    ev.total = 0;
    ev.dealt = 0;
    ev.dmgBy = {};
    ev.mults = [];
    ev.party = Math.max(1, Math.min(4, this.heroes.filter((h) => !h.player.dead).length));
    ev.grace = ev.grace || 8;
  }
  /** How many foes the event brings in all (more for a party). */
  quickTotal(ev) {
    return (EVENTS.quick.waves[ev.kind] || []).reduce((a, w) => a + this.quickWaveN(ev, w[1]), 0);
  }
  quickWaveN(ev, n) {
    return Math.round(n * (1 + 0.5 * ((ev.party || 1) - 1)));
  }
  /** One of the event's foes: counted in its total, and its share of the pay. */
  quickMark(ev, e) {
    if (!e) return e;
    e.evKey = ev.key;
    ev.ids.push(e.id);
    ev.total += e.maxHp + (e.maxShield || 0);
    ev.mults.push(e.nmExp || 1);
    return e;
  }
  /** A step of an event under way: the next wave when it's due, then done when they're down or the time is up. */
  quickStep(ev, dt, spawn) {
    const waves = EVENTS.quick.waves[ev.kind] || [];
    ev.clock += dt;
    ev.t -= dt;
    while (ev.wave < waves.length && ev.clock >= waves[ev.wave][0]) {
      const n = this.quickWaveN(ev, waves[ev.wave][1]);
      for (let i = 0; i < n; i++) this.quickMark(ev, spawn(i, n));
      ev.wave++;
      if (ev.kind === 'breach') this.emit('breachWave', { x: ev.x, z: ev.z, n });
    }
    ev.ids = ev.ids.filter((id) => { const e = this.enemyById(id); return e && !e.dead && e.hp > 0; });
    ev.left = ev.ids.length;
    ev.seal = ev.total > 0 ? Math.min(1, ev.dealt / ev.total) : 0;
    const near = (rad) => this.heroes.some((h) => !h.player.dead && dist(h.player.x, h.player.z, ev.x, ev.z) <= rad);
    if (near((ev.r || 8) + 18)) ev.grace = 8;
    else ev.grace -= dt;
    const cleared = ev.wave >= waves.length && ev.left === 0;
    if (cleared || ev.t <= 0 || ev.grace <= 0) this.quickEnd(ev, cleared);
  }
  /** It's over: the rest go back where they came from, a chest if all of them fell, and everyone's share paid. */
  quickEnd(ev, cleared) {
    for (const id of ev.ids) {
      const e = this.enemyById(id);
      if (!e || e.dead) continue;
      e.noLoot = true;
      e.expValue = e.goldValue = 0;
      this.killEnemy(e, 'breach');
    }
    ev.ids = [];
    const sealed = ev.kind === 'breach' && (cleared || (ev.total > 0 && ev.dealt / ev.total >= EVENTS.quick.sealAt));
    if (ev.kind === 'breach') return this.sealBreach(ev, sealed, cleared);
    if (cleared && ev.kind !== 'hunt') this.addChestAt(ev.x, ev.z, 'radiant');
    this.eventCredit(ev, (ev.r || 8) + 30);
    this.emit(cleared ? 'eventDone' : 'eventOver', { kind: ev.kind, x: ev.x, z: ev.z, share: Math.round(ev.seal * 100) });
    this.happening = null;
  }
  /** (1.9.47) This hero's share of an event's foes' health (in a party, of their part of it), 0 to 1. */
  quickShare(ev, pid) {
    if (!(ev.total > 0)) return 1;
    const mine = (ev.dmgBy && ev.dmgBy[pid]) || 0;
    return Math.min(1, mine / (ev.total / Math.max(1, ev.party || 1)));
  }
  /** (1.9.47) How much more it pays than usual: on Nightmare, as much more as its foes' EXP (their health, square-rooted). */
  quickMult(ev) {
    const m = ev.mults || [];
    return m.length ? m.reduce((a, b) => a + b, 0) / m.length : 1;
  }

  // =========================================================================
  // Unbound Breaches (1.9.1)
  // =========================================================================
  /** Has this hero opened the Breaches? Once The Unmade has fallen. */
  breachUnlocked(p) {
    return this.northOpen(p);
  }

  /** Can a Breach open on this map? Out in the world, from World Tier II, or anywhere in Lacuna. */
  breachHere() {
    const m = this.map;
    if (this.mode !== 'explore' || this.trial || !m || m.safe || m.bossOnly || this.instanced() || !m.portals || !m.portals.length) return false;
    return this.heroes.some((h) => this.breachUnlocked(h.player)) && (this.worldTier() >= 2 || !!m.lacuna);
  }

  /**
   * (1.9.11) How much tougher a Breach's Unbound are for the party there: matched to the strongest hero's power
   * (as Lacuna is), past what a hero on this world tier is expected to have. 1 for anyone at or below that.
   */
  breachMatch(atTier = null) {
    const R = CONFIG.BREACH_REF, T = TIERS[atTier || this.worldTier()] || TIERS[2], T2 = TIERS[2];
    let ad = 0, hp = 0;
    for (const h of this.heroes) {
      ad = Math.max(ad, h.player.powAd || 0);
      hp = Math.max(hp, h.player.powHp || 0);
    }
    const refAd = R.ad * (T.hp / T2.hp), refHp = R.hp * (T.dmg / T2.dmg);
    // health: past the reference, steeply: x to the 2.25 (x * x * the fourth root, exact in every browser)
    const xa = Math.max(1, ad / refAd);
    return { hp: xa * xa * Math.sqrt(Math.sqrt(xa)), dmg: 1 + Math.max(0, hp / refHp - 1) * R.follow };
  }

  /** One of the Unbound through the tear, at this Breach's level. */
  breachSpawn(ev, type, a, d) {
    const c = this.clampToArena(ev.x + dCos(a) * d, ev.z + dSin(a) * d, 1);
    const level = Math.max(1, this.worldTier() >= 2 ? CONFIG.ENDGAME_LEVEL : this.map.level || 1);
    const e = this.spawnCamp({ type, respawn: 1e9 }, { def: { x: c.x, z: c.z, level, type } });
    const sc = breachScale(ev.lv);
    const pm = this.map.lacuna ? { hp: 1, dmg: 1 } : this.breachMatch(); // (1.9.11) Lacuna already matches its foes to you
    e.maxHp = e.hp = Math.round(e.maxHp * sc.hp * pm.hp);
    e.dmgMult = (e.dmgMult || 1) * sc.dmg * pm.dmg;
    if (!e.elite && !e.def.boss && this.rng() < sc.elite) this.makeElite(e, sc.affixes); // (1.9.11) never the Warlord
    if (this.worldTier() === NIGHTMARE_TIER && !e.def.boss && !this.map.lacuna) {
      // (1.9.37) on Nightmare the Unbound are sized like everything else there (a few seconds of your damage), not
      // the Breach's level stacked on top of that (elites took ~40 s each)
      e.nmBase = e.nmBase || Math.max(1, Math.round(e.maxHp / (sc.hp * pm.hp)));
      e.breachCaptain = type === 'breachcaptain';
      this.nmSizeMob(e);
    }
    e.home = null;
    e.aggro = true;
    e.state = 'chase';
    e.breach = true;
    if (ev.twists && ev.twists.includes('swift')) e.move = (e.move || 1) * TWIST.swift; // (1.9.7)
    // (1.9.47) the event counts it in (quickMark), once
    this.emit('spawn', { id: e.id, x: c.x, z: c.z });
    return e;
  }

  stepBreach(ev, dt, near) {
    if (ev.state === 'waiting') {
      ev.t -= dt;
      if (near(ev.r).length && !this.bossFightOn()) { // (1.9.37) not woken by a boss fight passing over it
        ev.state = 'fight';
        this.quickStart(ev); // (1.9.47) a fixed number in waves, fifteen seconds
        ev.pos = {};
        this.emit('breachStart', { x: ev.x, z: ev.z, lv: ev.lv, secs: Math.round(ev.t), twists: ev.twists || [], n: this.quickTotal(ev) + 1 });
      } else if (ev.t <= 0) {
        this.emit('eventFail', { kind: 'breach', faded: true });
        this.happening = null;
      }
      return;
    }
    // (1.9.7) this week's twists, as each one falls
    const tw = ev.twists || [];
    for (const id of ev.ids) {
      const e = this.enemyById(id);
      if (e && !e.dead && e.hp > 0) { ev.pos[id] = [e.x, e.z]; continue; }
      const at = ev.pos[id];
      delete ev.pos[id];
      if (!at) continue;
      if (tw.includes('volatile') && !(ev.calm && ev.calm[id])) {
        const level = Math.max(1, this.worldTier() >= 2 ? CONFIG.ENDGAME_LEVEL : this.map.level || 1);
        const dmg = TWIST.burstDmg * enemyScale(level).dmg * TIERS[this.worldTier()].dmg * breachScale(ev.lv).dmg;
        this.falls.push({ x: at[0], z: at[1], r: TWIST.burstR, t: 0, dur: TWIST.burstWarn, dmg, level, srcId: null, tele: null, fx: 'ember' });
      }
      if (tw.includes('bolstered')) {
        for (const oid of ev.ids) {
          const o = this.enemyById(oid);
          if (!o || o.dead || o.hp <= 0 || (o.bolster || 0) >= TWIST.bolsterMax || dist(o.x, o.z, at[0], at[1]) > TWIST.bolsterR) continue;
          o.bolster = (o.bolster || 0) + 1;
          o.dmgMult *= 1 + TWIST.bolster;
          o.maxHp = Math.round(o.maxHp * (1 + TWIST.bolster));
          o.hp = Math.round(o.hp * (1 + TWIST.bolster));
        }
      }
    }
    if (tw.includes('tethered') && ev.captainId) {
      const cap = this.enemyById(ev.captainId);
      if (cap) cap.tetherN = ev.ids.filter((id) => id !== ev.captainId && this.enemyById(id)).length;
    }
    if (ev.captain === 1 && !this.enemyById(ev.captainId)) ev.captain = 2; // (its captain is down)
    const types = breachTypes(ev.lv);
    return this.quickStep(ev, dt, (i) => {
      if (ev.wave === 1 && i === 0 && !ev.captain) {
        // with the second wave, its captain: an elite of the Unbound (every tenth level, a Warlord)
        ev.captain = 1;
        const lord = ev.lv % 10 === 0;
        ev.warlord = lord;
        const e = this.breachSpawn(ev, lord ? 'breachlord' : 'breachcaptain', this.rng() * TAU, 2);
        if (!lord && !e.elite) this.makeElite(e, Math.max(1, breachScale(ev.lv).affixes));
        // (1.9.47) in a fifteen-second event, its leader is a few seconds of the strongest hero's damage at most (a
        // Warlord with a boss's health took the whole event, and swamped everyone's share of it)
        const P = this.heroes[0].player, rate = Math.max(P.bossDps || 0, P.dps || 0, this.nmDpsGuess(P));
        const cap = Math.round(rate * EVENTS.quick.leaderSecs * (1 + 0.6 * ((ev.party || 1) - 1)));
        if (e.maxHp > cap) e.maxHp = e.hp = cap;
        ev.captainId = e.id;
        this.emit('breachCaptain', { x: e.x, z: e.z, id: e.id, warlord: lord });
        return e;
      }
      return this.breachSpawn(ev, types[Math.floor(this.rng() * types.length)], this.rng() * TAU, 2.5 + this.rng() * 7);
    });
  }

  /**
   * Sealed: the rest of the Unbound turn to ash, chests, Tearglass for everyone there, and the next level opens.
   * (1.9.47) Over in fifteen seconds: sealed if most of it was cut down, chests only if all of it was, and everyone
   * paid by their share of it (not sealed: their share of the Tearglass and the event's pay, no more).
   */
  sealBreach(ev, sealed = true, cleared = true) {
    const mult = this.quickMult(ev);
    const chests = cleared ? Math.min(4, 1 + Math.floor(ev.lv / 10)) : 0;
    for (let i = 0; i < chests; i++) {
      const a = (i / chests) * TAU + 0.4;
      const c = this.clampToArena(ev.x + dCos(a) * (i ? 2.2 : 0), ev.z + dSin(a) * (i ? 2.2 : 0), 1);
      this.addChestAt(c.x, c.z, 'radiant');
    }
    const was = this.cur;
    const day = dayIndex(Date.now());
    for (const h of near2(this, ev, ev.r + 30)) {
      if ((h.player.idleT || 0) >= CONFIG.IDLE_NO_REWARD) continue; // away from the keys: nothing
      const share = ev.total > 0 ? this.quickShare(ev, h.pid) : 1;
      if (share < EVENTS.quick.least) continue; // (1.9.47) no part in it
      this.use(h);
      const p = this.player, b = p.breach;
      if (!sealed) {
        // (1.9.47) not sealed in time: your share of its Tearglass, nothing more
        const glass = Math.max(1, Math.round(breachPay(ev.lv) * share * mult * 0.5));
        this.giveMisc('tearglass', glass);
        this.emit('breachSealed', { lv: ev.lv, glass, partial: true, share: Math.round(share * 100), x: ev.x, z: ev.z });
        continue;
      }
      if (b.day !== day) { b.day = day; b.today = 0; }
      const double = b.today < BREACH.daily;
      b.today++;
      b.sealed++;
      this.bountyEvent('breach'); // (1.9.16) a job on the board
      const together = (ev.party || 1) >= 2; // (1.9.10) sealed with others: a fifth more
      const lordK = ev.warlord ? 1.5 : 1; // (1.9.11) a Warlord's Breach pays half again
      const glass = Math.max(1, Math.round(breachPay(ev.lv) * (double ? 2 : 1) * (ev.twists && ev.twists.includes('hungry') ? TWIST.hungryPay : 1) * (together ? 1.2 : 1) * lordK * share * mult)); // (1.9.47) by your share, and how tough they were
      this.giveMisc('tearglass', glass);
      this.giveMisc('sand', Math.round(SAND.breach[0] + SAND.breach[1] * ev.lv)); // (1.90) Recasting Sand, more from a deeper Breach
      if (this.streamRng('ward', (this.sandN = (this.sandN || 0) + 1))() < (ev.warlord ? WARD.warlord : WARD.breach)) this.giveMisc('ward', 1); // (1.90) and now and then an Anvil Ward
      if (ev.warlord || this.rng() < tearwovenChance(ev.lv)) {
        // (1.9.5) the cloth the tear leaves behind: a Tearwoven piece
        const item = rollTearwoven(this.rng, Math.max(1, p.level), this.cls);
        if (!this.autoTake(item)) { if (p.bag.length < this.bagSize(p)) p.bag.push(item); else this.emit('bagFull'); }
        this.emit('tearwovenDrop', { item });
      }
      const first = ev.lv > b.best;
      if (first) b.best = ev.lv;
      // (1.9.17) this week's best too, for the weekly leaderboard
      const wkNow = huntWeek(Date.now());
      if (b.week !== wkNow) { b.week = wkNow; b.weekBest = 0; }
      if (ev.lv > (b.weekBest || 0)) b.weekBest = ev.lv;
      if (b.pick === ev.lv) b.pick = Math.min(b.best + 1, ev.lv + 1); // the next one up, next time
      for (const m of BREACH_MILESTONES) {
        if (b.best < m.lv) continue;
        if (m.sticker && !p.stickers.includes(m.sticker)) {
          p.stickers.push(m.sticker);
          this.emit('stickerUnlocked', { id: m.sticker, name: STICKER_BY_ID[m.sticker].name, why: `for sealing a level ${m.lv} Breach` });
        }
        if (m.glow) this.unlockGlow(m.glow);
      }
      this.emit('breachSealed', { lv: ev.lv, glass, double, together, left: Math.max(0, BREACH.daily - b.today), best: b.best, first, x: ev.x, z: ev.z });
    }
    this.use(was);
    this.eventCredit(ev, ev.r + 30);
    this.emit(sealed ? 'eventDone' : 'eventOver', { kind: 'breach', x: ev.x, z: ev.z, lv: ev.lv, share: Math.round((ev.seal || 0) * 100) });
    this.happening = null;
  }

  /** Spend Tearglass at the exchange. */
  breachBuy(id) {
    const p = this.player;
    const S = BREACH_SHOP_BY_ID[id];
    if (!S) return;
    if (S.needBest && (p.breach.best || 0) < S.needBest) return;
    if (!((p.misc.tearglass || 0) >= S.cost)) return this.emit('cantAfford');
    if ((S.kind === 'gear' || S.kind === 'tearwoven') && p.bag.length >= this.bagSize(p)) return this.emit('bagFull');
    p.misc.tearglass -= S.cost;
    if (S.kind === 'tearwoven') {
      const item = rollTearwoven(this.rng, Math.max(1, p.level), this.cls);
      if (!this.autoTake(item)) p.bag.push(item);
      this.emit('breachBought', { id, name: S.name, item });
    } else if (S.kind === 'gear') {
      const item = rollItem(this.rng, Math.max(1, p.level), { weights: S.weights, cls: this.cls });
      if (!this.autoTake(item)) p.bag.push(item);
      this.emit('breachBought', { id, name: S.name, item });
    } else if (S.kind === 'dust') {
      p.dust += S.n;
      this.emit('breachBought', { id, name: S.name });
    } else {
      this.giveMisc(S.misc, S.n);
      this.emit('breachBought', { id, name: S.name });
    }
  }

  /** The travelling merchant: arrives on a map now and then and stays a few minutes. */
  spawnMerchant() {
    if (this.mode !== 'explore' || this.trial || this.map.safe || this.instanced() || !this.map.portals || !this.map.portals.length) return null;
    const rng = this.streamRng('merchant', this.surpriseN++);
    const c = this.spotAway(rng, 9, 14);
    if (!c) return null;
    const L = this.worldTier() >= 2 ? CONFIG.ENDGAME_LEVEL : Math.max(1, (this.map.level || 1) + Math.round((this.map.levelSpan || 0) * 0.5));
    const lv = 1 + 0.1 * (L - 1);
    const stock = MERCHANT.stock.filter((s) => !s.chance || rng() < s.chance).map((s) => Object.assign({}, s, { gold: s.gold ? Math.round(s.gold * lv) : 0, tickets: s.tickets || 0, bought: {} }));
    // (0.66) and five wares, fresh each visit
    const total = MERCHANT.wares.reduce((a, w) => a + w.weight, 0);
    for (let i = 0; i < MERCHANT.wareSlots; i++) {
      let roll = rng() * total, w = MERCHANT.wares[0];
      for (const o of MERCHANT.wares) if ((roll -= o.weight) <= 0) { w = o; break; }
      const n = w.n ? w.n[0] + Math.floor(rng() * (w.n[1] - w.n[0] + 1)) : 0;
      stock.push({ kind: w.kind, n, min: w.min || 0, label: w.label(n), gold: w.goldEach ? Math.round(w.goldEach * n * lv) : 0, tickets: w.tickets || 0, ware: true, bought: {} });
    }
    const id = this.nextId++;
    this.merchant = { id, x: c.x, z: c.z, left: MERCHANT.stay, level: L, stock };
    this.merchantAt = this.ticks;
    const frag = stock.filter((s) => s.kind === 'fragment').reduce((a, s) => a + s.n, 0);
    this.emit('merchantArrive', { map: this.map.name, x: c.x, z: c.z, fragments: frag, immortal: stock.some((s) => s.kind === 'immortal') });
    return this.merchant;
  }

  /**
   * Buy from the merchant. (0.66) In a party everyone may buy each ware once (`bought` by player); your
   * first buy from a merchant keeps you from buying from another one for MERCHANT.buyerCd seconds.
   */
  buyMerchant(i) {
    const mc = this.merchant;
    const p = this.player;
    if (!mc || dist(p.x, p.z, mc.x, mc.z) > CONFIG.INTERACT_RANGE + 1.5) return;
    const s = mc.stock[i];
    const me = this.cur.pid;
    if (!s) return;
    s.bought = s.bought || {};
    if (s.bought[me] || s.sold) return;
    if (p.merchantCd > 0 && p.merchantId !== mc.id) {
      this.emit('merchantWait', { left: Math.ceil(p.merchantCd) });
      return;
    }
    if (p.gold < s.gold || p.tickets < s.tickets) {
      this.emit('cantAfford');
      return;
    }
    const goods = s.kind === 'gear' || s.kind === 'set' || s.kind === 'immortal';
    if (goods && p.bag.length >= this.bagSize(p)) {
      this.emit('bagFull');
      return;
    }
    p.gold -= s.gold;
    p.tickets -= s.tickets;
    s.bought[me] = true;
    if (p.merchantId !== mc.id) {
      p.merchantId = mc.id;
      p.merchantCd = MERCHANT.buyerCd;
    }
    let item = null;
    if (s.kind === 'dust') p.dust += s.n;
    else if (s.kind === 'glass') this.giveMisc('glass', 1);
    else if (s.kind === 'fragment') this.giveMisc('fragment', s.n);
    else if (s.kind === 'keys') p.keys = (p.keys || 0) + s.n;
    else if (s.kind === 'set') item = rollSetPiece(this.rng, mc.level, this.cls, p.spec);
    else if (s.kind === 'immortal') item = rollItem(this.rng, mc.level, { minRarity: 6, weights: [0, 0, 0, 0, 0, 0, 1], cls: this.cls });
    else item = rollItem(this.rng, mc.level, { minRarity: s.min, cls: this.cls });
    if (item) p.bag.push(item);
    this.emit('merchantSold', { label: s.label, item, dust: s.kind === 'dust' ? s.n : 0 });
  }

  /** Ascending (0.31): feed a duplicate Immortal (same effect) from the bag into the one you wear. */
  ascendItem(slot, index) {
    const p = this.player;
    const item = p.equipped[slot];
    const dup = p.bag[index];
    if (!item || !dup || dup === item) return;
    if (item.rv === 5 ? !(item.unique && dup.unique === item.unique) : (item.rarity !== IMMORTAL || dup.rarity !== IMMORTAL || !item.effect || dup.effect !== item.effect)) return; // (gear rework) a unique piece and its double (by name: the Unwished Crown and another)
    if ((item.stars || 0) >= MAX_STARS) return;
    if (dup.locked) return this.emit('itemIsLocked', { name: dup.name }); // (0.75.2)
    this.tradeItemGone(dup.id);
    p.bag.splice(index, 1);
    item.stars = (item.stars || 0) + 1;
    this.recalcStats();
    this.emit('ascended', { slot, stars: item.stars, name: item.name });
  }

  /** Weapon glows (0.31): earned once, kept by the character. */
  unlockGlow(id) {
    const p = this.player;
    if (!GLOWS[id] || p.glows.includes(id)) return;
    p.glows.push(id);
    if (!p.glow) p.glow = id;
    this.emit('glowUnlocked', { id, name: GLOWS[id].name });
  }

  // =========================================================================
  // 0.33: bounties, Immortal Fragments, Remnant Sigils, The Wilds
  // =========================================================================
  /** A new job for the board, fitted to what this hero can do now. */
  makeBounty() {
    const p = this.player;
    const rng = this.streamRng('bounty', (p.bountyN = (p.bountyN || 0) + 1) + p.level * 7);
    const tier = this.worldTier();
    const kinds = ['kill', 'kill', 'storied', 'event', 'thief'];
    if (p.level >= BOUNTY.kinds.elite.from || tier >= 2) kinds.push('elite');
    if (Object.values(p.bossKills).some((n) => n >= REMNANT.after)) kinds.push('remnant');
    if (p.bossKills.boss > 0) kinds.push('rift');
    if (this.breachUnlocked(p)) kinds.push('breach', 'breach'); // (1.9.16) the endgame's jobs
    if ((p.tierMax || 1) >= NIGHTMARE_TIER) kinds.push('nightmare'); // (1.9.25) once Nightmare (tier VI) is open
    // No two of the same job on the board (two kill jobs, but on different maps).
    const onBoard = new Set((p.bounties || []).filter((b) => b && b.kind !== 'kill').map((b) => b.kind));
    const free = kinds.filter((k) => !onBoard.has(k));
    let kind = (free.length ? free : kinds)[Math.floor(rng() * (free.length ? free : kinds).length)];
    const b = { id: `b${p.bountyN}`, kind, n: 0, need: BOUNTY.kinds[kind].need, done: false };
    if (kind === 'kill') {
      // A map you know that fits your level (on world tier II and up, any map: they are all level 100).
      const fits = (id) => {
        const M = MAPS[id];
        if (M.safe || M.bossOnly) return false; // (1.38) not a boss's room: there is nobody else in it to kill
        if (M.fromTier) return this.northOpen(p) && (!M.unlock || this.questState(M.unlock) === 'done'); // The Wilds, Asterfell: once open to this hero
        if (!p.visited.includes(id)) return false;
        return M.level <= p.level + 3 && M.level + M.levelSpan >= p.level - 15;
      };
      const taken = new Set((p.bounties || []).filter((b) => b && b.kind === 'kill').map((b) => b.map));
      const maps = MAP_IDS.filter((id) => fits(id) && !taken.has(id));
      const id = maps.length ? maps[Math.floor(rng() * maps.length)] : null;
      if (!id) {
        kind = b.kind = 'storied';
        b.need = 1;
      } else {
        b.map = id;
        b.mapName = MAPS[id].name;
      }
    }
    const extra = ['tickets', 'dust', 'gold'];
    if (Object.values(p.bossKills).some((n) => n >= REMNANT.after)) extra.push('sigil');
    const ex = extra[Math.floor(rng() * extra.length)];
    b.reward = {
      fragments: BOUNTY.fragments[0] + Math.floor(rng() * (BOUNTY.fragments[1] - BOUNTY.fragments[0] + 1)),
      [ex]: ex === 'tickets' || ex === 'dust' ? BOUNTY.extra[ex][0] + Math.floor(rng() * (BOUNTY.extra[ex][1] - BOUNTY.extra[ex][0] + 1)) : ex === 'sigil' ? 1 : Math.round(60 * (1 + 0.15 * p.level) * (this.northOpen(p) ? TIERS[2].loot : 1)), // (1.89) a board job pays a hero past The Unmade as tier II did
      glass: rng() < BOUNTY.glass ? 1 : 0,
    };
    if (BOUNTY.kinds[kind].glass) b.reward.tearglass = BOUNTY.kinds[kind].glass; // (1.9.16)
    b.text = BOUNTY.kinds[b.kind].text(b);
    // (0.53) what you already did counts: the job takes what it needs from the bank, the rest stays there
    const key = b.kind === 'kill' ? `kill@${b.map}` : b.kind;
    const have = Math.min(b.need, (p.bank && p.bank.b[key]) || 0);
    if (have > 0) {
      p.bank.b[key] -= have;
      b.n = have;
      b.pre = have;
      if (b.n >= b.need) b.done = true;
    }
    return b;
  }

  /** Keep three jobs on this hero's board. */
  fillBounties() {
    const p = this.player;
    if (this.trial || this.mode !== 'explore' || !CONFIG.BOUNTIES_ON) return; // (2.6.1) the board is gone
    p.bounties = (p.bounties || []).filter(Boolean);
    while (p.bounties.length < BOUNTY.slots) p.bounties.push(this.makeBounty());
  }

  /** Something a bounty might be waiting for happened (to the acting hero). */
  bountyEvent(kind, ctx = {}) {
    const p = this.player;
    if (kind === 'kill' || kind === 'elite' || kind === 'event') this.festivalEvent(kind, ctx); // (1.9.4)
    if (!p.bounties || this.trial) return;
    let used = false;
    for (const b of p.bounties) {
      if (b.done || b.kind !== kind) continue;
      if (kind === 'kill' && b.map !== ctx.map) continue;
      b.n++;
      used = true;
      if (b.n >= b.need) {
        b.done = true;
        this.emit('bountyDone', { text: b.text });
      } else this.emit('bountyStep', { text: b.text, n: b.n, need: b.need }); // (1.9.48) for the progress pop-up
    }
    // (0.53) nothing on the board wanted it: it is kept, and a job like it later starts with it done
    if (!used) {
      const key = kind === 'kill' ? `kill@${ctx.map}` : kind;
      p.bank.b[key] = (p.bank.b[key] || 0) + 1;
    }
  }

  // =========================================================================
  // The Wishkeep (0.80, the rules and numbers are in sim/wishkeep.js)
  // =========================================================================
  /** What the account has done that the keep is built on: the classes mastered, the Eternal slots filled, the Granted beaten, Wishborne levels and rebirths. */
  keepRecord() {
    const p = this.player;
    const halls = masteryFor(p.lives, this.cls, p.rebirth).mastered.slice();
    const relics = new Set(), echoes = new Set();
    let wish = 20 * Math.max(0, p.level - CONFIG.ENDGAME_LEVEL); // (level 200) each level above 100 counts as 20 Wishborne levels did (the conversion's rate)
    for (const s of SLOTS) if ((p.equipped[s] && p.equipped[s].eternal) || (p.eternals && p.eternals[s])) relics.add(s);
    for (const t of p.eternalFirsts || []) echoes.add(t);
    for (const c in p.lives || {}) {
      if (c === this.cls || !p.lives[c]) continue;
      const L = p.lives[c];
      for (const s of Array.isArray(L.et) ? L.et : []) if (SLOTS.includes(s)) relics.add(s);
      for (const t of Array.isArray(L.gr) ? L.gr : []) echoes.add(String(t));
      wish += Math.max(0, Math.floor(Number(L.wish) || 0)) + 20 * Math.max(0, (Number(L.level) || 0) - CONFIG.ENDGAME_LEVEL);
    }
    return { halls, relics: SLOTS.filter((s) => relics.has(s)), echoes: [...echoes].sort(), wish, rebirths: p.acctRebirths || 0 };
  }

  /** The keep opens once any class on the account has beaten the Quiet. */
  /** (2.6.2) Where this hero wakes up: the Wishkeep for a hero of 100 and up once the account has it, else its class's town. */
  homeMap() {
    const p = this.player;
    if (this.keepOpen() && (p.level || 1) >= CONFIG.ENDGAME_LEVEL) return KEEP.map;
    const t = (CONFIG.START_TOWN && CONFIG.START_TOWN[this.cls]) || 'town';
    return MAPS[t] ? t : 'town';
  }

  keepOpen() {
    const p = this.player;
    return !this.trial && masteryFor(p.lives, this.cls, p.rebirth).mastered.length >= 1;
  }

  /** On arriving: found the keep the first time, bring in whoever has come, fill the board. */
  keepStart() {
    const p = this.player;
    if (!this.keepOpen()) return;
    if (!p.keep) {
      const r = this.keepRecord(), S = KEEP.start;
      p.keep = cleanKeep({ tier: 1, faith: Math.min(S.wishMax, Math.round(S.perWish * Math.sqrt(r.wish))) + Math.min(S.rebirthMax, S.perRebirth * r.rebirths) });
      // the first wish is always the start of the story
      p.keep.wishN = 1;
      p.keep.wishes.push({ id: 'k1', kind: 'tell', who: 'ysolde', line: 0, n: 0, need: 1, done: false, ch: CHAPTERS[0].id, reward: { faith: KEEP.reward.tell[0], stone: KEEP.reward.tell[1] } });
      this.emit('keepFounded', { faith: p.keep.faith });
    }
    for (const id of settlersAt(p.keep.tier)) if (!p.keep.settlers[id]) p.keep.settlers[id] = { bond: 0 };
    this.keepFill();
    if (p.keep.tier >= 3 && !p.glows.includes('wishkeep')) this.unlockGlow('wishkeep');
  }

  /** (0.81) After the map is in place: the keep's heroes at their posts and its buildings as they were left. */
  keepArrive() {
    this.troops = [];
    this.keepBuilds = [];
    if (!this.inKeep()) return;
    this.keepTroopsUp();
    this.keepBuildsUp();
    this.dummyUp();
  }

  /** (1.15) The training dummy by the Hearth: try your damage on it (its meter shows, as in a boss fight), or a form. */
  dummyUp() {
    if (!this.inKeep()) return;
    if (this.tide && this.tide.state === 'on') return;
    // (1.71.1) the training yard's three dummies, each put back if it is missing
    for (const [dx, dz] of TRAINING.spots) {
      const x = TRAINING.x + dx, z = TRAINING.z + dz;
      if (this.enemies.some((e) => e.def.dummy && !e.dead && Math.abs(e.homeX - x) < 0.5 && Math.abs(e.homeZ - z) < 0.5)) continue;
      const e = this.spawnEnemy('training_dummy', { x, z, level: this.player.level });
      if (!e) continue;
      e.x = e.px = e.homeX = x;
      e.z = e.pz = e.homeZ = z;
      e.facing = -Math.PI / 2; // facing the plaza's way in
      e.state = 'idle';
      e.dummy = true;
    }
  }
  /** (1.16.22) An enemy's statuses run down (and burns and bleeds hurt); true if it fell. The training dummy's too. */
  tickStatuses(e, dt) {
    if (e.vulnT > 0) e.vulnT -= dt;
    if (e.rewindT > 0) e.rewindT -= dt; // (1.11) the Clockless, rewinding after its tick
    if (e.slowT > 0) e.slowT -= dt;
    if (e.tauntT > 0) e.tauntT -= dt;
    if (e.exposedT > 0) e.exposedT -= dt;
    if (e.woundT > 0 && (e.woundT -= dt) <= 0) e.woundN = 0; // (1.43) Open Wounds close by themselves
    if (e.iceT > 0) e.iceT -= dt;
    if (e.brandT > 0) e.brandT -= dt; // (1.36.3) a Rime Brand, a Chain Shot's chain
    if (e.linkT > 0) e.linkT -= dt;
    if (e.markT > 0) {
      e.markT -= dt;
      if (e.markT <= 0) {
        this.popMark(e);
        if (e.dead) return true;
      }
    }
    if (e.burnT > 0) {
      e.burnT -= dt;
      e.burnAcc = (e.burnAcc || 0) + dt;
      if (e.burnAcc >= 0.5) {
        e.burnAcc -= 0.5;
        const h = this.heroByPid(e.burnPid) || this.heroes[0];
        // Roaring (0.56.3): a burn gets hotter as it piles up, every stack burning more the fuller it is.
        const roar = 1 + CONFIG.BURN.roar * Math.min(1, e.burnStacks / (e.burnCap || 50));
        const amount = e.burnDps * e.burnStacks * roar * 0.5 * (e.smoulderT > 0 ? 1 + e.smoulderAmp : 1);
        // Searing (0.43): a Pyromancer's burns can crit
        this.as(h, () => this.hitEnemy(e, amount, { canCrit: !!this.mods.burnCrit, source: 'burn', dot: true, burn: true }));
        if (e.dead) return true;
      }
      if (e.burnT <= 0) e.burnStacks = 0;
    }
    if (e.smoulderT > 0) e.smoulderT -= dt;
    if (e.frostT > 0) {
      e.frostT -= dt;
      if (e.frostT <= 0) e.frostStacks = 0;
    }
    if (e.frostLock > 0) e.frostLock -= dt;
    if (e.atkCds) for (const k in e.atkCds) if (e.atkCds[k] > 0) e.atkCds[k] -= dt; // each move's own cooldown (0.44)
    if (e.voiceT > 0) e.voiceT -= dt;
    if (e.def.boss && !e.saidIntro && (e.aggro || this.heroes.some((h) => !h.player.dead && dist(h.player.x, h.player.z, e.x, e.z) < 22))) {
      // (1.37) it greets whoever comes: before the fight, in its own voice
      e.saidIntro = true;
      this.bossLine(e, 'intro', true);
    }
    if (e.freezeWait > 0) e.freezeWait -= dt;
    if (e.brittle && !(e.vulnT > 0)) e.brittle = false;
    if (e.bleedT > 0) {
      e.bleedT -= dt;
      e.bleedAcc += dt;
      if (e.bleedAcc >= 0.5) {
        e.bleedAcc -= 0.5;
        this.hitEnemy(e, e.bleedDps * 0.5, { canCrit: false, source: 'bleed', dot: true });
        if (e.dead) return true;
      }
    }
    return false;
  }

  stepDummy(e, dt) {
    // it stays where it stands (a pull, a push), faces the Hearth, and mends 4 seconds after the last blow;
    // after 10 quiet seconds its meter starts over
    if (this.tide && this.tide.state === 'on') { e.dead = true; return; } // (put away for the night: back when it is over)
    e.x = e.px = e.homeX ?? DUMMY_AT.x; // (1.71.1) its own place in the training yard
    e.z = e.pz = e.homeZ ?? DUMMY_AT.z;
    e.kx = e.kz = 0;
    e.state = 'idle';
    e.t = 0;
    const quiet = this.time - (e.dummyHitT ?? -1e9);
    if (quiet > 4 && e.hp < e.maxHp) e.hp = e.maxHp;
    if (quiet > 10 && e.dmgBy) { e.dmgBy = null; e.dmgFrom = null; e.dmgNames = null; e.meter = null; }
  }

  /** Faith answered wishes bring, times this: the Observatory, the Altar's relics and the settlers' levels. */
  keepMult() {
    const k = this.player.keep;
    if (!k) return 1;
    let lv = 0;
    for (const id in k.settlers) lv += settlerLevel(k.settlers[id]);
    return (1 + KEEP.faithPerRelic * this.keepRecord().relics.length + KEEP.faithPerSettlerLvl * lv) * (1 + 0.05 * ((k.btier && k.btier.hearth) || 0)); // (0.82.1) the Hearth's tier
  }

  keepFill() {
    const k = this.player.keep;
    if (!k) return;
    const size = KEEP.tiers[k.tier].board;
    while (k.wishes.length < size) k.wishes.push(this.keepWish());
  }

  /** A new wish from one of the settlers. */
  keepWish() {
    const p = this.player, k = p.keep;
    k.wishN = (k.wishN || 0) + 1;
    const rng = this.streamRng('keepwish', k.wishN * 7919 + k.answered * 31 + k.tier);
    const on = k.wishes;
    const has = (kind) => on.some((w) => w.kind === kind);
    const rec = this.keepRecord();
    const chapter = CHAPTERS.find((c) => !k.told.includes(c.id) && c.need(rec) && !on.some((w) => w.ch === c.id));
    const BOSSES = ['boss', 'boss2', 'boss3', 'herald', 'cinder', 'undertow', 'rootmother', 'choir', 'stillness'];
    const bosses = BOSSES.filter((t) => p.bossKills[t] > 0 && !on.some((w) => w.boss === t));
    const maps = MAP_IDS.filter((id) => !MAPS[id].safe && !MAPS[id].bossOnly && !MAPS[id].caelum && p.visited.includes(id) && !on.some((w) => w.map === id));
    const kinds = ['offer', 'offer'];
    if (chapter && !has('tell')) kinds.push('tell', 'tell', 'tell');
    if (!has('tide')) kinds.push('tide', 'tide');
    if (maps.length) kinds.push('kill', 'kill', 'kill');
    if (bosses.length && !has('boss')) kinds.push('boss');
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const here = settlersAt(k.tier);
    const w = { id: 'k' + k.wishN, kind, who: kind === 'tell' ? 'ysolde' : here[Math.floor(rng() * here.length)], line: Math.floor(rng() * 9), n: 0, need: 1, done: false };
    if (kind === 'kill') {
      w.map = maps[Math.floor(rng() * maps.length)];
      w.mapName = MAPS[w.map].name;
      const [lo, hi] = KEEP.killNeed;
      w.need = Math.max(5, Math.round((lo + Math.floor(rng() * (hi - lo + 1)))));
    } else if (kind === 'boss') {
      w.boss = bosses[Math.floor(rng() * bosses.length)];
      w.bossName = ENEMIES[w.boss].name;
    } else if (kind === 'offer') {
      const whats = Object.keys(KEEP.offers).filter((x) => !on.some((o) => o.kind === 'offer' && o.what === x)); // (0.80.1) never the same offering twice
      w.what = (whats.length ? whats : Object.keys(KEEP.offers))[Math.floor(rng() * (whats.length || Object.keys(KEEP.offers).length))];
      w.need = Math.max(1, Math.round(KEEP.offers[w.what]));
    } else if (kind === 'tell') w.ch = chapter.id;
    const base = KEEP.reward[kind];
    w.reward = { faith: Math.round(base[0] * (0.85 + rng() * 0.3)), stone: base[1] };
    return w;
  }

  /** Something a wish might be waiting for happened. */
  keepEvent(kind, ctx = {}) {
    const k = this.player.keep;
    if (!k || this.trial) return;
    // (0.82.1) a tithe from the hero's road: a little Faith for every kill, more and Wishstone for a boss
    if (kind === 'kill' || kind === 'boss') {
      const acc = k.acc || (k.acc = { faith: 0, stone: 0 });
      const f = acc.faith + (kind === 'boss' ? 12 : 0.25), st = acc.stone + (kind === 'boss' ? 2 : 0.02);
      k.faith += Math.floor(f);
      k.stone += Math.floor(st);
      acc.faith = Math.round((f - Math.floor(f)) * 1000) / 1000;
      acc.stone = Math.round((st - Math.floor(st)) * 1000) / 1000;
    }
    for (const w of k.wishes) {
      if (w.done) continue;
      if (kind === 'kill' && w.kind === 'kill' && w.map === ctx.map) w.n++;
      else if (kind === 'boss' && w.kind === 'boss' && w.boss === ctx.type) w.n++;
      else if (kind === 'tide' && w.kind === 'tide') w.n++;
      else continue;
      if (w.n >= w.need) {
        w.n = w.need;
        w.done = true;
        this.emit('keepWishDone', { who: SETTLERS[w.who].name, kind: w.kind });
      }
    }
  }

  /** Answer a wish at the board: an offering is paid and a story heard here; the rest once they are done. */
  keepAnswer(i) {
    const p = this.player, k = p.keep;
    const w = k && k.wishes[i];
    if (!w || !this.map || this.map.id !== KEEP.map) return;
    if (w.kind === 'offer' && !w.done) {
      const have = w.what === 'fragment' ? p.misc.fragment || 0 : p[w.what] || 0;
      if (have < w.need) return this.emit('keepShort', { what: w.what, need: w.need, have });
      if (w.what === 'fragment') p.misc.fragment = have - w.need;
      else p[w.what] = have - w.need;
      w.done = true;
    }
    if (w.kind === 'tell' && !w.done) {
      w.done = true;
      if (!k.told.includes(w.ch)) k.told.push(w.ch);
      this.emit('keepStory', { ch: w.ch });
    }
    if (!w.done) return;
    const faith = Math.round(w.reward.faith * this.keepMult());
    k.faith += faith;
    k.stone += w.reward.stone;
    k.answered++;
    const s = k.settlers[w.who] || (k.settlers[w.who] = { bond: 0 });
    const before = settlerLevel(s);
    s.bond++;
    const after = settlerLevel(s);
    k.wishes.splice(i, 1);
    this.keepFill();
    this.emit('keepAnswered', { who: SETTLERS[w.who].name, faith, stone: w.reward.stone, level: after > before ? after : 0 });
  }

  /** Swap a wish for another (a little Faith). */
  keepSkip(i) {
    const k = this.player.keep;
    if (!k || !k.wishes[i] || k.wishes[i].done || !this.map || this.map.id !== KEEP.map) return;
    if (k.faith < KEEP.skip) return this.emit('keepShort', { what: 'faith', need: KEEP.skip, have: k.faith });
    k.faith -= KEEP.skip;
    this.keepSpend({ faith: KEEP.skip });
    k.wishes.splice(i, 1);
    this.keepFill();
  }

  /** Raise the keep a tier, at the Hearth: more people, a bigger board. */
  keepTier() {
    const k = this.player.keep;
    const next = k && KEEP.tiers[k.tier + 1];
    if (!next || !this.map || this.map.id !== KEEP.map) return;
    if (k.faith < next.cost.faith || k.stone < next.cost.stone) return this.emit('keepShort', { what: 'tier', need: next.cost.faith, have: k.faith });
    k.faith -= next.cost.faith;
    k.stone -= next.cost.stone;
    this.keepSpend(next.cost);
    const had = new Set(settlersAt(k.tier));
    k.tier++;
    const came = settlersAt(k.tier).filter((id) => !had.has(id));
    for (const id of came) k.settlers[id] = k.settlers[id] || { bond: 0 };
    this.keepFill();
    if (k.tier >= 3) this.unlockGlow('wishkeep');
    this.emit('keepTier', { tier: k.tier, numeral: next.numeral, name: next.name, came: came.map((id) => SETTLERS[id].name) });
  }

  /** Raise a class's hall a level (open once that class is mastered). */
  keepHall(cls) {
    const k = this.player.keep;
    if (!k || !HALLS[cls] || !this.map || this.map.id !== KEEP.map) return;
    if (!this.keepRecord().halls.includes(cls)) return this.emit('keepHallShut', { name: HALLS[cls].name, cls });
    const lvl = k.halls[cls] || 0;
    if (lvl >= KEEP.hallMax) return;
    const cost = KEEP.hallCost(lvl + 1);
    if (k.faith < cost.faith || k.stone < cost.stone) return this.emit('keepShort', { what: 'hall', need: cost.faith, have: k.faith });
    k.faith -= cost.faith;
    k.stone -= cost.stone;
    this.keepSpend(cost);
    k.halls[cls] = lvl + 1;
    this.emit('keepHallUp', { name: HALLS[cls].name, level: lvl + 1 });
  }

  // ---------------------------------------------------------------- (0.81) the keep's heroes and halls
  /** Is this hall standing and raised (level 1+), so its work can be used? */
  hallWorks(cls) {
    const k = this.player.keep;
    return !!k && (k.halls[cls] || 0) >= 1 && this.keepRecord().halls.includes(cls) && !this.wrecked(cls);
  }
  wrecked(id) {
    const k = this.player.keep;
    return !!k && k.builds[id] != null && k.builds[id] <= 0;
  }
  /** Pay from the keep, or say what is short. True if paid. */
  keepPay(cost, what) {
    const k = this.player.keep;
    if (!k || k.faith < (cost.faith || 0) || k.stone < (cost.stone || 0)) {
      this.emit('keepShort', { what: what || 'faith', need: cost.faith || 0, have: k ? k.faith : 0, stone: cost.stone || 0 });
      return false;
    }
    k.faith -= cost.faith || 0;
    k.stone -= cost.stone || 0;
    this.keepSpend(cost);
    return true;
  }
  /** (0.82.1) What is spent on the keep makes it grow (Wishstone counted ten times). */
  keepSpend(cost) {
    const k = this.player.keep;
    if (!k) return;
    const before = keepStage(k);
    k.spent = (k.spent || 0) + (cost.faith || 0) + 10 * (cost.stone || 0);
    const after = keepStage(k);
    if (after > before) {
      this.emit('keepGrew', { stage: after, name: GROWTH.names[after] });
      this.recalcStats(); // (1.9.36) the Kingdom's Favour grows with it
    }
  }
  /** (0.82.1) Build or raise one of the works (a mine, a field). (0.88) Once the keep has grown enough for it. */
  keepWork(id) {
    const k = this.player.keep, W = WORKS[id];
    if (!this.inKeep() || !W) return;
    if (W.stage > keepStage(k)) return this.emit('keepMaxed', { name: W.name, what: 'stage', stage: W.stage });
    const lvl = (k.works[id] || 0) + 1;
    if (lvl > W.max) return this.emit('keepMaxed', { name: W.name, what: 'level' });
    this.keepClock(this.keepNow || 0); // (bank what came in at the old rate first)
    if (!this.keepPay(W.cost(lvl))) return;
    k.works[id] = lvl;
    this.emit('keepWorkUp', { id, name: W.name, level: lvl });
  }
  /** (0.82.1) Raise a building a tier (Common to Immortal), once its hall is at its last level. */
  keepBuildTier(id) {
    const k = this.player.keep;
    if (!this.inKeep() || !BUILD_IDS.includes(id) || (this.tide && this.tide.state === 'on')) return;
    const ready = id === 'hearth' ? k.tier >= 3 : (k.halls[id] || 0) >= KEEP.hallMax;
    if (!ready) return this.emit('keepTierShut', { id });
    const t = (k.btier[id] || 0) + 1;
    if (t > BUILD_TIER.max) return this.emit('keepMaxed', { name: id, what: 'tier' });
    const hurt = k.builds[id] != null ? buildMax(id, k) - k.builds[id] : 0;
    const cost = BUILD_TIER.cost(t);
    // (1.9.33) past Immortal, the Night's Sigils too
    if ((cost.sigils || 0) > (k.sigils || 0)) return this.emit('keepShort', { what: 'sigils', need: cost.sigils, have: k.sigils || 0 });
    if (!this.keepPay(cost)) return;
    k.sigils = (k.sigils || 0) - (cost.sigils || 0);
    k.btier[id] = t;
    if (k.builds[id] != null) k.builds[id] = Math.max(0, buildMax(id, k) - hurt); // (what it had taken, it still has)
    this.keepBuildsUp();
    if (id === 'hearth') this.keepTroopsUp();
    this.emit('keepBuildTier', { id, tier: t, name: id === 'hearth' ? 'The Hearth' : HALLS[id].name });
    if (id === 'hearth' && isKingdom(k)) {
      this.emit('keepKingdom', { name: KINGDOM.name }); // (1.9.33) and the keep becomes a kingdom
      this.unlockGlow('crownlight'); // (1.9.36) and its keeper has the Crownlight, the title and the Royal Mantle
    }
    this.recalcStats(); // (1.9.36) the Kingdom's Favour (a hall of your class, or the kingdom)
  }
  /**
   * (1.9.36) The Royal Tribute: once a day for the account, at the keep, a share of what its people make, more and
   * rarer as it grows (TRIBUTE in wishkeep.js).
   */
  keepTribute() {
    const p = this.player, k = p.keep;
    if (!this.inKeep()) return;
    const stage = keepStage(k), T = tributeOf(stage);
    if (stage < 1) return this.emit('keepTribute', { none: true });
    const day = dayIndex(Date.now());
    if (k.tributeDay === day) return this.emit('keepTribute', { taken: true });
    k.tributeDay = day;
    this.giveMisc('fragment', T.fragments);
    p.dust += T.dust;
    p.tickets += T.tickets;
    k.sigils = (k.sigils || 0) + T.sigils;
    if (T.essence) p.eternalEssence = (p.eternalEssence || 0) + T.essence;
    const items = [];
    const n = Math.floor(T.immortal) + (this.rng() < T.immortal % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const it = rollItem(this.rng, Math.max(1, p.level), { minRarity: 6, weights: [0, 0, 0, 0, 0, 0, 1], cls: this.cls });
      this.giveItem(it);
      items.push(it.name);
    }
    this.emit('keepTribute', { stage, fragments: T.fragments, dust: T.dust, tickets: T.tickets, sigils: T.sigils, essence: T.essence, items });
  }
  /** (1.9.36) The Royal Mantle, a kingdom's keeper's to wear (or not). */
  setRegalia(on) {
    const p = this.player;
    p.regalia = !!on && isKingdom(p.keep);
  }
  inKeep() {
    return !!(this.map && this.map.id === KEEP.map && this.player.keep && this.keepOwns());
  }
  /** (0.82.2) Is the hero in hand the keep's owner (not a party member visiting it)? */
  keepOwns() {
    return this.keepOwner == null || !this.cur || this.cur.pid === this.keepOwner;
  }

  /** Raise a new hero (Faith), of a class whose hall is open: the keep holds few, and good. */
  keepRecruit(cls) {
    const k = this.player.keep;
    if (!this.inKeep() || !TROOPS[cls] || (this.tide && this.tide.state === 'on')) return;
    if (!this.keepRecord().halls.includes(cls)) return this.emit('keepHallShut', { name: HALLS[cls].name, cls });
    if (k.troops.length >= heroCapOf(k)) return this.emit('keepFull', { cap: heroCapOf(k) }); // (1.9.33) a kingdom holds more
    if (!this.keepPay(KEEP.recruit(k.troops.length))) return;
    k.troopN++;
    const names = TROOP_NAMES[cls];
    const used = new Set(k.troops.map((t) => t.name));
    const name = names.find((n) => !used.has(n)) || names[k.troopN % names.length];
    const t = { id: k.troopN, cls, name, lvl: 1, gear: 0, skill: null };
    k.troops.push(t);
    this.keepTroopsUp();
    this.emit('keepRecruited', { name, cls });
  }
  keepDismiss(id) {
    const k = this.player.keep;
    if (!this.inKeep() || (this.tide && this.tide.state === 'on')) return;
    const i = k.troops.findIndex((t) => t.id === id);
    if (i < 0) return;
    const [t] = k.troops.splice(i, 1);
    for (const g of k.armory || []) if (g.hero === t.id) g.hero = null; // (0.82) their gear goes back to the Armory
    this.keepTroopsUp();
    this.emit('keepDismissed', { name: t.name });
  }
  keepTroop(id) {
    const k = this.player.keep;
    return k ? k.troops.find((t) => t.id === id) : null;
  }
  /** Train a hero a level, at the Lodge (its level sets how far). */
  keepTrain(id) {
    const k = this.player.keep, t = this.keepTroop(id);
    if (!this.inKeep() || !t) return;
    if (!this.hallWorks('archer')) return this.emit('keepHallShut', { name: HALLS.archer.name, cls: 'archer', down: this.wrecked('archer') });
    if (t.lvl >= KEEP.trainMax(k.halls.archer, k.btier.archer || 0, k.nightMax)) return this.emit('keepMaxed', { name: t.name, what: 'level' });
    if (!this.keepPay(KEEP.train(t.lvl))) return;
    t.lvl++;
    this.keepTroopsUp();
    this.emit('keepTrained', { name: t.name, lvl: t.lvl });
  }
  /** Arm a hero a point of gear, at the Bastion. */
  keepArm(id) {
    const k = this.player.keep, t = this.keepTroop(id);
    if (!this.inKeep() || !t) return;
    if (!this.hallWorks('warrior')) return this.emit('keepHallShut', { name: HALLS.warrior.name, cls: 'warrior', down: this.wrecked('warrior') });
    if (t.gear >= KEEP.armMax(k.halls.warrior, k.btier.warrior || 0, k.nightMax)) return this.emit('keepMaxed', { name: t.name, what: 'gear' });
    if (!this.keepPay(KEEP.arm(t.gear))) return;
    t.gear++;
    this.keepTroopsUp();
    this.emit('keepArmed', { name: t.name, gear: t.gear });
  }
  /** (0.82) Raise a hero a rarity, at the Hearth: Faith and Ascension Sigils (the night gives them). */
  keepAscend(id) {
    const k = this.player.keep, t = this.keepTroop(id);
    if (!this.inKeep() || !t || (this.tide && this.tide.state === 'on')) return;
    const to = (t.rar || 0) + 1;
    if (to > HERO_RAR_MAX) return this.emit('keepMaxed', { name: t.name, what: 'rarity' });
    const c = HERO_RARITY.ascend(to);
    if (k.sigils < c.sigils) return this.emit('keepShort', { what: 'sigils', need: c.sigils, have: k.sigils });
    if (!this.keepPay({ faith: c.faith })) return;
    k.sigils -= c.sigils;
    t.rar = to;
    this.keepTroopsUp();
    this.emit('keepAscended', { name: t.name, rar: to, cls: t.cls });
  }
  /** (0.82) The Armory: put a piece on a hero (what they wore in that slot goes back), take it off, lock, break down. */
  keepGearOn(gid, hero) {
    const k = this.player.keep;
    if (!k || (this.tide && this.tide.state === 'on')) return;
    const g = k.armory.find((x) => x.id === gid), t = this.keepTroop(Math.floor(Number(hero)));
    if (!g || !t) return;
    for (const o of k.armory) if (o.hero === t.id && o.slot === g.slot) o.hero = null;
    g.hero = t.id;
    this.keepTroopsUp();
    this.emit('keepGeared', { name: t.name, piece: g.name, r: g.r });
  }
  keepGearOff(gid) {
    const k = this.player.keep;
    const g = k && k.armory.find((x) => x.id === gid);
    if (!g || (this.tide && this.tide.state === 'on')) return;
    g.hero = null;
    this.keepTroopsUp();
  }
  keepGearLock(gid) {
    const k = this.player.keep;
    const g = k && k.armory.find((x) => x.id === gid);
    if (g) g.locked = !g.locked;
  }
  /** Break pieces down for Wishstone (never one worn or locked). */
  keepSalvage(ids) {
    const k = this.player.keep;
    if (!k || !Array.isArray(ids)) return;
    const want = new Set(ids.slice(0, ARMORY_MAX).map(String));
    let stone = 0, n = 0;
    k.armory = k.armory.filter((g) => {
      if (!want.has(g.id) || g.hero != null || g.locked) return true;
      stone += HERO_GEAR.salvage(g);
      n++;
      return false;
    });
    if (!n) return;
    k.stone += stone;
    this.emit('keepSalvaged', { n, stone });
  }
  /**
   * (0.82.5) Auto-salvage for Hero gear (null: off; 0 Common up to 5 Ancient): new pieces at or below it are
   * broken down for Wishstone as the night gives them, unless one is a hero's upgrade. Choosing it clears
   * the Armory of such pieces once (never worn or locked ones).
   */
  keepAutoSalvage(to) {
    const k = this.player.keep;
    if (!k) return;
    k.autoSalvageAt = Number.isInteger(to) && to >= 0 && to <= 5 ? to : null;
    if (k.autoSalvageAt == null) return;
    const ids = k.armory.filter((g) => g.hero == null && !g.locked && g.r <= k.autoSalvageAt && !heroGearUpgrade(g, k)).map((g) => g.id);
    if (ids.length) this.keepSalvage(ids);
  }

  /** Put the best piece for each slot on every hero, the rarest heroes choosing first. */
  keepGearBest() {
    const k = this.player.keep;
    if (!k || (this.tide && this.tide.state === 'on')) return;
    for (const g of k.armory) g.hero = null;
    const order = k.troops.slice().sort((a, b) => (b.rar || 0) - (a.rar || 0) || b.lvl - a.lvl);
    for (const slot of HERO_SLOTS) {
      const pool = k.armory.filter((g) => g.slot === slot).sort((a, b) => heroGearScore(b) - heroGearScore(a));
      order.forEach((t, i) => {
        if (pool[i]) pool[i].hero = t.id;
      });
    }
    this.keepTroopsUp();
    this.emit('keepGeared', { all: true });
  }

  /**
   * Teach a hero a skill: physical at the Lodge, magic at the Observatory, up to the hall's rank. (0.83) Into
   * one of four slots (0 and 1 physical, 2 and 3 magic; the second of each from level 6), replacing what is there.
   */
  keepLearn(id, skill, slot) {
    const k = this.player.keep, t = this.keepTroop(id), S = SKILLS[skill];
    if (!this.inKeep() || !t || !S) return;
    const sk = t.skills || (t.skills = [null, null, null, null]);
    let i = Number.isInteger(slot) && slot >= 0 && slot < 4 ? slot : -1;
    if (i < 0) {
      // (no slot named: the school's first empty open slot, else its first)
      const own = [0, 1, 2, 3].filter((j) => skillSlotSchool(j) === S.school && skillSlotOpen(t, j));
      i = own.find((j) => !sk[j]) ?? own[0];
    }
    if (skillSlotSchool(i) !== S.school || !skillSlotOpen(t, i) || sk.includes(skill)) return;
    const hall = S.school === 'phys' ? 'archer' : 'mage';
    if (!this.hallWorks(hall)) return this.emit('keepHallShut', { name: HALLS[hall].name, cls: hall, down: this.wrecked(hall) });
    if ((k.halls[hall] || 0) < S.rank) return this.emit('keepMaxed', { name: S.name, what: 'rank', rank: S.rank, hall: HALLS[hall].name });
    if (!this.keepPay(KEEP.learn)) return;
    sk[i] = skill;
    this.keepTroopsUp();
    this.emit('keepLearned', { name: t.name, skill: S.name, slot: i });
  }
  /** A blessing for the next Tide, at the Observatory. */
  keepBless(id) {
    const k = this.player.keep, B = BLESSINGS[id];
    if (!this.inKeep() || !B || k.blessings.includes(id) || (this.tide && this.tide.state === 'on')) return;
    if (!this.hallWorks('mage')) return this.emit('keepHallShut', { name: HALLS.mage.name, cls: 'mage', down: this.wrecked('mage') });
    if ((k.halls.mage || 0) < B.rank) return this.emit('keepMaxed', { name: B.name, what: 'rank', rank: B.rank, hall: HALLS.mage.name });
    if (!this.keepPay({ faith: B.faith })) return;
    k.blessings.push(id);
    this.emit('keepBlessed', { name: B.name });
  }
  /** (0.99.4) Mark a blessing to be bought by itself before each Night (or not). */
  keepAutoBless(id, on) {
    const k = this.player.keep;
    if (!k || !BLESSINGS[id]) return;
    k.autoBless = (k.autoBless || []).filter((b) => b !== id);
    if (on) k.autoBless.push(id);
    this.emit('keepAutoBless', { id, on: !!on });
  }
  /** (0.99.4) Before a Night: buy each auto blessing not yet bought, that the Observatory can give and the Faith covers. */
  keepBlessAuto() {
    const k = this.player.keep;
    if (!k || !(k.autoBless || []).length || !this.hallWorks('mage')) return;
    const got = [], short = [];
    for (const id of BLESSING_IDS) {
      const B = BLESSINGS[id];
      if (!k.autoBless.includes(id) || k.blessings.includes(id) || (k.halls.mage || 0) < B.rank) continue;
      if (k.faith < B.faith) {
        short.push(B.name);
        continue;
      }
      if (!this.keepPay({ faith: B.faith })) continue;
      k.blessings.push(id);
      got.push(B.name);
    }
    if (got.length || short.length) this.emit('keepBlessAuto', { got, short });
  }
  /** Trade at the Market: 10 Wishstone for Faith, or 100 Faith for Wishstone. */
  keepTrade(dir, n = 1) {
    const k = this.player.keep;
    if (!this.inKeep()) return;
    if (!this.hallWorks('rogue')) return this.emit('keepHallShut', { name: HALLS.rogue.name, cls: 'rogue', down: this.wrecked('rogue') });
    const T = KEEP.trade, L = k.halls.rogue;
    // (0.96) in bulk: n lots (10 Wishstone sold, or T.faithPer Faith spent, each), as many as can be paid for
    const want = Math.max(1, Math.min(1e6, Math.floor(Number(n) || 1)));
    const lots = dir === 'sell' ? Math.min(want, Math.floor(k.stone / 10)) : Math.min(want, Math.floor(k.faith / T.faithPer));
    if (lots <= 0) return dir === 'sell' ? this.keepPay({ stone: 10 }, 'stone') : this.keepPay({ faith: T.faithPer });
    if (dir === 'sell') {
      if (!this.keepPay({ stone: 10 * lots }, 'stone')) return;
      k.faith += T.stoneFor(L) * lots;
      this.emit('keepTraded', { dir, stone: 10 * lots, faith: T.stoneFor(L) * lots });
    } else {
      if (!this.keepPay({ faith: T.faithPer * lots })) return;
      k.stone += T.stoneOut(L) * lots;
      this.emit('keepTraded', { dir, stone: T.stoneOut(L) * lots, faith: T.faithPer * lots });
    }
  }
  /** Mend every damaged building, with Wishstone (one mends KEEP.repairPer). */
  keepRepair() {
    const k = this.player.keep;
    if (!this.inKeep() || (this.tide && this.tide.state === 'on')) return;
    const need = this.keepRepairCost();
    if (!need) return;
    if (k.stone <= 0) return this.emit('keepShort', { what: 'stone', need, have: 0, mend: true });
    // (0.81.1) as much as the Wishstone on hand allows, the Hearth first
    let stone = 0;
    for (const b of BUILD_IDS) {
      if (k.builds[b] == null) continue;
      const max = buildMax(b, k);
      const n = Math.min(k.stone, Math.ceil((max - k.builds[b]) / KEEP.repairPer));
      if (n <= 0) break;
      k.stone -= n;
      stone += n;
      this.keepSpend({ stone: n });
      k.builds[b] = Math.min(max, k.builds[b] + n * KEEP.repairPer);
      if (k.builds[b] >= max) delete k.builds[b];
    }
    this.keepBuildsUp();
    this.emit('keepRepaired', { stone, left: this.keepRepairCost(), hearth: !this.wrecked('hearth') });
  }
  /** (0.81.1) Wishstone it would take to mend every building. */
  keepRepairCost() {
    const k = this.player.keep;
    let stone = 0;
    if (k) for (const b of BUILD_IDS) if (k.builds[b] != null) stone += Math.ceil((buildMax(b, k) - k.builds[b]) / KEEP.repairPer);
    return stone;
  }
  /**
   * (0.81) Faith that came in while away: the host gives the time (the server its own clock), banked up
   * to produce.capHours. The first call only starts the clock.
   */
  keepClock(now) {
    const k = this.player.keep;
    now = Math.floor(Number(now) || 0);
    if (!k || now <= 0) return;
    if (k.last > 0 && now > k.last) {
      // (0.82.1) the Market and the Fields make Faith, the Mine Wishstone; fractions carry over
      const P = KEEP.produce;
      const hours = Math.min(P.capHours, (now - k.last) / 3.6e6);
      const r = keepRates(k, this.hallWorks('rogue'));
      const acc = k.acc || (k.acc = { faith: 0, stone: 0 });
      const f = r.faith * hours + acc.faith, st = r.stone * hours + acc.stone;
      const faith = Math.floor(f), stone = Math.floor(st);
      acc.faith = Math.round((f - faith) * 1000) / 1000;
      acc.stone = Math.round((st - stone) * 1000) / 1000;
      k.faith += faith;
      k.stone += stone;
      if ((faith || stone) && hours >= 0.25) this.emit('keepProduced', { faith, stone, hours: Math.round(hours * 10) / 10, rate: r.faith, srate: Math.round(r.stone * 10) / 10 });
      // (0.86) while you were away, every few hours the Unmade came; the heroes met them alone
      if (hours >= RAID.awayFrom && this.raidsCan()) {
        k.raidAcc = Math.min(24, (k.raidAcc || 0) + hours);
        const n = Math.floor(k.raidAcc / RAID.awayEvery);
        if (n > 0) {
          k.raidAcc -= n * RAID.awayEvery;
          k.raidsDue = Math.min(RAID.awayMax, (k.raidsDue || 0) + n);
        }
      }
    }
    k.last = now;
    if (k.raidsDue > 0 && this.inKeep() && !this.tide) this.keepRaidsAway();
  }

  /** (0.86) The keeper turns surprise raids on or off (at the Hearth). */
  keepRaidsSet(on) {
    const k = this.player.keep;
    if (!k || !this.inKeep()) return;
    k.raidsOn = !!on;
    this.raidT = null;
    this.emit('keepRaidsSet', { on: k.raidsOn });
  }
  /**
   * (1.9.53) Keep going: the next Night is called by itself after one is held (KEEP_AUTO.wait seconds later, so the
   * morning's spoils can be read), until a Night held with fewer than `stars` stars, Night `stop` (0: the last), or a
   * Night lost. { on, stop, stars } as far as given; { halt: true } stops the one counting down (and leaves it on).
   */
  keepAutoNightSet(c) {
    const k = this.player.keep;
    if (!k) return;
    const A = k.autoNight || (k.autoNight = { on: false, stop: 0, stars: 3 });
    if (c.halt) {
      if (this.tide && this.tide.autoNext) {
        this.tide.autoNext = null;
        this.emit('autoNight', { what: 'halted' });
      }
      return;
    }
    if (c.on !== undefined) A.on = !!c.on;
    if (c.stop !== undefined) A.stop = Math.max(0, Math.min(NIGHT.max, Math.floor(Number(c.stop)) || 0));
    if (c.stars !== undefined) A.stars = Math.max(0, Math.min(3, Math.floor(Number(c.stars)) || 0));
    if (!A.on && this.tide && this.tide.autoNext) this.tide.autoNext = null;
    this.emit('keepAutoNightSet', { on: A.on, stop: A.stop, stars: A.stars });
  }
  // =========================================================================
  // The Loom (1.10, Chapter 2 Act II: sim/loom.js)
  // =========================================================================
  /** What Act II's story has opened: the Loom, its cap on the Step, sockets per skill. Kept through rebirths. */
  loomUnlocks(id) {
    const p = this.player;
    const L = p.loom || (p.loom = { open: false, sockets: 0, cap: 0 });
    let changed = false;
    for (const [q, cap] of STEP.capBy) if (q === id && cap > L.cap) { L.cap = cap; L.open = true; changed = true; }
    for (const [q, n] of LOOM_SOCKETS) if (q === id && n > L.sockets) { L.sockets = n; L.open = true; changed = true; }
    if (changed) {
      this.recalcMods();
      this.emit('loomOpen', { cap: L.cap, sockets: L.sockets });
    }
  }
  /** Lengthen the Step `n` levels (as many as the Skeins and the cap allow). */
  loomLengthen(n = 1) {
    const p = this.player, L = p.loom;
    if (!L || !L.open) return;
    let k = 0;
    const want = Math.max(1, Math.min(STEP.max, Math.floor(Number(n) || 1)));
    while (k < want && p.stepLv < L.cap && p.skein >= stepCost(p.stepLv + 1)) {
      p.skein -= stepCost(p.stepLv + 1);
      p.stepLv++;
      k++;
    }
    if (!k) return this.emit('loomShort', { need: p.stepLv >= L.cap ? 0 : stepCost(p.stepLv + 1), have: p.skein, capped: p.stepLv >= L.cap });
    const ms = STEP.milestones.filter((m) => m.at > p.stepLv - k && m.at <= p.stepLv).map((m) => m.name);
    this.emit('stepLonger', { lv: p.stepLv, secs: stepSecs(p.stepLv), n: k, milestones: ms });
  }
  /** Weave thread `id` onto a skill (taking it off wherever else it was). */
  loomWeave(id, slot) {
    const p = this.player, L = p.loom;
    if (!L || !L.open || !SLOT4.has(slot) || !L.sockets) return;
    const t = (p.threads || []).find((x) => x.id === id);
    if (!t) return;
    for (const sl of SLOT4) p.woven[sl] = (p.woven[sl] || []).filter((x) => x !== id);
    if (p.woven[slot].length >= L.sockets) return this.emit('loomFull', { slot, sockets: L.sockets });
    p.woven[slot].push(id);
    this.recalcMods();
    this.emit('threadWoven', { id, slot, k: t.k, r: t.r });
    this.questEvent('weave');
    const most = Math.max(0, ...Object.values(this.mods.patterns || {}));
    if (most >= 2) this.questEvent('pattern', most); // (1.11); (Act IV) how big: 2 or 4
  }
  /**
   * (1.13.8) Weave the best: every socket filled with the best threads you have (woven or not, by rarity, then value),
   * each kind spread across different skills so the same kinds make Patterns.
   */
  loomBest() {
    const p = this.player, L = p.loom;
    if (!L || !L.open || !L.sockets) return;
    const SL = ['q', 'w', 'e', 'r'];
    const score = (t) => t.r * 1000 + threadValue(t.k, t.r, t.v) + (t.k2 ? 500 : 0);
    const pick = (p.threads || []).slice().sort((a, b) => score(b) - score(a) || a.id - b.id).slice(0, SL.length * L.sockets);
    // group by kind (the most common kinds first), then deal them round the four skills
    const n = {};
    for (const t of pick) n[t.k] = (n[t.k] || 0) + 1;
    pick.sort((a, b) => n[b.k] - n[a.k] || a.k.localeCompare(b.k) || score(b) - score(a));
    const woven = { q: [], w: [], e: [], r: [] };
    pick.forEach((t, i) => woven[SL[i % SL.length]].push(t.id));
    p.woven = woven;
    this.recalcMods();
    this.emit('loomBest', { n: pick.length });
    if (pick.length) this.questEvent('weave');
    const most = Math.max(0, ...Object.values(this.mods.patterns || {}));
    if (most >= 2) this.questEvent('pattern', most);
  }
  /** (1.13.8) The Loom's auto-unravel (null: off; a rarity, 0 to 5) and its Never-unravel rarities. */
  loomAuto(at, keep) {
    const p = this.player;
    const n = Math.floor(Number(at)); // (1.31.4: anything that isn't a number switches it off, instead of leaving NaN behind)
    p.loomAutoAt = at == null || at === '' || !Number.isFinite(n) ? null : Math.max(0, Math.min(5, n));
    if (Array.isArray(keep)) p.loomKeep = [...new Set(keep.map((r) => Math.floor(Number(r))).filter((r) => r >= 0 && r <= 7))];
  }
  loomUnweave(id) {
    const p = this.player;
    for (const sl of SLOT4) if (p.woven && p.woven[sl]) p.woven[sl] = p.woven[sl].filter((x) => x !== id);
    this.recalcMods();
    this.emit('threadUnwoven', { id });
  }
  /** Unravel threads into Skeins (never one woven or locked). */
  loomUnravel(ids) {
    const p = this.player;
    const want = new Set((Array.isArray(ids) ? ids : [ids]).map((x) => Math.floor(Number(x))));
    const woven = new Set(Object.values(p.woven || {}).flat());
    let got = 0, n = 0;
    p.threads = (p.threads || []).filter((t) => {
      if (!want.has(t.id) || woven.has(t.id) || t.lock) return true;
      got += UNRAVEL[t.r] || 0;
      n++;
      return false;
    });
    if (!n) return;
    p.skein += got;
    this.emit('threadsUnravelled', { n, skein: got });
  }
  loomLock(id) {
    const t = (this.player.threads || []).find((x) => x.id === id);
    if (t) { t.lock = !t.lock; this.emit('threadLock', { id, lock: t.lock }); }
  }
  /** (1.11) How fast Dimension Step's gauge fills: the Step's own level, and Kindle's 2-pattern. */
  gaugeRate() {
    const pat = this.mods && this.mods.patterns;
    return stepGauge(this.player.stepLv) * (pat && pat.kindle ? 1.15 : 1);
  }
  /** (1.11) Mending: three spare threads of one rarity (to Ancient) and Skeins make one of the next. */
  loomMend(ids) {
    const p = this.player;
    const L = p.loom;
    if (!L || !L.open || !(L.mend || this.loomMendOpen())) return;
    const want = [...new Set((Array.isArray(ids) ? ids : []).map((x) => Math.floor(Number(x))))];
    const woven = new Set(Object.values(p.woven || {}).flat());
    const ts = want.map((id) => p.threads.find((t) => t.id === id)).filter((t) => t && !woven.has(t.id) && !t.lock);
    if (ts.length !== 3 || ts.some((t) => t.r !== ts[0].r) || ts[0].r > mendTop(p.quests)) return this.emit('loomMendNo', { why: 'three' }); // (1.13.8) Immortals too, with Eternal Mending
    const r = ts[0].r, cost = MEND[r];
    if (p.skein < cost) return this.emit('loomMendNo', { why: 'skein', need: cost, have: p.skein });
    p.skein -= cost;
    const gone = new Set(ts.map((t) => t.id));
    p.threads = p.threads.filter((t) => !gone.has(t.id));
    const w = [0, 0, 0, 0, 0, 0, 0, 0];
    w[r + 1] = 1;
    const t = rollThread(() => this.rng(), p.threadN++, { floor: r + 1, weights: w });
    p.threads.push(t);
    this.emit('threadMended', { id: t.id, k: t.k, k2: t.k2, r: t.r, cost });
    p.mends = (p.mends || 0) + 1; // (1.12.5) remembered, so a mend before the quest counts
    this.questEvent('mend');
  }
  /** (1.11) Mending opens with Act III's Patterns quest. */
  loomMendOpen() {
    const st = this.player.quests && this.player.quests.l3_patterns;
    return !!st && (st.s === 'done' || st.s === 'ready' || st.s === 'active');
  }

  /** A thread found (`kind` a key of THREAD_DROP); a full bag unravels the least of them. */
  giveThread(kind, x, z, sure = false) {
    const p = this.player, D = THREAD_DROP[kind];
    if (!D || this.trial || (!sure && this.rng() >= D.chance)) return null;
    const t = rollThread(() => this.rng(), p.threadN++, D);
    if (p.loomAutoAt != null && t.r <= p.loomAutoAt && !(p.loomKeep || []).includes(t.r)) {
      // (1.13.8) auto-unravel: a new thread at or under the chosen rarity goes straight to Skeins
      p.skein += UNRAVEL[t.r] || 0;
      this.emit('threadAutoUnravel', { k: t.k, r: t.r, skein: UNRAVEL[t.r] || 0, x, z });
      return null;
    }
    p.threads.push(t);
    if (p.threads.length > THREAD_BAG) {
      // the bag is full: the least of the unwoven, unlocked ones comes apart into Skeins
      const woven = new Set(Object.values(p.woven || {}).flat());
      const spare = p.threads.filter((o) => !woven.has(o.id) && !o.lock).sort((a, b) => a.r - b.r || a.id - b.id)[0];
      if (spare) {
        p.threads = p.threads.filter((o) => o !== spare);
        p.skein += UNRAVEL[spare.r] || 0;
      }
    }
    this.emit('threadFound', { id: t.id, k: t.k, k2: t.k2, r: t.r, x, z });
    return t;
  }
  giveSkein(n, x, z) {
    if (!(n > 0) || this.trial) return;
    this.player.skein += n;
    this.emit('skeinFound', { n, x, z });
  }
  /** What a kill pays from the Loom: Act II's foes and bosses, and Nightmare bosses once the Loom is open. */
  loomDrops(e) {
    const p = this.player;
    if (this.mode !== 'explore' || this.trial || e.def.summon || e.noLoot) return;
    const M = this.map && MAPS[this.map.id];
    const nmBoss = e.def.boss && this.worldTier() === NIGHTMARE_TIER && p.loom && p.loom.open;
    if (e.type === 'regent' || e.type === 'threadbearer') { this.giveSkein(SKEIN_DROP.regent * (e.type === 'threadbearer' ? 2 : 1), e.x, e.z); this.giveThread('regent', e.x, e.z); return; } // (1.11) Thread-Bearer: twice the Skeins
    if (e.type === 'weight') { this.giveSkein(SKEIN_DROP.regent * 2, e.x, e.z); this.giveThread('regent', e.x, e.z); this.giveThread('regent', e.x, e.z); return; } // (Act IV)
    if (e.type === 'clockless' || e.type === 'orison') { this.giveSkein(SKEIN_DROP.regent, e.x, e.z); this.giveThread('regent', e.x, e.z); return; } // (1.11); (Act IV) Orison
    if (e.type === 'seneschal') { this.giveSkein(SKEIN_DROP.boss, e.x, e.z); this.giveThread('boss', e.x, e.z); return; }
    if (nmBoss) { this.giveSkein(SKEIN_DROP.nightmare, e.x, e.z); this.giveThread('nightmare', e.x, e.z); return; }
    if (!M || !M.act2) return;
    if (e.elite || e.rare) { this.giveSkein(SKEIN_DROP.elite, e.x, e.z); this.giveThread('elite', e.x, e.z); return; }
    const S = SKEIN_DROP.mob;
    if (this.rng() < S.chance) this.giveSkein(S.min + Math.floor(this.rng() * (S.max - S.min + 1)), e.x, e.z);
    this.giveThread('mob', e.x, e.z);
  }

  /** (1.9.53) After a Night held: the next one to call by itself, or why not (null when Keep going is off). */
  autoNightAfter(L, starCount) {
    const A = this.player.keep.autoNight;
    if (!A || !A.on) return null;
    const next = L + 1;
    if (starCount < A.stars) return { stop: 'stars', n: starCount, want: A.stars };
    if (next > NIGHT.max) return { stop: 'last' };
    if (A.stop && next > A.stop) return { stop: 'at', at: A.stop };
    return { next };
  }

  /** (0.86) Can raids come: a keep with heroes that has held a night, raids not turned off. */
  raidsCan() {
    const k = this.player.keep;
    return !!(k && k.raidsOn !== false && k.troops.length && (k.nightMax || 0) >= 1);
  }
  /** (0.86) In your keep, between nights: now and then, a raid. */
  stepRaidClock(dt) {
    if (!this.inKeep() || !this.keepOwns() || !this.raidsCan()) return;
    if (this.raidT == null) {
      const rng = this.streamRng('raid', this.player.keep.raids * 31 + this.player.keep.tides * 7 + 1);
      this.raidT = RAID.every[0] + rng() * (RAID.every[1] - RAID.every[0]);
    }
    this.raidT -= dt;
    if (this.raidT <= 0) {
      this.raidT = null;
      this.keepRaidStart(false);
    }
  }
  /** (0.86) A raid: one wave, a little below your best Night, after a few seconds of horns (none when away). */
  keepRaidStart(away) {
    const k = this.player.keep;
    if (!this.inKeep() || (this.tide && this.tide.state === 'on')) return;
    const L = raidLevel(k);
    this.keepTroopsUp();
    this.keepBuildsUp();
    this.tide = {
      state: 'on', raid: true, away: !!away, wave: 0, waves: 1, next: away ? 0 : RAID.warn, seed: k.raids * 211 + k.tides * 13 + (this.ticks % 9973),
      night: NIGHT.power(L), level: L, blessPow: 1 + 0.1 * (k.btier.mage || 0), hearthDmg: 1 + 0.04 * (k.btier.hearth || 0), bless: [], echo: 1,
      mcd: { judge: 0, bless: 0, hallow: 0 }, zones: [], lost: 0, inc: 0, icd: 0, omen: null, fell: 0, stolen: 0, caught: 0, corpses: [], stars: [], starT: 4, boss: 0,
    };
    for (const tr of this.troops) tr.unbroken = !!(tr.fx && tr.fx.armor);
    if (!away) this.emit('raidWarn', { in: RAID.warn, level: L });
    if (this.player.keepWalk) this.keepWalkSet(false); // (0.91) the god is wanted above
  }
  /** (0.86) The raids the heroes met while you were away, fought out now (quickly, unseen), and a word on how they went. */
  keepRaidsAway() {
    const k = this.player.keep;
    const n = k.raidsDue || 0;
    k.raidsDue = 0;
    if (!n || !this.raidsCan()) return;
    const outer = this.events;
    const dt = 0.05;
    const out = [];
    for (let i = 0; i < n; i++) {
      this.events = [];
      this.quietKills = true;
      this.keepRaidStart(true);
      for (let j = 0; j < 90 / dt && this.tide && this.tide.state === 'on'; j++) {
        this.stepTide(dt);
        if (!this.tide || this.tide.state !== 'on') break;
        for (const e of this.enemies) {
          if (!e.tide || e.dead) continue;
          [e.px, e.pz, e.moving] = [e.x, e.z, false];
          if (e.hitFlash > 0) e.hitFlash -= dt;
          this.stepTideFoe(e, dt);
        }
        this.enemies = this.enemies.filter((e) => !(e.tide && e.dead));
      }
      if (this.tide && this.tide.state === 'on') this.tideEnd(false); // (it ran long: the dark had its way)
      const end = this.events.find((e) => e.type === 'raidEnd');
      if (end) out.push(end);
      this.quietKills = false;
      this.tide = null;
      this.enemies = this.enemies.filter((e) => !e.tide);
    }
    this.events = outer;
    this.keepTroopsUp();
    this.keepBuildsUp();
    this.emit('keepRaidsAway', {
      raids: out.length, held: out.filter((r) => r.won).length,
      faith: out.reduce((a, r) => a + (r.faith || 0), 0), stone: out.reduce((a, r) => a + (r.stone || 0), 0),
      gear: out.flatMap((r) => r.gear || []), wrecked: [...new Set(out.flatMap((r) => r.wrecked || []))],
    });
  }

  /** The keep's buildings as the world uses them (where, how big, how hurt). */
  keepBuildsUp() {
    const k = this.player.keep;
    if (!this.inKeep()) return (this.keepBuilds = []);
    const at = { hearth: { x: 0, z: 0, r: 2.2 } };
    for (const o of this.obstacles) if (o.kind === 'house' && o.hall) at[o.hall] = { x: o.x, z: o.z, r: 3.4 };
    this.keepBuilds = BUILD_IDS.filter((b) => at[b]).map((b) => {
      const max = buildMax(b, k);
      return { id: b, x: at[b].x, z: at[b].z, r: at[b].r, max, hp: k.builds[b] != null ? Math.min(max, k.builds[b]) : max, wardT: 0 };
    });
  }
  /** The keep's heroes in the world, from the keep (keeping where they stand and how hurt they are). */
  keepTroopsUp() {
    const k = this.player.keep;
    if (!this.inKeep()) return (this.troops = []);
    const old = new Map((this.troops || []).map((t) => [t.id, t]));
    const n = k.troops.length;
    // (0.82) posts between the Hearth and the halls, spread over them (the Unmade come for the halls first)
    const halls = this.obstacles.filter((o) => o.kind === 'house' && o.hall);
    this.troops = k.troops.map((src, i) => {
      const st = troopStats(src, k.armory); // (0.82) rarity and Hero gear
      const a = halls.length ? dAtan2(halls[i % halls.length].z, halls[i % halls.length].x) + (i >= halls.length ? 0.35 : 0) : (i / Math.max(1, n)) * Math.PI * 2 + 0.4;
      const pr = halls.length ? 10.5 - (i >= halls.length ? 3 : 0) : 5.2;
      const post = { x: dCos(a) * pr, z: dSin(a) * pr };
      const o = old.get(src.id);
      const t = o || { id: src.id, x: post.x, z: post.z, facing: a + Math.PI, hp: st.hp, atkT: 0.5, scd: {}, dead: false, swing: 0 };
      const frac = o ? o.hp / o.maxHp : 1;
      const skills = troopSkills(src);
      Object.assign(t, { cls: src.cls, name: src.name, gender: troopGender(src), lvl: src.lvl, gear: src.gear, skills, support: troopSupport(src), rar: st.rar, post, maxHp: st.hp, dmg: st.dmg, cd: st.cd, range: st.range, speed: st.speed, splash: st.splash || 0, crit: st.crit || 0, critX: st.critX || 2, dodge: st.dodge || 0, arc: st.arc || 0, bulwark: st.bulwark || 0, guard: st.guard, leech: st.leech, focus: st.focus, siege: st.siege, fx: st.fx });
      // (0.83) each skill its own cooldown, the first ones staggered so a hero does not open with all four
      t.scd = t.scd || {};
      skills.forEach((sk, j) => {
        if (t.scd[sk] == null) t.scd[sk] = 1.5 + j * 1.2;
      });
      t.hp = Math.max(t.dead ? 0 : 1, Math.round(st.hp * frac));
      t.px = t.x;
      t.pz = t.z;
      return t;
    });
  }

  /** (0.99.4) Choose the next Night's level (what holding N, or the Hearth, calls): 1 up to one past the best held. */
  keepNightPick(level) {
    const k = this.player.keep;
    if (!k || !this.inKeep()) return;
    const L = Math.max(1, Math.min(NIGHT.max, (k.nightMax || 0) + 1, Math.floor(Number(level)) || 1));
    if (k.night === L) return;
    k.night = L;
    this.emit('nightPick', { level: L, top: Math.min(NIGHT.max, (k.nightMax || 0) + 1) });
  }
  /** Call the night: a Tide, three waves of the Unmade for the keep's buildings. Its heroes fight; its god works miracles. */
  keepTideStart(level) {
    const k = this.player.keep;
    // (0.99.4) a raid still only horns (none of it here yet): the Night you call takes its place. One already
    // fighting: say so (the call used to vanish, and the raid's lower Night read as the one you called)
    if (this.tide && this.tide.state === 'on' && this.tide.raid && this.tide.wave === 0 && this.inKeep()) this.tide = null;
    if (this.tide && this.tide.state === 'on' && this.inKeep()) return this.emit('nightBusy', { raid: !!this.tide.raid, level: this.tide.level });
    if (!this.inKeep() || this.player.dead) return;
    // (0.82) at a Night level: up to one past the highest held
    const L = Math.max(1, Math.min(NIGHT.max, k.nightMax + 1, Math.floor(Number(level)) || k.night || 1));
    k.night = L;
    this.raidT = null; // (0.86) a night called resets the raid clock
    if (this.player.keepWalk) this.keepWalkSet(false); // (0.91) the god is wanted above
    if (this.wrecked('hearth')) return this.emit('keepShort', { what: 'repair', need: Math.ceil(buildMax('hearth', k) / KEEP.repairPer), have: k.stone });
    const T = KEEP.tide;
    this.keepBlessAuto(); // (0.99.4) the blessings chosen at the Observatory, bought now if there is the Faith
    this.keepTroopsUp();
    this.keepBuildsUp();
    const rec = this.keepRecord();
    this.tide = {
      state: 'on', wave: 0, next: 3, seed: k.tides * 101 + k.answered * 7 + (this.ticks % 9973),
      night: NIGHT.power(L), level: L, blessPow: 1 + 0.1 * (k.btier.mage || 0), hearthDmg: 1 + 0.04 * (k.btier.hearth || 0), bless: k.blessings.slice(), echo: 1 + 0.1 * rec.echoes.length,
      mcd: { judge: 0, bless: 0, hallow: 0 }, zones: [], lost: 0, inc: 0, icd: 0,
      // (0.84) waves by Night, its omen, and what the stars are measured on
      waves: NIGHT.waves(L), omen: nightOmen(L), omen2: nightOmen2(L), fell: 0, stolen: 0, caught: 0, corpses: [], stars: [], starT: 4, boss: 0,
    };
    if (this.omenOn('fog')) for (const tr of this.troops) if (tr.range > 3) tr.range *= 0.65; // (until the morning's keepTroopsUp)
    k.blessings = []; // (they are for this night)
    for (const tr of this.troops) tr.unbroken = !!(tr.fx && tr.fx.armor); // (0.82) Unbroken: once a night
    this.emit('tideStart', { waves: this.tide.waves, heroes: this.troops.length, bless: this.tide.bless, level: L, omen: this.tide.omen, omen2: this.tide.omen2 });
  }

  stepTide(dt) {
    const t = this.tide;
    if (t.state !== 'on') {
      t.after = (t.after || 0) + dt;
      if (t.autoNext) {
        // (1.9.53) Keep going: the next Night, once the morning has been read (and only while the keeper is still here)
        if (!this.inKeep() || this.player.dead || this.wrecked('hearth')) {
          t.autoNext = null;
          this.emit('autoNight', { what: 'halted' });
        } else if (t.after >= KEEP_AUTO.wait) {
          const L = t.autoNext;
          this.tide = null;
          this.keepTideStart(L);
          return;
        }
      }
      if (t.after > 10 && !t.autoNext) this.tide = null;
      return;
    }
    for (const c in t.mcd) if (t.mcd[c] > 0) t.mcd[c] = Math.max(0, t.mcd[c] - dt);
    if (t.icd > 0) t.icd = Math.max(0, t.icd - dt);
    if (t.chan != null) this.stepIncarnateChannel(dt); // (0.85)

    if (t.inc > 0) {
      t.inc -= dt;
      if (t.inc <= 0) this.incarnateEnd(false);
    }
    for (const b of this.keepBuilds || []) if (b.wardT > 0) b.wardT -= dt;
    if (t.zones && t.zones.length) {
      // (0.87) Hallowed Ground: it fades; heroes on it heal
      for (const zo of t.zones) zo.t -= dt;
      t.zones = t.zones.filter((zo) => zo.t > 0);
      for (const tr of this.troops) if (!tr.dead && tr.hp < tr.maxHp && this.hallowed(tr.x, tr.z)) this.troopMend(tr, tr.maxHp * MIRACLES.hallow.regen * dt);
    }
    this.stepTideOmen(dt);
    this.stepTroops(dt);
    const hearth = (this.keepBuilds || []).find((b) => b.id === 'hearth');
    if (hearth && hearth.hp <= 0) return this.tideEnd(false);
    if (this.enemies.some((e) => e.tide && !e.dead)) return;
    if (t.wave >= (t.waves || KEEP.tide.waves)) return this.tideEnd(true);
    t.next -= dt;
    if (t.next <= 0) this.tideWave();
  }

  tideWave() {
    const t = this.tide, k = this.player.keep, T = KEEP.tide;
    const W = t.waves || T.waves, L = t.level || 1;
    t.wave++;
    t.next = T.gap;
    const rng = this.streamRng('tide', t.seed * 13 + t.wave);
    let n = T.perWave(k.tier) + (t.wave === W ? 2 : 0) + NIGHT.extra(L); // (0.82) more on deeper nights
    if (this.omenOn('legion')) n = Math.round(n * 4 / 3); // (0.84)
    const gates = this.map.gates || [{ x: this.radius - 4, z: 0 }];
    let gi = 0;
    const gate = () => gates[gi++ % gates.length];
    for (let i = 0; i < n; i++) this.spawnTideFoe(T.roster[Math.floor(rng() * T.roster.length)], gate(), rng);
    // (0.84) the night's stranger children
    const sp = t.raid ? tideSpecials(L, 2, 3) : tideSpecials(L, t.wave, W); // (0.86) a raid: a night's middle, never its king
    let specials = 0;
    for (const type of Object.keys(sp)) {
      for (let j = 0; j < sp[type]; j++) {
        const g = gate();
        const pack = FOES[type].pack || 1;
        for (let m = 0; m < pack; m++) this.spawnTideFoe(type, { x: g.x + (m % 3 - 1) * 1.2, z: g.z + Math.floor(m / 3) * 1.2 }, rng);
        specials += pack;
      }
    }
    if (sp.tidecaller) this.emit('tideBoss', { name: FOES.tidecaller.name });
    this.emit('tideWave', { wave: t.wave, of: W, n: n + specials, specials: Object.keys(sp) });
  }

  /** (0.86) A raid's end: a share of a night's pay, maybe a piece of Hero gear; no stars, no new Night. */
  raidEnd(won, wrecked, L) {
    const t = this.tide, k = this.player.keep;
    if (!won) return this.emit('raidEnd', { won: false, wrecked, level: L, away: t.away });
    k.raids++;
    const thieves = 0.05 * t.caught - Math.min(0.5, 0.1 * Math.max(0, t.stolen - t.caught));
    const R = NIGHT.reward(L) * RAID.pay * (1 + thieves);
    const faith = Math.round((40 + 10 * k.tier) * this.keepMult() * R);
    const stone = Math.round((6 + 2 * k.tier) * R);
    k.faith += faith;
    k.stone += stone;
    const rng = this.streamRng('raidgear', t.seed * 5 + L);
    const gear = [];
    if (rng() < RAID.gear) {
      const g = rollHeroGear(rng, L, 'g' + ++k.gearN);
      if ((k.autoSalvageAt != null && g.r <= k.autoSalvageAt && !heroGearUpgrade(g, k)) || k.armory.length >= ARMORY_MAX) k.stone += HERO_GEAR.salvage(g);
      else {
        k.armory.push(g);
        gear.push({ r: g.r, slot: g.slot, name: g.name });
      }
    }
    this.emit('raidEnd', { won: true, faith, stone, gear, wrecked, level: L, away: t.away, stolen: t.stolen - t.caught });
  }

  /** (0.84) One of the Tide's enemies, at a gate, with the night's numbers. */
  spawnTideFoe(type, g, rng) {
    const t = this.tide, F = FOES[type];
    const e = this.spawnEnemy(type, { x: g.x, z: g.z, level: KEEP.tide.level });
    e.home = null;
    e.aggro = true;
    e.tide = true;
    e.noLoot = true; // (the night pays in Faith and Wishstone when it is held, not in loot: no farming the dark)
    e.maxHp = e.hp = Math.round(F.hp * t.night * (this.omenOn('ironhide') ? 1.25 : 1));
    e.tdmg = F.dmg * t.night;
    e.tbdmg = F.dmg * NIGHT.siege(t.level || 1); // (0.82) what a building takes (stone outlasts flesh)
    e.tAtk = 0.6 + rng() * 0.6;
    e.tTarget = null;
    e.tRe = 0;
    if (F.role === 'boss') [e.slamT, e.callT] = [3, F.call.cd * 0.5];
    if (F.role === 'mourn') e.raiseT = F.raise.cd * 0.6;
    return e;
  }

  /** (0.84) The night's omen at work, and the Veilbearers' shroud and the Mourners' dead kept up to date. */
  stepTideOmen(dt) {
    const t = this.tide;
    if (this.enemies.some((e) => e.gone)) this.enemies = this.enemies.filter((e) => !e.gone); // (thieves into the dark)
    const foes = this.enemies.filter((e) => e.tide && !e.dead);
    const veils = foes.filter((e) => FOES[e.type] && FOES[e.type].veil && e.state !== 'spawn');
    for (const e of foes) e.veiled = veils.some((v) => v !== e && dist(v.x, v.z, e.x, e.z) <= FOES.veilbearer.veil.r);
    // (0.92) a Rotmother's rot: heroes near her mend by half
    const rots = foes.filter((e) => FOES[e.type] && FOES[e.type].rot && e.state !== 'spawn');
    for (const tr of this.troops) tr.rotT = !tr.dead && rots.some((e) => dist(e.x, e.z, tr.x, tr.z) <= FOES.rotmother.rot.r + e.radius) ? 0.5 : 0;
    t.corpses = t.corpses.filter((c) => this.time - c.at < 20);
    // Starfall: where the fighting is
    if (this.omenOn('starfall')) {
      for (const st of t.stars) st.t -= dt;
      for (const st of t.stars.filter((x) => x.t <= 0)) {
        for (const tr of this.troops) if (!tr.dead && dist(tr.x, tr.z, st.x, st.z) <= st.r) this.troopHurt(tr, st.dmg);
        for (const e of foes) if (dist(e.x, e.z, st.x, st.z) <= st.r + e.radius) this.troopStrike(e, e.maxHp * 0.12, false);
        this.emit('starFall', { x: st.x, z: st.z, r: st.r });
      }
      t.stars = t.stars.filter((x) => x.t > 0);
      t.starT -= dt;
      const live = this.troops.filter((tr) => !tr.dead);
      if (t.starT <= 0 && live.length && foes.length) {
        t.starT = 3.5;
        const rng = this.streamRng('star', t.seed + this.ticks);
        const tr = live[Math.floor(rng() * live.length)];
        const a = rng() * Math.PI * 2, d = rng() * 3;
        const st = { x: tr.x + dCos(a) * d, z: tr.z + dSin(a) * d, r: 2.6, t: 1.2, dmg: FOES.unnamed.dmg * t.night * 1.5 };
        t.stars.push(st);
        this.emit('starWarn', { x: st.x, z: st.z, r: st.r, t: st.t });
      }
    }
  }

  /** (0.84) One of the Tide's enemies falls: what it leaves behind. */
  tideFoeDown(e) {
    const t = this.tide, F = FOES[e.type];
    if (!F) return;
    if (F.role === 'thief' && e.loot) {
      t.caught++;
      this.emit('thiefCaught', { x: e.x, z: e.z });
    }
    if (F.burst) {
      // a Cinderling bursts
      for (const tr of this.troops) if (!tr.dead && dist(tr.x, tr.z, e.x, e.z) <= F.burst.r) this.troopHurt(tr, e.tdmg * F.burst.x);
      if (this.inField() && !this.player.dead && dist(this.player.x, this.player.z, e.x, e.z) <= F.burst.r) this.incarnateHurt(e.tdmg * F.burst.x);
      this.emit('cinderBurst', { x: e.x, z: e.z, r: F.burst.r });
    }
    if (F.role === 'boss') {
      t.boss++;
      this.emit('tideBossDown', { name: F.name, x: e.x, z: e.z });
    }
    if (F.split && t.state === 'on') {
      // (0.92) a Rotmother breaks into Rotlings
      const rng = this.streamRng('rot', t.seed + e.id);
      for (let i = 0; i < F.split.n; i++) {
        const a = (i / F.split.n) * Math.PI * 2;
        const o = this.spawnTideFoe(F.split.into, { x: e.x + dCos(a) * 1.4, z: e.z + dSin(a) * 1.4 }, rng);
        o.state = 'chase';
        this.pushOut(o, o.radius);
      }
      this.emit('rotSplit', { x: e.x, z: e.z, n: F.split.n });
    }
    if (!F.big && F.role !== 'mourn' && !e.raised) t.corpses.push({ type: e.type, x: e.x, z: e.z, at: this.time });
  }

  tideEnd(won) {
    const t = this.tide, k = this.player.keep;
    t.state = won ? 'won' : 'lost';
    t.after = 0;
    this.dummyUp(); // (1.15) the dummy back by the Hearth
    t.inc = 0; // (0.81.1)
    t.chan = null; // (0.85)
    this.enemies = this.enemies.filter((e) => !e.tide || e.dead); // (on a loss, the rest melt back into the dark)
    // what the buildings took stays until it is mended (at the Hearth, with Wishstone)
    for (const b of this.keepBuilds || []) {
      if (b.hp >= b.max) delete k.builds[b.id];
      else k.builds[b.id] = Math.max(0, Math.round(b.hp));
    }
    // the fallen get up at morning
    for (const tr of this.troops || []) {
      tr.dead = false;
      tr.hp = tr.maxHp;
    }
    const wrecked = (this.keepBuilds || []).filter((b) => b.hp <= 0).map((b) => (b.id === 'hearth' ? 'the Hearth' : HALLS[b.id].name));
    const L = t.level || 1;
    if (won && k.statue && t.posT > 10) {
      // (0.92) a night (or raid) the Seraph fought in and held
      k.statue.nights++;
      this.statueXp(STATUE.held * STATUE.kill(L, null) * (t.raid ? 0.35 : 1) * (L >= k.statue.lvl - 2 ? 1 : STATUE.low));
    }
    if (t.raid) return this.raidEnd(won, wrecked, L);
    if (!won) return this.emit('tideEnd', { won: false, wrecked, level: L, autoStop: this.player.keep.autoNight && this.player.keep.autoNight.on ? { stop: 'lost' } : null });
    // (0.82.1) a held night: the keep's people mend a quarter of every building by morning, free
    for (const b of BUILD_IDS) {
      if (k.builds[b] == null) continue;
      const max = buildMax(b, k);
      k.builds[b] = Math.min(max, k.builds[b] + Math.round(max * 0.25));
      if (k.builds[b] >= max) delete k.builds[b];
    }
    this.keepBuildsUp();
    k.tides++;
    // (0.84) stars: held (always, here); no hall wrecked; no hero fell. The first time each is won on a Night pays Sigils.
    const stars = 1 | (wrecked.length ? 0 : 2) | (t.fell ? 0 : 4);
    const had = k.stars[L] || 0;
    const fresh = stars & ~had;
    k.stars[L] = had | stars;
    const newStars = ((fresh & 1) ? 1 : 0) + ((fresh & 2) ? 1 : 0) + ((fresh & 4) ? 1 : 0);
    const starCount = ((stars & 1) ? 1 : 0) + ((stars & 2) ? 1 : 0) + ((stars & 4) ? 1 : 0);
    // (0.84) the omen pays; a thief who got away costs a tenth (half at most), one caught gives a twentieth back
    const omenPay = (t.omen ? OMENS[t.omen].pay : 0) + (t.omen2 ? OMENS[t.omen2].pay : 0); // (0.92) two on a deep Night
    const thieves = 0.05 * t.caught - Math.min(0.5, 0.1 * Math.max(0, t.stolen - t.caught));
    if (t.boss) k.bosses += t.boss;
    const R = NIGHT.reward(L) * (1 + omenPay + thieves + 0.5 * (t.boss ? 1 : 0));
    const faith = Math.round((40 + 10 * k.tier) * this.keepMult() * R);
    const stone = Math.round((6 + 2 * k.tier) * R);
    k.faith += faith;
    k.stone += stone;
    // (0.82) Ascension Sigils and Hero gear, more and rarer the deeper the night
    const sigils = NIGHT.sigils(L) + newStars * NIGHT.starSigils(L) + (t.boss ? 3 : 0);
    k.sigils += sigils;
    const first = L > k.nightMax;
    if (first) k.nightMax = L;
    const rng = this.streamRng('herogear', t.seed * 7 + L);
    const got = [];
    let salvaged = 0;
    let auto = 0;
    const pieces = NIGHT.pieces(L) + (starCount === 3 ? 1 : 0) + (t.boss ? 1 : 0); // (0.84) a flawless night, a felled Tidecaller
    for (let i = 0; i < pieces; i++) {
      let g = rollHeroGear(rng, L, 'g' + ++k.gearN);
      if (t.boss && i === pieces - 1) {
        // the Tidecaller's own: Epic at least (Mythic from Night 10, Ancient from 20)
        const floor = L >= 20 ? 5 : L >= 10 ? 4 : 3;
        for (let j = 0; j < 200 && g.r < floor; j++) g = rollHeroGear(rng, Math.min(NIGHT.max, L + 4 + j), 'g' + k.gearN);
        if (g.r < floor) g.r = floor;
      }
      if (k.autoSalvageAt != null && g.r <= k.autoSalvageAt && !heroGearUpgrade(g, k)) {
        salvaged += HERO_GEAR.salvage(g); // (0.82.5) auto-salvage: broken down as it comes (never a hero's upgrade)
        auto++;
        continue;
      }
      if (k.armory.length >= ARMORY_MAX) {
        salvaged += HERO_GEAR.salvage(g); // (a full Armory: broken down for Wishstone at once)
        continue;
      }
      k.armory.push(g);
      got.push({ r: g.r, slot: g.slot, name: g.name });
    }
    k.stone += salvaged;
    this.keepEvent('tide');
    // (1.9.53) Keep going: call the next one by itself, or say why it stops here
    const go = this.autoNightAfter(L, starCount);
    if (go && go.next) t.autoNext = go.next;
    this.emit('tideEnd', { won: true, faith, stone, wrecked, level: L, sigils, gear: got, salvaged, auto, first, stars, newStars, omen: t.omen, omen2: t.omen2, stolen: t.stolen - t.caught, caught: t.caught, boss: t.boss, autoNext: go && go.next ? go.next : 0, autoWait: KEEP_AUTO.wait, autoStop: go && go.stop ? go : null });
  }

  /** Damage to a building (a ward stops it). */
  hurtBuild(b, dmg, from) {
    if (b.hp <= 0 || b.wardT > 0) return;
    b.hp = Math.max(0, b.hp - dmg);
    this.emit('buildHit', { id: b.id, x: b.x, z: b.z, hp: Math.round(b.hp), max: b.max, fx: from ? from.x : b.x, fz: from ? from.z : b.z });
    if (b.hp <= 0) this.emit('buildWrecked', { id: b.id, x: b.x, z: b.z, name: b.id === 'hearth' ? 'The Hearth' : HALLS[b.id].name });
  }

  /** A Tide's enemy: the nearest of the keep's heroes if one is close, else the nearest standing building. */
  stepTideFoe(e, dt) {
    if (e.state === 'spawn') {
      e.t -= dt;
      if (e.t <= 0) e.state = 'chase';
      return;
    }
    if (!this.tide || this.tide.state !== 'on') return;
    const F = FOES[e.type] || FOES.hush;
    const T = KEEP.tide;
    // (0.83) slows wear off; a stunned foe stands; one Challenged fights its challenger
    if (e.slowT > 0) e.slowT -= dt;
    if (e.judgedT > 0) e.judgedT -= dt; // (0.87)
    const holy = this.hallowed(e.x, e.z, e.radius); // (0.87) Hallowed Ground slows them, and shelters the buildings
    if (e.stunT > 0) {
      e.stunT -= dt * (F.big ? 2 : 1); // (0.84) the big ones shrug off half
      return;
    }
    if (F.role === 'breaker' || F.role === 'thief' || F.role === 'boss' || F.role === 'duel') e.tTauntT = 0; // (0.84) not to be Challenged (0.92: nor an Oathbreaker)
    // (0.92) an Oathbreaker keeps to its chosen while they stand; a Gloamwing hunts the back line
    if (F.role === 'duel' && (!e.duel || e.duel.dead)) e.duel = this.duelPick();
    if (F.role === 'duel' && e.duel) [e.tTarget, e.tRe] = [e.duel, 1];
    if (F.role === 'dive' && (!e.tTarget || e.tTarget.dead || e.tTarget.max != null || e.tRe <= 0)) [e.tTarget, e.tRe] = [this.divePick(e) || e.tTarget, 1];
    // (0.84) each of the stranger children has its own way
    if (F.role === 'boss' && this.tideBossTurn(e, F, dt)) return;
    if (F.role === 'mourn') this.mournerTurn(e, F, dt);
    if (F.role === 'thief') return this.thiefTurn(e, F, dt);
    if (F.role === 'breaker' && (!e.tTarget || !(e.tTarget.max != null && e.tTarget.r != null) || e.tTarget.hp <= 0)) e.tTarget = this.nearestBuild(e);
    if (e.tTauntT > 0) {
      e.tTauntT -= dt;
      if (e.tTauntBy && !e.tTauntBy.dead) e.tTarget = e.tTauntBy;
    }
    e.tRe -= dt;
    if (F.role !== 'breaker' && !(F.role === 'duel' && e.duel) && !(F.role === 'dive' && e.tTarget && !e.tTarget.dead) && !(e.tTauntT > 0) && (e.tRe <= 0 || !e.tTarget || (e.tTarget.hp != null && e.tTarget.hp <= 0) || e.tTarget.dead)) {
      e.tRe = 0.5;
      let best = null, bd = T.engage;
      for (const tr of this.troops) {
        if (tr.dead) continue;
        const d = dist(tr.x, tr.z, e.x, e.z) - (tr.bulwark || 0); // (0.83) the Unmade would rather fight a warrior
        if (d < bd) [best, bd] = [tr, d];
      }
      const me = this.player;
      if (this.inField() && !me.dead && dist(me.x, me.z, e.x, e.z) < bd) best = me; // (0.81.1) the god, walking among them (0.92: or the Seraph)
      if (!best) {
        bd = 1e9;
        for (const b of this.keepBuilds || []) {
          if (b.hp <= 0) continue;
          const d = dist(b.x, b.z, e.x, e.z) - b.r;
          if (d < bd) [best, bd] = [b, d];
        }
      }
      e.tTarget = best;
    }
    const tg = e.tTarget;
    if (!tg) return;
    if (tg === this.player && !this.inField()) {
      e.tTarget = null;
      return;
    }
    const isB = tg.max != null && tg.r != null && tg.hp != null && !tg.cls && tg !== this.player;
    const reach = F.range + e.radius + (isB ? tg.r : 0.4);
    const dx = tg.x - e.x, dz = tg.z - e.z;
    const d = dHypot(dx, dz) || 0.001;
    e.facing = turnToward(e.facing, dAtan2(dz, dx), 8 * dt);
    const fast = (this.omenOn('bloodmoon') ? 1.25 : 1) * (e.enraged ? 1.3 : 1); // (0.84)
    if (d > reach) {
      const sp = F.speed * fast * (e.slowT > 0 ? 1 - e.slow : 1) * (holy ? 1 - MIRACLES.hallow.slow : 1);
      e.px = e.x;
      e.pz = e.z;
      this.navStep(e, tg.x, tg.z, sp, dt, e.radius); // (0.82.1) round what is in the way
      e.moving = true;
      return;
    }
    e.tAtk -= dt;
    if (e.tAtk > 0) return;
    e.tAtk = F.cd / fast;
    e.state = 'chase';
    this.emit('foeHit', { id: e.id, x: e.x, z: e.z, tx: tg.x, tz: tg.z, ranged: !!F.ranged });
    if (isB) this.hurtBuild(tg, e.tbdmg * (F.siege || 1) * (this.omenOn('siegefire') ? 1.5 : 1) * (holy || this.hallowed(tg.x, tg.z, tg.r) ? 1 - MIRACLES.hallow.shelter : 1), e); // (0.82) buildings feel deep nights less than heroes do; (0.87) Hallowed Ground shelters them
    else if (tg === this.player) this.incarnateHurt(e.tdmg);
    else {
      const stone = this.tide.bless.includes('stoneskin') ? 1 - Math.min(0.6, 0.3 * (this.tide.blessPow || 1)) : 1;
      const hp0 = tg.hp;
      const pounce = F.pounce && !(e.pounced || (e.pounced = [])).includes(tg.id) ? (e.pounced.push(tg.id), F.pounce) : 1; // (0.92) a Gloamwing's first blow on each
      this.troopHurt(tg, e.tdmg * stone * pounce);
      if (this.omenOn('hunger') && tg.hp < hp0) e.hp = Math.min(e.maxHp, e.hp + (hp0 - tg.hp) / 3); // (0.84) Hunger
    }
  }

  /** (0.92) Is this omen on tonight (a deep Night has two)? */
  omenOn(id) {
    const t = this.tide;
    return !!t && (t.omen === id || t.omen2 === id);
  }
  /** (0.92) Mend one of the keep's heroes: half as much in a Rotmother's rot. */
  troopMend(tr, amt) {
    if (!tr || tr.dead || !(amt > 0)) return;
    if (tr.rotT > 0) amt *= 1 - FOES.rotmother.rot.cut;
    tr.hp = Math.min(tr.maxHp, tr.hp + amt);
  }
  /** (0.92) An Oathbreaker's chosen: the strongest hero standing (health times damage). */
  duelPick() {
    let best = null, bs = -1;
    for (const tr of this.troops) {
      if (tr.dead) continue;
      const s = tr.maxHp * tr.dmg;
      if (s > bs) [best, bs] = [tr, s];
    }
    return best;
  }
  /** (0.92) A Gloamwing's prey: the nearest archer or mage, else the nearest hero. */
  divePick(e) {
    let best = null, bd = 1e9, back = false;
    for (const tr of this.troops) {
      if (tr.dead) continue;
      const far = tr.range > 3;
      const d = dist(tr.x, tr.z, e.x, e.z);
      if ((far && !back) || ((far === back) && d < bd)) [best, bd, back] = [tr, d, far];
    }
    return best;
  }

  /** (0.84) The nearest standing building. */
  nearestBuild(e) {
    let best = null, bd = 1e9;
    for (const b of this.keepBuilds || []) {
      if (b.hp <= 0) continue;
      const d = dist(b.x, b.z, e.x, e.z) - b.r;
      if (d < bd) [best, bd] = [b, d];
    }
    return best;
  }

  /** (0.84) An Ember Thief: to a building, take its Faith, and run for the dark. */
  thiefTurn(e, F, dt) {
    const t = this.tide;
    if (!e.loot && (!e.tTarget || e.tTarget.hp <= 0)) e.tTarget = this.nearestBuild(e);
    if (e.loot && !e.tTarget) {
      let g = null, gd = 1e9;
      for (const o of this.map.gates || [{ x: this.radius - 4, z: 0 }]) {
        const d = dist(o.x, o.z, e.x, e.z);
        if (d < gd) [g, gd] = [o, d];
      }
      e.tTarget = { x: g.x, z: g.z, gate: true };
    }
    const tg = e.tTarget;
    if (!tg) return;
    const reach = tg.gate ? 1.2 : F.range + e.radius + tg.r;
    const d = dist(tg.x, tg.z, e.x, e.z);
    e.facing = turnToward(e.facing, dAtan2(tg.z - e.z, tg.x - e.x), 8 * dt);
    if (d > reach) {
      e.px = e.x;
      e.pz = e.z;
      const sp = F.speed * (e.loot ? 1.1 : 1) * (this.omenOn('bloodmoon') ? 1.25 : 1) * (e.slowT > 0 ? 1 - e.slow : 1);
      this.navStep(e, tg.x, tg.z, sp, dt, e.radius);
      e.moving = true;
      return;
    }
    if (!e.loot) {
      e.loot = true;
      e.tTarget = null;
      t.stolen++;
      this.emit('thiefStole', { x: e.x, z: e.z, from: tg.id === 'hearth' ? 'the Hearth' : (HALLS[tg.id] && HALLS[tg.id].name) || 'a building' });
      return;
    }
    // into the dark, with it
    e.dead = true;
    e.gone = true;
    e.hp = 0;
    this.emit('thiefEscaped', { x: e.x, z: e.z });
  }

  /** (0.84) A Mourner raises one who fell near her, now and then. */
  mournerTurn(e, F, dt) {
    const t = this.tide;
    e.raiseT -= dt;
    if (e.raiseT > 0) return;
    const c = t.corpses.find((o) => dist(o.x, o.z, e.x, e.z) <= F.raise.r);
    if (!c) {
      e.raiseT = 1;
      return;
    }
    e.raiseT = F.raise.cd;
    t.corpses.splice(t.corpses.indexOf(c), 1);
    const o = this.spawnTideFoe(c.type, c, this.streamRng('mourn', t.seed + this.ticks));
    o.hp = Math.round(o.maxHp * F.raise.hp);
    o.raised = true;
    o.state = 'chase';
    this.emit('mournerRaise', { id: e.id, x: e.x, z: e.z, tx: c.x, tz: c.z });
  }

  /** (0.84) The Tidecaller: slams, calls the Hush, rages when hurt. True while it is busy (the slam's wind-up). */
  tideBossTurn(e, F, dt) {
    if (!e.enraged && e.hp < e.maxHp * 0.5) {
      e.enraged = true;
      this.emit('tideBossRage', { x: e.x, z: e.z });
    }
    const pace = e.enraged ? 1.3 : 1;
    e.callT -= dt * pace;
    if (e.callT <= 0) {
      e.callT = F.call.cd;
      const rng = this.streamRng('call', this.tide.seed + this.ticks);
      for (let i = 0; i < F.call.n; i++) {
        const a = (i / F.call.n) * Math.PI * 2;
        const o = this.spawnTideFoe('hush', { x: e.x + dCos(a) * 2.5, z: e.z + dSin(a) * 2.5 }, rng);
        o.state = 'chase';
        o.raised = true;
      }
      this.emit('tideCall', { x: e.x, z: e.z, n: F.call.n });
    }
    if (e.slamWind > 0) {
      e.slamWind -= dt;
      if (e.slamWind <= 0) {
        for (const tr of this.troops) if (!tr.dead && dist(tr.x, tr.z, e.x, e.z) <= F.slam.r) this.troopHurt(tr, e.tdmg * F.slam.x);
        if (this.inField() && !this.player.dead && dist(this.player.x, this.player.z, e.x, e.z) <= F.slam.r) this.incarnateHurt(e.tdmg * F.slam.x);
        this.emit('tideSlam', { x: e.x, z: e.z, r: F.slam.r });
      }
      return true;
    }
    e.slamT -= dt * pace;
    if (e.slamT <= 0 && this.troops.some((tr) => !tr.dead && dist(tr.x, tr.z, e.x, e.z) <= F.slam.r)) {
      e.slamT = F.slam.cd;
      e.slamWind = F.slam.wind;
      this.emit('tideSlamWarn', { id: e.id, x: e.x, z: e.z, r: F.slam.r, t: F.slam.wind });
      return true;
    }
    return false;
  }

  /** (0.83) One of the keep's heroes is struck: a rogue may slip it, guard and a Barrier soak it. */
  troopHurt(tg, dmg) {
    if (tg.dead) return;
    if (tg.dodge && this.rng() < tg.dodge) return this.emit('troopDodge', { id: tg.id, x: tg.x, z: tg.z });
    dmg *= 1 - Math.min(0.75, (tg.guard || 0) + (tg.guardT > 0 ? tg.guardB || 0 : 0)); // (0.82) Hero gear: Damage taken
    if (tg.shield > 0) {
      const soak = Math.min(tg.shield, dmg);
      tg.shield -= soak;
      dmg -= soak;
    }
    if (dmg <= 0) return;
    tg.hp -= dmg;
    tg.hurtT = 0.25;
    if (tg.hp <= 0 && tg.unbroken) {
      // (0.82) Unbroken (an Immortal armour): once a night
      tg.unbroken = false;
      tg.hp = tg.maxHp * 0.3;
      this.emit('troopUnbroken', { id: tg.id, x: tg.x, z: tg.z });
    }
    if (tg.hp <= 0) {
      tg.hp = 0;
      tg.dead = true;
      if (this.tide) this.tide.fell++; // (0.84) a star lost
      this.emit('troopFall', { id: tg.id, name: tg.name, x: tg.x, z: tg.z });
    }
  }

  /** The keep's heroes: to the nearest enemy and at it, their skills when they are ready; back to their posts after. */
  stepTroops(dt) {
    const t = this.tide;
    const bp = t.blessPow || 1; // (0.82.1) the Observatory's tier
    const swift = t.bless.includes('swift') ? 1 + 0.3 * bp : 1;
    let fury = (t.bless.includes('fury') ? 1 + 0.3 * bp : 1) * t.echo * (t.hearthDmg || 1);
    // (0.82) an Immortal hero lifts them all
    const imm = this.troops.filter((tr) => !tr.dead && tr.rar >= HERO_RAR_MAX).length;
    fury *= 1 + HERO_RARITY.aura * Math.min(3, imm);
    const foes = this.enemies.filter((e) => e.tide && !e.dead && e.state !== 'spawn');
    // (0.82) Smarter heroes: how much each of the Unmade threatens the keep. One at a building (worse at
    // the Hearth, or at one already hurt) or a wrecker comes first; heroes spread over the threats rather
    // than all chasing the nearest, and archers and mages do not chase far from what they guard.
    const isB = (x) => x && x.max != null && x.r != null && !x.cls && x !== this.player;
    const threat = new Map();
    for (const e of foes) {
      const tg = e.tTarget;
      let th = 0;
      if (isB(tg)) {
        th += dist(e.x, e.z, tg.x, tg.z) - tg.r < 4 ? 14 : 6;
        if (tg.id === 'hearth') th += 6;
        if (tg.hp < tg.max * 0.5) th += 4;
      }
      const F = FOES[e.type];
      if (F && F.siege) th += 3 * F.siege;
      if (F && F.role) th += { thief: e.loot ? 16 : 8, veil: 9, mourn: 9, boss: 5, breaker: 4 }[F.role] || 0; // (0.84) the ones that matter most
      if (e.judgedT > 0) th += 12; // (0.87) Judged: the god has said
      threat.set(e, th);
    }
    const claims = new Map();
    this.stepTroopFalls(dt, foes, fury);
    for (const tr of this.troops) {
      this.striker = tr; // (0.92) whose blows these are (an Oathbreaker cares)
      tr.px = tr.x;
      tr.pz = tr.z;
      tr.moving = false;
      if (tr.hurtT > 0) tr.hurtT -= dt;
      if (tr.guardT > 0) tr.guardT -= dt;
      if (tr.cryT > 0) tr.cryT -= dt;
      if (tr.benT > 0) tr.benT -= dt; // (0.87) Benediction
      if (tr.shieldT > 0 && (tr.shieldT -= dt) <= 0) tr.shield = 0;
      if (tr.dead) continue;
      // (0.83) a War Cry: harder and faster for a while
      const cry = tr.cryT > 0 ? 1 + (tr.cryPow || 0) : 1;
      const ben = tr.benT > 0 ? 1 + (tr.benPow || 0) : 1; // (0.87) Blessed: faster to strike and to move
      const myFury = fury * cry;
      tr.atkT -= dt * swift * cry * ben;
      // (0.83) up to four skills, each on its own cooldown; one a moment, the first that has a reason
      const scd = tr.scd || (tr.scd = {});
      for (const sk of tr.skills || []) if (scd[sk] > 0) scd[sk] -= dt;
      for (const sk of tr.skills || []) {
        if (scd[sk] > 0) continue;
        if (this.troopSkill(tr, sk, foes, myFury)) {
          scd[sk] = SKILLS[sk].cd * (1 - (tr.focus || 0)) * (this.omenOn('eclipse') ? 4 / 3 : 1); // (0.92) Eclipse
          break;
        }
      }
      // (0.83) A healer (one who knows Mend, Barrier or Radiance) keeps the others standing: to whoever is
      // hurt worst, and their own strikes mend instead of wound while anyone needs it.
      if (tr.support && this.troopTend(tr, dt, swift, myFury)) continue;
      tr.reT = (tr.reT || 0) - dt;
      let best = tr.targetId != null ? foes.find((e) => e.id === tr.targetId) || null : null;
      if (!best || tr.reT <= 0) {
        tr.reT = 0.35;
        const was = best;
        let bs = 1e9;
        best = null;
        const many = foes.length > this.troops.length;
        for (const e of foes) {
          const d = dist(e.x, e.z, tr.x, tr.z);
          const th = threat.get(e) || 0;
          const crowd = (claims.get(e) || 0) * (many ? 5 : 2);
          const oath = tr.fx && tr.fx.charm && th >= 6 ? 8 : 0; // Warden's Oath: they run to a building
          const leash = tr.range > 3 && d > 14 && !(e.tTarget && e.tTarget.id === 'hearth') ? (d - 14) * 2 : 0; // (never kept from the Hearth)
          const detour = d > 3 && !this.navClear(tr.x, tr.z, e.x, e.z) ? 5 : 0; // (0.82.1) something in the way: further than it looks
          const finish = e.hp < e.maxHp * 0.25 ? 3 : 0; // one nearly down: finish it
          const score = d - th - oath + crowd + leash + detour - finish + (e === was ? -2 : 0);
          if (score < bs) [best, bs] = [e, score];
        }
        tr.targetId = best ? best.id : null;
      }
      if (best) claims.set(best, (claims.get(best) || 0) + 1);
      // (0.87) with nothing to fight, to Hallowed Ground if there is some
      const zone = !best && this.tide.zones && this.tide.zones.length ? this.tide.zones[this.tide.zones.length - 1] : null;
      const goal = best || (zone ? { x: zone.x + dCos(tr.id) * zone.r * 0.5, z: zone.z + dSin(tr.id) * zone.r * 0.5 } : tr.post);
      const reach = best ? tr.range + best.radius : 0.3;
      const dx = goal.x - tr.x, dz = goal.z - tr.z;
      const d = dHypot(dx, dz) || 0.001;
      if (d > 0.05) tr.facing = turnToward(tr.facing, dAtan2(dz, dx), 9 * dt);
      if (d > reach) {
        // (0.82.1) round the halls and the trees, not into them
        const fa = this.navStep(tr, goal.x, goal.z, Math.min((d - reach + 0.01) / dt, tr.speed * swift * ben), dt, 0.5);
        tr.facing = turnToward(tr.facing, fa, 9 * dt);
        tr.moving = true;
        continue;
      }
      if (!best || tr.atkT > 0) continue;
      tr.atkT = tr.cd;
      let dmg = tr.dmg * myFury;
      const atB = (threat.get(best) || 0) >= 6;
      if (atB || (FOES[best.type] && FOES[best.type].siege)) dmg *= 1 + (tr.siege || 0); // Hero gear: wreckers and foes at a building
      if (atB && tr.fx && tr.fx.charm) dmg *= 1.4; // Warden's Oath
      const crit = tr.crit && this.rng() < tr.crit;
      if (crit) dmg *= tr.critX || 2; // (0.83) a rogue's cut deeper
      this.emit('troopHit', { id: tr.id, cls: tr.cls, x: tr.x, z: tr.z, tx: best.x, tz: best.z, dir: tr.facing, ranged: tr.range > 3 });
      this.troopStrike(best, dmg, crit);
      if (tr.arc) for (const o of foes) if (o !== best && !o.dead && dist(o.x, o.z, best.x, best.z) <= 1.6 + o.radius) this.troopStrike(o, dmg * tr.arc, false); // (0.83) a warrior's swing carries
      if (tr.leech > 0) this.troopMend(tr, dmg * tr.leech);
      if (tr.splash) for (const o of foes) if (o !== best && !o.dead && dist(o.x, o.z, best.x, best.z) <= tr.splash) this.troopStrike(o, dmg * 0.5, false);
      if (tr.fx && tr.fx.weapon && (tr.strikes = (tr.strikes || 0) + 1) % 4 === 0) {
        // Hearthflame (an Immortal weapon): every fourth strike bursts
        for (const o of foes) if (!o.dead && dist(o.x, o.z, best.x, best.z) <= 3 + o.radius) this.troopStrike(o, dmg * 1.5, false);
        this.emit('burst', { x: best.x, z: best.z, radius: 3, color: 0xff7a2a });
      }
    }
    this.striker = null;
  }

  /** One of the keep's heroes hits an enemy of the Tide (its own numbers). */
  troopStrike(e, dmg, crit) {
    if (e.dead) return;
    if (e.judgedT > 0) dmg *= 1 + MIRACLES.judge.mark; // (0.87) Judged: no Veil hides it, and it takes more
    else if (e.veiled) dmg *= 1 - FOES.veilbearer.veil.cut; // (0.84) shrouded by a Veilbearer
    if (e.duel && this.striker && this.striker !== e.duel) dmg *= 1 - FOES.oathbreaker.duel.cut; // (0.92) not its chosen
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    e.hitFlash = 0.12;
    this.emit('damage', { who: 'enemy', id: e.id, x: e.x, z: e.z, amount: dmg, crit, troop: true });
    if (e.hp <= 0) this.killEnemy(e, 'troop');
  }

  /**
   * (0.83) A healer's turn, while someone is hurt: near them, and mending. Heroes first; when none needs it,
   * a hurt hall or the Hearth (not a wrecked one: that is mended at the Hearth by day). True if it took the turn.
   */
  troopTend(tr, dt, swift, fury) {
    let hurt = null, worst = 0.95;
    for (const o of this.troops) {
      if (o.dead) continue;
      const f = o.hp / o.maxHp;
      if (f < worst) [hurt, worst] = [o, f];
    }
    let build = false;
    if (!hurt) {
      worst = 0.97;
      for (const b of this.keepBuilds || []) {
        if (b.hp <= 0 || dist(b.x, b.z, tr.x, tr.z) > 30) continue;
        const f = b.hp / b.max;
        if (f < worst) [hurt, worst, build] = [b, f, true];
      }
    }
    if (!hurt) return false;
    const reach = Math.max(6, tr.range) + (build ? hurt.r : 0);
    const d = dist(hurt.x, hurt.z, tr.x, tr.z);
    if (d > 0.05) tr.facing = turnToward(tr.facing, dAtan2(hurt.z - tr.z, hurt.x - tr.x), 9 * dt);
    if (d > reach) {
      const fa = this.navStep(tr, hurt.x, hurt.z, Math.min((d - reach + 0.01) / dt, tr.speed * swift), dt, 0.5);
      tr.facing = turnToward(tr.facing, fa, 9 * dt);
      tr.moving = true;
      return true;
    }
    if (tr.atkT > 0) return true;
    tr.atkT = tr.cd;
    const top = build ? hurt.max : hurt.maxHp;
    const heal = Math.min(top - hurt.hp, tr.dmg * fury * (build ? 3 : 1.5) * (!build && hurt.rotT > 0 ? 1 - FOES.rotmother.rot.cut : 1)); // (0.92) a Rotmother's rot
    hurt.hp += heal;
    this.emit('troopHeal', { id: tr.id, cls: tr.cls, x: tr.x, z: tr.z, tx: hurt.x, tz: hurt.z, to: build ? 'b:' + hurt.id : hurt.id, amount: Math.round(heal) });
    return true;
  }

  /** (0.83) Meteors on their way down. */
  stepTroopFalls(dt, foes, fury) {
    const falls = this.tide.falls;
    if (!falls || !falls.length) return;
    for (const f of falls) {
      f.t -= dt;
      if (f.t > 0) continue;
      for (const e of foes) if (!e.dead && dist(e.x, e.z, f.x, f.z) <= f.r + e.radius) this.troopStrike(e, f.dmg, false);
      this.emit('troopMeteor', { x: f.x, z: f.z, r: f.r });
    }
    this.tide.falls = falls.filter((f) => f.t > 0);
  }

  /** A hero's skill, if there is a reason to use it now. True if used. (0.83: sixteen of them, four to a hero.) */
  troopSkill(tr, sk, foes, fury) {
    const S = SKILLS[sk];
    if (!S) return false;
    const live = foes.filter((e) => !e.dead);
    const near = (r, x = tr.x, z = tr.z) => live.filter((e) => dist(e.x, e.z, x, z) <= r + e.radius);
    const nearest = (range) => {
      let best = null, bd = range;
      for (const e of live) {
        const d = dist(e.x, e.z, tr.x, tr.z) - e.radius;
        if (d < bd) [best, bd] = [e, d];
      }
      return best;
    };
    // where the enemies are thickest, within range of the hero
    const thickest = (range, r) => {
      let best = null, bn = 0;
      for (const e of live) {
        if (dist(e.x, e.z, tr.x, tr.z) > range) continue;
        const n = near(r, e.x, e.z).length;
        if (n > bn) [best, bn] = [e, n];
      }
      return best;
    };
    const allies = (r) => this.troops.filter((o) => !o.dead && dist(o.x, o.z, tr.x, tr.z) <= r);
    const fx = (tx, tz, extra) => this.emit('troopSkill', { id: tr.id, skill: sk, x: tr.x, z: tr.z, tx, tz, ...extra });
    const hit = (e, x, crit = false) => this.troopStrike(e, tr.dmg * x * fury, crit);
    if (sk === 'cleave' || sk === 'whirlwind') {
      const got = near(S.r);
      if (!got.length) return false;
      for (const e of got) hit(e, S.x);
      if (S.guard) [tr.guardT, tr.guardB] = [S.dur, S.guard];
      fx(tr.x, tr.z, { r: S.r });
      return true;
    }
    if (sk === 'bash') {
      const e = nearest(Math.max(3, tr.range + 1));
      if (!e) return false;
      hit(e, S.x);
      e.stunT = Math.max(e.stunT || 0, S.stun);
      fx(e.x, e.z);
      return true;
    }
    if (sk === 'pierce') {
      const e = nearest(S.len - 2);
      if (!e) return false;
      const a = dAtan2(e.z - tr.z, e.x - tr.x), ux = dCos(a), uz = dSin(a);
      for (const o of live) {
        const along = (o.x - tr.x) * ux + (o.z - tr.z) * uz;
        const off = Math.abs((o.x - tr.x) * uz - (o.z - tr.z) * ux);
        if (along > -0.5 && along <= S.len && off <= 0.9 + o.radius) hit(o, S.x);
      }
      fx(tr.x + ux * S.len, tr.z + uz * S.len);
      return true;
    }
    if (sk === 'volley') {
      const got = live.filter((e) => dist(e.x, e.z, tr.x, tr.z) <= 11).sort((a, b) => dist(a.x, a.z, tr.x, tr.z) - dist(b.x, b.z, tr.x, tr.z)).slice(0, S.n);
      if (!got.length) return false;
      for (const e of got) {
        this.emit('troopHit', { id: tr.id, cls: tr.cls, x: tr.x, z: tr.z, tx: e.x, tz: e.z, dir: tr.facing, ranged: true, skill: 'volley' });
        hit(e, S.x);
      }
      return true;
    }
    if (sk === 'warcry') {
      if (!near(10).length) return false;
      for (const o of allies(S.r)) [o.cryT, o.cryPow] = [S.dur, S.pow];
      fx(tr.x, tr.z, { r: S.r });
      return true;
    }
    if (sk === 'taunt') {
      const got = near(S.r);
      if (!got.some((e) => e.tTarget !== tr)) return false;
      for (const e of got) [e.tTauntT, e.tTauntBy, e.tTarget] = [S.dur, tr, tr];
      [tr.guardT, tr.guardB] = [S.dur, S.guard];
      fx(tr.x, tr.z, { r: S.r });
      return true;
    }
    if (sk === 'lunge') {
      let best = null, bd = 1e9;
      for (const e of live) {
        if (!e.tTarget || e.tTarget.cls) continue; // (one going for a building)
        const d = dist(e.x, e.z, tr.x, tr.z);
        if (d < bd && d < 16) [best, bd] = [e, d];
      }
      if (!best) return false;
      const a = dAtan2(tr.z - best.z, tr.x - best.x);
      tr.x = best.x + dCos(a) * (best.radius + 0.9);
      tr.z = best.z + dSin(a) * (best.radius + 0.9);
      this.pushOut(tr, 0.5);
      hit(best, S.x, true);
      best.stunT = Math.max(best.stunT || 0, S.stun);
      fx(best.x, best.z);
      return true;
    }
    if (sk === 'fireball' || sk === 'frostnova') {
      const e = thickest(11, S.r);
      if (!e) return false;
      for (const o of near(S.r, e.x, e.z)) {
        hit(o, S.x);
        if (S.slow) [o.slowT, o.slow] = [S.dur, S.slow];
      }
      fx(e.x, e.z, { r: S.r });
      return true;
    }
    if (sk === 'chain') {
      let e = nearest(11);
      if (!e) return false;
      const pts = [[tr.x, tr.z]];
      const done = new Set();
      for (let i = 0; i < S.n && e; i++) {
        hit(e, S.x * (1 - 0.15 * i));
        done.add(e);
        pts.push([e.x, e.z]);
        let nx = null, nd = 5;
        for (const o of live) {
          if (done.has(o)) continue;
          const d = dist(o.x, o.z, e.x, e.z);
          if (d < nd) [nx, nd] = [o, d];
        }
        e = nx;
      }
      fx(pts[1][0], pts[1][1], { pts });
      return true;
    }
    if (sk === 'meteor') {
      const e = thickest(13, S.r);
      if (!e) return false;
      (this.tide.falls = this.tide.falls || []).push({ x: e.x, z: e.z, t: S.delay, r: S.r, dmg: tr.dmg * S.x * fury });
      fx(e.x, e.z, { r: S.r, delay: S.delay });
      return true;
    }
    if (sk === 'mend') {
      const hurt = allies(12).filter((o) => o.hp < o.maxHp * (tr.support ? 0.8 : 0.7)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (!hurt) return false;
      this.troopMend(hurt, hurt.maxHp * S.heal);
      fx(hurt.x, hurt.z);
      return true;
    }
    if (sk === 'barrier') {
      // the one in most danger: the most hunted, then the most hurt
      const hunted = new Map();
      for (const e of live) if (e.tTarget && e.tTarget.cls && !e.tTarget.dead) hunted.set(e.tTarget, (hunted.get(e.tTarget) || 0) + 1);
      let best = null, bs = 0;
      for (const o of allies(12)) {
        if (o.shield > 0) continue;
        const sc = (hunted.get(o) || 0) + (1 - o.hp / o.maxHp) * 3;
        if (sc > bs) [best, bs] = [o, sc];
      }
      if (!best || bs < 1) return false;
      [best.shield, best.shieldT] = [best.maxHp * S.shield, S.dur];
      fx(best.x, best.z);
      return true;
    }
    if (sk === 'radiance') {
      const round = allies(S.r);
      const fallen = this.troops.find((o) => o.dead && dist(o.x, o.z, tr.x, tr.z) <= S.r);
      const need = round.reduce((n, o) => n + (o.hp < o.maxHp * 0.7 ? 1 : 0), 0);
      if (!fallen && need < 2) return false;
      for (const o of round) this.troopMend(o, o.maxHp * S.heal);
      if (fallen) {
        fallen.dead = false;
        fallen.hp = Math.round(fallen.maxHp / 3);
        this.emit('troopRaised', { id: fallen.id, name: fallen.name, x: fallen.x, z: fallen.z });
      }
      fx(tr.x, tr.z, { r: S.r });
      return true;
    }
    if (sk === 'ward') {
      const b = (this.keepBuilds || []).filter((o) => o.hp > 0 && o.hp < o.max && !(o.wardT > 0)).sort((a, b2) => a.hp / a.max - b2.hp / b2.max)[0];
      if (!b) return false;
      b.wardT = 5;
      fx(b.x, b.z);
      return true;
    }
    return false;
  }

  /** The god's miracles (the hero's Q, W and E in a Tide), paid in Faith. */
  miracle(slot, x, z) {
    const t = this.tide, k = this.player.keep;
    const id = Object.keys(MIRACLES).find((m) => MIRACLES[m].key === slot);
    if (!id || !t || !k) return;
    const M = MIRACLES[id];
    if (t.mcd[id] > 0) return;
    if (k.faith < M.faith) return this.emit('keepShort', { what: 'faith', need: M.faith, have: k.faith });
    x = Number.isFinite(x) ? x : this.player.x;
    z = Number.isFinite(z) ? z : this.player.z;
    k.faith -= M.faith;
    this.keepSpend({ faith: M.faith });
    t.mcd[id] = M.cd;
    let n = 0;
    if (id === 'judge') {
      // (0.87) Judgement: what the heroes strike
      for (const e of this.enemies) {
        if (!e.tide || e.dead || e.state === 'spawn' || dist(e.x, e.z, x, z) > M.radius + e.radius) continue;
        e.judgedT = M.dur;
        this.troopStrike(e, e.maxHp * M.hit, false);
        n++;
      }
    } else if (id === 'bless') {
      // (0.87) Benediction: mend, raise, and quicken
      for (const tr of this.troops) {
        if (dist(tr.x, tr.z, x, z) > M.radius) continue;
        if (tr.dead) {
          tr.dead = false;
          tr.hp = tr.maxHp * M.raise;
          this.emit('troopRaised', { id: tr.id, name: tr.name, x: tr.x, z: tr.z });
        } else this.troopMend(tr, tr.maxHp * M.heal);
        [tr.benT, tr.benPow] = [M.dur, M.pow];
        n++;
      }
    } else if (id === 'hallow') {
      // (0.87) Hallowed Ground: where they hold
      const r = dHypot(x, z), max = this.radius - 2;
      if (r > max) [x, z] = [(x * max) / r, (z * max) / r];
      (t.zones = t.zones || []).push({ x, z, r: M.radius, t: M.dur });
    }
    this.emit('miracle', { id, x, z, r: M.radius, n, dur: M.dur });
  }
  /** (0.87) Is this point on Hallowed Ground? */
  hallowed(x, z, pad = 0) {
    const zs = this.tide && this.tide.zones;
    if (!zs || !zs.length) return null;
    for (const zo of zs) if (dist(zo.x, zo.z, x, z) <= zo.r + pad) return zo;
    return null;
  }

  /** (0.81.1) R in a Tide: the god takes the field with the heroes for a while (Faith). */
  /** (0.85) R in a Tide: pay, and begin the channel where you aim (in the keep, clear of its buildings). */
  incarnate(x, z) {
    const t = this.tide, k = this.player.keep, p = this.player;
    if (!t || t.state !== 'on' || !k || p.dead || p.possess || t.inc > 0 || t.icd > 0 || t.chan != null) return; // (0.92: not from inside the Seraph)
    if (k.faith < INCARNATE.faith) return this.emit('keepShort', { what: 'faith', need: INCARNATE.faith, have: k.faith });
    k.faith -= INCARNATE.faith;
    this.keepSpend({ faith: INCARNATE.faith });
    x = Number.isFinite(x) ? x : p.x;
    z = Number.isFinite(z) ? z : p.z;
    const r = dHypot(x, z), max = this.radius - 3;
    if (r > max) [x, z] = [(x * max) / r, (z * max) / r];
    const at = { x, z, radius: 0.6 };
    this.pushOut(at, 0.6);
    t.chan = 0;
    t.chanAt = { x: at.x, z: at.z };
    t.icd = INCARNATE.cd;
    p.moveTarget = null;
    p.targetId = null;
    p.attackMove = null;
    this.emit('incarnateChannel', { x: at.x, z: at.z, px: p.x, pz: p.z, t: INCARNATE.chan });
  }
  /** (0.89) Incarnate: a quick roll toward (x, z); blows pass through you for a moment. */
  dodge(x, z) {
    const t = this.tide, p = this.player;
    if (!this.handsOn() || p.dead || p.dash || p.dodgeCd > 0) return;
    if (!Number.isFinite(x) || !Number.isFinite(z) || dist(x, z, p.x, p.z) < 0.01) return;
    const a = dAtan2(z - p.z, x - p.x);
    const end = this.clampToArena(p.x + dCos(a) * DODGE.dist, p.z + dSin(a) * DODGE.dist, p.radius);
    p.dash = { t: 0, dur: DODGE.dur, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot: 'dodge', width: 0 };
    p.dodgeCd = DODGE.cd;
    p.dodgeT = DODGE.grace;
    p.moveTarget = null;
    p.facing = a;
    this.emit('cast', { slot: 'dodge', fx: 'dash', x: p.x, z: p.z, dir: a, ex: end.x, ez: end.z });
    if (p.sigStreamT > 0 || p.sigStream) this.sigRolled(p.x, p.z, end.x, end.z, 'dodge'); // (1.43) Slipstream (the Keep's roll too)
  }

  /**
   * (0.90) Incarnate: a strike at nothing in particular, where you aim, at your own pace: a blade cuts what is
   * in its arc (the nearest in full, the rest by half), a bow or a staff looses a shot that flies straight.
   */
  freeSwing(x, z) {
    const t = this.tide, p = this.player;
    if (!this.handsOn() || p.dead || p.dash || p.channel || p.freeSwing) return;
    if (p.attackCd > 0 || p.atkWind > 0) return;
    const a = Number.isFinite(x) && Number.isFinite(z) && dist(x, z, p.x, p.z) > 0.05 ? dAtan2(z - p.z, x - p.x) : p.facing;
    const period = 1 / p.stats.as;
    p.facing = a;
    p.targetId = null;
    p.attackMove = null;
    p.attackCd = period;
    const wind = period * (p.possess ? 0.4 : 0.3); // (0.98) the Seraph's prayer, then the light leaves its hands
    p.freeSwing = { t: wind, a, x, z };
    this.emit('swing', { who: 'player', dir: a, x: p.x, z: p.z, dur: wind, seraph: p.possess ? true : undefined });
  }
  /** (0.90) A free strike lands. */
  landFreeSwing(fs) {
    const p = this.player, b = this.basic;
    const dmg = p.stats.ad * this.basicMult();
    const a = fs.a;
    p.swingCount++;
    if (b.shot && p.possess) {
      // (0.98) the Seraph's strike: a bolt of holy light (three in its Ascension) that seeks the foe aimed at
      const range = b.range;
      const ax = Number.isFinite(fs.x) ? fs.x : p.x + dCos(a) * 10, az = Number.isFinite(fs.z) ? fs.z : p.z + dSin(a) * 10;
      const first = this.seraphTarget(ax, az, range);
      const tgts = [first];
      if (p.ascendT > 0) for (const e of this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && o !== first && dist(o.x, o.z, p.x, p.z) <= range).sort((u, v) => dist(u.x, u.z, ax, az) - dist(v.x, v.z, ax, az)).slice(0, 2)) tgts.push(e);
      tgts.forEach((t, i) => {
        const la = t ? dAtan2(t.z - p.z, t.x - p.x) : a;
        const sa = la + (i === 0 ? 0 : i === 1 ? 0.35 : -0.35);
        this.projectiles.push({ id: this.nextId++, owner: 'player', kind: 'holy', basic: true, targetId: t ? t.id : null, critBonus: 0, pierce: null, x: p.x + dCos(sa) * 0.9, z: p.z + dSin(sa) * 0.9, px: p.x, pz: p.z, vx: dCos(sa) * b.speed, vz: dSin(sa) * b.speed, speed: b.speed, radius: 0.45, dmg, splash: b.splash, splashMult: b.splashMult, parryable: false, reflected: false, life: range / b.speed + 0.5, dead: false });
      });
      if (first) p.facing = dAtan2(first.z - p.z, first.x - p.x);
      this.emit('seraphFx', { kind: 'pray', x: p.x, z: p.z, dir: p.facing });
      return;
    }
    if (b.shot) {
      this.projectiles.push({
        id: this.nextId++, owner: 'player', kind: b.shot, basic: true, targetId: null, critBonus: 0, pierce: null,
        x: p.x + dCos(a) * 0.7, z: p.z + dSin(a) * 0.7, px: p.x, pz: p.z,
        vx: dCos(a) * b.speed, vz: dSin(a) * b.speed, speed: b.speed, radius: 0.35, dmg, parryable: false, reflected: false, life: 1.2, dead: false,
      });
      return;
    }
    const reach = b.range * (1 + (this.mods.rangePct || 0)) + 0.6;
    const hit = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const d = dist(e.x, e.z, p.x, p.z) - e.radius;
      if (d > reach) continue;
      let da = dAtan2(e.z - p.z, e.x - p.x) - a;
      da = Math.abs(dAtan2(dSin(da), dCos(da)));
      if (da <= (p.possess ? 1.3 : 0.95) || d < 0.4) hit.push([e, d]); // (0.93) the Seraph's sweep is wider
    }
    hit.sort((u, v) => u[1] - v[1]);
    hit.forEach(([e], i) => this.hitEnemy(e, i === 0 ? dmg : dmg * (p.possess ? 0.7 : 0.5), { basic: i === 0, source: 'basic' }));
    if (p.possess && hit.length) this.emit('seraphFx', { kind: 'strike', x: p.x, z: p.z, dir: a, tx: hit[0][0].x, tz: hit[0][0].z }); // (0.93)
  }

  /**
   * (0.91) Over the shoulder, in your hands: Incarnate in your keep's night, or walking a keep between
   * nights (V).
   */
  handsOn() {
    const t = this.tide, p = this.player;
    if (t && t.state === 'on') return (t.inc > 0 || !!p.possess) && this.keepOwns();
    return (!!p.keepWalk || !!p.possess) && !!this.map && this.map.id === KEEP.map; // (0.92) or in the Seraph
  }
  /** (0.91) Walk a keep over your shoulder between nights (on or off). */
  keepWalkSet(on) {
    const p = this.player;
    if (on && (!this.map || this.map.id !== KEEP.map || (this.tide && this.tide.state === 'on') || p.dead)) return;
    p.keepWalk = !!on;
    if (!on) p.freeSwing = null;
    this.emit('keepWalk', { on: p.keepWalk });
  }

  /** (0.85) The channel at work: aura gathers; full, the god lands. */
  stepIncarnateChannel(dt) {
    const t = this.tide;
    t.chan += dt;
    if (t.chan >= INCARNATE.chan) this.incarnateLand();
  }
  /** (0.85) Landing: the blast that saves the heroes (stronger the more aura was gathered), then the fight. */
  incarnateLand() {
    const t = this.tide, p = this.player;
    if (!t || t.chan == null || t.chan < INCARNATE.chanMin) return;
    const aura = Math.min(1, t.chan / INCARNATE.chan);
    const s = 0.4 + 0.6 * aura;
    const L = INCARNATE.land;
    const { x, z } = t.chanAt;
    t.chan = null;
    t.chanAt = null;
    p.x = p.px = x;
    p.z = p.pz = z;
    p.moveTarget = null;
    t.inc = INCARNATE.dur;
    for (const c of ['q', 'w', 'e', 'r']) if (p.cd[c] > 0) p.cd[c] = 0; // (a fresh start for the hero's own kit)
    p.hp = p.stats.maxHp;
    let saved = 0, raised = 0;
    for (const tr of this.troops) {
      if (dist(tr.x, tr.z, x, z) > L.r) continue;
      if (tr.dead) {
        tr.dead = false;
        tr.hp = Math.round(tr.maxHp * L.raise * s);
        raised++;
        this.emit('troopRaised', { id: tr.id, name: tr.name, x: tr.x, z: tr.z });
      } else this.troopMend(tr, tr.maxHp * L.heal * s);
      [tr.shield, tr.shieldT] = [tr.maxHp * L.shield * s, L.shieldDur];
      saved++;
    }
    for (const e of this.enemies) {
      if (!e.tide || e.dead || e.state === 'spawn' || dist(e.x, e.z, x, z) > L.r + e.radius) continue;
      e.stunT = Math.max(e.stunT || 0, L.stun * s);
      // thrown back from where the god lands
      const a = dAtan2(e.z - z, e.x - x), d = dist(e.x, e.z, x, z);
      const push = Math.max(0, (L.r - d) * 0.5);
      e.x += dCos(a) * push;
      e.z += dSin(a) * push;
      this.pushOut(e, e.radius);
      this.troopStrike(e, e.maxHp * L.hit * s, false);
    }
    this.emit('incarnate', { x, z, dur: INCARNATE.dur, aura, r: L.r, saved, raised });
  }
  incarnateEnd(fell) {
    const t = this.tide, p = this.player;
    if (!t) return;
    t.inc = 0;
    p.targetId = null;
    p.attackMove = null;
    if (fell) p.hp = Math.max(1, Math.round(p.stats.maxHp * 0.25));
    this.emit('incarnateEnd', { fell: !!fell, x: p.x, z: p.z });
  }
  /** A Tide foe's blow on the incarnate god: a fall ends the incarnation, never the hero. */
  incarnateHurt(dmg) {
    const p = this.player;
    if (p.dodgeT > 0 || (p.dash && !p.dash.refunded && p.possess)) return this.emit('dodged', { x: p.x, z: p.z }); // (0.89) rolled through it (0.92: or mid-glide)
    const stone = this.tide && this.tide.bless.includes('stoneskin') ? 0.7 : 1; // (0.98: or the trial, no night)
    // (as a mortal: health counted as if it were INCARNATE.body, so any hero's gear makes the same fight)
    // (0.92) the Seraph: its body at the Night its level matches
    const k = p.keep;
    const body = p.possess ? STATUE.body * statuePower(k && k.statue ? k.statue.lvl : 1) * statueTierMult(k && k.statue) : INCARNATE.body; // (0.98) its rarity
    const n = Math.max(1, Math.round((p.stats.maxHp * dmg * stone) / body));
    p.hp -= n;
    this.emit('damage', { who: 'player', x: p.x, z: p.z, amount: n });
    if (p.hp <= 1) return p.possess ? this.possessEnd(true) : this.incarnateEnd(true);
  }

  /** (0.92) Is the keeper on the field in a night: incarnate, or in the Seraph? */
  inField() {
    const t = this.tide;
    return !!t && (t.inc > 0 || !!this.player.possess);
  }
  /** (0.92) The Seraph's level (0 if it is not raised). */
  statueLvl() {
    const k = this.player.keep;
    return k && k.statue ? k.statue.lvl : 0;
  }
  /** (0.92) The worshippers raise the Seraph (at its plinth, once a Night this deep is held). */
  statueRaise() {
    const k = this.player.keep;
    if (!this.inKeep() || !k || k.statue) return;
    if ((k.nightMax || 0) < STATUE.needNight) return this.emit('keepShort', { what: 'night', need: STATUE.needNight, have: k.nightMax || 0 });
    const c = STATUE.raise;
    if (k.sigils < c.sigils) return this.emit('keepShort', { what: 'sigils', need: c.sigils, have: k.sigils });
    if (!this.keepPay({ faith: c.faith, stone: c.stone })) return;
    k.sigils -= c.sigils;
    k.statue = { lvl: Math.max(1, Math.min(statueCap(k), k.nightMax - STATUE.startBelow)), xp: 0, rest: 0, hp: 1, fells: 0, nights: 0, kit: { q: 'dawnlance', w: 'wingbeat', e: 'glide', r: 'descent' } };
    this.emit('statueRaised', { lvl: k.statue.lvl, x: STATUE.at.x, z: STATUE.at.z });
  }
  /** (0.92) Faith laid at the Seraph's feet: a quarter of a level each time (n times at once). */
  statueOffer(n = 1) {
    const k = this.player.keep;
    if (!this.inKeep() || !k || !k.statue) return;
    n = Math.max(1, Math.min(100, Math.floor(Number(n) || 1)));
    let done = 0;
    for (let i = 0; i < n; i++) {
      const s = k.statue;
      if (s.lvl >= statueCap(k)) {
        if (!done) this.emit('keepMaxed', { name: STATUE.name, what: 'level', cap: statueCap(k) });
        break;
      }
      const c = STATUE.offer(s.lvl);
      if (k.faith < c.faith) {
        if (!done) this.emit('keepShort', { what: 'faith', need: c.faith, have: k.faith });
        break;
      }
      k.faith -= c.faith;
      this.keepSpend({ faith: c.faith });
      this.statueXp(STATUE.need(s.lvl) * STATUE.offerShare, true);
      done++;
    }
    if (done) this.emit('statueOffered', { n: done, lvl: k.statue.lvl, xp: k.statue.xp });
  }
  /** (0.92) The Seraph grows (never past the best Night held). */
  statueXp(n, quiet = false) {
    const k = this.player.keep, s = k && k.statue;
    if (!s || !(n > 0)) return;
    const cap = statueCap(k);
    if (s.lvl >= cap) return;
    s.xp += Math.round(n);
    let up = 0;
    while (s.lvl < cap && s.xp >= STATUE.need(s.lvl)) {
      s.xp -= STATUE.need(s.lvl);
      s.lvl++;
      up++;
    }
    if (s.lvl >= cap) s.xp = Math.min(s.xp, STATUE.need(s.lvl) - 1);
    const opened = [];
    for (const c of ['q', 'w', 'e', 'r']) for (const id in STATUE_SKILLS[c]) if (STATUE_SKILLS[c][id].lvl > s.lvl - up && STATUE_SKILLS[c][id].lvl <= s.lvl) opened.push(STATUE_SKILLS[c][id].name);
    if (up) {
      this.emit('statueLevel', { lvl: s.lvl, cap, unlocked: opened });
      if (this.player.possess) this.recalcMods(); // (a skill it chose may be open now)
    } else this.emit('statueXp', { n: Math.round(n), xp: s.xp, need: STATUE.need(s.lvl), lvl: s.lvl }); // (0.94) for the bar
  }
  /** (0.94) Choose one of the Seraph's skills for a slot (once its level opens it). */
  statueSkill(slot, id) {
    const k = this.player.keep, s = k && k.statue;
    const d = s && STATUE_SKILLS[slot] && STATUE_SKILLS[slot][id];
    if (!this.inKeep() || !d) return;
    if (!statueSkillOpen(s, d)) return this.emit('keepMaxed', { name: d.name, what: d.tier && (s.tier || 0) < d.tier ? 'seraphTier' : 'seraphLvl', lvl: d.lvl, tier: d.tier ? STATUE_TIERS[d.tier].name : null });
    s.kit = Object.assign({}, s.kit || {}, { [slot]: id });
    if (this.player.possess) this.recalcMods();
    this.emit('statueSkill', { slot, id, name: d.name });
  }
  /** (0.98) What the Seraph's blows are worth: the Night its level matches, its rarity, its Ascension. */
  seraphAtk() {
    const p = this.player, k = p.keep, s = k && k.statue;
    return STATUE.atk * statuePower(s ? s.lvl : 1) * statueTierMult(s) * (p.ascendT > 0 ? 1.4 : 1);
  }
  /** (0.98) Rise a rarity, at its plinth: once its level reaches the gate, for an offering. */
  statueTierUp() {
    const k = this.player.keep, s = k && k.statue;
    if (!this.inKeep() || !s) return;
    const n = (s.tier || 0) + 1, T = STATUE_TIERS[n];
    if (!T) return;
    if (T.trial) return this.emit('keepMaxed', { name: STATUE.name, what: 'seraphTrial' });
    if (s.lvl < T.lvl) return this.emit('keepMaxed', { name: STATUE.name, what: 'seraphTierLvl', lvl: T.lvl, tier: T.name });
    const c = T.cost;
    if (k.faith < c.faith || k.stone < c.stone || (k.sigils || 0) < c.sigils) return;
    k.faith -= c.faith;
    k.stone -= c.stone;
    k.sigils -= c.sigils;
    s.tier = n;
    if (this.player.possess) this.recalcMods();
    const opened = [];
    for (const sl of ['q', 'w', 'e', 'r']) for (const d of Object.values(STATUE_SKILLS[sl])) if (d.tier === n) opened.push(d.name);
    this.emit('statueTier', { tier: n, name: T.name, opened });
  }
  /** (0.98) The trial is open: an Immortal Seraph, at its highest level. */
  trialOpen() {
    const s = this.player.keep && this.player.keep.statue;
    return !!s && (s.tier || 0) === STATUE_TIERS.length - 2 && s.lvl >= TRIAL.lvl;
  }
  /** (0.98) The Eternal trial: the Seraph alone against the Unblinking, in the keep. */
  statueTrial() {
    const p = this.player, k = p.keep, s = k && k.statue;
    if (!this.inKeep() || !s || this.eternalTrial || (this.tide && this.tide.state === 'on')) return;
    if (!this.trialOpen()) return this.emit('keepMaxed', { name: STATUE.name, what: 'seraphTrialLocked', lvl: TRIAL.lvl });
    if (!p.possess) this.possessSet(true);
    if (!p.possess) return;
    const P = NIGHT.power(TRIAL.lvl);
    const a = p.facing;
    const at = this.clampToArena(p.x + dCos(a) * 13, p.z + dSin(a) * 13, 2);
    const e = this.spawnEnemy(TRIAL.boss, { x: at.x, z: at.z, level: KEEP.tide.level });
    Object.assign(e, { trial: true, home: null, aggro: true, noLoot: true, facing: a + Math.PI, stareT: 2.5, lidT: 6, gazeT: 4.5, callT: 8, tdmg: TRIAL.dmg * P });
    e.maxHp = e.hp = Math.round(TRIAL.hp * P);
    this.eternalTrial = { id: e.id, t: 0, stars: [], hp0: p.hp };
    p.hp = p.stats.maxHp; // it comes to the trial whole
    this.emit('trialStart', { x: e.x, z: e.z, name: e.def.name });
  }
  /** (0.98) The trial's end: won, the Seraph is Eternal. */
  trialEnd(won) {
    const T = this.eternalTrial;
    if (!T) return;
    this.eternalTrial = null;
    for (const st of T.stars) this.telegraphs = this.telegraphs.filter((t) => t !== st.tele);
    for (const e of this.enemies) if (e.trial) [e.dead, e.hp] = [true, 0];
    this.enemies = this.enemies.filter((e) => !e.trial);
    this.telegraphs = this.telegraphs.filter((t) => !t.trial);
    const s = this.player.keep && this.player.keep.statue;
    if (won && s) {
      s.tier = STATUE_TIERS.length - 1;
      if (this.player.possess) this.recalcMods();
    }
    this.emit('trialEnd', { won: !!won, t: Math.round(T.t) });
  }
  /** (0.98) The trial goes on: it fails if the Seraph is felled or leaves; the eyes' blows land. */
  stepTrial(dt) {
    const T = this.eternalTrial;
    if (!T) return;
    const p = this.player;
    if (!p.possess || p.dead || !(this.map && this.map.id === KEEP.map) || (this.tide && this.tide.state === 'on')) return this.trialEnd(false);
    const boss = this.enemyById(T.id);
    if (!boss || boss.dead) return this.trialEnd(true);
    T.t += dt;
    for (const e of this.enemies) {
      // a lesser eye put out gives the Seraph back a little of its stone
      if (!e.trial || e === boss || !e.dead || e.mended) continue;
      e.mended = true;
      p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * TRIAL.call.mend);
      this.emit('seraphMend', { x: p.x, z: p.z, n: Math.round(p.stats.maxHp * TRIAL.call.mend) });
    }
    for (const st of T.stars) {
      st.t -= dt;
      if (st.tele) st.tele.t = st.tele.dur - Math.max(0, st.t);
    }
    for (const st of T.stars.filter((x) => x.t <= 0)) {
      this.telegraphs = this.telegraphs.filter((t) => t !== st.tele);
      if (st.kind === 'gaze') {
        const c = dCos(st.a), sn = dSin(st.a), rx = p.x - st.x, rz = p.z - st.z, along = rx * c + rz * sn;
        if (along >= -p.radius && along <= st.len + p.radius && Math.abs(rz * c - rx * sn) <= st.w / 2 + p.radius) this.incarnateHurt(st.dmg);
        this.emit('trialGaze', { x: st.x, z: st.z, a: st.a, len: st.len, w: st.w });
      } else {
        if (dist(p.x, p.z, st.x, st.z) <= st.r + p.radius) this.incarnateHurt(st.dmg);
        this.emit(st.kind === 'lid' ? 'tideSlam' : 'starFall', { x: st.x, z: st.z, r: st.r });
      }
    }
    T.stars = T.stars.filter((x) => x.t > 0);
  }
  /** (0.98) A blow of the trial's on the ground, shown first: a circle (or a line of sight) that lands after `t`. */
  trialWarn(o) {
    const tele = o.kind === 'gaze'
      ? { id: this.nextId++, kind: 'rect', trial: true, friendly: false, parryable: false, x: o.x, z: o.z, dir: o.a, length: o.len, width: o.w, t: 0, dur: o.t }
      : { id: this.nextId++, kind: 'circle', trial: true, friendly: false, parryable: false, x: o.x, z: o.z, dir: 0, radius: o.r, t: 0, dur: o.t };
    this.telegraphs.push(tele);
    this.eternalTrial.stars.push(Object.assign(o, { tele }));
  }
  /** (0.98) Omnividens and its Vigils. */
  stepTrialFoe(e, dt) {
    const T = this.eternalTrial, p = this.player;
    if (!T) return;
    if (e.state === 'spawn') {
      e.t -= dt;
      if (e.t <= 0) e.state = 'chase';
      return;
    }
    if (e.stunT > 0) {
      e.stunT -= dt * (e.type === TRIAL.boss ? 3 : 1);
      return;
    }
    if (e.slowT > 0) e.slowT -= dt;
    const slow = e.slowT > 0 ? 1 - (e.slow || 0) : 1;
    const d = dist(p.x, p.z, e.x, e.z) || 0.001;
    e.facing = turnToward(e.facing, dAtan2(p.z - e.z, p.x - e.x), 6 * dt);
    if (e.type !== TRIAL.boss) {
      // a Vigil: swoops at the Seraph and pecks
      const F = FOES.eyelet;
      if (d > F.range + e.radius + p.radius) {
        this.navStep(e, p.x, p.z, F.speed * slow, dt, e.radius);
        e.moving = true;
        return;
      }
      if ((e.tAtk = (e.tAtk == null ? 0.4 : e.tAtk) - dt) > 0) return;
      e.tAtk = F.cd;
      this.emit('foeHit', { id: e.id, x: e.x, z: e.z, tx: p.x, tz: p.z });
      this.incarnateHurt(F.dmg * NIGHT.power(TRIAL.lvl));
      return;
    }
    // Omnividens: hangs at a distance, circling, and looks
    if (!e.raged && e.hp < e.maxHp * TRIAL.rage) {
      e.raged = true;
      this.emit('tideBossRage', { x: e.x, z: e.z });
    }
    const pace = e.raged ? 1.35 : 1;
    const want = TRIAL.keep;
    const side = dAtan2(e.z - p.z, e.x - p.x) + 0.35 * dt * pace; // it drifts round
    const gx = p.x + dCos(side) * want, gz = p.z + dSin(side) * want;
    const g = this.clampToArena(gx, gz, e.radius);
    if (dist(g.x, g.z, e.x, e.z) > 0.4) {
      this.navStep(e, g.x, g.z, TRIAL.speed * pace * slow, dt, e.radius);
      e.moving = true;
    }
    const S = TRIAL.stare, L = TRIAL.lid, G = TRIAL.gaze, C = TRIAL.call;
    e.stareT -= dt * pace;
    e.lidT -= dt * pace;
    e.gazeT -= dt * pace;
    e.callT -= dt * pace;
    if (e.stareT <= 0) {
      // eyes look down where it is, and where it is going
      e.stareT = S.cd;
      const vx = (p.x - p.px) / Math.max(dt, 1e-3), vz = (p.z - p.pz) / Math.max(dt, 1e-3);
      const n = S.n + (e.raged ? 2 : 0);
      for (let i = 0; i < n; i++) {
        const lead = (S.warn + i * S.gap) * 0.7;
        const at = this.clampToArena(p.x + vx * lead, p.z + vz * lead, 1);
        this.trialWarn({ kind: 'stare', x: at.x, z: at.z, r: S.r, t: S.warn + i * S.gap, dmg: e.tdmg * S.x });
      }
      this.emit('trialStare', { x: e.x, z: e.z, n });
    }
    if (e.lidT <= 0 && d <= L.near) {
      e.lidT = L.cd;
      this.trialWarn({ kind: 'lid', x: e.x, z: e.z, r: L.r, t: L.warn, dmg: e.tdmg * L.x });
    }
    if (e.gazeT <= 0) {
      e.gazeT = G.cd;
      const ga = dAtan2(p.z - e.z, p.x - e.x);
      this.trialWarn({ kind: 'gaze', x: e.x, z: e.z, a: ga, len: G.len, w: G.w, t: G.warn, dmg: e.tdmg * G.x });
    }
    if (e.callT <= 0) {
      e.callT = C.cd;
      const live = this.enemies.filter((o) => o.trial && !o.dead && o !== e).length;
      for (let i = 0; i < Math.max(0, C.n + (e.raged ? 2 : 0) - live); i++) {
        const a = (i / C.n) * Math.PI * 2 + T.t;
        const o = this.spawnEnemy(C.type, { x: e.x + dCos(a) * 3, z: e.z + dSin(a) * 3, level: KEEP.tide.level });
        Object.assign(o, { trial: true, home: null, aggro: true, noLoot: true });
        o.maxHp = o.hp = Math.round(FOES.eyelet.hp * NIGHT.power(TRIAL.lvl));
      }
      this.emit('tideCall', { x: e.x, z: e.z, n: C.n });
    }
  }
  /** (0.98) Sunfall: the beam hunts its foe (the next nearest when it falls), and burns what is under it. */
  stepSeraphBeam(dt) {
    const p = this.player, b = p.seraphBeam;
    if (!p.possess || p.dead) return (p.seraphBeam = null);
    b.left -= dt;
    let t = b.id != null ? this.enemyById(b.id) : null;
    if (!t || t.dead) {
      t = null;
      let bd = 12;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const de = dist(e.x, e.z, b.x, b.z);
        if (de < bd && dist(e.x, e.z, p.x, p.z) <= b.range + 6) [t, bd] = [e, de];
      }
      b.id = t ? t.id : null;
    }
    if (t) {
      const dd = dist(t.x, t.z, b.x, b.z), step = Math.min(dd, b.chase * dt);
      if (dd > 0.01) [b.x, b.z] = [b.x + ((t.x - b.x) / dd) * step, b.z + ((t.z - b.z) / dd) * step];
    }
    if ((b.tick -= dt) <= 0) {
      b.tick = b.every;
      for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, b.x, b.z) <= b.r + e.radius) this.hitEnemy(e, b.dmg, { source: b.slot });
      this.emit('seraphFx', { kind: 'beam', x: b.x, z: b.z, radius: b.r });
    }
    if (b.left <= 0) p.seraphBeam = null;
  }
  /** (0.98) Where the Seraph goes in a flash: beside the foe or hero nearest where you aimed (within reach). */
  seraphBlink(x, z, reach) {
    const p = this.player;
    let best = null, bd = 1e9;
    const consider = (o, r) => {
      if (dist(o.x, o.z, p.x, p.z) > reach + (r || 0)) return;
      const da = dist(o.x, o.z, x, z);
      if (da < bd) [best, bd] = [{ x: o.x, z: o.z, r: r || 0.5 }, da];
    };
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn') consider(e, e.radius);
    for (const tr of this.troops || []) if (!tr.dead) consider(tr, 0.5);
    for (const h of this.heroes || []) if (h.player !== p && !h.player.dead) consider(h.player, h.player.radius);
    let to;
    if (best && bd <= 7) {
      // on its near side, a step away
      const a = dAtan2(p.z - best.z, p.x - best.x);
      to = this.clampToArena(best.x + dCos(a) * (best.r + p.radius + 0.6), best.z + dSin(a) * (best.r + p.radius + 0.6), p.radius);
    } else {
      const a = dAtan2(z - p.z, x - p.x), len = Math.min(reach, dist(x, z, p.x, p.z));
      to = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, p.radius);
    }
    this.pushOut(to, p.radius);
    const fx = p.x, fz = p.z;
    [p.x, p.z, p.px, p.pz] = [to.x, to.z, to.x, to.z];
    const face = best ? dAtan2(best.z - p.z, best.x - p.x) : dAtan2(to.z - fz, to.x - fx);
    p.facing = face;
    this.emit('seraphBlink', { fx, fz, x: p.x, z: p.z });
    return { face };
  }
  /** (0.94) What a Seraph's shot seeks: the foe nearest where you aimed (within 7 m), else the nearest ahead of it. */
  seraphTarget(x, z, range) {
    const p = this.player;
    let best = null, bd = 7;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.def.dummy || dist(e.x, e.z, p.x, p.z) > range + e.radius) continue;
      const d = dist(e.x, e.z, x, z) - e.radius;
      if (d < bd) [best, bd] = [e, d];
    }
    if (best) return best;
    const a = dAtan2(z - p.z, x - p.x);
    let ba = 0.7;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.def.dummy || dist(e.x, e.z, p.x, p.z) > range + e.radius) continue;
      let da = dAtan2(e.z - p.z, e.x - p.x) - a;
      da = Math.abs(dAtan2(dSin(da), dCos(da)));
      if (da < ba) [best, ba] = [e, da];
    }
    return best;
  }
  /** (0.92) P in your keep: into the Seraph, or (on false) back out. */
  possessSet(on) {
    const p = this.player, k = p.keep, t = this.tide;
    if (!on) return this.possessEnd(false);
    if (p.possess || !this.inKeep() || !k || p.dead) return;
    if (!k.statue) return this.emit('statueNone', { need: STATUE.needNight, have: k.nightMax || 0 });
    if (k.statue.rest > 0) return this.emit('statueResting', { t: Math.ceil(k.statue.rest) });
    if (t && t.state === 'on' && (t.inc > 0 || t.chan != null)) return; // already on the field as yourself
    p.possess = { ranks: p.ranks, hp: p.hp, x: p.x, z: p.z, walk: !!p.keepWalk };
    p.keepWalk = false;
    p.ranks = { q: 1, w: 1, e: 1, r: 1, d: 1, f: 1 };
    // it steps down from its plinth, toward the Hearth
    const a = dAtan2(-STATUE.at.z, -STATUE.at.x);
    const at = { x: STATUE.at.x + dCos(a) * 1.8, z: STATUE.at.z + dSin(a) * 1.8, radius: p.radius };
    this.pushOut(at, p.radius);
    [p.x, p.z, p.px, p.pz, p.facing] = [at.x, at.z, at.x, at.z, a];
    [p.moveTarget, p.targetId, p.attackMove, p.dash, p.leap, p.channel, p.freeSwing, p.spin, p.seraphWind] = [null, null, null, null, null, null, null, null, null];
    for (const c of ['q', 'w', 'e', 'r']) p.cd[c] = 0;
    this.recalcStats();
    p.hp = Math.max(1, Math.round(p.stats.maxHp * k.statue.hp));
    this.emit('possess', { on: true, x: p.x, z: p.z, lvl: k.statue.lvl });
  }
  /** (0.92) Out of the Seraph: it is stone on its plinth again (felled: for a while), and you are yourself. */
  possessEnd(fell) {
    const p = this.player, k = p.keep, P = p.possess;
    if (!P) return;
    const x = p.x, z = p.z;
    if (k && k.statue) {
      k.statue.hp = fell ? 1 : Math.max(0.05, Math.min(1, p.hp / Math.max(1, p.stats.maxHp)));
      if (fell) {
        k.statue.rest = STATUE.rest;
        k.statue.fells++;
      }
    }
    p.possess = null;
    [p.seraphBeam, p.ascendT] = [null, 0]; // (0.98)
    p.ranks = P.ranks;
    [p.dash, p.leap, p.channel, p.freeSwing, p.spin, p.targetId, p.attackMove, p.moveTarget, p.seraphWind] = [null, null, null, null, null, null, null, null, null];
    this.recalcStats();
    p.hp = Math.max(1, Math.min(p.stats.maxHp, P.hp));
    [p.x, p.z, p.px, p.pz] = [P.x, P.z, P.x, P.z];
    if (P.walk && !(this.tide && this.tide.state === 'on') && this.map && this.map.id === KEEP.map && !this.leaving) p.keepWalk = true;
    this.emit('possess', { on: false, fell: !!fell, x, z, rest: fell ? STATUE.rest : 0 });
  }
  /** (0.92) The Seraph between times: stone mends, and a felled one wakes. */
  stepStatue(dt) {
    // (0.94) in the Seraph anywhere but your own keep (however you got there): you are yourself again
    if (this.player.possess && !(this.map && this.map.id === KEEP.map && this.keepOwns())) this.possessEnd(false);
    const k = this.player.keep, s = k && k.statue;
    if (!s || !this.inKeep()) return;
    if (s.rest > 0) {
      s.rest -= dt;
      if (s.rest <= 0) {
        s.rest = 0;
        this.emit('statueWakes', { x: STATUE.at.x, z: STATUE.at.z });
      }
    }
    if (!this.player.possess && s.hp < 1 && !(this.tide && this.tide.state === 'on')) s.hp = Math.min(1, s.hp + dt / 60);
    if (this.player.possess && this.tide && this.tide.state === 'on') this.tide.posT = (this.tide.posT || 0) + dt;
  }

  /** Hand in a finished job at the board (in Haven): its rewards, and a new job in its place. */
  claimBounty(i) {
    const p = this.player;
    const b = p.bounties && p.bounties[i];
    if (!b || !b.done || !this.map.safe) return;
    const r = b.reward;
    if (r.fragments) this.giveMisc('fragment', r.fragments);
    if (r.sigil) this.giveMisc('sigil', r.sigil);
    if (r.glass) this.giveMisc('glass', r.glass);
    if (r.tickets) p.tickets += r.tickets;
    if (r.dust) p.dust += r.dust;
    if (r.gold) p.gold += r.gold;
    if (r.tearglass) this.giveMisc('tearglass', r.tearglass); // (1.9.16)
    p.bounties[i] = this.makeBounty();
    this.emit('bountyClaimed', { text: b.text, reward: r });
  }

  /** (1.9.48) Take every finished job's reward at once (a new job can come up already done: those too). */
  claimAllBounties() {
    const p = this.player;
    if (!p.bounties || !this.map.safe) return;
    let n = 0;
    for (let round = 0; round < 10; round++) {
      let any = false;
      for (let i = 0; i < p.bounties.length; i++) {
        if (p.bounties[i] && p.bounties[i].done) { this.claimBounty(i); any = true; n++; }
      }
      if (!any) break;
    }
    this.emit('bountiesClaimed', { n });
  }

  /** Swap a job you do not want for another, for a little gold. */
  swapBounty(i) {
    const p = this.player;
    if (!p.bounties || !p.bounties[i] || p.bounties[i].done || !this.map.safe) return;
    const cost = Math.round(BOUNTY.swapGold * (1 + p.level / 10));
    if (p.gold < cost) {
      this.emit('cantAfford');
      return;
    }
    p.gold -= cost;
    p.bounties[i] = this.makeBounty();
    this.emit('bountySwapped', {});
  }

  /** Immortal Fragments: craft an Immortal for the chosen slot, at your level. */
  craftImmortal(slot) {
    const p = this.player;
    if (!SLOTS.includes(slot) || p.level < FRAGMENTS.craftLevel || (p.misc.fragment || 0) < FRAGMENTS.craft || this.trial) return;
    if (p.bag.length >= this.bagSize(p) && p.equipped[slot]) {
      this.emit('bagFull');
      return;
    }
    p.misc.fragment -= FRAGMENTS.craft;
    const item = rollItemRaw(this.rng, p.level, { weights: [0, 0, 0, 0, 0, 0, 1], slot, cls: this.cls }); // (level 200) the forge makes Immortals (its fragments come only from the daily bosses)
    this.giveItem(item);
    this.emit('crafted', { item });
  }

  /**
   * (1.31.5) Is this camp slot a boss's? A boss comes back on time whoever stands on its spot. "Not right on top of
   * you" is for ordinary enemies: it also held a boss back for as long as anyone stood within ten steps of its altar,
   * which is where the quest trail leads you to wait for it (and on a shared map one idle hero held it from everyone).
   */
  bossSlot(slot, camp) {
    return !!((camp && camp.def && camp.def.boss) || (ENEMIES[slot.type] && ENEMIES[slot.type].boss));
  }

  /** The boss altar on this map, if it is free for a Remnant to be called (no boss standing there). */
  bossAltar() {
    const sp = this.map && this.map.spawns ? this.map.spawns.find((s) => ENEMIES[s.type] && ENEMIES[s.type].boss) : null;
    if (!sp || this.instanced()) return null;
    if (this.enemies.some((e) => e.def.boss && !e.dead)) return null;
    return { kind: 'altar', id: 'altar', name: sp.type === 'asker' ? 'the Starwell' : `${ENEMIES[sp.type].name}'s altar`, type: sp.type, x: sp.x, z: sp.z, r: 1.2 };
  }

  /** A Remnant Sigil pressed into the altar: the Remnant rises at once. */
  summonRemnant() {
    const p = this.player;
    const alt = this.bossAltar();
    if (!alt || dist(p.x, p.z, alt.x, alt.z) > SIGIL.altar || !((p.misc.sigil || 0) > 0)) return;
    if ((this.heroes[0].player.bossKills[alt.type] || 0) < REMNANT.after) {
      this.emit('altarLocked', { name: ENEMIES[alt.type].name });
      return;
    }
    const camp = this.camps.find((c) => c.def.type === alt.type);
    if (!camp) return;
    const slot = camp.slots[0];
    p.misc.sigil--;
    const e = this.spawnCamp(slot, camp);
    if (!e.remnant) this.makeRemnant(e);
    slot.id = e.id;
    delete this.campDown[camp.key];
    this.emit('remnantSummoned', { name: remnantName(e.def) });
  }

  /** Make an enemy an elite with `n` different modifiers. */
  makeElite(e, n) {
    const pool = AFFIX_IDS.slice();
    e.elite = [];
    for (let i = 0; i < n && pool.length; i++) e.elite.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    e.maxHp = e.hp = Math.round(e.maxHp * ELITE.hp);
    e.dmgMult *= ELITE.dmg;
    e.expValue *= ELITE.reward;
    e.goldValue = Math.round(e.goldValue * ELITE.reward);
    e.radius *= 1.12;
    e.swift = e.elite.includes('swift');
  }

  /** Echo Rifts: the leader spends a shard in Haven and takes the party in. */
  enterRift(tier) {
    const p = this.player;
    if ((this.cur !== this.heroes[0] && !this.travelHook) || this.mode !== 'explore' || !this.map.safe || this.rift) return;
    if (!(p.bossKills.boss > 0)) {
      this.emit('riftLocked'); // rifts open once The Warden has fallen
      return;
    }
    const t = Math.max(1, Math.min(p.riftMax, Math.floor(Number(tier) || 1)));
    if (p.tickets < 1) {
      this.emit('riftNoShard');
      return;
    }
    p.tickets--;
    const rift = { tier: t, theme: RIFT.themes[Math.floor(this.rng() * RIFT.themes.length)], seed: Math.floor(this.rng() * 1e9), progress: 0, need: 0, timeLeft: RIFT.time, state: 'run', guardianId: null, won: false };
    this.goMap('rift', 'town', { rift });
  }

  /** Begin a rift on this World (its party goes in). On the server, in the rift's own copy. */
  startRift(rift) {
    this.rift = rift;
    this.loadMap('rift', 'town');
    this.rift.need = Math.max(6, Math.round(this.enemies.length * RIFT.need));
    this.emit('riftStart', { tier: rift.tier, name: MAPS[rift.theme].name });
  }

  /**
   * (0.60) The Weekly Echo's rewards: `weeks` weeks taken part in (each worth WEEKLY_REWARD), and the
   * Echo Champion glow for a Champion. Given by the server world (shards.js) after asking the boards,
   * or by the game for a character in this browser. Never a command a player can send.
   */
  weeklyReward(weeks, champion = false) {
    const p = this.player;
    const n = Math.max(0, Math.floor(weeks) || 0);
    if (n) {
      this.giveMisc('fragment', WEEKLY_REWARD.fragments * n);
      p.dust += WEEKLY_REWARD.dust * n;
      p.tickets += WEEKLY_REWARD.tickets * n;
    }
    if (champion) this.unlockGlow('echoed');
    if (n || champion) this.emit('weeklyReward', { weeks: n, fragments: WEEKLY_REWARD.fragments * n, dust: WEEKLY_REWARD.dust * n, tickets: WEEKLY_REWARD.tickets * n, champion: !!champion });
  }

  /**
   * (0.59) On the server world: wake the Echo Ring from Haven (a shard), with what you are here for.
   * The run is a copy of its own (shards.js); in the browser the camp starts one instead (main.js).
   */
  enterRing(startWave, focus) {
    const p = this.player;
    if (!this.travelHook || this.mode !== 'explore' || !this.map || !this.map.safe || this.trial) return;
    const max = Math.max(1, this.maxCheckpoint || 1);
    const wave = Math.max(1, Math.min(max, Math.floor(Number(startWave) || max)));
    const cost = ringCost(wave); // (0.61.1) more than one shard, more the further in
    if (p.tickets < cost) {
      this.emit('riftNoShard');
      return;
    }
    p.tickets -= cost;
    const f = focus && typeof focus === 'object' ? { kind: String(focus.kind || 'gold'), slot: SLOTS.includes(focus.slot) ? focus.slot : 'weapon' } : { kind: 'gold', slot: 'weapon' };
    this.travelHook(this.cur, 'ring', 'town', { ring: { startWave: wave, focus: f } });
  }

  /**
   * (0.59) The Echo Ring's spoils come home with this hero: everything that was safe at the last boss
   * (all of it, if you leave right after one), and whatever dropped, gathered up. Once a run.
   */
  ringPay() {
    // (0.61.1) everything gathered comes home, however the run ends (a fall too). (0.65) It is handed over
    // wave by wave (ringGive), so this only settles what is left and says what the run gave in all.
    const r = this.ring;
    if (!r || r.paid[this.cur.pid]) return;
    r.given = r.given || {};
    const due = ringWhole(r.pot) - (r.given[this.cur.pid] || 0);
    const got = due > 0 ? this.ringHand(r, due) : { scrapped: 0, immortals: 0 };
    r.given[this.cur.pid] = ringWhole(r.pot);
    r.paid[this.cur.pid] = true;
    this.sweepLoot();
    this.emit('ringPaid', { kind: r.kind, slot: r.slot, n: ringWhole(r.pot), wave: r.wave || 0, scrapped: got.scrapped, immortals: got.immortals, total: true });
  }

  /** (0.65) After every wave: each hero gets what the spoils have grown by since they were last paid. */
  ringGive() {
    const r = this.ring;
    if (!r) return;
    r.given = r.given || {};
    for (const h of this.heroes) {
      if (r.paid[h.pid]) continue;
      const due = ringWhole(r.pot) - (r.given[h.pid] || 0);
      if (due <= 0) continue;
      r.given[h.pid] = (r.given[h.pid] || 0) + due;
      this.as(h, () => {
        const got = this.ringHand(r, due);
        this.emit('ringDrop', { kind: r.kind, slot: r.slot, n: due, wave: r.wave || 0, scrapped: got.scrapped, immortals: got.immortals });
      });
    }
  }

  /** Hand `n` of the run's focus to the acting hero (gold, Fragments, Wishdust or gear for its slot). */
  ringHand(r, n) {
    const p = this.player;
    let scrapped = 0, immortals = 0;
    if (r.kind === 'gold') p.gold += n;
    else if (r.kind === 'fragment' && n) this.giveMisc('fragment', n);
    else if (r.kind === 'dust') p.dust += n;
    else if (r.kind === 'gear') {
      const deep = r.wave || 0;
      const rar = RING.gearRarity(deep);
      const rng = this.streamRng('ringGear', (this.ticks + this.nextId) | 0);
      for (let i = 0; i < n; i++) {
        const imm = rng() < RING.immortal(deep); // (0.61.1) from wave 20, a chance of an Immortal
        const r2 = imm ? 6 : rar;
        if (imm) immortals++;
        const item = rollItem(this.rng, Math.max(1, p.level), { minRarity: r2, weights: RARITY_ONLY(r2), slot: r.slot, cls: this.cls });
        if (!p.equipped[item.slot]) {
          p.equipped[item.slot] = item;
          this.recalcStats();
        } else if (this.autoTake(item)) {
          // (0.75) fed to an Eternal
        } else if (p.bag.length < this.bagSize(p)) p.bag.push(item);
        else {
          p.scrap += scrapValue(item); this.scrapOre(item);
          scrapped++;
        }
      }
    }
    return { scrapped, immortals };
  }

  /**
   * (0.58) A rift that is over: straight home, without the walk back to the portal. Its loot comes
   * with you (worn if the slot is empty, else into the bag; anything that does not fit is scrapped).
   * On the server each hero goes alone; in a room the host takes everyone.
   */
  riftHome() {
    if (this.mode !== 'explore' || !this.rift || !this.map || this.map.id !== 'rift' || this.rift.state !== 'done') return;
    if (!this.travelHook && this.heroes.length > 1 && this.cur !== this.heroes[0]) return;
    const movers = this.travelHook ? [this.cur] : this.heroes;
    for (const h of movers) this.as(h, () => this.sweepLoot());
    if (this.travelHook) this.goMap('town', 'rift');
    else this.loadMap('town', 'rift');
  }

  /** (0.58) Take every piece on the ground that is this hero's, as walking over it would. */
  sweepLoot() {
    const p = this.player;
    let got = 0, scrapped = 0;
    for (const l of this.loot) {
      if (l.taken || (l.owner !== undefined && l.owner !== this.cur.pid) || l.droppedBy !== undefined) continue;
      l.taken = true;
      if (!p.equipped[l.item.slot]) {
        p.equipped[l.item.slot] = l.item;
        this.recalcStats();
        got++;
      } else if (this.autoTake(l.item)) {
        got++;
      } else if (p.bag.length < this.bagSize(p)) {
        p.bag.push(l.item);
        got++;
      } else {
        p.scrap += scrapValue(l.item); this.scrapOre(l.item);
        scrapped++;
      }
    }
    this.loot = this.loot.filter((l) => !l.taken);
    if (got || scrapped) this.emit('lootSwept', { got, scrapped });
  }

  /** A map made for one run (an Echo Rift, a delve room): no world events, chests or altars of its own. */
  instanced() {
    return !!this.map && (this.map.id === 'rift' || this.map.id === 'delve');
  }

  // =========================================================================
  // Asterfell delves (0.46): down the palace stair, room by room, to the Throne Room
  // =========================================================================
  /** Go down the palace stair at world tier `tier` (any you have reached). The party comes too. */
  enterDelve(tier) {
    const p = this.player;
    if ((this.cur !== this.heroes[0] && !this.travelHook) || this.mode !== 'explore' || this.trial || this.delve || !this.map || this.map.id !== 'asterfell') return;
    const t = Math.max(1, Math.min(this.delveMax(p), Math.floor(Number(tier) || 1))); // (1.89) one past the hardest cleared
    const rooms = 3 + (t >= 3 ? 1 : 0) + (t >= 5 ? 1 : 0);
    const delve = { tier: t, rooms, room: 0, route: delveRoute(rooms), seed: Math.floor(this.rng() * 1e9), state: 'fight', wait: 0 };
    this.goMap('delve', 'asterfell', { delve });
  }

  /** Begin a delve on this World. On the server, in the delve's own copy. */
  startDelve(delve) {
    this.delve = delve;
    this.loadMap('delve', 'asterfell');
    this.delveSpawn();
  }

  /** The enemies of the room the delve is in, all awake at once; the last room's boss. */
  delveSpawn() {
    const D = this.delve;
    const idx = D.route[D.room];
    const last = D.room === D.rooms - 1;
    const T = TIERS[Math.max(1, D.tier)];
    const lvl = CONFIG.ENDGAME_LEVEL;
    const pools = [
      ['glassbound', 'glassbound', 'wishling', 'courtguard'], // Bakers' Row: the city's people
      ['courtguard', 'courtguard', 'knight', 'knight', 'wraith'], // the Guard Hall
      ['glassbound', 'glassbound', 'wishling', 'wishling', 'courtguard'], // the Ballroom
      ['wishling', 'wishling', 'glassbound', 'wraith'], // the Royal Nursery
      ['courtguard', 'knight', 'glassbound'], // the Throne Room
    ][idx];
    const count = (last ? 4 : 7) + 2 * D.room + D.tier;
    const scale = (e) => {
      e.maxHp = e.hp = Math.round(e.maxHp * T.hp);
      e.dmgMult *= T.dmg;
      e.expValue *= T.exp;
      e.goldValue = Math.round(e.goldValue * T.exp);
      e.home = null;
      e.aggro = true;
    };
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + this.rng() * 0.6, r = 7 + this.rng() * 8;
      const c = this.clampToArena(dCos(a) * r, dSin(a) * r, 1.5);
      const e = this.spawnEnemy(pools[Math.floor(this.rng() * pools.length)], { x: c.x, z: c.z, level: lvl });
      e.x = e.px = c.x;
      e.z = e.pz = c.z;
      scale(e);
      if (this.rng() < T.elite * 2) this.makeElite(e, T.affixes);
    }
    if (last) {
      // Something sits beside the empty throne: a different one at each tier.
      const type = ['boss', 'boss2', 'herald', 'boss3', 'asker'][Math.min(4, D.tier - 1)];
      const e = this.spawnEnemy(type, { x: 0, z: 9, level: lvl });
      e.x = e.px = 0;
      e.z = e.pz = 9;
      scale(e);
      e.delveBoss = true;
    }
    const room = DELVE_ROOMS[idx];
    this.emit('delveRoom', { name: room.name, line: room.line, n: D.room + 1, of: D.rooms, tier: D.tier });
  }

  /** A cleared room opens the next after a breath; the last ends the delve with a radiant chest. */
  stepDelve(dt) {
    const D = this.delve;
    if (D.state === 'fight') {
      if (this.enemies.some((e) => !e.dead && !e.noLoot)) return;
      if (D.room < D.rooms - 1) {
        D.state = 'open';
        D.wait = 3.5;
        this.emit('delveClear', { n: D.room + 1, of: D.rooms });
        return;
      }
      D.state = 'done';
      const p = this.heroes[0].player;
      this.addChestAt(0, 4, 'radiant');
      const first = !((p.delveBest || 0) >= D.tier);
      p.delveBest = Math.max(p.delveBest || 0, D.tier);
      if (first) {
        // the first time down at each tier: a Remnant Sigil and an Unwishing Glass for everyone
        for (const h of this.heroes) this.as(h, () => { this.giveMisc('sigil', 1); this.giveMisc('glass', 1); });
      }
      this.emit('delveDone', { tier: D.tier, first });
    } else if (D.state === 'open') {
      D.wait -= dt;
      if (D.wait > 0) return;
      D.room++;
      D.state = 'fight';
      this.loadMap('delve', 'delve');
      this.delveSpawn();
    }
  }

  /** A kill in a rift fills the bar; a full bar calls the guardian. */
  riftKill(e) {
    const r = this.rift;
    if (e.riftGuardian) return this.riftComplete(e);
    if (r.state === 'done' || r.guardianId) return;
    r.progress += e.elite ? 3 : 1;
    if (r.progress < r.need) return;
    const lead = this.heroes[0].player;
    const d = dHypot(lead.x, lead.z) || 1;
    const at = this.clampToArena(lead.x - (lead.x / d) * 9, lead.z - (lead.z / d) * 9, 2);
    const type = RIFT.guardians[(r.tier - 1) % RIFT.guardians.length];
    const g = this.spawnEnemy(type, { x: at.x, z: at.z, level: Math.max(1, lead.level) });
    const sc = riftScale(r.tier);
    g.x = g.px = at.x;
    g.z = g.pz = at.z;
    g.home = null;
    g.aggro = true;
    g.maxHp = g.hp = Math.round(g.maxHp * sc.hp * 0.8);
    g.dmgMult *= sc.dmg;
    g.riftGuardian = true;
    r.guardianId = g.id;
    if (r.state === 'run') r.state = 'guardian';
    this.emit('riftGuardian', { id: g.id, name: g.def.name, x: g.x, z: g.z });
  }

  /** The guardian fell: in time, the next tier opens and everyone gets a pile of loot. */
  riftComplete(e) {
    const r = this.rift;
    const won = r.state !== 'late';
    r.state = 'done';
    r.won = won;
    const secs = Math.round(RIFT.time - r.timeLeft);
    const was = this.cur;
    for (const h of this.heroes) {
      this.use(h);
      const p = this.player;
      const before = p.riftMax;
      if (won) {
        p.riftMax = Math.max(p.riftMax, r.tier + 1);
        if (r.tier >= 10) this.unlockGlow('rift');
        this.bountyEvent('rift');
        if (!p.riftBest || r.tier > p.riftBest.tier || (r.tier === p.riftBest.tier && secs < p.riftBest.secs)) p.riftBest = { tier: r.tier, secs };
        p.tickets += 1; // your shard back, to go again
      }
      p.gold += Math.round((50 + 12 * r.tier) * (won ? 3 : 1));
      const count = won ? 2 + Math.floor(r.tier / 4) : 1;
      const min = won ? Math.min(4, 2 + Math.floor(r.tier / 6)) : 2;
      const ilvl = Math.max(1, Math.round(e.level || p.level));
      for (let i = 0; i < count; i++) {
        const item = rollItem(this.rng, ilvl, { minRarity: min, cls: this.cls });
        const a = (i / count) * TAU;
        const c = this.clampToArena(e.x + dCos(a) * 1.6, e.z + dSin(a) * 1.6, 1);
        const drop = { id: this.nextId++, x: c.x, z: c.z, item, age: 0, magnet: false, owner: this.cur.pid };
        this.loot.push(drop);
        this.emit('lootDrop', { id: drop.id, x: c.x, z: c.z, rarity: item.rarity });
      }
      if (won) this.gainExp(e.expValue * 2);
      this.emit('riftDone', { tier: r.tier, won, secs, opened: p.riftMax > before ? p.riftMax : 0, cls: this.cls, spec: p.spec });
    }
    this.use(was);
  }

  /** (level 200) Hyper Stats: one more level of a stat, if the points are there (its cost rises: sim/hyper.js). */
  hyperSpend(stat) {
    const p = this.player;
    if (!HYPER[stat] || this.trial) return;
    p.hyper = p.hyper || {};
    const cost = hyperNextCost(p.hyper, stat);
    if (cost == null) return this.emit('hyperFull', { stat });
    if (hyperFree(p.level, p.hyper) < cost) return this.emit('hyperShort', { stat, need: cost, have: hyperFree(p.level, p.hyper) });
    p.hyper[stat] = (p.hyper[stat] || 0) + 1;
    this.recalcStats();
    this.emit('hyperSpent', { stat, level: p.hyper[stat], free: hyperFree(p.level, p.hyper) });
  }

  /** (level 200) Every Hyper Stat point back, for gold that doubles with each reset (up to ten). */
  hyperReset() {
    const p = this.player;
    if (this.trial || !p.hyper || !Object.keys(p.hyper).length) return;
    const cost = hyperResetCost(p.hyperResets || 0);
    if ((p.gold || 0) < cost) return this.emit('hyperShort', { gold: cost });
    p.gold -= cost;
    p.hyperResets = (p.hyperResets || 0) + 1;
    p.hyper = {};
    this.recalcStats();
    this.emit('hyperReset', { gold: cost, free: hyperFree(p.level, p.hyper) });
  }


  /**
   * Rebirth (0.43): ask the star to begin again. The world does not rebuild itself: it hands the new
   * save to the game (main.js), which stores it and starts the new life in Haven. Alone only.
   */
  rebirth(heirloom = null) {
    const p = this.player;
    if (this.trial || (this.heroes.length > 1 && !this.travelHook) || rebirthBlock(p)) return; // (0.55.2) on the server, a rebirth is this hero's alone
    if (heirloom && !(SLOTS.includes(heirloom) && p.equipped[heirloom])) heirloom = null;
    const save = rebirthSave(this.toSave(), starterWeapon, heirloom, relevelItem);
    this.emit('reborn', { save, n: save.rebirth.n, marks: save.rebirth.marks - p.rebirth.marks, glow: save.glow, essence: save.rebirth.lastEssence || 0, ember: save.rebirth.lastEmber || 0, heirloom: heirloom ? save.equipped[heirloom].name : null });
  }

  /** Ember a rebirth now would give (0.54.1; 0.58.2): by everything given up, worn (not the Heirloom) and in the bag. */
  rebirthEmber(heirloom = null) {
    return emberForGear(rebirthGear(this.player, heirloom).value);
  }

  /** Echo Essence a rebirth would give now (0.53), keeping `heirloom` (a slot): worn gear and, from 0.58, the bag too. */
  rebirthEssence(heirloom = null) {
    return rebirthGear(this.player, heirloom).essence;
  }

  /** (0.58) Everything a rebirth now would give, and what it would leave behind, for the Begin again panel. */
  rebirthPreview(heirloom = null) {
    const p = this.player, rb = p.rebirth;
    const g = rebirthGear(p, heirloom);
    const next = (rb.n || 0) + 1;
    const acctNow = Math.min(REBIRTH.acctExpMax, REBIRTH.acctExp * (p.acctRebirths || 0));
    const acctNext = Math.min(REBIRTH.acctExpMax, REBIRTH.acctExp * ((p.acctRebirths || 0) + 1));
    let remembered = 0;
    for (const slot of SLOTS) {
      const it = p.equipped[slot];
      if (it && !it.gift && (!rb.memories[slot] || it.rarity * 1000 + (it.stars || 0) * 100 + (it.plus || 0) > rb.memories[slot].rarity * 1000 + (rb.memories[slot].stars || 0) * 100 + (rb.memories[slot].plus || 0))) remembered++;
    }
    return {
      marks: this.rebirthMarks(heirloom), marksGear: p.level >= REBIRTH.level ? starmarksForGear(g.value) : 0, marksWish: p.level >= REBIRTH.level ? starmarksFor(p.level, p.wish || 0) - REBIRTH.base : 0,
      essence: g.essence, essenceWorn: g.worn, essenceBag: g.bag, bagPieces: g.bagPieces, gifts: g.gifts,
      ember: emberForGear(g.value), emberNow: this.ember(p),
      glow: (REBIRTH_GLOWS[next] || []).length ? REBIRTH_GLOWS[next].slice() : null, // (1.81) two at each of the first two (a list)
      acctExp: acctNext > acctNow ? Math.round((acctNext - acctNow) * 100) : 0,
      remembered,
      left: { fragments: (p.misc && p.misc.fragment) || 0, sigils: (p.misc && p.misc.sigil) || 0 },
    };
  }

  /** Echoes (0.53): make a remembered piece again at your level, once a life, for Echo Essence. */
  recallMemory(slot) {
    const p = this.player, rb = p.rebirth;
    const mem = rb && rb.memories && rb.memories[slot];
    if (!mem || rb.recalled[slot]) return;
    const cost = ECHOES.recall[mem.rarity] || 0;
    if (p.level < (ECHOES.recallFrom[mem.rarity] || 1) || rb.essence < cost) {
      this.emit('cantAfford');
      return;
    }
    if (p.bag.length >= this.bagSize(p)) {
      this.emit('bagFull');
      return;
    }
    const item = JSON.parse(JSON.stringify(mem));
    item.id = `r${rb.n}-${slot}-${p.level}`;
    // (0.62) it comes back in its prime: its rolls, its +levels and its stars as they were, and from now on
    // it follows your level like an Heirloom
    delete item.heirloom;
    item.recalled = true;
    relevelItem(item, p.level);
    rb.essence -= cost;
    rb.recalled[slot] = true;
    this.giveItem(item);
    this.emit('recalled', { name: item.name, rarity: item.rarity, cost });
  }

  /**
   * Echoes (0.53): one more +level (or, at the most +level you once had, one more star) for the piece in
   * this slot, for Echo Essence, up to what you had there in a past life.
   */
  echoUpgrade(slot) {
    const p = this.player, rb = p.rebirth;
    const item = p.equipped[slot];
    const mem = rb && rb.memories && rb.memories[slot];
    if (!item || !mem) return;
    let cost = 0, what = null;
    if ((item.plus || 0) < Math.min(TEMPER.safe, mem.plus || 0)) [cost, what] = [ECHOES.plusCost, 'plus']; // (1.90) to +10: past it is the Anvil's own risk
    else if (item.rarity === IMMORTAL && item.effect && (item.stars || 0) < Math.min(MAX_STARS, mem.stars || 0)) [cost, what] = [ECHOES.starCost, 'star'];
    if (!what) return;
    if (rb.essence < cost) {
      this.emit('cantAfford');
      return;
    }
    rb.essence -= cost;
    if (what === 'plus') item.plus = (item.plus || 0) + 1;
    else item.stars = (item.stars || 0) + 1;
    this.recalcStats();
    this.emit(what === 'plus' ? 'upgrade' : 'ascended', { item, slot, stars: item.stars, name: item.name, echo: true });
  }

  /** Has the hero seen the end of the wish (0.45)? Haven changes once they have. */
  afterWish(p = this.heroes[0].player) {
    return !!(p.endings && (p.endings.self > 0));
  }

  /** Is this person in Haven right now? (Tomas only after the Unwish, until you have seen him.) */
  /** Who takes a quest of `giver`'s now (0.54.6): once Odile stays in the garden, Lark keeps her quests at the stall. */
  questTaker(giver) {
    return giver === 'odile' && this.questState('tobin') === 'done' ? 'lark' : giver;
  }

  npcHere(id) {
    const n = NPCS[id];
    if (!n) return true;
    const p = this.heroes[0].player;
    const tobinDone = this.as(this.heroes[0], () => this.questState('tobin') === 'done');
    if (id === 'odile') return !tobinDone; // she stays in the garden (0.47)
    if (n.onlyFlag === 'tobin') return tobinDone; // Lark has her stall
    if (n.masterCls) return (!!p.spec || p.level >= JOB1.level) && (this.heroes[0] === this.cur ? this.cls : this.heroes[0].cls) === n.masterCls && this.mode === 'explore'; // (1.24) your master, by the well, once you have a subclass; (1.31) your class's instructor
    if (n.onlyAfter) return this.afterWish(p) && !p.tomasMet && !(p.choices && p.choices.scarf === 'rest'); // laid to rest, he does not come home
    // (1.7) Chapter 2: here once a quest is done (Thessaly), gone once one is over
    const st = (q) => this.as(this.heroes[0], () => this.questState(q));
    if (n.showAfter && st(n.showAfter) !== 'done') return false;
    if (n.hideAfter && (st(n.hideAfter) === 'ready' || st(n.hideAfter) === 'done')) return false;
    return true;
  }

  /**
   * Side stories (0.47): who stands where outside Haven, and what Haven has grown. Called as a map loads.
   * Tomas on the Greenwood road while Red Scarf, Part Two is open; Odile at the garden's heart once she
   * has gone to Tobin; a lantern, Edric's banner and a herb stall in Haven as the stories end.
   */
  sideStoryProps(map) {
    if (this.travelHook) return; // (0.58.1) the server's shared maps: each hero's story is their own (see storyObjects)
    map.obstacles.push(...this.storyObjects(map.id, map, this.heroes[0]));
  }

  /**
   * (0.58.1) The story's people and things on `mapId` as hero `h`'s own story has them. On the server
   * a map is shared, so they are not put on it: each player's game draws its own, and what a hero
   * does with them (untie Tomas's scarf, reach Odile) is checked against that hero's own.
   */
  storyObjects(mapId, map, h) {
    if (!h || !map) return [];
    const st = (id) => this.as(h, () => this.questState(id));
    const p = h.player;
    const out = [];
    if (mapId === 'greenwood' && st('scarf2') === 'active' && !(p.choices && p.choices.scarf)) {
      const g = map.portals[0];
      out.push({ kind: 'npc', shape: 'circle', id: 'tomashusk', name: 'Tomas', x: g.x * 0.55 + 3, z: g.z * 0.55, r: 0.6, soft: true });
    }
    if (mapId === 'hollow' && (st('tobin') === 'active' || st('tobin') === 'ready' || st('tobin') === 'done')) {
      const sp = map.spawns.find((s) => s.type === 'boss2') || { x: 0, z: 0 }; // (1.38) beside the door to his room, in the middle of the garden
      if (sp) out.push({ kind: 'npc', shape: 'circle', id: 'odile', name: 'Sister Odile', x: sp.x + 3.5, z: sp.z + 2, r: 0.55, soft: true });
    }
    // (1.7) Chapter 2: whoever a { find } quest sends you after, where they are hiding (until found)
    for (const qid in p.quests) {
      const q = QUESTS[qid], qs = p.quests[qid];
      if (!q || qs.s !== 'active' || !q.goal.find) continue;
      for (const who of q.goal.find) {
        const n = NPCS[who];
        if (!n || n.where !== mapId || (qs.found && qs.found.includes(who))) continue;
        const g = map.portals[0], d = dHypot(g.x, g.z) || 1;
        const [fwd, side] = n.hide || [22, 6];
        out.push({ kind: 'npc', shape: 'circle', id: who, name: n.name, x: g.x - (g.x / d) * fwd - (g.z / d) * side, z: g.z - (g.z / d) * fwd + (g.x / d) * side, r: 0.5, soft: true });
      }
    }
    // (1.7) Chapter 2: the Iron Hounds find you in the glade, and wait there until you set out for Sunmere
    if (mapId === 'glade' && !st('l_sprout')) {
      const g = map.portals[0];
      const d = dHypot(g.x, g.z) || 1, ux = g.x / d, uz = g.z / d;
      const at = (fwd, side) => ({ x: g.x - ux * fwd - uz * side, z: g.z - uz * fwd + ux * side });
      for (const [id, fwd, side] of [['rowan', 9, 0], ['ilse', 10.5, 2.2], ['juni', 8, -2.4], ['sorrel', 11.5, -1.2]]) {
        const q = at(fwd, side);
        out.push({ kind: 'npc', shape: 'circle', id, name: NPCS[id].name, x: q.x, z: q.z, r: 0.55, soft: true });
      }
    }
    if (mapId === 'town') {
      if (st('scarf2') === 'done') out.push({ kind: 'decor', what: 'lantern', shape: 'circle', id: 'lantern', x: 3.4, z: 6.6, r: 0.3, soft: true });
      if (st('edric') === 'done') out.push({ kind: 'decor', what: 'banner', shape: 'circle', id: 'banner', x: NPCS.bram.at[0] + 1.8, z: NPCS.bram.at[1] - 1.6, r: 0.3, soft: true });
      // (1.9.24) the herb stall is Haven's own now (maps.js), solid, for everyone
    }
    return out;
  }

  /** (0.58.1) One of the story's people where this hero's own story has them (or null). */
  storyObject(id) {
    return this.storyObjects(this.map && this.map.id, this.map, this.cur).find((o) => o.id === id) || null;
  }

  /** Red Scarf, Part Two: untie his scarf and let him lie down, or let him keep walking. For good. */
  scarfChoice(choice) {
    const p = this.player;
    if (choice !== 'rest' && choice !== 'walk') return;
    if (this.questState('scarf2') !== 'active' || (p.choices && p.choices.scarf) || !this.map || this.map.id !== 'greenwood') return;
    const t = this.storyObject('tomashusk');
    if (!t || dist(p.x, p.z, t.x, t.z) > 5) return;
    p.choices = Object.assign({}, p.choices, { scarf: choice });
    p.quests.scarf2.n = 1;
    p.quests.scarf2.s = 'ready';
    if (choice === 'rest') this.giveMisc('scarf', 1);
    this.map.obstacles = this.obstacles = this.obstacles.filter((o) => o.id !== 'tomashusk');
    this.questStamp++;
    this.emit('npcGone', { id: 'tomashusk', choice, x: t.x, z: t.z });
  }

  /** An Ending for Tobin: you reach Odile at the heart of the garden. */
  meetOdile() {
    const p = this.player;
    if (this.questState('tobin') !== 'active' || !this.map || this.map.id !== 'hollow') return;
    const o = this.storyObject('odile');
    if (!o || dist(p.x, p.z, o.x, o.z) > 5) return;
    p.quests.tobin.n = 1;
    p.quests.tobin.s = 'ready';
    this.questStamp++;
    this.emit('quest', { id: 'tobin', what: 'ready', name: QUESTS.tobin.name });
  }

  /**
   * (1.7) A quest goal { find: [ids] }: the people it names stand somewhere out in the world while it is open
   * (storyObjects); reaching one and asking them home counts them, and they go.
   */
  findNpc(id) {
    const p = this.player;
    for (const qid in p.quests) {
      const st = p.quests[qid], q = QUESTS[qid];
      if (!q || st.s !== 'active' || !q.goal.find || !q.goal.find.includes(id)) continue;
      st.found = st.found || [];
      if (st.found.includes(id)) continue;
      const o = this.storyObject(id);
      if (!o || dist(p.x, p.z, o.x, o.z) > 5) continue;
      st.found.push(id);
      st.n = st.found.length;
      if (st.n >= this.questNeed(q)) st.s = 'ready';
      this.map.obstacles = this.obstacles = this.obstacles.filter((ob) => ob.id !== id);
      this.questStamp++;
      this.emit('npcGone', { id, x: o.x, z: o.z });
      this.emit('quest', { id: qid, what: st.s === 'ready' ? 'ready' : 'progress', name: q.name, n: st.n, need: this.questNeed(q), giver: NPCS[this.questTaker(q.giver)].name });
    }
  }

  /** The Keep's Storied knight with blue trim (Edric's Colours), once per visit while the quest is open. */
  spawnEdric() {
    this.edricHere = true;
    const sp = this.map.spawns.find((s) => s.type === 'knight') || this.map.spawns[0];
    if (!sp) return;
    const e = this.spawnEnemy('knight', { x: sp.x, z: sp.z, level: this.map.levelMax || this.map.level });
    e.x = e.px = sp.x;
    e.z = e.pz = sp.z;
    this.makeRare(e, () => this.rng());
    e.rare = 'Edric of the Blue Trim';
    e.named = 'edric';
    e.home = { x: sp.x, z: sp.z };
  }

  /**
   * The ending (0.45), at the Starwell once the Asker is gone. 'self': press in an Unwishing Glass and
   * want nothing; the wish lets go, and the world carries on after it. 'place': only once 'self' has
   * been seen; wish to keep them all, as she did: a rebirth into New Game+ in which the wish begins
   * again, stronger, and the Unmade wears your old face. Alone only.
   */
  unwish(choice) {
    const p = this.player;
    if (this.trial || (this.heroes.length > 1 && !this.travelHook) || !this.map || this.map.id !== 'starwell') return;
    if (this.enemies.some((e) => e.def.boss && !e.dead)) return;
    if (choice === 'self') {
      if (!((p.misc.glass || 0) > 0)) return;
      p.misc.glass--;
      const first = !(p.endings.self > 0);
      p.endings.self = (p.endings.self || 0) + 1;
      p.tomasMet = false;
      this.unlockGlow('afterlight');
      this.questEvent('ending', 'self');
      this.questStamp++;
      this.emit('ending', { choice: 'self', first });
    } else if (choice === 'place') {
      return; // (0.66) withdrawn for now (see main.js renderWell); what follows is kept for when it returns
      // eslint-disable-next-line no-unreachable
      if (!(p.endings.self > 0) || rebirthBlock(p)) return;
      const save = rebirthSave(this.toSave(), starterWeapon);
      const rb = save.rebirth;
      rb.ng = (rb.ng || 0) + 1; // New Game+: the wish begins again, stronger
      save.endings = Object.assign({}, p.endings, { place: (p.endings.place || 0) + 1 });
      this.emit('reborn', { save, n: rb.n, marks: rb.marks - p.rebirth.marks, glow: save.glow, ng: rb.ng, ember: rb.lastEmber || 0 });
    }
  }

  /** New Game+ (0.45): how many times this hero took her place. */
  ngLevel() {
    if (this.fixNg != null) return this.fixNg; // (1.87) a shared road map's, as the server keyed it
    const p = this.heroes[0] ? this.heroes[0].player : this.player;
    void p;
    return 0; // (level 200) New Game+ went with rebirth
  }

  /** Starmarks the hero would get for a rebirth now. */
  rebirthMarks(heirloom = null) {
    return starmarksFor(this.player.level, this.player.wish || 0, rebirthGear(this.player, heirloom).value);
  }

  /** Buy one rank of a Rebirth perk with Starmarks. */
  buyPerk(id, n = 1) {
    const p = this.player;
    const perk = PERKS[id];
    const rb = p.rebirth;
    if (!perk || this.trial) return;
    const want = Math.max(1, Math.min(10, Math.floor(Number(n) || 1)));
    let got = 0;
    for (let i = 0; i < want; i++) {
      const r = perkRank(rb, id);
      if (r >= perk.max || rb.marks < perk.cost) break;
      rb.marks -= perk.cost;
      rb.perks[id] = r + 1;
      if (id === 'head') this.giveSkill(1); // a Head Start bought mid-life counts at once (1.28: a shard)
      got++;
    }
    if (!got) return;
    this.recalcStats();
    this.emit('perkBought', { id, rank: perkRank(rb, id), n: got });
  }

  /** Something for the pouch (0.32). */
  // --- (1.95) Field bosses (sim/fieldboss.js) ------------------------------------------------------------------
  /**
   * Every two seconds on a map a field boss walks: if it is not there, and someone here is owed it (has never beaten
   * it, or has beaten FIELD.kills enemies since), it comes back, at the camp furthest from the way in. An ordinary
   * enemy of its kind made great: a name, a modifier, a Storied enemy's spoils. Its own luck.
   */
  fieldStep() {
    const id = this.map && fieldOn(this.map.id);
    if (!id || this.trial || this.rift || this.syncTier) return;
    if (this.enemies.some((e) => !e.dead && e.field === id)) return;
    if (!this.heroes.some((h) => !h.player.dead && fieldWait(h.player, id) <= 0)) return;
    const F = FIELD_BOSSES[id], K = fieldKind(id), gate = this.map.portals && this.map.portals[0];
    const camps = (this.map.spawns || []).filter((sp) => !(ENEMIES[sp.type] && ENEMIES[sp.type].boss));
    if (!gate || !camps.length) return;
    const far = camps.slice().sort((a, b) => dHypot(b.x - gate.x, b.z - gate.z) - dHypot(a.x - gate.x, a.z - gate.z))[0];
    if (this.heroes.some((h) => dHypot(h.player.x - far.x, h.player.z - far.z) < 14)) return; // never out of thin air beside someone
    const e = this.spawnEnemy(F.type, { x: far.x, z: far.z, level: fieldLevel(id) });
    if (!e) return;
    e.x = e.px = far.x; e.z = e.pz = far.z;
    e.rare = F.name; // its name over its head, the gold ring and dot, and a Storied enemy's spoils
    e.named = 'field:' + id;
    e.field = id;
    e.elite = F.affix ? [F.affix] : null;
    e.swift = F.affix === 'swift';
    e.maxHp = e.hp = Math.round(e.maxHp * K.hp);
    e.dmgMult *= K.dmg;
    e.expValue *= K.reward;
    e.goldValue = Math.round(e.goldValue * K.reward);
    e.radius *= K.scale;
    e.troveSize = K.scale; // drawn that much taller (a Storied enemy is 1.4)
    e.home = { x: far.x, z: far.z };
    this.emit('fieldSpawn', { id, name: F.name, x: e.x, z: e.z, level: e.level, elder: !!F.elder });
  }

  /**
   * A kill, for the acting hero: an ordinary one is one more toward each field boss coming back for them; a field
   * boss gives its spoils (a sure piece of gear, and Sand) to a hero who was owed it, and then waits again.
   */
  fieldKill(e) {
    const p = this.player;
    if (!e.field) {
      for (const id in p.fieldWait) if (p.fieldWait[id] > 0) p.fieldWait[id]--;
      return;
    }
    const id = e.field, F = FIELD_BOSSES[id], K = fieldKind(id);
    if (!F || fieldWait(p, id) > 0) return; // beaten too lately: its ordinary spoils only
    const first = !(p.fieldKills[id] > 0);
    p.fieldKills[id] = (p.fieldKills[id] || 0) + 1;
    p.fieldWait[id] = K.kills;
    const r = this.streamRng('field:' + id, p.fieldKills[id]);
    const item = rollItem(r, Math.max(1, Math.round(e.level)), { weights: RARITY_ONLY(K.rarity), cls: this.cls });
    this.giveItem(item);
    const sand = K.sand * SAND.storied * sandFor(e.level, Math.min(MAX_TIER, this.worldTier()));
    this.giveMisc('sand', sand);
    if (K.greater) this.giveUse('elixir', K.greater); // (1.97) an elder's elixir ((1.100) it was a Greater Health Potion)
    // (1.97) the last of the six elders, the first time: the title Came Back Stronger (sim/titles.js reads the record)
    const elders = F.elder ? eldersBeaten(p) : 0;
    this.emit('fieldDown', { id, name: F.name, first, item, sand, wait: K.kills, elder: !!F.elder, elders, of: ELDER_IDS.length, title: F.elder && first && elders >= ELDER_IDS.length ? ELDER_TITLE.name : undefined });
  }

  // --- (1.94) The Use tab: potions carried, the belt, tokens (sim/consumables.js) -----------------------------
  /** Put some of a kind in the hero's Use tab; what does not fit is left behind, and said so. */
  giveUse(id, n = 1, quiet = false) {
    const p = this.player;
    if (!USE[id] || !(n > 0)) return 0;
    const added = useAdd(p, id, n);
    if (!quiet) this.emit('useGot', { id, n: added, total: useCount(p, id), lost: Math.floor(n) - added });
    return added;
  }

  /**
   * A kill: a potion, now and then (its own luck), in the size for the enemy's level ((1.100) a Health or a Mana
   * Potion). Ordinary enemies only when they are near the hero's level.
   */
  useFromKill(e) {
    const p = this.player;
    if (this.mode !== 'explore' || this.trial || this.rift) return;
    const r = this.streamRng('usedrop', (this.useN = (this.useN || 0) + 1));
    const lv = e.level || p.level, hp = sizeFor('hp', lv), mp = sizeFor('mp', lv);
    if (e.def.boss) {
      this.giveUse(hp, USE_DROP.boss.hp);
      this.giveUse(mp, USE_DROP.boss.mp);
      this.giveUse('elixir', USE_DROP.boss.elixir);
    } else if (e.rare) {
      this.giveUse(hp, 1);
      this.giveUse(mp, 1);
      if (r() < USE_DROP.storiedElixir) this.giveUse('elixir', 1);
    } else if (e.elite) {
      if (r() < USE_DROP.elite) this.giveUse(r() < 0.5 ? hp : mp, 1);
    } else if (lv >= p.level - USE_DROP.near && r() < USE_DROP.foe) this.giveUse(r() < 0.5 ? hp : mp, 1);
  }

  /** Is there a provisioner here to buy from? (A town, or the travelling merchant's map is not one: towns only.) */
  provisionerHere() {
    return this.mode === 'explore' && !this.trial && !!this.map && isTown(this.map.id);
  }

  /**
   * Buy from a town's provisioner: a Health or a Mana Potion of a size sold at the hero's level ((1.100) fixed prices
   * by size), as many as asked for, fit, and can be paid for.
   */
  useBuy(id, n = 1) {
    const p = this.player, U = USE[id];
    if (!U || !(U.price > 0) || !this.provisionerHere()) return;
    if (p.level < U.level) return this.emit('cantAfford', { id, level: U.level });
    const price = potionPrice(id);
    n = Math.max(1, Math.min(U.stack, Math.floor(Number(n) || 1)));
    n = Math.min(n, useRoom(p, id), Math.floor(p.gold / price));
    if (n <= 0) return this.emit(useRoom(p, id) <= 0 ? 'useFull' : 'cantAfford', { id });
    p.gold -= n * price;
    useAdd(p, id, n);
    this.emit('useBought', { id, n, gold: n * price, total: useCount(p, id) });
  }

  /**
   * (1.100) Brew an elixir at a provisioner, from Wishbloom alone: `kind` 'elixir' (one Wishbloom, from level 40) or
   * 'wishing' (three, from level 80). As many as asked for, as there is Wishbloom for, and as fit.
   */
  useBrew(kind = 'elixir', n = 1) {
    const p = this.player, U = USE[kind], R = U && U.brew;
    if (!R || !this.provisionerHere()) return;
    if (p.level < R.level) return this.emit('cantAfford', { id: kind, level: R.level });
    n = Math.max(1, Math.min(U.stack, Math.floor(Number(n) || 1)));
    n = Math.min(n, Math.floor(useCount(p, 'herb') / R.herb));
    if (n <= 0) return this.emit('cantAfford', { id: kind, herb: true });
    // the Wishbloom goes in first, so a slot it leaves is there for what is brewed
    useTake(p, 'herb', n * R.herb);
    const made = useAdd(p, kind, n);
    if (made < n) useAdd(p, 'herb', (n - made) * R.herb); // no room for all of it: that Wishbloom is put back
    if (made <= 0) return this.emit('useFull', { id: kind });
    this.emit('useBrewed', { id: kind, n: made, herb: made * R.herb, total: useCount(p, kind) });
  }

  /** Throw a stack away, to free its slot. */
  useDrop(index) {
    const p = this.player, s = p.use && p.use[index];
    if (!s || USE[s.id]?.cash) return;
    p.use.splice(index, 1);
    this.emit('useDropped', { id: s.id, n: s.n });
  }

  /**
   * (1.99) Spend Bag Expansion Tokens from the Use tab on a tab: `tab` 'gear' or 'use'. BAG.per more slots, for good,
   * for BAG.cost[tab] tokens, up to BAG.max in that tab.
   */
  bagExpand(tab) {
    const p = this.player;
    if (this.trial || (tab !== 'gear' && tab !== 'use')) return;
    const key = tab === 'gear' ? 'bagPlus' : 'usePlus', cost = BAG.cost[tab], have = useCount(p, 'token');
    if ((p[key] || 0) >= BAG_PLUS_MAX) return this.emit('bagMaxed', { tab });
    if (have < cost) return this.emit('cantAfford', { id: 'token', tab, need: cost, have });
    useTake(p, 'token', cost);
    p[key] = Math.min(BAG_PLUS_MAX, (p[key] || 0) + BAG.per);
    this.emit('bagExpanded', { tab, cost, size: tab === 'gear' ? this.bagSize(p) : useSlots(p), max: BAG.max, left: useCount(p, 'token') });
  }

  /**
   * (1.99) What a world event seen through gives besides its own pay: Wishbloom to brew with, and Recasting Sand as
   * a boss of the hero's level gives (it was: a chance of a token). `share`: how much of it was this hero's doing.
   */
  eventGoods(share = 1) {
    const p = this.player;
    if (this.trial) return;
    const k = Math.max(0, Math.min(1, share));
    const herb = Math.max(1, Math.round(EVENT_GOODS.herb * k)), sand = Math.max(1, Math.round(EVENT_GOODS.sand * sandFor(p.level, 1) * k));
    const got = this.giveUse('herb', herb, true);
    this.giveMisc('sand', sand);
    this.emit('eventGoods', { herb: got, lost: herb - got, sand });
  }

  /**
   * (1.93) A level milestone (sim/milestones.js): once a hero, at every tenth level. A piece of gear of the hero's
   * level for the weakest slot worn (an empty one first; an Eternal's slot last), Recasting Sand, gold, and at some an
   * Anvil Ward. Its own roll stream, so it moves no other roll.
   */
  /** (level 200) A level's own gift may still be an Immortal. */
  milestoneGive(level) {
    const was = IMMORTAL_GATE.open;
    IMMORTAL_GATE.open = true;
    try { return this.milestoneGiveInner(level); } finally { IMMORTAL_GATE.open = was; }
  }
  milestoneGiveInner(level) {
    const p = this.player, M = MILESTONE_AT[level];
    if (!M || this.trial) return;
    if (!Array.isArray(p.milestones)) p.milestones = milestonesOwed(level - 1).had; // (a hero from before: see lookForwardStep)
    if (p.milestones.includes(level)) return;
    p.milestones.push(level);
    const worth = (it) => (!it ? -1 : it.eternal ? 1e12 : itemScore(it)); // (gear rework) what it gives, not its colour
    const slot = SLOTS.slice().sort((a, b) => worth(p.equipped[a]) - worth(p.equipped[b]))[0];
    const item = rollItem(this.streamRng('milestone', level), p.level, { weights: RARITY_ONLY(M.rarity), slot, cls: this.cls });
    this.giveItem(item);
    this.giveMisc('sand', M.sand);
    if (M.ward) this.giveMisc('ward', M.ward);
    if (M.token) this.giveUse('token', M.token, true); // (1.99) a Bag Expansion Token with the Second, Third and Fourth Job
    p.gold += M.gold;
    this.emit('milestone', { level, item, slot, sand: M.sand, gold: M.gold, ward: M.ward || 0, title: M.title || null, job: M.job || null, token: M.token || 0 });
  }

  /**
   * (1.93) Twice a second for each hero out in the world: a hero from before milestones is paid what its level is
   * already past (the Sand, gold and Wards, not the gear), once; and a region's log that is now complete
   * (sim/regionlog.js) pays, once, and says so.
   */
  lookForwardStep(dt) {
    const p = this.player;
    if (this.trial) return;
    if (p.manaNew) { // (1.100) said once: mana, and what a hero from before was given
      p.manaNew = false;
      this.emit('manaNew', { hp: USE_WELCOME.hp, mp: USE_WELCOME.mp, hpId: sizeFor('hp', p.level), mpId: sizeFor('mp', p.level) });
    }
    if (p.tokenBack) { // (1.99) said once: the tokens a hero from before was given back
      this.emit('tokenBack', { n: p.tokenBack, total: useCount(p, 'token') });
      p.tokenBack = 0;
    }
    if (!Array.isArray(p.milestones)) {
      const O = milestonesOwed(p.level);
      p.milestones = O.had;
      if (O.had.length) {
        this.giveMisc('sand', O.sand);
        if (O.ward) this.giveMisc('ward', O.ward);
        if (O.token) this.giveUse('token', O.token, true); // (1.99)
        p.gold += O.gold;
        this.emit('milestoneBack', { n: O.had.length, sand: O.sand, gold: O.gold, ward: O.ward, token: O.token });
      }
    }
    if (this.ticks % 30) return; // (no timer kept on the hero: a field that changed every step would ride every snapshot)
    if (!Array.isArray(p.regionsDone)) p.regionsDone = [];
    for (const rid in REGION_PRIZE) {
      if (p.regionsDone.includes(rid) || !regionDone(p, rid)) continue;
      const Z = REGION_PRIZE[rid];
      p.regionsDone.push(rid);
      this.giveMisc('sand', Z.sand);
      p.gold += Z.gold;
      this.emit('regionDone', { region: rid, title: Z.name, sand: Z.sand, gold: Z.gold });
    }
    // the mountain road's seven, and (level 200) the Far Lands' eight: each set finished pays once more
    for (const [key, set, Z] of [['votum', ROAD_REGIONS, ALL_REGIONS_PRIZE], ['farlands', FAR_REGIONS, ALL_FAR_PRIZE]]) {
      if (p.regionsDone.includes(key) || !set.every((r) => p.regionsDone.includes(r))) continue;
      p.regionsDone.push(key);
      this.giveMisc('sand', Z.sand);
      this.giveMisc('ward', Z.ward);
      p.gold += Z.gold;
      this.emit('regionDone', { region: key, title: Z.name, sand: Z.sand, gold: Z.gold, ward: Z.ward });
    }
  }

  giveMisc(id, n = 1) {
    if (id === 'fragment' && !IMMORTAL_GATE.open) return; // (level 200) Immortal Fragments: only from the daily bosses
    const p = this.player;
    p.misc[id] = (p.misc[id] || 0) + n;
    this.emit('miscGot', { id, n, total: p.misc[id] });
  }

  /** (level 200) Is this a one-off gift (a quest that cannot be done again)? Those may still give an Immortal. */
  giftOpen(questId) {
    const Q = QUESTS[questId];
    return !!Q && !Q.repeat && !Q.daily && !Q.weekly;
  }
  /** (level 200) The Boss Hall: go in to a boss, from a town. */
  enterHall(id, diff) {
    const p = this.player;
    if (this.mode !== 'explore' || this.trial || !BOSS_HALL[id] || !DIFFS[diff]) return;
    if (!this.map || !(this.map.safe || isTown(this.map.id))) return this.emit('hallRefused', { why: 'town', id });
    const rec = hallNow(p.hall, dayOf(Date.now()), huntWeek(Date.now()));
    const why = hallWhy(rec, id, diff, p.level);
    if (why) return this.emit('hallRefused', { why, id, level: BOSS_HALL[id].level });
    p.hallRun = { id, diff, from: this.map.id, until: this.time + BOSS_TIME, limit: BOSS_TIME }; // (skills rework) thirty minutes for the fight
    p.hallFrom = this.map.id; // (kept after the run: the room's door goes back there, homeOf)
    this.goMap('bh_' + id, null);
  }
  /**
   * (gear rework, stage 6: sim/gearsources.js LAIR_HARD) A boss's own room. A boss that has fallen to a hero here before
   * waits for the door stone's choice: Normal or Hard. Walking up to it, or striking it, is Normal.
   */
  lairTick() {
    for (const e of this.enemies) {
      if (e.dead || !e.def.boss || e.def.hall || e.lairSeen) continue;
      e.lairSeen = true;
      if (!this.heroes.some((h) => h.player && h.player.bossKills && h.player.bossKills[e.type] > 0)) continue; // a first fight: Normal, no question
      e.lairHold = true;
      // walking up to it is Normal: nearer than this (a room whose door opens close to its boss asks for a step or two)
      e.lairNear = Math.min(LAIR_HARD.near, 0.6 * Math.min(...this.heroes.filter((h) => h.player).map((h) => dist(h.player.x, h.player.z, e.x, e.z))));
      this.emit('lairChoice', { id: e.id, name: e.def.name, boss: e.type, hp: LAIR_HARD.hp, dmg: LAIR_HARD.dmg });
    }
    for (const e of this.enemies) {
      if (e.dead || !e.lairHold) continue;
      if (this.heroes.some((h) => h.player && !h.player.dead && dist(h.player.x, h.player.z, e.x, e.z) < (e.lairNear ?? LAIR_HARD.near))) this.lairWake(e, 'normal');
    }
  }
  /**
   * (gear rework, stage 7: sim/liberate.js) The Eternal weapon's waking. Step 1 is met by wearing one at level 10; step 2
   * by bosses of level 180+ beaten with it in hand; step 3 is paid at the forge (libFree).
   */
  libCheck() {
    const p = this.player, w = p.equipped && p.equipped.weapon;
    if (this.trial || !p.lib || p.lib.step >= 3 || !w || !w.eternal) return;
    if (p.lib.step === 0 && (w.level || 1) >= LIB.level) { p.lib.step = 1; this.emit('libStep', { step: 1 }); }
  }
  libBoss(level) {
    const p = this.player, w = p.equipped && p.equipped.weapon;
    this.libCheck();
    if (this.trial || !p.lib || p.lib.step !== 1 || !w || !w.eternal || !(level >= LIB.bossLevel)) return;
    p.lib.n = Math.min(LIB.bosses, p.lib.n + 1);
    if (p.lib.n >= LIB.bosses) { p.lib.step = 2; this.emit('libStep', { step: 2 }); } else this.emit('libStep', { step: 1, n: p.lib.n });
  }
  libFree() {
    const p = this.player;
    this.libCheck();
    if (this.trial || !p.lib || p.lib.step !== 2) return;
    if ((p.misc.eternalFragment || 0) < LIB.fragments) return this.emit('eternalShort', { need: LIB.fragments, frags: true });
    p.misc.eternalFragment -= LIB.fragments;
    p.lib.step = 3;
    this.recalcStats();
    this.emit('libStep', { step: 3, name: this.kit.lib ? this.kit.lib.name : '' });
  }

  /** The door stone's choice (anyone in the room may make it; the first one counts). */
  lairPick(diff) {
    const e = this.enemies.find((x) => !x.dead && x.lairHold);
    if (!e) return;
    if (diff === 'hard' && !(this.player.bossKills && this.player.bossKills[e.type] > 0)) return this.emit('hallRefused', { why: 'normalFirst', id: e.type });
    this.lairWake(e, diff === 'hard' ? 'hard' : 'normal');
  }
  lairWake(e, diff) {
    e.lairHold = false;
    e.lairDiff = diff;
    if (diff === 'hard') { e.maxHp = Math.round(e.maxHp * LAIR_HARD.hp); e.hp = e.maxHp; e.dmgMult = (e.dmgMult || 1) * LAIR_HARD.dmg; }
    this.emit('lairStart', { id: e.id, name: e.def.name, diff, x: e.x, z: e.z });
  }

  /** (level 200) Each step in a Boss Hall room: its boss at the difficulty of the hero who came in for it. */
  hallTick() {
    const id = MAPS[this.map.id].hall;
    // (skills rework) out of time (bosshall.js BOSS_TIME): carried back to town, the boss whole again for the next try
    for (const h of this.heroes) {
      const r = h.player && h.player.hallRun;
      if (!r || r.id !== id || !(r.until > 0) || this.time < r.until) continue;
      this.as(h, () => {
        const p = this.player;
        p.hallRun = null;
        this.emit('hallTimeUp', { id, name: BOSS_HALL[id].name, mins: Math.round(BOSS_TIME / 60) });
        if (!this.heroes.some((x) => x.player && x.player.hallRun && x.player.hallRun.id === id)) {
          for (const e of this.enemies) if (!e.dead && e.def.hall === id && e.hallDiff) {
            // back as it stood before any difficulty: the next try sets its own
            e.maxHp = e.hallBase || e.maxHp; e.hp = e.maxHp; e.dmgMult = (e.dmgMult || 1) / (DIFFS[e.hallDiff] ? DIFFS[e.hallDiff].dmg : 1); e.hallDiff = null;
          }
        }
        if (!p.dead) this.goMap(p.hallFrom || 'haven', null);
      });
    }
    // a hero come in for it and no boss here (it fell to an earlier run): it comes back at once
    if (this.campDown && !this.enemies.some((e) => !e.dead && e.def.hall === id) && this.heroes.some((x) => x.player && x.player.hallRun && x.player.hallRun.id === id)) {
      for (const k in this.campDown) if (k.startsWith(this.map.id + ':')) this.campDown[k] = 0;
      for (const camp of this.camps || []) for (const slot of camp.slots) if (!slot.id && slot.timer > 0.1) slot.timer = 0.1;
    }
    for (const e of this.enemies) {
      if (e.dead || !e.def.hall || e.hallDiff) continue;
      const h = this.heroes.find((x) => x.player && x.player.hallRun && x.player.hallRun.id === id);
      if (!h) continue;
      const D = DIFFS[h.player.hallRun.diff];
      e.hallDiff = h.player.hallRun.diff;
      e.hallBase = e.maxHp; // (skills rework: what it goes back to when a try runs out of time)
      e.maxHp = Math.round(e.maxHp * D.hp); e.hp = e.maxHp;
      e.dmgMult = (e.dmgMult || 1) * D.dmg;
    }
  }
  /** (level 200) A Boss Hall boss down: each hero who came in for it is paid, and the clear is counted. */
  /** (14 Dec) A kill in a Sigil's area: today's mission there counts it, and when it is done the Sigil grows. */
  sigilKill(p = this.player) {
    const sid = sigilOfMap(this.map.id);
    if (!sid || !p.sig || !p.sig[sid]) return;
    const day = Math.floor(Date.now() / 86400000);
    if (!p.sigDay || p.sigDay.day !== day) p.sigDay = { day, kills: {}, done: {} };
    if (p.sigDay.done[sid]) return;
    const n = (p.sigDay.kills[sid] = (p.sigDay.kills[sid] || 0) + 1);
    if (n < SIGIL_DAILY.kills) return;
    p.sigDay.done[sid] = 1;
    const up = growSigil(p.sig[sid], SIGIL_DAILY.gain);
    this.recalcStats();
    this.emit('sigilDaily', { id: sid, name: SIGILS[sid].name, gain: SIGIL_DAILY.gain, lv: p.sig[sid].lv, up, res: resonance(p.sig), x: p.x, z: p.z });
  }
  /** (14 Dec) Cubes into the hero's keeping (`quiet`: the caller tells it). */
  giveCube(id, n = 1, quiet = false) {
    const p = this.player, C = CUBES[id];
    if (!C || !(n > 0) || this.trial) return;
    if (id === 'wishglass') p.wishglass = (p.wishglass || 0) + n;
    else { p.cubes = p.cubes || {}; p.cubes[id] = (p.cubes[id] || 0) + n; }
    if (!quiet) this.emit('cubeGot', { id, n, name: C.name, x: p.x, z: p.z });
  }
  hallCleared(e) {
    const id = MAPS[this.map.id].hall, B = BOSS_HALL[id], P = PAY[B.kind];
    for (const h of this.heroes) {
      const hp = h.player;
      if (!hp || !hp.hallRun || hp.hallRun.id !== id) continue;
      this.as(h, () => {
        const p = this.player, diff = hp.hallRun.diff, D = DIFFS[diff];
        const rec = hallNow(p.hall, dayOf(Date.now()), huntWeek(Date.now()));
        if ((B.kind === 'daily' ? rec.daily : rec.weekly)[id]) { p.hallRun = null; return; } // cleared already (a friend's run): nothing twice
        (B.kind === 'daily' ? rec.daily : rec.weekly)[id] = diff;
        const beaten = (rec.beaten[id] = rec.beaten[id] || []);
        if (!beaten.includes(diff)) beaten.push(diff);
        const exp = Math.round(P.exp * D.pay * expToNext(B.level));
        const gold = Math.round(P.gold * D.pay * (B.level / 100));
        const fragments = Math.round(P.fragments * D.pay);
        const eternal = P.eternal ? P.eternal[diff] : 0;
        p.gold += gold;
        IMMORTAL_GATE.open = true;
        let imm = null;
        try {
          this.giveMisc('fragment', fragments);
          const r = this.streamRng('hall', this.ticks + B.level);
          if (r() < (P.immortal[diff] || 0)) { imm = rollItemRaw(r, Math.max(1, Math.min(p.level, B.level)), { weights: [0, 0, 0, 0, 0, 0, 1], cls: this.cls }); this.giveItem(imm); }
        } finally { IMMORTAL_GATE.open = false; }
        if (eternal) this.giveMisc('eternalFragment', eternal);
        this.libBoss(B.level); // (stage 7)
        const coins = Math.round((B.kind === 'daily' ? COINS.daily : COINS.weekly) * D.pay); // (gear rework, stage 4) Boss Coins, for the Deep's and Caelum's sets
        this.giveMisc('coin', coins);
        const cubes = {}; // (14 Dec) cubes, by kind and difficulty (CUBE_PAY): the weekly bosses' reach past Mythic
        { const rc = this.streamRng('cube', this.ticks + B.level * 7); for (const [cid, n, ch] of (CUBE_PAY[B.kind] || {})[diff] || []) if (ch >= 1 || rc() < ch) { this.giveCube(cid, n, true); cubes[cid] = (cubes[cid] || 0) + n; } }
        this.gainExp(exp);
        p.hallRun = null;
        this.emit('hallCleared', { id, name: B.name, diff, kind: B.kind, exp, gold, fragments, eternal, coins, cubes, immortal: imm ? imm.name : null, x: e.x, z: e.z });
      });
    }
  }

  /**
   * (level 200) An enemy's Defence, as MapleStory's: the share of every blow it shrugs off, less the hero's Ignore
   * Defence. Ordinary enemies 5%, elites 10%; a boss 10% at level 40, rising to 70% at 200, and 20% more in the Deep,
   * Caelum and Lacuna; never past 90%.
   */
  enemyDefence(e) {
    if (!e || !e.def || e.def.dummy || e.troop) return 0;
    if (!(e.def.boss || e.boss)) return e.elite ? DEFENCE.elite : DEFENCE.mob;
    const lv = e.level || 1;
    let d = DEFENCE.boss + DEFENCE.bossRise * Math.min(1, Math.max(0, (lv - 40) / 160));
    const M = this.map ? MAPS[this.map.id] : null;
    if (M && (M.deep || M.caelum || M.lacuna)) d += DEFENCE.endgame;
    return Math.min(DEFENCE.cap, d);
  }

  /** (level 200) Auto-assign: the free AP into the secondary stat (one a level, as MapleStory's) and the main. */
  apAutoPlace(p = this.player) {
    if (!p.ap || !(p.ap.free > 0)) return;
    const [main, sec] = mainStats(this.cls, p.spec), want = autoStats(p.level, this.cls, p.spec);
    const toSec = Math.max(0, Math.min(p.ap.free, want[sec] - p.ap[sec]));
    p.ap[sec] += toSec; p.ap[main] += p.ap.free - toSec; p.ap.free = 0;
    this.recalcStats();
    this.emit('apPlaced', { auto: true });
  }
  /** (level 200) Every AP back and placed again by Auto-assign (a new subclass, or a reset). */
  apReplace(p = this.player) {
    const a = autoStats(p.level, this.cls, p.spec);
    p.ap = { ...a, free: 0 };
    this.recalcStats();
  }
  /** (level 200) Place AP by hand: n points into a stat. */
  apSpend(stat, n = 1) {
    const p = this.player;
    if (!p.ap || !AP_STATS.includes(stat) || this.trial) return;
    const k = Math.max(0, Math.min(p.ap.free, Math.floor(Number(n) || 1)));
    if (!k) return;
    p.ap[stat] += k; p.ap.free -= k;
    this.recalcStats();
    this.emit('apPlaced', { stat, n: k });
  }
  /** (level 200) Take every AP back, for gold (MapleStory's AP Reset): they come back free to place. */
  apReset() {
    const p = this.player;
    if (!p.ap || this.trial) return;
    const cost = apResetCost(p.level);
    if (p.gold < cost) { this.emit('apShort', { cost }); return; }
    p.gold -= cost;
    p.ap = { str: AP_START, dex: AP_START, int: AP_START, luk: AP_START, free: apAt(p.level) };
    this.recalcStats();
    this.emit('apReset', { cost, free: p.ap.free });
  }

  /** An Unwishing Glass: (level 200) every Hyper Stat point spent comes back to spend again, for no gold. */
  wishReset() {
    const p = this.player;
    if (!(p.misc.glass > 0) || this.trial) return;
    if (!p.hyper || !Object.keys(p.hyper).length) return;
    p.misc.glass--;
    p.hyper = {};
    this.recalcStats();
    this.emit('hyperReset', { glass: true, free: hyperFree(p.level, p.hyper) });
  }

  stepChests() {
    if (!this.chests.length && !this.chestRefill.length) return;
    let opened = false;
    for (const c of this.chests) {
      const h = this.heroes.find((x) => !x.player.dead && dist(x.player.x, x.player.z, c.x, c.z) < 1.7);
      if (!h) continue;
      const was = this.cur;
      this.use(h);
      this.openChest(c);
      this.use(was);
      opened = true;
    }
    if (opened) {
      for (const c of this.chests) if (c.opened) this.chestRefill.push(this.ticks + Math.round(CONFIG.CHEST_RESPAWN / CONFIG.TICK));
      this.chests = this.chests.filter((c) => !c.opened);
    }
    if (this.chestRefill.length && this.chestRefill[0] <= this.ticks) {
      this.chestRefill.shift();
      this.addChest();
    }
  }

  openChest(c) {
    c.opened = true;
    const p = this.player;
    const rng = makeRng(c.seed);
    const T = CHEST_TIERS[c.tier];
    const gold = Math.round((12 + c.level * 3) * T.gold * (1 + 0.1 * perkRank(p.rebirth, 'fortune')));
    p.gold += gold;
    if (T.tickets) p.tickets += T.tickets;
    if (T.potions) {
      p.potions = CONFIG.MAX_POTIONS;
      const C = this.mode === 'explore' && !this.trial ? USE_CHEST[c.tier] : null; // (1.94) and a potion or two to carry
      if (C) for (const k in C) this.giveUse(k === 'hp' || k === 'mp' ? sizeFor(k, c.level || p.level) : k, C[k]); // (1.100) in the size for the chest's level
    }
    const tierNow = this.worldTier();
    const odds = (o) => (o.immortal ? o.weights.map((w, i) => (i === IMMORTAL ? (tierNow >= o.immortalFromTier ? o.immortalHigh : o.immortal) : w)) : o.weights);
    // (gear rework, stage 4) out in the world a chest holds no gear: Ore and Sand in its place (the Ring and the old modes as before)
    const sourced = this.mode === 'explore' && !this.trial;
    const items = sourced ? [] : T.items.map((o) => rollItem(rng, c.level, o.weights ? { weights: odds(o), cls: this.cls } : { minRarity: o.min, cls: this.cls }));
    if (!sourced && c.tier === 'radiant' && !this.trial && rng() < 0.2) items.push(rollSetPiece(rng, c.level, this.cls, this.player.spec)); // a set piece, now and then (0.29; 0.49: more often)
    if (sourced) { this.giveOre(oreId(oreTierOf(c.level)), T.items.length * 2); if (T.items.length > 1) this.giveMisc('sand', T.items.length - 1); }
    const frags = T.fragments && !this.trial ? FRAGMENTS.radiant[0] + Math.floor(rng() * (FRAGMENTS.radiant[1] - FRAGMENTS.radiant[0] + 1)) : 0;
    if (frags) this.giveMisc('fragment', frags); // (0.49)
    items.forEach((item, i) => {
      const a = (i / items.length) * TAU + 0.6;
      const at = this.clampToArena(c.x + dCos(a) * 1.1, c.z + dSin(a) * 1.1, 1);
      const drop = { id: this.nextId++, x: at.x, z: at.z, item, age: 0, magnet: false, owner: this.cur.pid }; // in a party, the opener's
      this.loot.push(drop);
      this.emit('lootDrop', { id: drop.id, x: at.x, z: at.z, rarity: item.rarity });
    });
    const best = items.reduce((m, it) => Math.max(m, it.rarity), 0);
    this.emit('chestOpen', { id: c.id, x: c.x, z: c.z, tier: c.tier, gold, tickets: T.tickets || 0, best, frags });
  }

  stepLoot(dt) {
    const p = this.player;
    this.stepCompanion(dt); // (1.18)
    if (p.dead) return;
    const reach = companionOf(p) ? fetchRange(p) : 0;
    for (const l of this.loot) {
      if (l.owner !== undefined && l.owner !== this.cur.pid) continue;
      if (l.droppedBy === this.cur.pid && this.ticks - l.dropTick < 4 / CONFIG.TICK) continue; // dropped for a friend: not straight back up
      l.age += dt;
      const d = dist(l.x, l.z, p.x, p.z);
      if (!l.magnet && d < reach && l.age > 0.6 && !l.warned) l.magnet = true; // (1.9.8) the companion fetches it; (1.18) further as the bond grows
      if (l.magnet && d > 0.01) {
        const sp = Math.min(d, 26 * dt);
        l.x += ((p.x - l.x) / d) * sp;
        l.z += ((p.z - l.z) / d) * sp;
      }
      if (d < 1.5 && l.age > 0.35) {
        if (p.bag.length >= this.bagSize(p) && p.equipped[l.item.slot]) {
          if (!l.warned) {
            l.warned = true;
            this.emit('bagFull');
          }
          l.magnet = false;
          continue;
        }
        l.taken = true;
        if (l.droppedBy !== undefined && l.droppedBy !== this.cur.pid) l.item.gift = true; // (0.58) dropped by a friend: a gift
        const current = p.equipped[l.item.slot];
        const upgrade = itemScore(l.item) > itemScore(current);
        if (!current) {
          p.equipped[l.item.slot] = l.item; // empty slot: wear it straight away
          this.recalcStats();
          this.emit('pickup', { item: l.item, equipped: true, upgrade: true });
        } else if (this.autoTake(l.item)) {
          // (0.75) fed to an Eternal (its own message)
        } else {
          p.bag.push(l.item);
          this.emit('pickup', { item: l.item, equipped: false, upgrade });
        }
      }
    }
    this.autoScrapLoot(); // (0.74)
    this.loot = this.loot.filter((l) => !l.taken);
  }

  /**
   * (0.74) Loot left lying is scrapped for you: after 25 seconds, or at once past 24 pieces on the ground
   * (oldest first), you get its scrap and Wishdust as if you had scrapped it. Immortals, Eternals, set
   * pieces and anything a friend dropped for you are never touched. (A hundred pieces lying about a
   * boss fight made every update heavy.)
   */
  autoScrapLoot() {
    const mine = this.loot.filter((l) => !l.taken && (l.owner === undefined || l.owner === this.cur.pid) && l.item && l.item.rarity < IMMORTAL && !l.item.eternal && !l.item.set && l.droppedBy === undefined);
    const over = Math.max(0, mine.length - LOOT_KEEP);
    const old = mine.filter((l) => l.age > LOOT_AGE);
    const go = new Set(old);
    for (const l of mine.slice().sort((a, b) => b.age - a.age).slice(0, over)) go.add(l);
    if (!go.size) return;
    const p = this.player;
    let scrap = 0, dust = 0;
    for (const l of go) {
      l.taken = true;
      scrap += scrapValue(l.item); this.scrapOre(l.item);
      dust += dustValue(l.item);
    }
    dust = this.keptRate(dust);
    p.scrap += scrap;
    p.dust += dust;
    p.autoScrapN = (p.autoScrapN || 0) + go.size;
    p.autoScrapS = (p.autoScrapS || 0) + scrap;
    p.autoScrapD = (p.autoScrapD || 0) + dust;
    if (!(p.groundScrapTold > this.time)) {
      // told in one line every few seconds, not a line a piece
      p.groundScrapTold = this.time + 5; // (0.75.5: was autoScrapAt, the same name as the auto-scrap setting, which it overwrote)
      this.emit('autoScrap', { count: p.autoScrapN, scrap: p.autoScrapS, dust: p.autoScrapD });
      p.autoScrapN = p.autoScrapS = p.autoScrapD = 0;
    }
  }

  // =========================================================================
  // Trading (0.25, in a party): drop an item for a friend, or trade through a
  // window where both sides put in items and gold and both must accept.
  // Everything is checked again at the moment of the swap.
  // =========================================================================
  dropItem(index) {
    const p = this.player;
    const item = p.bag[index];
    if (!item || !this.party || this.mode !== 'explore' || p.dead) return;
    if (item.gift) return this.emit('giftBound', { name: item.name }); // (0.58)
    if (item.locked) return this.emit('itemIsLocked', { name: item.name }); // (0.75.2)
    p.bag.splice(index, 1);
    this.tradeItemGone(item.id);
    const a = this.rng() * TAU;
    const at = this.clampToArena(p.x + dCos(a) * 1.4, p.z + dSin(a) * 1.4, 1);
    const drop = { id: this.nextId++, x: at.x, z: at.z, item, age: 0, magnet: false, droppedBy: this.cur.pid, dropTick: this.ticks }; // anyone in the party can take it
    this.loot.push(drop);
    this.emit('itemDropped', { id: drop.id, x: at.x, z: at.z, rarity: item.rarity, name: item.name, by: this.cur.name });
  }

  tradeFor(pid) {
    return (this.trades || []).find((t) => t.a === pid || t.b === pid) || null;
  }

  /** Tell both sides how the trade stands (each sees their own side as "mine"). */
  tradeTell(t, state, reason = '') {
    for (const pid of [t.a, t.b]) {
      const h = this.heroByPid(pid);
      if (!h) continue;
      const other = pid === t.a ? t.b : t.a;
      const oh = this.heroByPid(other);
      const side = (q) => {
        const bag = this.heroByPid(q)?.player.bag || [];
        return { items: t.items[q].map((id) => bag.find((it) => it.id === id)).filter(Boolean), ids: t.items[q].slice(), gold: t.gold[q], ok: t.ok[q] };
      };
      this.as(h, () => this.emit('trade', { state, reason, asker: t.a === pid, with: oh ? oh.name : 'your friend', withPid: other, mine: side(pid), theirs: side(other) }));
    }
  }

  tradeAsk(to) {
    const me = this.cur.pid;
    const other = this.heroByPid(to);
    if (!this.party || !other || to === me || this.mode !== 'explore') return;
    if (this.tradeFor(me) || this.tradeFor(to)) {
      this.emit('tradeBusy', { name: other.name });
      return;
    }
    if (!this.trades) this.trades = [];
    const t = { a: me, b: to, open: false, items: { [me]: [], [to]: [] }, gold: { [me]: 0, [to]: 0 }, ok: { [me]: false, [to]: false } };
    this.trades.push(t);
    this.tradeTell(t, 'asked');
  }

  tradeAnswer(yes) {
    const t = this.tradeFor(this.cur.pid);
    if (!t || t.open || t.b !== this.cur.pid) return;
    if (!yes) return this.tradeCancel('declined');
    t.open = true;
    this.tradeTell(t, 'open');
  }

  /** Put items (by id, from your bag) and gold into your side of the trade. Either side changing anything un-readies both. */
  tradeSet(ids, gold) {
    const me = this.cur.pid;
    const t = this.tradeFor(me);
    if (!t || !t.open) return;
    const p = this.player;
    const list = Array.isArray(ids) ? [...new Set(ids)].filter((id) => p.bag.some((it) => it.id === id && !it.gift && !it.locked)).slice(0, 8) : []; // (0.58) not a gift
    t.items[me] = list;
    t.gold[me] = Math.max(0, Math.min(p.gold, Math.floor(Number(gold) || 0)));
    t.ok[t.a] = t.ok[t.b] = false;
    this.tradeTell(t, 'open');
  }

  tradeOk() {
    const t = this.tradeFor(this.cur.pid);
    if (!t || !t.open) return;
    t.ok[this.cur.pid] = true;
    if (!(t.ok[t.a] && t.ok[t.b])) return this.tradeTell(t, 'open');
    // Both accepted: check everything once more, then swap.
    const ha = this.heroByPid(t.a), hb = this.heroByPid(t.b);
    if (!ha || !hb) return this.tradeCancel('gone');
    const pa = ha.player, pb = hb.player;
    const take = (p, ids) => ids.map((id) => p.bag.find((it) => it.id === id));
    const ia = take(pa, t.items[t.a]), ib = take(pb, t.items[t.b]);
    if (ia.some((x) => !x) || ib.some((x) => !x) || pa.gold < t.gold[t.a] || pb.gold < t.gold[t.b]) return this.tradeCancel('changed');
    if (pa.bag.length - ia.length + ib.length > this.bagSize(pa) || pb.bag.length - ib.length + ia.length > this.bagSize(pb)) return this.tradeCancel('full');
    for (const it of [...ia, ...ib]) it.gift = true; // (0.58) a gift stays with whoever it was given to
    pa.bag = pa.bag.filter((it) => !ia.includes(it)).concat(ib);
    pb.bag = pb.bag.filter((it) => !ib.includes(it)).concat(ia);
    pa.gold += t.gold[t.b] - t.gold[t.a];
    pb.gold += t.gold[t.a] - t.gold[t.b];
    this.trades = this.trades.filter((x) => x !== t);
    for (const [h, got, gave, goldIn] of [[ha, ib, ia, t.gold[t.b] - t.gold[t.a]], [hb, ia, ib, t.gold[t.a] - t.gold[t.b]]]) {
      this.as(h, () => this.emit('trade', { state: 'done', with: (h === ha ? hb : ha).name, got: got.map((it) => it.name), gave: gave.map((it) => it.name), gold: goldIn }));
    }
  }

  tradeCancel(reason) {
    const t = this.tradeFor(this.cur.pid);
    if (!t) return;
    this.trades = this.trades.filter((x) => x !== t);
    this.tradeTell(t, 'closed', reason);
  }

  /** An item left your bag some other way (equipped, scrapped, dropped): take it out of any trade. */
  tradeItemGone(id) {
    const t = this.tradeFor(this.cur.pid);
    if (!t || !t.items[this.cur.pid].includes(id)) return;
    t.items[this.cur.pid] = t.items[this.cur.pid].filter((x) => x !== id);
    t.ok[t.a] = t.ok[t.b] = false;
    this.tradeTell(t, 'open');
  }

  equip(index) {
    const p = this.player;
    const item = p.bag[index];
    if (!item) return;
    if (item.cls && item.cls !== this.cls) {
      this.emit('cantEquip', { item }); // another class's weapon
      return;
    }
    if (item.rv === 5 && (item.tier || 0) > p.level) {
      this.emit('cantEquip', { item, level: item.tier }); // (gear rework) every piece has a level to wear it
      return;
    }
    this.tradeItemGone(item.id);
    const old = p.equipped[item.slot];
    p.equipped[item.slot] = item;
    if (old && old.eternal) {
      // (0.71) an Eternal taken off goes back to its own place, never the gear box
      p.eternals[item.slot] = old;
      p.bag.splice(index, 1);
    } else if (old) p.bag[index] = old;
    else p.bag.splice(index, 1);
    this.recalcStats();
    this.emit('equip', { item });
  }

  /**
   * (1.102) Ko Ko: "let players unequip their equipped gear by double clicking (so they can have empty slot)". The piece
   * worn in this slot goes to the bag (if there is room) and the slot is left empty; an Eternal goes back to its own
   * place; the weapon slot takes the training weapon, as it does when an Eternal weapon is taken off. Not in a trial
   * (TRIAL_LOCKED: the week fixes gear).
   */
  unequip(slot) {
    const p = this.player, it = p.equipped && p.equipped[slot];
    if (!it) return;
    if (it.eternal) return this.stowEternal(slot);
    if (p.bag.length >= this.bagSize()) { this.emit('bagFull', {}); return; }
    p.bag.push(it);
    // (1.105.2) the slot is left empty, the weapon's too: a training weapon put in its place was copied every time
    // (take it off, put it back on: one more in the bag). With no weapon, skills wait (castAbility) and the hands are empty.
    p.equipped[slot] = null;
    this.recalcStats();
    this.emit('unequip', { item: it, bag: true });
  }

  /** (0.71) Wear the Eternal piece for this slot; what was worn there goes to the gear box (if there is room). */
  wearEternal(slot) {
    const p = this.player;
    const it = p.eternals && p.eternals[slot];
    if (!it) return;
    if (it.cls && it.cls !== this.cls) return;
    if (it.rv === 5 && (it.tier || 0) > p.level) return this.emit('cantEquip', { item: it, level: it.tier }); // (gear rework) the 200 set, from level 200
    const old = p.equipped[slot];
    if (old && old.id !== 'starter') {
      if (p.bag.length >= this.bagSize()) {
        this.emit('bagFull', {});
        return;
      }
      p.bag.push(old);
    }
    p.equipped[slot] = it;
    p.eternals[slot] = null;
    this.recalcStats();
    this.emit('equip', { item: it });
  }

  /** (0.71) Take an Eternal off: back to its place; the slot stays empty (a weapon slot takes the training weapon). */
  stowEternal(slot) {
    const p = this.player;
    const it = p.equipped[slot];
    if (!it || !it.eternal) return;
    p.eternals[slot] = it;
    p.equipped[slot] = null; // (1.105.2) empty, the weapon slot too (see unequip)
    this.recalcStats();
    this.emit('unequip', { item: it });
  }

  /** The Eternal piece for this slot, worn or stowed. */
  eternalAt(slot) {
    const p = this.player;
    const worn = p.equipped[slot];
    return worn && worn.eternal ? worn : (p.eternals && p.eternals[slot]) || null;
  }

  /**
   * (0.71) Feed an Eternal: an Immortal from the gear box (index), or Eternity Essence (essence: how much,
   * as much as it can take when not said). What would go past its last level comes back as Essence.
   */
  feedEternal(slot, index, essence, ids) {
    return; // (level 200) Eternals are no longer fed: levelEternal
    const p = this.player;
    const it = this.eternalAt(slot);
    if (!it) return;
    const room = xpToMax(it);
    if (room <= 0) return this.emit('eternalFull', { slot });
    const before = it.level;
    let xp = 0, eaten = 0;
    if (Array.isArray(ids) || index != null) {
      // (0.75) the Immortals the player chose, all at once (or one by its place in the bag, as before 0.75).
      // Only as many as it can still take: once it is full, the rest stay in the bag.
      const want = new Set(Array.isArray(ids) ? ids.slice(0, 200).map(String) : p.bag[index] ? [String(p.bag[index].id)] : []);
      const take = [];
      for (let i = 0; i < p.bag.length && xp < room; i++) {
        const food = p.bag[i];
        if (!food || food.locked || !want.has(String(food.id)) || food.rarity !== IMMORTAL || food.eternal) continue; // Immortals only, (0.75.2) never a locked one
        take.push(i);
        xp += feedValue(food);
      }
      if (!take.length) return;
      for (let j = take.length - 1; j >= 0; j--) {
        this.tradeItemGone(p.bag[take[j]].id);
        p.bag.splice(take[j], 1);
      }
      eaten = take.length;
    } else {
      const want = essence == null ? Infinity : Math.max(0, Number(essence) || 0);
      const units = Math.min(p.eternalEssence, want, room / ETERNAL.essenceXp);
      if (!(units > 0)) return;
      p.eternalEssence = Math.max(0, p.eternalEssence - units);
      xp = units * ETERNAL.essenceXp;
    }
    const over = feedEternalXp(it, xp, this.streamRng('eternal', this.ticks + it.level * 7 + xp));
    if (over > 0) p.eternalEssence += over / ETERNAL.essenceXp; // the rest comes back
    this.recalcStats();
    this.emit('eternalFed', { slot, name: it.name, level: it.level, from: before, back: over / ETERNAL.essenceXp, slots: it.passives.length, eaten });
  }

  /**
   * (1.13.8) Feed the Immortals already in the bag (not locked, not on offer in a trade) to Eternals: to the chosen
   * piece first, else always the lowest-level one that isn't full (so they spread evenly). Stops when all are full.
   */
  feedBag(to) {
    const p = this.player;
    if (this.trial) return;
    const pick = AUTO_FEED.includes(to) ? to : p.eternalAuto || 'low';
    const trading = new Set(this.tradeFor(this.cur.pid)?.items[this.cur.pid] || []);
    const lv = (s) => (this.eternalAt(s) ? this.eternalAt(s).level || 1 : 99);
    let eaten = 0, back = 0;
    const fed = {};
    for (let i = 0; i < p.bag.length; ) {
      const food = p.bag[i];
      if (!food || food.locked || food.rarity !== IMMORTAL || food.eternal || trading.has(food.id)) { i++; continue; }
      const order = [...(pick === 'low' ? [] : [pick]), ...SLOTS.slice().sort((a, b) => lv(a) - lv(b))];
      const slot = order.find((s) => this.eternalAt(s) && xpToMax(this.eternalAt(s)) > 0);
      if (!slot) break;
      const it = this.eternalAt(slot);
      const xp = feedValue(food);
      const over = feedEternalXp(it, xp, this.streamRng('eternal', this.ticks + it.level * 7 + xp + eaten));
      if (over > 0) { p.eternalEssence += over / ETERNAL.essenceXp; back += over / ETERNAL.essenceXp; }
      this.tradeItemGone(food.id);
      p.bag.splice(i, 1);
      eaten++;
      fed[slot] = (fed[slot] || 0) + 1;
    }
    if (!eaten) return this.emit('feedBagNone', {});
    this.recalcStats();
    this.emit('feedBag', { eaten, back, fed });
  }

  /** (0.75.3) A piece coming to the hero: auto-scrapped, auto-fed, or neither (false: it goes to the bag). */
  autoTake(item) {
    return this.autoScrapNew(item); // (level 200) and nothing is fed to an Eternal any more (levelEternal)
  }

  /**
   * (0.75.3) Auto-scrap, when the player has chosen a rarity: a new piece of that rarity or lower is broken
   * down as it comes (scrap and Wishdust, as Shift-click gives), unless it would be an upgrade on them or
   * is a set piece. Never an Immortal or better.
   */
  autoScrapNew(item) {
    const p = this.player;
    const at = p.autoScrapAt;
    if (at == null || this.trial || !item || item.rarity > at || item.rarity >= IMMORTAL || item.set || item.eternal || item.locked) return false;
    if ((p.autoScrapKeep || []).includes(item.rarity)) return false; // (1.3.2) ticked under Never scrap: never
    // (0.81.4) kept only if it beats what you wear AND anything already waiting in the bag for that slot:
    // after a rebirth every slot is bare, and "an upgrade" used to keep every piece that dropped
    if (itemScore(item) > this.bestFor(item.slot)) return false;
    const scrap = scrapValue(item); this.scrapOre(item);
    const dust = this.keptRate(dustValue(item));
    p.scrap += scrap;
    p.dust += dust;
    this.emit('autoScrapNew', { scrap, dust, rarity: item.rarity });
    return true;
  }

  /** (0.81.4) The best score among what is worn in a slot and what waits in the bag for it. */
  bestFor(slot, skip = null) {
    const p = this.player;
    let best = itemScore(p.equipped[slot]);
    for (const it of p.bag) if (it && it !== skip && it.slot === slot) best = Math.max(best, itemScore(it));
    return best;
  }

  /** (0.75.3) Choose the auto-scrap rarity (null: off; 0 Common up to 5 Ancient), and clear the bag of it once. */
  setAutoScrap(to, never, custom = false) {
    const p = this.player;
    p.autoScrapAt = Number.isInteger(to) && to >= 0 && to < IMMORTAL ? to : null;
    if (never !== undefined) p.autoScrapKeep = keepList(never);
    p.autoScrapCustom = !!custom && p.autoScrapAt != null;
    if (p.autoScrapAt == null) return;
    const kept = new Set(p.autoScrapKeep || []); // (1.3.2) Never scrap wins
    const trading = new Set(this.tradeFor(this.cur.pid)?.items[this.cur.pid] || []);
    let scrap = 0, dust = 0, count = 0;
    // (0.81.4) of the pieces that beat what you wear, only the best for each slot is kept
    const keep = new Set();
    for (const it of p.bag) {
      if (!it || itemScore(it) <= itemScore(p.equipped[it.slot])) continue;
      const cur = [...keep].find((k) => k.slot === it.slot);
      if (!cur || itemScore(it) > itemScore(cur)) {
        if (cur) keep.delete(cur);
        keep.add(it);
      }
    }
    p.bag = p.bag.filter((it) => {
      if (!it || it.locked || it.set || it.rarity > p.autoScrapAt || kept.has(it.rarity) || trading.has(it.id) || keep.has(it)) return true;
      scrap += scrapValue(it); this.scrapOre(it);
      dust += dustValue(it);
      count++;
      return false;
    });
    if (count) {
      dust = this.keptRate(dust);
      p.scrap += scrap;
      p.dust += dust;
      this.emit('discard', { count, scrap, dust });
    }
  }

  /**
   * (0.75) Auto-feed, when the player has turned it on: an Immortal that comes to them (picked up, from a
   * cache or the Ring) goes straight to an Eternal that is not full yet, the one they chose or else the
   * lowest. Never a set piece, an Heirloom, or one that would be an upgrade on them. True if it was eaten.
   */
  autoFeed(item) {
    const p = this.player;
    if (!p.eternalAuto || this.trial || !item || item.rarity !== IMMORTAL || item.eternal || item.set || item.heirloom) return false;
    const worn = p.equipped[item.slot];
    if (!(worn && worn.eternal) && itemScore(item) > itemScore(worn)) return false; // (1.13.8) an upgrade is kept, unless an Eternal is worn there (it could never replace that: a young Eternal scored lower, so nothing was ever fed)
    const lv = (s) => (this.eternalAt(s) ? this.eternalAt(s).level || 1 : 99);
    const order = [...(p.eternalAuto === 'low' ? [] : [p.eternalAuto]), ...SLOTS.slice().sort((a, b) => lv(a) - lv(b))];
    const slot = order.find((s) => this.eternalAt(s) && xpToMax(this.eternalAt(s)) > 0);
    if (!slot) return false;
    const it = this.eternalAt(slot);
    const before = it.level;
    const xp = feedValue(item);
    const over = feedEternalXp(it, xp, this.streamRng('eternal', this.ticks + it.level * 7 + xp));
    if (over > 0) p.eternalEssence += over / ETERNAL.essenceXp;
    this.recalcStats();
    this.emit('eternalFed', { slot, name: it.name, level: it.level, from: before, back: over / ETERNAL.essenceXp, slots: it.passives.length, eaten: 1, auto: true, food: item.name });
    return true;
  }

  /** (0.74) Forge an Eternal piece you lack, from Eternity Essence. */
  forgeEternal(slot) {
    const p = this.player;
    if (this.trial || !SLOTS.includes(slot) || this.eternalAt(slot)) return;
    // (level 200) forged from Eternal Fragments (the weekly bosses), not Essence
    if ((p.misc.eternalFragment || 0) < ETERNAL.forgeFrags) return this.emit('eternalShort', { need: ETERNAL.forgeFrags, frags: true });
    p.misc.eternalFragment -= ETERNAL.forgeFrags;
    const it = rollEternal(this.streamRng('eternalForge', this.ticks + SLOTS.indexOf(slot) * 31), Math.max(1, Math.round(p.level)), slot, this.cls);
    p.eternals[slot] = it;
    this.emit('eternalDrop', { slot, name: it.name, forged: true, x: p.x, z: p.z });
  }

  /** (level 200) An Eternal piece one level up, for Eternal Fragments and gold (ETERNAL.levelCost). */
  levelEternal(slot) {
    const p = this.player;
    const it = this.eternalAt(slot);
    if (!it || this.trial) return;
    const lv = it.level || 1;
    if (lv >= ETERNAL.maxLevel) return this.emit('eternalFull', { slot });
    const c = ETERNAL.levelCost(lv);
    if ((p.misc.eternalFragment || 0) < c.frags || p.gold < c.gold) return this.emit('eternalShort', { need: c.frags, gold: c.gold, frags: true });
    p.misc.eternalFragment -= c.frags;
    p.gold -= c.gold;
    it.level = lv + 1;
    it.xp = 0;
    fillSlots(it, this.streamRng('eternalLevel', this.ticks + SLOTS.indexOf(slot) * 17));
    if (it.rv === 5) refreshPiece(it); // (gear rework) its base grows with its level
    this.recalcStats();
    this.emit('eternalUp', { slot, level: it.level, name: it.name, x: p.x, z: p.z });
  }

  /** (0.71) A Granted beaten in Caelum: now and then, an Eternal piece the hero lacks (or Essence once they have all five). */
  eternalDrop(e) {
    return; // (level 200) no more: Eternal pieces are forged from the weekly bosses' fragments (Ko Ko, 13 December 2026)
    const p = this.player;
    const chance = this.map && ETERNAL.chance[this.map.id];
    if (!chance || !e.def.granted || !e.def.boss || this.trial) return;
    if (!p.eternalFirsts.includes(e.type)) {
      // (0.73) the first time each Granted falls to this hero: Eternity Essence, waiting in the Eternal
      // panel for the first piece (and kept through every rebirth)
      p.eternalFirsts.push(e.type);
      p.eternalEssence += ETERNAL.firstKill;
      this.emit('eternalDrop', { essence: ETERNAL.firstKill, first: true, boss: e.def.name, x: e.x, z: e.z });
    }
    const r = this.streamRng('eternalDrop', (p.bossKills[e.type] || 0) * 13 + this.ticks);
    // (0.71.1) +2% for every kill without one (reset when one falls), and in a party the chance is shared
    // out among those there: each rolls their own, at a share of it. (0.74.1) A party shares twice the
    // chance: a pair each roll the whole of it, three two-thirds each, four half each.
    const party = Math.max(1, this.mates().filter((h) => h.player && !h.player.dead).length || 1); // (1.87) your own party's
    const share = party === 1 ? 1 : ETERNAL.partyShare / party;
    const odds = (chance + ETERNAL.pity * (p.eternalPity || 0)) * share;
    if (r() >= odds) {
      p.eternalPity = (p.eternalPity || 0) + 1;
      return;
    }
    p.eternalPity = 0;
    const missing = SLOTS.filter((s) => !this.eternalAt(s));
    if (!missing.length) {
      p.eternalEssence += ETERNAL.essencePerDrop;
      this.emit('eternalDrop', { essence: ETERNAL.essencePerDrop, x: e.x, z: e.z });
      return;
    }
    const slot = missing[Math.floor(r() * missing.length)];
    const it = rollEternal(r, Math.max(1, Math.round(p.level)), slot, this.cls);
    p.eternals[slot] = it;
    this.emit('eternalDrop', { slot, name: it.name, x: e.x, z: e.z });
  }

  /**
   * (0.61.9) Put on every upgrade in the bag: for each slot, the best item that outscores what is worn (the
   * green arrow). It never takes off an Immortal or a set piece for an ordinary item, never equips another
   * class's weapon, and leaves alone anything on offer in a trade. Returns how many it put on.
   */
  equipUpgrades() {
    const p = this.player;
    const trading = new Set(this.tradeFor(this.cur.pid)?.items[this.cur.pid] || []);
    const picks = bestUpgrades(p.equipped, p.bag, this.cls, trading);
    let count = 0;
    for (const slot of SLOTS) {
      if (!(slot in picks)) continue;
      const i = picks[slot];
      const item = p.bag[i];
      const worn = p.equipped[slot];
      p.equipped[slot] = item;
      p.bag[i] = worn || null; // swapped in place, so the other picks' indices still hold
      count++;
      this.emit('equip', { item, auto: true });
    }
    if (count) {
      p.bag = p.bag.filter(Boolean);
      this.recalcStats();
    } else this.emit('noUpgrades');
    return count;
  }

  /** Break one bag item down into scrap. */
  /** (0.75.2) Lock (or unlock) a piece in the bag or worn: a locked piece is never scrapped, fed, traded or dropped. */
  lockItem(index, slot) {
    const p = this.player;
    const item = slot != null ? SLOTS.includes(slot) && p.equipped[slot] : p.bag[index];
    if (!item || item.eternal) return; // an Eternal can never be lost anyway
    if (item.locked) delete item.locked;
    else item.locked = true;
    if (item.locked) this.tradeItemGone(item.id);
    this.emit('itemLocked', { name: item.name, locked: !!item.locked });
  }

  discard(index) {
    const p = this.player;
    const item = p.bag[index];
    if (!item) return;
    if (item.locked) return this.emit('itemIsLocked', { name: item.name }); // (0.75.2)
    this.tradeItemGone(item.id);
    p.bag.splice(index, 1);
    const scrap = scrapValue(item); this.scrapOre(item);
    p.scrap += scrap;
    const dust = this.keptRate(dustValue(item));
    p.dust += dust;
    this.emit('discard', { count: 1, scrap, dust });
  }

  /** Scrap every bag item that scores lower than what is equipped in its slot. */
  /** Scrap every bag item that is not an upgrade, except rarities in `keep` (indices into RARITIES). */
  scrapNonUpgrades(keep = []) {
    const p = this.player;
    const kept = new Set(Array.isArray(keep) ? keep.map(Number) : []);
    let scrap = 0;
    let dust = 0;
    let count = 0;
    const trading = new Set(this.tradeFor(this.cur.pid)?.items[this.cur.pid] || []);
    p.bag = p.bag.filter((it) => {
      if (it.locked || kept.has(it.rarity) || trading.has(it.id)) return true; // never scrap what is on offer in a trade, or (0.75.2) locked
      if (itemScore(it) > itemScore(p.equipped[it.slot])) return true;
      scrap += scrapValue(it); this.scrapOre(it);
      dust += dustValue(it);
      count++;
      return false;
    });
    if (count) {
      dust = this.keptRate(dust);
      p.scrap += scrap;
      p.dust += dust;
      this.emit('discard', { count, scrap, dust });
    }
  }

  // --- Town: blacksmith, caches, trainer -----------------------------------
  /**
   * Blacksmith: raise an equipped item by +1 for scrap and gold. To +10 it always lands. (1.90) Past +10 it is tempering
   * (items.js TEMPER): the pass has a chance; a failed one usually leaves the piece as it was (and the next try at that
   * level is likelier), and now and then breaks it, leaving an Imprint at the last checkpoint. `ward`: let an Anvil Ward
   * stop a break (used up only when it does). An Eternal never breaks: it falls back to its checkpoint.
   */
  upgradeItem(slot, ward = true) {
    const p = this.player;
    const item = p.equipped[slot];
    if (!this.anvilOpen()) return; // (1.28) from level 100, The Anvil taken
    if (!item || (item.plus || 0) >= plusCap(item)) return; // (2.4) its cap, by its level
    const cost = upgradeCost(item);
    if (p.scrap < cost.scrap || p.gold < cost.gold) {
      this.emit('cantAfford');
      return;
    }
    p.scrap -= cost.scrap;
    p.gold -= cost.gold;
    const target = (item.plus || 0) + 1;
    if (target > TEMPER.safe) {
      const r = this.streamRng('temper', (p.temperN = (p.temperN || 0) + 1));
      const chance = temperChance(target, item.tf);
      if (r() < chance) {
        item.plus = target;
        delete item.tf;
        this.recalcStats();
        this.emit('upgrade', { item, temper: true, chance });
        this.questEvent('upgrade', item);
        return;
      }
      item.tf = (item.tf || 0) + 1;
      const next = temperChance(target, item.tf);
      if (r() >= temperBreak(target)) return void this.emit('temperFail', { item, target, next });
      if (ward && (p.misc.ward || 0) > 0) {
        p.misc.ward--;
        return void this.emit('temperFail', { item, target, next, warded: true, wards: p.misc.ward });
      }
      const to = checkpointOf(item.plus || 0);
      delete item.tf;
      if (item.eternal) {
        item.plus = to;
        this.recalcStats();
        return void this.emit('temperFell', { item, target, to });
      }
      const imp = makeImprint(item, to);
      p.imprints.push(imp);
      p.equipped[slot] = null;
      this.recalcStats();
      return void this.emit('temperBreak', { slot, name: imp.from, target, to, stars: imp.stars, rarity: imp.rarity });
    }
    item.plus = target;
    // (1.32) the anvil's luck: now and then the blow lands twice, for the price of one (never past +10, where every pass still lands)
    this.luck = (Math.imul((this.luck ?? (this.seed >>> 0) ^ 0x9e3779b9) >>> 0, 1664525) + 1013904223) >>> 0;
    const lucky = this.luck / 4294967296 < WISHSTRUCK.anvil && item.plus < TEMPER.safe;
    if (lucky) item.plus++;
    this.recalcStats();
    this.emit('upgrade', { item, lucky });
    this.questEvent('upgrade', item); // (1.28) The Anvil
  }

  /** (1.90) Press an Imprint onto the piece worn in `slot`: it takes the Imprint's lines, reforge, Potential, + level and stars. */
  imprintPress(index, slot) {
    const p = this.player, i = Math.floor(Number(index)), imp = p.imprints[i];
    if (!imp || !this.anvilOpen() || this.trial) return;
    const item = p.equipped[SLOTS.includes(slot) ? slot : imp.slot];
    const why = imprintWhyNot(imp, item);
    if (why) return void this.emit('imprintNo', { why });
    pressImprint(imp, item);
    p.imprints.splice(i, 1);
    this.recalcStats();
    this.emit('imprintPressed', { item, from: imp.from });
  }
  /** (1.90) Scrap an Imprint unused, for Recasting Sand. */
  imprintScrap(index) {
    const p = this.player, i = Math.floor(Number(index)), imp = p.imprints[i];
    if (!imp || this.trial) return;
    p.imprints.splice(i, 1);
    this.giveMisc('sand', imprintSand(imp));
  }
  /** (1.90) Recasting Sand from a kill (items.js SAND), on its own rolls so nothing else's luck moves. */
  sandFromKill(e) {
    const p = this.player, m = this.map && MAPS[this.map.id];
    const r = this.streamRng('sand', (this.sandN = (this.sandN || 0) + 1));
    const each = sandFor(e.level, Math.min(MAX_TIER, this.worldTier()));
    let n = 0;
    if (e.def.boss) n = SAND.boss * each;
    else if (e.rare) n = SAND.storied * each;
    else if (e.elite) n = r() < SAND.elite ? each : 0;
    else if (m && m.danger && r() < SAND.danger) n = each;
    if (n > 0) this.giveMisc('sand', n);
    // an Anvil Ward, now and then, from a Nightmare boss
    if (e.def.boss && e.nightmare && r() < WARD.nightmare) this.giveMisc('ward', 1);
  }

  /** Open a loot cache. The item goes to the bag. */
  /** Open a cache; `n` (0.65, Shift+click: 10) opens that many, stopping when the bag is full or the keys run out. */
  openCache(tier, n = 1) {
    const p = this.player;
    const def = CACHES[tier];
    if (!def) return;
    n = Math.max(1, Math.min(10, Math.floor(Number(n) || 1)));
    const items = [];
    for (let i = 0; i < n; i++) {
      if (p.bag.length >= this.bagSize(p)) {
        if (!items.length) this.emit('bagFull');
        break;
      }
      const { gold, keys } = this.cacheCost(tier);
      if (!(tier === 'iron' && (p.cacheTokens || 0) > 0) && (p.gold < gold || p.keys < keys)) {
        if (!items.length) this.emit('cantAfford');
        break;
      }
      const token = tier === 'iron' && (p.cacheTokens || 0) > 0; // (1.28) one Bram cracks on the house
      if (token) p.cacheTokens--;
      else {
        p.gold -= gold;
        p.keys -= keys;
      }
      // (1.28) pity: the `pity`th opening without a piece of the tier's floor is sure to bring one
      const pity = (p.cachePity = p.cachePity || {});
      const sure = def.pity && (pity[tier] || 0) >= def.pity - 1;
      const slot = this.rng() < CACHE_EARLY.weakSlot ? this.weakestSlot() : null; // (1.28) more often where you need it
      const odds = sure ? def.odds.map((o, i) => (i < def.floor ? 0 : o)) : def.odds;
      const item = rollItem(this.rng, Math.max(1, this.player.level), { weights: odds, cls: this.cls, slot, minRarity: sure ? def.floor : 0 });
      pity[tier] = item.rarity >= (def.floor || 99) ? 0 : (pity[tier] || 0) + 1;
      if (!this.autoTake(item)) p.bag.push(item);
      items.push(item);
    }
    if (items.length === 1) this.emit('cacheOpened', { item: items[0], tier });
    else if (items.length) this.emit('cacheOpened', { item: items.reduce((b, it) => (it.rarity > b.rarity ? it : b)), items, tier });
  }

  /** (1.28) Skill shards: every CONFIG.SKILL_SHARDS of them make a skill point. */
  giveSkill(shards) {
    const p = this.player, S = CONFIG.SKILL_SHARDS;
    const before = p.skillPoints;
    p.skillShards = (p.skillShards || 0) + Math.max(0, Math.floor(shards));
    while (p.skillShards >= S) { p.skillShards -= S; p.skillPoints++; }
    if (p.skillPoints > before) this.emit('skillPoint', { n: p.skillPoints - before, have: p.skillPoints });
  }

  /** Skill points still worth having: ranks left to buy minus points already held. */
  ranksLeft() {
    const p = this.player;
    let left = 0;
    for (const k of CLASS_SKILL_SLOTS) if (p.ranks[k] != null) left += Math.max(0, CONFIG.MAX_RANK - p.ranks[k]); // (1.8) Beyond ranks are not bought with skill points; (skills rework) nor the subclass's
    return left - p.skillPoints;
  }

  /** What a cache costs right now. Caches hold gear of your level, so the gold price rises with it (1.28: less below 40). */
  cacheCost(tier) {
    const cost = CACHES[tier].cost, lv = this.player.level;
    const early = lv < CACHE_EARLY.below ? CACHE_EARLY.discount : 1;
    return { gold: Math.round(((cost.gold || 0) * (1 + 0.1 * (lv - 1)) * early) / 10) * 10, keys: cost.keys || 0 };
  }

  /** (1.28) The slot where what you wear is weakest (nothing worn there is weakest of all). */
  weakestSlot() {
    const p = this.player;
    let best = null, low = Infinity;
    for (const slot of SLOTS) {
      const sc = itemScore(p.equipped[slot]);
      if (sc < low) { low = sc; best = slot; }
    }
    return best;
  }

  tomeCost() {
    return CONFIG.TOME_BASE_COST + CONFIG.TOME_COST_GROWTH * this.player.tomes;
  }

  /** Trainer: buy one extra skill point. */
  buyTome() {
    const p = this.player;
    const cost = this.tomeCost();
    if (this.ranksLeft() <= 0) return;
    if (p.gold < cost) {
      this.emit('cantAfford');
      return;
    }
    p.gold -= cost;
    p.tomes++;
    p.skillPoints++;
    this.emit('tome');
  }

  /** Spend a skill point to rank up an ability. */
  rankUp(slot, n = 1) {
    const p = this.player;
    // (skills rework) on the tree: the latest open job's skill on that key takes the points
    const tree = this.tree();
    if (tree) {
      const want = Math.max(1, Math.min(1000, Math.floor(Number(n) || 1)));
      const order = { j5: 5, j4: 4, j3: 3, j2: 2, j1: 1 };
      const list = tree.filter((t) => t.kind === 'active' && t.slot === slot).sort((a, b) => order[b.tab] - order[a.tab]);
      let k = 0;
      for (let i = 0; i < want; i++) { const t = list.find((x) => !this.treeBlock(x)); if (!t || !this.treeLearn(t.id, true)) break; k++; }
      if (k > 0) { this.recalcStats(); this.emit('rankUp', { slot, rank: p.ranks[slot], n: k, tree: true }); }
      return;
    }
    if (!p.possess && this.kit[slot] && 'qwer'.includes(slot) && p.ranks[slot] >= CONFIG.MAX_RANK) {
      // (1.8) Beyond ranks: past 20, with Beyond points, up to 20 + BEYOND.ranks
      const cap = CONFIG.MAX_RANK + CONFIG.BEYOND.ranks;
      if ((p.beyondPts || 0) <= 0 || p.ranks[slot] >= cap) return;
      const k = Math.min(Math.max(1, Math.min(1000, Math.floor(Number(n) || 1))), p.beyondPts, cap - p.ranks[slot]);
      p.ranks[slot] += k;
      p.beyondPts -= k;
      this.emit('rankUp', { slot, rank: p.ranks[slot], n: k, beyond: true });
      return;
    }
    // (skills rework) a signature or X or C: levelled with subclass points
    if (SUB_SKILL_SLOTS.includes(slot)) {
      if (p.possess || !this.kit[slot] || this.kit[slot].passive || !this.abilityUnlocked(slot) || (p.ranks[slot] || 1) >= CONFIG.MAX_RANK) return;
      const k = Math.min(Math.max(1, Math.min(1000, Math.floor(Number(n) || 1))), this.talentPoints(), CONFIG.MAX_RANK - (p.ranks[slot] || 1));
      if (k <= 0) return;
      p.ranks[slot] = (p.ranks[slot] || 1) + k;
      p.subSpent = (p.subSpent || 0) + k;
      this.recalcStats();
      this.emit('rankUp', { slot, rank: p.ranks[slot], n: k, sub: true });
      return;
    }
    if (p.possess || !this.kit[slot] || p.skillPoints <= 0 || p.ranks[slot] >= CONFIG.MAX_RANK || !this.abilityUnlocked(slot)) return; // (0.92: not while in the Seraph)
    // (0.91.1) as many as asked (a held key or button asks for more each moment), as far as the points and
    // the cap allow
    const want = Math.max(1, Math.min(1000, Math.floor(Number(n) || 1)));
    const k = Math.min(want, p.skillPoints, CONFIG.MAX_RANK - p.ranks[slot]);
    p.ranks[slot] += k;
    p.skillPoints -= k;
    this.emit('rankUp', { slot, rank: p.ranks[slot], n: k });
  }

  // --- Augments --------------------------------------------------------------
  /** Put three augments on offer. The next wave waits until one is taken. */
  /** Every augment this hero could be offered now (not yet taken, its class and subclass, unlocked). */
  augmentPool(exclude = []) {
    return AUGMENT_IDS.filter((id) => {
      const a = AUGMENTS[id];
      if (this.augments.includes(id) || exclude.includes(id)) return false;
      if (a.cls && a.cls !== this.cls) return false; // another class's augment
      if (a.spec && a.spec !== this.player.spec) return false; // another subclass's augment
      if (a.notSpec && a.notSpec.includes(this.player.spec)) return false;
      // An augment for an ability the subclass has swapped for a different one (Frozen Orb for a Pyromancer).
      if (!a.spec && 'qwer'.includes(a.slot) && a.slot.length === 1) {
        const base = CLASSES[a.cls || this.cls].abilities[a.slot];
        if (this.kit[a.slot] !== base && this.kit[a.slot].type !== base.type) return false;
      }
      return a.slot === 'parry' || a.slot === 'hero' || id === 'r_early' || this.abilityUnlocked(a.slot);
    });
  }

  makeOffer(boss, exclude = []) {
    const rng = this.streamRng('offer', this.offerCount++); // the same offers for everyone on the same seed
    const pool = this.augmentPool(exclude);
    const t1 = pool.filter((id) => AUGMENTS[id].tier === 1);
    const t2 = pool.filter((id) => AUGMENTS[id].tier === 2);
    const choices = [];
    for (let i = 0; i < 3; i++) {
      const strong = boss || rng() < 0.12;
      const src = strong && t2.length ? t2 : t1.length ? t1 : t2;
      if (!src.length) break;
      choices.push(src.splice(Math.floor(rng() * src.length), 1)[0]);
    }
    if (!choices.length) return;
    this.offer = { choices, boss: !!boss };
    this.emit('augmentOffer', { boss: !!boss });
  }

  takeAugment(id) {
    if (!this.offer || !this.offer.choices.includes(id)) return;
    this.offer = null;
    this.augments.push(id);
    this.recalcStats();
    this.emit('augmentTaken', { id });
    if (this.picks && this.picks.length) this.makeOffer(this.picks.shift()); // (0.65) the next one owed
  }

  /**
   * (0.65) Starting the Ring further in costs nothing: before the first wave, every hero is offered the
   * picks waves 1 to the one before would have given (one after every odd wave, a stronger one after
   * every boss), one after another.
   */
  ringCatchUp() {
    this.ring.caught = true;
    const before = this.wave.cleared || 0;
    if (before < 1 || this.twist) return;
    const owed = [];
    for (let n = 1; n <= before; n++) {
      const boss = n % CONFIG.BOSS_EVERY === 0;
      if (n % 2 === 1 || boss) owed.push(boss);
    }
    for (const h of this.heroes) {
      this.as(h, () => {
        // (0.66) owed at least as many as there are left to take: take them all, no picking
        const pool = this.augmentPool();
        if (owed.length >= pool.length) {
          for (const id of pool) this.augments.push(id);
          this.recalcStats();
          this.emit('augmentsAll', { n: pool.length });
          return;
        }
        this.picks = owed.slice();
        if (!this.offer && this.picks.length) this.makeOffer(this.picks.shift());
      });
    }
    this.emit('ringCatchUp', { picks: owed.length, from: before + 1 });
  }

  rerollOffer() {
    if (!this.offer || this.rerolls <= 0) return;
    this.rerolls--;
    const old = this.offer;
    this.offer = null;
    this.makeOffer(old.boss, old.choices);
    if (!this.offer) this.offer = old; // nothing else left to offer
  }

  // =========================================================================
  // Enemies
  // =========================================================================
  enemyById(id) {
    for (const e of this.enemies) if (e.id === id && !e.dead) return e;
    return null;
  }

  /**
   * The level of arena enemies. It follows the hero, so the arena is worth
   * fighting in whether you are level 3 or level 80, and creeps up with the wave.
   */
  arenaLevel() {
    return Math.max(1, Math.round(this.player.level * 0.9 - 1 + this.wave.n * 0.35));
  }

  /** (1.27) The most health a road boss may have here: what the stage's expected gear deals in ROAD_BOSS_CAP.secs. */
  roadBossCap(level) {
    const C = CONFIG.ROAD_BOSS_CAP, t = this.worldTier();
    if (t >= 2) return C.tiers[Math.min(t, C.tiers.length - 1)] * C.secs;
    const L = C.tier1;
    let i = L.findIndex(([lv]) => lv >= level);
    if (i <= 0) return (i === 0 ? L[0][1] : L[L.length - 1][1]) * C.secs;
    const [l0, d0] = L[i - 1], [l1, d1] = L[i];
    return d0 * dExp(((level - l0) / (l1 - l0)) * dLog2(d1 / d0) * Math.LN2) * C.secs; // (log-linear between the levels, with the sim's own maths)
  }

  /** (1.25) A road boss on World Tier I, in its own map: how much its health is multiplied by so it has CONFIG.ROAD_BOSS
   *  times the health of the map's ordinary enemies at its level (their mix as the map has them, with the road's own
   *  MOB_14 boost). 0 anywhere else (a higher tier, a rift, the Deep, another map). */
  roadBossHp(type, level) {
    const R = CONFIG.ROAD_BOSS[type];
    const M0 = R && this.map && MAPS[this.map.id];
    const M = M0 && M0.lairOf ? { boss: M0.boss, roster: MAPS[M0.lairOf].roster } : M0; // (1.38) in its own room it is measured against the map it came from
    if (!M || M.boss !== type || !M.roster || this.map.id === 'rift' || this.worldTier() >= NIGHTMARE_TIER || this.depthNow()) return 0; // (1.27: every tier below the Nightmare)
    let n = 0, hp = 0;
    for (const [t, c] of Object.entries(M.roster)) if (ENEMIES[t] && !ENEMIES[t].boss) { n += c; hp += c * ENEMIES[t].hp; }
    if (!n) return 0;
    let k = 1;
    for (const [lv, m] of CONFIG.MOB_14.hp) if (level >= lv) k = m;
    return (R * (hp / n) * k * mobGrowth(level).hp) / ENEMIES[type].hp;
  }

  /** @param at  exploration only: the camp { x, z, level } this enemy belongs to */
  spawnEnemy(type, at = null) {
    const def = ENEMIES[type];
    const p = this.player;
    const level = at ? at.level : this.arenaLevel();
    const scale = enemyScale(level);
    const ng = this.mode === 'explore' && !this.trial ? this.ngLevel() : 0;
    if (ng > 0) {
      // New Game+ (0.45): the wish began again, stronger. A third more health and a fifth more damage each time.
      scale.hp *= 1 + 0.33 * ng;
      scale.dmg *= 1 + 0.2 * ng;
    }
    if (def.boss && this.mode === 'explore' && !this.trial && level <= 100 && !(this.map && MAPS[this.map.id] && (MAPS[this.map.id].lacuna || MAPS[this.map.id].caelum))) {
      // (1.14) the new kits hit harder and dodge more (forms, untouchable moments): the road's bosses stand up to them,
      // with more health below the Nightmare tier (the Nightmare sets its own from the hero's damage) and a little more
      // bite everywhere (so the Nightmare is still five times tier V)
      const road = this.roadBossHp(type, level);
      if (road) { scale.hp *= road; scale.road = true; }
      else if (this.worldTier() < NIGHTMARE_TIER) scale.hp *= CONFIG.BOSS_14.hp;
      scale.dmg *= CONFIG.BOSS_14.dmg;
    }
    if (!def.boss && this.mode === 'explore' && !this.trial && level <= 100 && !(this.map && MAPS[this.map.id] && (MAPS[this.map.id].lacuna || MAPS[this.map.id].caelum))) {
      // (1.14.2) the road's ordinary enemies take a few blows now, not one (the damage talents and the new kits had them
      // falling to a single hit from the Fen on): more health, a little less early on (test/ttk.mjs)
      let k = 1;
      for (const [lv, m] of CONFIG.MOB_14.hp) if (level >= lv) k = m;
      scale.hp *= k;
      { const P = CONFIG.MOB_PRESPEC; if (level >= P.from && level <= P.to) { scale.hp *= P.hp; scale.dmg *= P.dmg; } } // (1.91) before the Second Job
      { const E = CONFIG.MOB_EARLY; if (level < E.none) scale.hp *= 1 + (E.hp - 1) * Math.min(1, (E.none - level) / (E.none - E.full)); } // (14 Dec) the first enemies, harder
      if (!(this.map && MAPS[this.map.id] && MAPS[this.map.id].deep)) {
        // (1.27) steeper with the levels (not in the Deep, built on its own Ember)
        const gr = mobGrowth(level);
        scale.hp *= gr.hp;
        scale.dmg *= gr.dmg;
      }
    }
    if (!at) {
      // Arena: later waves hit harder and last longer whatever the level, and pay less EXP.
      scale.hp *= 1 + CONFIG.ARENA_WAVE_HP * (this.wave.n - 1);
      if (this.twist === 'swarm') scale.hp *= 0.75; // (0.60) Swarm
      scale.dmg *= 1 + CONFIG.ARENA_WAVE_DMG * (this.wave.n - 1);
      scale.exp *= CONFIG.ARENA_EXP;
    }
    // Pick a point near the arena edge that is not right on top of the player.
    let x = 0;
    let z = 0;
    for (let i = 0; i < 12; i++) {
      const a = this.rng() * TAU;
      const r = this.radius - 2.5 - this.rng() * 3;
      x = dCos(a) * r;
      z = dSin(a) * r;
      if (dist(x, z, p.x, p.z) > 10) break;
    }
    if (at) {
      const a = this.rng() * TAU;
      const r = 1.5 + this.rng() * 4.5;
      x = at.x + dCos(a) * r;
      z = at.z + dSin(a) * r;
    }
    const e = {
      id: this.nextId++,
      type,
      def,
      x,
      z,
      px: x,
      pz: z,
      facing: dAtan2(p.z - z, p.x - x),
      aim: 0,
      radius: def.radius,
      hp: Math.round(def.hp * scale.hp),
      maxHp: Math.round(def.hp * scale.hp),
      roadBoss: !!scale.road, // (1.27) a road boss: its health capped (spawnCamp), its pile bigger (dropLoot)
      dmgMult: scale.dmg,
      expValue: def.exp * scale.exp * (at && def.boss ? CONFIG.BOSS_EXP : 1),
      chaseT: 0, // how long it has been chasing without getting an attack off
      goldValue: Math.round(def.exp * 0.5 * scale.gold * (at && def.boss ? CONFIG.BOSS_GOLD : 1)),
      level,
      home: at ? { x: at.x, z: at.z } : null, // camp enemies stay near home
      aggro: !at,
      returning: false,
      patience: 1, // drains while dragged far from home (see stepLeash)
      vulnT: 0, // Sunder: takes `vuln` more damage while > 0
      vuln: 0,
      bleedT: 0,
      bleedDps: 0,
      bleedAcc: 0,
      frostStacks: 0, // Hoarfrost (Frostbinder)
      frostT: 0,
      frostLock: 0,
      slowT: 0, // Hamstring: moves `slow` slower while > 0
      slow: 0,
      state: 'spawn',
      t: 0.9,
      dur: 0,
      atk: null,
      tele: null,
      atkCd: 0.4 + this.rng() * 0.8,
      posture: 0,
      stunT: 0,
      cue: 0,
      hitFlash: 0,
      kx: 0,
      kz: 0,
      strafe: this.rng() < 0.5 ? 1 : -1,
      strafeT: 1 + this.rng() * 2,
      farT: 0,
      lastAtk: null,
      moving: false,
      dead: false,
    };
    if (type === 'boss3' && ng > 0) {
      // New Game+ (0.45): you took her place. The Unmade is the hero you were.
      const past = (this.heroes[0].player.rebirth.past || []).slice(-1)[0];
      const cls = past && OLD_SELVES[past.cls] ? past.cls : null;
      if (cls) {
        e.oldCls = cls;
        e.kitDef = OLD_SELVES[cls];
      }
    }
    this.enemies.push(e);
    this.emit('spawn', { id: e.id, enemyType: type, x, z });
    // (1.11.5) a story boss in its own room waits, watching, until a hero comes close or strikes it: its scene plays first
    if (STORY_WAITS.has(type) && this.mode === 'explore' && this.map && MAPS[this.map.id] && MAPS[this.map.id].boss === type) e.waits = true;
    return e;
  }

  /** Limits how many enemies attack at once so each hit is a distinct beat you can parry. */
  canStartAttack(e) {
    if (e.def.boss) return true;
    if (this.time - this.lastWindupAt < CONFIG.ATTACK_STAGGER) return false;
    let busy = 0;
    let bossAlive = false;
    for (const o of this.enemies) {
      if (o.dead) continue;
      if (o.def.boss) bossAlive = true;
      else if (o.state === 'windup' || o.state === 'charge') busy++;
    }
    return busy < (bossAlive ? 1 : CONFIG.MAX_ATTACKERS);
  }

  chooseAttack(e, d) {
    const def = e.def;
    if (def.kit) return this.pickFromKit(e, d);
    if (!def.boss) {
      const atk = def.attacks[0];
      return d <= atk.trigger ? atk : null;
    }
    const A = def.attackByName;
    // The final boss's own attacks, by phase (see bossPhase).
    if (def.final) {
      const phase = e.phase || 1;
      if (phase >= 3 && A.collapse && !(e.collapseCd > 0) && d < 13 && this.rng() < 0.4) {
        e.collapseCd = 10;
        return A.collapse;
      }
      if (phase >= 2 && A.starfall && !(e.rainCd > 0) && this.rng() < 0.45) {
        e.rainCd = 7;
        return A.starfall;
      }
    }
    if (d <= A.combo1.trigger) {
      const comboChance = e.lastAtk === 'slam' ? 0.92 : 0.62;
      return this.rng() < comboChance ? A.combo1 : A.slam;
    }
    if (e.farT > 1.1) {
      // From range: a charge or a leap onto you as often as the fan of shots, so it cannot be kited.
      e.farT = 0;
      const r = this.rng();
      if (A.lunge && d > 7 && d < 16 && r < 0.35) return A.lunge;
      if (A.leap && d > 8 && r < 0.7) return A.leap;
      return A.fan;
    }
    return null;
  }

  /**
   * Kits (0.44): an enemy with more than one move picks among those it can use from where it stands.
   * Each move may say how far it reaches (trigger) and how close is too close (min), how long before
   * it comes again (cd), from which phase or below what health it is used (phase, hpBelow), and how
   * likely it is next to the others (weight). A move only ever used as another's follow-up (chain)
   * is never picked on its own.
   */
  pickFromKit(e, d) {
    const def = e.kitDef || e.def; // (0.45) the Unmade in New Game+ fights with your old class's moves
    const frac = e.hp / Math.max(1, e.maxHp);
    const phase = e.phase || 1;
    const cds = e.atkCds || (e.atkCds = {});
    let total = 0;
    const opts = [];
    for (const a of def.attacks) {
      if (def.chainOnly.has(a.name) || a.trigger < 0) continue;
      if (a.trigger != null && d > a.trigger) continue;
      if (a.min && d < a.min) continue;
      if (a.phase && phase < a.phase) continue;
      if (a.hpBelow && frac > a.hpBelow) continue;
      if (cds[a.name] > 0) continue;
      if (a.summon && this.enemies.filter((o) => o.summoner === e.id && !o.dead).length >= (a.summon.max || 4)) continue;
      const w = a.weight ?? 1;
      if (w <= 0) continue;
      opts.push(a);
      total += w;
    }
    if (!opts.length) return null;
    let r = this.rng() * total;
    for (const a of opts) {
      r -= a.weight ?? 1;
      if (r <= 0) return a;
    }
    return opts[opts.length - 1];
  }

  /** A boss says something (0.44): who it was, coming through. Not too often. */
  bossLine(e, key, force = false) {
    const lines = e.def.boss && BOSS_LINES[e.oldCls ? 'oldself' : e.type];
    const text = lines && lines[key];
    if (!text || (!force && e.voiceT > 0)) return;
    e.voiceT = 9;
    // (1.37) the event used to carry `type: e.type`, which overwrote its own name ('bossLine' became 'boss', 'herald'...),
    // so nothing a boss said was ever shown: every line written since 0.44 went unheard. Its kind is `boss` now.
    this.emit('bossLine', { id: e.id, boss: e.type, name: e.def.name, key, text, told: BOSS_NARRATED.has(e.type) && !e.oldCls });
  }

  startWindup(e, atk, isChain) {
    if (atk && atk.parryable === false && atk.shape !== 'call' && !redKept(e, atk)) atk = softAtk(atk); // (2.6.7) red is for bosses
    const p = this.kinDecoy && KIN_SHAPES.has(atk.shape) && !atk.lattice ? this.kinDecoy : this.player; // (1.83) at a Guarding Wishkin
    if (atk.cd) (e.atkCds || (e.atkCds = {}))[atk.name] = atk.cd;
    if (e.def.boss) {
      this.bossLine(e, atk.name);
      if (!e.saidLow && e.hp < e.maxHp * 0.25) {
        e.saidLow = true;
        this.bossLine(e, 'low', true);
      }
      else if (!e.saidHalf && e.hp < e.maxHp * 0.6) {
        e.saidHalf = true; // (1.37) and half way through
        this.bossLine(e, 'half', true);
      }
    }
    if (atk.blink) {
      // Storm Wraiths step through the air: it reappears beside you before it strikes.
      const ang = this.rng() * TAU;
      const c = this.clampToArena(p.x + dCos(ang) * atk.blink, p.z + dSin(ang) * atk.blink, e.radius);
      this.emit('blink', { id: e.id, x: e.x, z: e.z, tx: c.x, tz: c.z });
      e.x = e.px = c.x;
      e.z = e.pz = c.z;
    }
    e.state = 'windup';
    e.atk = atk;
    e.t = 0;
    e.lastWind = atk.windup; // (1.9.28) how long this blow is wound up (Nightmare's share of max health goes by it)
    const wind = atk.windup * (e.enraged ? 0.82 : 1) * (e.swift ? 0.75 : 1);
    e.dur = e.pace < 1 ? Math.max(Math.min(wind, 0.3), wind * e.pace) : wind; // (0.65) faster on later tiers, never under 0.3 s
    e.feintAt = 0;
    const cun = Math.min(1, (e.def.cunning || 0) + (e.nightmare ? CONFIG.NIGHTMARE.cunning : 0)); // (1.9) and more so on Nightmare
    if (cun > 0 && !isChain && atk.shape !== 'call') {
      // (1.8.6) a villain who fights dirty: sometimes the blow comes early, sometimes it is held to wait you out,
      // and sometimes it is a feint: halfway through it breaks off into something else, fast (see 'windup')
      const r = this.rng();
      if (r < 0.34 * cun) e.dur = Math.max(0.35, e.dur * (0.5 + 0.15 * this.rng()));
      else if (r < 0.48 * cun) e.dur *= 1.3;
      if (!atk.leap && this.rng() < 0.3 * cun) e.feintAt = e.dur * (0.4 + 0.25 * this.rng());
    }
    e.chaseT = 0;
    e.aim = dAtan2(p.z - e.z, p.x - e.x);
    e.facing = e.aim;
    e.moving = false;
    if (!isChain) this.lastWindupAt = this.time;
    if (atk.shape === 'call') {
      // a call to its own (no blow): nothing on the ground to dodge
      e.tele = null;
      this.emit('windup', { id: e.id, enemyType: e.type, attack: atk.name, parryable: false, call: true });
      return;
    }
    const tele = { id: this.nextId++, owner: e.id, foe: true, kind: atk.shape, x: e.x, z: e.z, dir: e.aim, t: 0, dur: e.dur, parryable: atk.parryable, cue: false, ...(atk.dominion ? { dominion: e.animusNeed || 0 } : {}) };
    if (atk.shape === 'arc') {
      tele.range = atk.range;
      tele.angle = atk.angle;
    } else if (atk.shape === 'circle') {
      tele.radius = atk.radius;
      tele.offset = atk.offset;
      if (atk.at === 'target') {
        // (0.54) it opens under you, where you stand as it begins
        tele.x = e.atX = p.x;
        tele.z = e.atZ = p.z;
        tele.offset = 0;
      }
      if (atk.leap) {
        tele.leap = true; // drawn where it will land, on you
        e.leapX = p.x;
        e.leapZ = p.z;
      }
    } else if (atk.shape === 'rain') {
      tele.kind = 'circle';
      tele.radius = 1.4;
      tele.offset = 0;
    } else if (atk.shape === 'cage') {
      // (1.10.3) where you stand as it begins: walls will rise round it, then the floor inside goes
      tele.kind = 'circle';
      tele.radius = atk.radius;
      tele.offset = 0;
      tele.x = e.atX = p.x;
      tele.z = e.atZ = p.z;
    } else if (atk.shape === 'mark' || atk.shape === 'stolenstep' || atk.shape === 'footfalls') {
      // (1.11) the Clockless marks the floor (it lands on its tick); Maelis lifts the stolen thread
      tele.kind = 'ring';
      tele.radius = 3.4;
      tele.inner = 2.6;
      tele.offset = 0;
    } else if (atk.shape === 'spiral') {
      // (1.10.3) a ring round it: the volley turns out of it for a few seconds
      tele.kind = 'ring';
      tele.radius = 4;
      tele.inner = 3.2;
      tele.offset = 0;
    } else if (atk.shape === 'tether') {
      // (1.10) a thread from it to you, drawn as a thin line
      tele.kind = 'rect';
      tele.length = Math.min(atk.snap || 15, dist(p.x, p.z, e.x, e.z) + 1);
      tele.width = 0.45;
    } else if (atk.shape === 'rect') {
      tele.length = atk.length;
      tele.width = atk.width;
    } else if (atk.shape === 'ring') {
      tele.radius = atk.radius;
      tele.inner = atk.inner;
      tele.offset = 0;
    } else if (atk.shape === 'beam') {
      // a still line of force; with cross, four of them from the enemy (each its own telegraph)
      tele.kind = 'rect';
      tele.length = atk.length;
      tele.width = atk.width;
      if (atk.cross) {
        e.teles = [1, 2, 3].map((k) => {
          const x = { ...tele, id: this.nextId++, turn: (k * Math.PI) / 2 };
          this.telegraphs.push(x);
          return x;
        });
      }
    } else if (atk.shape === 'shot') {
      if (atk.around) {
        tele.kind = 'ring';
        tele.radius = 4;
        tele.inner = 3.2;
        tele.offset = 0;
      } else if (atk.count > 1) {
        tele.kind = 'arc';
        tele.range = 13;
        tele.angle = atk.spread + 0.25;
      } else {
        tele.kind = 'rect';
        tele.length = 13;
        tele.width = 0.5;
      }
    }
    this.positionTelegraph(e, tele);
    this.telegraphs.push(tele);
    e.tele = tele;
    this.emit('windup', { id: e.id, enemyType: e.type, attack: atk.name, parryable: atk.parryable });
  }

  /** The final boss's falling stars: a warning circle each, then a hit on anyone still inside. */
  /** How much a Doom takes here (0 = bosses here do not cast it, except on the idle). */
  doomPct() {
    if (this.mode !== 'explore' || this.trial) return 0;
    if (this.map.id === 'rift' && this.rift) return DOOM.rift(this.rift.tier);
    return TIERS[this.worldTier()].doom || 0;
  }

  /** Bosses cast Doom on a timer (tier II+), and on any hero idle near them (every tier). */
  stepDoom(dt) {
    if (this.mode !== 'explore' || this.trial) return;
    const pct = this.doomPct();
    for (const e of this.enemies) {
      if (!e.def.boss || e.dead || e.state === 'spawn' || e.state === 'waiting' || !e.aggro || e.returning || e.trial) continue; // (0.98: the Eternal trial's foe has its own ways; 1.11.11: a story boss waiting for you Dooms no one)
      const near = this.heroes.filter((h) => !h.player.dead && dist(h.player.x, h.player.z, e.x, e.z) <= DOOM.range);
      if (!near.length) continue;
      if (e.remnant) this.stepRemnant(e, near, dt); // each Remnant's own mechanic (0.31)
      if (e.def.herald && !e.remnant) this.stepHerald(e, dt); // the proclamation (0.40)
      // Idle heroes first: standing still with no input near a boss is never safe.
      for (const h of near) {
        if (h.player.idleT < DOOM.idle) continue;
        h.player.idleT = DOOM.idle - DOOM.idleAgain;
        // Each one in a row hits harder, until someone touches the keys again.
        const n = h.player.idleDooms = (h.player.idleDooms || 0) + 1;
        this.castDoom(e, h, Math.min(1, Math.max(DOOM.idlePct, pct) + DOOM.idleStep * (n - 1)), true);
      }
      if (!(pct > 0)) continue;
      if (e.doomT == null) e.doomT = DOOM.first;
      e.doomT -= dt;
      if (e.doomT > 0) continue;
      e.doomT = e.def.final ? DOOM.finalEvery : DOOM.every;
      // At the hero it is fighting (the nearest), and The Unmade follows with a second one.
      let h = near[0], hd = 1e9;
      for (const x of near) {
        const d = dist(x.player.x, x.player.z, e.x, e.z);
        if (d < hd) { hd = d; h = x; }
      }
      this.castDoom(e, h, pct, false);
      if (e.def.final) this.falls.push({ follow: h.pid, hero: h.pid, r: DOOM.radius, t: -DOOM.second, dur: DOOM.warn, dmg: 0, doom: pct, level: e.level, srcId: e.id, tele: null });
    }
  }

  castDoom(e, h, pct, idle) {
    this.falls.push({ x: h.player.x, z: h.player.z, r: DOOM.radius, t: 0, dur: DOOM.warn, dmg: 0, doom: pct, hero: h.pid, level: e.level, srcId: e.id, tele: null });
    this.emit('doomCast', { id: e.id, x: h.player.x, z: h.player.z, radius: DOOM.radius, pct, idle, hero: h.pid, name: e.def.name });
  }

  stepFalls(dt) {
    if (!this.falls.length) return;
    for (const f of this.falls) {
      f.t += dt;
      if (f.t < 0) continue;
      if (f.follow != null) {
        // The Unmade's second Doom: wherever that hero went.
        const h = this.heroByPid(f.follow);
        if (!h) { f.done = true; continue; }
        f.x = h.player.x;
        f.z = h.player.z;
        f.follow = null;
        this.emit('doomCast', { id: f.srcId, x: f.x, z: f.z, radius: f.r, pct: f.doom, idle: false, hero: h.pid });
      }
      if (!f.tele) {
        f.tele = { id: this.nextId++, owner: null, kind: 'circle', x: f.x, z: f.z, dir: 0, radius: f.r, offset: 0, t: 0, dur: f.dur, parryable: false, cue: false, doom: !!f.doom };
        this.telegraphs.push(f.tele);
      }
      f.tele.t = f.t;
      if (f.t < f.dur) continue;
      f.done = true;
      this.telegraphs = this.telegraphs.filter((x) => x !== f.tele);
      const src = this.enemyById(f.srcId);
      const was = this.cur;
      for (const h of this.heroes) {
        if (h.player.dead || dist(h.player.x, h.player.z, f.x, f.z) > f.r + h.player.radius * 0.4) {
          // The Unwished Crown: a Doom aimed at you that you got away from.
          if (f.doom && h.pid === f.hero && !h.player.dead && h.mods.unwished) {
            h.player.unwishedT = 6;
            this.emit('unwishedBoon', { x: h.player.x, z: h.player.z, hero: h.pid });
          }
          continue;
        }
        this.use(h);
        if (f.doom) this.hitPlayer(0, { doom: f.doom, src });
        else this.hitPlayer(f.dmg, src ? { parryable: !!f.parry, src, lock: f.lock || 0, need: f.need || 0, blowPct: f.blowPct || 0 } : { parryable: false, proj: { level: f.level, srcId: f.srcId }, lock: f.lock || 0, need: f.need || 0 });
      }
      if (f.kin != null && !f.doom) {
        // (1.83) brought down on a Guarding Wishkin: its Ward, if it is still under it
        const kh = this.heroByPid(f.kin), kq = kh && kh.player;
        if (kq && kq.kinX != null && kq.kin && kq.kin.stance === 'guard' && dist(kq.kinX, kq.kinZ, f.x, f.z) <= f.r + KIN.guard.body * 0.4) { this.use(kh); this.kinHit(src, f.dmg, f.blowPct || 0); }
      }
      this.use(was);
      if (f.doom) {
        this.emit('doomImpact', { x: f.x, z: f.z, radius: f.r });
        continue;
      }
      this.emit('strike', { id: f.srcId, shape: 'circle', x: f.x, z: f.z, radius: f.r, parryable: false, fx: f.fx || null });
      this.emit('starImpact', { x: f.x, z: f.z, radius: f.r, fx: f.fx || null });
      if (f.pool && src) this.addPool(src, f.x, f.z, f.pool);
    }
    this.falls = this.falls.filter((f) => !f.done);
  }

  positionTelegraph(e, tele) {
    if (e.teles) for (const x of e.teles) { x.x = e.x; x.z = e.z; x.dir = e.aim + x.turn; x.t = tele.t; x.cue = tele.cue; }
    if (tele.leap) {
      tele.x = e.leapX;
      tele.z = e.leapZ;
      tele.dir = e.aim;
      return;
    }
    const off = tele.offset || 0;
    tele.x = e.x + dCos(e.aim) * off;
    tele.z = e.z + dSin(e.aim) * off;
    tele.dir = e.aim;
  }

  removeTelegraph(e) {
    if (e.teles) {
      const xs = e.teles;
      e.teles = null;
      this.telegraphs = this.telegraphs.filter((x) => !xs.includes(x));
    }
    if (!e.tele) return;
    const t = e.tele;
    e.tele = null;
    this.telegraphs = this.telegraphs.filter((x) => x !== t);
  }

  resolveAttack(e, atk) {
    const kd = this.kinDecoy && KIN_SHAPES.has(atk.shape) && !atk.lattice ? this.kinDecoy : null; // (1.83) aimed at a Guarding Wishkin
    const p = kd || this.player;
    this.removeTelegraph(e);
    e.cue = 0;
    const a = e.aim;
    let hit = false;

    if (atk.shape === 'arc') {
      const d = dist(p.x, p.z, e.x, e.z);
      const ap = dAtan2(p.z - e.z, p.x - e.x);
      hit = d <= atk.range + p.radius * 0.5 && (d < e.radius + p.radius || Math.abs(angDiff(ap, a)) <= atk.angle / 2 + 0.15);
      this.emit('strike', { id: e.id, shape: 'arc', x: e.x, z: e.z, dir: a, range: atk.range, angle: atk.angle, parryable: atk.parryable });
    } else if (atk.shape === 'rain' && atk.lattice) {
      // (1.10) the floor comes apart under you in a lattice: one half of the tiles, then the other
      const Lt = atk.lattice, n = Lt.n, c = Lt.cell;
      const cells = [];
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) cells.push([i, j]);
      const share = nightmareBlow(atk.windup) / 2;
      for (const [i, j] of cells) {
        const half = (i + j) & 1; // 0: the first to go, 1: a beat later
        const at = this.clampToArena(p.x + i * c, p.z + j * c, 0.5);
        this.falls.push({ x: at.x, z: at.z, r: atk.radius, t: -half * Lt.gap, dur: atk.fall, dmg: atk.dmg * e.dmgMult, level: e.level, srcId: e.id, tele: null, pool: null, fx: atk.fx || null, lock: 0, need: e.animusNeed || 0, blowPct: share, lattice: true });
      }
      this.emit('unravel', { id: e.id, x: p.x, z: p.z, n, cell: c, fx: atk.fx || null });
    } else if (atk.shape === 'mark') {
      // (1.11) held moments: marks on the floor that wait for the Clockless's tick, every one landing together
      this.markMoments(e, atk, p);
    } else if (atk.shape === 'stolenstep') {
      // (1.11) Maelis stops time with your thread: you are held while she marks cuts round you, landing as time restarts
      this.stolenStep(e, atk, p);
    } else if (atk.shape === 'cage') {
      // (1.10.3) walls rise in a ring round where you stood, and the floor inside goes after `fuse`: out before they
      // rise (a dash), or a dash through the eruption itself; spend the dash early and you are caught in it
      this.raiseCage(e, atk, e.atX, e.atZ);
    } else if (atk.shape === 'footfalls') {
      // (1.11.2) your past catches up: for a while, marks fall where each hero stood a moment ago (see stepFootfalls)
      e.footfalls = { t: 0, next: 0, atk };
    } else if (atk.shape === 'spiral') {
      // (1.10.3) shots turn out of it in arms for a while: weave between them (see stepSpiral)
      e.spiral = { t: 0, next: 0, ang: e.aim, atk };
      this.emit('strike', { id: e.id, shape: 'ring', x: e.x, z: e.z, radius: 4, inner: 3.2, parryable: false, fx: atk.fx || null });
    } else if (atk.shape === 'tether') {
      // (1.10) a thread binds you to it, if you are within reach as it lands (run it to breaking, or cut it with V)
      if (dist(p.x, p.z, e.x, e.z) <= (atk.snap || 15) && !p.dead && !(p.limitT > 0)) {
        p.tether = { src: e.id, t: atk.hold || 7, tick: 0, dmg: atk.dmg * e.dmgMult, level: e.level, snap: atk.snap || 15, reel: atk.reel || 1, fx: atk.fx || null };
        this.emit('tether', { id: e.id, x: e.x, z: e.z, tx: p.x, tz: p.z, fx: atk.fx || null, hold: p.tether.t });
      } else this.emit('strike', { id: e.id, shape: 'beam', x: e.x, z: e.z, dir: a, length: atk.snap || 15, width: 0.45, parryable: false, fx: atk.fx || null });
    } else if (atk.shape === 'rain') {
      const vx = (p.x - p.px) / CONFIG.TICK, vz = (p.z - p.pz) / CONFIG.TICK;
      const ld = dist(p.x, p.z, e.x, e.z);
      for (let i = 0; i < atk.count; i++) {
        let c;
        if (atk.line) {
          // in a line from the enemy toward you and past you, one after another (the Warden counting)
          const step = (ld + 4) / atk.count;
          c = this.clampToArena(e.x + dCos(a) * step * (i + 1), e.z + dSin(a) * step * (i + 1), 1);
        } else if (atk.scatter) {
          // all over the ground near the enemy (spore beds, tears)
          const ang = this.rng() * TAU, s = 2 + this.rng() * atk.scatter;
          c = this.clampToArena((i === 0 ? p.x : e.x) + dCos(ang) * (i === 0 ? 0 : s), (i === 0 ? p.z : e.z) + dSin(ang) * (i === 0 ? 0 : s), 1);
        } else {
          // on you and on where you are heading (Starfall)
          const lead = i * 0.35;
          const s = i === 0 ? 0 : 1 + this.rng() * 3;
          const ang = this.rng() * TAU;
          c = this.clampToArena(p.x + vx * lead + dCos(ang) * s, p.z + vz * lead + dSin(ang) * s, 1);
        }
        this.falls.push({ x: c.x, z: c.z, r: atk.radius, t: -i * atk.gap, dur: atk.fall, dmg: atk.dmg * e.dmgMult, level: e.level, srcId: e.id, tele: null, pool: atk.pool || null, fx: atk.fx || null, lock: atk.lock || 0, need: e.animusNeed || 0, blowPct: nightmareBlow(atk.windup) / Math.max(1, atk.count || 1), kin: kd ? kd.pid : undefined });
      }
      this.emit('starfall', { id: e.id, x: e.x, z: e.z, fx: atk.fx || null });
    } else if (atk.shape === 'ring') {
      // A ring: safe close in, or out past it.
      const d = dist(p.x, p.z, e.x, e.z);
      hit = d > atk.inner - p.radius * 0.4 && d <= atk.radius + p.radius * 0.4;
      this.emit('strike', { id: e.id, shape: 'ring', x: e.x, z: e.z, radius: atk.radius, inner: atk.inner, parryable: atk.parryable, fx: atk.fx || null });
    } else if (atk.shape === 'beam') {
      const dirs = atk.cross ? [0, 1, 2, 3].map((k) => a + (k * Math.PI) / 2) : [a];
      for (const dir of dirs) {
        const along = (p.x - e.x) * dCos(dir) + (p.z - e.z) * dSin(dir);
        const across = Math.abs(-(p.x - e.x) * dSin(dir) + (p.z - e.z) * dCos(dir));
        if (along > -p.radius && along <= atk.length + p.radius && across <= atk.width / 2 + p.radius * 0.4) hit = true;
        this.emit('strike', { id: e.id, shape: 'beam', x: e.x, z: e.z, dir, length: atk.length, width: atk.width, parryable: atk.parryable, fx: atk.fx || null });
      }
    } else if (atk.shape === 'circle') {
      if (atk.leap) {
        const c = this.clampToArena(e.leapX, e.leapZ, e.radius);
        e.x = e.px = c.x; // it lands where the circle was
        e.z = e.pz = c.z;
        this.emit('bossLeap', { id: e.id, x: e.x, z: e.z, radius: atk.radius });
      }
      const cx = atk.at === 'target' ? e.atX : e.x + dCos(a) * atk.offset;
      const cz = atk.at === 'target' ? e.atZ : e.z + dSin(a) * atk.offset;
      hit = dist(p.x, p.z, cx, cz) <= atk.radius + p.radius * 0.4;
      this.emit('strike', { id: e.id, shape: 'circle', x: cx, z: cz, radius: atk.radius, parryable: atk.parryable, fx: atk.fx || null });
      if (atk.pool) this.addPool(e, cx, cz, atk.pool);
    } else if (atk.shape === 'rect') {
      e.state = 'charge';
      e.t = 0;
      e.dur = atk.chargeDur;
      e.chargeHit = false;
      e.chargeHero = false;
      this.emit('strike', { id: e.id, shape: 'rect', x: e.x, z: e.z, dir: a, parryable: false });
      return;
    } else if (atk.shape === 'shot') {
      for (let i = 0; i < atk.count; i++) {
        const off = atk.around ? (i / atk.count) * TAU : atk.count > 1 ? (i / (atk.count - 1) - 0.5) * atk.spread : 0;
        const pa = a + off;
        this.projectiles.push({
          id: this.nextId++,
          owner: 'enemy',
          srcId: e.id,
          x: e.x + dCos(pa) * (e.radius + 0.3),
          z: e.z + dSin(pa) * (e.radius + 0.3),
          px: e.x,
          pz: e.z,
          vx: dCos(pa) * atk.speed,
          vz: dSin(pa) * atk.speed,
          radius: 0.35,
          dmg: atk.dmg * e.dmgMult,
          level: e.level,
          parryable: atk.parryable,
          blowPct: nightmareBlow(atk.windup) / Math.max(1, atk.count || 1), // (1.9.28) a volley shares it
          reflected: false,
          life: atk.life || 3,
          dead: false,
          seek: atk.seek || 0, // turns toward the hero this many radians a second (the Unmade's lullaby)
          pool: atk.pool || null, // leaves ground that hurts where it lands (fever, spores)
          fx: atk.fx || null,
          speed: atk.speed,
          grievous: atk.grievous || 0, // (1.10.3)
          kin: kd ? kd.pid : undefined, // (1.83) at a Guarding Wishkin: it can be struck by it
        });
      }
      this.emit('strike', { id: e.id, shape: 'shot', x: e.x, z: e.z, dir: a, parryable: atk.parryable, fx: atk.fx || null });
    }
    if (atk.summon) {
      // Calls its own to fight beside it (the Warden's men, the Mycelord's garden, the Unmade's people).
      const S = atk.summon;
      const live = this.enemies.filter((o) => o.summoner === e.id && !o.dead).length;
      for (let i = 0; i < Math.min(S.count, (S.max || 4) - live); i++) {
        const ang = this.rng() * TAU;
        const c = this.clampToArena(e.x + dCos(ang) * 3, e.z + dSin(ang) * 3, 1);
        const o = this.spawnEnemy(S.type, { x: c.x, z: c.z, level: e.level });
        o.x = o.px = c.x;
        o.z = o.pz = c.z;
        o.summoner = e.id;
        if (e.animusNeed) o.animusNeed = e.animusNeed; // (0.64) the Granted's own ask the same
        if (e.pace) this.setPace(o, e.pace, e.tempo, e.move); // (0.65) and keep their pace
        if (e.campHp) {
          // (1.8.6) in Lacuna, as dangerous as the one who called them (and a third as sturdy)
          o.maxHp = o.hp = Math.round(o.maxHp * e.campHp * 0.35);
          o.dmgMult *= e.campDmg;
        }
        o.exp = 0;
        o.expValue = 0;
        o.goldValue = 0;
        o.noLoot = true;
        o.home = null;
        o.aggro = true;
        o.state = 'chase';
        this.emit('spawn', { id: o.id, x: c.x, z: c.z });
      }
    }
    if (atk.heal) {
      const back = Math.round(e.maxHp * atk.heal);
      e.hp = Math.min(e.maxHp, e.hp + back);
      this.emit('enemyHeal', { id: e.id, x: e.x, z: e.z, amount: back });
    }

    if (kd) {
      // (1.83) the Wishkin takes it in its Ward; its hero is struck too if they stand where it lands
      if (hit) this.kinHit(e, atk.dmg * e.dmgMult, nightmareBlow(atk.windup));
      hit = this.blowReaches(e, atk, this.player);
    }
    if (hit) {
      const hp = this.player;
      const res = this.hitPlayer(atk.dmg * e.dmgMult, { parryable: atk.parryable, src: e, dominion: !!atk.dominion, lock: atk.lock || 0, need: e.animusNeed || 0, blowPct: nightmareBlow(atk.windup) });
      if (atk.chill && res === 'hit') hp.chillT = Math.max(hp.chillT || 0, atk.chill);
      if (atk.steal && this.limitOpen() && !(hp.limitT > 0)) {
        // (1.10) the crown's due: landed, it takes a share of your Dimension Step's gauge; parried, you take it from her
        if (res === 'hit') {
          const took = Math.min(hp.limit || 0, atk.steal);
          hp.limit = (hp.limit || 0) - took;
          if (took > 0) this.emit('gaugeStolen', { n: Math.round(took), by: e.def.name, x: hp.x, z: hp.z });
        } else if (res === 'parried') {
          hp.limit = Math.min(100, (hp.limit || 0) + atk.steal);
          this.emit('gaugeWon', { n: atk.steal, from: e.def.name, x: hp.x, z: hp.z });
          if (hp.limit >= 100) this.emit('limitReady', { x: hp.x, z: hp.z });
        }
      }
      if (atk.seal && res === 'hit' && hp.lastSlot) {
        // (0.54) Unasked, Forget, Enough: the last skill you used is sealed for a while
        hp.sealSlot = hp.lastSlot;
        hp.sealT = atk.seal;
        this.emit('sealed', { slot: hp.sealSlot, name: this.kit[hp.sealSlot] ? this.kit[hp.sealSlot].name : '', time: atk.seal, by: e.def.name });
      }
    }
    if (this.turrets.length && !e.dead) this.turretsInBlow(e, atk); // (1.31) and the Grovekeeper's spirits in it
    if (this.party && (atk.shape === 'arc' || atk.shape === 'circle')) {
      // Anyone else standing in it is hit too (and can parry it too).
      const target = this.cur;
      for (const h of this.heroes) {
        if (h === target || h.player.dead || e.dead || e.state === 'stunned') continue;
        const q = h.player;
        let also;
        if (atk.shape === 'arc') {
          const d = dist(q.x, q.z, e.x, e.z);
          also = d <= atk.range + q.radius * 0.5 && (d < e.radius + q.radius || Math.abs(angDiff(dAtan2(q.z - e.z, q.x - e.x), a)) <= atk.angle / 2 + 0.15);
        } else also = dist(q.x, q.z, e.x + dCos(a) * atk.offset, e.z + dSin(a) * atk.offset) <= atk.radius + q.radius * 0.4;
        if (also) this.as(h, () => this.hitPlayer(atk.dmg * e.dmgMult, { blowPct: nightmareBlow(atk.windup), parryable: atk.parryable, src: e, dominion: !!atk.dominion, lock: atk.lock || 0, need: e.animusNeed || 0 }));
      }
    }
    if (e.dead || e.state === 'stunned') return; // its guard was broken by the parry

    e.lastAtk = atk.name;
    if (atk.chain) {
      this.startWindup(e, (e.kitDef || e.def).attackByName[atk.chain], true);
    } else {
      e.state = 'recover';
      const cun = Math.min(1, (e.def.cunning || 0) + (e.nightmare ? CONFIG.NIGHTMARE.cunning : 0)); // (1.8.6) a villain who fights dirty barely pauses, and less as it is hurt
      const press = cun ? 1 - cun * (0.25 + 0.25 * (1 - e.hp / Math.max(1, e.maxHp))) : 1;
      e.t = atk.recover * (e.tempo || 1) * press;
      e.atkCd = (e.def.atkCd[0] + this.rng() * (e.def.atkCd[1] - e.def.atkCd[0])) * (e.tempo || 1) * press;
    }
  }

  /** (1.83) Does this blow (arc, ring, beam or circle) reach `q`? (The same tests as resolveAttack's.) */
  blowReaches(e, atk, q) {
    if (!q || q.dead) return false;
    const a = e.aim;
    if (atk.shape === 'arc') {
      const d = dist(q.x, q.z, e.x, e.z);
      return d <= atk.range + q.radius * 0.5 && (d < e.radius + q.radius || Math.abs(angDiff(dAtan2(q.z - e.z, q.x - e.x), a)) <= atk.angle / 2 + 0.15);
    }
    if (atk.shape === 'ring') {
      const d = dist(q.x, q.z, e.x, e.z);
      return d > atk.inner - q.radius * 0.4 && d <= atk.radius + q.radius * 0.4;
    }
    if (atk.shape === 'beam') {
      const dirs = atk.cross ? [0, 1, 2, 3].map((k) => a + (k * Math.PI) / 2) : [a];
      return dirs.some((dir) => {
        const along = (q.x - e.x) * dCos(dir) + (q.z - e.z) * dSin(dir);
        const across = Math.abs(-(q.x - e.x) * dSin(dir) + (q.z - e.z) * dCos(dir));
        return along > -q.radius && along <= atk.length + q.radius && across <= atk.width / 2 + q.radius * 0.4;
      });
    }
    if (atk.shape === 'circle') {
      const cx = atk.at === 'target' ? e.atX : e.x + dCos(a) * atk.offset;
      const cz = atk.at === 'target' ? e.atZ : e.z + dSin(a) * atk.offset;
      return dist(q.x, q.z, cx, cz) <= atk.radius + q.radius * 0.4;
    }
    return false;
  }

  /** (1.83) What a blow of `raw` takes from this hero after armour (no parry, no shield): what a Guarding Wishkin's Ward takes. */
  blowDealt(raw, blowPct = 0) {
    const p = this.player, m = this.mods;
    let dealt = raw * (100 / (100 + p.stats.armor)) * (1 - m.dmgTaken);
    if (this.worldTier() === NIGHTMARE_TIER) {
      if (blowPct > 0) dealt += blowPct * p.stats.maxHp * Math.max(1, 1 - m.dmgTaken);
      dealt = Math.min(dealt, NIGHTMARE_BLOW.cap * p.stats.maxHp);
    }
    return Math.max(1, Math.round(dealt));
  }

  /** (1.83) A held foe's blow lands on the Wishkin (as its hero). */
  kinHit(src, raw, blowPct = 0) {
    this.kinBlow(src, raw, this.blowDealt(raw, blowPct));
  }

  /** Parries fill an enemy's posture; when it reaches the enemy's poise, the enemy is stunned. */
  addPosture(e, amount, perfect) {
    if (e.dead || e.state === 'stunned') return;
    e.posture += amount;
    if (e.posture >= e.def.poise * (e.poiseMult || 1)) this.stun(e, e.def.parryStun * (perfect ? 1.25 : 1)); // (0.61) a party's boss is steadier
    else this.emit('postureHit', { id: e.id, x: e.x, z: e.z });
  }

  stun(e, duration) {
    if (e.dead) return;
    this.removeTelegraph(e);
    e.state = 'stunned';
    e.stunT = Math.max(e.stunT, duration);
    e.posture = 0;
    e.cue = 0;
    e.moving = false;
    this.emit('stagger', { id: e.id, x: e.x, z: e.z, duration });
  }

  hitEnemy(e, base, opts = {}) {
    if (e.dead) return;
    if (e.lairHold) this.lairWake(e, 'normal'); // (gear rework, stage 6) struck before the door stone was asked: Normal
    if (e.offerT > 0) return; // the Asker, waiting for your answer, cannot be hurt
    if (e.lightShield) return; // (1.11.8) Her light (ready for Act IV): shielded until a hero stands in the light
    const p = this.player;
    if (this.shared && base > 0) (e.hitBy || (e.hitBy = new Set())).add(this.cur.pid); // (1.87) who fought it, for its rewards
    if (opts.basic && p.spec === 'windrunner' && !p.form && (p.gale || 0) < FORM.galeMax) {
      // (1.14) the Gale fills with every arrow that lands; full, R calls the storm. (1.16) Ability haste fills it faster
      // (by its log: 100 haste nearly 1.7 times as fast, 700 about 3 times)
      p.gale = Math.min(FORM.galeMax, (p.gale || 0) + 1 + dLog2(1 + Math.max(0, p.stats.haste || 0) / 100) * 0.6931471805599453);
      if (p.gale >= FORM.galeMax) this.emit('galeFull', { x: p.x, z: p.z });
    }
    let dmg = base;
    // (1.74.36) a form's finale (sim/forms.js FINALE): its blows hit harder, and each enemy it strikes first loses a share
    // of the health it is missing
    if (opts.source === 'r' && p.finaleHit && this.time <= p.finaleHit.until && base > 0) {
      const FH = p.finaleHit;
      dmg *= FH.mult;
      if (!FH.ids.has(e.id)) {
        FH.ids.add(e.id);
        const miss = e.def.boss ? 0 : Math.max(0, e.maxHp - e.hp) * FINALE.missing; // (1.74.37) never a boss
        if (miss >= 1) { this.hitEnemy(e, miss, { raw: true, canCrit: false, source: 'finale' }); if (e.dead) return; }
      }
    }
    if (e.leyMarkT > this.time && e.leyMarkPid === this.cur.pid && opts.source && opts.source !== LEY_MARK.slot && !opts.dot && !opts.chainEcho) dmg *= 1 + LEY_MARK.amp; // (1.57) the Ley Mark: her other skills strike it harder
    if (this.mods.pRule && base > 0) dmg *= this.passiveBefore(e, opts); // (1.58) a passive with a rule of its own
    if (this.mods.pr && base > 0) dmg *= this.prBefore(e, opts); // (1.62) and the other twenty-four
    if (p.fus && base > 0) dmg *= this.followBefore(e, opts); // (1.72) a follow-up's twist
    if (!opts.limit && (p.surgeFill ?? 1) < 1 && base > 0 && this.happening && this.surgeOn(p)) {
      // (1.21.3) in an event, the surge (V) fills with your damage: one foe's whole health of it (one bar of a foe of many) fills it
      const bars = e.bars || e.hpBars || 0;
      const whole = Math.max(1, bars > 1 ? e.maxHp / bars : e.maxHp);
      p.surgeFill = Math.min(1, (p.surgeFill || 0) + Math.min(base, Math.max(0, e.hp + (e.shield || 0))) / whole);
      if (p.surgeFill >= 1) this.emit('surgeReady', { x: p.x, z: p.z });
    }
    if (!opts.limit && !(p.limitT > 0) && (p.limit || 0) < 100 && this.limitOpen()) {
      // (1.8) Dimension Step's gauge: a share of your power with every hit, a little more on a boss
      const L = CONFIG.LIMIT;
      const tf = this.mods.threadFx && SLOT4.has(opts.source) ? this.mods.threadFx[opts.source] : null; // (1.10) Kindle
      p.limit = Math.min(100, (p.limit || 0) + Math.min(L.hitCap, (L.perHit * base) / Math.max(1, p.stats.ad)) * (e.def.boss ? 1 + L.boss : 1) * this.gaugeRate() * (tf && tf.kindle ? 1 + tf.kindle / 100 : 1));
      p.limitFight = L.combat;
      if (p.limit >= 100) this.emit('limitReady', { x: p.x, z: p.z });
    }
    if (this.twist === 'glass') dmg *= 1.5; // (0.60) Glass Cannon
    if (p.wished && p.wished.power) dmg *= 1 + 0.4 * p.wished.power; // the Asker's power (0.40)
    if (p.edricT > 0) dmg *= 1 + 0.12 * this.pot('edric') * (p.edricStacks || 0); // Edric's Sword (0.47); (0.65) stars
    if (this.mods.bluetrim && p.hp > p.stats.maxHp * 0.7) dmg *= 1 + 0.18 * this.pot('bluetrim');
    if (this.mods.tearBane > 0 && (e.elite || e.def.boss || e.breach)) dmg *= 1 + this.mods.tearBane; // (1.9.5) Tearwoven
    if (e.tetherN >= TWIST.tetherN) dmg *= TWIST.tetherCut; // (1.9.7) a Tethered captain, while enough of the others stand // Edric's Colours (0.61.5: 18% above 70%)
    if (opts.basic && !opts.noTail && this.mods.tailwind > 0 && (p.rushT > 0 || p.hurricaneT > 0 || this.galeAlways())) {
      // Tailwind (Windrunner): on-hit damage (before the crit roll since 0.43, so it crits too), and the next roll comes sooner.
      const k = opts.tails ?? 1; // (0.81.5) a folded volley carries the Tailwind of every arrow in it
      dmg += (p.stats.ad * this.mods.tailwind + 2 * p.level) * k;
      if (p.cd.e > 0) this.cdShave('e', this.mods.tailwindCdr * k);
    }
    if (this.mods.job && base > 0) dmg *= this.job3Before(e, opts); // (1.74.38) a fed Bloodletter; a Windpinned enemy
    if (e.awOpen && base > 0) dmg *= this.awakenBefore(e, opts); // (1.76) an opened enemy
    if (e.kinHarryT > 0 && e.kinHarryPid === this.cur.pid && opts.source !== 'kin') dmg *= 1.06; // (1.82) the Wishkin's Harry
    if (base > 0 && (p.momentumT > 0 || (p.release != null && p.release === this.castSeq) || (e.state === 'stunned' && p.tech))) dmg *= this.techBefore(e, opts); // (1.78) Momentum, Release, Exploit
    let crit = false;
    const tfx = this.mods.threadFx && SLOT4.has(opts.source) ? this.mods.threadFx[opts.source] : null; // (1.10) the threads woven on this skill
    let potM = 1; // (1.17) what Potentials added to this hit: left out of the damage measure (Nightmare does not size to them)
    let gearM = 1; // (gear rework) what Damage %, Boss Damage % and Ignore Defence added: a mortal's blow on the Tide leaves it out
    const chance = p.stats.crit + (opts.critBonus || 0) + (tfx && tfx.sure ? tfx.sure : 0) + (p.critBuffT > 0 ? p.critBuffPct || 0 : 0) + (p.diceT > 0 ? p.diceCrit || 0 : 0); // (1.31) Swift Step, Loaded Dice
    if (opts.canCrit !== false && (opts.forceCrit || this.rng() < chance / 100)) {
      const cm = this.critMultiplier(opts.critBonus || 0);
      dmg *= cm;
      if (this.mods.pr) dmg *= (cm + this.prCrit(e, opts)) / cm; // (1.62) passives that add to a crit by a rule
      if (this.mods.pot && this.mods.pot.crit > 0) potM *= cm / Math.max(1, cm - this.mods.pot.crit / 100); // (1.17) a Potential's crit damage: not measured either
      crit = true;
    } else if (this.mods.pr && this.mods.pr.nerve && opts.canCrit !== false) this.prNoCrit(opts); // (1.62) the Corsair's streak ends
    const stunned = e.state === 'stunned';
    let far = false;
    if (!opts.raw) {
      // (raw: already-final damage, like Second Death going off, is not scaled again)
      if (!p.possess) {
        // (0.92) the Seraph's blows are its own, whatever hero is in it
        dmg *= this.gapScale(e.level).dealt;
        if (BOOK_SOURCES.has(opts.source) && !opts.basic) dmg *= bookPower(this.cls, SPECS[p.spec] && SPECS[p.spec].cls === this.cls ? p.spec : null, p.level, this.trial ? 0 : eternalShare(p.equipped), p.stats.hasteSteady ?? p.stats.haste); // (1.35.1) the class skills and the book: a power of their own, not the kit's
        else dmg *= classPower(this.cls, SPECS[p.spec] && SPECS[p.spec].cls === this.cls ? p.spec : null, p.level, this.trial ? 0 : eternalShare(p.equipped), p.stats.hasteSteady ?? p.stats.haste); // class power (0.51, balance.js; 1.14: and the Eternal endgame)
      }
      if (this.mods.farShot > 0 && !opts.dot) {
        // Long Watch (Sharpshooter): the further the target, the harder the hit.
        const bonus = Math.min(this.mods.farShotMax, Math.max(0, dist(p.x, p.z, e.x, e.z) - e.radius - 2) * this.mods.farShot);
        dmg *= 1 + bonus;
        far = bonus >= 0.25;
      }
      if (this.mods.lowHpDmg > 0 && p.hp < p.stats.maxHp * 0.5) dmg *= 1 + this.mods.lowHpDmg;
      if (p.burstT > this.time && !opts.basic) dmg *= 1 + (p.burstMore || 0); // (skills rework) the 2-minute burst (sim/rotation.js BURST)
      if (this.mods.formDmg > 0 && p.form) dmg *= 1 + this.mods.formDmg; // (1.14.2) the talents' form damage
      // (level 200) MapleStory's: Damage% and Boss Damage% add up, then the enemy's Defence, less your Ignore Defence
      { const add = (this.mods.hyperDmg || 0) + (e.def.boss || e.boss ? this.mods.bossDmg || 0 : 0); if (add > 0) { dmg *= 1 + add; gearM *= 1 + add; } }
      { const D = this.enemyDefence(e); if (D > 0) { const ied = Math.min(1, this.mods.ied || 0); dmg *= Math.max(0, 1 - D * (1 - ied)); if (ied > 0 && D < 1) gearM *= (1 - D * (1 - ied)) / (1 - D); } }
      if (stunned) dmg *= CONFIG.STUN_DAMAGE_BONUS;
      if (e.vulnT > 0) dmg *= 1 + e.vuln;
      if (e.exposedT > 0 && e.exposedPid === this.cur.pid) dmg *= 1.15;
      if (p.unwishedT > 0 && this.mods.unwished) dmg *= 1 + 0.25 * this.pot('unwished'); // The Unwished Crown, after a Doom avoided
      const im = this.mods;
      // (0.61.5) Immortals that turn a situation into damage
      if (im.unwished && e.def.boss) dmg *= 1 + 0.12 * ((im.pot && im.pot.unwished) || 1); // The Unwished Crown: against bosses
      if (im.missingDmg > 0) dmg *= 1 + Math.min(9 * im.missingDmg, im.missingDmg * Math.floor(Math.max(0, 1 - p.hp / p.stats.maxHp) * 10 + 1e-9)); // Crown of the Last Breath
      if (im.farDmg > 0 && p.farClear) dmg *= 1 + im.farDmg; // Rangekeeper's Coat
      if (im.rushDmg > 0 && p.rushT > 0) dmg *= 1 + im.rushDmg; // Quickstep Boots
      if (im.veilDmg > 0 && this.shadows.some((s) => s.pid === this.cur.pid)) dmg *= 1 + im.veilDmg; // Shadowweave (1.14: while a shadow of yours stands)
      if (im.burnRage > 0 && p.ashN > 0) dmg *= 1 + Math.min(0.24, p.ashN * im.burnRage); // Ashen Robe
      if (p.surgeT > 0 && p.surgeN > 0) dmg *= 1 + p.surgeN * (p.surgePer || 0); // Undying, Shroud of Last Rites, Rimeguard Mantle
      if (im.bloodQW > 0 && p.bloodied && (opts.source === 'q' || opts.source === 'w')) dmg *= 1 + im.bloodQW; // Bloodreaver
      if (opts.source === 'basic' || opts.source === 'q' || opts.source === 'w') {
        // (0.60.3) Red Embrace: a Bloodied Berserker hits far harder up close (more in Crimson Oath), the risk paid for
        const lv = this.bloodReach();
        if (lv && dist(p.x, p.z, e.x, e.z) - e.radius <= CONFIG.CRESCENT.closeAt) dmg *= 1 + CONFIG.CRESCENT.close[lv] + (im.closeExtra || 0); // (0.61.1) Blood Embrace
      }
      if (e.tauntT > 0 && e.tauntVuln > 0) dmg *= 1 + e.tauntVuln; // Wardbreaker (anyone's hits)
      if (im.jobDmg) dmg *= im.jobDmg; // (1.24) advanced
      if (im.leyLines && p.inLey) dmg *= 1 + LEY.dmg; // (1.31) in the Ley Circle
      if (p.diceT > 0 && p.diceDmg > 0) dmg *= 1 + p.diceDmg; // (1.31) Loaded Dice: a five or a six
      if (im.masteryDmg > 0) dmg *= 1 + im.masteryDmg; // (1.31) the new subclasses' placeholder masteries
      if (im.masteryPct > 0) dmg *= 1 + im.masteryPct; // (1.33.2) and every mastery's own passive
      if (im.bookPct > 0) dmg *= 1 + im.bookPct; // (1.35) the subclass's own passives
      if (im.cycleScale > 0 && im.cycleScale !== 1) dmg *= im.cycleScale; // (skills rework) a kit on the 2-minute cycle, held to what it dealt (sim/rotation.js)
      if (im.treeComp > 0 && im.treeComp !== 1) dmg *= im.treeComp; // (skills rework) the skill page by job, held to the balance as it was
      // (1.17) Potentials: +damage, +to bosses, +to Nightmare bosses
      const PT = this.mods.pot;
      if (PT && (PT.all || PT.boss || PT.nm)) {
        potM = (1 + (PT.all || 0) / 100) * (e.def.boss ? 1 + (PT.boss || 0) / 100 : 1) * (e.nightmare ? 1 + (PT.nm || 0) / 100 : 1);
        dmg *= potM;
      }
      // (1.16.19) the Pyromancer's and Frostbinder's masteries: 50% more against the burning, or the frosted (not the burn itself; 1.16.20: was double)
      if (!opts.dot && opts.source !== 'burn') {
        if (this.mods.vsBurning > 0 && e.burnT > 0 && e.burnStacks > 0) dmg *= 1.5;
        if (this.mods.vsFrosted > 0 && e.frostT > 0 && e.frostStacks > 0) dmg *= 1.5;
      }
      if (this.mods.bloodPact > 0) {
        // (1.16.13) the Blood Pact: what your subclass lives by hits far harder
        const keys = BLOOD_PACT.keys[p.spec];
        if (keys ? keys.includes(opts.source) : ['q', 'w', 'e', 'r'].includes(opts.source)) dmg *= keys ? BLOOD_PACT.multOf[p.spec] || BLOOD_PACT.mult : BLOOD_PACT.noneMult;
      }
      const oath = this.oathOf();
      if (oath) {
        // (0.70) Blood Oath: everything harder, and the subclass's own push
        dmg *= 1 + OATH.dmg;
        if (oath === OATH.none && ['q', 'w', 'e', 'r'].includes(opts.source)) dmg *= oath.mult;
        if (oath === OATH.assassin && opts.source === 'q') dmg *= oath.mult;
        if (oath === OATH.shadowdancer && (opts.source === 'w' || opts.source === 'q') && this.kit[opts.source] && this.kit[opts.source].type === 'kunai') dmg *= oath.kunai; // (1.14) the kunai is Q now
      }
      if (im.wBurning > 0 && opts.source === 'w' && e.burnT > 0) dmg *= 1 + im.wBurning; // (0.70) Ember Brand
      if (tfx && tfx.ruin && (e.def.boss || e.elite)) dmg *= 1 + tfx.ruin / 100; // (1.10) Ruin
      if (e.rewindT > 0) dmg *= 1.4; // (1.11) the Clockless rewinding: hit it on the tick
      const pat = this.mods.patterns; // (1.11) Patterns
      if (pat) {
        if (pat.keen === 4 && e.def.boss) dmg *= 1.15;
        if (pat.ruin && (e.def.boss || e.elite)) dmg *= 1.08;
        if (pat.ruin === 4 && e.def.boss && e.hp < e.maxHp * 0.3) dmg *= 1.2;
      }
      if (e.fray) {
        // (1.10) Sever: a boss frayed by your threads takes more from everything you do
        const fr = e.fray[this.cur.pid];
        if (fr && fr.n > 0 && fr.t > this.time) dmg *= 1 + FRAY * fr.n;
      }
      if (tfx && tfx.sever && e.def.boss && !opts.dot) {
        const fr = (e.fray || (e.fray = {}))[this.cur.pid] || (e.fray[this.cur.pid] = { n: 0, t: 0 });
        if (fr.t < this.time) fr.n = 0;
        const pat = this.mods.patterns || {};
        fr.n = Math.min(tfx.sever + (pat.sever ? 5 : 0), fr.n + 1);
        fr.t = this.time + (pat.sever === 4 ? 1e6 : 10); // (1.11) Sever's 4-pattern: it never fades while the fight lasts
      }
      if (im.oathDmg > 0 && this.frenzyActive(p)) dmg *= 1 + im.oathDmg; // (0.71.2) Oathsworn, Oathblood Signet
      if (im.qFar > 0 && opts.source === 'q' && dist(p.x, p.z, e.x, e.z) > 10) dmg *= 1 + im.qFar; // Bullseye Loop
      if (im.pctHp && !opts.dot && (opts.source === 'q' || opts.source === 'w' || opts.source === 'e' || opts.source === 'r')) {
        // Culling Edge (Assassin, 0.51): a share of its maximum health, most on enemies below your level;
        // capped for bosses, Storied enemies and Remnants by your attack damage
        const H = im.pctHp;
        const k = Math.min(1, Math.max(0, ((e.level || p.level) - p.level + H.span) / (2 * H.span)));
        let extra = e.maxHp * (H.max + (H.min - H.max) * k);
        if (e.def.boss || e.def.dummy || e.rare || e.remnant) extra = Math.min(extra, p.stats.ad * H.cap);
        dmg += extra;
      }
      const ev = im.eternal; // (0.71) Eternal passives; (0.75.1) all damage, full on a boss, OTHER_SHARE on the rest
      // (level 200) not again on a hit made from a share of one (a reaction, an echo, a copy): that hit had them already
      if (ev && !opts.chainEcho && !opts.sigEcho && !opts.echo) {
        const boss = !!e.def.boss;
        const sh = 1; // (1.9.37) every passive at full strength on every enemy (was OTHER_SHARE off bosses)
        const hit = !opts.dot;
        const pid = this.cur.pid;
        // (level 200) every passive that applies adds to one bonus, taken once (they multiplied each other)
        let eb = 0;
        if (ev.colossus) eb += ev.colossus * sh;
        if (ev.sunder) {
          const st = (e.sund || (e.sund = {}))[pid] || (e.sund[pid] = { n: 0, t: 0 });
          if (st.t < this.time) st.n = 0; // 8 s since your last hit
          eb += ev.sunder * st.n;
          if (hit) {
            st.n = Math.min(30, st.n + 1); // (1.9.37) 30 on anything
            st.t = this.time + 8;
          }
        }
        if (ev.focus && hit) {
          if (p.focusId !== e.id) { p.focusId = e.id; p.focusN = 0; }
          eb += ev.focus * (p.focusN || 0);
          p.focusN = Math.min(30, (p.focusN || 0) + 1); // (1.9.37) 30 on anything
        }
        if (ev.openwound && crit) eb += ev.openwound * sh;
        if (ev.relentless && e.maxHp > 0) eb += ev.relentless * sh * Math.min(10, Math.floor(10 * (1 - Math.max(0, e.hp) / e.maxHp)));
        if (ev.guardbreak && (stunned || this.slowedHard(e))) eb += ev.guardbreak * sh; // (1.35.1) not for a class skill's light slow
        if (ev.duelist && !this.enemies.some((o) => o !== e && !o.dead && o.state !== 'spawn' && (!boss || o.def.boss) && dist(o.x, o.z, p.x, p.z) <= 12)) eb += ev.duelist;
        if (ev.deathmark && hit && !(p.markAt > this.time) && !(p.form && p.form.id === 'sharpshooter' && (opts.source === 'q' || opts.source === 'w'))) { // (1.30) in Dragonsight the Q's and W's dragons leave it for the Wyrmshot
          eb += ev.deathmark * sh;
          p.markAt = this.time + 8;
          if (boss) this.emit('deathMark', { id: e.id, x: e.x, z: e.z });
        }
        dmg *= 1 + eb;
        if (ev.titanfall && hit && !(p.titanAt > this.time)) {
          dmg += p.stats.ad * ev.titanfall * sh;
          p.titanAt = this.time + 0.25;
        }
      }
      if (e.ember > 0) {
        // Ember (0.54): short of what it needs, your blows barely land; below half, every one is 1
        const es = emberScale(this.ember(p), e.ember);
        dmg = es.one ? 1 : Math.max(1, dmg * es.dealt);
        if (es.one) opts = Object.assign({}, opts, { emberOne: true });
      }
    }
    if (crit && this.mods.stormcaller && this.cls === 'rogue' && (opts.source === 'q' || opts.source === 'w' || opts.source === 'r')) {
      // Nightfang: ability crits cut deeper and bring Nightstep back sooner.
      dmg *= 1 + 0.4 * this.pot('stormcaller');
      if (!(p.fangT > 0)) {
        this.cdShave('e', 1);
        p.fangT = 0.3;
      }
    }
    dmg = Math.max(1, Math.round(dmg));
    if (this.mods.timekeeper && e.def.boss) {
      // The Timekeeper: every 4% of a boss's health taken away counts as a kill for cooldowns.
      p.tkAcc = (p.tkAcc || 0) + Math.min(dmg, Math.max(0, e.hp));
      const chunk = e.maxHp * 0.04;
      while (p.tkAcc >= chunk) {
        p.tkAcc -= chunk;
        for (const k in p.cd) this.cdShave(k, 0.5);
      }
    }
    if (e.mirrorT > 0) dmg *= 1.2; // a shattered mirror (Reflective, 0.42)
    if (e.shield > 0) {
      // Shielded elites: the shield takes it first.
      const soak = Math.min(e.shield, dmg);
      e.shield -= soak;
      dmg -= soak;
      if (e.shield <= 0) this.emit('shieldBreak', { id: e.id, x: e.x, z: e.z });
    }
    if (e.elite && e.elite.includes('reflective') && dmg > 0 && !(e.mirrorT > 0) && (opts.gale || ['q', 'w', 'e', 'r'].includes(opts.source))) {
      // Reflective (0.42): abilities (and Skirmish Step's gusts) crack the mirror; two cracks shatter it.
      e.mirrorCracks = (e.mirrorCracks || 0) + 1;
      if (e.mirrorCracks >= 2) this.shatterMirror(e);
      else this.emit('mirrorCrack', { id: e.id, x: e.x, z: e.z });
    }
    if (opts.basic && !opts.gale && e.elite && e.elite.includes('reflective') && !(e.mirrorT > 0) && !p.dead && dmg > 0) {
      // Reflective elites: a fifth of a basic attack comes back (abilities are safe). Never fatal. (1.12.9) And never
      // more than a tenth of your health in any one second: fast hits used to take a hero to 1 at once.
      if (!(this.time - (p.reflectAt ?? -9) < 1)) { p.reflectAt = this.time; p.reflectSum = 0; }
      const room = Math.max(0, Math.floor(p.stats.maxHp * 0.1) - (p.reflectSum || 0));
      const back = Math.min(Math.round(dmg * 0.2), Math.floor(p.hp) - 1, room);
      if (back > 0) p.reflectSum = (p.reflectSum || 0) + back;
      if (back > 0) {
        p.hp -= back;
        this.emit('damage', { who: 'player', x: p.x, z: p.z, amount: back, reflected: true });
      }
    }
    // (0.81.1) the Tide is the keep's heroes' to fight; the god's hand only while incarnate (0.82.6: at full
    // strength). (0.82.4) A visiting friend's blows never land: it is the keeper's night.
    if (e.tide && (!this.tide || !this.inField() || !this.keepOwns())) return;
    if (e.tide || e.trial) {
      // (0.85) as a mortal: N times your attack lands as N times INCARNATE.atk of the night's strength;
      // (0.92) the Seraph as the Night its level matches; (0.98) times its rarity, and its Ascension
      const k = this.player.keep;
      dmg = (dmg / Math.max(1, this.player.stats.ad) / gearM) * (this.player.possess ? this.seraphAtk() : INCARNATE.atk * ((this.tide && this.tide.night) || 1));
      if (e.veiled) dmg *= 1 - FOES.veilbearer.veil.cut; // (0.84)
    }
    if (e.nmOwner != null && this.cur.pid !== e.nmOwner) {
      // (1.9.29) a Nightmare boss is fought alone: only the hero it rose for can hurt it
      if (!this.cur.nmToldAt || this.time - this.cur.nmToldAt > 8) { this.cur.nmToldAt = this.time; this.emit('nmSolo', { name: e.def.name }); }
      return;
    }
    {
      const real = Math.min(dmg, Math.max(0, e.hp));
      const pat = this.mods.patterns || {};
      if (pat.wide === 4 && SLOT4.has(opts.source) && !e.def.boss) e.slowT = Math.max(e.slowT || 0, 1); // (1.11) Wide's 4-pattern
      const echoOf = opts.echo ? this.mods.threadFx && this.mods.threadFx[opts.echoSlot] : tfx; // (1.11) an echo, echoing again (Echo's 4-pattern)
      if (echoOf && echoOf.echo && (!opts.echo || (pat.echo === 4 && !(opts.echoDepth > 0))) && !opts.dot && real > 0 && this.rng() < echoOf.echo / 100) {
        // (1.10) Echo: the hit comes again, softer, half a second later; (1.11) its 2-pattern: at 55%
        (p.echoQ || (p.echoQ = [])).push({ id: e.id, dmg: dmg * (pat.echo ? 0.55 : ECHO.share), at: this.time + ECHO.delay, slot: opts.echo ? opts.echoSlot : opts.source, depth: opts.echo ? 1 : 0 });
        if (p.echoQ.length > 40) p.echoQ.shift();
      }
      // (1.9.29) for the damage-a-second measure: the most done to any one enemy this moment (a boss is one enemy;
      // a skill that hits a whole pack doesn't count the pack)
      this.noteDamage(e, dmg / potM, real, !!opts.limit); // (1.9.31) its full weight; (1.17) less what Potentials added
      if (e.evKey && this.happening && this.happening.key === e.evKey) {
        // (1.9.47) an event's foe: your share of the event's damage, what it pays you by
        const H = this.happening, pid = this.cur.pid;
        (H.dmgBy || (H.dmgBy = {}))[pid] = (H.dmgBy[pid] || 0) + real;
        H.dealt = (H.dealt || 0) + real;
      }
      if (e.nmOwner != null) {
        e.nmDealt = (e.nmDealt || 0) + real;
        if (e.nmCalib && !opts.limit) this.nmCalibrate(e, real); // (1.9.41) not Dimension Step: it would read as your pace
      }
    }
    if (e.markT > 0 && e.markPid === this.cur.pid && opts.source !== 'mark') e.markAcc += Math.min(dmg, Math.max(0, e.hp));
    this.lastBlow = dmg; // (1.57) for what a kill hands on (Bloodlust)
    if (p.spec === 'sharpshooter' && p.dguard === false && dmg > 0 && (e.bars || (e.nmOwner != null && e.hpBars))) {
      // (1.21.3) breaking one of a hundred-bar boss's bars (a Granted of Caelum, a Nightmare boss) brings her dragon guard back
      const per = e.maxHp / (e.bars || e.hpBars);
      if (Math.ceil(Math.max(0, e.hp - dmg) / per - 1e-9) < Math.ceil(e.hp / per - 1e-9)) {
        p.dguard = true;
        this.emit('dragonGuardBack', { x: p.x, z: p.z, bar: true });
      }
    }
    if (e.wyrmId) dmg = this.wyrmGuard(e, dmg); // (1.61) a wild wyrm never falls: at a tenth it is spent
    if (e.trove) dmg = this.troveGuard(e, dmg, opts); // (1.74) a herald's shield, the ice, a duel; a mark's clock starts
    e.hp -= dmg;
    { const kd = dmg > 0 && opts.source && !opts.dot && !opts.sigEcho && this.kit ? this.kit[opts.source] : null; // (1.51) a class skill in the subclass's element feeds its rule
      if (kd && kd.element === 'fire') this.addBurn(e, 1); else if (kd && kd.element === 'ice') this.addFrost(e, 1); }
    if (dmg > 0 && (e.iceT > 0 || p.sigWoundsOn)) this.sigStruck2(e, dmg, opts); // (1.43) a block of ice keeps half; a Samurai's cut leaves an Open Wound
    if (dmg > 0 && (e.brandT > 0 || e.linkT > 0)) this.sigStruck(e, dmg, opts); // (1.36.3) a Rime Brand shatters; a chain shares
    if (dmg > 0 && p.fus) this.followStruck(e, dmg, opts); // (1.72) what a follow-up's twist does to what it strikes
    if (dmg > 0 && opts.source && p.spec && REACTIONS[p.spec]) this.chainStruck(e, dmg, opts); // (1.55) a skill striking a primed enemy sets off its reaction
    if (dmg > 0 && this.mods.pRule) this.passiveStruck(e, dmg, opts); // (1.58)
    if (dmg > 0 && this.mods.pr) this.prStruck(e, dmg, opts); // (1.62)
    if (dmg > 0 && (p.sigTrance || (opts.source && (p.afterimage || p.spec === 'corsair')))) this.reworkStruck(e, dmg, opts); // (1.67); (1.69) and a blow landed in a Blood Frenzy
    if (!opts.dot && !opts.sigPet && !opts.sigEcho) p.lastHitId = e.id; // (1.39) whom you struck last: the Circling Wyrm goes to it
    if (p.form && p.form.id === 'frostbinder' && dmg > 0 && !p.whiteout && (opts.source === 'basic' || ['q', 'w', 'e'].includes(opts.source))) this.whiteoutGain(opts.source); // (1.16.13)
    if (p.form && p.form.id === 'assassin' && !opts.harvest && dmg > 0) {
      // (1.16.10) the Reaper stores half of all he deals, enemy by enemy, for Final Harvest
      const hv = e.harvest || (e.harvest = {});
      hv[this.cur.pid] = (hv[this.cur.pid] || 0) + dmg * 0.5;
    }
    if (e.def.dummy) {
      // (1.15) the dummy: never falls (it mends instead), and remembers when it was last hit
      e.dummyHitT = this.time;
      if (e.hp < 1) e.hp = e.maxHp;
    }
    if (e.def.lights && e.hp > 0) this.checkLights(e); // (1.11.8)
    if (!opts.dot) e.hitFlash = 0.12; // (1.23) a burn's tick does not flash it white (the fire on it shows instead)
    e.hitAt = this.time; // (0.74) a boss being fought keeps its patience
    if (!opts.dot && this.player) this.player.revealT = BRUSH.reveal; // (2.4.2) a strike from the brush gives you away for a moment
    // (1.13.3) where it was hit from: while it is being fought, its patience is measured from its attacker, not its
    // home (an archer kiting it back from range no longer watches it give up and walk home healing)
    e.fightX = this.player.x;
    e.fightZ = this.player.z;
    if (e.def.thief && dmg > 0 && e.hp > 0) {
      // The Wishthief spills gold as it is hit.
      if (!e.fleeing) {
        e.fleeing = true;
        e.lifeT = THIEF.life;
        this.emit('thiefFlee', { id: e.id, x: e.x, z: e.z });
      }
      e.coinAcc += dmg;
      const step = e.maxHp * 0.1;
      while (e.coinAcc >= step) {
        e.coinAcc -= step;
        const gold = Math.max(1, Math.round(e.goldValue * THIEF.coins));
        p.gold += gold;
        this.emit('thiefCoins', { x: e.x, z: e.z, gold });
      }
    }
    if (e.home && !e.aggro && dist(e.x, e.z, e.home.x, e.home.z) < CONFIG.LEASH_RANGE) {
      e.aggro = true; // hitting a camp enemy wakes it up
      e.returning = false;
    }
    if (!p.dead && !opts.dot) {
      // (1.104) There is no lifesteal any more. Under an Oath (Crimson or Blood) you drain a set share of what you deal
      // (what the old floors gave: half of a basic attack, a third of that from an ability), up to 49% health; the Blood
      // Pact alone, a fifth. Everyone else mends by chance, from the skills named in sim/mend.js.
      if (this.oathLeech(p)) {
        const pact = !this.frenzyActive(p) && !(p.oathOn || p.oathT > 0); // (1.16.13) the Blood Pact alone
        let share = pact ? BLOOD_PACT.drain : OATH.drain;
        if (!opts.basic) share *= OATH.abilityShare;
        const heal = Math.min(dmg * share, Math.max(0, p.stats.maxHp * OATH.hpCap - p.hp));
        if (heal > 0) this.healPlayer(heal, false);
      }
      if (!opts.basic && opts.source && dmg > 0 && !opts.echo) this.mendHit(opts.source);
    }
    this.emit('damage', { who: 'enemy', id: e.id, x: e.x, z: e.z, amount: dmg, crit, stunned, far, basic: !!opts.basic, dot: !!opts.dot, burn: opts.burn ? Math.min(1, (e.burnStacks || 1) / (e.burnCap || 50)) : undefined }); // (1.23) burn: how full the burn is (0..1)
    if ((enlightOf(p) > 0 || this.practice || e.enlTether || e.enlBrand || e.enlSeed) && !opts.dot && dmg > 0) this.enlOnHit(e, dmg, opts); // (1.75) X's and C's marks
    if (p.twMany && !opts.dot) this.twistHit(e, opts); // (1.80) a quest's "catch K with one skill"
    if (p.spec && !opts.dot && dmg > 0) this.awakenHit(e, dmg, opts); // (1.76) Skill Awakenings: the feats, and the awakened
    if (this.mods.job && !opts.job && !opts.dot && dmg > 0) this.jobOnHit(e, dmg, opts); // (1.24) the advanced subclasses' own
    if (!opts.dot && dmg > 0 && e.hp > 0 && this.mods.pot && this.mods.pot.star > 0 && opts.source !== 'potential' && !opts.echo) {
      // (1.17) a Potential: every 7th hit calls down a falling star on what it hit
      p.potHits = (p.potHits || 0) + 1;
      if (p.potHits >= 7) {
        p.potHits = 0;
        this.emit('potStar', { x: e.x, z: e.z, id: e.id });
        this.hitEnemy(e, p.stats.ad * this.mods.pot.star / 100, { source: 'potential' });
      }
    }
    if (!opts.dot && dmg > 0 && e.hp > 0) {
      // (0.70) borrowed: blows that set burns or Hoarfrost (a moment apart on each enemy), Cleave's burns, a Blood Oath's leech
      const bm = this.mods;
      if (bm.hitBurn > 0 && !(e.hitBurnT > this.time)) { e.hitBurnT = this.time + 0.4; this.addBurn(e, bm.hitBurn); }
      if (bm.hitFrost > 0 && !(e.hitFrostT > this.time) && !e.dead) { e.hitFrostT = this.time + 0.5; this.addFrost(e, bm.hitFrost); }
      if (bm.qBurn > 0 && opts.source === 'q' && this.kit.q && this.kit.q.type !== 'bolt' && !e.dead) this.addBurn(e, bm.qBurn);
      if (bm.wFrost > 0 && opts.source === 'w' && !e.dead && !(e.wFrostT > this.time)) { e.wFrostT = this.time + 0.2; this.addFrost(e, bm.wFrost); } // (0.71.4) Glacier Spin
      if (bm.wBurn > 0 && opts.source === 'w' && !e.dead && !(e.wBurnT > this.time)) { e.wBurnT = this.time + 0.25; this.addBurn(e, bm.wBurn); } // Ember Brand on Whirlwind
      const ol = this.perkOf();
      if (ol && ol.leech && !opts.basic && !p.dead) this.healPlayer(dmg * ol.leech, false);
    }
    if (e.def.asker && e.hp > 0) this.askerCheck(e);
    if (e.type === 'vesper' && e.hp > 0 && e.hp < e.maxHp * 0.5 && !p.lacunaSurge && this.lacunaMight() < 1) {
      // (1.8.6) Vesper drives his blade into the tear and rips it open: behind it the Unbound, rank on rank, and
      // something vast looking through. The first of them come out; and through the open tear everything the
      // crossing took from you comes back at once.
      p.lacunaSurge = true;
      this.recalcStats();
      p.hp = p.stats.maxHp;
      const crack = this.obstacles.find((o) => o.id === 'tear');
      const cx = crack ? crack.x : e.x, cz = crack ? crack.z : e.z;
      ['acolyte', 'thrall', 'acolyte', 'thrall', 'thrall'].forEach((type, i) => {
        const a = (i / 5) * TAU;
        const c = this.clampToArena(cx + dCos(a) * 2.5, cz + dSin(a) * 2.5, 1);
        const o = this.spawnEnemy(type, { x: c.x, z: c.z, level: e.level });
        o.x = o.px = c.x;
        o.z = o.pz = c.z;
        if (e.campHp) { o.maxHp = o.hp = Math.round(o.maxHp * e.campHp * 0.35); o.dmgMult *= e.campDmg; }
        o.summoner = e.id;
        o.exp = o.expValue = o.goldValue = 0;
        o.noLoot = true;
        o.home = null;
        o.aggro = true;
        o.state = 'chase';
        this.emit('spawn', { id: o.id, x: c.x, z: c.z });
      });
      this.emit('lacunaSurge', { x: p.x, z: p.z, cx, cz });
    }
    if (e.def.final && e.hp > 0) {
      // The final boss fights in three phases: new attacks at two thirds and one third health.
      const phase = e.hp < e.maxHp / 3 ? 3 : e.hp < (2 * e.maxHp) / 3 ? 2 : 1;
      if (phase > (e.phase || 1)) {
        e.phase = phase;
        e.rainCd = 0;
        e.collapseCd = 2;
        this.emit('bossPhase', { id: e.id, phase, name: e.def.name, x: e.x, z: e.z });
        this.bossLine(e, 'phase' + phase, true);
      }
    }
    if (e.def.boss && !e.enraged && e.hp > 0 && e.hp < e.maxHp * 0.4) {
      e.enraged = true;
      this.emit('enrage', { id: e.id });
    }
    if (e.hp <= 0) this.killEnemy(e, opts.source);
  }

  killEnemy(e, source) {
    if (e.def.dummy) { e.hp = e.maxHp; return; } // (1.15) the training dummy never falls
    const p = this.player;
    const m = this.mods;
    if (e.wyrmId && !e.caught) { e.hp = Math.max(e.hp, e.maxHp * 0.1); if (!(e.spentT > 0)) this.wyrmGuard(e, 0); return; } // (1.61) a wild wyrm never falls
    if (m.pRule === 'pyromancer' && source && e.burnT > 0 && p && !p.dead) this.emberKill(e, e.burnStacks || 0); // (1.60) before its burns go out with it
    if (source && p && p.spec === 'sharpshooter') this.wyrmKill(e); // (1.61) now and then a kill draws a wild wyrm out
    if (e.trove) this.troveFell(e); // (1.74) a Challenger, or a mark, falls
    if (source && p && TROVES[p.spec]) this.troveKill(e); // (1.74) sign, a seed, a map piece, or a meeting by chance
    e.hp = 0;
    e.dead = true;
    if (m.pBloodlust && source && source !== 'p2' && p && !p.dead) this.bloodlustKill(e, this.lastBlow || 0); // (1.57)
    if (m.pRule === 'grovekeeper' && source && p && !p.dead) this.bloomKill(e); // (1.59)
    if (m.pr && source && p && !p.dead) this.prKill(e); // (1.62)
    if (e.burnT > 0 && e.burnStacks > 0) {
      // Wildfire (Pyromancer): the burn jumps to the nearest enemies.
      const h = this.heroByPid(e.burnPid);
      const n = h ? (h === this.cur ? this.mods : h.mods).burnSpread : 0;
      if (h && n > 0) {
        const near = this.enemies.filter((o) => !o.dead && o !== e && o.state !== 'spawn' && dist(o.x, o.z, e.x, e.z) <= 5 + o.radius)
          .sort((a, b) => dist(a.x, a.z, e.x, e.z) - dist(b.x, b.z, e.x, e.z)).slice(0, n);
        if (near.length) this.as(h, () => {
          for (const o of near) {
            this.addBurn(o, e.burnStacks, true);
            this.emit('burnSpread', { x: e.x, z: e.z, tx: o.x, tz: o.z });
          }
        });
      }
    }
    this.removeTelegraph(e);
    if (e.tide && this.tide && this.tide.state === 'on') this.tideFoeDown(e); // (0.84)
    if (e.tide && this.tide && p.possess && source !== 'troop') this.statueXp(STATUE.kill(this.tide.level || 1, FOES[e.type]) * (this.tide.level >= this.statueLvl() - 2 ? 1 : STATUE.low)); // (0.92) the Seraph learns from what it fells
    if (this.quietKills && e.tide) return; // (0.86) a raid fought while you were away: no kills of yours
    this.stats.kills++;
    if (this.mode === 'explore' && source && !e.tide && !this.trial && p && this.map) this.sigilKill(p); // (14 Dec) today's Sigil mission
    if (this.mode === 'explore' && !e.tide && companionOf(p)) {
      // (1.18) a fight it saw you through
      this.bondGain(e.def.boss ? BOND.boss : e.rare ? BOND.rare : e.elite ? BOND.elite : BOND.kill, 'fight');
      if (e.def.boss) this.emit('petReact', { kind: 'cheer', id: companionOf(p) });
      this.kinKill(e); // (1.82) its EXP, and now and then a piece of its gear
    }
    if (this.mode === 'explore') {
      for (const camp of this.camps) {
        for (const slot of camp.slots) {
          if (slot.id === e.id) {
            slot.id = null;
            slot.timer = slot.respawn;
            if (e.def.boss) this.campDown[camp.key] = this.ticks + Math.round(slot.respawn / CONFIG.TICK);
          }
        }
      }
    }
    if (source === 'q' && m.qResetOnKill && p.cd.q > 0) {
      p.cd.q = 0;
      this.emit('cdReset', { slot: 'q' });
    }
    if (source === 'e' && m.eResetOnKill && p.cd.e > 0) {
      p.cd.e = 0;
      this.emit('cdReset', { slot: 'e' });
    }
    if ((source === 'w' || source === 'r') && m[source + 'ResetOnKill'] && p.cd[source] > 0) {
      p.cd[source] = 0;
      this.emit('cdReset', { slot: source });
    }
    if (m.killReset && source !== 'bleed' && source !== 'burn' && source !== 'mark') {
      // Clean Kill (Assassin): a kill brings Q, W and E straight back (not R).
      for (const k of ['q', 'w', 'e']) {
        if (p.cd[k] > 0) {
          p.cd[k] = 0;
          this.emit('cdReset', { slot: k });
        }
      }
      if (m.killResetR > 0 && p.cd.r > 0) this.cdShave('r', m.killResetR);
      if (m.nightcutChain) p.nightcutT = 3; // Nightcut: the next Shadowstrike cuts a crowd
      if (m.killSurge > 0) this.addSurge(m.killSurge, 5, 6); // Shroud of Last Rites (0.61.5)
    }
    if (m.timekeeper) for (const k in p.cd) this.cdShave(k, 0.5 * this.pot('timekeeper'));
    if (m.undying && dist(e.x, e.z, p.x, p.z) <= 8 + e.radius) this.addSurge(0.04 * this.pot('undying'), 10, 6); // Crown of the Undying (0.61.5)
    this.emit('death', { id: e.id, enemyType: e.type, x: e.x, z: e.z, boss: !!e.def.boss, elite: !!e.elite, remnant: e.remnant ? 1 : undefined, old: e.oldCls || undefined });
    if (e.def.boss) this.bossLine(e, 'death', true);
    if (e.def.asker) this.clearWishes();
    if (e.def.shatter) {
      // Glassbound (0.39): the glass gives way a moment after they fall.
      this.falls.push({ x: e.x, z: e.z, r: e.def.shatter.r, t: 0, dur: 1.0, dmg: (e.def.attacks[0].dmg || 10) * e.dmgMult * e.def.shatter.mult, level: e.level, srcId: e.id, tele: null });
    }
    if (e.elite && e.elite.includes('volatile')) {
      // Volatile elites burst a moment after they fall (uses the falling-star warning circles).
      this.falls.push({ x: e.x, z: e.z, r: 3.2, t: 0, dur: 1.2, dmg: (e.def.attacks[0].dmg || 10) * e.dmgMult * 2.5, level: e.level, srcId: e.id, tele: null });
    }
    if (this.mode === 'explore' && this.map.id === 'rift' && this.rift && !e.def.summon && !e.noLoot) this.riftKill(e);
    {
      // Whatever an enemy called up goes with it: a Remnant's shades and wish-stars, the Herald's
      // guards (0.40), and every boss's summons (0.44).
      // A Remnant's shades and wish-stars go with it (and the Herald's guards, 0.40).
      for (const o of this.enemies) {
        if (o.summoner !== e.id || o.dead) continue;
        o.dead = true;
        this.emit('death', { id: o.id, enemyType: o.type, x: o.x, z: o.z, boss: false, elite: false });
      }
    }
    if (e.noLoot) {
      // Called up by a boss (0.44): it pays nothing of its own.
      for (const h of this.heroes) if (h.player.targetId === e.id) h.player.targetId = null;
      return;
    }
    // Everyone in the party who is up and close by gets the rewards: their own gold,
    // their own loot roll, quest credit and a share of the EXP.
    const killer = this.cur;
    // A teammate who fell in the fight still shares in it; a boss is shared with the whole party on the map.
    // (1.87) a shared road map: the killer's party as above, and anyone else who struck it (a stranger who helped is
    // paid as a party member would be: they fought it too, so nobody's kill is stolen)
    const share = !this.party ? [killer] : this.heroes.filter((h) => h === killer || (this.sameSide(h, killer) && (e.def.boss || dist(h.player.x, h.player.z, e.x, e.z) < CONFIG.PARTY_SHARE_RANGE)) || (this.shared && e.hitBy && e.hitBy.has(h.pid)));
    for (const h of share) {
      this.use(h);
      this.killRewards(e, share.length);
    }
    this.use(killer);
    for (const h of this.heroes) if (h.player.targetId === e.id) h.player.targetId = null;
  }

  /**
   * A boss you have outgrown pays less: 10% less for every level you are above it, down to 10%
   * (first kills always pay in full). Rift guardians are your own level.
   */
  bossFalloff(e) {
    if (!e.def.boss || this.mode !== 'explore' || e.riftGuardian) return 1;
    if (!this.player.bossKills[e.type]) return 1;
    const over = this.player.level - (e.level || 1);
    return over <= 0 ? 1 : Math.max(CONFIG.BOSS_FALLOFF_MIN, 1 - CONFIG.BOSS_FALLOFF * over);
  }

  /** What the acting hero gets for a kill. */
  killRewards(e, partySize) {
    const p = this.player;
    if (this.mode === 'explore' && (p.idleT || 0) >= CONFIG.IDLE_NO_REWARD) {
      // Away from the keys: whatever your auto-attacks kill pays nothing until you are back.
      if (!p.idleWarned) {
        p.idleWarned = true;
        this.emit('idleNoReward', { secs: CONFIG.IDLE_NO_REWARD });
      }
      this.questEvent('kill', e);
      return;
    }
    p.idleWarned = false;
    if (this.mode === 'explore' && !this.trial && !e.def.summon) {
      // Bounties and fragments (0.33)
      if (!e.def.thief && !e.def.boss) this.bountyEvent('kill', { map: this.map.id, e }); // (1.99) with the enemy, for the festival's bar
      if (!e.tide) this.keepEvent(e.def.boss ? 'boss' : 'kill', { map: this.map.id, type: e.type }); // (0.80) the Wishkeep's pilgrimages
      if (e.elite && !e.rare && !e.def.boss) this.bountyEvent('elite');
      if (e.rare) {
        this.bountyEvent('storied');
        this.giveMisc('fragment', FRAGMENTS.storied);
        if (this.rng() < SIGIL.storied) this.giveMisc('sigil', 1);
      }
      if (e.def.thief) {
        this.bountyEvent('thief');
        this.giveMisc('fragment', FRAGMENTS.thief);
      }
      if (e.remnant) {
        this.bountyEvent('remnant');
        this.giveMisc('fragment', FRAGMENTS.remnant);
      }
      if (!e.def.thief && !e.tide) this.sandFromKill(e); // (1.90) Recasting Sand
      if (!e.def.thief && !e.tide && !e.def.summon) this.useFromKill(e); // (1.94) a potion, now and then
      this.fieldKill(e); // (1.95) a field boss down, or one more enemy toward its return
      if (e.depth && p.rebirth) {
        // Kindling (0.54): each Depth's own, up to +5 Ember for good (a Primordial always gives one)
        const K = DEEP.kindling, have = p.rebirth.kindling[e.depth] || 0;
        if (have < DEEP.kindlingMax && this.rng() < (e.def.boss ? K.boss : e.elite || e.rare ? K.elite : K.normal)) {
          p.rebirth.kindling[e.depth] = have + 1;
          this.emit('kindling', { depth: e.depth, n: have + 1, max: DEEP.kindlingMax, ember: this.ember(p), x: e.x, z: e.z });
        }
      }
      if (e.elite && !e.rare && !e.def.boss) {
        // Elite spoils (0.49): Wishdust, maybe a fragment, and once in a while the radiant chest it was guarding.
        const S = ELITE_SPOILS;
        const dust = this.keptRate(S.dust[0] + Math.floor(this.rng() * (S.dust[1] - S.dust[0] + 1)));
        p.dust += dust;
        const frag = this.rng() < S.fragment;
        if (frag) this.giveMisc('fragment', 1);
        const chest = !this.instanced() && this.rng() < S.chest;
        if (chest) this.addChestAt(e.x, e.z, 'radiant');
        this.emit('eliteSpoils', { x: e.x, z: e.z, dust, frag, chest });
        if (this.worldTier() === NIGHTMARE_TIER && this.rng() < 0.04) {
          // (1.17) a Nightmare elite, now and then: a Wishglass
          p.wishglass = (p.wishglass || 0) + 1;
          this.emit('wishglass', { n: 1, seal: 0, x: e.x, z: e.z, why: 'a Nightmare elite' });
        }
      }
    }
    if (this.mode === 'explore' && !this.trial) {
      // Exploration surprises (0.29): Wishdust, and a shard from the Wishthief.
      if (e.def.thief) {
        p.tickets++;
        const td = this.keptRate(THIEF.dust);
        p.dust += td;
        p.thieves = (p.thieves || 0) + 1;
        if (this.rng() < GLASS.thief) this.giveMisc('glass', 1);
        this.emit('thiefCaught', { x: e.x, z: e.z, dust: td });
        if (p.thieves >= 10) this.unlockGlow('gold');
      } else if (e.rare) {
        const n = this.keptRate(RARE.dust[0] + Math.floor(this.rng() * (RARE.dust[1] - RARE.dust[0] + 1)));
        p.dust += n;
        this.emit('rareSlain', { name: e.rare, x: e.x, z: e.z, dust: n });
        if (this.rng() < GLASS.storied) this.giveMisc('glass', 1);
      } else if (e.remnant) {
        const rd = this.keptRate(REMNANT.dust);
        p.dust += rd;
        this.emit('remnantSlain', { name: remnantName(e.def), x: e.x, z: e.z, dust: rd });
        if (REMNANT_GLOW[e.type] && this.rng() < REMNANT.glow) this.unlockGlow(REMNANT_GLOW[e.type]);
        if (this.rng() < GLASS.remnant) this.giveMisc('glass', 1);
      }
      if (e.type === 'boss3' && e.def.boss && !e.riftGuardian && (this.worldTier() >= 5 || p.bossKills.asker > 0)) this.unlockGlow('star'); // (1.89) once The Asker has fallen (it was: on World Tier V)
    }
    const fall = this.bossFalloff(e);
    p.gold += Math.round(e.goldValue * fall * (1 + 0.1 * perkRank(p.rebirth, 'fortune'))); // Fortune (Rebirth)
    if (this.mode === 'explore' && (e.def.heavy || this.rng() < CONFIG.TICKET_CHANCE)) {
      p.tickets++;
      this.emit('ticket', { x: e.x, z: e.z });
    }
    if (e.def.boss) {
      if (this.mode === 'arena') {
        if (!this.trial) {
          // (The Weekly Echo's build is fixed for the run: no skill point or key there.)
          p.keys++;
          this.giveSkill(1); // bosses out in the world can be farmed, so they pay in loot instead (1.28: a shard)
          this.emit('bossReward');
        }
      } else if (!e.riftGuardian) this.bossRewards(e, fall);
    }
    const band = levelBandMult((e.level || p.level) - p.level); // near your level pays most (0.49)
    if (band <= 4 && !e.def.boss) this.emit('farLevel', { gap: (e.level || p.level) - p.level });
    this.gainExp(e.expValue * fall * band * (partySize > 1 ? CONFIG.PARTY_EXP : 1));
    this.dropLoot(e, fall);
    if (e.def.boss && this.mode === 'explore' && !e.riftGuardian && this.worldTier() >= 2 && !this.trial) {
      // A streak: tier bosses beaten without being knocked out in between drop more.
      if (p.streak < CONFIG.STREAK_MAX) {
        p.streak++;
        this.emit('streak', { n: p.streak, pct: Math.round(p.streak * CONFIG.STREAK_LOOT * 100) });
      }
    }
    this.loomDrops(e); // (1.10) Skeins and Threads
    this.questEvent('kill', e);
  }

  stepEnemies(dt) {
    const party = this.party;
    let p = this.player;
    for (const e of this.enemies) {
      if ((e.kinBleed || e.kinHarryT > 0) && !e.dead) this.kinFoeStep(e, dt); // (1.82) the Wishkin's Rend and Harry
      if (party && !e.dead) {
        this.use(this.targetFor(e));
        p = this.player;
      }
      // (1.83) held by a Guarding Wishkin: it chases the Wishkin and strikes at it (as its hero, for their armour)
      this.kinDecoy = null;
      if (e.kinOn != null && !e.dead) {
        if (e.kinOnT > 0) e.kinOnT -= dt;
        const kh = this.kinHolder(e);
        if (kh) {
          this.use(kh);
          this.kinDecoy = kh.kinBody;
        }
      }
      p = this.kinDecoy || this.player;
      e.px = e.x;
      e.pz = e.z;
      e.moving = false;
      if (e.dead) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.gazeT > 0) { e.gazeT -= dt; if (e.gazeT <= 0) e.gazeN = 0; } // (1.16.4) Dragon's Gaze
      if (e.lairHold) { this.tickStatuses(e, dt); continue; } // (gear rework, stage 6) a boss waiting for the door stone's choice
      if (e.def.dummy) {
        this.stepDummy(e, dt); // (1.15) the training dummy
        this.tickStatuses(e, dt); // (1.16.22) burns burn on it and Hoarfrost wears off, as on anything (it never falls)
        continue;
      }
      if (e.trial) {
        this.stepTrialFoe(e, dt); // (0.98) the Eternal trial's own
        continue;
      }
      if (e.tide) {
        this.stepTideFoe(e, dt); // (0.81) a Tide's own: for the keep's buildings and heroes
        continue;
      }
      if (e.offerT > 0) {
        // The Asker waits for your answer (0.40); whoever has not answered when time runs out has refused.
        e.offerT -= dt;
        if (e.offerT <= 0) {
          e.offerT = 1e-9; // (still open while the silent refuse)
          for (const pid of [...(e.offerTo || [])]) {
            const h = this.heroes.find((x) => x.pid === pid);
            if (h) this.as(h, () => this.askerAnswer('none'));
          }
          e.offerT = 0;
          e.offerTo = null;
          this.emit('askerResume', { id: e.id });
        }
        continue;
      }
      if (e.mirrorT > 0) e.mirrorT = Math.max(0, e.mirrorT - dt);
      if (e.spiral) this.stepSpiral(e, dt); // (1.10.3)
      if (e.footfalls) this.stepFootfalls(e, dt); // (1.11.2)
      if (e.lightShield) this.stepLight(e, dt); // (1.11.8)
      if (e.def.tick && !e.dead) this.stepTick(e); // (1.11) the Clockless
      if (e.wishedT > 0) {
        // Given what it wanted by a Wishling (0.39): stronger for a while.
        e.wishedT -= dt;
        if (e.wishedT <= 0) e.dmgMult /= e.wishedMult || 1;
      }
      if (e.def.grants && e.state !== 'spawn') {
        e.grantT = (e.grantT ?? e.def.grants.every * 0.5) - dt;
        if (e.grantT <= 0) {
          e.grantT = e.def.grants.every;
          const g = e.def.grants;
          let best = null, bd = g.range;
          for (const o of this.enemies) {
            if (o === e || o.dead || o.def.grants || o.wishedT > 0 || o.state === 'spawn') continue;
            const d = dist(o.x, o.z, e.x, e.z);
            if (d < bd) [best, bd] = [o, d];
          }
          if (best) {
            best.wishedT = g.time;
            best.wishedMult = g.dmg;
            best.dmgMult *= g.dmg;
            this.emit('wished', { id: best.id, from: e.id, x: e.x, z: e.z, tx: best.x, tz: best.z });
          }
        }
      }
      if (e.wyrmId) { this.wyrmStep(e, dt); if (e.dead) continue; } // (1.61) spent, and not caught in time: it flies off
      if (this.tickStatuses(e, dt)) continue; // (1.16.22) its burns, Hoarfrost, marks and bleeds (the dummy's too)
      if (e.kx || e.kz) {
        e.x += e.kx * dt;
        e.z += e.kz * dt;
        const f = dExp(-9 * dt);
        e.kx *= f;
        e.kz *= f;
        if (Math.abs(e.kx) + Math.abs(e.kz) < 0.2) e.kx = e.kz = 0;
      }
      if ((e.def.thief || e.qThief) && !e.cornered) {
        this.stepThief(e, dt); // (1.80) a quest's thief runs the same way; (1.85) until it is cornered
        continue;
      }
      if (e.def.still) {
        this.stepStill(e, dt);
        continue;
      }
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = dHypot(dx, dz) || 0.001;
      const toPlayer = dAtan2(dz, dx);

      if (e.home && e.aggro && e.state !== 'chase' && e.state !== 'spawn') this.drainPatience(e, dist(e.x, e.z, e.home.x, e.home.z), dt);
      switch (e.state) {
        case 'spawn':
          e.t -= dt;
          if (e.t <= 0) e.state = e.waits ? 'waiting' : 'chase';
          break;

        case 'waiting':
          // (1.11.5) a story boss, watching you from its room: it starts when a hero comes within 9 m, or hits it
          e.facing = turnToward(e.facing, toPlayer, 2 * dt);
          if (e.hp < e.maxHp || this.heroes.some((h) => !h.player.dead && dist(h.player.x, h.player.z, e.x, e.z) <= 9 + e.radius)) {
            e.waits = false;
            e.state = 'chase';
            this.emit('bossWakes', { id: e.id, name: e.def.name, x: e.x, z: e.z });
          }
          break;

        case 'stunned':
          e.stunT -= dt;
          if (e.stunT <= 0) {
            e.stunT = 0;
            e.state = 'recover';
            e.t = 0.35;
          }
          break;

        case 'recover':
          e.t -= dt;
          e.facing = turnToward(e.facing, toPlayer, 3 * dt);
          if (e.t <= 0) e.state = 'chase';
          break;

        case 'chase': {
          if (e.home && !this.stepLeash(e, d, dt)) break;
          e.facing = turnToward(e.facing, toPlayer, 7 * dt);
          e.atkCd -= dt;
          if (p.dead) break;
          if (e.def.boss) {
            e.farT = d > 5.5 ? e.farT + dt : 0;
            if (e.rainCd > 0) e.rainCd -= dt;
            if (e.collapseCd > 0) e.collapseCd -= dt;
          }
          if (e.atkCd <= 0) {
            const atk = this.chooseAttack(e, d);
            if (atk && this.canStartAttack(e)) {
              this.startWindup(e, atk, false);
              break;
            }
          }
          let mx = 0;
          let mz = 0;
          let sp = e.def.speed * (e.slowT > 0 ? 1 - e.slow : 1) * (e.swift ? 1.4 : 1) * (e.move || 1) * (e.def.jerk ? (Math.floor(this.time * 1.25) % 2 ? 2.4 : 0) : 1); // (1.11) the Seam's held: still, then a lurch
          if (e.def.ai === 'ranged') {
            const [min, max] = e.def.band;
            if (d > max) {
              mx = dx / d;
              mz = dz / d;
            } else if (d < min) {
              mx = -dx / d;
              mz = -dz / d;
              sp *= 0.8;
            } else {
              e.strafeT -= dt;
              if (e.strafeT <= 0) {
                e.strafe *= -1;
                e.strafeT = 1.5 + this.rng() * 2;
              }
              mx = (-dz / d) * e.strafe;
              mz = (dx / d) * e.strafe;
              sp *= 0.45;
            }
          } else {
            const stop = e.def.attacks[0].trigger * 0.8;
            if (d > stop) {
              mx = dx / d;
              mz = dz / d;
              // Close but cannot catch you: speed up the longer the chase goes on.
              if (d < 14) e.chaseT += dt;
              sp *= 1 + Math.min(CONFIG.CHASE_RAMP_MAX, Math.max(0, e.chaseT - CONFIG.CHASE_RAMP_DELAY) * CONFIG.CHASE_RAMP_RATE);
            }
          }
          if (mx || mz) {
            e.x += mx * sp * dt;
            e.z += mz * sp * dt;
            e.moving = true;
          }
          break;
        }

        case 'windup': {
          const atk = e.atk;
          e.t += dt;
          const remain = e.dur - e.t;
          if (remain > atk.lockAt) e.aim = turnToward(e.aim, toPlayer, 5 * dt);
          e.facing = e.aim;
          if (atk.leap && remain > atk.lockAt) {
            // The landing spot follows you until the last moment.
            const c = this.clampToArena(p.x, p.z, e.radius);
            e.leapX = c.x;
            e.leapZ = c.z;
          }
          if (atk.pull) {
            // Collapse: everything near is dragged in toward the coming burst. Dash out!
            for (const h of this.heroes) {
              const hp = h.player;
              if (hp.dead || hp.dash || hp.leap) continue;
              const dd = dist(hp.x, hp.z, e.x, e.z);
              if (dd > 16 || dd < e.radius + 0.6) continue;
              hp.x += ((e.x - hp.x) / dd) * atk.pull * dt;
              hp.z += ((e.z - hp.z) / dd) * atk.pull * dt;
            }
          }
          if (e.tele) {
            this.positionTelegraph(e, e.tele);
            e.tele.t = e.t;
            e.tele.cue = remain <= CONFIG.PARRY_CUE_LEAD;
          }
          e.cue = remain <= CONFIG.PARRY_CUE_LEAD ? 1 : 0;
          if (e.feintAt && e.t >= e.feintAt) {
            // (1.8.6) a feint: it breaks off, and something else comes, quicker than it should
            e.feintAt = 0;
            this.removeTelegraph(e);
            e.cue = 0;
            this.emit('feint', { id: e.id, x: e.x, z: e.z });
            const next = this.chooseAttack(e, d);
            if (next && next !== atk && next.shape !== 'call') {
              this.startWindup(e, next, true);
              e.dur = Math.max(0.35, e.dur * 0.65);
              if (e.tele) e.tele.dur = e.dur;
              if (e.teles) for (const t of e.teles) t.dur = e.dur;
            } else {
              this.startWindup(e, atk, true); // the same blow again, from the start, faster
              e.dur = Math.max(0.35, e.dur * 0.6);
              if (e.tele) e.tele.dur = e.dur;
              if (e.teles) for (const t of e.teles) t.dur = e.dur;
            }
            break;
          }
          if (remain <= 0) this.resolveAttack(e, atk);
          break;
        }

        case 'charge': {
          const atk = e.atk;
          e.t += dt;
          const sp = atk.length / atk.chargeDur;
          e.x += dCos(e.aim) * sp * dt;
          e.z += dSin(e.aim) * sp * dt;
          e.moving = true;
          if (!e.chargeHit && d < e.radius + p.radius + 0.45) {
            e.chargeHit = true;
            if (this.kinDecoy) this.kinHit(e, atk.dmg * e.dmgMult, nightmareBlow(atk.windup)); // (1.83) into the Wishkin's Ward
            else {
              // (15 Dec) a charge marked parryable is (it never was: the Husk's lurch, the thrusts). It reaches you up to
              // its dash's length after its flash, so a parry pressed in time for the flash still holds for it
              if (atk.parryable && !(p.parryT > 0) && p.parryAt != null && this.time - p.parryAt <= this.parry.window * this.mods.parryWindow + e.t) {
                p.parryT = 0.01; p.parryAge = Math.max(0, this.time - p.parryAt - e.t);
              }
              this.hitPlayer(atk.dmg * e.dmgMult, { parryable: !!atk.parryable, src: e, blowPct: nightmareBlow(atk.windup) });
            }
          }
          if (this.kinDecoy && !e.chargeHero) {
            // (1.83) a charge at the Wishkin still runs over its hero, if they stand in its path
            const hp = this.player;
            if (!hp.dead && dist(hp.x, hp.z, e.x, e.z) < e.radius + hp.radius + 0.45) {
              e.chargeHero = true;
              this.hitPlayer(atk.dmg * e.dmgMult, { parryable: false, src: e, blowPct: nightmareBlow(atk.windup) });
            }
          }
          const edge = dHypot(e.x, e.z) > this.radius - e.radius;
          if (e.t >= e.dur || edge) {
            e.state = 'recover';
            e.t = atk.recover * (e.tempo || 1);
            e.atkCd = (e.def.atkCd[0] + this.rng() * (e.def.atkCd[1] - e.def.atkCd[0])) * (e.tempo || 1);
          }
          break;
        }
      }
    }

    this.kinDecoy = null;
    p = this.player;
    // Keep bodies from overlapping.
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = dHypot(dx, dz) || 0.001;
        const overlap = a.radius + b.radius - d;
        if (overlap > 0) {
          const wa = a.def.heavy ? 0.15 : 0.5;
          const wb = b.def.heavy ? 0.15 : 0.5;
          const total = wa + wb;
          a.x -= (dx / d) * overlap * (wa / total);
          a.z -= (dz / d) * overlap * (wa / total);
          b.x += (dx / d) * overlap * (wb / total);
          b.z += (dz / d) * overlap * (wb / total);
        }
      }
      if (!p.dead && !p.dash && !p.leap && a.state !== 'charge') {
        const dx = a.x - p.x;
        const dz = a.z - p.z;
        const d = dHypot(dx, dz) || 0.001;
        const overlap = a.radius + p.radius - d;
        if (overlap > 0) {
          if (a.def.heavy) {
            const c = this.clampToArena(p.x - (dx / d) * overlap, p.z - (dz / d) * overlap, p.radius);
            p.x = c.x;
            p.z = c.z;
          } else {
            a.x += (dx / d) * overlap;
            a.z += (dz / d) * overlap;
          }
        }
      }
      const c = this.clampToArena(a.x, a.z, a.radius);
      a.x = c.x;
      a.z = c.z;
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  // =========================================================================
  // Projectiles
  // =========================================================================
  /** @param dt normal step  @param edt step for enemy projectiles (shorter while time is slowed) */
  stepProjectiles(dt, edt) {
    let p = this.player;
    const party = this.party;
    for (const pr of this.projectiles) {
      if (party && pr.owner !== 'enemy') {
        this.use(this.heroByPid(pr.pid ?? 0) || this.heroes[0]); // its damage uses its owner's stats
        p = this.player;
      }
      const d = pr.owner === 'enemy' ? edt : dt;
      if (pr.kind === 'orb') {
        this.stepOrb(pr, d);
        continue;
      }
      if (pr.kind === 'kunai') {
        this.stepKunai(pr, d);
        continue;
      }
      if (pr.kind === 'shot2') {
        this.stepShot2(pr, d); // (1.14)
        continue;
      }
      if (pr.kind === 'sig') {
        this.stepSig(pr, d); // (1.36)
        continue;
      }
      if (pr.targetId != null) {
        // Basic-attack shots curve toward their target so they do not miss.
        const t = this.enemyById(pr.targetId);
        if (t) {
          let a = dAtan2(t.z - pr.z, t.x - pr.x);
          if (pr.arc > 0) {
            // (0.60.2) Hurricane's arrows swing round to it, turning harder the longer they fly
            a = turnToward(dAtan2(pr.vz, pr.vx), a, pr.arc * d);
            pr.arc += 9 * d;
          }
          pr.vx = dCos(a) * pr.speed;
          pr.vz = dSin(a) * pr.speed;
        }
      }
      if (pr.seek > 0 && pr.owner === 'enemy' && !pr.reflected) {
        // a seeking shot leans toward the nearest hero (or the Guarding Wishkin it was loosed at, 1.83)
        let tgt = null, td = 1e9;
        for (const h of this.heroes) { if (h.player.dead) continue; const dd = dist(h.player.x, h.player.z, pr.x, pr.z); if (dd < td) { td = dd; tgt = h.player; } }
        if (pr.kin != null) { const kq = this.heroByPid(pr.kin); if (kq && kq.player.kinX != null && kq.player.kin && kq.player.kin.stance === 'guard') tgt = { x: kq.player.kinX, z: kq.player.kinZ }; }
        if (tgt) {
          const cur = dAtan2(pr.vz, pr.vx);
          const na = turnToward(cur, dAtan2(tgt.z - pr.z, tgt.x - pr.x), pr.seek * d);
          pr.vx = dCos(na) * pr.speed;
          pr.vz = dSin(na) * pr.speed;
        }
      }
      pr.px = pr.x;
      pr.pz = pr.z;
      pr.x += pr.vx * d;
      pr.z += pr.vz * d;
      pr.life -= d;
      if (pr.life <= 0 || dHypot(pr.x, pr.z) > this.radius + 4) {
        pr.dead = true;
        if (pr.pool && pr.owner === 'enemy') this.addPool(this.enemyById(pr.srcId), pr.x, pr.z, pr.pool);
        continue;
      }
      if (pr.owner === 'enemy') {
        // (0.71.4) Glacier Spin: a Warrior spinning in ice sends shots back, outward, as their own
        let ring = null; // (0.81.3) and the Rime Halo, round a Rogue and each of their Shadows
        const sh = this.heroes.find((x) => {
          const q = x.player;
          if (q.dead) return false;
          if (q.frostSpinT > 0 && dist(pr.x, pr.z, q.x, q.z) <= (q.frostSpinR || 3.5) + pr.radius) return (ring = { x: q.x, z: q.z });
          if (q.rimeT > 0) return (ring = this.rimeCenters(x).find((c) => dist(pr.x, pr.z, c.x, c.z) <= q.rimeR + pr.radius) || null);
          return false;
        });
        if (sh) {
          const hp = sh.player;
          const oa = dAtan2(pr.z - ring.z, pr.x - ring.x);
          const sp = Math.max(pr.speed || 12, dHypot(pr.vx, pr.vz)) * 1.5;
          pr.vx = dCos(oa) * sp;
          pr.vz = dSin(oa) * sp;
          pr.x += pr.vx * d;
          pr.z += pr.vz * d;
          pr.owner = 'player';
          pr.reflected = true;
          pr.walled = true;
          pr.pid = sh.pid;
          pr.life = 3;
          pr.seek = 0;
          pr.dmg = pr.dmg * 2.5 + hp.stats.ad;
          this.emit('reflect', { x: pr.x, z: pr.z });
          continue;
        }
      }
      if (pr.owner === 'enemy' && this.walls.length) {
        const wl = this.walls.find((x) => this.wallDist(x, pr.x, pr.z) <= pr.radius);
        if (wl) {
          // Rimewall: the shot flies back, belonging to the Frostbinder who raised the wall.
          const h = this.heroByPid(wl.pid) || this.heroes[0];
          const nx = -dSin(wl.rot), nz = dCos(wl.rot); // the wall's face
          const dot = pr.vx * nx + pr.vz * nz;
          pr.vx = (pr.vx - 2 * dot * nx) * 1.5;
          pr.vz = (pr.vz - 2 * dot * nz) * 1.5;
          pr.x += pr.vx * d;
          pr.z += pr.vz * d;
          pr.owner = 'player';
          pr.reflected = true;
          pr.walled = true;
          pr.pid = h.pid;
          pr.life = 3;
          pr.dmg = pr.dmg * 2.5 + h.player.stats.ad;
          this.emit('reflect', { x: pr.x, z: pr.z });
          continue;
        }
      }
      if (pr.owner === 'enemy' && pr.kin != null && !pr.spent) {
        // (1.83) loosed at a Guarding Wishkin: it strikes its Ward if it reaches it
        const kh = this.heroByPid(pr.kin), kq = kh && kh.player;
        if (kq && kq.kinX != null && kq.kin && kq.kin.stance === 'guard' && !(kq.kinBroken > 0) && dist(pr.x, pr.z, kq.kinX, kq.kinZ) < pr.radius + KIN.guard.body) {
          this.as(kh, () => this.kinHit(this.enemyById(pr.srcId), pr.dmg, pr.blowPct || 0));
          pr.dead = true;
          if (pr.pool) this.addPool(this.enemyById(pr.srcId), pr.x, pr.z, pr.pool);
          continue;
        }
      }
      if (pr.owner === 'enemy') {
        if (party) {
          // Whoever it reaches first.
          const h = this.heroes.find((x) => !x.player.dead && dist(pr.x, pr.z, x.player.x, x.player.z) < pr.radius + x.player.radius);
          if (h) {
            this.use(h);
            p = this.player;
          }
        }
        if (!pr.spent && !p.dead && dist(pr.x, pr.z, p.x, p.z) < pr.radius + p.radius) {
          const res = this.hitPlayer(pr.dmg, { parryable: pr.parryable, src: this.enemyById(pr.srcId), proj: pr, blowPct: pr.blowPct || 0 });
          if (pr.grievous && res === 'hit') {
            // (1.10.3) a grievous bolt: healing halved for a while (so an Oath's drain alone can't shrug off a boss's volleys)
            if (!(p.woundT > 0)) this.emit('wounded', { x: p.x, z: p.z, secs: pr.grievous });
            p.woundT = Math.max(p.woundT || 0, pr.grievous);
          }
          if (res === 'parried') {
            this.emit('reflect', { x: pr.x, z: pr.z });
          }
          else if (res === 'dodged') pr.spent = true;
          else {
            pr.dead = true;
            if (pr.pool) this.addPool(this.enemyById(pr.srcId), pr.x, pr.z, pr.pool);
          }
        }
      } else {
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          if (dist(pr.x, pr.z, e.x, e.z) < pr.radius + e.radius) {
            if (pr.pierce) {
              // Farsight: a piercing shot hits each enemy in its path once, and keeps going.
              if (pr.pierce.includes(e.id)) continue;
              pr.pierce.push(e.id);
              pr.targetId = null;
            } else pr.dead = true;
            if (pr.kind) {
              // The hero's own shot: an arrow, a spark or a fire bolt.
              if (pr.bleed > 0) {
                e.bleedT = 3;
                e.bleedDps = (p.stats.ad * pr.bleed) / 3;
                e.bleedFire = this.cls === 'mage'; // a mage's Ignite burns rather than bleeds
              }
              if (pr.slot === 'q' && this.mods.qBurn > 0 && !e.dead) this.addBurn(e, this.mods.qBurn); // Everything Burns
              if (pr.basic && this.mods.basicBurn > 0 && !e.dead) this.addBurn(e, this.mods.basicBurn);
              this.hitEnemy(e, pr.dmg, { basic: !!pr.basic, noTail: !!pr.noTail, gale: !!pr.gale, source: pr.basic ? 'basic' : pr.slot, forceCrit: pr.forceCrit, critBonus: pr.critBonus || 0 });
              if (pr.fold) {
                // (0.81.5) the arrows folded into this one (Crosswind's, Hurricane's on the same target) land with
                // it: each kind its own hit, its own crit roll, and its own Tailwind for every arrow in it
                for (const f of pr.fold) if (!e.dead) this.hitEnemy(e, f.dmg, { basic: true, noTail: !f.tails, tails: f.tails || 0, gale: !!f.gust, source: 'basic', critBonus: 0 });
                pr.fold = null;
              }
              const m = this.mods;
              if (m.frostMax > 0 && !e.dead) {
                // Hoarfrost (Frostbinder)
                const n = pr.basic ? m.basicFrost : pr.kind === 'mote' ? m.moteFrost : pr.slot === 'q' && pr.ice ? m.qFrost : 0;
                if (n > 0) this.addFrost(e, n);
              }
              if (pr.splash) {
                for (const o of this.enemies) {
                  if (o === e || o.dead || o.state === 'spawn') continue;
                  if (dist(o.x, o.z, pr.x, pr.z) > pr.splash + o.radius) continue;
                  if (pr.slot === 'q' && this.mods.qBurn > 0) this.addBurn(o, 1);
                  this.hitEnemy(o, pr.dmg * pr.splashMult, { source: pr.slot });
                  if (pr.ice && m.frostMax > 0 && !o.dead) this.addFrost(o, m.qSplashFrost || 1);
                }
                this.emit('burst', { x: pr.x, z: pr.z, radius: pr.splash, ice: !!pr.ice });
              }
            } else {
              // An enemy projectile you parried back (or a Rimewall threw back).
              this.hitEnemy(e, pr.dmg, { canCrit: false });
              if (pr.walled && this.mods.frostMax > 0 && !e.dead) this.addFrost(e, this.mods.frostMax);
              if (!e.dead) {
                if (e.def.boss) this.addPosture(e, 1, false);
                else this.stun(e, 1.2);
              }
            }
            break;
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);
  }

  // =========================================================================
  // Waves
  // =========================================================================
  startWave() {
    const w = this.wave;
    w.n++;
    w.queue = buildWave(w.n, this.streamRng('wave', w.n));
    if (this.ring && w.n >= RING.granted.from) {
      // (0.66) from wave 50 the Granted come to the Ring too (never in place of a boss)
      const g = this.streamRng('granted', w.n);
      w.queue = w.queue.map((t) => (!(ENEMIES[t] && ENEMIES[t].boss) && g() < RING.granted.share ? RING.granted.types[Math.floor(g() * RING.granted.types.length)] : t));
    }
    if (this.ring && (w.n === 25 || w.n === RING.granted.from || (w.n > 25 && w.n === w.startN))) this.emit('ringDeep', { n: w.n, ember: RING.ember(w.n), animus: RING.animus(w.n) });
    if (this.twist === 'swarm') {
      // (0.60) Swarm: a third more of the floor's own kinds (never another boss), each a quarter weaker (enemyScale)
      const small = w.queue.filter((t) => !(ENEMIES[t] && ENEMIES[t].boss));
      for (let i = 0; i < Math.ceil(small.length / 3); i++) w.queue.push(small[i % small.length]);
    }
    w.total = w.queue.length;
    w.phase = 'active';
    w.spawnT = 0;
    w.maxAlive = Math.min(10, 5 + Math.floor(w.n / 2));
    w.hurt = false; // any hero hurt on this floor (no Flawless bonus)
    w.startTick = this.ticks;
    this.player.undyingUsed = false;
    const boss = w.n % CONFIG.BOSS_EVERY === 0;
    this.emit('waveStart', { n: w.n, boss, bossName: boss ? ENEMIES[w.queue[0]].name : '' });
  }

  stepWave(dt) {
    if (this.practice) return; // (1.74.23) the Practice Yard: no waves, only what is asked for
    const w = this.wave;
    const p = this.player;
    if (p.dead) return;
    if (w.phase === 'intermission') {
      if (this.ring && !this.ring.caught) this.ringCatchUp();
      if (this.offer) return; // the next wave waits for the augment pick
      if (this.ring && this.ring.hold) return; // (0.59) ...and, after a boss, for you to take the spoils home or push on
      w.timer -= dt;
      if (w.timer <= 0) this.startWave();
      return;
    }
    w.spawnT -= dt;
    if (w.queue.length && this.enemies.length < w.maxAlive && w.spawnT <= 0) {
      const e = this.spawnEnemy(w.queue.shift());
      if (this.ring && e) {
        this.setPace(e, RING.pace(w.n), RING.tempo(w.n), RING.move(w.n)); // (0.65) faster from wave 20
        if (RING.ember(w.n)) e.ember = RING.ember(w.n); // (0.66) Ember from wave 25
        if (RING.animus(w.n)) e.animusNeed = RING.animus(w.n); // and Animus from wave 50
      }
      w.spawnT = 0.35; // (0.62) a quicker trickle: the floor fills faster (was 0.55 s)
    }
    if (!w.queue.length && this.enemies.length === 0) {
      w.cleared = w.n;
      this.clearTick = this.ticks; // Weekly Echo tie-break: how soon this floor fell
      w.phase = 'intermission';
      w.timer = CONFIG.INTERMISSION;
      this.bestWave = Math.max(this.bestWave, w.n);
      this.projectiles = [];
      this.healPlayer(p.stats.maxHp * (this.twist === 'dry' ? 1 : CONFIG.WAVE_CLEAR_HEAL), true); // (0.60) Dry Spell: a full heal
      p.potions = Math.min(CONFIG.MAX_POTIONS, p.potions + 1);
      for (const l of this.loot) l.magnet = true;
      const boss = w.n % CONFIG.BOSS_EVERY === 0;
      const base = 10 + 4 * w.n + (boss ? 80 : 0);
      // Skill bonuses: Flawless (nobody took damage) and Swift (cleared under par time).
      const secs = (this.ticks - (w.startTick || this.ticks)) * CONFIG.TICK;
      const par = boss ? CONFIG.PAR_BOSS : CONFIG.PAR_BASE + CONFIG.PAR_PER_ENEMY * w.total;
      const flawless = !w.hurt;
      const swift = secs <= par;
      const gold = base + (flawless ? base : 0) + (swift ? Math.round(base * 0.5) : 0);
      for (const h of this.heroes) {
        const was = this.cur;
        this.use(h);
        this.player.gold += gold;
        if (flawless) {
          this.player.potions = Math.min(CONFIG.MAX_POTIONS, this.player.potions + 1);
          this.rerolls++;
        }
        this.use(was);
      }
      this.emit('waveClear', { n: w.n, boss, gold, flawless, swift, secs: Math.round(secs), par: Math.round(par) });
      if (this.ring) {
        // (0.59) the run's spoils grow; after a boss they are safe, and you may take them home
        const r = this.ring;
        r.pot += ringGain(r, w.n, boss, this.player.level);
        r.wave = w.n;
        if (boss) r.hold = true; // the next wave waits: take it all home, or push on
        this.emit('ringGain', { n: w.n, boss, kind: r.kind, pot: ringWhole(r.pot) });
        this.ringGive(); // (0.65) paid out as each wave falls
      }
      this.questEvent('wave', w.n);
      // Augments: a pick after every odd wave, and a stronger one after every boss.
      if (w.n % 2 === 1 || boss || this.twist === 'draft') this.makeOffer(boss); // (0.60) Deep Draft: every floor
    }
  }

  // =========================================================================
  // Exploration
  // =========================================================================
inTown() {
    return this.mode === 'explore' && this.map.safe;
  }
  /** (0.98) The Seraph in a night or the trial: it mends nothing by itself (the keep's rest is not for it then). */
  seraphFighting(p = this.player) {
    return !!p.possess && ((!!this.tide && this.tide.state === 'on') || !!this.eternalTrial);
  }

  /** Where the hero is, for the HUD. */
  zone() {
    const m = this.map;
    const r = this.rift;
    if (m.id === 'rift' && r) {
      const clock = `${Math.floor(r.timeLeft / 60)}:${String(Math.floor(r.timeLeft % 60)).padStart(2, '0')}`;
      const sub = r.state === 'done' ? (r.won ? 'cleared · H or the portal to go home' : 'finished · H or the portal to go home') : r.state === 'guardian' ? `the guardian has come · ${clock}` : r.state === 'late' ? 'out of time · you can still finish it' : `${Math.min(100, Math.floor((100 * r.progress) / r.need))}% · ${clock}`;
      return { name: `Echo Rift · Tier ${r.tier}`, sub };
    }
    if (m.id === KEEP.map && this.tide) {
      const t = this.tide; // (0.80)
      const h = (this.keepBuilds || []).find((b) => b.id === 'hearth');
      const up = (this.troops || []).filter((tr) => !tr.dead).length;
      return { name: m.name, sub: t.state === 'won' ? 'morning · the keep held' : t.state === 'lost' ? 'morning · the Hearth went dark' : `${t.raid ? 'Raid' : 'Tide'}${t.level ? ` · Night ${t.level}` : ''}${t.omen ? ` · ${OMENS[t.omen].name}` : ''} · wave ${t.wave} of ${t.waves || KEEP.tide.waves} · Hearth ${h ? Math.ceil((h.hp / h.max) * 100) : 0}% · ${up} of ${(this.troops || []).length} heroes standing · ${this.player.keep.faith} Faith` };
    }
    if (m.id === KEEP.map && this.player.keep) {
      const k = this.player.keep, top = Math.min(NIGHT.max, (k.nightMax || 0) + 1), nx = Math.max(1, Math.min(top, k.night || top));
      // (0.99.4) and the Night that holding N (or the Hearth) will call, which [ and ] change
      // (1.71.9) Ko Ko: "confusing tip ... '[ or ] to change'": which night, and what each key does, in words
      const next = this.keepVisit ? '' : ` · next siege: Night ${nx}${nx > (k.nightMax || 0) ? ' (new)' : ''} · press [ for an easier night, ] for a harder one`; // (1.13.8) it read "([ ])"
      return { name: m.name, sub: `Tier ${KEEP.tiers[k.tier].numeral} · ${k.faith.toLocaleString('en-US')} Faith · ${(k.stone || 0).toLocaleString('en-US')} Wishstone${next}` };
    }
    const dn = this.depthNow();
    if (dn) return { name: m.name, sub: `Depth ${DEEP.depths[dn].numeral} · Resonance ${this.ember()} of ${DEEP.depths[dn].ember}` }; // (0.54); (14 Dec) Resonance
    const tier = this.worldTier();
    if (tier >= 2 && !m.safe) {
      // (1.16.20) on Nightmare, how hard its foes are now, as a boss's crest says it: the rank of their health over
      // their tier V selves (they rise to match the strongest hero here), boss or no boss
      const nm = tier === NIGHTMARE_TIER ? this.nightmareMobRank() : null;
      return { name: m.name, sub: `${tierLabel(tier)}${nm ? ` · ${nm.band.name} ${nm.rank} (×${Math.round(nm.mult).toLocaleString('en-US')} Peril V health)` : ''} · enemy level ${CONFIG.ENDGAME_LEVEL}` };
    }
    if (this.portalOn && this.portalArmed) return { name: m.name, sub: `travelling to ${this.portalOn.name}…` };
    if (m.safe) return { name: m.name, sub: 'safe · you heal here' };
    return { name: m.name, sub: m.level === m.levelMax ? `enemy level ${m.level}` : `enemy levels ${m.level} to ${m.levelMax}` };
  }

  /**
   * Switch to another exploration map. `from` is the map you came from, so you
   * arrive at the portal that leads back to it (or in the middle if there is none).
   */
  loadMap(id, from = null) {
    this.nmRankKeep = null; // (1.16.20) a new map, new foes
    this.glassChest = null; // (1.17) and no chest until it is looked for
    this.chestLooked = false;
    this.player.keepWalk = false; // (0.91) walking over the shoulder ends at the Waygate
    if (this.player.possess) {
      this.leaving = true;
      try { this.possessEnd(false); } finally { this.leaving = false; } // (0.92) and the Seraph stays home
    }
    this.clearWishes(); // the Asker's wishes stay in the Starwell (0.40)
    if (this.map && this.mode === 'explore' && !this.trial && !this.instanced()) this.chestMaps[this.map.id] = { chests: this.chests, refill: this.chestRefill || [] };
    if (id !== 'rift' && this.rift) {
      // Leaving an Echo Rift ends it.
      if (this.rift.state !== 'done') this.emit('riftEnd', { tier: this.rift.tier, won: false });
      this.rift = null;
    }
    if (id !== 'delve' && this.delve) this.delve = null; // leaving a delve ends it (0.46)
    const map = (this.map = id === 'rift' && this.rift ? buildRiftMap(this.rift.theme, this.rift.seed) : id === 'delve' && this.delve ? buildDelveRoom(this.delve.route[this.delve.room], this.delve.seed + this.delve.room) : id === KEEP.map ? buildKeepMap(keepStage(this.player.keep)) : buildMap(id)); // (0.82.1) the keep, as grown
    const actor = this.cur;
    const p = this.player;
    this.radius = map.radius;
    p.lacunaSurge = false; // (1.8) the tear torn open: only ever in that fight
    if (p.limitT > 0) { p.limitT = 0; p.limitMarks = null; } // (1.8) a Step never crosses a map
    this.stopT = 0;
    if (p.stats) this.recalcStats(); // (1.8) Lacuna takes most of your strength, and the crack gives it back
    if ((id === 'town' || id === 'sunmere') && !this.travelHook) map.obstacles = map.obstacles.filter((o) => o.kind !== 'npc' || this.npcHere(o.id)); // (0.45) Tomas, after; (0.58.1) on the server, each player's game shows its own
    if (id === KEEP.map) {
      // (0.80) the Wishkeep: begun on the first visit; only the settlers who have come so far
      this.keepStart();
      const here = new Set(settlersAt(this.player.keep ? this.player.keep.tier : 1));
      map.obstacles = map.obstacles.filter((o) => o.kind !== 'npc' || here.has(o.id));
    }
    this.tide = null; // (0.80) a Tide ends when you leave
    if (this.mode === 'explore' && !this.trial) this.sideStoryProps(map);
    this.edricHere = false;
    this.obstacles = map.obstacles;
    this.enemies = [];
    this.projectiles = [];
    this.loot = [];
    this.telegraphs = [];
    this.zones = [];
    this.shadows = [];
    this.turrets = []; // (1.31)
    this.walls = [];
    this.delayed = [];
    this.falls = []; // the final boss's falling stars (stepFalls)
    this.cages = []; // (1.10.3)
    this.slowT = 0;
    this.keepOwner = id === KEEP.map && this.cur ? this.cur.pid : null; // (0.82.2) whose keep this copy is (visitors may come)
    this.keepOwnerName = id === KEEP.map && this.cur ? this.cur.name || null : null;
    this.keepTierShown = id === KEEP.map && this.player.keep ? this.player.keep.tier : 1;
    this.keepArrive(); // (0.81) the Wishkeep's heroes and buildings (none anywhere else)
    let gate = map.portals.find((g) => g.to === from) || this.crossingFor(map, from); // (1.0) back from the Deep or Caelum: at its crossing
    // (1.74.30) Ko Ko: "Going to the next map brought the player to the center of haven, which seems odd having travelled
    // from another map": from a map with no way back (Bram's yard, behind Haven), in at the town's edge, walking in
    if (!gate && from && MAPS[from] && MAPS[from].tutorial) gate = this.edgeIn(map);
    const at = gate ? this.insideGate(map, gate) : null; // a few steps inside the portal
    const mid = !gate && map.centre; // (0.99.10) logged in or by the Waygate: the middle of the keep (or the Verge)
    p.x = p.px = gate ? at.x : mid ? mid.x : 0;
    p.z = p.pz = gate ? at.z : mid ? mid.z : 0;
    if (gate) p.facing = at.facing;
    else if (mid) p.facing = mid.facing;
    p.moveTarget = null;
    p.targetId = null;
    p.dash = null;
    p.leap = null;
    p.atkWind = 0;
    const arrive = (q, i) => {
      // The party arrives in a little cluster.
      const a = (i / Math.max(1, this.heroes.length)) * TAU;
      q.x = q.px = p.x + (i ? dCos(a) * 1.6 : 0);
      q.z = q.pz = p.z + (i ? dSin(a) * 1.6 : 0);
      q.facing = p.facing;
      q.moveTarget = null;
      q.targetId = null;
      q.dash = null;
      q.leap = null;
      q.atkWind = 0;
      if (i) this.pushOut(q, q.radius);
      // (1.8.5) toggles left on stay on (they used to go off with every new map)
      this.portalT = 0;
      this.portalOn = null;
      this.portalArmed = false; // must step off the arrival portal before it works again
      this.wayT = 0;
      this.wayArmed = false;
      if (!q.visited.includes(map.id) && map.id !== 'rift') {
        q.visited.push(map.id);
        this.emit('discovered', { id: map.id, name: map.name });
      }
    };
    arrive(p, 0);
    if (this.party) {
      let i = 1;
      for (const h of this.heroes) {
        if (h === actor) continue;
        this.use(h);
        arrive(this.player, i++);
      }
      this.use(actor);
    }
    { // (14 Dec) a Sigil, found the first time its area is walked into (every hero here)
      const sid = this.mode === 'explore' && !this.trial ? sigilOfMap(id) : null;
      if (sid) for (const h of this.heroes) { const hp = h.player; if (hp && !(hp.sig || (hp.sig = {}))[sid]) { hp.sig[sid] = { lv: 1, xp: 0 }; if (h === this.cur) this.emit('sigilFound', { id: sid, name: SIGILS[sid].name }); } }
    }
    // Every spawn point is a "camp" of one enemy that comes back after a while. A camp beaten
    // before you left stays beaten until its timer runs out: leaving and coming back does not
    // bring a boss back early (campDown is kept in the save, so reloading does not either).
    this.camps = map.spawns.map((def, i) => ({ def, key: `${map.id}:${i}`, slots: [{ type: def.type, id: null, timer: 0, respawn: def.respawn || CONFIG.RESPAWN_TIME }] }));
    for (const camp of this.camps) {
      const left = (this.campDown[camp.key] || 0) - this.ticks;
      for (const slot of camp.slots) {
        if (slot.type === 'weight' && this.questState('l4_kept') === 'done' && this.questState('l4_letgo') !== 'done') { slot.timer = 1e9; continue; } // (Act IV) her last moment is yours alone
        if (left > 0) slot.timer = left * CONFIG.TICK;
        else slot.id = this.spawnCamp(slot, camp).id;
      }
    }
    this.placeChests();
    this.thiefClock = 0;
    this.hazards = [];
    this.happening = null;
    this.eventClock = EVENTS.first;
    this.breachDelay = BREACH.delay; // (1.9.1)
    this.merchant = null;
    if (this.mode === 'explore' && !this.trial && !map.safe && map.id !== 'rift' && this.ticks - this.merchantAt > MERCHANT.gap / CONFIG.TICK && this.streamRng('merchantIn', this.surpriseN++)() < (map.wilds ? WILDS.merchant : MERCHANT.chance)) this.spawnMerchant();
    if (this.mode === 'explore' && map.safe && !this.trial) for (const h of this.heroes) { this.use(h); this.fillBounties(); } // fresh jobs on the board
    this.use(actor);
    if (this.mode === 'explore' && !this.trial && !map.safe && map.id !== 'rift' && this.streamRng('thiefIn', this.surpriseN++)() < (map.wilds ? WILDS.thiefIn : THIEF.onEnter)) this.spawnThief();
    this.emit('mapChange', { id: map.id, name: map.name, from });
    for (const h of this.heroes) {
      this.use(h);
      this.player.lockT = 0;
      h.will = null;
      this.caelumWarn(map.id);
      this.questEvent('reach', map.id);
    }
    this.use(actor);
  }

  /**
   * (0.70.3) What decides who stands in Haven for this hero: past the Unwish, Tomas laid to rest, Odile
   * gone to the garden. (Not having met Tomas: he stays until you leave, as offline.)
   */
  townKey() {
    const p = this.heroes[0] && this.heroes[0].player;
    if (!p) return '';
    return [this.afterWish(p) ? 1 : 0, p.choices && p.choices.scarf === 'rest' ? 1 : 0, this.as(this.heroes[0], () => this.questState('tobin') === 'done') ? 1 : 0, p.spec || p.level >= JOB1.level ? 1 : 0].join(''); // (1.31.5) and the instructor; (1.91) from level 10, the First Job
  }

  /** A joiner's copy of the world: show a map without spawning anything (the host sends what is on it). */
  loadMapMirror(id) {
    const info = id === KEEP.map ? this.keepMapInfo : null; // (0.82.2) someone else's keep: as theirs has grown
    const map = (this.map = id === KEEP.map ? buildKeepMap(info ? info.stage : keepStage(this.player.keep)) : buildMap(id)); // (0.82.1)
    this.radius = map.radius;
    if (id === 'town') this.townShown = this.townKey();
    if (id === 'town' || id === 'sunmere') map.obstacles = map.obstacles.filter((o) => o.kind !== 'npc' || this.npcHere(o.id));
    if (id === KEEP.map) {
      const here = new Set(settlersAt(info ? info.tier : this.player.keep ? this.player.keep.tier : 1)); // (0.81) the settlers who have come, online too
      map.obstacles = map.obstacles.filter((o) => o.kind !== 'npc' || here.has(o.id));
    }
    this.sideStoryProps(map);
    this.obstacles = map.obstacles;
    this.enemies = [];
    this.projectiles = [];
    this.loot = [];
    this.telegraphs = [];
    this.zones = [];
    this.shadows = [];
    this.turrets = []; // (1.31)
    this.walls = [];
    this.delayed = [];
    this.falls = []; // the final boss's falling stars (stepFalls)
    this.cages = []; // (1.10.3)
    this.camps = [];
  }

  /** Keep a round body out of everything solid on the map. Returns true if it was pushed. */
  /** (1.85) Does a body of radius r at (x, z) overlap anything solid (the real shapes, as pushOut sees them)? */
  solidAt(x, z, r) {
    const indoors = !!(this.tide && this.tide.state === 'on' && this.map && this.map.id === KEEP.map);
    for (const ob of this.obstacles) {
      if (ob.soft || (indoors && ob.kind === 'npc')) continue;
      const dx = x - ob.x, dz = z - ob.z;
      if (ob.shape === 'box') {
        if (Math.abs(dx) + Math.abs(dz) > ob.hw + ob.hd + r + 2) continue;
        const c = dCos(ob.rot), sn = dSin(ob.rot), lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
        if (dHypot(lx - clamp(lx, -ob.hw, ob.hw), lz - clamp(lz, -ob.hd, ob.hd)) < r) return true;
      } else if (Math.abs(dx) < ob.r + r && Math.abs(dz) < ob.r + r && dHypot(dx, dz) < ob.r + r) return true;
    }
    return false;
  }
  /** (1.85) A straight walk for a body of radius r from a to b meets nothing solid (the real shapes, every 0.25 m). */
  lineFree(ax, az, bx, bz, r) {
    const L = dHypot(bx - ax, bz - az);
    if (L < 1e-6) return !this.solidAt(bx, bz, r);
    const ux = (bx - ax) / L, uz = (bz - az) / L, near = [];
    for (const ob of this.obstacles) {
      // only what lies near the line is looked at
      const ext = (ob.shape === 'box' ? dHypot(ob.hw, ob.hd) : ob.r) + r + 0.1;
      const t = clamp((ob.x - ax) * ux + (ob.z - az) * uz, 0, L);
      if (dHypot(ax + ux * t - ob.x, az + uz * t - ob.z) < ext) near.push(ob);
    }
    if (!near.length) return true;
    const all = this.obstacles;
    this.obstacles = near;
    try {
      const n = Math.ceil(L / 0.25);
      for (let k = 1; k <= n; k++) if (this.solidAt(ax + (ux * L * k) / n, az + (uz * L * k) / n, r)) return false;
      return true;
    } finally {
      this.obstacles = all;
    }
  }
  /** (1.85) The free spot nearest (x, z) for a body of radius r (rings out 0.25 m at a time, up to 6 m; on a tie, the
   *  side facing (fx, fz)), or (x, z) itself if it is free. */
  freeNear(x, z, r, fx = x, fz = z) {
    if (!this.solidAt(x, z, r)) return { x, z };
    const a0 = dAtan2(fz - z, fx - x);
    for (let rr = 0.25; rr <= 6; rr += 0.25) {
      const n = Math.max(12, Math.ceil((rr * 2 * Math.PI) / 0.35));
      for (let i = 0; i < n; i++) {
        const k = i === 0 ? 0 : (i % 2 ? (i + 1) / 2 : -i / 2); // facing side first, then either way round
        const a = a0 + (k * 2 * Math.PI) / n;
        const px = x + dCos(a) * rr, pz = z + dSin(a) * rr;
        if (!this.solidAt(px, pz, r)) return { x: px, z: pz };
      }
    }
    return { x, z };
  }

  /**
   * (0.82.1) A walking grid for the Wishkeep (one cell a metre), so its heroes and the Unmade go round the
   * halls, cottages, trees and rocks instead of pressing into them. Built once a map.
   */
  navGrid() {
    if (this.nav && this.nav.map === this.map) return this.nav;
    const R = Math.ceil(this.radius), n = 2 * R + 1, pad = 0.6;
    const block = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (dHypot(i - R, j - R) > this.radius - 1.2) block[j * n + i] = 1;
    for (const ob of this.obstacles) {
      // (0.99.4) people are stepped round (pushOut), not mapped: the keep's go indoors at night. (1.32) Everywhere else
      // they are mapped too: a path that ran between Pip and the Waygate's post (a gap a hero can enter and not pass)
      // left the hero wedged there, on the way from him to Wren.
      if (ob.soft || (ob.kind === 'npc' && this.map && this.map.id === KEEP.map)) continue;
      const ext = (ob.shape === 'box' ? dHypot(ob.hw, ob.hd) : ob.r) + pad;
      const c = ob.shape === 'box' ? dCos(ob.rot) : 1, sn = ob.shape === 'box' ? dSin(ob.rot) : 0;
      for (let j = Math.max(0, Math.floor(ob.z - ext) + R); j <= Math.min(n - 1, Math.ceil(ob.z + ext) + R); j++) {
        for (let i = Math.max(0, Math.floor(ob.x - ext) + R); i <= Math.min(n - 1, Math.ceil(ob.x + ext) + R); i++) {
          const dx = i - R - ob.x, dz = j - R - ob.z;
          let hit;
          if (ob.shape === 'box') {
            const lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
            hit = Math.abs(lx) < ob.hw + pad && Math.abs(lz) < ob.hd + pad;
          } else hit = dHypot(dx, dz) < ob.r + pad;
          if (hit) block[j * n + i] = 1;
        }
      }
    }
    return (this.nav = { map: this.map, R, n, block });
  }
  navFree(x, z) {
    const N = this.navGrid();
    const i = Math.round(x) + N.R, j = Math.round(z) + N.R;
    return i >= 0 && j >= 0 && i < N.n && j < N.n && !N.block[j * N.n + i];
  }
  /** A straight walk from a to b crosses nothing solid. */
  navClear(ax, az, bx, bz) {
    const d = dHypot(bx - ax, bz - az), steps = Math.ceil(d / 0.5);
    for (let k = 1; k < steps; k++) if (!this.navFree(ax + ((bx - ax) * k) / steps, az + ((bz - az) * k) / steps)) return false;
    return true;
  }
  /** A* over the grid (8 ways), smoothed to the fewest straight legs. Null if there is no way. */
  navPath(sx, sz, tx, tz, budget0 = 6000) { // (1.26: a bigger budget for the quest trail, which can cross a whole map)
    const N = this.navGrid(), n = N.n, R = N.R;
    const cell = (x, z) => [Math.max(0, Math.min(n - 1, Math.round(x) + R)), Math.max(0, Math.min(n - 1, Math.round(z) + R))];
    let [si, sj] = cell(sx, sz);
    let [ti, tj] = cell(tx, tz);
    const free = (i, j) => i >= 0 && j >= 0 && i < n && j < n && !N.block[j * n + i];
    const nearestFree = (i0, j0) => {
      if (free(i0, j0)) return [i0, j0];
      for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if ((Math.abs(di) === r || Math.abs(dj) === r) && free(i0 + di, j0 + dj)) return [i0 + di, j0 + dj];
      return null;
    };
    const s0 = nearestFree(si, sj), t0 = nearestFree(ti, tj);
    if (!s0 || !t0) return null;
    [si, sj] = s0;
    [ti, tj] = t0;
    const start = sj * n + si, goal = tj * n + ti;
    const g = new Map([[start, 0]]), from = new Map();
    const heap = [[0, 0, start]]; // [f, order, cell]
    let order = 1, found = false, budget = budget0;
    const push = (it) => {
      heap.push(it);
      let c = heap.length - 1;
      while (c > 0) {
        const pa = (c - 1) >> 1;
        if (heap[pa][0] < it[0] || (heap[pa][0] === it[0] && heap[pa][1] < it[1])) break;
        heap[c] = heap[pa];
        c = pa;
      }
      heap[c] = it;
    };
    const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let c = 0;
        for (;;) {
          const l = 2 * c + 1, r = l + 1;
          let m = c;
          if (l < heap.length && less(heap[l], heap[m])) m = l;
          if (r < heap.length && less(heap[r], heap[m])) m = r;
          if (m === c) break;
          [heap[c], heap[m]] = [heap[m], heap[c]];
          c = m;
        }
      }
      return top;
    };
    const h = (i, j) => {
      const dx = Math.abs(i - ti), dz = Math.abs(j - tj);
      return 10 * (dx + dz) - 6 * Math.min(dx, dz);
    };
    while (heap.length && budget-- > 0) {
      const [, , cur] = pop();
      if (cur === goal) {
        found = true;
        break;
      }
      const ci = cur % n, cj = (cur - ci) / n, gc = g.get(cur);
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = ci + di, nj = cj + dj;
          if (!free(ni, nj) || (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj)))) continue; // no cutting corners
          const nc = nj * n + ni, ng = gc + (di && dj ? 14 : 10);
          if (g.has(nc) && g.get(nc) <= ng) continue;
          g.set(nc, ng);
          from.set(nc, cur);
          push([ng + h(ni, nj), order++, nc]);
        }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let c = goal; c !== undefined; c = from.get(c)) cells.push([(c % n) - R, ((c - (c % n)) / n) - R]);
    cells.reverse();
    // smooth: from each point, the furthest one still in a straight, clear line
    const pts = [];
    let a = [sx, sz], k = 0;
    while (k < cells.length - 1) {
      let best = k + 1;
      for (let m = cells.length - 1; m > k + 1; m--) if (this.navClear(a[0], a[1], cells[m][0], cells[m][1])) { best = m; break; }
      pts.push({ x: cells[best][0], z: cells[best][1] });
      a = cells[best];
      k = best;
    }
    return pts;
  }
  /**
   * (0.82.1) Walk toward (gx, gz) at `speed`: straight when the way is clear, else along a path round what
   * is in the way (worked out again now and then, or when the goal moves). Sliding along walls as ever.
   */
  navStep(o, gx, gz, speed, dt, rad) {
    o.navT = (o.navT || 0) - dt;
    let wx = gx, wz = gz;
    if (!this.navClear(o.x, o.z, gx, gz)) {
      const stale = !o.navPath || o.navT <= 0 || dHypot((o.navGoal ? o.navGoal.x : 1e9) - gx, (o.navGoal ? o.navGoal.z : 1e9) - gz) > 2;
      if (stale) {
        o.navPath = this.navPath(o.x, o.z, gx, gz) || [];
        o.navGoal = { x: gx, z: gz };
        o.navT = 0.7;
      }
      while (o.navPath.length && dHypot(o.navPath[0].x - o.x, o.navPath[0].z - o.z) < 0.7) o.navPath.shift();
      if (o.navPath.length) {
        wx = o.navPath[0].x;
        wz = o.navPath[0].z;
      }
    } else o.navPath = null;
    const dx = wx - o.x, dz = wz - o.z, d = dHypot(dx, dz) || 0.001;
    const step = Math.min(d, speed * dt);
    o.x += (dx / d) * step;
    o.z += (dz / d) * step;
    this.moveSolid(o, rad);
    return dAtan2(dz, dx);
  }

  pushOut(o, rad) {
    let pushed = false;
    const indoors = !!(this.tide && this.tide.state === 'on' && this.map && this.map.id === KEEP.map); // (0.99.4) the keep's people shelter in the night: gone, not in the way
    for (const ob of this.obstacles) {
      if (ob.soft || (indoors && ob.kind === 'npc')) continue; // (0.58.1) story people and things: seen by some, in nobody's way
      const dx = o.x - ob.x;
      const dz = o.z - ob.z;
      if (ob.shape === 'box') {
        if (Math.abs(dx) + Math.abs(dz) > ob.hw + ob.hd + rad + 2) continue; // far away, skip the maths
        const c = dCos(ob.rot);
        const s = dSin(ob.rot);
        const lx = dx * c + dz * s; // the body's position in the box's own frame
        const lz = -dx * s + dz * c;
        const cx = clamp(lx, -ob.hw, ob.hw);
        const cz = clamp(lz, -ob.hd, ob.hd);
        let nx = lx - cx;
        let nz = lz - cz;
        let d = dHypot(nx, nz);
        if (d >= rad) continue;
        if (d < 1e-6) {
          // The centre is inside the box: leave through the nearest wall.
          const px = ob.hw - Math.abs(lx);
          const pz = ob.hd - Math.abs(lz);
          if (px < pz) {
            nx = lx < 0 ? -1 : 1;
            nz = 0;
            d = -px;
          } else {
            nx = 0;
            nz = lz < 0 ? -1 : 1;
            d = -pz;
          }
        } else {
          nx /= d;
          nz /= d;
        }
        const push = rad - d;
        this.hitNx = nx * c - nz * s; // which way the surface faces, for sliding along it
        this.hitNz = nx * s + nz * c;
        o.x += this.hitNx * push;
        o.z += this.hitNz * push;
        pushed = true;
      } else {
        const min = ob.r + rad;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d = dHypot(dx, dz);
        if (d >= min) continue;
        this.hitNx = d < 1e-6 ? 1 : dx / d;
        this.hitNz = d < 1e-6 ? 0 : dz / d;
        o.x += this.hitNx * (min - d);
        o.z += this.hitNz * (min - d);
        pushed = true;
      }
    }
    return pushed;
  }

  /**
   * pushOut for something that is walking. Walking straight at a tree or a wall
   * would otherwise stop it dead, so it slides sideways along the surface and
   * flows around the obstacle instead.
   */
  moveSolid(o, rad) {
    const wantX = o.x - o.px; // the step it tried to take
    const wantZ = o.z - o.pz;
    if (!this.pushOut(o, rad)) {
      o.slideSide = 0;
      return false;
    }
    const want = dHypot(wantX, wantZ);
    const got = dHypot(o.x - o.px, o.z - o.pz);
    if (want > 1e-4 && got < want * 0.7) {
      const tx = -this.hitNz; // along the surface
      const tz = this.hitNx;
      const lean = wantX * tx + wantZ * tz;
      // Pick a side when it first touches, then keep following the surface that way
      // until it is clear. Changing sides halfway would leave it pacing in front of a wall.
      if (!o.slideSide) o.slideSide = lean >= 0 ? 1 : -1;
      const extra = want * 0.7 - got;
      o.x += tx * o.slideSide * extra;
      o.z += tz * o.slideSide * extra;
      this.pushOut(o, rad);
    }
    return true;
  }

  /** Stop the hero and the enemies walking through houses, trees and rocks. */
  collide(dt) {
    if (!this.obstacles.length) return;
    const p = this.player;
    // (1.16.5) the Phoenix flies over trees, rocks and houses; (1.20) so does the Windrunner as the hurricane (she is the wind)
    const flying = !!(p.form && (p.form.id === 'pyromancer' || p.form.id === 'windrunner'));
    if (!p.leap && !p.dead && !flying) {
      // (1.56) Ley Walk: under the ground, a hero passes through trees, rocks and walls (and is set clear of them on surfacing)
      if (!p.sigWalk && this.moveSolid(p, p.radius)) {
        const c = this.clampToArena(p.x, p.z, p.radius);
        p.x = c.x;
        p.z = c.z;
      }
      // Give up on a move order that is getting no closer (the spot is inside or behind something solid).
      if (p.moveTarget) {
        const left = dist(p.x, p.z, p.moveTarget.x, p.moveTarget.z);
        // (1.63) on a path round something, the spot itself may get further before it gets nearer: there, getting on
        // is the path growing shorter. (A spot inside a rock has a path that never does: given up on as before.)
        let going = false;
        if (p.navLeft != null && (p.bestPath == null || p.navLeft < p.bestPath - 0.25)) { p.bestPath = p.navLeft; going = true; }
        if (p.bestLeft == null || left < p.bestLeft - 0.25 || going) {
          p.bestLeft = left;
          p.stuckT = 0;
        } else {
          p.stuckT += dt;
          if (p.stuckT > 1.8 && p.castLock <= 0 && p.parryT <= 0) {
            p.moveTarget = null;
            p.attackMove = null;
            p.autoAcquire = true;
          }
        }
      } else {
        p.bestLeft = null;
        p.bestPath = null;
        p.stuckT = 0;
      }
    }
    for (const e of this.enemies) if (!e.dead) this.moveSolid(e, e.radius);
    for (const l of this.loot) this.pushOut(l, 0.4);
  }

  /**
   * Camp enemies ignore you until you come close, and give up if you drag them
   * too far from home or step into town. Returns true while the enemy should fight.
   */
  /** Patience drains while an enemy is dragged far from home, whatever it is doing (0.44: kits keep it busy). */
  drainPatience(e, dh, dt) {
    const boss = !!e.def.boss;
    dh = this.leashDist(e, dh); // (1.13.3) from its attacker while it is being fought
    // (0.74) A boss someone hit in the last 6 seconds is being fought, wherever it has been dragged: its
    // patience holds. (Long fights drifted past 22 m, it lost patience and walked home healing to full.)
    if (boss && this.time - (e.hitAt ?? -99) < 6) {
      if (e.patience < 1) e.patience = Math.min(1, e.patience + dt / 2);
      return;
    }
    if (e.aggro && dh > (boss ? CONFIG.PATIENCE_RANGE_BOSS : CONFIG.PATIENCE_RANGE)) e.patience = Math.max(0, e.patience - dt / (boss ? CONFIG.PATIENCE_TIME_BOSS : CONFIG.PATIENCE_TIME));
    else if (e.patience < 1) e.patience = Math.min(1, e.patience + dt / 2);
  }

  /**
   * (1.13.3) How far an enemy counts as from where it belongs: its home, or while it has been hit in the last 6 s,
   * where its attacker stood (whichever is nearer), so a fight that moves takes its patience with it. Never more
   * than 3 leashes from home, though: a camp is not dragged across the map.
   */
  leashDist(e, dh) {
    if (this.time - (e.hitAt ?? -99) >= 6 || e.fightX == null) return dh;
    if (dh > CONFIG.LEASH_RANGE * 3) return dh;
    return Math.min(dh, dist(e.x, e.z, e.fightX, e.fightZ));
  }

  stepLeash(e, d, dt) {
    const p = this.player;
    const dh = dist(e.x, e.z, e.home.x, e.home.z);
    // Patience, like a jungle camp: dragged out past PATIENCE_RANGE it loses patience; back near home it recovers.
    this.drainPatience(e, dh, dt);
    const boss = !!e.def.boss;
    const fought = boss && this.time - (e.hitAt ?? -99) < 6; // (0.74) not leashed while it is being fought
    const dl = this.leashDist(e, dh); // (1.13.3) from its attacker while fought
    if (e.aggro && (p.dead || this.inTown(p) || (p.hidden && !boss) || (p.tutorT > 0 && !boss) || (!fought && dl > (boss ? CONFIG.LEASH_RANGE_BOSS : CONFIG.LEASH_RANGE)) || e.patience <= 0)) {
      e.aggro = false;
      e.returning = true;
    }
    if (e.returning && dh < 3) e.patience = 1;
    if (!e.aggro && !e.returning && !p.dead && !p.hidden && !(p.tutorT > 0) && d < CONFIG.AGGRO_RANGE && !this.inTown(p)) e.aggro = true; // (2.4.2) one hidden in the brush is not noticed
    if (e.aggro) return true;
    e.chaseT = 0;
    if (!e.returning && dh <= 7 && !e.def.boss) {
      // Nothing to fight: amble around the spot it lives at.
      e.wanderT = (e.wanderT || 0) - dt;
      if (e.wanderT <= 0) {
        e.wanderT = 2 + this.rng() * 4;
        const a = this.rng() * TAU;
        const r = this.rng() * CONFIG.WANDER_RANGE;
        e.wander = this.rng() < 0.6 ? { x: e.home.x + dCos(a) * r, z: e.home.z + dSin(a) * r } : null;
      }
      if (e.wander) {
        const wd = dist(e.x, e.z, e.wander.x, e.wander.z);
        if (wd < 0.3) e.wander = null;
        else {
          const sp = e.def.speed * 0.35 * dt;
          e.x += ((e.wander.x - e.x) / wd) * sp;
          e.z += ((e.wander.z - e.z) / wd) * sp;
          e.facing = dAtan2(e.wander.z - e.z, e.wander.x - e.x);
          e.moving = true;
        }
      }
    }
    if (e.returning || dh > 7) {
      // heals on the walk home; (0.74) a boss of many bars only back to the top of the bar it is on
      const nb = e.bars || e.hpBars || 0; // (1.9.29) a Nightmare boss's hundred bars too
      const per = nb > 1 ? e.maxHp / nb : 0;
      const top = per ? Math.min(e.maxHp, Math.ceil(e.hp / per - 1e-9) * per) : e.maxHp;
      if (e.hp < top) e.hp = Math.min(top, e.hp + e.maxHp * (per ? 0.3 / nb : 0.3) * dt);
      if (dh < 3) {
        e.returning = false;
      } else {
        const sp = e.def.speed * 1.4 * dt;
        e.x += ((e.home.x - e.x) / dh) * sp;
        e.z += ((e.home.z - e.z) / dh) * sp;
        e.facing = dAtan2(e.home.z - e.z, e.home.x - e.x);
        e.moving = true;
      }
    }
    return false;
  }

  /** (1.18) The companion out: its state for this hero on this map (what it has pointed out, its pocket potion, its last pat). */
  petState() {
    this.petStates = this.petStates || new Map();
    const pid = this.cur ? this.cur.pid : 0, mapId = this.map ? this.map.id : '';
    let S = this.petStates.get(pid);
    if (!S) this.petStates.set(pid, (S = { map: mapId, seen: new Set(), pocket: false, pat: -1e9 }));
    if (S.map !== mapId) { S.map = mapId; S.seen = new Set(); S.pocket = false; }
    return S;
  }
  /** (1.18) Bond for the companion out. */
  bondGain(n, why) {
    const p = this.player, id = companionOf(p);
    if (!id || this.trial || !(n > 0)) return;
    p.bonds = p.bonds || {};
    const b = p.bonds.kin || (p.bonds.kin = { x: 0 }); // (1.20) one bond, whatever shape
    const was = bondOf(p, id).lv;
    b.x = (b.x || 0) + n;
    const now = bondOf(p, id).lv;
    if (now > was) this.emit('bondUp', { id, lv: now, name: b.n || WISHKIN, x: p.x, z: p.z, why });
  }
  petPat() {
    const p = this.player, id = companionOf(p);
    if (!id || p.dead) return;
    const S = this.petState();
    const fresh = this.time - S.pat >= BOND.patEvery;
    if (fresh) { S.pat = this.time; this.bondGain(BOND.pat, 'pat'); }
    this.emit('petReact', { kind: 'heart', id, pat: true });
  }
  /** (1.18) What the companion does for you as the bond grows: points things out, keeps a potion, brings a daily find. */
  stepCompanion(dt) {
    void dt;
    const p = this.player, id = companionOf(p);
    if (!id || p.dead || this.trial || this.mode !== 'explore' || !this.map) return;
    const B = bondOf(p, id);
    if (B.lv < BOND.spotAt) return;
    const S = this.petState();
    if ((this.ticks + (this.cur ? this.cur.pid : 0)) % 12 === 0 && !this.map.safe) {
      // Keen nose: a chest, an elite or a rare beast within reach, pointed out once
      const R = BOND.spot;
      let found = null;
      for (const c of this.chests) if (!S.seen.has('c' + c.id) && dist(c.x, c.z, p.x, p.z) < R) { found = { key: 'c' + c.id, x: c.x, z: c.z, what: 'chest' }; break; }
      if (!found) for (const e of this.enemies) {
        if (e.dead || !(e.elite || e.rare) || e.def.boss || S.seen.has('e' + e.id) || dist(e.x, e.z, p.x, p.z) >= R) continue;
        found = { key: 'e' + e.id, x: e.x, z: e.z, what: e.rare ? 'rare' : 'elite' };
        break;
      }
      if (found) { S.seen.add(found.key); this.emit('petSpots', { id, x: found.x, z: found.z, what: found.what }); }
    }
    // Pocket potion: once a map, when health falls low
    if (B.lv >= BOND.pocketAt && !S.pocket && p.hp > 0 && p.hp < p.stats.maxHp * BOND.pocketBelow && !p.possess) {
      S.pocket = true;
      this.healPlayer(p.stats.maxHp * BOND.pocketHeal, true);
      this.emit('petPocket', { id, x: p.x, z: p.z });
    }
    // A daily find
    if (B.lv >= BOND.giftAt && !this.map.safe) {
      const day = dayIndex(Date.now());
      if (p.bondGift !== day) {
        p.bondGift = day;
        const gold = BOND.gift * Math.max(1, p.level || 1);
        p.gold = (p.gold || 0) + gold;
        this.emit('petGift', { id, gold, x: p.x, z: p.z });
      }
    }
  }

  /** (1.17) The cursed Wishglass chest: looked for once a map on Nightmare; carried to a Waystone, it opens. */
  stepGlassChest(dt) {
    void dt;
    const p = this.player;
    if (!this.chestLooked && this.map && !this.map.safe && this.worldTier() === NIGHTMARE_TIER && !this.map.lacuna && !this.trial && (this.map.waystones || []).length) {
      this.chestLooked = true;
      if (this.rng() < GLASS_CHEST.chance) {
        const a = this.rng() * TAU, d = this.radius * (0.4 + this.rng() * 0.3);
        const at = this.clampToArena(dCos(a) * d, dSin(a) * d, 1.2);
        this.glassChest = { x: at.x, z: at.z, carried: null };
        this.emit('chestAppears', { x: at.x, z: at.z });
      }
    } else if (!this.chestLooked && this.map) this.chestLooked = this.worldTier() !== NIGHTMARE_TIER || !!this.map.safe;
    const C = this.glassChest;
    if (!C || C.carried !== this.cur.pid) return;
    if (p.dead) { this.dropChest(); return; }
    C.x = p.x; C.z = p.z;
    for (const w of this.map.waystones || []) {
      if (dist(p.x, p.z, w.x, w.z) > w.r + 0.6) continue;
      const n = GLASS_CHEST.glass[0] + Math.floor(this.rng() * (GLASS_CHEST.glass[1] - GLASS_CHEST.glass[0] + 1));
      const seal = this.rng() < GLASS_CHEST.seal ? 1 : 0;
      p.wishglass = (p.wishglass || 0) + n;
      p.starseal = (p.starseal || 0) + seal;
      this.glassChest = null;
      this.emit('chestOpened', { x: p.x, z: p.z, n, seal });
      this.emit('wishglass', { n, seal, x: p.x, z: p.z, why: 'the cursed chest, carried home' });
      return;
    }
  }
  takeChest() {
    const p = this.player, C = this.glassChest;
    if (!C || C.carried != null || p.dead || dist(p.x, p.z, C.x, C.z) > CONFIG.INTERACT_RANGE + 1.2) return;
    C.carried = this.cur.pid;
    this.emit('chestTaken', { x: p.x, z: p.z });
  }
  dropChest() {
    const p = this.player, C = this.glassChest;
    if (!C || C.carried !== this.cur.pid) return;
    C.carried = null;
    const a = this.rng() * TAU;
    const at = this.clampToArena(p.x + dCos(a) * 2.2, p.z + dSin(a) * 2.2, 1);
    C.x = at.x; C.z = at.z;
    this.emit('chestDropped', { x: at.x, z: at.z, fx: p.x, fz: p.z });
  }

  /** Waystones: stand on one for a moment to open the travel menu (see the 'warp' command). */
  stepWaystones(dt) {
    const p = this.player;
    const stones = this.map.waystones || [];
    let on = null;
    stones.forEach((w, i) => {
      if (dist(p.x, p.z, w.x, w.z) < w.r) on = i;
    });
    if (on == null) {
      this.stoneArmed = true;
      this.stoneT = 0;
      this.stoneOn = null;
    } else if (this.stoneArmed) {
      this.stoneOn = on;
      if (this.standOn(p, 'stoneArmed', 'stoneT', dt)) { // (1.74.14) its window opens only for a hero who stands on it
        this.stoneArmed = false;
        this.emit('waystone', { index: on, name: stones[on].name });
      }
    }
  }

  stepExplore(dt) {
    if (this.tide) this.stepTide(dt); // (0.80)
    else this.stepRaidClock(dt); // (0.86)
    this.stepStatue(dt); // (0.92)
    this.stepGlassChest(dt); // (1.17)
    this.stepTrial(dt); // (0.98)
    const p = this.player;
    if (p.dead) {
      this.respawnT -= dt;
      if (this.respawnT <= 0) {
        p.dead = false;
        // wake up in town: (1.13.8) Sunmere, if you fell in Lacuna; (1.92) the town of the region you fell in
        this.goMap(this.map && MAPS[this.map.id] && MAPS[this.map.id].lacuna && MAPS.sunmere ? 'sunmere' : this.mode === 'explore' && this.map ? townOf(this.map.id) : MAPS_START, null);
        p.hp = p.stats.maxHp;
        this.emit('respawn');
      }
      return;
    }
    if (this.inTown(p) && !this.seraphFighting(p)) { // (0.98) not the Seraph in a night or the trial
      p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * CONFIG.TOWN_HEAL * dt);
      p.potions = CONFIG.MAX_POTIONS; // (the three draughts of a run: usePotion)
      p.undyingUsed = false;
    }
    if (this.partySeen > 1 || this.enemies.some((e) => e.partyN > 1)) this.scaleBossesForParty(); // (0.61) the party went: back to one
    // Enemies come back a while after they are killed, but not right on top of you.
    for (const camp of this.camps) {
      const away = dist(p.x, p.z, camp.def.x, camp.def.z) > 10;
      for (const slot of camp.slots) {
        if (slot.id != null) continue;
        slot.timer -= dt;
        if (slot.timer <= 0 && (away || this.bossSlot(slot, camp))) slot.id = this.spawnCamp(slot, camp).id;
      }
    }
    // The Wishthief (0.29): every so often, another one may be hiding here.
    if (this.map && !this.map.safe && this.map.id !== 'rift' && !this.trial) {
      this.thiefClock += dt;
      if (this.thiefClock >= THIEF.every) {
        this.thiefClock = 0;
        if (this.streamRng('thiefAgain', this.surpriseN++)() < (this.map.wilds ? WILDS.thiefAgain : THIEF.again)) this.spawnThief();
      }
    }
    // World events and the travelling merchant (0.31)
    this.stepEvents(dt);
    if (this.merchant) {
      this.merchant.left -= dt;
      if (this.merchant.left <= 0) {
        this.emit('merchantLeave', {});
        this.merchant = null;
      }
    }
    // The Waygate in town: stand on it to choose a map you have already reached.
    const wg = this.map.waygate;
    if (wg) {
      if (dist(p.x, p.z, wg.x, wg.z) >= wg.r) {
        this.wayArmed = true;
        this.wayT = 0;
      } else if (this.wayArmed) {
        this.wayT += dt;
        if (this.wayT >= CONFIG.PORTAL_TIME) {
          this.wayArmed = false;
          this.emit('waygate');
        }
      }
    }
    this.stepWaystones(dt);
    this.stepCrossings(dt); // (1.0)
    // Portals: stand in one for a moment to travel to the next map.
    let on = null;
    for (const g of this.map.portals) if (dist(p.x, p.z, g.x, g.z) < g.r) on = g;
    this.portalOn = on;
    if (!on) {
      this.portalArmed = true;
      this.portalT = 0;
    } else if (this.portalArmed) {
      if (this.standOn(p, 'portalArmed', 'portalT', dt) && !this.portalShut(on.to)) this.goMap(this.homeOf(on.to), this.map.id); // (1.74.12) only while you stand there
    }
  }

  /**
   * (1.0) Where a portal home leads: from the Deep or Caelum, a hero with a Wishkeep comes back to the Verge
   * (by the crossing they took), not all the way to Haven.
   */
  /**
   * (0.99.8) Haven's beacons to the Wishkeep and the Verge only open once your keep has: standing in a shut
   * one says why (once, until you step out). The keep is still yours alone offline, as by the Waygate.
   */
  portalShut(to) {
    // (1.13.8) every map can be walked to now: a portal to one the story hasn't opened yet (or a higher world tier's)
    // says so instead, as the Waygate does
    const M = MAPS[to];
    const shut = (ev, data) => { this.emit(ev, data); this.portalArmed = false; this.portalT = 0; return true; };
    if (this.openingLock) return shut('openingLocked', {}); // (1.74.27) Bram's yard: the gate opens when the lessons are done
    if (M && M.unlock && QUESTS[M.unlock] && this.questState(M.unlock) !== 'done') return shut('mapLocked', { name: M.name, quest: QUESTS[M.unlock].name });
    if (M && M.fromTier && !this.northOpen()) return shut('wildsLocked', { name: M.name });
    if (to !== KEEP.map && to !== 'verge') return false;
    const why = !this.keepOpen() ? 'keepLocked' : to === KEEP.map && this.heroes.length > 1 && !this.travelHook ? 'keepAlone' : null;
    if (!why) return false;
    this.emit(why, {});
    this.portalArmed = false;
    this.portalT = 0;
    return true;
  }

  homeOf(to) {
    // (level 200) out of a Boss Hall room: back to the town the hero came in from
    const hf = this.player && this.player.hallFrom;
    if (to === 'town' && this.map && MAPS[this.map.id] && MAPS[this.map.id].hall && hf && MAPS[hf] && MAPS[hf].safe) return hf;
    if (to !== 'town' || !this.map || !(this.map.deep || CAELUM.maps[this.map.id])) return to;
    return this.keepOpen() ? 'verge' : to;
  }

  /** (1.0) On the Verge, the crossing that leads to `from` (the Deep or Caelum), to arrive by. */
  crossingFor(map, from) {
    if (map.id === 'verge' && MAPS[from] && MAPS[from].lacuna) return { x: 0, z: -11 }; // (1.7) back through the crack: beside it ((1.9.21) by id: a built map has no .verge, so this never ran)
    if (map.id === 'glade' && from === 'verge') return { x: -12, z: 10 }; // (1.9.21) through the crack: beside the tear (maps.js TEAR_AT)
    if (!map.crossings || !MAPS[from]) return null;
    return map.crossings.find((c) => (c.kind === 'deep' && MAPS[from].deep) || (c.kind === 'caelum' && CAELUM.maps[from])) || null;
  }

  /** (1.0) The Verge's crossings: stand on one a moment and the list of where it goes opens (like the Waygate). */
  stepCrossings(dt) {
    const cs = this.map.crossings;
    if (!cs) return;
    const p = this.player;
    const on = cs.find((c) => dist(p.x, p.z, c.x, c.z) < c.r);
    if (!on) {
      this.gateArmed = true;
      this.gateT = 0;
    } else if (this.gateArmed) {
      if (this.standOn(p, 'gateArmed', 'gateT', dt)) { // (1.74.14) as a portal: only for a hero who stands on it
        this.gateArmed = false;
        this.emit('crossing', { kind: on.kind, name: on.name });
      }
    }
  }

  /** Number of enemies still to deal with this wave (alive + not yet spawned). */
  get remaining() {
    return this.enemies.length + this.wave.queue.length;
  }

  // =========================================================================
  step(dt) {
    this.runCommands();
    if (this.map && MAPS[this.map.id] && MAPS[this.map.id].hall) this.hallTick(); // (level 200) the Boss Hall: its boss at the difficulty chosen
    else if (this.map && MAPS[this.map.id] && MAPS[this.map.id].bossOnly && this.mode === 'explore' && !this.trial) this.lairTick(); // (gear rework, stage 6) Normal or Hard
    // (0.61.2) an enemy's wind-up warning goes with it, however it went (killed mid-charge, despawned)
    if (this.telegraphs.length && this.telegraphs.some((t) => t.foe)) {
      this.telegraphs = this.telegraphs.filter((t) => {
        if (!t.foe) return true;
        const e = this.enemyById(t.owner);
        return !!(e && !e.dead && (e.tele === t || (e.teles && e.teles.includes(t))));
      });
    }
    if (this.gameOver && this.travelHook && this.mode === 'arena') {
      // (0.59) on the server, a fallen hero goes home from the Ring after a moment (spoils already paid)
      this.ringOutT = (this.ringOutT ?? 2.5) - dt;
      if (this.ringOutT <= 0 && !this.ringGone) {
        this.ringGone = true;
        this.travelHook(this.heroes[0], 'town', 'ring', null);
      }
    }
    if (this.practice) this.stepPractice(); // (1.74.23)
    if (this.gameOver) return;
    this.ticks++;
    this.time += dt;
    // While a perfect parry is slowing time, enemies and their projectiles get a shorter step.
    // (1.8) Dimension Step stops time for everything but the one stepping
    const stopped = this.stopT > 0; // (enemies, their hazards and their projectiles do not move at all)
    const edt = stopped ? 0 : this.slowT > 0 ? dt * CONFIG.SLOW_FACTOR : dt;
    if (this.stopT > 0) this.stopT = Math.max(0, this.stopT - dt);
    if (this.slowT > 0) {
      this.slowT -= dt;
      if (this.slowT <= 0) {
        this.slowT = 0;
        this.emit('slowEnd');
      }
    }
    if (!this.party) {
      this.stepPlayer(dt);
      this.landLateHits(); // (1.9.23) alone on a server copy, hits held for the delay land here too
      this.stepDelayed(dt);
      this.stepZones(dt);
      this.stepShadows(dt);
      this.stepWalls(dt);
      this.stepCages(dt); // (1.10.3)
      if (!stopped) {
        this.stepEnemies(edt);
        this.stepWill(edt);
        this.stepDoom(edt);
        this.stepFalls(edt);
        this.stepHazards(edt);
      }
      this.collide(dt);
      this.stepProjectiles(dt, edt);
      this.enemies = this.enemies.filter((e) => !e.dead);
      this.stepLoot(dt);
      if (this.mode === 'explore') {
        this.stepChests();
        this.stepExplore(dt);
      }
      else this.stepWave(dt);
      return;
    }
    // A party: the same steps, each run as the hero it belongs to.
    const lead = this.heroes[0];
    const each = (fn) => {
      for (const h of this.heroes.slice()) {
        if (!this.heroes.includes(h)) continue;
        this.use(h);
        fn();
        this.tagOwned();
      }
      this.use(lead);
    };
    each(() => {
      this.stepPlayer(dt);
      this.landLateHits(); // a friend's held hits that no parry caught (0.41.1)
      this.stepWill(edt); // (0.68) each hero short of the Animus is asked on their own
    });
    this.byOwner(this.delayed, (list) => { this.delayed = list; this.stepDelayed(dt); return this.delayed; }, (all) => (this.delayed = all));
    this.byOwner(this.zones, (list) => { this.zones = list; this.stepZones(dt); return this.zones; }, (all) => (this.zones = all));
    this.stepShadows(dt);
    this.stepWalls(dt);
    this.stepCages(dt); // (1.10.3)
    if (!stopped) {
      this.stepEnemies(edt);
      this.stepDoom(edt);
      this.stepFalls(edt);
      this.stepHazards(edt);
    }
    this.use(lead);
    each(() => this.collide(dt));
    this.stepProjectiles(dt, edt);
    this.use(lead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    each(() => this.stepLoot(dt));
    if (this.mode === 'explore') {
      this.stepChests();
      this.scaleBossesForParty(); // (0.61)
      this.stepPartyExplore(dt);
    }
    this.use(lead);
  }

  /**
   * Run a step over a list of owned things (zones, delayed effects) one owner at a time,
   * so their damage uses the right hero's stats. New things made meanwhile are kept.
   */
  byOwner(list, run, store) {
    const lead = this.heroes[0];
    const groups = new Map();
    for (const it of list) {
      const k = it.pid ?? 0;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(it);
    }
    let out = [];
    for (const [pid, items] of groups) {
      const h = this.heroByPid(pid);
      if (!h) continue;
      this.use(h);
      out = out.concat(run(items));
      this.tagOwned();
    }
    this.use(lead);
    store(out);
  }

  /**
   * (0.61) Wishes against a boss: for each hero beyond the first sharing its map, a boss has more health
   * and poise. Taken again whenever the number changes (a friend arrives or leaves mid-fight), keeping
   * its share of health. The heroes hear why the first time (main.js, 'partyBoss').
   */
  scaleBossesForParty() {
    const n = Math.max(1, this.heroes.length);
    if (n > 1 && n > (this.partySeen || 1)) {
      for (const h of this.heroes) this.as(h, () => this.emit('partyEchoes', { n }));
    }
    this.partySeen = n;
    for (const e of this.enemies) {
      if (e.dead || !e.def.boss) continue;
      const was = e.partyN || 1;
      if (was === n) continue;
      const hpOf = (k) => 1 + CONFIG.PARTY_BOSS_HP * (k - 1);
      const ratio = hpOf(n) / hpOf(was);
      e.maxHp = Math.round(e.maxHp * ratio);
      e.hp = Math.max(1, Math.round(e.hp * ratio));
      e.poiseMult = 1 + CONFIG.PARTY_BOSS_POISE * (n - 1);
      e.partyN = n;
      if (n > was) for (const h of this.heroes) this.as(h, () => this.emit('partyBoss', { name: e.def.name, n, hp: hpOf(n), id: e.id }));
    }
  }

  /** Exploration upkeep in a party: shared enemy respawns, then each hero's own portals and knockouts. */
  stepPartyExplore(dt) {
    const lead = this.heroes[0];
    if (this.tide) {
      // (0.82.2) a night in a keep with visitors: it is the owner's
      const owner = (this.keepOwner != null && this.heroByPid(this.keepOwner)) || lead;
      this.as(owner, () => this.stepTide(dt));
    } else if (this.keepOwner != null && this.heroByPid(this.keepOwner)) this.as(this.heroByPid(this.keepOwner), () => this.stepRaidClock(dt)); // (0.86)
    if (this.keepOwner != null && this.heroByPid(this.keepOwner)) this.as(this.heroByPid(this.keepOwner), () => (this.stepStatue(dt), this.stepTrial(dt))); // (0.92; 0.98 the trial)
    // Enemies come back a while after they are killed, but not right on top of anyone; (0.61) faster
    // the more heroes share the map (not the bosses), so each can hold a stretch of it.
    const faster = 1 + CONFIG.PARTY_RESPAWN * (this.heroes.length - 1);
    for (const camp of this.camps) {
      const away = this.heroes.every((h) => dist(h.player.x, h.player.z, camp.def.x, camp.def.z) > 10);
      for (const slot of camp.slots) {
        if (slot.id != null) continue;
        slot.timer -= dt * (camp.def.boss || (ENEMIES[slot.type] && ENEMIES[slot.type].boss) ? 1 : faster);
        if (slot.timer <= 0 && (away || this.bossSlot(slot, camp))) slot.id = this.spawnCamp(slot, camp).id;
      }
    }
    // The Wishthief (0.29): every so often, another one may be hiding here.
    if (this.map && !this.map.safe && this.map.id !== 'rift' && !this.trial) {
      this.thiefClock += dt;
      if (this.thiefClock >= THIEF.every) {
        this.thiefClock = 0;
        if (this.streamRng('thiefAgain', this.surpriseN++)() < (this.map.wilds ? WILDS.thiefAgain : THIEF.again)) this.spawnThief();
      }
    }
    // World events and the travelling merchant (0.31)
    this.stepEvents(dt);
    if (this.merchant) {
      this.merchant.left -= dt;
      if (this.merchant.left <= 0) {
        this.emit('merchantLeave', {});
        this.merchant = null;
      }
    }
    const allDown = this.heroes.every((h) => h.player.dead);
    // (1.87) a shared map: up at the entrance while someone of your own party still stands; your party all down, home
    const teamDown = (h) => (this.shared ? this.mates(h).every((x) => x.player.dead) : allDown);
    for (const h of this.heroes.slice()) {
      this.use(h);
      const p = this.player;
      if (p.dead) {
        this.respawnT -= dt;
        // (level 200) a friend who stands over you for a few seconds raises you where you fell
        const R = CONFIG.REVIVE, by = this.mode === 'explore' && this.mates(h).find((x) => x !== h && !x.player.dead && dist(x.player.x, x.player.z, p.x, p.z) <= R.range);
        p.reviveT = by ? (p.reviveT || 0) + dt : 0;
        if (by && p.reviveT >= R.time) {
          p.dead = false; p.reviveT = 0; this.respawnT = 0;
          p.hp = Math.round(p.stats.maxHp * R.hp);
          p.arriveT = ARRIVE.max; p.arriveAt = this.time; // a moment to stand up in
          this.emit('revived', { by: this.heroes.indexOf(by), x: p.x, z: p.z });
          continue;
        }
        if (this.respawnT <= 0 && !teamDown(h)) {
          // Back on your feet at the map's entrance, next to the way you came in.
          p.dead = false;
          p.hp = p.stats.maxHp;
          const g = this.map.portals[0];
          const k = g ? 1 - 5.5 / dHypot(g.x, g.z) : 0;
          p.x = p.px = g ? g.x * k : 0;
          p.z = p.pz = g ? g.z * k : 0;
          p.moveTarget = null;
          p.targetId = null;
          this.pushOut(p, p.radius);
          this.emit('respawn');
        }
        continue;
      }
      if (this.inTown(p) && !this.seraphFighting(p)) { // (0.98)
        p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * CONFIG.TOWN_HEAL * dt);
        p.potions = CONFIG.MAX_POTIONS;
        p.undyingUsed = false;
      }
      const wg = this.map.waygate;
      if (wg) {
        if (dist(p.x, p.z, wg.x, wg.z) >= wg.r) {
          this.wayArmed = true;
          this.wayT = 0;
        } else if (this.wayArmed) {
          this.wayT += dt;
          if (this.wayT >= CONFIG.PORTAL_TIME) {
            this.wayArmed = false;
            this.emit('waygate');
          }
        }
      }
      this.stepWaystones(dt);
      this.stepCrossings(dt); // (1.0)
      let on = null;
      for (const g of this.map.portals) if (dist(p.x, p.z, g.x, g.z) < g.r) on = g;
      this.portalOn = on;
      if (!on) {
        this.portalArmed = true;
        this.portalT = 0;
      } else if (this.portalArmed) {
        if (this.standOn(p, 'portalArmed', 'portalT', dt) && !this.portalShut(on.to)) { // (1.74.12) only while you stand there
          // One hero takes the portal and the whole party goes with them (on the server, just them).
          this.goMap(this.homeOf(on.to), this.map.id);
          this.use(lead);
          return;
        }
      }
    }
    this.use(lead);
    if (this.shared && this.travelHook) {
      // (1.87) a shared map: a party whose every hero is down (or a hero on their own) wakes in Haven; the others carry on
      const gone = new Set();
      for (const h of this.heroes.slice()) {
        if (gone.has(h) || !h.player.dead) continue;
        const team = this.mates(h);
        if (!team.every((x) => x.player.dead && (x === this.cur ? this.respawnT : x.respawnT) <= 0)) continue;
        for (const x of team) {
          gone.add(x);
          this.use(x);
          this.player.dead = false;
          this.player.hp = this.player.stats.maxHp;
          this.emit('respawn');
          this.travelHook(x, MAPS_START, null, null);
        }
      }
      this.use(this.heroes.includes(lead) ? lead : this.heroes[0]);
    } else if (allDown && this.heroes.every((h) => (h === this.cur ? this.respawnT : h.respawnT) <= 0)) {
      // The whole party is down: everyone wakes up in Haven.
      this.goMapAll(MAPS_START, null);
      for (const h of this.heroes) {
        this.use(h);
        this.player.dead = false;
        this.player.hp = this.player.stats.maxHp;
        this.emit('respawn');
      }
    }
    this.use(lead);
  }
}
Object.assign(World.prototype, formMethods); // (1.14) forms and the new skill types (sim/forms.js)
Object.assign(World.prototype, kitMethods); // (1.31) sim/newkits.js
Object.assign(World.prototype, sigMethods); // (1.36) sim/signature.js
Object.assign(World.prototype, sig2Methods); // (1.43) sim/signature2.js
Object.assign(World.prototype, chainMethods); // (1.55) sim/chains.js
Object.assign(World.prototype, practiceMethods); // (1.74.23) sim/practice.js
Object.assign(World.prototype, followMethods); // (1.72) sim/follows.js
Object.assign(World.prototype, wyrmMethods); // (1.61) sim/wyrms.js
Object.assign(World.prototype, fishMethods); // (1.66) sim/fishing.js
Object.assign(World.prototype, reworkMethods); // (1.67) sim/reworks.js
Object.assign(World.prototype, job3Methods); // (1.74.38) sim/jobs3.js
Object.assign(World.prototype, enlightMethods); // (1.75) sim/enlight.js
Object.assign(World.prototype, awakenMethods); // (1.76) sim/awaken.js
Object.assign(World.prototype, codexMethods); // (1.77) sim/codex.js
Object.assign(World.prototype, techMethods); // (1.78) sim/technique.js
Object.assign(World.prototype, twistMixin); // (1.80) sim/questtwist.js
Object.assign(World.prototype, kinMethods); // (1.82) sim/kin.js
Object.assign(World.prototype, castMethods); // (1.70) sim/casttime.js
Object.assign(World.prototype, aimMethods); // (1.73) sim/aim.js
Object.assign(World.prototype, troveMethods); // (1.74) sim/troves.js
Object.assign(World.prototype, shopMethods); // (1.46) sim/shop.js
